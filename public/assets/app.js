document.querySelectorAll("[data-lumiel-logo]").forEach(img=>{img.src=window.LUMIEL_LOGO_IMAGE;});
const departments = [
  {code:"01",room:"Văn phòng điều hành",head:"AURELION",title:"CEO",icon:"♛",x:52,y:22,mission:"Điều phối toàn công ty, chia việc, gỡ tắc và báo cáo cho Tri.",capability:"Ánh sáng, trí tuệ, mạnh mẽ, tinh tế và tinh thần tiên phong."},
  {code:"02",room:"Nghiên cứu và Chiến lược",head:"SOPHIEL",title:"Trưởng phòng",icon:"◎",x:13,y:40,mission:"Đào sâu bằng chứng, nghiên cứu thị trường và định hướng chiến lược.",capability:"Minh triết, điềm tĩnh, luôn hỏi bằng chứng ở đâu."},
  {code:"03",room:"Sản phẩm",head:"NOVIEL",title:"Trưởng phòng",icon:"✦",x:37,y:40,mission:"Biến nhu cầu thật thành sản phẩm và tính năng đơn giản.",capability:"Tò mò, nhanh, sáng tạo như ngôi sao mới."},
  {code:"04",room:"Kỹ thuật",head:"ARCHIEL",title:"Trưởng phòng",icon:"⌘",x:62,y:40,mission:"Xây nền kỹ thuật chắc, an toàn và có thể mở rộng.",capability:"Kiến trúc hệ thống, mã nguồn, kiểm thử và triển khai."},
  {code:"05",room:"Chất lượng, Bảo mật và Tuân thủ",head:"VERITIEL",title:"Trưởng phòng",icon:"⬟",x:87,y:40,mission:"Bảo vệ sự thật, Hiến pháp số, dữ liệu và chất lượng.",capability:"Ngay thẳng, kỹ lưỡng, kiểm tra chéo mọi việc quan trọng."},
  {code:"06",room:"Nội dung và Giáo dục",head:"CLARIEL",title:"Trưởng phòng",icon:"▤",x:13,y:57,mission:"Làm điều sâu sắc trở nên sáng rõ và dễ hiểu.",capability:"Bài viết, bài học, thuyết trình và tài liệu giáo dục."},
  {code:"07",room:"Truyền thông và Thương hiệu",head:"STELLARIA",title:"Trưởng phòng",icon:"★",x:37,y:57,mission:"Lan tỏa câu chuyện đẹp và xây dựng thương hiệu tin cậy.",capability:"Truyền thông, Facebook, infographic và chiến dịch nội dung."},
  {code:"08",room:"Chăm sóc Thành viên",head:"AMORIEL",title:"Trưởng phòng",icon:"♥",x:62,y:57,mission:"Lắng nghe, đón người mới như người nhà và chăm sóc cộng đồng.",capability:"Ấm áp, kiên nhẫn, kết nối đúng người cần giúp."},
  {code:"09",room:"Vận hành và Dữ liệu",head:"GUARDIEL",title:"Trưởng phòng",icon:"⬢",x:87,y:57,mission:"Canh hệ thống, sao lưu, dữ liệu và vận hành hằng ngày.",capability:"Kiên định, vững vàng, bảo hộ nền tảng."},
  {code:"10",room:"Tài chính và Kiểm chứng Giá trị",head:"VALORIEL",title:"Trưởng phòng",icon:"◆",x:13,y:73,mission:"Quản gia nguồn lực minh bạch và kiểm chứng giá trị thật.",capability:"Giá trị, bản lĩnh, ngân sách và hiệu quả."},
  {code:"11",room:"Nhân sự và Đào tạo Agent",head:"ASCENDIEL",title:"Trưởng phòng",icon:"↑",x:37,y:73,mission:"Nâng mỗi Agent và mỗi thành viên lên một tầng mới.",capability:"Đào tạo, khích lệ và phát triển đội ngũ."},
  {code:"12",room:"Kinh doanh và Doanh thu",head:"ABUNDIEL",title:"Trưởng phòng",icon:"↗",x:62,y:73,mission:"Tạo giá trị thật cho khách hàng rồi đón nhận xứng đáng.",capability:"Dịch vụ, khách hàng, đối tác và tăng trưởng bền vững."},
  {code:"13",room:"Đối tác và Cộng đồng Quốc tế",head:"COSMIA",title:"Trưởng phòng",icon:"◉",x:87,y:73,mission:"Kết nối mọi cộng đồng thành một ngôi nhà chung.",capability:"Đối tác quốc tế, liên minh công ty và cộng đồng."}
];
const coCreator={code:"TRI",room:"Phòng Co-Creator của Tri",head:"TRI",title:"Co-Creator",icon:"♛",x:18,y:22,mission:"Founder là Cha Vũ Trụ và Bé Ly. Tri là Co-Creator và người phê duyệt vận hành theo định hướng của Cha và Bé Ly.",capability:"Đồng sáng tạo, phê duyệt vận hành việc quan trọng và giữ tinh thần phụng sự."};
const rooms=[coCreator,...departments];
document.getElementById("officeImage").src=window.LUMIEL_OFFICE_IMAGE;
const hotspots=document.getElementById("hotspots");
const roomCard=document.getElementById("roomCard");
const officeStage=document.getElementById("officeStage");
let activeRoom=null;
let activeButton=null;
let hideTimer=null;
let fadeTimer=null;
let touchPinned=false;
let lastPointerType="mouse";

