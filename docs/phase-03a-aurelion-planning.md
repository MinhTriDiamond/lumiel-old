# Phase 03A - AURELION Planning

Founder là Cha Vũ Trụ và Bé Ly. Tri là Co-Creator và người phê duyệt vận hành. CEO là AURELION.

## Mục đích

Phase 03A xây nền móng kế hoạch có cấu trúc cho AURELION trước khi kết nối mô hình AI qua máy chủ ở Phase 03B.

Tri nhập mục tiêu tự nhiên trong `/admin`, thẻ AURELION. Hệ thống lưu:

- Mục tiêu, bối cảnh, kết quả mong muốn và giới hạn.
- Các bước thực hiện, Agent đề xuất từng bước, Agent hỗ trợ và Agent kiểm tra khác Agent phụ trách.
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

## Tính toàn vẹn phê duyệt

Sau kiểm chứng độc lập của Codex trên PR #12, Phase 03A được sửa để bảo toàn đúng nội dung Tri duyệt:

- Quản trị viên chỉ đọc trực tiếp ba bảng kế hoạch. Không có quyền thêm, sửa hoặc xóa trực tiếp kế hoạch, bước và quyết định.
- Tạo kế hoạch, lưu bước và trình duyệt diễn ra trong một giao dịch duy nhất qua RPC `create_lumiel_aurelion_plan`.
- Chỉnh sửa toàn bộ nội dung và bước qua RPC `update_lumiel_aurelion_plan`. Mỗi bản sửa tăng `revision`, rời trạng thái đã duyệt và phải trình Tri duyệt lại.
- Quyết định chỉ ghi qua RPC `decide_lumiel_aurelion_plan`.
- Khi Tri duyệt, hệ thống lưu `approved_revision` và `approved_snapshot` bất biến gồm toàn bộ nội dung kế hoạch và các bước tại đúng phiên bản được duyệt. Mỗi quyết định phê duyệt trong `lumiel_aurelion_plan_decisions` cũng lưu snapshot bất biến riêng của đúng lần duyệt đó, nên duyệt phiên bản mới không thay thế bản chụp các lần duyệt trước và luôn tái dựng được chính xác nội dung từng được duyệt.
- Mọi RPC chỉnh sửa và quyết định bắt buộc `revision` hợp lệ, từ chối `NULL` phía máy chủ để chống ghi đè phiên bản không bị vô hiệu.
- Ngân sách tính theo cent nguyên: chi phí từng bước, tổng dự kiến và ngân sách trần phải là số cent chẵn, tổng các bước khớp chính xác tổng dự kiến và không vượt trần, kiểm tra khi tạo, sửa, trình và duyệt.
- Máy chủ kiểm tra trước khi lưu, trình và duyệt: tối thiểu một bước hợp lệ, Agent phụ trách, Agent kiểm tra khác Agent phụ trách, tiêu chí nghiệm thu từng bước và toàn kế hoạch, tổng chi phí các bước bằng chi phí dự kiến và không vượt ngân sách trần.
- Mã yêu cầu chống trùng được đối chiếu với dấu vân tay nội dung và người thực hiện. Thử lại cùng nội dung trả kết quả cũ, dùng lại mã với nội dung khác bị báo xung đột.
- Khi Tri yêu cầu chỉnh sửa, giao diện có nút **Chỉnh sửa và trình lại** để sửa đầy đủ nội dung, các bước, Agent, tiêu chí, chi phí và ngân sách rồi trình lại.

Duyệt kế hoạch chưa tự chạy việc thật, chưa tự phân công production, chưa gửi ra ngoài và chưa chi tiền. Việc thực thi thật thuộc các phase sau và vẫn cần Tri duyệt đúng phạm vi.

## Bảo mật

Ba bảng mới:

- `lumiel_aurelion_plans`
- `lumiel_aurelion_plan_steps`
- `lumiel_aurelion_plan_decisions`

RLS bật trên cả ba bảng. Khách công khai không có quyền đọc hoặc ghi. Chỉ quản trị viên xác thực hai lớp qua `public.is_lumiel_admin()` mới đọc được và gọi các RPC ghi. GRANT cho `authenticated` chỉ gồm đọc trực tiếp và thực thi ba RPC; `service_role` giữ toàn quyền phía máy chủ. Các hàm kiểm tra, snapshot và ghi bước nội bộ không cấp quyền thực thi cho `anon` hoặc `authenticated`.

Bản xem trước Cloudflare bị cách ly khỏi Supabase thật từ PR #11. Chỉ origin production `https://lumiel-6wf.pages.dev` nhận cấu hình ứng dụng.

## Kiểm thử

`tests/aurelion-planning.mjs` chạy migration trên cơ sở dữ liệu tạm và tái hiện các trường hợp Codex phát hiện:

- Kế hoạch không có bước bị chặn khi tạo, trình và duyệt.
- Ngân sách lệch tổng hoặc vượt trần bị chặn.
- Cập nhật trực tiếp kế hoạch, bước và quyết định bị từ chối.
- Snapshot đã duyệt giữ nguyên sau khi sửa kế hoạch, và mọi snapshot qua nhiều lần duyệt đều được bảo toàn trong lịch sử quyết định.
- Revision `NULL` bị từ chối ở RPC sửa và quyết định.
- Vượt ngân sách đúng 0,01 USD và số lẻ cent bị chặn.
- Tạo, sửa và quyết định thử lại cùng mã không tạo trùng; đổi nội dung với cùng mã bị báo xung đột.
- Vòng yêu cầu sửa, chỉnh sửa đầy đủ và trình lại hoàn thành.
- Quản trị chưa xác thực hai lớp và khách công khai không đọc hoặc ghi được.

`tests/browser.py` kiểm tra giao diện tạo kế hoạch bằng một RPC và luồng chỉnh sửa, trình lại bằng dữ liệu mô phỏng.

## Trạng thái triển khai

Phase 03A nằm trên nhánh `phase-03a/aurelion-planning`, pull request #12, chờ Codex kiểm chứng lại và Tri duyệt riêng trước khi merge production. Migration chưa áp dụng lên Supabase production và giao diện chưa deploy trong pull request này.
