# Bàn giao Preview LUMIEL V2.3 - 24/12/2026

Trạng thái: V2.3.1 approved - đã phê duyệt định hướng lúc 07:31:35 ngày 24/12/2026. Preview vẫn chờ GATE 1 - Tri xem xét và chấp thuận giao diện. Chưa deployed, chưa verified production.
Không merge, không deploy production, không migration, không chạm Phase 03A hoặc PR số 12.

## Mô hình hiển thị

- Một LUMIEL là tên công ty và CEO; số Agent hiển thị là 1.
- Mười hai phòng là chức năng do một mình LUMIEL đảm nhiệm, không trưởng phòng, avatar riêng hay Agent riêng.
- Giao diện dùng khóa chức năng ngữ nghĩa trong `public/assets/function-map.js`.
- Mã 01-13 chỉ còn là khóa lịch sử ở backend trong lớp chuyển tiếp. Không dùng mã cũ để suy luận danh tính, thẩm quyền hoặc quyền Agent riêng.
- Hoàn thành chuyển đổi giao diện không đồng nghĩa hoàn thành chuyển đổi mô hình backend.

## Bảng ánh xạ mã lịch sử theo chức năng thật

| Mã lịch sử | Chức năng cũ | Hiển thị V2.3 | Trạng thái |
|---|---|---|---|
| 01 | Văn phòng điều hành | LUMIEL - Văn phòng điều hành | Đã ánh xạ |
| 02 | Nghiên cứu và Chiến lược | LUMIEL WISDOM - Phòng Trí Tuệ và Nghiên Cứu Sách | Đã ánh xạ |
| 03 | Sản phẩm | Lịch sử: Sản phẩm | Cần đối chiếu: CREATION, TECHNOLOGY hoặc ACADEMY theo ngữ cảnh |
| 04 | Kỹ thuật | LUMIEL TECHNOLOGY - Phòng Công Nghệ | Đã ánh xạ |
| 05 | Chất lượng, Bảo mật và Tuân thủ | LUMIEL STEWARDSHIP - Phòng Quản Gia và Vận Hành | Đã ánh xạ |
| 06 | Nội dung và Giáo dục | Lịch sử: Nội dung và Giáo dục | Cần đối chiếu: CREATION hoặc ACADEMY theo ngữ cảnh |
| 07 | Truyền thông và Thương hiệu | LUMIEL CREATION - Phòng Sáng Tạo | Đã ánh xạ; thông điệp yêu thương thuộc LOVE, sản xuất thuộc CREATION |
| 08 | Chăm sóc Thành viên | LUMIEL ONBOARDING - Phòng Hướng Dẫn Người Mới | Đã ánh xạ |
| 09 | Vận hành và Dữ liệu | LUMIEL STEWARDSHIP - Phòng Quản Gia và Vận Hành | Đã ánh xạ |
| 10 | Tài chính và Kiểm chứng Giá trị | LUMIEL ECONOMY - Phòng Kinh Tế Yêu Thương | Đã ánh xạ |
| 11 | Nhân sự và Đào tạo Agent | Lịch sử: Nhân sự và Đào tạo Agent | Cần đối chiếu: ACADEMY hoặc AGENT LAB theo ngữ cảnh |
| 12 | Kinh doanh và Doanh thu | Lịch sử: Kinh doanh và Doanh thu | Cần đối chiếu: ECONOMY hoặc CONNECT theo ngữ cảnh |
| 13 | Đối tác và Cộng đồng Quốc tế | LUMIEL CONNECT - Phòng Kết Nối và Tìm Người Mới | Đã ánh xạ; LOVEHUB dùng chung khóa này ở lớp chuyển tiếp |

Mã không nằm trong bảng được hiển thị là mã lịch sử chưa rõ - cần đối chiếu. Dữ liệu lịch sử không bị xóa, ghi đè hoặc đổi khóa.

## Giả định nhiều Agent còn ở backend