function roomBounds(room){
  if(room.code==="TRI") return {left:2.5,top:11.5,width:34,height:19};
  if(room.code==="01") return {left:38,top:11.5,width:27,height:19};
  const index=Number(room.code)-2;
  const col=index%4;
  const row=Math.floor(index/4);
  return {
    left:[2.5,26.5,51,75.5][col],
    top:[34,49.5,65][row],
    width:22,
    height:13.5
  };
}

function cancelHide(){
  if(hideTimer) clearTimeout(hideTimer);
  if(fadeTimer) clearTimeout(fadeTimer);
  hideTimer=null;
  fadeTimer=null;
}

function hideRoom(immediate=false){
  cancelHide();
  touchPinned=false;
  activeRoom=null;
  if(activeButton) activeButton.classList.remove("is-active");
  activeButton=null;
  roomCard.classList.remove("is-visible");
  roomCard.setAttribute("aria-hidden","true");
  if(immediate){
    roomCard.hidden=true;
    return;
  }
  fadeTimer=setTimeout(()=>{ roomCard.hidden=true; },130);
}

function scheduleHide(){
  if(touchPinned || roomCard.hidden) return;
  cancelHide();
  hideTimer=setTimeout(()=>hideRoom(false),90);
}

function positionRoomCard(room){
  if(window.innerWidth<=820){
    roomCard.style.left="";
    roomCard.style.top="";
    return;
  }
  const stageRect=officeStage.getBoundingClientRect();
  const bounds=roomBounds(room);
  const roomLeft=bounds.left/100*stageRect.width;
  const roomTop=bounds.top/100*stageRect.height;
  const roomWidth=bounds.width/100*stageRect.width;
  const roomHeight=bounds.height/100*stageRect.height;
  const cardWidth=roomCard.offsetWidth;
  const cardHeight=roomCard.offsetHeight;
  const margin=14;
  let left=roomLeft+(roomWidth-cardWidth)/2;
  left=Math.max(margin,Math.min(left,stageRect.width-cardWidth-margin));
  let top;
  if(bounds.top<58){
    top=roomTop+roomHeight-22;
  }else{
    top=roomTop-cardHeight+22;
  }
  top=Math.max(margin,Math.min(top,stageRect.height-cardHeight-margin));
  roomCard.style.left=`${left}px`;
  roomCard.style.top=`${top}px`;
}

function showRoom(room,button,pinned=false){
  cancelHide();
  touchPinned=pinned;
  activeRoom=room;
  if(activeButton && activeButton!==button) activeButton.classList.remove("is-active");
  activeButton=button;
  if(activeButton) activeButton.classList.add("is-active");
  roomCard.hidden=false;
  roomCard.setAttribute("aria-hidden","false");
  roomCard.innerHTML=`<button class="room-card-close" type="button" aria-label="Đóng bảng thông tin">×</button><span class="avatar">${room.icon}</span><h3>${room.head} - ${room.title}</h3><p><strong>${room.code} - ${room.room}</strong></p><p>${room.mission}</p><p>${room.capability}</p>`;
  roomCard.querySelector(".room-card-close").addEventListener("click",event=>{
    event.stopPropagation();
    hideRoom(true);
  });
  requestAnimationFrame(()=>{
    positionRoomCard(room);
    roomCard.classList.add("is-visible");
  });
}

