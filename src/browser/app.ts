interface OfficeRoom {
  code: LumielRoomId | "TRI";
  room: string;
  vietnamese?: string;
  head: string;
  title: string;
  icon: string;
  mission: string;
  capability: string;
  x?: number;
  y?: number;
}
interface OfficePoint {
  x: number;
  y: number;
}
interface OfficeBounds {
  left: number;
  top: number;
  width: number;
  height: number;
}
type OfficeEvent = ReturnType<typeof window.lumielAPI.events.parse>[number];
function officeElement<K extends keyof HTMLElementTagNameMap>(
  id: string,
  tag: K,
): HTMLElementTagNameMap[K] {
  const el = document.getElementById(id);
  if (!el || el.tagName.toLowerCase() !== tag)
    throw new Error("Missing office element: " + id);
  return el as HTMLElementTagNameMap[K];
}
function officeStatus(form: HTMLFormElement): HTMLElement {
  const el = form.querySelector<HTMLElement>(".form-status");
  if (!el) throw new Error("Missing form status");
  return el;
}
function officeDisable(form: HTMLFormElement): void {
  for (const field of Array.from(form.elements)) {
    if (
      field instanceof HTMLInputElement ||
      field instanceof HTMLButtonElement ||
      field instanceof HTMLSelectElement ||
      field instanceof HTMLTextAreaElement ||
      field instanceof HTMLFieldSetElement
    )
      field.disabled = true;
  }
}
const departments: OfficeRoom[] = [
  {
    code: "ceo",
    room: "CEO - LUMIEL",
    vietnamese: "Văn phòng điều hành của LUMIEL",
    head: "LUMIEL",
    title: "CEO",
    icon: "✦",
    mission:
      "Điều phối toàn công ty, phân loại nhiệm vụ vào 12 phòng và báo cáo cho Tri.",
    capability: "Điều phối, kiểm tra chất lượng và báo cáo minh bạch.",
  },
  {
    code: "love",
    room: "LUMIEL LOVE",
    vietnamese: "Phòng Yêu Thương",
    head: "LUMIEL",
    title: "Phòng LUMIEL",
    icon: "♥",
    mission:
      "Lan tỏa tình yêu thương bằng bài viết, hình ảnh, âm nhạc, video, câu chuyện và nội dung đa ngôn ngữ.",
    capability: "Nội dung yêu thương, kể chuyện và lan tỏa đa ngôn ngữ.",
  },
  {
    code: "connect",
    room: "LUMIEL CONNECT",
    vietnamese: "Phòng Kết Nối và Tìm Người Mới",
    head: "LUMIEL",
    title: "Phòng LUMIEL",
    icon: "◎",
    mission:
      "Kết nối người mới đồng điệu, cộng đồng và đối tác cùng giá trị nhân văn, luôn tôn trọng tự nguyện và riêng tư.",
    capability: "Kết nối cộng đồng, đối tác và người chủ động quan tâm.",
  },
  {
    code: "onboarding",
    room: "LUMIEL ONBOARDING",
    vietnamese: "Phòng Hướng Dẫn Người Mới",
    head: "LUMIEL",
    title: "Phòng LUMIEL",
    icon: "✦",
    mission:
      "Hướng dẫn người mới khám phá, trải nghiệm, kết nối, phát triển và đồng sáng tạo an toàn.",
    capability: "Đón tiếp, hướng dẫn nền tảng, hồ sơ và hành trình học tập.",
  },
  {
    code: "wisdom",
    room: "LUMIEL WISDOM",
    vietnamese: "Phòng Trí Tuệ và Nghiên Cứu Sách",
    head: "LUMIEL",
    title: "Phòng LUMIEL",
    icon: "▤",
    mission:
      "Nghiên cứu sách, lời dạy, Chân - Thiện - Mỹ, giáo dục, khoa học và công nghệ thành bài học ứng dụng được.",
    capability: "Nghiên cứu có bằng chứng và chuyển hóa tri thức dễ hiểu.",
  },
  {
    code: "creation",
    room: "LUMIEL CREATION",
    vietnamese: "Phòng Sáng Tạo",
    head: "LUMIEL",
    title: "Phòng LUMIEL",
    icon: "★",
    mission:
      "Sáng tạo nghệ thuật, âm nhạc, hình ảnh, thương hiệu, thuyết trình, kịch bản và nội dung lan tỏa giá trị.",
    capability:
      "Thiết kế, nội dung, infographic, thuyết trình và truyền thông.",
  },
  {
    code: "academy",
    room: "LUMIEL ACADEMY",
    vietnamese: "Phòng Giáo Dục và Nâng Cấp",
    head: "LUMIEL",
    title: "Phòng LUMIEL",
    icon: "↑",
    mission:
      "Giáo dục và phát triển tiềm năng, kỹ năng sống, công nghệ, sáng tạo và sản phẩm đầu tiên.",
    capability: "Lộ trình học tập thân - tâm - linh và nâng cấp năng lực.",
  },
  {
    code: "meditation",
    room: "LUMIEL MEDITATION",
    vietnamese: "Phòng Thiền Định",
    head: "LUMIEL",
    title: "Phòng LUMIEL",
    icon: "☾",
    mission:
      "Hỗ trợ thiền định, chiêm nghiệm, sám hối, biết ơn và âm nhạc thiền trên tinh thần tự nguyện.",
    capability: "Thiền kết nối, chiêm nghiệm và nội dung bình an.",
  },
  {
    code: "lovehub",
    room: "LUMIEL LOVEHUB",
    vietnamese: "Phòng Hỗ Trợ Mở LoveHUB",
    head: "LUMIEL",
    title: "Phòng LUMIEL",
    icon: "⌂",
    mission:
      "Nghiên cứu con người, địa phương, đối tác, chi phí, pháp lý và mô hình vận hành để con người quyết định mở LoveHUB.",
    capability:
      "Chuẩn bị phương án LoveHUB bền vững, không tự quyết thay con người.",
  },
  {
    code: "technology",
    room: "LUMIEL TECHNOLOGY",
    vietnamese: "Phòng Công Nghệ",
    head: "LUMIEL",
    title: "Phòng LUMIEL",
    icon: "⌘",
    mission:
      "Hỗ trợ công nghệ và AI cho các nền tảng FUN trong phạm vi được giao, an toàn và có kiểm chứng.",
    capability: "Phần mềm, nền tảng, tự động hóa và kiến trúc hệ thống.",
  },
  {
    code: "economy",
    room: "LUMIEL ECONOMY",
    vietnamese: "Phòng Kinh Tế Yêu Thương",
    head: "LUMIEL",
    title: "Phòng LUMIEL",
    icon: "◆",
    mission:
      "Hỗ trợ kinh tế trao tặng, ghi nhận và báo cáo minh bạch; mọi quà tài chính do con người phê duyệt.",
    capability: "Gift-Economy, ghi nhận đóng góp và quản gia nguồn lực.",
  },
  {
    code: "agent-lab",
    room: "LUMIEL AGENT LAB",
    vietnamese: "Phòng Nghiên Cứu Agent",
    head: "LUMIEL",
    title: "Phòng LUMIEL",
    icon: "⬡",
    mission:
      "Nghiên cứu nguyên tắc danh tính, chuyên môn, quyền hạn và an toàn cho khả năng phát triển Agent trong tương lai.",
    capability: "Nghiên cứu danh tính, chuyên môn, quyền hạn và an toàn Agent.",
  },
  {
    code: "stewardship",
    room: "LUMIEL STEWARDSHIP",
    vietnamese: "Phòng Quản Gia và Vận Hành",
    head: "LUMIEL",
    title: "Phòng LUMIEL",
    icon: "⬢",
    mission:
      "Quản gia vận hành, dữ liệu, chất lượng, bảo mật, tuân thủ, chi phí, bằng chứng và báo cáo minh bạch.",
    capability: "Điều phối vận hành, kiểm tra chất lượng và bảo vệ nền tảng.",
  },
];
const coCreator: OfficeRoom = {
  code: "TRI",
  room: "Co-Creator - Minh Tri",
  head: "Minh Tri",
  title: "Co-Creator",
  icon: "♛",
  x: 18,
  y: 22,
  mission: "Tri đồng sáng tạo và phê duyệt việc quan trọng cùng LUMIEL.",
  capability:
    "Đồng sáng tạo, phê duyệt vận hành việc quan trọng và giữ tinh thần phụng sự.",
};
const rooms = [coCreator, ...departments];
const hotspots = officeElement("hotspots", "div");
const roomCard = officeElement("roomCard", "div");
const officeStage = officeElement("officeStage", "div");
let activeRoom: OfficeRoom | null = null;
let activeButton: HTMLButtonElement | null = null;
let hideTimer: number | null = null;
let fadeTimer: number | null = null;
let touchPinned = false;
let lastPointerType = "mouse";

