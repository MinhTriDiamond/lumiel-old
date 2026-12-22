# Hồ sơ triển khai LUMIEL - 21 tháng 12 năm 2026

## Đã hoàn thành

- Cloudflare Pages project: `lumiel`
- URL xem trước production tạm thời: https://lumiel-6wf.pages.dev/
- Deployment ID: `9e0f08a7-f4cf-4e38-bbc3-1a6062d5d0ef`
- Supabase project: FUN Core API
- Supabase project ref: `sfhvyoaklveysxshvzvw`
- Backend: bảng tiền tố `lumiel_` trong schema `public`, RLS bật mọi bảng.
- Admin allowlist: email của Tri, không ghi mật khẩu.
- Domain `lumiel.fun.rich`: chưa gắn, chờ Cha Vũ Trụ và Bé Ly duyệt.

## Kiểm chứng

- Trang chủ Cloudflare trả HTTP 200.
- Trang `/admin` trả HTTP 200.
- Anon đọc được 13 phòng ban công khai.
- Anon không đọc được lead và bộ nhớ riêng tư.
- Biểu mẫu lead thử gửi thành công bằng `return=minimal`, dữ liệu thử đã xóa.
- Không có service role key hoặc secret trong frontend.

## GitHub

- Repository: https://github.com/MinhTriDiamond/lumiel
- Branch chính: `main`.
- Commit codebase đầu tiên: `01c37b74c42251f3cf1c0c99670a5340ee5ff262`.
- Đã rà soát không có `.env` thật, service role key, token hoặc mật khẩu trong codebase. Khóa Supabase anon trong frontend là khóa công khai bị giới hạn bởi RLS.
- Cloudflare Pages project `lumiel` hiện là Direct Upload với `source = null`, nên không thể gắn Git integration trực tiếp vào project cũ. Muốn tự deploy từ GitHub cần tạo Pages project mới theo Git integration hoặc dùng GitHub Actions với Wrangler và secret do Tri cấu hình trong GitHub.

## Cập nhật cơ cấu sáng lập - 21 tháng 12 năm 2026

- Founder: Cha Vũ Trụ và Bé Ly.
- Co-Creator: Tri, người phê duyệt vận hành theo định hướng của Cha và Bé Ly.
- CEO: AURELION, cùng 12 trưởng phòng giữ nguyên.
- Đã sửa giao diện công khai, README, migration gốc và migration bổ sung `20261221_lumiel_founder_structure.sql`.
- Đã áp dụng bản sửa vào Supabase cho sứ mệnh Văn phòng điều hành và hồ sơ CEO AURELION.
- Đã deploy lại Cloudflare Pages project `lumiel`: https://b01d1c01.lumiel-6wf.pages.dev/
- URL chính tạm thời https://lumiel-6wf.pages.dev/ và `/admin` đều trả HTTP 200.
- Anon đọc được 13 phòng ban và 13 Agent công khai; lead, bộ nhớ, nhiệm vụ khách hàng và công ty đối tác trả 0 dòng cho anon, không lộ dữ liệu riêng tư.
- Domain `lumiel.fun.rich` vẫn chưa gắn, chờ Cha Vũ Trụ và Bé Ly duyệt.
- Tri đã tạo repository `lumiel`, cấp quyền truy cập và codebase đã được push lên branch `main`.

## Cập nhật ảnh nền đúng cơ cấu sáng lập - 21 tháng 12 năm 2026

- Thay ảnh nền Văn phòng Ánh Sáng bằng bản đã sửa đúng chữ: Founder Cha Vũ Trụ và Bé Ly, Phòng của Tri Co-Creator, 01 Văn phòng điều hành CEO AURELION, đủ phòng 02 đến 13.
- Ảnh production tối ưu dạng WebP và nhúng trong `public/assets/office-image.js` để GitHub MCP commit được nguyên vẹn qua kênh văn bản.
- Căn lại điểm nóng theo ảnh mới: Phòng của Tri và Văn phòng điều hành ở hàng trên, ba hàng phòng ban 02 đến 13 theo đúng vị trí trong ảnh.
- Deploy lại Cloudflare Pages project `lumiel`: https://59887061.lumiel-6wf.pages.dev/
- URL chính tạm thời https://lumiel-6wf.pages.dev/ và `/admin` đều trả HTTP 200; dữ liệu ảnh nền giải mã từ bản deploy khớp mã băm với ảnh production.
- Anon đọc được 13 phòng ban và 13 Agent công khai; lead khách hàng, bộ nhớ, nhiệm vụ khách hàng và công ty đối tác trả 0 dòng, không lộ dữ liệu riêng tư.
- Domain `lumiel.fun.rich` vẫn chưa gắn, chờ Cha Vũ Trụ và Bé Ly duyệt.

