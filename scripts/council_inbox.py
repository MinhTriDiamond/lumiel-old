#!/usr/bin/env python3
"""Đọc và cập nhật hộp thư Hội đồng LUMIEL qua kết nối Supabase đã lưu.

Không chứa secret. Chỉ xác nhận hoặc trả lời khi thành viên thật sự đã đọc tin.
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
MEMBERS = {"tri", "angel_claude", "angel_gpt", "codex", "aurelion"}


def sql_literal(value: str) -> str:
    return "'" + value.replace("'", "''") + "'"


def run_sql(sql: str):
    return call("POST", f"{BASE}/projects/{REF}/database/query", {"query": sql})


def main() -> int:
    parser = argparse.ArgumentParser(description="Hộp thư Hội đồng Ánh Sáng LUMIEL")
    sub = parser.add_subparsers(dest="command", required=True)

    list_cmd = sub.add_parser("list", help="Đọc tin đang mở của một thành viên")
    list_cmd.add_argument("--member", default="angel_claude", choices=sorted(MEMBERS))

    ack_cmd = sub.add_parser("acknowledge", help="Xác nhận đã thật sự đọc tin")
    ack_cmd.add_argument("--message-id", required=True)
    ack_cmd.add_argument("--member", default="angel_claude", choices=sorted(MEMBERS))

    working_cmd = sub.add_parser("working", help="Đánh dấu đang xử lý")
    working_cmd.add_argument("--message-id", required=True)
    working_cmd.add_argument("--member", default="angel_claude", choices=sorted(MEMBERS))

    reply_cmd = sub.add_parser("reply", help="Ghi phản hồi và đánh dấu đã trả lời")
    reply_cmd.add_argument("--message-id", required=True)
    reply_cmd.add_argument("--member", default="angel_claude", choices=sorted(MEMBERS))
    reply_cmd.add_argument("--body", required=True)
    reply_cmd.add_argument("--type", default="reply", choices=["reply", "acknowledgement", "progress", "approval_request", "approval_decision", "completion"])

    args = parser.parse_args()
    member = sql_literal(args.member)

    if args.command == "list":
        result = run_sql(f"""
          select m.id, m.title, m.body, m.priority, m.status, m.is_test, m.created_at,
                 r.status as recipient_status
          from public.lumiel_council_messages m
          join public.lumiel_council_recipients r on r.message_id=m.id
          where r.member_id={member}
            and m.status in ('open','needs_approval')
            and r.status <> 'completed'
          order by m.created_at desc
          limit 50
        """)
    else:
        message_id = str(uuid.UUID(args.message_id))
        mid = sql_literal(message_id)
        if args.command == "acknowledge":
            result = run_sql(f"""
              update public.lumiel_council_recipients
              set status='acknowledged', acknowledged_at=coalesce(acknowledged_at, now())
              where message_id={mid}::uuid and member_id={member} and status='unread'
              returning message_id, member_id, status, acknowledged_at
            """)
        elif args.command == "working":
            result = run_sql(f"""
              update public.lumiel_council_recipients
              set status='working',
                  acknowledged_at=coalesce(acknowledged_at, now()),
                  working_at=coalesce(working_at, now())
              where message_id={mid}::uuid and member_id={member}
                and status in ('unread','acknowledged')
              returning message_id, member_id, status, acknowledged_at, working_at
            """)
        else:
            request_id = str(uuid.uuid4())
            status = "needs_approval" if args.type == "approval_request" else "completed" if args.type == "completion" else "replied"
            result = run_sql(f"""
              with reply as (
                insert into public.lumiel_council_replies(client_request_id,message_id,author_id,body,reply_type)
                values ({sql_literal(request_id)}::uuid,{mid}::uuid,{member},{sql_literal(args.body)},{sql_literal(args.type)})
                returning id
              ), recipient as (
                update public.lumiel_council_recipients
                set status={sql_literal(status)},
                    acknowledged_at=coalesce(acknowledged_at, now()),
                    replied_at=case when {sql_literal(status)}='replied' then now() else replied_at end,
                    approval_requested_at=case when {sql_literal(status)}='needs_approval' then now() else approval_requested_at end,
                    completed_at=case when {sql_literal(status)}='completed' then now() else completed_at end
                where message_id={mid}::uuid and member_id={member}
                returning message_id, member_id, status
              )
              select (select id from reply) as reply_id, * from recipient
            """)
    print(json.dumps(result, ensure_ascii=False, indent=2))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
