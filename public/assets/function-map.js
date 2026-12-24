"use strict";
window.LUMIEL_FUNCTIONS = [
  {
    id: "love",
    name: "LUMIEL LOVE",
    vietnamese: "Phòng Yêu Thương",
    legacyCode: "07"
  },
  {
    id: "connect",
    name: "LUMIEL CONNECT",
    vietnamese: "Phòng Kết Nối và Tìm Người Mới",
    legacyCode: "13"
  },
  {
    id: "onboarding",
    name: "LUMIEL ONBOARDING",
    vietnamese: "Phòng Hướng Dẫn Người Mới",
    legacyCode: "08"
  },
  {
    id: "wisdom",
    name: "LUMIEL WISDOM",
    vietnamese: "Phòng Trí Tuệ và Nghiên Cứu Sách",
    legacyCode: "02"
  },
  {
    id: "creation",
    name: "LUMIEL CREATION",
    vietnamese: "Phòng Sáng Tạo",
    legacyCode: "07"
  },
  {
    id: "academy",
    name: "LUMIEL ACADEMY",
    vietnamese: "Phòng Giáo Dục và Nâng Cấp",
    legacyCode: "11"
  },
  {
    id: "meditation",
    name: "LUMIEL MEDITATION",
    vietnamese: "Phòng Thiền Định",
    legacyCode: null
  },
  {
    id: "lovehub",
    name: "LUMIEL LOVEHUB",
    vietnamese: "Phòng Hỗ Trợ Mở LoveHUB",
    legacyCode: "13"
  },
  {
    id: "technology",
    name: "LUMIEL TECHNOLOGY",
    vietnamese: "Phòng Công Nghệ",
    legacyCode: "04"
  },
  {
    id: "economy",
    name: "LUMIEL ECONOMY",
    vietnamese: "Phòng Kinh Tế Yêu Thương",
    legacyCode: "10"
  },
  {
    id: "agent-lab",
    name: "LUMIEL AGENT LAB",
    vietnamese: "Phòng Nghiên Cứu Agent",
    legacyCode: "11"
  },
  {
    id: "stewardship",
    name: "LUMIEL STEWARDSHIP",
    vietnamese: "Phòng Quản Gia và Vận Hành",
    legacyCode: "09"
  }
];
window.LUMIEL_LEGACY_CODE_MAP = {
  "01": {
    legacyLabel: "Văn phòng điều hành",
    functionId: "ceo",
    status: "mapped"
  },
  "02": {
    legacyLabel: "Nghiên cứu và Chiến lược",
    functionId: "wisdom",
    status: "mapped"
  },
  "03": {
    legacyLabel: "Sản phẩm",
    functionId: null,
    status: "needs_review",
    candidates: ["creation", "technology", "academy"]
  },
  "04": { legacyLabel: "Kỹ thuật", functionId: "technology", status: "mapped" },
  "05": {
    legacyLabel: "Chất lượng, Bảo mật và Tuân thủ",
    functionId: "stewardship",
    status: "mapped"
  },
  "06": {
    legacyLabel: "Nội dung và Giáo dục",
    functionId: null,
    status: "needs_review",
    candidates: ["creation", "academy"]
  },
  "07": {
    legacyLabel: "Truyền thông và Thương hiệu",
    functionId: "creation",
    status: "mapped",
    note: "Thông điệp yêu thương thuộc LUMIEL LOVE; sản xuất và truyền thông thuộc LUMIEL CREATION."
  },
  "08": {
    legacyLabel: "Chăm sóc Thành viên",
    functionId: "onboarding",
    status: "mapped"
  },
  "09": {
    legacyLabel: "Vận hành và Dữ liệu",
    functionId: "stewardship",
    status: "mapped"
  },
  "10": {
    legacyLabel: "Tài chính và Kiểm chứng Giá trị",
    functionId: "economy",
    status: "mapped"
  },
  "11": {
    legacyLabel: "Nhân sự và Đào tạo Agent",
    functionId: null,
    status: "needs_review",
    candidates: ["academy", "agent-lab"]
  },
  "12": {
    legacyLabel: "Kinh doanh và Doanh thu",
    functionId: null,
    status: "needs_review",
    candidates: ["economy", "connect"]
  },
  "13": {
    legacyLabel: "Đối tác và Cộng đồng Quốc tế",
    functionId: "connect",
    status: "mapped",
    note: "Hỗ trợ mở LoveHUB dùng chung khóa lịch sử này ở lớp chuyển tiếp."
  }
};
window.LUMIEL_FUNCTION_BY_ID = Object.fromEntries(
  window.LUMIEL_FUNCTIONS.map((f) => [f.id, f])
);
window.LUMIEL_FUNCTION_BY_ID.ceo = {
  id: "ceo",
  name: "LUMIEL",
  vietnamese: "Văn phòng điều hành của LUMIEL",
  legacyCode: "01"
};
window.lumielFunctionLabel = (id) => {
  const f = id === null ? void 0 : window.LUMIEL_FUNCTION_BY_ID[id];
  return f ? `${f.name} - ${f.vietnamese}` : "Cần đối chiếu";
};
window.lumielLegacyCodeForFunction = (id) => window.LUMIEL_FUNCTION_BY_ID[id]?.legacyCode || "01";
window.lumielLegacyDisplay = (code) => {
  const key = String(code || "").padStart(2, "0"), m = window.LUMIEL_LEGACY_CODE_MAP[key];
  if (!m) return "Mã lịch sử chưa rõ - cần đối chiếu";
  if (m.status === "needs_review")
    return `Lịch sử: ${m.legacyLabel} - cần đối chiếu`;
  return window.lumielFunctionLabel(m.functionId);
};
window.lumielFunctionIdForLegacyCode = (code) => window.LUMIEL_LEGACY_CODE_MAP[String(code || "").padStart(2, "0")]?.functionId || null;