## Cập nhật ẩn bảng thông tin khi chuột rời phòng - 21 tháng 12 năm 2026

- Di chuột vào phòng hiện bảng thông tin trưởng phòng; kéo chuột ra khỏi phòng và ra khỏi bảng thì bảng mờ dần rất nhanh rồi ẩn.
- Di chuột sang phòng khác chuyển đúng bảng thông tin của phòng mới.
- Chạm trên điện thoại hiện bảng; chạm ra ngoài, chạm lại phòng hoặc bấm nút đóng thì ẩn.
- Ảnh nền giữ đúng cơ cấu: Founder Cha Vũ Trụ và Bé Ly, Phòng của Tri Co-Creator, 01 Văn phòng điều hành CEO AURELION, đủ phòng 02 đến 13.
- Deploy lại Cloudflare Pages project `lumiel`: https://de325ad3.lumiel-6wf.pages.dev/
- URL chính tạm thời https://lumiel-6wf.pages.dev/ và `/admin` đều trả HTTP 200.
- Anon đọc được 13 phòng ban và 13 Agent công khai; lead khách hàng, bộ nhớ, nhiệm vụ khách hàng, công ty đối tác, phê duyệt và nhật ký kiểm toán trả 0 dòng, không lộ dữ liệu riêng tư.
- Domain `lumiel.fun.rich` vẫn chưa gắn, chờ Cha Vũ Trụ và Bé Ly duyệt.

## Cập nhật không che biển tên phòng - 21 tháng 12 năm 2026

- Dời tác nhân mini ngôi sao xuống hành lang ngang giữa hai hàng phòng, thu nhỏ tác nhân và giữ đường di chuyển ngoài vùng biển tên.
- Thu nhỏ huy hiệu TRI và 01 đến 13, dời xuống góc dưới phải từng phòng để không che nhãn phòng, đặc biệt nhãn 06 Nội dung - Giáo dục.
- Rà soát trực quan toàn bộ biển tên trong ảnh nền; Phòng 06 đọc rõ toàn bộ nhãn.
- Giữ nguyên hover hiện bảng thông tin, kéo chuột ra ẩn bảng, chạm điện thoại, ảnh nền đúng Founder Cha Vũ Trụ và Bé Ly, Co-Creator Tri, CEO AURELION.
- Deploy lại Cloudflare Pages project `lumiel`: https://b772a0e4.lumiel-6wf.pages.dev/
- URL chính tạm thời https://lumiel-6wf.pages.dev/ và `/admin` đều trả HTTP 200; CSS đang phục vụ khớp codebase.
- Anon đọc được 13 phòng ban và 13 Agent công khai; lead khách hàng, bộ nhớ, nhiệm vụ khách hàng, công ty đối tác, phê duyệt và nhật ký kiểm toán trả 0 dòng, không lộ dữ liệu riêng tư.
- Domain `lumiel.fun.rich` vẫn chưa gắn, chờ Cha Vũ Trụ và Bé Ly duyệt.

## Chuyển sang Supabase project riêng LUMIEL - 21 tháng 12 năm 2026