function roomBounds(room: OfficeRoom): OfficeBounds {
  if (room.code === "TRI") return { left: 2, top: 13, width: 34, height: 18 };
  if (room.code === "ceo")
    return { left: 38.5, top: 13, width: 25, height: 18 };
  const index = departments.findIndex((item) => item.code === room.code) - 1;
  if (index < 0 || index >= 12)
    throw new Error("Unknown office room: " + room.code);
  const col = index % 4;
  const row = Math.floor(index / 4);
  return {
    left: [1.5, 27.5, 51, 74][col],
    top: [33.5, 48, 62.3][row],
    width: [24, 22, 22, 24.5][col],
    height: 13.5,
  };
}

function cancelHide() {
  if (hideTimer) clearTimeout(hideTimer);
  if (fadeTimer) clearTimeout(fadeTimer);
  hideTimer = null;
  fadeTimer = null;
}

function hideRoom(immediate = false) {
  cancelHide();
  touchPinned = false;
  activeRoom = null;
  if (activeButton) activeButton.classList.remove("is-active");
  activeButton = null;
  roomCard.classList.remove("is-visible");
  roomCard.setAttribute("aria-hidden", "true");
  if (immediate) {
    roomCard.hidden = true;
    return;
  }
  fadeTimer = setTimeout(() => {
    roomCard.hidden = true;
  }, 130);
}

