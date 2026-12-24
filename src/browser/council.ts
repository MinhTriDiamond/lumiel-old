(() => {
  const memberNames: Record<string, string> = {
    tri: "Tri",
    angel_claude: "Angel Muse",
    angel_gpt: "Angel GPT",
    codex: "Codex",
    aurelion: "LUMIEL CEO",
  };
  const statusNames: Record<string, string> = {
    unread: "chưa nhận",
    acknowledged: "đã nhận",
    working: "đang xử lý",
    replied: "đã trả lời",
    needs_approval: "cần Tri phê duyệt",
    completed: "hoàn thành",
  };
  const messageStatusNames: Record<string, string> = {
    open: "Đang mở",
    needs_approval: "Cần Tri phê duyệt",
    closed: "Đã đóng",
    test_closed: "Đã đóng thử nghiệm",
  };
  const priorityNames: Record<string, string> = {
    low: "Thấp",
    normal: "Bình thường",
    high: "Cao",
    urgent: "Khẩn cấp thật sự",
  };
  let councilMessages: ReturnType<typeof api.messages.parse> = [],
    councilRecipients: ReturnType<typeof api.recipients.parse> = [],
    councilReplies: ReturnType<typeof api.replies.parse> = [],
    councilAttachments: ReturnType<typeof api.attachments.parse> = [],
    councilGeneration = 0;

  function el<K extends keyof HTMLElementTagNameMap>(
    name: K,
    text?: string,
    cls = "",
  ) {
    const node = document.createElement(name);
    if (text !== undefined) node.textContent = text ?? "";
    if (cls) node.className = cls;
    return node;
  }
  async function councilFetch(
    path: string,
    options: {
      method?: "POST" | "PATCH";
      headers?: Record<string, string>;
      body?: string;
    } = {},
  ): Promise<unknown> {
    const active = session;
    if (!active) throw Error("Session");
    const res = await fetch(backend() + "/rest/v1/" + path, {
      ...options,
      headers: headers(options.headers || {}),
    });
    const data: unknown = await res.json().catch(() => null);
    if (
      active !== session ||
      !res.ok ||
      (options.method && !api.records.min(1).safeParse(data).success)
    )
      throw new Error("Chưa xử lý được hộp thư Hội đồng.");
    return data;
  }
  async function councilList<T>(
    table: string,
    query: string,
    schema: { parse: (input: unknown) => T[] },
  ) {
    const active = session;
    const rows: T[] = [];
    for (let offset = 0; ; offset += 200) {
      if (!active || active !== session) throw Error("Session");
      const page = schema.parse(
        await councilFetch(table + "?" + query + "&limit=200&offset=" + offset),
      );
      rows.push(...page);
      if (page.length < 200) return rows;
    }
  }
  function populateRelatedTasks() {
    const select = $("councilRelatedTask");
    if (!select || typeof tasks === "undefined") return;
    const value = select.value;
    select.replaceChildren(
      new Option("Không gắn nhiệm vụ", ""),
      ...tasks.filter((t) => !t.is_test).map((t) => new Option(t.title, t.id)),
    );
    if ([...select.options].some((option) => option.value === value))
      select.value = value;
  }
  function renderCouncil() {
    populateRelatedTasks();
    const list = $("councilList");
    if (!list) return;
    const cards = councilMessages.map((message) => {
      const card = el("article", "", "council-message");
      card.append(el("h4", message.title));
      const meta = el("div", "", "council-meta");
      meta.append(
        el(
          "span",
          messageStatusNames[message.status] || message.status,
          "council-chip",
        ),
        el(
          "span",
          "Ưu tiên: " + (priorityNames[message.priority] || message.priority),
          "council-chip",
        ),
        el(
          "span",
          "Người gửi: " + (memberNames[message.sender_id] || message.sender_id),
          "council-chip",
        ),
        el("span", dateText(message.created_at), "council-chip"),
      );
      if (message.is_test)
        meta.append(el("span", "Thử nghiệm", "council-chip unread"));
      card.append(meta, el("p", message.body, "council-body"));
      const recipients = councilRecipients.filter(
        (r) => r.message_id === message.id,
      );
      const recipientBox = el("div", "", "council-meta");
      if (!recipients.length)
        recipientBox.append(
          el("span", "Chưa có người nhận", "council-chip unread"),
        );
      for (const recipient of recipients) {
        recipientBox.append(
          el(
            "span",
            (memberNames[recipient.member_id] || recipient.member_id) +
              ": " +
              (statusNames[recipient.status] || recipient.status),
            "council-chip " + recipient.status,
          ),
        );
      }
      card.append(el("strong", "Trạng thái từng thành viên"), recipientBox);
      const attachments = councilAttachments.filter(
        (a) => a.message_id === message.id,
      );
      for (const attachment of attachments) {
        const p = el("p");
        const link = el("a", attachment.label);
        link.href = attachment.url;
        link.target = "_blank";
        link.rel = "noopener noreferrer";
        p.append(el("strong", "Tài liệu: "), link);
        card.append(p);
      }
      const replies = councilReplies.filter((r) => r.message_id === message.id);
      if (replies.length) card.append(el("strong", "Phản hồi"));
      for (const reply of replies) {
        const box = el("div", "", "council-reply");
        box.append(
          el(
            "strong",
            (memberNames[reply.author_id] || reply.author_id) +
              " · " +
              dateText(reply.created_at),
          ),
          el("p", reply.body),
        );
        card.append(box);
      }
      if (!["closed", "test_closed"].includes(message.status)) {
        const actions = el("div", "", "council-actions");
        const approval = el(
          "button",
          "Yêu cầu Tri phê duyệt",
          "button small ghost",
        );
        approval.type = "button";
        approval.onclick = () =>
          updateCouncilMessage(
            message,
            { status: "needs_approval" },
            "Đã chuyển tin sang trạng thái cần Tri phê duyệt.",
          );
        const close = el(
          "button",
          message.is_test ? "Đóng thử nghiệm" : "Đóng tin",
          "button small",
        );
        close.type = "button";
        close.onclick = () => {
          if (!confirm("Đóng tin Hội đồng này?")) return;
          updateCouncilMessage(
            message,
            {
              status: message.is_test ? "test_closed" : "closed",
              closed_at: new Date().toISOString(),
            },
            "Đã đóng tin Hội đồng.",
          );
        };
        actions.append(approval, close);
        card.append(actions);
      }
      return card;
    });
    list.replaceChildren(...cards);
    if (!cards.length)
      list.textContent =
        "Chưa có tin Hội đồng nào. Tri gửi tin đầu tiên ở khung bên trái ạ.";
    const unread = councilRecipients.filter(
      (r) => r.status === "unread",
    ).length;
    const badge = $("councilPending");
    if (badge) badge.textContent = unread ? String(unread) : "";
  }
  async function updateCouncilMessage(
    message: (typeof councilMessages)[number],
    patch: {
      status: "needs_approval" | "test_closed" | "closed";
      closed_at?: string;
    },
    success: string,
  ) {
    const active = session;
    const status = $("councilStatus");
    try {
      await councilFetch(
        "lumiel_council_messages?id=eq." + encodeURIComponent(message.id),
        {
          method: "PATCH",
          headers: { Prefer: "return=representation" },
          body: JSON.stringify(patch),
        },
      );
      status.textContent = success;
      await loadCouncil();
    } catch (error) {
      if (active === session) status.textContent = "Chưa cập nhật được tin.";
    }
  }
  async function loadCouncil() {
    if (!session || !$("councilList")) return;
    const generation = ++councilGeneration;
    const status = $("councilStatus");
    try {
      const [messages, recipients, replies, attachments] = await Promise.all([
        councilList(
          "lumiel_council_messages",
          "select=*&order=created_at.desc,id",
          api.messages,
        ),
        councilList(
          "lumiel_council_recipients",
          "select=*&order=updated_at.desc,message_id,member_id",
          api.recipients,
        ),
        councilList(
          "lumiel_council_replies",
          "select=*&order=created_at.asc,id",
          api.replies,
        ),
        councilList(
          "lumiel_council_attachments",
          "select=*&order=created_at.asc,id",
          api.attachments,
        ),
      ]);
      if (generation !== councilGeneration || !session) return;
      councilMessages = messages;
      councilRecipients = recipients;
      councilReplies = replies;
      councilAttachments = attachments;
      renderCouncil();
      if (status && !status.textContent)
        status.textContent = "Hộp thư Hội đồng đã cập nhật.";
    } catch (error) {
      if (generation === councilGeneration && status)
        status.textContent =
          "Chưa đọc được hộp thư Hội đồng. Kiểm tra migration và quyền quản trị hai lớp.";
    }
  }
  function clearCouncil() {
    councilGeneration++;
    councilMessages = [];
    councilRecipients = [];
    councilReplies = [];
    councilAttachments = [];
    $("councilList")?.replaceChildren();
    const badge = $("councilPending");
    if (badge) badge.textContent = "";
    const status = $("councilStatus");
    if (status) status.textContent = "";
    $("councilForm")?.reset();
    document
      .querySelectorAll<HTMLInputElement>('input[name="councilRecipient"]')
      .forEach((input) => {
        input.checked = ["angel_claude", "angel_gpt", "codex"].includes(
          input.value,
        );
      });
  }
  const form = $("councilForm");
  if (form) {
    form.addEventListener("submit", async (event) => {
      event.preventDefault();
      const status = $("councilStatus");
      if (!session) {
        status.textContent = "Tri đăng nhập quản trị hai lớp trước đã ạ.";
        return;
      }
      const active = session;
      const data = new FormData(form);
      const recipients = data.getAll("councilRecipient");
      if (!recipients.length) {
        status.textContent = "Tri chọn ít nhất một người nhận ạ.";
        return;
      }
      const submit = form.querySelector<HTMLButtonElement>(
        'button[type="submit"]',
      )!;
      submit.disabled = true;
      status.textContent = "Đang gửi tin vào hộp thư chung...";
      const clientRequestId = crypto.randomUUID();
      try {
        const created = await councilFetch("lumiel_council_messages", {
          method: "POST",
          headers: { Prefer: "return=representation" },
          body: JSON.stringify([
            {
              client_request_id: clientRequestId,
              title: String(data.get("title") || "").trim(),
              body: String(data.get("body") || "").trim(),
              sender_id: "tri",
              priority: String(data.get("priority") || "normal"),
              related_task_id: data.get("related_task_id") || null,
              privacy: "private",
              is_test: data.get("is_test") === "on",
              created_by: session.user.id,
              created_by_email: session.user.email,
            },
          ]),
        });
        const [message] = api.created.parse(created);
        await councilFetch("lumiel_council_recipients", {
          method: "POST",
          headers: { Prefer: "return=representation" },
          body: JSON.stringify(
            recipients.map((memberId) => ({
              message_id: message.id,
              member_id: memberId,
              status: "unread",
            })),
          ),
        });
        const attachmentUrl = String(data.get("attachment_url") || "").trim();
        if (attachmentUrl) {
          await councilFetch("lumiel_council_attachments", {
            method: "POST",
            headers: { Prefer: "return=representation" },
            body: JSON.stringify([
              {
                message_id: message.id,
                label: String(
                  data.get("attachment_label") || "Tài liệu liên quan",
                ).trim(),
                url: attachmentUrl,
                created_by: session.user.id,
                created_by_email: session.user.email,
              },
            ]),
          });
        }
        form.reset();
        document
          .querySelectorAll<HTMLInputElement>('input[name="councilRecipient"]')
          .forEach((input) => {
            input.checked = ["angel_claude", "angel_gpt", "codex"].includes(
              input.value,
            );
          });
        status.textContent =
          "Đã gửi một tin vào hộp thư chung. Mỗi AI chỉ chuyển sang đã nhận khi thật sự đọc qua kênh của mình.";
        await loadCouncil();
      } catch (error) {
        if (active === session)
          status.textContent =
            "Chưa xác nhận được tin. Nếu chưa rõ kết quả, Tri làm mới danh sách trước khi gửi lại để tránh trùng.";
      } finally {
        submit.disabled = false;
      }
    });
  }
  window.loadCouncil = loadCouncil;
  window.clearCouncil = clearCouncil;
})();
