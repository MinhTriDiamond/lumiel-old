import * as z from "zod";
const text = z.string(),
  id = text.min(1),
  optional = text.nullish();
const time = id.refine((v) => Number.isFinite(Date.parse(v)));
const record = z.record(text, z.unknown());
const request = z.object({
  request_code: text.regex(/^LUM-[0-9]{8}-[A-Z0-9]{6}$/),
});
const priority = z.enum(["low", "normal", "high", "urgent"]);
const amount = z.number().nonnegative().multipleOf(0.01);
const approval = z.enum(["tri_all", "tri_important", "none"]);
const legacy = text.regex(/^(0[1-9]|1[0-3])$/);

export const api = {
  session: z.object({
    access_token: id,
    expires_in: z.number().positive(),
    user: z.object({
      id,
      email: id,
      factors: z.array(z.object({ id, factor_type: id, status: id })).nullish(),
    }),
  }),
  challenge: z.object({ id }),
  enrollment: z.object({ id, totp: z.object({ secret: id, qr_code: id }) }),
  events: z.array(
    z.object({
      agent_name: text,
      to_room: text.nullable(),
      department_code: text.nullable(),
      presence_status: text,
      starts_at: time,
      ends_at: time.nullable(),
      title_public: text,
    }),
  ),
  request: z.union([request, z.array(request).length(1)]),
  records: z.array(record),
  agents: z.array(
    z.object({
      name: text,
      title: text,
      personality: optional,
      department_id: optional,
      avatar_symbol: text,
    }),
  ),
  departments: z.array(
    z.object({
      id,
      code: text,
      name: text,
      mission: text,
      capabilities: z.array(text),
    }),
  ),
  requests: z.array(
    z.object({
      request_code: id,
      customer_name: text,
      contact_type: text,
      contact_value: text,
      need_type: text,
      content: text,
      status: text,
      department_code: optional,
      draft_reply: optional,
      created_at: time,
    }),
  ),
  leads: z.array(
    z.object({ name: text, lead_type: text, service: optional, goal: text }),
  ),
  customerTasks: z.array(
    z.object({ customer_name: text, service: text, status: text }),
  ),
  approvals: z.array(z.object({ title: text, status: text, detail: optional })),
  history: z.array(
    z.object({
      agent_name: text,
      presence_status: text,
      status: text,
      title_public: text,
      from_room: optional,
      to_room: optional,
      created_at: time,
    }),
  ),
  memories: z.array(z.object({ title: text, content: text })),
  assignment: z.object({
    title: text,
    detail: text,
    scope: z.enum(["company", "ceo", "department", "multi"]),
    department_codes: z.array(legacy),
    primary_code: legacy,
    support_codes: z.array(legacy),
    reviewer_code: legacy,
    priority,
    due_at: time.nullable(),
    budget_cap: amount.max(999999999999.99),
    approval_level: approval,
    allowed_data: text,
    expected_result: text,
    acceptance_criteria: text,
    parent_id: id.nullable(),
    depends_on: id.nullable(),
  }),

  error: z.object({ message: text }),
  tasks: z.array(
    z.object({
      id,
      title: text,
      revision: z.number().int().nonnegative(),
      status: z.enum([
        "waiting_approval",
        "approved",
        "working",
        "needs_revision",
        "completed",
        "stopped",
        "test_closed",
      ]),
      priority,
      is_test: z.boolean(),
      approval_level: approval,
      due_at: time.nullish(),
      parent_id: optional,
      depends_on: optional,
      primary_code: optional,
      reviewer_code: optional,
      support_codes: z.array(text).nullish(),
      detail: optional,
      budget_cap: z.number().nonnegative().nullish(),
      cost_amount: z.number().nullish(),
      allowed_data: optional,
      expected_result: optional,
      acceptance_criteria: optional,
      revision_note: optional,
      deliverable: optional,
    }),
  ),
  logs: z.array(
    z.object({
      action: text,
      entity_type: text,
      entity_id: optional,
      actor_id: optional,
      created_at: time,
      detail: z.object({ status: optional, note: optional }).nullish(),
    }),
  ),
  messages: z.array(
    z.object({
      id,
      title: text,
      status: z.enum(["open", "needs_approval", "closed", "test_closed"]),
      priority,
      sender_id: id,
      created_at: time,
      is_test: z.boolean(),
      body: text,
    }),
  ),
  recipients: z.array(
    z.object({
      message_id: id,
      member_id: id,
      status: z.enum([
        "unread",
        "acknowledged",
        "working",
        "replied",
        "needs_approval",
        "completed",
      ]),
    }),
  ),
  replies: z.array(
    z.object({ message_id: id, author_id: id, created_at: time, body: text }),
  ),
  attachments: z.array(
    z.object({
      message_id: id,
      label: text,
      url: z.url({ protocol: /^https$/ }),
    }),
  ),
  inserted: z.array(z.object({ id })),
  created: z.array(z.object({ id })).length(1),
};
window.lumielAPI = api;