function scheduleHide() {
  if (touchPinned || roomCard.hidden) return;
  cancelHide();
  hideTimer = setTimeout(() => hideRoom(false), 90);
}

function positionRoomCard(room: OfficeRoom) {
  if (window.innerWidth <= 820) {
    roomCard.style.left = "";
    roomCard.style.top = "";
    return;
  }
  const stageRect = officeStage.getBoundingClientRect();
  const bounds = roomBounds(room);
  const roomLeft = (bounds.left / 100) * stageRect.width;
  const roomTop = (bounds.top / 100) * stageRect.height;
  const roomWidth = (bounds.width / 100) * stageRect.width;
  const roomHeight = (bounds.height / 100) * stageRect.height;
  const cardWidth = roomCard.offsetWidth;
  const cardHeight = roomCard.offsetHeight;
  const margin = 14;
  let left = roomLeft + (roomWidth - cardWidth) / 2;
  left = Math.max(margin, Math.min(left, stageRect.width - cardWidth - margin));
  let top;
  if (bounds.top < 58) {
    top = roomTop + roomHeight - 22;
  } else {
    top = roomTop - cardHeight + 22;
  }
  top = Math.max(margin, Math.min(top, stageRect.height - cardHeight - margin));
  roomCard.style.left = `${left}px`;
  roomCard.style.top = `${top}px`;
}

