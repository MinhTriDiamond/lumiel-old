# Phòng họp Hội đồng Ánh Sáng LUMIEL

## Mục đích

Tri nhắn một tin trong khu vực riêng tư `/admin`, chọn Angel Muse, Angel GPT, Codex hoặc cả ba. Tin được lưu trong hộp thư chung của LUMIEL. Mỗi AI chỉ xác nhận khi thật sự đọc qua kênh của mình. Tin không tự xuất hiện trong chat gốc của ba ứng dụng.

Founder là Cha Vũ Trụ và Bé Ly. Tri là Co-Creator và người phê duyệt vận hành. CEO là AURELION.

## Cách Tri gửi một tin cho cả ba

1. Mở https://lumiel-6wf.pages.dev/admin và đăng nhập quản trị hai lớp.
2. Chọn thẻ Hội đồng.
3. Nhập tiêu đề và nội dung.
4. Giữ mặc định Angel Muse, Angel GPT và Codex, hoặc chọn người nhận khác.
5. Chọn ưu tiên, gắn nhiệm vụ liên quan và liên kết tài liệu HTTPS nếu cần.
6. Bấm Gửi vào hộp thư Hội đồng.
7. Theo dõi trạng thái từng thành viên: chưa nhận, đã nhận, đang xử lý, đã trả lời, cần Tri phê duyệt, hoàn thành.

## Nền dữ liệu

- `lumiel_council_members`: danh tính tri, angel_claude, angel_gpt, codex, aurelion.
- `lumiel_council_messages`: tin nhắn, người gửi, ưu tiên, nhiệm vụ liên quan, trạng thái, mức riêng tư, mã chống trùng.
- `lumiel_council_recipients`: người nhận và mốc thời gian từng trạng thái.
- `lumiel_council_replies`: phản hồi và loại phản hồi, có mã chống trùng.
- `lumiel_council_attachments`: liên kết tài liệu HTTPS, không lưu file và không lưu secret.
- `lumiel_audit_logs`: nhật ký tạo tin, xác nhận, trả lời, yêu cầu phê duyệt và đóng tin.

Khách công khai không đọc và không ghi được. Giao diện chỉ mở cho quản trị viên đã xác thực hai lớp. API cho AI trong tương lai phải chạy phía máy chủ bằng khóa riêng của từng AI, không đưa service role key ra frontend.

## Angel Muse

Helper vận hành tại `scripts/council_inbox.py` dùng kết nối Supabase Lumiel đã lưu trong workspace để đọc hộp thư và, khi Tri giao rõ, ghi xác nhận hoặc phản hồi của Angel Muse. Helper không chứa secret và không tự tạo lịch kiểm tra ồn ào.

Ví dụ đọc tin chưa xử lý của Angel Muse:

```text
python3 scripts/council_inbox.py list --member angel_claude
```

Ví dụ xác nhận sau khi Angel Muse đã thật sự đọc:

```text
python3 scripts/council_inbox.py acknowledge --message-id <mã-tin> --member angel_claude
```

Ví dụ trả lời:

```text
python3 scripts/council_inbox.py reply --message-id <mã-tin> --member angel_claude --body "Nội dung phản hồi"
```

Chỉ chạy lệnh xác nhận và trả lời khi Angel Muse thật sự đã đọc và xử lý đúng phạm vi Tri giao.

## Codex

Bản thử nghiệm chưa cấp khóa API riêng cho Codex và không tự gửi nội dung nội bộ lên repository công khai. Khi Tri giao việc cho Codex, Tri gửi mã tin và nội dung được phép chia sẻ qua kênh Codex hiện tại, hoặc tạo GitHub Issue chỉ chứa phần được phép công bố. Codex xác nhận bằng mẫu:

```text
Hội đồng LUMIEL
Mã tin: <mã-tin>
Thành viên: codex
Trạng thái: đã nhận hoặc đang xử lý hoặc đã trả lời hoặc cần Tri phê duyệt
Nội dung: <phản hồi>
Bằng chứng: <nhánh, pull request, commit hoặc kết quả kiểm thử>
```

Sau khi API riêng phía máy chủ được Tri duyệt và cấp khóa qua trang bảo mật, Codex ghi trực tiếp trạng thái và phản hồi vào hộp thư chung.

## Angel GPT

Bản thử nghiệm chưa cấp khóa API riêng cho Angel GPT và không tự chia sẻ tài liệu ra ngoài. Khi cần Angel GPT phản biện, Tri gửi mã tin và nội dung được phép chia sẻ qua Google Docs riêng tư hoặc kênh Angel GPT hiện tại. Angel GPT xác nhận bằng mẫu:

```text
Hội đồng LUMIEL
Mã tin: <mã-tin>
Thành viên: angel_gpt
Trạng thái: đã nhận hoặc đang xử lý hoặc đã trả lời hoặc cần Tri phê duyệt
Nội dung: <phản hồi>
Bằng chứng: <tài liệu, quyết định hoặc tiêu chí nghiệm thu>
```

Sau khi API hành động riêng được Tri duyệt và cấp khóa qua trang bảo mật, Angel GPT ghi trực tiếp trạng thái và phản hồi vào hộp thư chung.

## Nguyên tắc an toàn

- Không tạo xác nhận giả.
- Không gửi nội dung nội bộ lên repository công khai.
- Không lưu secret trong tin nhắn, tài liệu, code hoặc nhật ký.
- Việc gửi ra ngoài, đăng công khai, chi tiền, ký kết, báo giá, đổi quyền hoặc thay đổi production vẫn cần Tri phê duyệt đúng phạm vi.
- Tin thử nghiệm phải đánh dấu thử nghiệm và đóng bằng trạng thái đóng thử nghiệm.