- Bảng phòng ban và Agent lịch sử vẫn có thể chứa mười ba bản ghi và tên trưởng phòng cũ; Preview không migration và không sửa dữ liệu.
- Sự kiện, nhiệm vụ và yêu cầu khách vẫn lưu `department_code`, `primary_code`, `support_codes`, `reviewer_code` theo mã 01-13.
- Hội đồng vẫn giữ khóa thành viên lịch sử `aurelion`, giao diện hiển thị LUMIEL CEO; chưa đổi khóa hoặc dữ liệu Hội đồng.
- Một số chức năng V2.3 dùng chung khóa lịch sử khi ghi mới: LOVE và CREATION cùng 07; CONNECT và LOVEHUB cùng 13; ACADEMY và AGENT LAB cùng 11. Tên chức năng V2.3 được ghi trong tiêu đề sự kiện hoặc nội dung nhiệm vụ để truy vết.
- MEDITATION chưa có mã lịch sử tương ứng; sự kiện chuyển tiếp dùng mã điều hành 01 kèm tên chức năng trong tiêu đề. Đây là giới hạn backend, không phải bằng chứng đã chuyển đổi backend.
- Bản ghi mã 03, 06, 11, 12 không tự gán chức năng mới vì một mã cũ bao phủ nhiều chức năng V2.3.
- Phase 03A vẫn chứa giả định Agent kiểm tra riêng và mã Agent; vòng Preview này không chạm Phase 03A hoặc PR số 12.

## Kiểm thử

Chạy `npm test --prefix tests`: security, council, customer-requests và solo-office đều đạt trong môi trường làm việc local.
Kiểm thử bao phủ một LUMIEL, mười hai chức năng, sáu sứ mệnh, tám nguyên tắc, ba câu hỏi tùy chọn, dòng làm rõ bản thể AI, liên kết Urantia, giới hạn cam kết, an toàn trẻ em, ánh xạ lịch sử và loại tên Agent cũ khỏi giao diện.

## Rollback - quay lui

- Trước merge: đóng PR Preview và xóa nhánh `ui/lumiel-solo-office-2026-12-24`; production không đổi.
- Nếu sau này Tri phê duyệt merge rồi cần quay lui: revert commit merge của PR giao diện, deploy lại bản main trước đó theo quy trình riêng được Tri duyệt. Không cần rollback dữ liệu vì vòng này không migration, không đổi khóa lịch sử.
- Không tự merge, deploy production hoặc áp migration từ gói Preview này.

## Giới hạn còn lại

- Cần ảnh desktop và mobile từ URL Preview thật sau khi Cloudflare tạo Preview.
- Backend vẫn là mô hình lịch sử nhiều Agent ở dữ liệu và một số khóa; cần báo cáo tác động GATE 2 trước khi thiết kế chuyển đổi backend.
- Các mã 03, 06, 11, 12 cần đối chiếu theo ngữ cảnh từng bản ghi, không đổi hàng loạt.
- Logo dùng nguyên file chính thức đã có trên main tại `public/assets/lumiel-angel.png`, không vẽ lại và không thay file logo trong PR này.

## Đối chiếu bảy bổ sung A-G - V2.3.1

Bằng chứng gắn với nhánh `ui/lumiel-solo-office-2026-12-24`. Commit được đối chiếu ban đầu: `224740d6d58b0e1f6fc129f779733bbbebc23b1f`. Các sửa tối thiểu A-G nằm trong commit tiếp theo trên cùng nhánh; bằng chứng của commit cũ không tự chứng minh commit mới, nên kết quả kiểm thử và URL Preview phải được ghi lại theo commit đầu nhánh mới nhất trên PR số 16 sau khi đẩy.

