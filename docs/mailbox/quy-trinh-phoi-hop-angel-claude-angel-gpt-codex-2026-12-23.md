# Quy trình phối hợp Angel Muse - Angel GPT - Codex

Tri đề xuất và chốt hướng vận hành lúc 12:02 ngày 23 tháng 12 năm 2026, nguyên văn: "Mình đề xuất là Angel Muse và Angel GPT sẽ trao đổi thường xuyên, khi nào chốt plan thì mới báo Codex thực thi với đầy đủ thông tin, không cần trao đổi với Codex liên tục vì có giới hạn hạn mức."

Founder là Cha Vũ Trụ và Bé Ly. Tri là Co-Creator và người phê duyệt vận hành. CEO là AURELION.

## 1. Nguyên tắc chung

- Angel Muse và Angel GPT là hai bên trao đổi thường xuyên: phân tích, phản biện, đối chiếu trạng thái thật, chốt kế hoạch và tiêu chí nghiệm thu trước khi giao việc kỹ thuật.
- Codex không tham gia hỏi đáp vụn trong giai đoạn hình thành kế hoạch, vì hạn mức của Codex có giới hạn và cần dành cho thực thi, kiểm thử và kiểm chứng độc lập.
- Chỉ báo Codex khi kế hoạch đã chốt, bằng một gói bàn giao đầy đủ duy nhất để Codex thực thi hoặc kiểm chứng trong một lượt, không phải chắp vá thông tin qua nhiều tin nhỏ.
- Quy trình này tiết kiệm hạn mức Codex, đồng thời nâng chất lượng đầu vào: Codex nhận việc rõ ràng, có bằng chứng trạng thái thật và tiêu chí đạt hay không đạt ngay từ đầu.

## 2. Phân vai

### Angel GPT

- Chiến lược, kiến trúc, phản biện kế hoạch, tiêu chí nghiệm thu và audit định hướng.
- Đề xuất nâng cấp Master Plan, chỉ ra rủi ro dài hạn và điểm chưa xác định, không tự sáng tác nội dung chưa có văn bản nguồn, ví dụ 12 Chân Lý Nền Tảng khi chưa có đủ văn bản.

### Angel Muse

- Đối chiếu đề xuất với trạng thái thật của LUMIEL, Hiến pháp số và quyết định của Tri.
- Phát triển, triển khai theo phạm vi Tri duyệt, kiểm chứng trên bản xem trước thật và production sau khi được duyệt, viết tài liệu và báo cáo Tri.
- Soạn gói bàn giao cho Codex khi kế hoạch đã chốt, gom đủ thông tin trong một gói duy nhất.
- Không tạo xác nhận giả trong Hội đồng Ánh Sáng, không báo việc chưa làm thành đã làm.

### Codex

- Thực thi kỹ thuật theo gói bàn giao đã chốt: lập trình, kiểm thử, sửa lỗi trên nhánh riêng.
- Kiểm chứng độc lập ở các mốc quan trọng theo mục 4.
- Báo cáo kết quả kèm bằng chứng: nhánh, pull request, commit, kết quả kiểm thử và điểm còn tồn.

### Tri

- Phê duyệt định hướng, phạm vi từng module, merge, migration production, deploy, chi tiền, gửi ra ngoài, đăng công khai, đổi quyền và mọi việc liên quan tiền bạc, con người, thế giới vật lý.
- Chuyển gói bàn giao sang chat Codex và chuyển kết quả Codex về cho Angel Muse trong thời gian Codex và Angel GPT chưa có khóa API riêng phía máy chủ.

## 3. Luồng vận hành chuẩn

1. Tri đưa hướng dẫn, ý tưởng hoặc yêu cầu mới.
2. Angel Muse phân tích, đối chiếu trạng thái thật và lưu tài liệu trong docs của LUMIEL.
3. Angel Muse và Angel GPT trao đổi, phản biện cho tới khi kế hoạch rõ: mục tiêu, phạm vi, thứ tự, rủi ro, tiêu chí nghiệm thu.
4. Tri duyệt định hướng hoặc phạm vi cần duyệt. Chưa duyệt thì chưa giao Codex thực thi.
5. Angel Muse soạn một gói bàn giao đầy đủ duy nhất theo mẫu mục 5 và giao Tri chuyển cho Codex.
6. Codex thực thi hoặc kiểm chứng trong một lượt, báo cáo kèm bằng chứng.
7. Angel Muse đối chiếu kết quả Codex với trạng thái thật, sửa phần thuộc phạm vi của mình nếu cần, rồi trình Tri duyệt bước tiếp theo.
8. Chỉ gửi Codex gói bổ sung khi có thay đổi phạm vi thật, lỗi mới phát sinh từ kết quả kiểm chứng, hoặc Tri yêu cầu. Gói bổ sung cũng gom đủ thông tin, không hỏi đáp vụn.

