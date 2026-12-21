const cfg=window.LUMIEL_CONFIG;
let session=null;
const $=id=>document.getElementById(id);
function headers(extra={}){return {apikey:cfg.supabaseAnonKey,"Content-Type":"application/json",...(session?{Authorization:`Bearer ${session.access_token}`}:{Authorization:`Bearer ${cfg.supabaseAnonKey}`}),...extra};}
async function auth(path,body){
  const res=await fetch(`${cfg.supabaseUrl}/auth/v1/${path}`,{method:"POST",headers:headers(),body:JSON.stringify(body)});
  const data=await res.json().catch(()=>({}));
  if(!res.ok) throw new Error(data.msg||data.message||"Đăng nhập chưa thành công");
  return data;
}
async function loadTable(table,el,render){
  const res=await fetch(`${cfg.supabaseUrl}/rest/v1/${table}?select=*&order=created_at.desc&limit=30`,{headers:headers()});
  const data=await res.json().catch(()=>[]);
  if(!res.ok||!Array.isArray(data)){el.innerHTML="<div>Chưa có quyền đọc hoặc chưa có dữ liệu.</div>";return;}
  el.innerHTML=data.length?data.map(render).join(""):"<div>Chưa có dữ liệu.</div>";
}
async function loadAdmin(){
  $("adminPanel").hidden=false;
  await Promise.all([
    loadTable("lumiel_customer_leads",$("leadsList"),r=>`<div><strong>${r.name}</strong> - ${r.lead_type}<br>${r.service||""}<br>${r.goal||""}</div>`),
    loadTable("lumiel_customer_tasks",$("tasksList"),r=>`<div><strong>${r.customer_name}</strong> - ${r.status}<br>${r.service||""}</div>`),
    loadTable("lumiel_approvals",$("approvalsList"),r=>`<div><strong>${r.title}</strong> - ${r.status}<br>${r.detail||""}</div>`),
    loadTable("lumiel_memories",$("memoriesList"),r=>`<div><strong>${r.title}</strong><br>${r.content||""}</div>`)
  ]);
}
$("authForm").addEventListener("submit",async e=>{
  e.preventDefault();$("authStatus").textContent="Đang đăng nhập...";
  try{
    session=await auth("token?grant_type=password",{email:$("email").value,password:$("password").value});
    $("authStatus").textContent="Đăng nhập thành công. Đang kiểm tra quyền quản trị...";
    await loadAdmin();
  }catch(err){$("authStatus").textContent=err.message;}
});
$("signUpBtn").addEventListener("click",async()=>{
  $("authStatus").textContent="Đang tạo tài khoản...";
  try{
    await auth("signup",{email:$("email").value,password:$("password").value});
    $("authStatus").textContent="Đã tạo tài khoản. Nếu hệ thống yêu cầu xác nhận email, vui lòng xác nhận rồi đăng nhập. Quyền quản trị vẫn cần Tri cấp riêng.";
  }catch(err){$("authStatus").textContent=err.message;}
});
$("signOutBtn").addEventListener("click",()=>{session=null;$("adminPanel").hidden=true;$("authStatus").textContent="Đã đăng xuất.";});