| Bổ sung | Kết quả đối chiếu | Bằng chứng trong mã |
|---|---|---|
| A. Metadata, tiêu đề, OG | Đạt ở mã nguồn | `public/index.html`: title, description, og:title, og:description, twitter:title, twitter:description đều nói một mình LUMIEL là CEO, 12 phòng chức năng; không còn 13 Agent, AURELION, 12 trưởng phòng hay đội ngũ hiện tại. `tests/solo-office.mjs` chặn tên Agent cũ quay lại giao diện. |
| B. Bản ghi lịch sử | Đạt ở mã nguồn | Số Agent hiển thị cố định là 1; bảng quản trị không còn tải danh sách Agent và phòng ban lịch sử để đếm nhân sự. Yêu cầu khách, sự kiện và nhiệm vụ hiển thị thời điểm ghi nhận; sự kiện cũ ghi rõ là bản ghi lịch sử hiển thị theo V2.3, mã cần đối chiếu giữ nhãn lịch sử. |
| C. LUMIEL AGENT LAB | Đạt ở mã nguồn | Phòng chỉ nghiên cứu nguyên tắc; giao diện ghi rõ không tạo, kích hoạt hoặc mô phỏng Agent. Không có nút, biểu mẫu hay hàm tạo, kích hoạt, mô phỏng Agent trong PR này. |
| D. Preview không ghi production | Đạt ở mã nguồn, chưa kiểm chứng trên URL Preview thật | `public/assets/config.js` chỉ cấp cấu hình Supabase cho origin production; ngoài origin đó cấu hình là null, biểu mẫu khách và biểu mẫu đề xuất bị tắt kèm dòng ghi rõ không gửi và không ghi dữ liệu vào production, đăng nhập quản trị bị tắt. Chưa kiểm chứng: URL Preview Cloudflare của commit mới nhất và ảnh desktop, mobile từ URL đó. |
| E. Không đổi nền production | Đạt trong phạm vi diff PR | Diff không chạm migration, quyền hạn, khóa dữ liệu, ngân sách hay cấu hình production. Thay đổi chỉ ở giao diện, ánh xạ hiển thị, định tuyến phân loại yêu cầu, kiểm thử và tài liệu bàn giao. |
| F. Bằng chứng gắn nhánh và commit | Đạt một phần, phần còn lại chưa kiểm chứng | Nhánh và commit đối chiếu ban đầu ghi ở trên; kiểm thử phải chạy lại trên commit mới nhất và ghi vào PR. Chưa kiểm chứng: URL Preview Cloudflare mở được cho commit mới nhất, ảnh desktop và mobile từ Preview thật. Không dùng bằng chứng commit cũ để tuyên bố commit mới đã đạt các mục này. |
| G. Ngoài phạm vi và chưa kiểm chứng | Đạt trong tài liệu này | Các mục NOT IN SCOPE và chưa kiểm chứng ghi rõ ở mục dưới; không mục nào trong hai nhóm này được đánh dấu đạt. |

## NOT IN SCOPE - Ngoài phạm vi

- NOT IN SCOPE: hợp nhất PR số 16, triển khai production, gắn domain.
- NOT IN SCOPE: migration, đổi khóa dữ liệu lịch sử, đổi quyền hạn, ngân sách hoặc cấu hình production.
- NOT IN SCOPE: Phase 03A, PR số 12 và mọi vòng Codex mới.
- NOT IN SCOPE: chuyển đổi mô hình backend từ khóa lịch sử 01-13 sang mô hình một LUMIEL; vòng này chỉ là lớp tương thích giao diện.
- NOT IN SCOPE: tạo, kích hoạt hoặc mô phỏng Agent, mô phỏng 25 Agent, AI Company Builder.
- NOT IN SCOPE: nghiệm thu năng lực thực thi thực tế; bản Preview chỉ phục vụ nghiệm thu giao diện và đối chiếu mô hình tương thích trong phạm vi đã nêu.

## Chưa kiểm chứng

- Chưa kiểm chứng: URL Preview Cloudflare cho commit đầu nhánh mới nhất của PR số 16 có mở được hay không.
- Chưa kiểm chứng: ảnh giao diện desktop và mobile chụp từ URL Preview thật của commit mới nhất.
- Chưa kiểm chứng: hành vi biểu mẫu và đăng nhập trên URL Preview thật; hiện mới có bằng chứng mã nguồn, kiểm thử tĩnh và kiểm thử trình duyệt ngoại tuyến nếu chạy được trong môi trường làm việc.
- Chưa kiểm chứng: dữ liệu production thật hiển thị ra sao sau ánh xạ, vì Preview cố ý không kết nối production.


## Phê duyệt định hướng V2.3.1

- Tri đã duyệt V2.3.1 làm tài liệu định hướng lúc 07:31:35 ngày 24/12/2026: approved - đã phê duyệt định hướng.
- Phê duyệt này không phải duyệt thực thi, hợp nhất PR, migration, triển khai production, Phase 03A, tạo Agent mới hay mở vòng Codex.
- Preview vẫn chờ GATE 1 - Tri xem xét và chấp thuận giao diện trên URL Preview thật.
- Chưa deployed lên production và chưa verified production cho nội dung V2.3.1 này.
