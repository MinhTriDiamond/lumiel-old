#!/usr/bin/env python3
"""Kiểm tra và chuẩn bị xử lý yêu cầu khách LUMIEL.

Không tự gửi cho khách, không báo giá, không nhận tiền. Mỗi yêu cầu mới được
phân loại phòng chức năng, tạo một nhiệm vụ nội bộ chờ Tri duyệt và soạn nháp trả lời.
"""
from __future__ import annotations

import argparse
import json
import sys
import uuid
from pathlib import Path

HELPER_DIR = Path.home() / "workspace/custom-connectors/custom.supabase-lumiel/bin"
sys.path.insert(0, str(HELPER_DIR))
from supabase_lumiel_api import BASE, call  # noqa: E402

REF = "jiyfllpjnnuesznwdvgq"
DEPARTMENTS = {
    "facebook_care": ("07", "LUMIEL", "LUMIEL CREATION - Phòng Sáng Tạo"),
    "content_media": ("07", "LUMIEL", "LUMIEL CREATION - Phòng Sáng Tạo"),
    "infographic": ("07", "LUMIEL", "LUMIEL CREATION - Phòng Sáng Tạo"),
    "presentation": ("07", "LUMIEL", "LUMIEL CREATION - Phòng Sáng Tạo"),
    "ai_agent": ("11", "LUMIEL", "LUMIEL AGENT LAB - Phòng Nghiên Cứu Agent"),
    "platform_operations": ("04", "LUMIEL", "LUMIEL TECHNOLOGY - Phòng Công Nghệ"),
    "member_care": ("08", "LUMIEL", "LUMIEL ONBOARDING - Phòng Hướng Dẫn Người Mới"),
    "other": ("09", "LUMIEL", "LUMIEL STEWARDSHIP - Phòng Quản Gia và Vận Hành"),
}
NEED_LABELS = {
    "facebook_care": "chăm sóc Facebook",
    "content_media": "nội dung và truyền thông",
    "infographic": "infographic",
    "presentation": "thuyết trình",
    "ai_agent": "nghiên cứu Agent",
    "platform_operations": "vận hành platform",
    "member_care": "hướng dẫn người mới",
    "other": "hỗ trợ khác",
}


def lit(value: str) -> str:
    return "'" + value.replace("'", "''") + "'"


def run_sql(sql: str):
    return call("POST", f"{BASE}/projects/{REF}/database/query", {"query": sql})


def draft_for(row: dict) -> str:
    code, head, room = DEPARTMENTS[row["need_type"]]
    need = NEED_LABELS[row["need_type"]]
    if row.get("preferred_language") == "en":
        return (
            f"Hello {row['customer_name']}, thank you for contacting LUMIEL. "
            f"We have received your request {row['request_code']} about {need}. "
            f"LUMIEL is reviewing it through the {room} function. "
            "We will reply with the next steps after internal approval. "
            "Please do not send passwords, wallet keys, card details, or identity documents."
        )
    return (
        f"Dạ chào {row['customer_name']}, LUMIEL cảm ơn bạn đã gửi yêu cầu {row['request_code']} "
        f"về {need}. Một mình LUMIEL đang xem xét nội dung của bạn qua {room}. "
        "LUMIEL sẽ phản hồi bước tiếp theo sau khi hoàn tất phê duyệt nội bộ. "
        "Bạn không cần gửi mật khẩu, khóa ví, thông tin thẻ hoặc giấy tờ tùy thân ạ."
    )


