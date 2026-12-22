if(location.hash.includes("access_token=")) history.replaceState(null,"",location.pathname);
document.querySelectorAll("[data-lumiel-logo]").forEach(img=>{img.src=window.LUMIEL_LOGO_IMAGE;});
const cfg=window.LUMIEL_CONFIG;
let session=null;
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
  const res=await fetch(cfg.supabaseUrl+"/rest/v1/"+table+"?select="+fields+"&order=created_at.desc&limit=30",{headers:headers()});
  const data=await res.json().catch(()=>null);
  if(!active||active!==session)return;
  if(!res.ok||!Array.isArray(data)){
    el.textContent="Không thể đọc dữ liệu.";
    return;
  }
  el.replaceChildren(...data.map(render));
  if(!data.length) el.textContent="Chưa có dữ liệu.";
}
async function loadAdmin(){
  $("adminPanel").hidden=false;
  await Promise.all([
    loadAssignTasks(),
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
  session=null;
  $("adminPanel").hidden=true;
  document.querySelectorAll("#adminPanel .list").forEach(el=>el.replaceChildren());
  document.querySelectorAll("#adminPanel form").forEach(form=>form.reset());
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
  const mfa=next==="mfa", signup=next==="signup";
  $("credentials").disabled=$("credentials").hidden=mfa;
  $("secondStep").disabled=$("secondStep").hidden=!mfa;
  $("loginTitle").textContent=mfa?"Xác thực hai bước":signup?"Tạo tài khoản":"Đăng nhập";
  $("continue").textContent=mfa?"Xác nhận":signup?"Đăng ký":"Tiếp tục";
  $("switchMode").textContent=next==="login"?"Tạo tài khoản":"Quay lại đăng nhập";
  $("password").autocomplete=signup?"new-password":"current-password";
  $("password").minLength=signup?12:1;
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
  showStep(mode==="login"?"signup":"login");
  $("authStatus").textContent=mode==="signup"?"Dùng mật khẩu riêng ít nhất 12 ký tự.":"";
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
      if(mode==="signup"){
        const data=await auth("signup?redirect_to="+encodeURIComponent(location.origin+"/admin"),credentials);
        if(data.access_token)session=data;
        await resetLogin("Hãy kiểm tra email xác nhận nếu có, sau đó đăng nhập để thiết lập xác thực hai bước.");
        return;
      }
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
  sel.innerHTML=Object.keys(deptHeads).map(c=>`<option value="${c}">${c} - ${deptNames[c]} - ${deptHeads[c]}</option>`).join("");
});
if($("inspectionRoom"))$("inspectionRoom").value="06";
async function insertRows(table,rows){
  const res=await fetch(`${cfg.supabaseUrl}/rest/v1/${table}`,{method:"POST",headers:headers({Prefer:"return=representation"}),body:JSON.stringify(rows)});
  const data=await res.json().catch(()=>null);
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
  deptChecks.innerHTML=Object.keys(deptHeads).map(c=>`<label><input type="checkbox" name="dept" value="${c}"> ${c} - ${deptNames[c]}</label>`).join("");
}
async function loadAssignTasks(){
  const el=$("assignTasksList");if(!el||!session)return;
  await loadTable("lumiel_tasks",el,"id,title,status,is_test,primary_code,reviewer_code,priority,budget_cap,cost_amount,expected_result",r=>{
    const item=row(r.title,r.status+(r.is_test?" - KIỂM THỬ":""),
      `Phòng chính ${r.primary_code||"-"}, kiểm tra ${r.reviewer_code||"-"}, ưu tiên ${r.priority}, ngân sách trần ${r.budget_cap??0} USD, chi phí ${r.cost_amount} USD`,r.expected_result);
    const actions=document.createElement("div");
    actions.className="task-actions";
    for(const [action,label] of Object.entries({approved:"Tri duyệt",needs_revision:"Yêu cầu sửa",stopped:"Dừng việc",completed:"Hoàn thành"})){
      const button=document.createElement("button");
      button.className=action==="approved"?"button small":"button small ghost";
      button.dataset.taskAction=action;
      button.dataset.taskId=r.id;
      button.textContent=label;
      actions.append(button);
    }
    item.append(actions);
    return item;
  });
  el.querySelectorAll("[data-task-action]").forEach(btn=>btn.addEventListener("click",async()=>{
    const status=btn.dataset.taskAction,id=btn.dataset.taskId;
    const res=await fetch(`${cfg.supabaseUrl}/rest/v1/lumiel_tasks?id=eq.${encodeURIComponent(id)}`,{method:"PATCH",headers:headers({Prefer:"return=representation"}),body:JSON.stringify({status,updated_at:new Date().toISOString()})});
    const rows=await res.json().catch(()=>null);
    if(!res.ok||!Array.isArray(rows)||rows.length!==1){
      btn.textContent="Chưa xác nhận cập nhật";
      return;
    }
    await loadAssignTasks();
  }));
}
const assignForm=$("assignForm");
if(assignForm){
  assignForm.addEventListener("submit",async e=>{
    e.preventDefault();
    const status=assignForm.querySelector(".form-status");
    if(!session){status.textContent="Tri đăng nhập quản trị trước đã ạ.";return;}
    const d=Object.fromEntries(new FormData(assignForm).entries());
    let codes=[...assignForm.querySelectorAll('input[name="dept"]:checked')].map(x=>x.value);
    if(d.scope==="company")codes=Object.keys(deptHeads);
    if(d.scope==="ceo")codes=["01"];
    if(!codes.length)codes=[d.primary];
    if(!codes.includes("01"))codes=["01",...codes];
    status.textContent="CEO AURELION đang tiếp nhận việc...";
    try{
      const task=(await insertRows("lumiel_tasks",[{
        title:d.title,detail:d.detail,scope:d.scope,department_codes:codes,
        primary_code:d.primary,support_codes:codes.filter(c=>c!==d.primary&&c!==d.reviewer),
        reviewer_code:d.reviewer,priority:d.priority,due_at:d.due_at?new Date(d.due_at).toISOString():null,
        budget_cap:Number(d.budget_cap||0),approval_level:d.approval_level,allowed_data:d.allowed_data||null,
        expected_result:d.expected_result||null,status:"waiting_approval",visibility:"private",created_by:session.user.email
      }]))[0];
      const publicTitle="Họp giao việc LUMIEL tại Phòng họp chung";
      const rows=codes.map(c=>({...eventRow(c,"MEETING","meeting","meeting",publicTitle,"Chi tiết việc riêng tư trong lumiel_tasks",Number(d.minutes||20)),related_task_id:task.id}));
      await insertRows("lumiel_agent_events",rows);
      status.textContent="Đã tạo nhiệm vụ thật và triệu tập buổi họp. Trưởng phòng liên quan đang tới Phòng họp chung, nội dung việc của Tri giữ riêng tư.";
      assignForm.reset();await loadAdmin();
    }catch(err){status.textContent=err.message;}
  });
}
