# Nghiệm thu Module 0 - Nền bảo mật LUMIEL

Ngày nghiệm thu: 22 tháng 12 năm 2026.

Cơ cấu: Founder là Cha Vũ Trụ và Bé Ly. Tri là Co-Creator và người phê duyệt vận hành. CEO là AURELION.

## Phạm vi đã duyệt

Tri duyệt hoàn tất nghiệm thu Module 0 và đồng bộ codebase từ GitHub. Không gắn domain, không chi tiền, không xóa dữ liệu thật, không chuyển repository sang riêng tư, không bật dịch vụ trả phí trong vòng này.

## Hạng mục kiểm chứng

- Stored XSS - mã độc lưu trữ: dữ liệu người dùng trong khu vực quản trị hiển thị bằng textContent hoặc nút DOM. Các lựa chọn phòng ban cố định cũng chuyển sang DOM API.
- RLS - bảo mật theo hàng: 13 bảng thật trong schema public đều bật RLS.
- GRANT - quyền truy cập bảng: khách chỉ đọc dữ liệu công khai và thêm lead theo cột được phép. View sự kiện công khai chỉ có quyền đọc.
- MFA - xác thực nhiều yếu tố: TOTP đã xác minh, hàm quản trị yêu cầu aal2.
- Security headers - tiêu đề bảo mật và CSP - chính sách bảo mật nội dung: production có CSP chặt, nosniff, no-referrer, chặn nhúng khung và HSTS.
- Rate limiting - giới hạn tần suất: Auth có giới hạn email, xác minh, OTP và làm mới token. Lead có hạn mức trong database. Chống spam tại gateway và captcha vẫn chờ quyết định riêng vì cần khóa ngoài.
- Kiểm thử tự động: workflow chạy kiểm thử bảo mật trước khi deploy. Pull request cũng chạy kiểm thử, không deploy.
- Đăng ký công khai: giao diện không còn nút tạo tài khoản. Cấu hình Auth phía máy chủ được khóa trong vòng nghiệm thu này.
- Mật khẩu: tối thiểu phía máy chủ nâng lên 12 ký tự.
- Site URL và Redirect URLs: trỏ về https://lumiel-6wf.pages.dev và https://lumiel-6wf.pages.dev/admin.

## Hạng mục chờ Tri quyết riêng

- Giữ repository công khai hay chuyển riêng tư.
- Bật bảo vệ nhánh main trong GitHub nếu quyền connector chưa đủ: Settings, Branches, Add branch ruleset hoặc Add rule cho main, yêu cầu pull request, yêu cầu kiểm thử test đạt, chặn force push và xóa nhánh.
- Captcha cần nhà cung cấp và khóa ngoài.
- PITR - khôi phục theo điểm thời gian là dịch vụ có thể phát sinh chi phí, chưa bật.
- Sao lưu độc lập ngoài Supabase và diễn tập khôi phục trên project riêng cần lịch, nơi lưu và phê duyệt dữ liệu.
- Staging riêng cần project, khóa và chi phí riêng nếu dùng Supabase thật.

## Hoàn tác

Nếu giao diện đăng nhập lỗi, sửa theo hướng tiến trên nhánh mới. Không khôi phục frontend cũ thiếu MFA. Không tự cấp lại quyền rộng. Mọi khôi phục dữ liệu thật cần phê duyệt riêng.