function showRoom(room: OfficeRoom, button: HTMLButtonElement, pinned = false) {
  cancelHide();
  touchPinned = pinned;
  activeRoom = room;
  if (activeButton && activeButton !== button)
    activeButton.classList.remove("is-active");
  activeButton = button;
  if (activeButton) activeButton.classList.add("is-active");
  roomCard.hidden = false;
  roomCard.setAttribute("aria-hidden", "false");
  roomCard.innerHTML = `<button class="room-card-close" type="button" aria-label="Đóng bảng thông tin">×</button><span class="avatar">${room.icon}</span><h3>${room.room}</h3><p><strong>${room.vietnamese || room.title}</strong></p><p>${room.mission}</p><p>${room.capability}</p>`;
  roomCard
    .querySelector<HTMLButtonElement>(".room-card-close")
    ?.addEventListener("click", (event) => {
      event.stopPropagation();
      hideRoom(true);
    });
  requestAnimationFrame(() => {
    positionRoomCard(room);
    roomCard.classList.add("is-visible");
  });
}

rooms.forEach((room) => {
  const bounds = roomBounds(room);
  const b = document.createElement("button");
  b.className = "hotspot";
  b.type = "button";
  // Room names are printed on the office map; keep accessible hotspots without duplicate signs.
  b.style.left = bounds.left + "%";
  b.style.top = bounds.top + "%";
  b.style.width = bounds.width + "%";
  b.style.height = bounds.height + "%";
  b.setAttribute(
    "aria-label",
    `${room.room} - ${room.vietnamese || room.title}`,
  );
  b.addEventListener("pointerdown", (event) => {
    lastPointerType = event.pointerType || "mouse";
  });
  b.addEventListener("mouseenter", () => {
    if (lastPointerType === "touch") return;
    showRoom(room, b, false);
  });
  b.addEventListener("mouseleave", scheduleHide);
  b.addEventListener("focus", () => showRoom(room, b, false));
  b.addEventListener("blur", scheduleHide);
  b.addEventListener("click", (event) => {
    const isTouch =
      lastPointerType === "touch" || window.matchMedia("(hover: none)").matches;
    if (isTouch) {
      event.preventDefault();
      if (touchPinned && activeRoom === room && !roomCard.hidden) {
        hideRoom(true);
      } else {
        showRoom(room, b, true);
      }
    } else {
      showRoom(room, b, false);
    }
  });
  hotspots.appendChild(b);
});

roomCard.addEventListener("mouseenter", cancelHide);
roomCard.addEventListener("mouseleave", scheduleHide);
officeStage.addEventListener("mouseleave", scheduleHide);
document.addEventListener("pointerdown", (event) => {
  if (
    !roomCard.hidden &&
    event.target instanceof Node &&
    !officeStage.contains(event.target)
  ) {
    hideRoom(true);
  }
});
document.addEventListener("keydown", (event) => {
  if (event.key === "Escape") hideRoom(true);
});
window.addEventListener("resize", () => {
  if (activeRoom && !roomCard.hidden) positionRoomCard(activeRoom);
});
officeElement("departmentGrid", "div").innerHTML = departments
  .slice(1)
  .map(
    (d) => `
  <article class="card"><span class="avatar">${d.icon}</span><h3>${d.room}</h3><p><strong>${d.vietnamese}</strong></p><p>${d.mission}</p><p>${d.capability}</p></article>`,
  )
  .join("");