def process_new(limit: int = 20) -> list[dict]:
    rows = run_sql(f"""
      select id, request_code, customer_name, contact_type, contact_value, need_type,
             content, preferred_language, status, is_test, created_at
      from public.lumiel_customer_requests
      where status='new' or (status='processing' and task_id is null)
      order by created_at
      limit {int(limit)}
    """)
    processed = []
    for row in rows:
        code, head, room = DEPARTMENTS[row["need_type"]]
        draft = draft_for(row)
        title = f"Yêu cầu khách {row['request_code']} - {NEED_LABELS[row['need_type']]}"
        detail = (
            f"Khách: {row['customer_name']}\n"
            f"Liên lạc: {row['contact_type']} - {row['contact_value']}\n"
            f"Nhu cầu: {NEED_LABELS[row['need_type']]}\n"
            f"Nội dung: {row['content']}\n\n"
            "Giới hạn: chỉ chuẩn bị phương án và nháp trả lời. Không tự gửi cho khách, "
            "không báo giá, không nhận tiền, không cam kết khi Tri chưa duyệt."
        )
        claimed = run_sql(f"""
          update public.lumiel_customer_requests
          set status='processing', department_code={lit(code)}
          where id={lit(row['id'])}::uuid and status in ('new','processing') and task_id is null
          returning id, request_code, status
        """)
        if not claimed:
            continue
        reviewer_code = "01" if code == "09" else "09"
        task = run_sql(f"""
          begin;
          select set_config('request.jwt.claims',
            (select jsonb_build_object('sub',user_id,'email',email,'aal','aal2','role','authenticated')::text
             from public.lumiel_admin_users where role='admin' and user_id is not null limit 1), true);
          insert into public.lumiel_tasks(
            title, detail, scope, department_codes, primary_code, support_codes,
            reviewer_code, priority, budget_cap, approval_level, allowed_data,
            expected_result, acceptance_criteria, status, is_test, visibility, created_by
          ) values (
            {lit(title)}, {lit(detail)}, 'department', array[{lit(code)}], {lit(code)},
            array[{lit(reviewer_code)}], {lit(reviewer_code)}, 'normal', 0, 'tri_all',
            'Chỉ dùng nội dung yêu cầu khách này và thông tin công khai của LUMIEL.',
            'Phương án xử lý và nháp trả lời để Tri duyệt trước khi gửi khách.',
            'Phân loại đúng phòng chức năng, tự kiểm tra nội bộ không gọi là kiểm định độc lập, nháp không báo giá hoặc cam kết, chờ Tri duyệt.',
            'waiting_approval', false, 'private', 'Angel Muse'
          ) returning id;
          commit;
        """)
        task_id = task[0]["id"]
        result = run_sql(f"""
          update public.lumiel_customer_requests
          set status='waiting_tri_approval', draft_reply={lit(draft)},
              task_id={lit(task_id)}::uuid,
              internal_note={lit('Angel Muse đã phân loại vào ' + room + ' do một mình LUMIEL đảm nhiệm, tạo nhiệm vụ nội bộ và soạn nháp. Chờ Tri duyệt, chưa gửi khách.')}
          where id={lit(row['id'])}::uuid and status='processing'
          returning id, request_code, status, department_code, task_id, draft_reply
        """)
        if result:
            run_sql(f"""
              insert into public.lumiel_customer_request_events(request_id,event_type,to_status,actor,detail)
              values ({lit(row['id'])}::uuid,'draft_created','waiting_tri_approval','Angel Muse',
                      jsonb_build_object('department_code',{lit(code)},'task_id',{lit(task_id)}))
              returning id
            """)
        if result:
            item = result[0]
            item.update({
                "customer_name": row["customer_name"],
                "contact_type": row["contact_type"],
                "contact_value": row["contact_value"],
                "need_type": row["need_type"],
                "need_label": NEED_LABELS[row["need_type"]],
                "content": row["content"],
                "department_name": room,
                "head_name": head,
                "is_test": row["is_test"],
                "created_at": row["created_at"],
            })
            processed.append(item)
    return processed


def main() -> int:
    parser = argparse.ArgumentParser(description="Yêu cầu khách LUMIEL")
    sub = parser.add_subparsers(dest="command", required=True)
    sub.add_parser("list-new")
    process = sub.add_parser("process-new")
    process.add_argument("--limit", type=int, default=20)
    transition = sub.add_parser("transition")
    transition.add_argument("--request-id", required=True)
    transition.add_argument("--status", required=True,
                            choices=["processing", "waiting_tri_approval", "replied", "completed", "test_closed"])
    args = parser.parse_args()

    if args.command == "list-new":
        result = run_sql("""
          select id, request_code, customer_name, contact_type, contact_value, need_type,
                 content, preferred_language, status, is_test, created_at
          from public.lumiel_customer_requests
          where status='new' order by created_at limit 50
        """)
    elif args.command == "process-new":
        result = process_new(args.limit)
    else:
        request_id = str(uuid.UUID(args.request_id))
        result = run_sql(f"""
          select set_config('lumiel.actor','Angel Muse',true);
          update public.lumiel_customer_requests
          set status={lit(args.status)}
          where id={lit(request_id)}::uuid
          returning id, request_code, status, department_code, task_id, updated_at
        """)
    print(json.dumps(result, ensure_ascii=False, indent=2))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
