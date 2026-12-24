if (location.hash.includes("access_token="))
  history.replaceState(null, "", location.pathname);
const cfg = window.LUMIEL_CONFIG;
const api = window.lumielAPI;
type Session = ReturnType<typeof api.session.parse>;
let session: Session | null = null;
function backend() {
  if (!cfg) throw Error("Preview");
  return cfg.supabaseUrl;
}
function formText(data: FormData) {
  const fields: Record<string, string> = {};
  for (const [k, v] of data) {
    if (typeof v !== "string") throw Error("Invalid field");
    fields[k] = v;
  }
  return fields;
}
let stopAdminSync: (() => void) | null = null;
let expiryTimer: number | undefined;
const adminTags = {
  authForm: "form",
  assignForm: "form",
  councilForm: "form",
  credentials: "fieldset",
  secondStep: "fieldset",
  email: "input",
  password: "input",
  otp: "input",
  togglePassword: "button",
  continue: "button",
  switchMode: "button",
  qr: "img",
  inspectionRoom: "select",
  stateFilter: "select",
  searchTasks: "input",
  showTests: "input",
  councilRelatedTask: "select",
} as const;
function $<K extends keyof typeof adminTags>(
  id: K,
): HTMLElementTagNameMap[(typeof adminTags)[K]];
function $(id: string): HTMLElement;
function $(id: string) {
  const node = document.getElementById(id);
  const tag = Object.entries(adminTags).find(([key]) => key === id)?.[1];
  if (!node || (tag && node.localName !== tag))
    throw Error("Invalid admin element " + id);
  return node;
}
function headers(extra: Record<string, string> = {}) {
  if (!cfg) throw Error("Preview");
  return {
    apikey: cfg.supabaseAnonKey,
    "Content-Type": "application/json",
    ...(session ? { Authorization: `Bearer ${session.access_token}` } : {}),
    ...extra,
  };
}
async function auth(
  path: string,
  body: Record<string, string>,
): Promise<unknown> {
  const res = await fetch(`${backend()}/auth/v1/${path}`, {
    method: "POST",
    headers: headers(),
    body: JSON.stringify(body),
  });
  const data: unknown = await res.json();
  if (!res.ok) throw new Error("Đăng nhập chưa thành công");
  return data;
}
function row(title: unknown, ...lines: unknown[]) {
  const item = document.createElement("div");
  const heading = document.createElement("strong");
  heading.textContent = String(title ?? "");
  item.append(heading);
  for (const line of lines)
    item.append(document.createElement("br"), String(line ?? ""));
  return item;
}
async function loadTable<T>(
  table: string,
  el: HTMLElement,
  fields: string,
  schema: {
    safeParse: (
      input: unknown,
    ) => { success: true; data: T[] } | { success: false };
  },
  render: (r: T) => HTMLElement,
) {
  const active = session;
  const res = await fetch(
    backend() +
      "/rest/v1/" +
      table +
      "?select=" +
      fields +
      "&order=created_at.desc&limit=30",
    { headers: headers() },
  ).catch(() => null);
  const result = schema.safeParse(await res?.json().catch(() => null));
  if (!active || active !== session) return;
  if (!res?.ok || !result.success) {
    el.textContent = "Không thể đọc dữ liệu.";
    return;
  }
  const data = result.data;
  el.replaceChildren(...data.map(render));
  if (!data.length) el.textContent = "Chưa có dữ liệu.";
}
async function loadAdmin(background = false) {
  $("adminPanel").hidden = false;
  await Promise.allSettled([
    loadAssignTasks(background === true),
    window.loadCouncil?.(),
    loadTable(
      "lumiel_customer_requests",
      $("customerRequestsList"),
      "request_code,customer_name,contact_type,contact_value,need_type,content,status,department_code,draft_reply,created_at",
      api.requests,
      (r) =>
        row(
          r.request_code + " - " + r.customer_name,
          "Ghi nhận lúc " + new Date(r.created_at).toLocaleString("vi-VN"),
          r.status,
          r.need_type,
          r.contact_type + ": " + r.contact_value,
          r.content,
          r.department_code
            ? window.lumielLegacyDisplay(r.department_code)
            : "Chưa phân loại",
          r.draft_reply ? "Nháp: " + r.draft_reply : "Chưa có nháp",
        ),
    ),
    loadTable(
      "lumiel_customer_leads",
      $("leadsList"),
      "name,lead_type,service,goal",
      api.leads,
      (r) => row(r.name, r.lead_type, r.service, r.goal),
    ),
    loadTable(
      "lumiel_customer_tasks",
      $("tasksList"),
      "customer_name,status,service",
      api.customerTasks,
      (r) => row(r.customer_name, r.status, r.service),
    ),
    loadTable(
      "lumiel_approvals",
      $("approvalsList"),
      "title,status,detail",
      api.approvals,
      (r) => row(r.title, r.status, r.detail),
    ),
    loadTable(
      "lumiel_agent_events",
      $("eventsList"),
      "agent_name,presence_status,status,title_public,from_room,to_room,created_at",
      api.history,
      (r) =>
        row(
          "Bản ghi lịch sử · hiển thị V2.3: LUMIEL",
          "Ghi nhận lúc " + new Date(r.created_at).toLocaleString("vi-VN"),
          r.presence_status,
          r.status,
          r.title_public,
          r.from_room + " đến " + r.to_room,
        ),
    ),
    loadTable(
      "lumiel_memories",
      $("memoriesList"),
      "title,content",
      api.memories,
      (r) => row(r.title, r.content),
    ),
  ]);
}
const login = $("authForm");
const togglePassword = $("togglePassword");
function setPasswordVisible(visible: boolean) {
  const action = visible ? "Ẩn" : "Hiện";
  $("password").type = visible ? "text" : "password";
  togglePassword.querySelector("span")!.textContent = action;
  togglePassword.setAttribute("aria-label", action + " mật khẩu");
}
togglePassword.onclick = () =>
  setPasswordVisible($("password").type === "password");
