# Vận hành yêu cầu khách LUMIEL

Ngày cập nhật: 22 tháng 12 năm 2026.

## Luồng chuẩn

1. Khách gửi họ tên, cách liên lạc, loại nhu cầu, nội dung, ngôn ngữ và đồng ý liên lạc trên trang LUMIEL.
2. Hàm `submit_lumiel_customer_request` kiểm tra dữ liệu, chống spam và ghi vào `lumiel_customer_requests` với trạng thái `new` - mới. Khách nhận mã yêu cầu.
3. Angel Muse kiểm tra định kỳ mỗi 15 phút trong khung 09:00 đến 21:30 giờ Asia/Kuala_Lumpur.
4. Mỗi yêu cầu mới được phân loại phòng ban, tạo nhiệm vụ nội bộ trong `lumiel_tasks`, soạn nháp trả lời và chuyển sang `waiting_tri_approval` - chờ Tri duyệt.
5. Tri duyệt nháp trong chat chính hoặc khu vực riêng tư. Chỉ sau khi Tri duyệt mới gửi cho khách, rồi chuyển `replied` - đã trả lời và `completed` - hoàn thành.

## An toàn

- Khách không có quyền đọc, sửa hoặc xóa bảng yêu cầu. Khách chỉ gọi hàm gửi yêu cầu.
- Quản trị viên phải đăng nhập và xác thực hai lớp qua `is_lumiel_admin()`.
- Giới hạn chống spam: tối đa 3 yêu cầu mỗi giờ cho cùng thông tin liên lạc và 30 yêu cầu mỗi giờ toàn hệ thống. Captcha - mã xác minh người thật, nâng cấp sau khi có lưu lượng thật.
- Không hỏi mật khẩu, khóa ví, thông tin thẻ hoặc giấy tờ tùy thân.
- Không tự gửi cho khách, không tự báo giá, không tự nhận tiền, không cam kết hợp đồng.

## Module 0 trước khi mở biểu mẫu

Nền móng khó sửa đã khép: đăng ký công khai bị khóa, mật khẩu tối thiểu 12, Site URL production, MFA - xác thực hai lớp, RLS - bảo mật theo dòng, view công khai chỉ đọc, header bảo mật và sao lưu JSON độc lập.

Phần vận hành dễ nâng cấp để sau, không chặn biểu mẫu: quyền workflows cho GitHub App, bảo vệ nhánh main, quyết định repository công khai hay riêng tư, captcha, PITR - khôi phục theo thời điểm, staging - môi trường thử riêng và realtime hai phiên quản trị.

## Helper nội bộ

```text
python3 scripts/customer_requests.py list-new
python3 scripts/customer_requests.py process-new
python3 scripts/customer_requests.py transition --request-id <uuid> --status replied
python3 scripts/customer_requests.py transition --request-id <uuid> --status completed
```

Helper chỉ tạo nhiệm vụ nội bộ và nháp. Lịch kiểm tra báo Tri trong chat chính khi có yêu cầu mới, không báo khi không có yêu cầu.