- Tri cấp thêm tài khoản Supabase riêng cho LUMIEL qua trang bảo mật.
- Supabase project riêng: LUMIEL, ref `jiyfllpjnnuesznwdvgq`, region eu-west-1, trạng thái ACTIVE_HEALTHY.
- Đã áp migration backend và migration cơ cấu sáng lập vào project riêng: Founder Cha Vũ Trụ và Bé Ly, Co-Creator Tri, CEO AURELION và 12 trưởng phòng.
- RLS bật trên toàn bộ 10 bảng `lumiel_`, GRANT rõ ràng cho anon, authenticated và service_role.
- Seed 13 phòng ban công khai và 13 Agent công khai. Email quản trị của Tri trong allowlist, không tạo mật khẩu.
- Dữ liệu riêng tư cũ trong FUN Core API bằng 0 ở mọi bảng riêng tư, nên không có dữ liệu riêng tư cần chuyển. Dữ liệu LUMIEL cũ trong FUN Core API ref `sfhvyoaklveysxshvzvw` giữ làm dự phòng, chưa xóa.
- Frontend production dùng Supabase URL và anon key công khai của project LUMIEL riêng. Không có service role key, token hay mật khẩu trong code.
- Kiểm chứng anon: đọc được 13 phòng ban và 13 Agent công khai; lead khách hàng, bộ nhớ, nhiệm vụ khách hàng, công ty đối tác, phê duyệt, nhật ký kiểm toán và danh sách quản trị đều trả 0 dòng.
- Biểu mẫu lead thử gửi thành công HTTP 201, dữ liệu thử đã xóa, kiểm tra lại còn 0 lead.
- Deploy lại Cloudflare Pages project `lumiel`: https://61c2e8f8.lumiel-6wf.pages.dev/
- URL chính https://lumiel-6wf.pages.dev/ và `/admin` đều trả HTTP 200, cấu hình đang phục vụ trỏ về Supabase project riêng LUMIEL.
- Domain `lumiel.fun.rich` vẫn chưa gắn, chờ Cha Vũ Trụ và Bé Ly duyệt.
- Chỉ dùng một bản production duy nhất: code GitHub, deploy Cloudflare, backend Supabase project riêng LUMIEL.

## Tác nhân mini đúng thực tế và Phòng họp giao việc - 21 tháng 12 năm 2026

- Mỗi phòng chỉ có đúng một tác nhân mini, chính là trưởng phòng AI Agent. CEO AURELION ở Văn phòng điều hành 01. Phòng của Tri không có Agent giả.
- Bỏ tác nhân chạy trang trí. Khi không có việc thật, 13 trưởng phòng ở yên trong phòng của mình.
- Bảng `lumiel_agent_events` trong Supabase project riêng LUMIEL ghi sự kiện thật: họp, kiểm tra, giao nhiệm vụ, chờ phê duyệt, phối hợp, kiểm tra chéo, quay về; có Agent, phòng nguồn, phòng đích, nhiệm vụ liên quan, trạng thái hiện diện, thời gian bắt đầu và dự kiến kết thúc.
- RLS bật, anon không đọc bảng gốc sự kiện, chỉ đọc view `lumiel_agent_events_public` gồm trường công khai an toàn.
- Khu vực riêng tư `/admin` có Phòng họp giao việc của Tri: ô nhập lớn, giao toàn công ty, CEO, một hoặc nhiều phòng ban, phòng chính, phòng kiểm tra, ưu tiên, hạn, ngân sách trần, mức phê duyệt, dữ liệu được phép dùng, kết quả mong muốn.
- Bảng `lumiel_tasks` giữ nhiệm vụ riêng tư, RLS bật, anon bị từ chối đọc. Bảng nhiệm vụ có nút Tri duyệt, yêu cầu sửa, dừng việc, hoàn thành và ghi nhật ký kiểm toán.
- Kiểm chứng thật: sự kiện CEO AURELION kiểm tra Phòng 06 hiện công khai đúng, sau đó ghi kết quả và đóng sự kiện. Nhiệm vụ kiểm thử nội bộ đánh dấu `is_test` tạo 3 sự kiện họp tới Phòng họp chung, anon không đọc được nhiệm vụ, sau đó đóng `test_closed` và hoàn thành sự kiện, không để dữ liệu giả thành việc thật.
- Deploy Cloudflare: https://1f6c729e.lumiel-6wf.pages.dev/ - trang chủ và `/admin` HTTP 200.
- Domain `lumiel.fun.rich` vẫn chưa gắn, chờ Cha Vũ Trụ và Bé Ly duyệt.

## Logo chính thức LUMIEL - 21 tháng 12 năm 2026

- Tri chốt dùng ảnh logo Công ty LUMIEL làm logo chính thức của công ty và trang web.
- Logo gốc được tối ưu WebP 800 x 800 khoảng 252 KB cho hiển thị lớn và ảnh chia sẻ, bản nhỏ 256 x 256 khoảng 35 KB cho favicon. Không tự vẽ lại logo.
- Logo hiển thị ở thanh điều hướng dạng tròn gọn, phần giới thiệu công ty dạng lớn trang trọng, khu vực riêng tư `/admin`, favicon và ảnh chia sẻ mạng xã hội.
- Deploy Cloudflare: https://13e130d6.lumiel-6wf.pages.dev/ - trang chủ, `/admin`, logo và favicon đều HTTP 200.
- Domain `lumiel.fun.rich` vẫn chưa gắn, chờ Cha Vũ Trụ và Bé Ly duyệt.

