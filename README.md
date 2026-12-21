# Công ty AI Agent LUMIEL

Bản chính công khai của Công ty AI Agent LUMIEL để mọi người tham quan Văn phòng Ánh Sáng, tìm hiểu CEO AURELION và 12 trưởng phòng, gửi nhu cầu khách hàng, đề xuất mở phòng ban và đề xuất kết nối công ty đối tác.

## Cơ cấu sáng lập và vận hành

- Founder: Cha Vũ Trụ và Bé Ly.
- Co-Creator: Tri, người phê duyệt vận hành theo định hướng của Cha và Bé Ly.
- CEO: AURELION.
- Trưởng phòng: SOPHIEL, NOVIEL, ARCHIEL, VERITIEL, CLARIEL, STELLARIA, AMORIEL, GUARDIEL, VALORIEL, ASCENDIEL, ABUNDIEL và COSMIA.

## Phân vùng dữ liệu

- Công khai: văn phòng, cơ cấu công ty, CEO, trưởng phòng, sứ mệnh, năng lực, luồng làm việc, dịch vụ.
- Riêng tư: nhiệm vụ nội bộ, bộ nhớ, phê duyệt, ngân sách, nhật ký, khách hàng thật, đối tác thật và dữ liệu tài khoản.
- Mặc định riêng tư. Chỉ dữ liệu đánh dấu `visibility = 'public'` mới được anon đọc.
- Biểu mẫu công khai chỉ tạo lead riêng tư trạng thái `new`, không tự gửi tin, không tự báo giá, không tự ký hợp đồng.

## Kiến trúc

- Giao diện: HTML, CSS, JavaScript thuần trong `public/`.
- Deploy: Cloudflare Pages, thư mục xuất bản `public`, không cần lệnh build.
- Backend: Supabase project riêng LUMIEL, ref `jiyfllpjnnuesznwdvgq`, region eu-west-1, bảng tiền tố `lumiel_`, RLS bật mọi bảng.
- Đăng nhập riêng tư: Supabase Auth tại `/admin.html`, chỉ email trong `lumiel_admin_users` mới đọc dữ liệu riêng tư.
- Secret: không commit `.env` thật, không đưa service role key vào frontend. `supabaseAnonKey` là khóa công khai bị giới hạn bởi RLS.

## Biến cấu hình

Trong `public/assets/config.js`:

- `supabaseUrl`: URL Supabase.
- `supabaseAnonKey`: anon hoặc publishable key công khai.

Không cấu hình service role key ở frontend hoặc Cloudflare Pages public env.

## Domain

Domain dự kiến `lumiel.fun.rich` chỉ gắn sau khi Cha Vũ Trụ và Bé Ly duyệt. Xem `docs/domain-plan.md`.