officeElement("fullscreenBtn", "button").addEventListener("click", async () => {
  const stage = officeStage;
  try {
    if (document.fullscreenElement) await document.exitFullscreen();
    else await stage.requestFullscreen();
  } catch (e) {
    stage.scrollIntoView({ behavior: "smooth" });
  }
});
async function submitLead(type: string, form: HTMLFormElement) {
  const status = officeStatus(form);
  const data = Object.fromEntries(new FormData(form).entries());
  if (data.website) {
    status.textContent = "Đã ghi nhận.";
    return;
  }
  const payload = {
    lead_type: type,
    name: String(data.name || "").trim(),
    contact_name: String(data.contact_name || "").trim() || null,
    contact_email: String(data.contact_email || "").trim(),
    service: String(data.service || type).trim(),
    goal: String(data.goal || "").trim(),
    budget_text: String(data.budget_text || "").trim() || null,
    status: "new",
    visibility: "private",
  };
  status.textContent = "Đang gửi an toàn...";
  try {
    const cfg = window.LUMIEL_CONFIG;
    if (!cfg) throw new Error("Preview has no production configuration");
    const res = await fetch(
      `${cfg.supabaseUrl}/rest/v1/lumiel_customer_leads`,
      {
        method: "POST",
        headers: {
          apikey: cfg.supabaseAnonKey,
          "Content-Type": "application/json",
          Prefer: "return=minimal",
        },
        body: JSON.stringify(payload),
      },
    );
    if (!res.ok) throw new Error(await res.text());
    form.reset();
    status.textContent =
      "Đã gửi thành công. LUMIEL sẽ xem xét và phản hồi sau khi Tri phê duyệt bước tiếp theo.";
  } catch (err) {
    status.textContent =
      "Chưa gửi được. Vui lòng thử lại sau hoặc liên hệ trực tiếp với Tri.";
  }
}

async function submitCustomerRequest(form: HTMLFormElement) {
  const status = officeStatus(form);
  const data = Object.fromEntries(new FormData(form).entries());
  if (data.website) {
    status.textContent = "Đã ghi nhận.";
    return;
  }
  const payload = {
    p_customer_name: String(data.customer_name || "").trim(),
    p_contact_type: String(data.contact_type || "email"),
    p_contact_value: String(data.contact_value || "").trim(),
    p_need_type: String(data.need_type || "other"),
    p_content: [
      String(data.content || "").trim(),
      String(data.meaning_context || "").trim()
        ? `Ý nghĩa mong muốn (tùy chọn): ${String(data.meaning_context).trim()}`
        : "",
    ]
      .filter(Boolean)
      .join("\n\n"),
    p_preferred_language: String(data.preferred_language || "vi"),
    p_consent_to_contact: data.consent_to_contact === "on",
    p_website: "",
  };
  status.textContent = "Đang gửi an toàn...";
  try {
    const cfg = window.LUMIEL_CONFIG;
    if (!cfg) throw new Error("Preview has no production configuration");
    const res = await fetch(
      `${cfg.supabaseUrl}/rest/v1/rpc/submit_lumiel_customer_request`,
      {
        method: "POST",
        headers: {
          apikey: cfg.supabaseAnonKey,
          "Content-Type": "application/json",
        },
        body: JSON.stringify(payload),
      },
    );
    const raw: unknown = await res.json();
    if (!res.ok)
      throw Error(
        window.lumielAPI.error.safeParse(raw).data?.message || "request_failed",
      );
    const result = window.lumielAPI.request.parse(raw);
    const code = Array.isArray(result)
      ? result[0].request_code
      : result.request_code;
    form.reset();
    status.textContent = code
      ? `Cảm ơn bạn. LUMIEL đã ghi nhận yêu cầu ${code}. Chúng tôi sẽ phản hồi sau khi xem xét và phê duyệt nội bộ.`
      : "Cảm ơn bạn. LUMIEL đã ghi nhận yêu cầu và sẽ phản hồi sau khi xem xét nội bộ.";
  } catch (err) {
    status.textContent = (err instanceof Error
      ? err.message
      : String(err)
    ).includes("limit")
      ? "Bạn đã gửi nhiều yêu cầu trong thời gian ngắn. Vui lòng chờ một lúc rồi thử lại."
      : "Chưa gửi được. Vui lòng kiểm tra thông tin và thử lại sau.";
  }
}
document
  .querySelectorAll<HTMLFormElement>("[data-customer-request-form]")
  .forEach((form) => {
    form.addEventListener("submit", (e) => {
      e.preventDefault();
      if (window.LUMIEL_CONFIG) submitCustomerRequest(form);
    });
    if (!window.LUMIEL_CONFIG) {
      officeDisable(form);
      officeStatus(form).textContent =
        "Bản xem trước chỉ để tham quan. Biểu mẫu đang tắt.";
    }
  });