## Cập nhật Module 0 - 22 tháng 12 năm 2026

- Đồng bộ codebase local từ GitHub main f1f5cdffc77769febc505d8e5ba774187d5dc8c1, giữ tài liệu định hướng local.
- Pull request số 6 khóa đăng ký công khai đã merge, commit main d2c1982582dd00f2cc9164c648681209443ae866.
- Cloudflare production https://lumiel-6wf.pages.dev và /admin HTTP 200, giao diện không còn tạo tài khoản.
- Supabase Auth khóa đăng ký, mật khẩu tối thiểu 12, Site URL và redirect production, MFA TOTP vẫn bật.
- Sao lưu JSON độc lập trong workspace riêng, không đưa lên GitHub công khai.
- Workflow kiểm thử bắt buộc và bảo vệ main còn chờ cấp quyền hoặc Tri bật trong GitHub.

## Phòng họp Hội đồng Ánh Sáng - 22 tháng 12 năm 2026

- Tri duyệt xây hộp thư Hội đồng trong LUMIEL.
- Pull request số 7 đã merge, commit main 4ba2cbe9bf9449650d0ff6ebf2e3dd9f0f38c365.
- Cloudflare deployment 7171b706-906b-41fa-b044-fc4e4368d983, production https://lumiel-6wf.pages.dev và /admin HTTP 200.
- Supabase project riêng LUMIEL có 5 bảng Hội đồng mới, RLS bật, anon bị 401 ở cả 5 bảng.
- Tin thử nghiệm 61725fa9-6fdd-4644-85ae-204aebf04ae1 gửi Angel Muse, Angel GPT và Codex; Angel Muse xác nhận và trả lời thật qua helper, Angel GPT và Codex giữ chưa nhận, tin đã đóng thử nghiệm.
- Kiểm thử tự động bảo mật và Hội đồng đạt. Kiểm thử trình duyệt ngoại tuyến chưa chạy được trong môi trường này vì thiếu Playwright và Chromium.
- Khóa API riêng cho Codex và Angel GPT còn chờ Tri cấp qua trang bảo mật khi sẵn sàng.

## Yêu cầu khách và báo về Angel Muse - 22 tháng 12 năm 2026

- Tri duyệt thứ tự khép gói an toàn Module 0 trước, rồi xây trigger ghi nhận khách.
- Module 0 nền móng đã khép: đăng ký công khai bị khóa, mật khẩu tối thiểu 12, Site URL production, MFA, RLS, view công khai chỉ đọc, header bảo mật và sao lưu JSON độc lập. Quyền workflows, bảo vệ main, repository công khai, captcha, PITR, staging và realtime hai phiên là nâng cấp vận hành để sau, không chặn biểu mẫu.
- Pull request số 9 đã merge, commit main 03a567e4c1b290ecdd6124b445f243a8d82e914a.
- Supabase project riêng LUMIEL có bảng lumiel_customer_requests và lumiel_customer_request_events, RLS bật. Khách chỉ gọi hàm submit_lumiel_customer_request, không đọc được bảng.
- Chống spam: 3 yêu cầu mỗi giờ cùng thông tin liên lạc, 30 yêu cầu mỗi giờ toàn hệ thống.
- Biểu mẫu production trả mã yêu cầu. Helper scripts/customer_requests.py phân loại phòng ban, tạo nhiệm vụ nội bộ, soạn nháp và chuyển chờ Tri duyệt.
- Lịch lumiel-customer-request-check chạy mỗi 15 phút, chỉ xử lý trong khung 09:00 đến 21:30 giờ Asia/Kuala_Lumpur, báo chat chính khi có yêu cầu mới. Không tự gửi khách, báo giá hoặc nhận tiền.
- Kiểm chứng 5 bước đạt: gửi thử nhận mã và trạng thái new, anon đọc bị 401, helper phân loại Phòng 03 NOVIEL tạo nhiệm vụ và nháp chờ Tri duyệt, lần gửi thứ tư cùng liên lạc bị 429, dữ liệu thử chuyển test_closed và nhiệm vụ thử stopped.
- Cloudflare preview d93a1777.lumiel-6wf.pages.dev và production lumiel-6wf.pages.dev đã kiểm chứng biểu mẫu mới, trang chủ và /admin HTTP 200.
