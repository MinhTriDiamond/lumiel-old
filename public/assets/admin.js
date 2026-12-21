document.querySelectorAll("[data-lumiel-logo]").forEach(img=>{img.src=window.LUMIEL_LOGO_IMAGE;});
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
  await loadAssignTasks();
  await Promise.all([
    loadTable("lumiel_customer_leads",$("leadsList"),r=>`<div><strong>${r.name}</strong> - ${r.lead_type}<br>${r.service||""}<br>${r.goal||""}</div>`),
    loadTable("lumiel_customer_tasks",$("tasksList"),r=>`<div><strong>${r.customer_name}</strong> - ${r.status}<br>${r.service||""}</div>`),
    loadTable("lumiel_approvals",$("approvalsList"),r=>`<div><strong>${r.title}</strong> - ${r.status}<br>${r.detail||""}</div>`),
    loadTable("lumiel_agent_events",$("eventsList"),r=>`<div><strong>${r.agent_name}</strong> - ${r.presence_status} - ${r.status}<br>${r.title_public}<br>${r.from_room} đến ${r.to_room}</div>`),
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
async function audit(action,detail){
  try{await insertRows("lumiel_audit_logs",[{actor_email:$("email").value,action,entity_type:"lumiel_agent_events",detail}]);}catch(e){console.error(e);}
}
function eventRow(code,toRoom,type,presence,title,detail,minutes,offsetMin=0){
  const start=new Date(Date.now()+offsetMin*60000);
  return {event_type:type,agent_name:deptHeads[code],department_code:code,from_room:code,to_room:toRoom,
    title_public:title,detail_private:detail||null,presence_status:presence,status:type==="approval_wait"?"waiting_approval":"active",
    visibility:"public",starts_at:start.toISOString(),ends_at:new Date(start.getTime()+minutes*60000).toISOString(),
    created_by:$("email").value};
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
      const saved=await insertRows("lumiel_agent_events",rows);
      await audit("create_agent_events",{form:id,count:rows.length,ids:(saved||[]).map(r=>r.id)});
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
  const res=await fetch(`${cfg.supabaseUrl}/rest/v1/lumiel_tasks?select=*&order=created_at.desc&limit=30`,{headers:headers()});
  const data=await res.json().catch(()=>[]);
  if(!res.ok||!Array.isArray(data)){el.innerHTML="<div>Chưa có quyền đọc nhiệm vụ.</div>";return;}
  el.innerHTML=data.length?data.map(r=>`<div><strong>${r.title}</strong> - ${r.status}${r.is_test?" - KIỂM THỬ":""}<br>Phòng chính ${r.primary_code||"-"}, kiểm tra ${r.reviewer_code||"-"}, ưu tiên ${r.priority}, ngân sách trần ${r.budget_cap??0} USD, chi phí ${r.cost_amount} USD<br>${r.expected_result||""}
    <div class="task-actions">
      <button class="button small" data-task-action="approved" data-task-id="${r.id}">Tri duyệt</button>
      <button class="button small ghost" data-task-action="needs_revision" data-task-id="${r.id}">Yêu cầu sửa</button>
      <button class="button small ghost" data-task-action="stopped" data-task-id="${r.id}">Dừng việc</button>
      <button class="button small ghost" data-task-action="completed" data-task-id="${r.id}">Hoàn thành</button>
    </div></div>`).join(""):"<div>Chưa có nhiệm vụ nào. Tri giao việc đầu tiên trong ô phía trên ạ.</div>";
  el.querySelectorAll("[data-task-action]").forEach(btn=>btn.addEventListener("click",async()=>{
    const status=btn.dataset.taskAction,id=btn.dataset.taskId;
    const res=await fetch(`${cfg.supabaseUrl}/rest/v1/lumiel_tasks?id=eq.${id}`,{method:"PATCH",headers:headers({Prefer:"return=representation"}),body:JSON.stringify({status,updated_at:new Date().toISOString()})});
    if(res.ok){await audit("task_status_"+status,{task_id:id});await loadAssignTasks();}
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
        expected_result:d.expected_result||null,status:"waiting_approval",visibility:"private",created_by:$("email").value
      }]))[0];
      const publicTitle="Họp giao việc LUMIEL tại Phòng họp chung";
      const rows=codes.map(c=>({...eventRow(c,"MEETING","meeting","meeting",publicTitle,"Chi tiết việc riêng tư trong lumiel_tasks",Number(d.minutes||20)),related_task_id:task.id}));
      await insertRows("lumiel_agent_events",rows);
      await audit("assign_task_meeting",{task_id:task.id,scope:d.scope,codes});
      status.textContent="Đã tạo nhiệm vụ thật và triệu tập buổi họp. Trưởng phòng liên quan đang tới Phòng họp chung, nội dung việc của Tri giữ riêng tư.";
      assignForm.reset();await loadAssignTasks();await loadAdmin();
    }catch(err){status.textContent=err.message;}
  });
}
