(() => {
  const statusNames={draft:"Bản nháp",waiting_tri_approval:"Chờ Tri duyệt",approved:"Tri đã duyệt kế hoạch",needs_revision:"Cần chỉnh sửa",rejected:"Tri đã từ chối",test_closed:"Đã đóng thử nghiệm"};
  const sourceNames={tri_manual:"Tri soạn cấu trúc",angel_claude_structured:"Angel Muse soạn cấu trúc",manual_template:"Mẫu thủ công"};
  const decisionNames={submitted:"Trình Tri duyệt",revised:"Đã chỉnh sửa",approved:"Tri duyệt",needs_revision:"Tri yêu cầu sửa",rejected:"Tri từ chối"};
  let plans=[],steps=[],decisions=[],generation=0,editingPlan=null,pendingRequest=null; const decisionRequests=new Map();

  function el(name,text,cls=""){
    const node=document.createElement(name);
    if(text!==undefined) node.textContent=text??"";
    if(cls) node.className=cls;
    return node;
  }
  async function planFetch(path,options={}){
    const res=await fetch(cfg.supabaseUrl+"/rest/v1/"+path,{...options,headers:headers(options.headers||{})});
    const data=await res.json().catch(()=>null);
    if(!res.ok) throw new Error(data?.message||data?.hint||"Chưa xử lý được kế hoạch AURELION.");
    return data;
  }
  async function planList(table,query){
    const rows=[];
    for(let offset=0;;offset+=200){
      const page=await planFetch(table+"?"+query+"&limit=200&offset="+offset);
      rows.push(...page);
      if(page.length<200) return rows;
    }
  }
  function populateRelatedTasks(){
    const select=$("aurelionRelatedTask");
    if(!select||typeof tasks==="undefined") return;
    const value=select.value;
    select.replaceChildren(new Option("Không gắn nhiệm vụ hiện có",""),...tasks.filter(t=>!t.is_test).map(t=>new Option(t.title,t.id)));
    if([...select.options].some(option=>option.value===value)) select.value=value;
  }
  function parseSteps(text){
    return String(text||"").split(/\r?\n/).map(line=>line.trim()).filter(Boolean).map((line,index)=>{
      const parts=line.split("|").map(part=>part.trim());
      const code=(parts[1]||"01").padStart(2,"0");
      if(!deptHeads[code]) throw new Error("Bước "+(index+1)+" có mã Agent chưa đúng. Tri dùng mã 01 đến 13 ạ.");
      const cost=Number(parts[3]||0);
      if(!Number.isFinite(cost)||cost<0) throw new Error("Bước "+(index+1)+" có chi phí dự kiến chưa đúng.");
      const reviewer=(parts[6]||(code==="05"?"01":"05")).padStart(2,"0");
      if(!deptHeads[reviewer]||reviewer===code) throw new Error("Bước "+(index+1)+" cần Agent kiểm tra khác Agent phụ trách.");
      const support=(parts[7]||"").split(",").map(value=>value.trim()).filter(Boolean).map(value=>value.padStart(2,"0"));
      if(support.some(value=>!deptHeads[value])) throw new Error("Bước "+(index+1)+" có mã Agent hỗ trợ chưa đúng.");
      return {
        position:index+1,
        title:parts[0],
        detail:parts[4]||null,
        agent_code:code,
        agent_name:deptHeads[code],
        support_codes:support,
        reviewer_code:reviewer,
        acceptance_criteria:parts[2]||"Hoàn thành đúng mục tiêu bước và có bằng chứng kiểm chứng.",
        estimated_cost_usd:cost,
        risk_text:parts[5]||null,
        status:"proposed"
      };
    });
  }

  function serializeSteps(planSteps){
    return planSteps.map(step=>[step.title,step.agent_code,step.acceptance_criteria,step.estimated_cost_usd,step.detail||"",step.risk_text||"",step.reviewer_code,(step.support_codes||[]).join(",")].join(" | ")).join("\n");
  }
  function setEditing(plan){
    editingPlan=plan;
    pendingRequest=null;
    const form=$("aurelionPlanForm");
    if(!form) return;
    form.reset();
    populateRelatedTasks();
    if(plan){
      const values={title:plan.title,goal:plan.goal,context:plan.context||"",expected_result:plan.expected_result||"",constraints_text:plan.constraints_text||"",steps:serializeSteps(steps.filter(step=>step.plan_id===plan.id).sort((a,b)=>a.position-b.position)),acceptance_criteria:plan.acceptance_criteria,risk_summary:plan.risk_summary||"",planning_source:plan.planning_source,priority:plan.priority,budget_cap_usd:plan.budget_cap_usd,related_task_id:plan.related_task_id||""};
      for(const [name,value] of Object.entries(values)) if(form.elements[name]) form.elements[name].value=value;
      if(plan.due_at) form.elements.due_at.value=new Date(plan.due_at).toISOString().slice(0,16);
      form.elements.is_test.checked=Boolean(plan.is_test);
      $("aurelionFormTitle").textContent="Chỉnh sửa kế hoạch AURELION";
      $("aurelionSubmit").textContent="Lưu bản sửa và trình Tri duyệt lại";
      $("aurelionCancelEdit").hidden=false;
      $("aurelionStatus").textContent="Đang sửa: "+plan.title+". Lưu bản sửa sẽ tăng phiên bản và yêu cầu Tri duyệt lại, bản đã duyệt cũ vẫn được giữ để đối chiếu.";
      form.scrollIntoView({behavior:"smooth",block:"start"});
    }else{
      $("aurelionFormTitle").textContent="Giao mục tiêu cho AURELION";
      $("aurelionSubmit").textContent="Lưu kế hoạch và trình Tri duyệt";
      $("aurelionCancelEdit").hidden=true;
    }
  }
  function renderPlans(){
    populateRelatedTasks();
    const list=$("aurelionPlanList");
    if(!list) return;
    const cards=plans.map(plan=>{
      const card=el("article","","aurelion-plan");
      card.append(el("h4",plan.title));
      const meta=el("div","","aurelion-meta");
      meta.append(
        el("span",statusNames[plan.status]||plan.status,"aurelion-chip"),
        el("span","Nguồn: "+(sourceNames[plan.planning_source]||plan.planning_source),"aurelion-chip"),
        el("span","Chi phí dự kiến: "+Number(plan.estimated_cost_usd||0).toLocaleString("vi-VN")+" USD","aurelion-chip"),
        el("span","Ngân sách trần: "+Number(plan.budget_cap_usd||0).toLocaleString("vi-VN")+" USD","aurelion-chip"),
        el("span",plan.due_at?"Hạn: "+dateText(plan.due_at):"Chưa đặt hạn","aurelion-chip")
      );
      if(plan.is_test) meta.append(el("span","Thử nghiệm","aurelion-chip"));
      if(plan.approved_snapshot) meta.append(el("span","Đã giữ bản duyệt phiên bản "+plan.approved_revision,"aurelion-chip"));
      card.append(meta);
      for(const [label,value] of [["Mục tiêu",plan.goal],["Bối cảnh",plan.context],["Kết quả mong muốn",plan.expected_result],["Giới hạn",plan.constraints_text],["Rủi ro",plan.risk_summary],["Tiêu chí nghiệm thu",plan.acceptance_criteria],["Ghi chú quyết định",plan.decision_note]]){
        if(value) card.append(el("p",label+": "+value,"aurelion-text"));
      }
      const planSteps=steps.filter(step=>step.plan_id===plan.id).sort((a,b)=>a.position-b.position);
      if(planSteps.length) card.append(el("strong","Các bước đề xuất"));
      for(const step of planSteps){
        const box=el("div","","aurelion-step");
        box.append(
          el("strong","Bước "+step.position+" - "+step.title),
          el("p","Agent đề xuất: "+step.agent_name+" · Kiểm tra: "+(deptHeads[step.reviewer_code]||"Chưa chọn")+" · Chi phí dự kiến: "+Number(step.estimated_cost_usd||0).toLocaleString("vi-VN")+" USD"),
          el("p","Nghiệm thu: "+step.acceptance_criteria)
        );
        if(step.detail) box.append(el("p","Chi tiết: "+step.detail));
        if(step.risk_text) box.append(el("p","Rủi ro: "+step.risk_text));
        card.append(box);
      }
      const history=decisions.filter(item=>item.plan_id===plan.id);
      if(history.length){
        card.append(el("strong","Lịch sử quyết định"));
        for(const item of history){
          card.append(el("p",(decisionNames[item.decision]||item.decision)+" · "+dateText(item.created_at)+(item.note?" · "+item.note:""),"aurelion-text"));
        }
      }
      if(plan.status!=="test_closed"){
        const editActions=el("div","","aurelion-actions");
        const editButton=el("button",plan.status==="needs_revision"?"Chỉnh sửa và trình lại":"Chỉnh sửa kế hoạch","button small ghost");
        editButton.type="button";
        editButton.onclick=()=>setEditing(plan);
        editActions.append(editButton);
        card.append(editActions);
      }
      if(["draft","needs_revision","waiting_tri_approval"].includes(plan.status)){
        const note=el("textarea","","aurelion-note");
        note.placeholder="Ghi chú của Tri khi duyệt, yêu cầu sửa hoặc từ chối";
        note.setAttribute("aria-label","Ghi chú quyết định kế hoạch");
        const actions=el("div","","aurelion-actions");
        const choices=plan.status==="waiting_tri_approval"
          ? [["approved","Duyệt kế hoạch"],["needs_revision","Yêu cầu chỉnh sửa"],["rejected","Từ chối"]]
          : [["submitted","Trình Tri duyệt"]];
        for(const [decision,label] of choices){
          const button=el("button",label,"button small"+(decision==="approved"||decision==="submitted"?"":" ghost"));
          button.type="button";
          button.onclick=()=>decidePlan(plan,decision,note.value.trim(),button);
          actions.append(button);
        }
        card.append(note,actions,el("p","Duyệt kế hoạch chưa tự chạy việc thật, chưa tự phân công production và chưa chi tiền.","aurelion-safe"));
      }
      return card;
    });
    list.replaceChildren(...cards);
    if(!cards.length) list.textContent="Chưa có kế hoạch AURELION nào. Tri nhập mục tiêu đầu tiên ở khung bên trái ạ.";
    const badge=$("aurelionPending");
    const waiting=plans.filter(plan=>plan.status==="waiting_tri_approval"&&!plan.is_test).length;
    if(badge) badge.textContent=waiting?String(waiting):"";
  }
  async function decidePlan(plan,decision,note,button){
    const status=$("aurelionStatus");
    if(["needs_revision","rejected"].includes(decision)&&note.length<3){
      status.textContent="Tri ghi rõ lý do chỉnh sửa hoặc từ chối giúp mình ạ.";
      return;
    }
    if(!confirm("Xác nhận quyết định kế hoạch: "+plan.title+"?")) return;
    button.disabled=true;
    try{
      const requestKey=JSON.stringify([plan.id,plan.revision,decision,note||null]);
      if(!decisionRequests.has(requestKey)) decisionRequests.set(requestKey,crypto.randomUUID());
      await planFetch("rpc/decide_lumiel_aurelion_plan",{
        method:"POST",
        body:JSON.stringify({
          p_plan_id:plan.id,
          p_revision:plan.revision,
          p_decision:decision,
          p_note:note||null,
          p_client_request_id:decisionRequests.get(requestKey)
        })
      });
      decisionRequests.delete(requestKey);
      status.textContent=decision==="approved"
        ? "Tri đã duyệt kế hoạch. Hệ thống chưa tự chạy việc thật, chưa phân công production và chưa chi tiền."
        : "Đã ghi quyết định và nhật ký kiểm toán.";
      await loadAurelionPlans();
    }catch(error){
      status.textContent=error.message+" Tri làm mới danh sách trước khi quyết định lại ạ.";
    }finally{button.disabled=false;}
  }
  async function loadAurelionPlans(){
    if(!session||!$("aurelionPlanList")) return;
    const current=++generation;
    const status=$("aurelionStatus");
    try{
      const [planRows,stepRows,decisionRows]=await Promise.all([
        planList("lumiel_aurelion_plans","select=*&order=created_at.desc,id"),
        planList("lumiel_aurelion_plan_steps","select=*&order=plan_id,position"),
        planList("lumiel_aurelion_plan_decisions","select=*&order=created_at.asc,id")
      ]);
      if(current!==generation||!session) return;
      plans=planRows; steps=stepRows; decisions=decisionRows;
      renderPlans();
      if(status&&!status.textContent) status.textContent="Kế hoạch AURELION đã cập nhật.";
    }catch(error){
      if(current===generation&&status) status.textContent="Chưa đọc được kế hoạch AURELION. Kiểm tra migration Phase 03A và quyền quản trị hai lớp.";
    }
  }
  function clearAurelionPlans(){
    generation++;
    plans=[]; steps=[]; decisions=[]; editingPlan=null; pendingRequest=null; decisionRequests.clear();
    $("aurelionPlanList")?.replaceChildren();
    const badge=$("aurelionPending"); if(badge) badge.textContent="";
    const status=$("aurelionStatus"); if(status) status.textContent="";
    $("aurelionPlanForm")?.reset();
    if($("aurelionFormTitle")) $("aurelionFormTitle").textContent="Giao mục tiêu cho AURELION";
    if($("aurelionSubmit")) $("aurelionSubmit").textContent="Lưu kế hoạch và trình Tri duyệt";
    if($("aurelionCancelEdit")) $("aurelionCancelEdit").hidden=true;
  }
  const form=$("aurelionPlanForm");
  if(form){
    form.addEventListener("submit",async event=>{
      event.preventDefault();
      const status=$("aurelionStatus");
      if(!session){status.textContent="Tri đăng nhập quản trị hai lớp trước đã ạ.";return;}
      const data=new FormData(form);
      let parsedSteps;
      try{parsedSteps=parseSteps(data.get("steps"));}
      catch(error){status.textContent=error.message;return;}
      if(!parsedSteps.length){status.textContent="Tri thêm ít nhất một bước thực hiện ạ.";return;}
      const submit=form.querySelector('button[type="submit"]');
      submit.disabled=true;
      status.textContent="Đang lưu kế hoạch có cấu trúc...";
      try{
        const estimated=parsedSteps.reduce((sum,step)=>sum+step.estimated_cost_usd,0);
        const planPayload={
          title:String(data.get("title")||"").trim(),
          goal:String(data.get("goal")||"").trim(),
          context:String(data.get("context")||"").trim()||null,
          expected_result:String(data.get("expected_result")||"").trim()||null,
          constraints_text:String(data.get("constraints_text")||"").trim()||null,
          priority:String(data.get("priority")||"normal"),
          due_at:data.get("due_at")?new Date(data.get("due_at")).toISOString():null,
          estimated_cost_usd:estimated,
          budget_cap_usd:Number(data.get("budget_cap_usd")||0),
          risk_summary:String(data.get("risk_summary")||"").trim()||null,
          acceptance_criteria:String(data.get("acceptance_criteria")||"").trim(),
          planning_source:String(data.get("planning_source")||"tri_manual"),
          related_task_id:data.get("related_task_id")||null,
          is_test:data.get("is_test")==="on"
        };
        if(estimated>planPayload.budget_cap_usd) throw new Error("Chi phí dự kiến đang vượt ngân sách trần. Tri tăng ngân sách trần hoặc giảm chi phí các bước ạ.");
        const payloadText=JSON.stringify([editingPlan?.id||null,editingPlan?.revision??null,planPayload,parsedSteps]);
        if(!pendingRequest||pendingRequest.payloadText!==payloadText){
          pendingRequest={payloadText,clientRequestId:crypto.randomUUID()};
        }
        if(editingPlan){
          await planFetch("rpc/update_lumiel_aurelion_plan",{
            method:"POST",
            body:JSON.stringify({
              p_plan_id:editingPlan.id,
              p_revision:editingPlan.revision,
              p_client_request_id:pendingRequest.clientRequestId,
              p_plan:planPayload,
              p_steps:parsedSteps,
              p_submit:true
            })
          });
        }else{
          await planFetch("rpc/create_lumiel_aurelion_plan",{
            method:"POST",
            body:JSON.stringify({
              p_client_request_id:pendingRequest.clientRequestId,
              p_plan:planPayload,
              p_steps:parsedSteps,
              p_submit:true
            })
          });
        }
        pendingRequest=null;
        const wasEditing=Boolean(editingPlan);
        setEditing(null);
        form.reset();
        status.textContent=wasEditing
          ? "Đã lưu bản sửa trong một giao dịch và trình Tri duyệt lại. Bản đã duyệt cũ vẫn được giữ nguyên để đối chiếu."
          : "Đã lưu kế hoạch và trình Tri duyệt trong một giao dịch. Phase 03A chưa gọi mô hình AI trả phí, chưa tự chạy việc thật.";
        await loadAurelionPlans();
      }catch(error){
        status.textContent=error.message+" Nếu mất kết nối, Tri bấm gửi lại cùng nội dung, hệ thống dùng lại mã yêu cầu để tránh trùng.";
      }finally{submit.disabled=false;}
    });
  }
  $("aurelionCancelEdit")?.addEventListener("click",()=>{setEditing(null);$("aurelionPlanForm")?.reset();$("aurelionStatus").textContent="Đã hủy chỉnh sửa, kế hoạch gốc không thay đổi.";});
  window.loadAurelionPlans=loadAurelionPlans;
  window.clearAurelionPlans=clearAurelionPlans;
})();