window.addEventListener("blur", () => setPasswordVisible(false));
document.addEventListener("visibilitychange", () => {
  if (document.hidden) setPasswordVisible(false);
});
if (!cfg) {
  for (const field of login.elements) field.setAttribute("disabled", "");
  $("authStatus").textContent =
    "Bản xem trước không kết nối production. Đăng nhập đã tắt và không ghi dữ liệu.";
}
async function signOut() {
  const options = { method: "POST", headers: headers() };
  clearTimeout(expiryTimer);
  const previous = session;
  stopAdminSync?.();
  stopAdminSync = null;
  session = null;
  $("adminPanel").hidden = true;
  document
    .querySelectorAll("#adminPanel .list")
    .forEach((el) => el.replaceChildren());
  document
    .querySelectorAll<HTMLFormElement>("#adminPanel form")
    .forEach((form) => form.reset());
  clearDashboard();
  window.clearCouncil?.();
  login.reset();
  if (!previous) return true;
  try {
    return (await fetch(backend() + "/auth/v1/logout?scope=local", options)).ok;
  } catch {
    return false;
  }
}
let mode: "login" | "mfa" = "login";
let factorPath = "";
function showStep(next: "login" | "mfa") {
  setPasswordVisible(false);
  mode = next;
  const mfa = next === "mfa";
  $("credentials").disabled = $("credentials").hidden = mfa;
  $("secondStep").disabled = $("secondStep").hidden = !mfa;
  $("loginTitle").textContent = mfa ? "Xác thực hai bước" : "Đăng nhập";
  $("continue").textContent = mfa ? "Xác nhận" : "Tiếp tục";
  $("switchMode").hidden = next !== "mfa";
  $("switchMode").textContent = "Quay lại đăng nhập";
  $("password").autocomplete = "current-password";
  $("password").minLength = 1;
  $("password").value = $("otp").value = "";
  if (!mfa) {
    factorPath = "";
    $("enrollment").hidden = true;
    $("manual").textContent = "";
    $("qr").removeAttribute("src");
  }
}
function busy(value: boolean) {
  $("continue").disabled = $("switchMode").disabled = value;
}
async function resetLogin(message: string) {
  busy(true);
  const revoked = await signOut();
  showStep("login");
  login.hidden = false;
  $("authStatus").textContent =
    message + (revoked ? "" : " Chưa xác nhận thu hồi phiên trên máy chủ.");
  busy(false);
}
$("switchMode").onclick = () => {
  if (mode === "mfa") return resetLogin("");
};
async function startMfa() {
  if (!session) throw Error("Session");
  let factorId = session.user.factors?.find(
    (f) => f.factor_type === "totp" && f.status === "verified",
  )?.id;
  if (!factorId) {
    const factor = api.enrollment.parse(
      await auth("factors", { factor_type: "totp", issuer: "LUMIEL" }),
    );
    factorId = factor.id;
    const { secret, qr_code } = factor.totp;
    $("manual").textContent = secret;
    $("qr").src = qr_code.startsWith("data:image/svg+xml")
      ? qr_code
      : "data:image/svg+xml;charset=utf-8," + encodeURIComponent(qr_code);
    $("enrollment").hidden = false;
  }
  factorPath = "factors/" + encodeURIComponent(factorId);
  showStep("mfa");
  $("authStatus").textContent = "Nhập mã gồm 6 chữ số trong vòng 5 phút.";
  $("otp").focus();
  expiryTimer = setTimeout(
    () => resetLogin("Phiên xác thực đã hết hạn."),
    300000,
  );
}
login.addEventListener("submit", async (e) => {
  e.preventDefault();
  if (!cfg || $("continue").disabled) return;
  setPasswordVisible(false);
  busy(true);
  $("authStatus").textContent = "Đang xác minh…";
  try {
    if (mode !== "mfa") {
      const credentials = {
        email: $("email").value.trim(),
        password: $("password").value,
      };
      $("password").value = "";
      session = api.session.parse(
        await auth("token?grant_type=password", credentials),
      );
      if (!session?.access_token) throw new Error("Session");
      await startMfa();
      return;
    }
    const active = session;
    const challenge = api.challenge.parse(
      await auth(factorPath + "/challenge", {}),
    );
    if (active !== session) return;
    const verified = api.session.parse(
      await auth(factorPath + "/verify", {
        challenge_id: challenge.id,
        code: $("otp").value,
      }),
    );
    if (active !== session) return;
    if (!verified.access_token) throw new Error("Session");
    session = verified;
    clearTimeout(expiryTimer);
    showStep("login");
    const check = await fetch(backend() + "/rest/v1/rpc/lumiel_admin_ready", {
      method: "POST",
      headers: headers(),
      body: "{}",
    });
    const ready = check.ok && (await check.json()) === true;
    if (session !== verified) return;
    if (!ready) {
      await resetLogin(
        "Không thể mở trang quản trị. Xác thực hai bước đã thành công, tài khoản cần được xác nhận quyền.",
      );
      return;
    }
    if (!(Number(session.expires_in) > 0)) throw new Error("Expired");
    expiryTimer = setTimeout(
      () => resetLogin("Phiên đăng nhập đã hết hạn."),
      Math.min(session.expires_in, 1800) * 1000,
    );
    login.hidden = true;
    stopAdminSync = watchLumiel(
      "admin",
      session.access_token,
      () => {
        if (!session) return;
        if (
          $("assignTasksList").querySelector("details[open]") ||
          view === "create"
        ) {
          $("boardStatus").textContent =
            "Tự cập nhật tạm dừng khi mở việc. Chọn Làm mới sau khi lưu.";
          return;
        }
        loadAdmin(true);
      },
      (live) => {
        $("syncState").textContent = live ? "● Trực tiếp" : "Đồng bộ định kỳ";
      },
    );
    await loadAdmin();
  } catch {
    if (mode === "mfa" && session) {
      $("otp").value = "";
      $("authStatus").textContent =
        "Chưa xác minh được mã. Hãy thử mã mới hoặc quay lại đăng nhập.";
    } else {
      await resetLogin(
        "Yêu cầu chưa thành công. Kiểm tra thông tin và email xác nhận rồi thử lại.",
      );
    }
  } finally {
    busy(false);
  }
});
$("signOutBtn").onclick = () => resetLogin("Đã đăng xuất khỏi trình duyệt.");
const deptHeads = Object.fromEntries(
  ["ceo", ...window.LUMIEL_FUNCTIONS.map((f) => f.id)].map((id) => [
    id,
    window.LUMIEL_FUNCTION_BY_ID[id]?.name,
  ]),
);
const deptNames = Object.fromEntries(
  Object.keys(deptHeads).map((id) => [id, window.lumielFunctionLabel(id)]),
);
document.querySelectorAll(".dept-select,#inspectionRoom").forEach((sel) => {
  sel.replaceChildren(
    ...Object.keys(deptHeads).map((c) => new Option(deptNames[c], c)),
  );
});
if ($("inspectionRoom")) $("inspectionRoom").value = "creation";
async function insertRows(
  ...[table, rows]:
    | ["lumiel_agent_events", ReturnType<typeof eventRow>[]]
    | ["lumiel_tasks", ReturnType<typeof api.assignment.parse>[]]
) {
  if (!session) throw Error("Session");
  const res = await fetch(`${backend()}/rest/v1/${table}`, {
    method: "POST",
    headers: headers({ Prefer: "return=representation" }),
    body: JSON.stringify(rows),
  });
  const result = api.inserted.safeParse(await res?.json().catch(() => null));
  if (!res.ok || !result.success || result.data.length !== rows.length)
    throw new Error("Chưa ghi được dữ liệu, kiểm tra quyền quản trị");
  return result.data;
}
function eventRow(
  functionId: string,
  toFunctionId: string,
  type: string,
  presence: string,
  title: string,
  detail: string,
  minutes: number,
  offsetMin = 0,
) {
  if (!session) throw Error("Session");
  const start = new Date(Date.now() + offsetMin * 60000);
  const code = window.lumielLegacyCodeForFunction(functionId);
  const toRoom = ["MEETING", "TRI"].includes(toFunctionId)
    ? toFunctionId
    : window.lumielLegacyCodeForFunction(toFunctionId);
  const functionLabel = window.LUMIEL_FUNCTION_BY_ID[functionId]
    ? window.lumielFunctionLabel(functionId)
    : "";
  return {
    event_type: type,
    agent_name: "LUMIEL",
    department_code: code,
    from_room: code,
    to_room: toRoom,
    title_public:
      functionLabel && !title.includes(functionLabel)
        ? `${functionLabel}: ${title}`
        : title,
    detail_private: detail || null,
    presence_status: presence,
    status: type === "approval_wait" ? "waiting_approval" : "active",
    visibility: "public",
    starts_at: start.toISOString(),
    ends_at: new Date(start.getTime() + minutes * 60000).toISOString(),
    created_by: session.user.email,
  };
}
async function handleEventForm(
  id: string,
  build: (d: Record<string, string>) => ReturnType<typeof eventRow>[],
) {
  const form = document.getElementById(id);
  if (!(form instanceof HTMLFormElement)) return;
  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    const status = form.querySelector(".form-status")!;
    const active = session;
    if (!session) {
      status.textContent = "Tri đăng nhập quản trị trước đã ạ.";
      return;
    }
    status.textContent = "Đang tạo sự kiện thật...";
    try {
      const rows = build(formText(new FormData(form)));
      await insertRows("lumiel_agent_events", rows);
      if (active !== session) return;
      status.textContent = `Đã tạo ${rows.length} sự kiện thật. Chỉ một điểm sáng LUMIEL di chuyển đúng việc, xong quay về văn phòng điều hành.`;
      await loadAdmin();
    } catch (err) {
      if (active === session)
        status.textContent = "Chưa ghi được dữ liệu, kiểm tra quyền quản trị";
    }
  });
}
handleEventForm("meetingForm", (d) => [
  eventRow(
    "ceo",
    "MEETING",
    "meeting",
    "meeting",
    d.title,
    d.detail,
    Number(d.minutes),
  ),
]);
handleEventForm("inspectionForm", (d) => [
  eventRow(
    "ceo",
    d.room,
    "inspection",
    "inspecting",
    d.title,
    d.detail,
    Number(d.minutes),
  ),
]);
handleEventForm("taskForm", (d) => [
  eventRow(
    d.primary,
    d.primary,
    "task_assignment",
    "working",
    d.title,
    d.detail,
    Number(d.minutes),
    0,
  ),
]);
handleEventForm("approvalForm", (d) => [
  eventRow(
    d.dept,
    "TRI",
    "approval_wait",
    "waiting_approval",
    d.title,
    d.detail,
    Number(d.minutes),
  ),
]);

const deptChecks = $("deptChecks");
if (deptChecks) {
  deptChecks.replaceChildren(
    ...Object.keys(deptHeads).map((c) => {
      const label = document.createElement("label"),
        input = document.createElement("input");
      input.type = "checkbox";
      input.name = "dept";
      input.value = c;
      label.append(input, document.createTextNode(" " + deptNames[c]));
      return label;
    }),
  );
}