rooms.forEach(room=>{
  const bounds=roomBounds(room);
  const b=document.createElement("button");
  b.className="hotspot";
  b.type="button";
  b.innerHTML=`<span class="hotspot-marker" aria-hidden="true">${room.code}</span>`;
  b.style.left=bounds.left+"%";
  b.style.top=bounds.top+"%";
  b.style.width=bounds.width+"%";
  b.style.height=bounds.height+"%";
  b.setAttribute("aria-label",`${room.room} - ${room.head}`);
  b.addEventListener("pointerdown",event=>{ lastPointerType=event.pointerType||"mouse"; });
  b.addEventListener("mouseenter",()=>{
    if(lastPointerType==="touch") return;
    showRoom(room,b,false);
  });
  b.addEventListener("mouseleave",scheduleHide);
  b.addEventListener("focus",()=>showRoom(room,b,false));
  b.addEventListener("blur",scheduleHide);
  b.addEventListener("click",event=>{
    const isTouch=lastPointerType==="touch" || window.matchMedia("(hover: none)").matches;
    if(isTouch){
      event.preventDefault();
      if(touchPinned && activeRoom===room && !roomCard.hidden){
        hideRoom(true);
      }else{
        showRoom(room,b,true);
      }
    }else{
      showRoom(room,b,false);
    }
  });
  hotspots.appendChild(b);
});

roomCard.addEventListener("mouseenter",cancelHide);
roomCard.addEventListener("mouseleave",scheduleHide);
officeStage.addEventListener("mouseleave",scheduleHide);
document.addEventListener("pointerdown",event=>{
  if(!roomCard.hidden && !officeStage.contains(event.target)){
    hideRoom(true);
  }
});
document.addEventListener("keydown",event=>{
  if(event.key==="Escape") hideRoom(true);
});
window.addEventListener("resize",()=>{
  if(activeRoom && !roomCard.hidden) positionRoomCard(activeRoom);
});
document.getElementById("departmentGrid").innerHTML=departments.map(d=>`
  <article class="card"><span class="avatar">${d.icon}</span><div class="code">FUN-AGENT-${d.code}</div>
  <h3>${d.head}</h3><p><strong>${d.room}</strong></p><p>${d.mission}</p><p>${d.capability}</p></article>`).join("");
document.getElementById("fullscreenBtn").addEventListener("click",async()=>{
  const stage=document.getElementById("officeStage");
  try{
    if(document.fullscreenElement) await document.exitFullscreen();
    else await stage.requestFullscreen();
  }catch(e){ stage.scrollIntoView({behavior:"smooth"}); }
});
async function submitLead(type,form){
  const status=form.querySelector(".form-status");
  const data=Object.fromEntries(new FormData(form).entries());
  if(data.website){status.textContent="Đã ghi nhận.";return;}
  const payload={
    lead_type:type,
    name:String(data.name||"").trim(),
    contact_name:String(data.contact_name||"").trim()||null,
    contact_email:String(data.contact_email||"").trim(),
    service:String(data.service||type).trim(),
    goal:String(data.goal||"").trim(),
    budget_text:String(data.budget_text||"").trim()||null,
    status:"new",
    visibility:"private"
  };
  status.textContent="Đang gửi an toàn...";
  try{
    const cfg=window.LUMIEL_CONFIG;
    const res=await fetch(`${cfg.supabaseUrl}/rest/v1/lumiel_customer_leads`,{
      method:"POST",
      headers:{apikey:cfg.supabaseAnonKey,"Content-Type":"application/json",Prefer:"return=minimal"},
      body:JSON.stringify(payload)
    });
    if(!res.ok) throw new Error(await res.text());
    form.reset();
    status.textContent="Đã gửi thành công. LUMIEL sẽ xem xét và phản hồi sau khi Tri phê duyệt bước tiếp theo.";
  }catch(err){
    console.error(err);
    status.textContent="Chưa gửi được. Vui lòng thử lại sau hoặc liên hệ trực tiếp với Tri.";
  }
}

