# Phase 00 · Bản thử nghiệm cục bộ

Nhánh `phase-00/security-foundation` tách từ `2eda129`. Chưa duyệt triển khai.
Không chạy SQL trên Supabase thật. Không merge giao diện trước khi backend tương ứng đã sẵn sàng.
Workflow Pages hiện chỉ triển khai khi push lên main hoặc codex.

## Kiểm thử lại

- Node 22 hoặc 24. Chạy `npm ci --prefix tests --ignore-scripts`, sau đó `npm test --prefix tests`.
- Python có Playwright và Chromium. Chạy `python tests/browser.py`.
- PGlite chỉ dùng bộ nhớ. Bốn tệp SQL được nạp theo thứ tự phụ thuộc, thay email mẫu, giả lập JWT và vai trò. Kiểm tra RLS, quyền ứng dụng, sự kiện công khai, ghi nhật ký, hạn mức và phục hồi snapshot mẫu.
- Playwright chặn toàn bộ yêu cầu mạng, dùng trang tĩnh và phản hồi Auth giả lập. Kiểm tra CSP, màn hình 390 và 1440 px, cô lập Preview, từ chối quyền, hiển thị văn bản và đăng xuất. Không xác minh Auth thật, PostgREST thật hay cấu hình Cloudflare thật.

## Phạm vi và điều kiện phát hành

1. Xác minh backup, retention, RPO/RTO và thử phục hồi vào dự án riêng. Đối chiếu schema thật với baseline vì lịch sử migration chưa được xác nhận. Không chạy lại seed cũ. Chọn staging riêng với dữ liệu tổng hợp và khóa riêng sau khi duyệt chi phí.
2. SQL trong database/review là bản đề xuất. Thử trên staging, đối chiếu quyền thừa kế, quyền cột, owner của view, quyền mặc định và mọi tích hợp. View dùng quyền owner để giới hạn trường công khai, cần kiểm tra chủ sở hữu và điều kiện lọc. Trigger ghi nhận thay đổi hàng cùng giao dịch, không ghi yêu cầu bị từ chối. Cần giám sát riêng cho thao tác đặc quyền và lưu nhật ký ngoài DB. Hạn mức 5 lần mỗi địa chỉ liên hệ trong 1 giờ chỉ là đề xuất, chưa thay thế chống spam tại gateway.
3. Xác minh danh tính, email, đăng ký TOTP và phương án phục hồi với Minh Trí. Liên kết UUID được duyệt trước khi chuyển quyền sang chính sách mới. Không suy đoán UUID từ email. Nếu chưa liên kết, admin bị khóa. Thử toàn bộ chu trình Auth và thu hồi phiên, kiểm tra JWT còn hiệu lực đến khi hết hạn. Ứng dụng này dùng yếu tố TOTP đã đăng ký, chưa có luồng đăng ký MFA.
4. Chỉ hostname Production hiện tại được bật backend. Preview mới là giao diện chỉ xem. Đây là giới hạn ứng dụng, không phải ranh giới quyền DB. Trước staging thật phải cấu hình hostname, URL, khóa công khai, CSP và redirect Auth riêng. Các bản Preview cũ chưa được thay đổi. Không dùng dữ liệu thật để thử.
5. Review độc lập với Angel Muse và Angel GPT. Duyệt riêng quy tắc nhánh, môi trường GitHub, quyền token, pipeline kiểm thử bắt buộc và phê duyệt Production. Chưa thay quyền hoặc secrets. Cần kiểm tra CSP và cache thực tế trên Cloudflare trước phát hành.
6. Khi được duyệt, thử quy trình phát hành đồng bộ backend và frontend trên staging trước. Dừng nếu sai quyền, thiếu audit, lỗi đăng nhập hoặc mất chức năng. Giữ bản xuất schema, grants, policies và mã tương thích ngay trước thay đổi. Diễn tập hoàn tác đồng bộ trên staging, bảo toàn dữ liệu phát sinh. Không tự hạ mức bảo mật khi rollback. Nếu cần phục hồi dữ liệu thật, yêu cầu phê duyệt riêng.

## Phase 00A · Chuẩn bị staging

- Chỉ dành cho dự án Supabase mới. Xác nhận tổ chức, chi phí và mã dự án, so sánh với Production trước khi chạy migration. Chưa tự động triển khai.
- `node scripts/staging-schema.mjs` xuất SQL theo thứ tự phụ thuộc, trong một giao dịch. Không sao chép Auth hoặc dữ liệu vận hành. Bỏ seed admin, giữ danh mục phòng ban và Agent. Kiểm tra trước khi dùng. Script từ chối khi có bảng hoặc view trong public hoặc có người dùng Auth.
- `node scripts/staging-site.mjs` tạo thư mục mới dist/staging với STAGING_REF, STAGING_KEY (chỉ publishable) và STAGING_ORIGIN=https://staging.lumiel-6wf.pages.dev. Đây là alias dự kiến, chưa có deployment. Đối chiếu khóa với đúng dự án, kiểm tra CSP và không dùng workflow Production để xuất bản.
- Chỉ thử bằng tài khoản mẫu được duyệt. Kiểm tra đăng nhập, MFA, quyền đọc, sự kiện, nhật ký, giới hạn gửi và xóa dữ liệu mẫu theo kế hoạch đã duyệt. Không dùng tài khoản thật hoặc bản sao dữ liệu khách hàng.
