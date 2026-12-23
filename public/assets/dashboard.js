const states={waiting_approval:"Chờ duyệt",approved:"Đã duyệt",working:"Đang làm",needs_revision:"Cần sửa",completed:"Hoàn tất",stopped:"Đã dừng",test_closed:"Đã đóng thử nghiệm"};
const actions={waiting_approval:"Trình lại",approved:"Duyệt",working:"Bắt đầu",needs_revision:"Yêu cầu sửa",completed:"Hoàn tất",stopped:"Dừng việc"};
const nextStates={waiting_approval:["approved","needs_revision","stopped"],approved:["working","stopped"],working:["completed","needs_revision","stopped"],needs_revision:["waiting_approval","stopped"]};
const priorityNames={low:"Thấp",normal:"Bình thường",high:"Cao",urgent:"Khẩn"};
const assignment=$("assignForm"), fields=assignment.elements;
let tasks=[], generation=0, view="work";
const openTask=t=>!t.is_test && !!nextStates[t.status];
const overdue=t=>openTask(t)&&t.due_at&&Date.parse(t.due_at)<Date.now();
const dateText=value=>new Date(value).toLocaleString("vi-VN",{dateStyle:"short",timeStyle:"short"});
function tag(name,text,cls=""){
  const el=document.createElement(name);
  el.textContent=text??"";
  el.className=cls;
  return el;
}
function switchView(key){
  view=key;
  document.querySelectorAll("[data-pane]").forEach(el=>el.hidden=el.id!==(key==="inbox"?"work":key));
  document.querySelectorAll("[data-view]").forEach(el=>el.setAttribute("aria-pressed",String(el.dataset.view===key)));
  $("workTitle").textContent=key==="inbox"?"Hồ sơ chờ Trí duyệt":"Nhiệm vụ";
  $("filters").hidden=key==="inbox";
  renderTasks();
}
function clearDashboard(){
  generation++;
  fields.scope.onchange();
  tasks=[];
  $("searchTasks").value=$("stateFilter").value="";
  $("showTests").checked=false;
  switchView("work");
  for(const id of ["metrics","timeline","profiles","assignTasksList","pending","boardStatus"])$(id).replaceChildren();
  fields.parent_id.replaceChildren();
  fields.depends_on.replaceChildren();
  assignment.querySelector(".form-status").textContent="";
}
function optionsFor(select,items){
  const value=select.value;
  select.replaceChildren(new Option("Không",""),...items.map(t=>new Option(t.title,t.id)));
  if(items.some(t=>t.id===value))select.value=value;
}
function dependencies(){
  optionsFor(fields.depends_on,tasks.filter(t=>(openTask(t)||(!t.is_test&&t.status==="completed"))&&(t.parent_id||"")===fields.parent_id.value));
}
function taskCard(t){
  const box=tag("details","","panel"), heading=tag("summary");
  const related=id=>tasks.find(x=>x.id===id);
  const children=tasks.filter(x=>x.parent_id===t.id);
  heading.append(tag("strong",t.title),tag("small",[t.is_test?"Thử nghiệm":"",states[t.status],window.lumielLegacyDisplay(t.primary_code),
    priorityNames[t.priority],t.due_at?(overdue(t)?"Quá hạn ":"Hạn ")+dateText(t.due_at):"",
    children.length?children.filter(x=>x.status==="completed").length+"/"+children.length+" việc con hoàn tất":""].filter(Boolean).join(" · "),overdue(t)?"late":""));
  box.append(heading);
  for(const [label,value] of [
    ["Nội dung",t.detail],["Việc cha",related(t.parent_id)?.title],["Chờ",related(t.depends_on)?.title],
    ["Việc con",children.map(x=>x.title+" ("+states[x.status]+")").join(", ")],
    ["Hỗ trợ",t.support_codes?.map(c=>window.lumielLegacyDisplay(c)).join(", ")],["Tự kiểm tra nội bộ, không phải kiểm định độc lập",window.lumielLegacyDisplay(t.reviewer_code)],
    ["Ngân sách trần (USD)",t.budget_cap],["Chi phí (USD)",t.cost_amount],
    ["Phạm vi",({tri_all:"Trí duyệt mọi bước ra ngoài",tri_important:"Trí duyệt việc quan trọng",none:"Nội bộ đã duyệt"})[t.approval_level]],
    ["Dữ liệu được phép",t.allowed_data],["Mong đợi",t.expected_result],["Nghiệm thu",t.acceptance_criteria],
    ["Ghi chú gần nhất",t.revision_note],["Bàn giao",t.deliverable]]){
    if(value||value===0)box.append(tag("p",label+" · "+value));
  }
  if(!openTask(t))return box;
  const result=tag("textarea");
  result.placeholder=t.status==="needs_revision"?"Nội dung đã chỉnh sửa":t.status==="working"?"Kết quả bàn giao hoặc yêu cầu sửa":"Ghi chú nếu cần sửa";
  result.setAttribute("aria-label",result.placeholder);
  if(t.status!=="approved")box.append(result);
  const feedback=tag("p");
  feedback.setAttribute("role","status");
  for(const state of nextStates[t.status]){
    const btn=tag("button",actions[state],"button small"+(state===nextStates[t.status][0]?"":" ghost"));
    btn.onclick=async()=>{
      if(["completed","needs_revision","waiting_approval"].includes(state)&&!result.value.trim()){
        feedback.textContent="Vui lòng nhập nội dung trước khi tiếp tục.";
        result.focus();
        return;
      }
      if(!confirm(actions[state]+" · "+t.title+"?"))return;
      const active=session;
      box.querySelectorAll("button").forEach(b=>b.disabled=true);
      try{
        const res=await fetch(cfg.supabaseUrl+"/rest/v1/rpc/lumiel_transition",{method:"POST",headers:headers(),
          body:JSON.stringify({p_id:t.id,p_revision:t.revision,p_status:state,p_result:result.value.trim()})});
        if(!res.ok){
          const msg=(await res.json()).message;
          feedback.textContent=({"dependency pending":"Cần hoàn tất việc phụ thuộc trước.","open related tasks":"Hãy xử lý các việc con hoặc việc phụ thuộc trước.","stale task":"Nhiệm vụ đã thay đổi. Hãy làm mới."})[msg]||"Chưa thể cập nhật. Hãy làm mới.";
          return;
        }
        if(active===session)await loadAdmin();
      }catch{feedback.textContent="Không xác nhận được kết quả. Hãy làm mới.";}
      finally{box.querySelectorAll("button").forEach(b=>b.disabled=false);}
    };
    box.append(btn);
  }
  box.append(feedback);
  return box;
}
function renderTasks(){
  const real=tasks.filter(t=>!t.is_test);
  const waiting=real.filter(t=>t.status==="waiting_approval");
  $("pending").textContent=waiting.length;
  $("metrics").replaceChildren(...[["Chờ duyệt",waiting.length],["Đang làm",real.filter(t=>t.status==="working").length],
    ["Quá hạn",real.filter(overdue).length],["Hoàn tất",real.filter(t=>t.status==="completed").length]].map(([name,n])=>{
      const card=tag("div",name,"panel");
      card.append(tag("b",n));
      return card;
    }));
  const q=$("searchTasks").value.trim().toLowerCase(), status=$("stateFilter").value;
  const items=view==="inbox"?waiting:tasks.filter(t=>(!t.is_test||$("showTests").checked)&&(!status||t.status===status)
    &&[t.title,window.lumielLegacyDisplay(t.primary_code)].join(" ").toLowerCase().includes(q));
  $("assignTasksList").replaceChildren(...items.map(taskCard));
  if(!items.length)$("assignTasksList").textContent=view==="inbox"?"Không có hồ sơ chờ duyệt.":"Không có nhiệm vụ phù hợp.";
}
async function loadAssignTasks(background){
  const current=++generation;
  const get=async(path)=>{
    const data=[];
    for(let offset=0;;offset+=200){
      if(current!==generation)throw Error();
      const res=await fetch(cfg.supabaseUrl+"/rest/v1/lumiel_"+path+"&limit=200&offset="+offset,{headers:headers()});
      if(!res.ok)throw Error();
      const rows=await res.json();
      data.push(...rows);
      if(rows.length<200)return data;
    }
  };
  $("boardStatus").textContent="Đang tải…";
  try{
    const [list,agents,depts,logs]=await Promise.all([get("tasks?select=*&order=created_at.desc,id"),
      get("agents?select=name,title,personality,department_id,avatar_symbol&order=name"),
      get("departments?select=id,code,name,mission,capabilities&order=code"),
      get("audit_logs?select=action,entity_type,entity_id,detail,created_at,actor_id&order=created_at.desc,id")]);
    if(current!==generation)return;
    if(background&&(view==="create"||document.querySelector("#assignTasksList details[open]"))){
      $("boardStatus").textContent="Đang nhập nội dung. Làm mới sau khi lưu.";
      return;
    }
    tasks=list;
    optionsFor(fields.parent_id,tasks.filter(openTask));
    dependencies();
    renderTasks();
    const functionCards=window.LUMIEL_FUNCTIONS.map(fn=>{
      const card=tag("article","","panel");
      const owned=tasks.filter(t=>openTask(t)&&window.lumielFunctionIdForLegacyCode(t.primary_code)===fn.id);
      const working=owned.filter(t=>t.status==="working").length;
      const waiting=owned.filter(t=>t.status==="waiting_approval").length;
      card.append(tag("small","Phòng chức năng"),tag("h3",fn.name),tag("strong",fn.vietnamese),
        tag("p","Do một mình LUMIEL đảm nhiệm. Không phải Agent hay trưởng phòng riêng."),
        tag("p",owned.length+" việc đang mở theo ánh xạ chức năng rõ ràng · "+working+" đang làm · "+waiting+" chờ duyệt"));
      return card;
    });
    const ceoCard=tag("article","","panel");
    ceoCard.append(tag("small","CEO duy nhất hiện tại"),tag("h3","✦ LUMIEL"),tag("strong","Tên công ty và CEO"),
      tag("p","Số Agent hiện tại: 1. Hiện chỉ một mình LUMIEL vận hành và đảm nhiệm 12 lĩnh vực chức năng. Chưa có AI Agent khác trong công ty."));
    $("profiles").replaceChildren(ceoCard,...functionCards);
    $("timeline").replaceChildren(...logs.filter(l=>!(l.action==="UPDATE"&&l.entity_type==="lumiel_tasks"&&l.detail?.status)).map(l=>{
      const task=l.entity_type==="lumiel_tasks"&&tasks.find(t=>t.id===l.entity_id);
      const item=tag("p",[task?.title||l.entity_type,states[l.detail?.status]||({INSERT:"Tạo mới",UPDATE:"Cập nhật",DELETE:"Xóa"})[l.action]||l.action,l.detail?.note].filter(Boolean).join(" · "));
      item.append(tag("small",dateText(l.created_at)+" · "+(l.actor_id?.slice(0,8)||"Chưa rõ người thực hiện")));
      return item;
    }));
    if(!logs.length)$("timeline").textContent="Chưa có hoạt động.";
    $("boardStatus").textContent="Số Agent: 1 · LUMIEL · 12 lĩnh vực chức năng · "+tasks.filter(openTask).length+" việc đang mở · Cập nhật "+dateText(Date.now());
  }catch{
    if(current===generation)$("boardStatus").textContent="Không tải được bảng điều hành. Dữ liệu hiển thị có thể đã cũ.";
  }
}
for(const [key,label] of Object.entries(states))$("stateFilter").add(new Option(label,key));
document.querySelectorAll("[data-view]").forEach(btn=>btn.onclick=()=>switchView(btn.dataset.view));
$("refresh").onclick=loadAdmin;
$("newTask").onclick=()=>switchView("create");
$("cancelTask").onclick=()=>switchView("work");
$("filters").oninput=renderTasks;
fields.parent_id.onchange=dependencies;
fields.reviewer.querySelector('[value="stewardship"]').defaultSelected=true;
fields.primary.querySelector('[value="ceo"]').defaultSelected=true;
fields.scope.onchange=()=>{
  fields.primary.disabled=fields.scope.value==="ceo";
  if(fields.primary.disabled)fields.primary.value="ceo";
  $("deptChecks").closest("fieldset").hidden=fields.scope.value!=="multi";
};
fields.scope.onchange();
switchView("work");
assignment.onsubmit=async e=>{
  e.preventDefault();
  const active=session;
  if(!active)return;
  const data=new FormData(assignment), d=Object.fromEntries(data);
  const status=assignment.querySelector(".form-status"),submit=assignment.querySelector("button");
  const primaryFunction=fields.primary.value;
  const primary=window.lumielLegacyCodeForFunction(primaryFunction);
  const reviewer=window.lumielLegacyCodeForFunction(d.reviewer);
  if(primaryFunction===d.reviewer||primary===reviewer){status.textContent="Chọn phòng tự kiểm tra nội bộ khác phòng chính và không trùng khóa lịch sử chuyển tiếp. Đây không phải kiểm định độc lập.";return;}
  const supportFunctions=d.scope==="company"?window.LUMIEL_FUNCTIONS.map(f=>f.id):d.scope==="multi"?data.getAll("dept"):[];
  const codes=[...new Set([primary,reviewer,...supportFunctions.map(id=>window.lumielLegacyCodeForFunction(id))])];
  submit.disabled=true;
  try{
    await insertRows("lumiel_tasks",[{title:d.title.trim(),detail:`Chức năng V2.3: ${window.lumielFunctionLabel(primaryFunction)}; tự kiểm tra nội bộ: ${window.lumielFunctionLabel(d.reviewer)}.\n${d.detail}`,scope:d.scope,department_codes:codes,
      primary_code:primary,support_codes:codes.filter(c=>c!==primary&&c!==reviewer),reviewer_code:reviewer,priority:d.priority,
      due_at:d.due_at?new Date(d.due_at).toISOString():null,budget_cap:Number(d.budget_cap||0),
      approval_level:d.approval_level,allowed_data:d.allowed_data,expected_result:d.expected_result.trim(),
      acceptance_criteria:d.acceptance_criteria.trim(),parent_id:d.parent_id||null,depends_on:d.depends_on||null}]);
    if(active!==session)return;
    assignment.reset();
    fields.scope.onchange();
    status.textContent="";
    switchView("inbox");
    await loadAdmin();
  }catch{
    if(active===session)status.textContent="Chưa xác nhận được việc mới. Kiểm tra hàng chờ trước khi gửi lại.";
  }finally{submit.disabled=false;}
};
