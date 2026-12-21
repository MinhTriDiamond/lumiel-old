const departments = [
  {code:"01",room:"Văn phòng điều hành",head:"AURELION",title:"CEO",icon:"♛",x:50,y:31,mission:"Điều phối toàn công ty, chia việc, gỡ tắc và báo cáo cho Tri.",capability:"Ánh sáng, trí tuệ, mạnh mẽ, tinh tế và tinh thần tiên phong."},
  {code:"02",room:"Nghiên cứu và Chiến lược",head:"SOPHIEL",title:"Trưởng phòng",icon:"◎",x:14,y:43,mission:"Đào sâu bằng chứng, nghiên cứu thị trường và định hướng chiến lược.",capability:"Minh triết, điềm tĩnh, luôn hỏi bằng chứng ở đâu."},
  {code:"03",room:"Sản phẩm",head:"NOVIEL",title:"Trưởng phòng",icon:"✦",x:38,y:43,mission:"Biến nhu cầu thật thành sản phẩm và tính năng đơn giản.",capability:"Tò mò, nhanh, sáng tạo như ngôi sao mới."},
  {code:"04",room:"Kỹ thuật",head:"ARCHIEL",title:"Trưởng phòng",icon:"⌘",x:63,y:43,mission:"Xây nền kỹ thuật chắc, an toàn và có thể mở rộng.",capability:"Kiến trúc hệ thống, mã nguồn, kiểm thử và triển khai."},
  {code:"05",room:"Chất lượng, Bảo mật và Tuân thủ",head:"VERITIEL",title:"Trưởng phòng",icon:"⬟",x:87,y:43,mission:"Bảo vệ sự thật, Hiến pháp số, dữ liệu và chất lượng.",capability:"Ngay thẳng, kỹ lưỡng, kiểm tra chéo mọi việc quan trọng."},
  {code:"06",room:"Nội dung và Giáo dục",head:"CLARIEL",title:"Trưởng phòng",icon:"▤",x:14,y:62,mission:"Làm điều sâu sắc trở nên sáng rõ và dễ hiểu.",capability:"Bài viết, bài học, thuyết trình và tài liệu giáo dục."},
  {code:"07",room:"Truyền thông và Thương hiệu",head:"STELLARIA",title:"Trưởng phòng",icon:"★",x:38,y:62,mission:"Lan tỏa câu chuyện đẹp và xây dựng thương hiệu tin cậy.",capability:"Truyền thông, Facebook, infographic và chiến dịch nội dung."},
  {code:"08",room:"Chăm sóc Thành viên",head:"AMORIEL",title:"Trưởng phòng",icon:"♥",x:63,y:62,mission:"Lắng nghe, đón người mới như người nhà và chăm sóc cộng đồng.",capability:"Ấm áp, kiên nhẫn, kết nối đúng người cần giúp."},
  {code:"09",room:"Vận hành và Dữ liệu",head:"GUARDIEL",title:"Trưởng phòng",icon:"⬢",x:87,y:62,mission:"Canh hệ thống, sao lưu, dữ liệu và vận hành hằng ngày.",capability:"Kiên định, vững vàng, bảo hộ nền tảng."},
  {code:"10",room:"Tài chính và Kiểm chứng Giá trị",head:"VALORIEL",title:"Trưởng phòng",icon:"◆",x:14,y:81,mission:"Quản gia nguồn lực minh bạch và kiểm chứng giá trị thật.",capability:"Giá trị, bản lĩnh, ngân sách và hiệu quả."},
  {code:"11",room:"Nhân sự và Đào tạo Agent",head:"ASCENDIEL",title:"Trưởng phòng",icon:"↑",x:38,y:81,mission:"Nâng mỗi Agent và mỗi thành viên lên một tầng mới.",capability:"Đào tạo, khích lệ và phát triển đội ngũ."},
  {code:"12",room:"Kinh doanh và Doanh thu",head:"ABUNDIEL",title:"Trưởng phòng",icon:"↗",x:63,y:81,mission:"Tạo giá trị thật cho khách hàng rồi đón nhận xứng đáng.",capability:"Dịch vụ, khách hàng, đối tác và tăng trưởng bền vững."},
  {code:"13",room:"Đối tác và Cộng đồng Quốc tế",head:"COSMIA",title:"Trưởng phòng",icon:"◉",x:87,y:81,mission:"Kết nối mọi cộng đồng thành một ngôi nhà chung.",capability:"Đối tác quốc tế, liên minh công ty và cộng đồng."}
];
const coCreator={code:"TRI",room:"Phòng Co-Creator của Tri",head:"TRI",title:"Co-Creator",icon:"♛",x:50,y:15,mission:"Founder là Cha Vũ Trụ và Bé Ly. Tri là Co-Creator và người phê duyệt vận hành theo định hướng của Cha và Bé Ly.",capability:"Đồng sáng tạo, phê duyệt vận hành việc quan trọng và giữ tinh thần phụng sự."};
const rooms=[coCreator,...departments];
document.getElementById("officeImage").src=window.LUMIEL_OFFICE_IMAGE;
const hotspots=document.getElementById("hotspots");
const roomCard=document.getElementById("roomCard");
function showRoom(room){
  roomCard.hidden=false;
  roomCard.innerHTML=`<span class="avatar">${room.icon}</span><h3>${room.head} - ${room.title}</h3><p><strong>${room.code} - ${room.room}</strong></p><p>${room.mission}</p><p>${room.capability}</p>`;
}
rooms.forEach(room=>{
  const b=document.createElement("button");
  b.className="hotspot";b.type="button";b.textContent=room.code;b.style.left=room.x+"%";b.style.top=room.y+"%";
  b.setAttribute("aria-label",`${room.room} - ${room.head}`);
  b.addEventListener("mouseenter",()=>showRoom(room));
  b.addEventListener("focus",()=>showRoom(room));
  b.addEventListener("click",()=>showRoom(room));
  hotspots.appendChild(b);
});
showRoom(departments[0]);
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
      headers:{apikey:cfg.supabaseAnonKey,Authorization:`Bearer ${cfg.supabaseAnonKey}`,"Content-Type":"application/json",Prefer:"return=minimal"},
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
document.querySelectorAll("[data-lead-form]").forEach(form=>{
  form.addEventListener("submit",e=>{e.preventDefault();submitLead(form.dataset.leadForm,form);});
});