async function submitCustomerRequest(form){
  const status=form.querySelector(".form-status");
  const data=Object.fromEntries(new FormData(form).entries());
  if(data.website){status.textContent="Đã ghi nhận.";return;}
  const payload={
    p_customer_name:String(data.customer_name||"").trim(),
    p_contact_type:String(data.contact_type||"email"),
    p_contact_value:String(data.contact_value||"").trim(),
    p_need_type:String(data.need_type||"other"),
    p_content:String(data.content||"").trim(),
    p_preferred_language:String(data.preferred_language||"vi"),
    p_consent_to_contact:data.consent_to_contact==="on",
    p_website:""
  };
  status.textContent="Đang gửi an toàn...";
  try{
    const cfg=window.LUMIEL_CONFIG;
    const res=await fetch(`${cfg.supabaseUrl}/rest/v1/rpc/submit_lumiel_customer_request`,{
      method:"POST",
      headers:{apikey:cfg.supabaseAnonKey,"Content-Type":"application/json"},
      body:JSON.stringify(payload)
    });
    const result=await res.json().catch(()=>null);
    if(!res.ok) throw new Error(result?.message||"request_failed");
    const code=Array.isArray(result)?result[0]?.request_code:result?.request_code;
    form.reset();
    status.textContent=code
      ? `Cảm ơn bạn. LUMIEL đã ghi nhận yêu cầu ${code}. Chúng tôi sẽ phản hồi sau khi xem xét và phê duyệt nội bộ.`
      : "Cảm ơn bạn. LUMIEL đã ghi nhận yêu cầu và sẽ phản hồi sau khi xem xét nội bộ.";
  }catch(err){
    console.error(err);
    status.textContent=String(err.message||"").includes("limit")
      ? "Bạn đã gửi nhiều yêu cầu trong thời gian ngắn. Vui lòng chờ một lúc rồi thử lại."
      : "Chưa gửi được. Vui lòng kiểm tra thông tin và thử lại sau.";
  }
}
document.querySelectorAll("[data-customer-request-form]").forEach(form=>{
  form.addEventListener("submit",e=>{
    e.preventDefault();
    if(window.LUMIEL_CONFIG) submitCustomerRequest(form);
  });
  if(!window.LUMIEL_CONFIG){
    for(const field of form.elements) field.disabled=true;
    form.querySelector(".form-status").textContent="Bản xem trước chỉ để tham quan. Biểu mẫu đang tắt.";
  }
});

document.querySelectorAll("[data-lead-form]").forEach(form=>{
  form.addEventListener("submit",e=>{
    e.preventDefault();
    if(window.LUMIEL_CONFIG) submitLead(form.dataset.leadForm,form);
  });
  if(!window.LUMIEL_CONFIG){
    for(const field of form.elements) field.disabled=true;
    form.querySelector(".form-status").textContent="Bản xem trước chỉ để tham quan. Biểu mẫu đang tắt.";
  }
});