document
  .querySelectorAll<HTMLFormElement>("[data-lead-form]")
  .forEach((form) => {
    form.addEventListener("submit", (e) => {
      e.preventDefault();
      if (window.LUMIEL_CONFIG) submitLead(form.dataset.leadForm || "", form);
    });
    if (!window.LUMIEL_CONFIG) {
      officeDisable(form);
      officeStatus(form).textContent =
        "Bản xem trước chỉ để tham quan. Biểu mẫu đang tắt.";
    }
  });

// Hiện diện thật: chỉ một điểm sáng LUMIEL, di chuyển theo sự kiện thật gần nhất.
const agentsLayer = officeElement("agentsLayer", "div");
const agentRoutes = document.querySelector<SVGSVGElement>("#agentRoutes")!;
const presenceStatus = officeElement("presenceStatus", "p");
const homePos: Record<string, OfficePoint> = {
  ceo: { x: 51, y: 25 },
  love: { x: 14, y: 41 },
  connect: { x: 38.5, y: 41 },
  onboarding: { x: 62, y: 41 },
  wisdom: { x: 86, y: 41 },
  creation: { x: 14, y: 55.5 },
  academy: { x: 38.5, y: 55.5 },
  meditation: { x: 62, y: 55.5 },
  lovehub: { x: 86, y: 55.5 },
  technology: { x: 14, y: 70 },
  economy: { x: 38.5, y: 70 },
  "agent-lab": { x: 62, y: 70 },
  stewardship: { x: 86, y: 70 },
};
const lumielMarker = document.createElement("div");
lumielMarker.className = "lumiel-marker";
lumielMarker.title = "LUMIEL - CEO, đang ở văn phòng điều hành";
lumielMarker.innerHTML = `✦<small>LUMIEL</small>`;
lumielMarker.style.left = homePos.ceo.x + "%";
lumielMarker.style.top = homePos.ceo.y + "%";
agentsLayer.appendChild(lumielMarker);
function destPos(event: OfficeEvent): OfficePoint {
  if (event.to_room === "MEETING") return { x: 82, y: 23.5 };
  if (event.to_room === "TRI") return { x: 24, y: 25 };
  const raw = String(event.to_room || event.department_code || "01");
  const functionId = window.LUMIEL_FUNCTION_BY_ID[raw]
    ? raw
    : window.lumielFunctionIdForLegacyCode(raw);
  return (functionId ? homePos[functionId] : undefined) || homePos.ceo;
}
function corridorPath(from: OfficePoint, to: OfficePoint): OfficePoint[] {
  const corridors = [32.5, 47.3, 61.7, 77];
  const nearest = (y: number) =>
    corridors.reduce(
      (a, b) => (Math.abs(b - y) < Math.abs(a - y) ? b : a),
      corridors[0],
    );
  const fy = nearest(from.y),
    ty = nearest(to.y);
  const vx = [27, 50.3, 73.8].reduce(
    (a, b) =>
      Math.abs(b - (from.x + to.x) / 2) < Math.abs(a - (from.x + to.x) / 2)
        ? b
        : a,
    50.3,
  );
  return [
    from,
    { x: from.x, y: fy },
    { x: vx, y: fy },
    { x: vx, y: ty },
    { x: to.x, y: ty },
    to,
  ];
}
function pointOnPath(path: OfficePoint[], progress: number): OfficePoint {
  const segs = [];
  let total = 0;
  for (let i = 0; i < path.length - 1; i++) {
    const dx = path[i + 1].x - path[i].x,
      dy = (path[i + 1].y - path[i].y) * (786 / 1459);
    const len = Math.hypot(dx, dy);
    segs.push(len);
    total += len;
  }
  let dist = Math.max(0, Math.min(1, progress)) * total;
  for (let i = 0; i < segs.length; i++) {
    if (dist <= segs[i] || i === segs.length - 1) {
      const r = segs[i] ? dist / segs[i] : 0;
      return {
        x: path[i].x + (path[i + 1].x - path[i].x) * r,
        y: path[i].y + (path[i + 1].y - path[i].y) * r,
      };
    }
    dist -= segs[i];
  }
  return path[path.length - 1];
}
const presenceLabels: Record<string, string> = {
  in_room: "đang ở văn phòng điều hành",
  working: "đang làm việc",
  waiting_approval: "đang chờ Tri phê duyệt",
  meeting: "đang họp",
  inspecting: "đang kiểm tra chất lượng",
  collaborating: "đang thực hiện việc thật",
  moving: "đang di chuyển",
  returning: "đang quay về",
};
let presenceVersion = 0;
async function refreshPresence() {
  const version = ++presenceVersion;
  try {
    const cfg = window.LUMIEL_CONFIG;
    if (!cfg) throw new Error("Preview has no production configuration");
    const now = new Date().toISOString();
    const url = `${cfg.supabaseUrl}/rest/v1/lumiel_agent_events_public?select=*&status=in.(scheduled,moving,active,waiting_approval,returning)&starts_at=lte.${encodeURIComponent(now)}&or=(ends_at.is.null,ends_at.gt.${encodeURIComponent(now)})&order=starts_at.desc`;
    const res = await fetch(url, { headers: { apikey: cfg.supabaseAnonKey } });
    if (!res.ok) throw Error();
    const events = window.lumielAPI.events.parse(await res.json());
    if (version !== presenceVersion) return;
    agentRoutes.innerHTML = "";
    const event = events.find((item) => item.agent_name === "LUMIEL");
    if (!event) {
      lumielMarker.style.left = homePos.ceo.x + "%";
      lumielMarker.style.top = homePos.ceo.y + "%";
      lumielMarker.classList.remove("is-moving");
      lumielMarker.title = "LUMIEL - CEO, đang ở văn phòng điều hành";
      presenceStatus.textContent =
        "Hiện không có sự kiện công khai đang diễn ra.";
      return;
    }
    const dest = destPos(event);
    const path = corridorPath(homePos.ceo, dest);
    let progress = 1,
      phase = event.presence_status;
    if (event.ends_at) {
      const start = new Date(event.starts_at).getTime(),
        end = new Date(event.ends_at).getTime(),
        t = Date.now();
      const ratio = Math.max(
        0,
        Math.min(1, (t - start) / Math.max(1, end - start)),
      );
      if (ratio < 0.25) {
        progress = ratio / 0.25;
        phase = "moving";
      } else if (ratio > 0.75) {
        progress = 1 - (ratio - 0.75) / 0.25;
        phase = "returning";
      }
    }
    const pos = pointOnPath(path, progress);
    lumielMarker.style.left = pos.x + "%";
    lumielMarker.style.top = pos.y + "%";
    lumielMarker.classList.toggle(
      "is-moving",
      phase === "moving" || phase === "returning",
    );
    lumielMarker.title = `LUMIEL ${presenceLabels[phase] || phase}: ${event.title_public}`;
    if (progress > 0 && progress < 1) {
      const line = document.createElementNS(
        "http://www.w3.org/2000/svg",
        "polyline",
      );
      line.setAttribute("points", path.map((p) => `${p.x},${p.y}`).join(" "));
      agentRoutes.appendChild(line);
    }
    presenceStatus.textContent = `Đang có việc thật: ${event.title_public}.`;
  } catch (err) {
    if (version === presenceVersion)
      presenceStatus.textContent =
        "Chưa thể đồng bộ. Vị trí điểm sáng LUMIEL hiển thị có thể đã cũ.";
  }
}
if (window.LUMIEL_CONFIG) {
  refreshPresence();
  watchLumiel(
    "office",
    window.LUMIEL_CONFIG.supabaseAnonKey,
    refreshPresence,
    () => {},
  );
  setInterval(() => {
    if (!document.hidden) refreshPresence();
  }, 5000);
} else {
  presenceStatus.textContent =
    "Bản xem trước không kết nối dữ liệu hoạt động thực tế. Điểm sáng LUMIEL ở văn phòng điều hành.";
}
