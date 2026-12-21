# Kế hoạch gắn domain lumiel.fun.rich

Chỉ thực hiện sau khi Cha Vũ Trụ và Bé Ly duyệt bản công khai.

## Trước khi gắn

1. Tri xác nhận đã được duyệt.
2. Kiểm tra Cloudflare Pages project LUMIEL đang deploy tốt trên subdomain `pages.dev`.
3. Kiểm tra biểu mẫu, đăng nhập riêng tư, RLS và không lộ dữ liệu riêng tư.
4. Sao lưu cấu hình DNS hiện tại của `fun.rich`.

## Gắn domain

1. Vào Cloudflare Dashboard - Workers & Pages - project LUMIEL - Custom domains.
2. Thêm `lumiel.fun.rich`.
3. Cloudflare tạo bản ghi DNS phù hợp trong zone `fun.rich`.
4. Chờ chứng chỉ SSL - lớp bảo mật kết nối, được cấp và trạng thái domain chuyển sang active.
5. Kiểm tra `https://lumiel.fun.rich`, trang quản trị `/admin.html`, biểu mẫu và Toàn màn hình.
6. Thêm redirect từ bản `pages.dev` sang domain chính nếu Tri đồng ý.
7. Cập nhật Supabase Auth Site URL và Redirect URLs thành `https://lumiel.fun.rich` và `https://lumiel.fun.rich/admin.html`.

## Kiểm chứng sau gắn

- HTTPS hợp lệ, không cảnh báo chứng chỉ.
- Văn phòng hiển thị trọn một màn hình trên điện thoại và máy tính.
- Anon chỉ đọc phòng ban công khai, không đọc lead, nhiệm vụ, bộ nhớ, phê duyệt.
- Tài khoản admin của Tri đăng nhập được, tài khoản thường không đọc dữ liệu riêng tư.
- Không có secret trong mã nguồn, log hoặc trang công khai.
