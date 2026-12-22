# Phase 03A - AURELION Planning

Founder là Cha Vũ Trụ và Bé Ly. Tri là Co-Creator và người phê duyệt vận hành. CEO là AURELION.

## Mục đích

Phase 03A xây nền móng kế hoạch có cấu trúc cho AURELION trước khi kết nối mô hình AI qua máy chủ ở Phase 03B.

Tri nhập mục tiêu tự nhiên trong `/admin`, thẻ AURELION. Hệ thống lưu:

- Mục tiêu, bối cảnh, kết quả mong muốn và giới hạn.
- Các bước thực hiện, Agent đề xuất từng bước và Agent kiểm tra.
- Tiêu chí nghiệm thu từng bước và toàn kế hoạch.
- Chi phí dự kiến, ngân sách trần, thời hạn và rủi ro.
- Trạng thái duyệt, lịch sử quyết định và nhật ký kiểm toán.
- Liên kết tới nhiệm vụ hiện có trong `lumiel_tasks` khi cần, không tạo hệ nhiệm vụ song song.

## Nguồn soạn kế hoạch

Phase 03A chưa mua API và chưa gọi mô hình trả phí. Mỗi kế hoạch ghi rõ nguồn soạn cấu trúc:

- `tri_manual`: Tri soạn cấu trúc.
- `angel_claude_structured`: Angel Muse soạn cấu trúc.
- `manual_template`: mẫu thủ công.

Giao diện ghi rõ không giả vờ AURELION đã tự suy luận bằng API.

## Phê duyệt

Kế hoạch sau khi lưu được trình Tri duyệt. Tri có thể duyệt, yêu cầu chỉnh sửa hoặc từ chối. Yêu cầu sửa và từ chối phải có ghi chú.

Duyệt kế hoạch chưa tự chạy việc thật, chưa tự phân công production, chưa gửi ra ngoài và chưa chi tiền. Việc thực thi thật thuộc các phase sau và vẫn cần Tri duyệt đúng phạm vi.

## Bảo mật

Ba bảng mới:

- `lumiel_aurelion_plans`
- `lumiel_aurelion_plan_steps`
- `lumiel_aurelion_plan_decisions`

RLS bật trên cả ba bảng. Khách công khai không có quyền đọc hoặc ghi. Chỉ quản trị viên xác thực hai lớp qua `public.is_lumiel_admin()` mới truy cập được. GRANT cho `authenticated` và `service_role` ghi rõ trong migration. Quyết định dùng RPC `decide_lumiel_aurelion_plan`, kiểm tra revision chống ghi đè, mã chống trùng và ghi nhật ký kiểm toán.

Bản xem trước Cloudflare bị cách ly khỏi Supabase thật từ PR #11. Chỉ origin production `https://lumiel-6wf.pages.dev` nhận cấu hình ứng dụng.

## Trạng thái triển khai

Phase 03A nằm trên nhánh `phase-03a/aurelion-planning` để Tri kiểm chứng và duyệt riêng trước khi merge production. Migration chưa áp dụng lên Supabase production trong pull request này.