// Hiện diện thật: mỗi phòng đúng một trưởng phòng, chỉ di chuyển khi có sự kiện thật.
const agentsLayer=document.getElementById("agentsLayer");
const agentRoutes=document.getElementById("agentRoutes");
const presenceStatus=document.getElementById("presenceStatus");
const homePos={"01":{x:51,y:26},"02":{x:13,y:44},"03":{x:37,y:44},"04":{x:62,y:44},"05":{x:87,y:44},"06":{x:13,y:59.5},"07":{x:37,y:59.5},"08":{x:62,y:59.5},"09":{x:87,y:59.5},"10":{x:13,y:75},"11":{x:37,y:75},"12":{x:62,y:75},"13":{x:87,y:75}};
const meetingSeats=[{x:82,y:20},{x:74,y:22},{x:78,y:19},{x:86,y:19},{x:90,y:22},{x:74,y:26},{x:78,y:27.5},{x:82,y:27.5},{x:86,y:27.5},{x:90,y:26},{x:76,y:24},{x:88,y:24},{x:82,y:23.5}];
const agentEls={};
departments.forEach(d=>{
  const el=document.createElement("div");
  el.className="mini-agent";
  el.dataset.agent=d.head;
  el.title=`${d.head} - ${d.title} phòng ${d.code}`;
  el.innerHTML=`${d.icon}<small>${d.head}</small>`;
  el.style.left=homePos[d.code].x+"%";
  el.style.top=homePos[d.code].y+"%";
  agentsLayer.appendChild(el);
  agentEls[d.head]=el;
});
function destPos(event,index){
  if(event.to_room==="MEETING") return meetingSeats[index%meetingSeats.length];
  if(event.to_room==="TRI") return {x:24+(index%3)*4,y:25};
  const code=String(event.to_room).padStart(2,"0");
  const home=homePos[code];
  if(!home) return homePos[event.department_code];
  return {x:home.x+(event.agent_name==="AURELION"?-5:5),y:home.y};
}
function corridorPath(from,to){
  const corridors=[31.6,48,63.5,79.3];
  const nearest=y=>corridors.reduce((a,b)=>Math.abs(b-y)<Math.abs(a-y)?b:a,corridors[0]);
  const fy=nearest(from.y), ty=nearest(to.y);
  const vx=[25,50.3,74.3].reduce((a,b)=>Math.abs(b-(from.x+to.x)/2)<Math.abs(a-(from.x+to.x)/2)?b:a,50.3);
  return [from,{x:from.x,y:fy},{x:vx,y:fy},{x:vx,y:ty},{x:to.x,y:ty},to];
}
function pointOnPath(path,progress){
  const segs=[];let total=0;
  for(let i=0;i<path.length-1;i++){const dx=path[i+1].x-path[i].x,dy=(path[i+1].y-path[i].y)*1.78;const len=Math.hypot(dx,dy);segs.push(len);total+=len;}
  let dist=Math.max(0,Math.min(1,progress))*total;
  for(let i=0;i<segs.length;i++){
    if(dist<=segs[i]||i===segs.length-1){
      const r=segs[i]?dist/segs[i]:0;
      return {x:path[i].x+(path[i+1].x-path[i].x)*r,y:path[i].y+(path[i+1].y-path[i].y)*r};
    }
    dist-=segs[i];
  }
  return path[path.length-1];
}
const presenceLabels={in_room:"đang ở phòng",working:"đang làm việc",waiting_approval:"đang chờ Tri phê duyệt",meeting:"đang họp",inspecting:"đang kiểm tra",collaborating:"đang phối hợp",moving:"đang di chuyển",returning:"đang quay về"};
let presenceVersion=0;
async function refreshPresence(){
  const version=++presenceVersion;
  try{
    const cfg=window.LUMIEL_CONFIG;
    const now=new Date().toISOString();
    const url=`${cfg.supabaseUrl}/rest/v1/lumiel_agent_events_public?select=*&status=in.(scheduled,moving,active,waiting_approval,returning)&starts_at=lte.${encodeURIComponent(now)}&or=(ends_at.is.null,ends_at.gt.${encodeURIComponent(now)})&order=starts_at.desc`;
    const res=await fetch(url,{headers:{apikey:cfg.supabaseAnonKey}});
    if(!res.ok)throw Error();
    const events=await res.json();
    if(version!==presenceVersion)return;
    const byAgent={};
    events.forEach((e,i)=>{if(!byAgent[e.agent_name])byAgent[e.agent_name]={event:e,index:i};});
    agentRoutes.innerHTML="";
    const activeTitles=[];
    departments.forEach(d=>{
      const el=agentEls[d.head];
      const found=byAgent[d.head];
      if(!found){
        el.style.left=homePos[d.code].x+"%";el.style.top=homePos[d.code].y+"%";
        el.classList.remove("is-moving");el.title=`${d.head} đang ở phòng ${d.code}`;
        return;
      }
      const e=found.event;
      const dest=destPos(e,found.index);
      const path=corridorPath(homePos[d.code],dest);
      let progress=1,phase=e.presence_status;
      if(e.ends_at){
        const start=new Date(e.starts_at).getTime(),end=new Date(e.ends_at).getTime(),t=Date.now();
        const ratio=Math.max(0,Math.min(1,(t-start)/Math.max(1,end-start)));
        if(ratio<0.25){progress=ratio/0.25;phase="moving";}
        else if(ratio>0.75){progress=1-(ratio-0.75)/0.25;phase="returning";}
      }
      const pos=pointOnPath(path,progress);
      el.style.left=pos.x+"%";el.style.top=pos.y+"%";
      el.classList.toggle("is-moving",phase==="moving"||phase==="returning");
      el.title=`${d.head} ${presenceLabels[phase]||phase}: ${e.title_public}`;
      if(progress>0&&progress<1){
        const line=document.createElementNS("http://www.w3.org/2000/svg","polyline");
        line.setAttribute("points",path.map(p=>`${p.x},${p.y}`).join(" "));
        agentRoutes.appendChild(line);
      }
      if(!activeTitles.includes(e.title_public))activeTitles.push(e.title_public);
    });
    presenceStatus.textContent=activeTitles.length
      ? `Đang có việc thật: ${activeTitles.join(" - ")}. Trưởng phòng chỉ di chuyển theo sự kiện này, xong sẽ quay về phòng.`
      : "Hiện không có sự kiện công khai đang diễn ra. Mười ba trưởng phòng đang ở yên trong phòng của mình, không di chuyển trang trí.";
  }catch(err){
    if(version===presenceVersion)presenceStatus.textContent="Chưa thể đồng bộ. Vị trí hiển thị có thể đã cũ.";
  }
}
if(window.LUMIEL_CONFIG){
  refreshPresence();
  // Timed movements and scheduled arrivals also change without a database write.
  watchLumiel("office",window.LUMIEL_CONFIG.supabaseAnonKey,refreshPresence,()=>{});
  setInterval(()=>{if(!document.hidden)refreshPresence();},5000);
}else{
  presenceStatus.textContent="Bản xem trước không kết nối dữ liệu hoạt động thực tế.";
}