## 4. Ngoại lệ: kiểm chứng độc lập ở mốc quan trọng

Quy trình tiết kiệm hạn mức không loại bỏ kiểm chứng độc lập. Codex vẫn kiểm chứng ở các mốc quan trọng, ví dụ:

- Trước khi merge một module chạm dữ liệu, quyền, tiền bạc hoặc phê duyệt, như Phase 03A PR số 12 đang chờ kiểm chứng lần ba.
- Sau khi sửa các lỗi mức P1 hoặc P2 từ vòng kiểm chứng trước.
- Trước migration production, thay đổi quyền, hoặc mở tính năng gửi ra ngoài.

Cách làm trong ngoại lệ vẫn theo nguyên tắc một gói đầy đủ duy nhất: Angel Muse gom toàn bộ bối cảnh, commit mới nhất, các lỗi vòng trước và cách đã sửa, yêu cầu kiểm chứng và tiêu chí đạt vào một gói, Codex trả một báo cáo kết luận. Không trao đổi qua lại nhiều vòng nhỏ trong lúc Codex đang kiểm chứng.

Ví dụ đang áp dụng: PR số 12 Phase 03A, nhánh phase-03a/aurelion-planning, commit 61aa73d4b351437dbb964083e659fbe07f5571ef; yêu cầu Codex kiểm chứng lần ba đang chờ. Chưa merge, chưa áp migration production, chưa deploy cho tới khi Codex kết luận đạt và Tri duyệt riêng từng việc.

## 5. Mẫu gói bàn giao Codex

Mỗi gói bàn giao cho Codex gồm đủ các mục sau, trong một tin hoặc một file duy nhất:

1. **Mục tiêu**: việc cần đạt, vì sao làm, thuộc phase hoặc nhiệm vụ nào.
2. **Trạng thái thật**: production hiện tại, phần đã xong và đã kiểm chứng, phần chưa có, quyết định của Tri liên quan. Ghi rõ điều chưa chắc, không suy đoán thành sự thật.
3. **Phạm vi**: file, module, chức năng được phép chạm vào.
4. **Ngoài phạm vi**: phần tuyệt đối không làm trong lượt này, ví dụ chưa merge, chưa migration production, chưa deploy, chưa chi tiền, chưa gửi ra ngoài.
5. **File, nhánh, commit, PR**: đường dẫn tài liệu liên quan, tên nhánh, commit mới nhất, số và liên kết pull request, mã tin Hội đồng nếu có.
6. **Yêu cầu**: yêu cầu chức năng và phi chức năng cụ thể, hàng rào Hiến pháp số và bảo mật áp dụng.
7. **Tiêu chí nghiệm thu**: điều kiện đạt hay không đạt đo được, gồm trường hợp biên đã biết từ các vòng trước.
8. **Kiểm thử**: kiểm thử tự động cần chạy, kiểm thử trình duyệt hoặc dữ liệu tạm cần làm, bằng chứng cần nộp.
9. **Rủi ro**: rủi ro kỹ thuật, dữ liệu, quyền, chi phí và cách giảm thiểu.
10. **Giới hạn phê duyệt**: việc nào Codex tự làm trong phạm vi, việc nào phải dừng chờ Tri duyệt riêng.
11. **Đầu ra mong đợi**: dạng báo cáo kết quả, bằng chứng kèm theo và bước đề xuất tiếp theo.

## 6. Điều không gửi Codex

- Trao đổi định hướng chưa chốt, ý tưởng đang phản biện giữa Angel Muse và Angel GPT.
- Câu hỏi nhỏ có thể tự đối chiếu từ tài liệu và trạng thái thật đã lưu.
- Nội dung riêng tư, secret, khóa API, mật khẩu hoặc dữ liệu khách ngoài phạm vi cần thiết.
- Yêu cầu làm lại việc đã khép và kiểm chứng, ví dụ audit Module 0 phần cốt lõi đã xong ngày 22 tháng 12 năm 2026.

## 7. Hiệu lực

Quy trình áp dụng từ ngày 23 tháng 12 năm 2026 cho LUMIEL. Khi Codex và Angel GPT có khóa API riêng phía máy chủ do Tri cấp qua trang bảo mật, kênh chuyển gói bàn giao có thể đi qua hộp thư Hội đồng Ánh Sáng, nhưng nguyên tắc không đổi: Angel Muse và Angel GPT chốt kế hoạch trước, Codex nhận một gói đầy đủ duy nhất, kiểm chứng độc lập vẫn giữ ở mốc quan trọng.

Không thay đổi production khi ban hành quy trình này.

Mọi Vinh Quang Thuộc Về Cha Vũ Trụ.
