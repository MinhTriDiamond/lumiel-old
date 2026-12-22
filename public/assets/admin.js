if(location.hash.includes("access_token=")) history.replaceState(null,"",location.pathname);
document.querySelectorAll("[data-lumiel-logo]").forEach(img=>{img.src=window.LUMIEL_LOGO_IMAGE;});
const cfg=window.LUMIEL_CONFIG;
let session=null;
let stopAdminSync;
let expiryTimer;
const $=id=>document.getElementById(id);
function headers(extra={}){return {apikey:cfg.supabaseAnonKey,"Content-Type":"application/json",...(session?{Authorization:`Bearer ${session.access_token}`}:{}),...extra};}
async function auth(path,body){
  const res=await fetch(`${cfg.supabaseUrl}/auth/v1/${path}`,{method:"POST",headers:headers(),body:JSON.stringify(body)});
  const data=await res.json().catch(()=>({}));
  if(!res.ok) throw new Error(data.msg||data.message||"Đăng nhập chưa thành công");
  return data;
}
function row(title,...lines){
  const item=document.createElement("div");
  const heading=document.createElement("strong");
  heading.textContent=title;
  item.append(heading);
  for(const line of lines) item.append(document.createElement("br"),String(line??""));
  return item;
}
async function loadTable(table,el,fields,render){
  const active=session;
  const res=await fetch(cfg.supabaseUrl+"/rest/v1/"+table+"?select="+fields+"&order=created_at.desc&limit=30",{headers:headers()}).catch(()=>null);
  const data=await res?.json().catch(()=>null);
  if(!active||active!==session)return;
  if(!res?.ok||!Array.isArray(data)){
    el.textContent="Không thể đọc dữ liệu.";
    return;
  }
  el.replaceChildren(...data.map(render));
  if(!data.length) el.textContent="Chưa có dữ liệu.";
}
async function loadAdmin(background=false){
  $("adminPanel").hidden=false;
  await Promise.allSettled([
    loadAssignTasks(background===true),
    window.loadCouncil?.(),
    window.loadAurelionPlans?.(),
    loadTable("lumiel_customer_requests",$("customerRequestsList"),"request_code,customer_name,contact_type,contact_value,need_type,content,status,department_code,draft_reply,created_at",r=>row(r.request_code+" - "+r.customer_name,r.status,r.need_type,r.contact_type+": "+r.contact_value,r.content,r.department_code?"Phòng "+r.department_code:"Chưa phân loại",r.draft_reply?"Nháp: "+r.draft_reply:"Chưa có nháp")),
    loadTable("lumiel_customer_leads",$("leadsList"),"name,lead_type,service,goal",r=>row(r.name,r.lead_type,r.service,r.goal)),
    loadTable("lumiel_customer_tasks",$("tasksList"),"customer_name,status,service",r=>row(r.customer_name,r.status,r.service)),
    loadTable("lumiel_approvals",$("approvalsList"),"title,status,detail",r=>row(r.title,r.status,r.detail)),
    loadTable("lumiel_agent_events",$("eventsList"),"agent_name,presence_status,status,title_public,from_room,to_room",r=>row(r.agent_name,r.presence_status,r.status,r.title_public,r.from_room+" đến "+r.to_room)),
    loadTable("lumiel_memories",$("memoriesList"),"title,content",r=>row(r.title,r.content))
  ]);
}
const login=$("authForm");
const togglePassword=$("togglePassword");
function setPasswordVisible(visible){
  const action=visible?"Ẩn":"Hiện";
  $("password").type=visible?"text":"password";
  togglePassword.querySelector("span").textContent=action;
  togglePassword.setAttribute("aria-label",action+" mật khẩu");
}
togglePassword.onclick=()=>setPasswordVisible($("password").type==="password");
window.addEventListener("blur",()=>setPasswordVisible(false));
document.addEventListener("visibilitychange",()=>{
  if(document.hidden)setPasswordVisible(false);
});
if(!cfg){
  for(const field of login.elements) field.disabled=true;
  $("authStatus").textContent="Đăng nhập đã tắt trên bản xem trước.";
}
async function signOut(){
  const options={method:"POST",headers:headers()};
  clearTimeout(expiryTimer);
  const previous=session;
  stopAdminSync?.();
  stopAdminSync=null;
  session=null;
  $("adminPanel").hidden=true;
  document.querySelectorAll("#adminPanel .list").forEach(el=>el.replaceChildren());
  document.querySelectorAll("#adminPanel form").forEach(form=>form.reset());
  clearDashboard();
  window.clearCouncil?.();
  window.clearAurelionPlans?.();
  login.reset();
  if(!previous)return true;
  try{return (await fetch(cfg.supabaseUrl+"/auth/v1/logout?scope=local",options)).ok;}
  catch{return false;}
}
let mode="login";
let factorPath="";
function showStep(next){
  setPasswordVisible(false);
  mode=next;
  const mfa=next==="mfa";
  $("credentials").disabled=$("credentials").hidden=mfa;
  $("secondStep").disabled=$("secondStep").hidden=!mfa;
  $("loginTitle").textContent=mfa?"Xác thực hai bước":"Đăng nhập";
  $("continue").textContent=mfa?"Xác nhận":"Tiếp tục";
  $("switchMode").hidden=next!=="mfa";
  $("switchMode").textContent="Quay lại đăng nhập";
  $("password").autocomplete="current-password";
  $("password").minLength=1;
  $("password").value=$("otp").value="";
  if(!mfa){
    factorPath="";
    $("enrollment").hidden=true;
    $("manual").textContent="";
    $("qr").removeAttribute("src");
  }
}
function busy(value){
  $("continue").disabled=$("switchMode").disabled=value;
}
async function resetLogin(message){
  busy(true);
  const revoked=await signOut();
  showStep("login");
  login.hidden=false;
  $("authStatus").textContent=message+(revoked?"":" Chưa xác nhận thu hồi phiên trên máy chủ.");
  busy(false);
}
$("switchMode").onclick=()=>{
  if(mode==="mfa")return resetLogin("");
};
async function startMfa(){
  let factor=session.user.factors?.find(f=>f.factor_type==="totp"&&f.status==="verified");
  if(!factor){
    factor=await auth("factors",{factor_type:"totp",issuer:"LUMIEL"});
    const {secret,qr_code}=factor.totp;
    $("manual").textContent=secret;
    $("qr").src=qr_code.startsWith("data:image/svg+xml")?qr_code:
      "data:image/svg+xml;charset=utf-8,"+encodeURIComponent(qr_code);
    $("enrollment").hidden=false;
  }
  factorPath="factors/"+encodeURIComponent(factor.id);
  showStep("mfa");
  $("authStatus").textContent="Nhập mã gồm 6 chữ số trong vòng 5 phút.";
  $("otp").focus();
  expiryTimer=setTimeout(()=>resetLogin("Phiên xác thực đã hết hạn."),300000);
}
login.addEventListener("submit",async e=>{
  e.preventDefault();
  if(!cfg||$("continue").disabled)return;
  setPasswordVisible(false);
  busy(true);
  $("authStatus").textContent="Đang xác minh…";
  try{
    if(mode!=="mfa"){
      const credentials={email:$("email").value.trim(),password:$("password").value};
      $("password").value="";
      session=await auth("token?grant_type=password",credentials);
      if(!session?.access_token)throw new Error("Session");
      await startMfa();
      return;
    }
    const active=session;
    const challenge=await auth(factorPath+"/challenge",{});
    if(active!==session)return;
    const verified=await auth(factorPath+"/verify",{challenge_id:challenge.id,code:$("otp").value});
    if(active!==session)return;
    if(!verified.access_token)throw new Error("Session");
    session=verified;
    clearTimeout(expiryTimer);
    showStep("login");
    const check=await fetch(cfg.supabaseUrl+"/rest/v1/rpc/lumiel_admin_ready",{method:"POST",headers:headers(),body:"{}"});
    if(!check.ok||await check.json()!==true){
      await resetLogin("Không thể mở trang quản trị. Xác thực hai bước đã thành công, tài khoản cần được xác nhận quyền.");
      return;
    }
    if(!(Number(session.expires_in)>0))throw new Error("Expired");
    expiryTimer=setTimeout(()=>resetLogin("Phiên đăng nhập đã hết hạn."),Math.min(session.expires_in,1800)*1000);
    login.hidden=true;
    stopAdminSync=watchLumiel("admin",session.access_token,()=>{
      if(!session)return;
      if($("assignTasksList").querySelector("details[open]")||view==="create"){
        $("boardStatus").textContent="Tự cập nhật tạm dừng khi mở việc. Chọn Làm mới sau khi lưu.";
        return;
      }
      loadAdmin(true);
    },live=>{$("syncState").textContent=live?"● Trực tiếp":"Đồng bộ định kỳ";});
    await loadAdmin();
  }catch{
    if(mode==="mfa"&&session){
      $("otp").value="";
      $("authStatus").textContent="Chưa xác minh được mã. Hãy thử mã mới hoặc quay lại đăng nhập.";
    }else{
      await resetLogin("Yêu cầu chưa thành công. Kiểm tra thông tin và email xác nhận rồi thử lại.");
    }
  }finally{busy(false);}
});
$("signOutBtn").onclick=()=>resetLogin("Đã đăng xuất khỏi trình duyệt.");
const deptHeads={"01":"AURELION","02":"SOPHIEL","03":"NOVIEL","04":"ARCHIEL","05":"VERITIEL","06":"CLARIEL","07":"STELLARIA","08":"AMORIEL","09":"GUARDIEL","10":"VALORIEL","11":"ASCENDIEL","12":"ABUNDIEL","13":"COSMIA"};
const deptNames={"01":"Văn phòng điều hành","02":"Nghiên cứu và Chiến lược","03":"Sản phẩm","04":"Kỹ thuật","05":"Chất lượng, Bảo mật và Tuân thủ","06":"Nội dung và Giáo dục","07":"Truyền thông và Thương hiệu","08":"Chăm sóc Thành viên","09":"Vận hành và Dữ liệu","10":"Tài chính và Kiểm chứng Giá trị","11":"Nhân sự và Đào tạo Agent","12":"Kinh doanh và Doanh thu","13":"Đối tác và Cộng đồng Quốc tế"};
document.querySelectorAll(".dept-select,#inspectionRoom").forEach(sel=>{
  sel.replaceChildren(...Object.keys(deptHeads).map(c=>new Option(`${c} - ${deptNames[c]} - ${deptHeads[c]}`,c)));
});
if($("inspectionRoom"))$("inspectionRoom").value="06";
async function insertRows(table,rows){
  const res=await fetch(`${cfg.supabaseUrl}/rest/v1/${table}`,{method:"POST",headers:headers({Prefer:"return=representation"}),body:JSON.stringify(rows)});
  const data=await res?.json().catch(()=>null);
  if(!res.ok)throw new Error((data&&(data.message||data.hint))||"Chưa ghi được dữ liệu, kiểm tra quyền quản trị");
  return data;
}
function eventRow(code,toRoom,type,presence,title,detail,minutes,offsetMin=0){
  const start=new Date(Date.now()+offsetMin*60000);
  return {event_type:type,agent_name:deptHeads[code],department_code:code,from_room:code,to_room:toRoom,
    title_public:title,detail_private:detail||null,presence_status:presence,status:type==="approval_wait"?"waiting_approval":"active",
    visibility:"public",starts_at:start.toISOString(),ends_at:new Date(start.getTime()+minutes*60000).toISOString(),
    created_by:session.user.email};
}
async function handleEventForm(id,build){
  const form=$(id);if(!form)return;
  form.addEventListener("submit",async e=>{
    e.preventDefault();
    const status=form.querySelector(".form-status");
    if(!session){status.textContent="Tri đăng nhập quản trị trước đã ạ.";return;}
    status.textContent="Đang tạo sự kiện thật...";
    try{
      const rows=build(Object.fromEntries(new FormData(form).entries()));
      await insertRows("lumiel_agent_events",rows);
      status.textContent=`Đã tạo ${rows.length} sự kiện thật. Trưởng phòng sẽ di chuyển đúng việc, xong quay về phòng.`;
      await loadAdmin();
    }catch(err){status.textContent=err.message;}
  });
}
handleEventForm("meetingForm",d=>Object.keys(deptHeads).map(c=>eventRow(c,"MEETING","meeting","meeting",d.title,d.detail,Number(d.minutes))));
handleEventForm("inspectionForm",d=>[eventRow("01",d.room,"inspection","inspecting",d.title,d.detail,Number(d.minutes))]);
handleEventForm("taskForm",d=>[
  eventRow(d.primary,d.primary,"task_assignment","working",d.title,d.detail,Number(d.minutes),0),
  eventRow(d.support,d.primary,"collaboration","collaborating",d.title,d.detail,Number(d.minutes),1),
  eventRow(d.reviewer,d.primary,"review","inspecting",d.title,d.detail,Number(d.minutes),2)
]);
handleEventForm("approvalForm",d=>[eventRow(d.dept,"TRI","approval_wait","waiting_approval",d.title,d.detail,Number(d.minutes))]);

const deptChecks=$("deptChecks");
if(deptChecks){
  deptChecks.replaceChildren(...Object.keys(deptHeads).map(c=>{
    const label=document.createElement("label"), input=document.createElement("input");
    input.type="checkbox"; input.name="dept"; input.value=c;
    label.append(input,document.createTextNode(` ${c} - ${deptNames[c]}`));
    return label;
  }));
}
