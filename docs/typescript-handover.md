# LUMIEL - Bàn giao TypeScript cho Angel GPT và Angel Muse

Nhánh `refactor/typescript-migration-2026-12-24`, kế thừa `5631b68e3265587d12870fe2ec6f377ac9be69d2`. Đối chiếu thay đổi bằng `git diff 5631b68e3265587d12870fe2ec6f377ac9be69d2 HEAD`. Chỉ đề nghị nghiệm thu nhánh. Không triển khai, không thay đổi SQL, quyền, hạn mức, Phase 03A hoặc các yêu cầu hợp nhất số 12, 16.

## Mã nguồn và đầu ra

| Tệp | Công việc |
|---|---|
| src/browser/admin.ts | Đăng nhập, MFA, vòng đời phiên, biểu mẫu sự kiện, kiểm tra phản hồi từng bảng. |
| src/browser/dashboard.ts | Bảng điều hành, lọc, phân trang, trạng thái, phiên bản nhiệm vụ và dữ liệu giao việc. |
| src/browser/council.ts | Hội đồng, người nhận, phản hồi, liên kết HTTPS và kiểm tra phiên giữa các lần gửi. |
| src/browser/config.ts | Giữ nguyên điều kiện tên miền và cấu hình công khai. |
| src/browser/api.ts | Kiểm tra dữ liệu khi chạy bằng Zod. Suy ra kiểu từ cấu trúc dùng để kiểm tra. |
| src/browser/contracts.d.ts, realtime.d.ts | Kiểu dùng chung của trình duyệt và giao tiếp thời gian thực. |
| src/browser/app.ts, navigation.ts, function-map.ts, sync.ts | Rà soát mã kế thừa, định dạng, sửa hai lỗi phần tử toàn màn hình có thể rỗng, kiểm tra dữ liệu sự kiện và mã yêu cầu. Giữ bảng ánh xạ cũ. |
| tests/realtime-client.mts | Điểm vào TypeScript kiểm tra tính tương thích với thư viện Supabase. |
| scripts/staging-schema.mts, staging-site.mts | Chuyển hai tiện ích tạo bản thử sang TypeScript. Không chạy trên dịch vụ thật. |
| tests/security.mts, council.mts, customer-requests.mts, solo-office.mts | Chuyển bộ kiểm thử sang TypeScript và bổ sung kiểm thử cơ sở dữ liệu tạm. |
| scripts/build.mts, tsconfig.json, tsconfig.tools.json, package.json, package-lock.json, tests/package.json | Biên dịch, kiểm tra kiểu nghiêm ngặt, cố định phụ thuộc. Giữ tệp khóa tests/package-lock.json. |
| public/index.html, public/admin.html | Nạp bộ kiểm tra, đổi phiên bản đường dẫn tránh bộ nhớ đệm cũ. Trang chủ dùng trực tiếp WebP. |

JavaScript còn lại chỉ là 10 tệp đầu ra trong `public/assets/`. Các tệp admin.js, app.js, config.js, council.js, dashboard.js, function-map.js, navigation.js, sync.js tương ứng với nguồn cùng tên. api.js chứa bộ kiểm tra và Zod. realtime-client.js chứa thư viện Supabase và điểm vào đã biên dịch. Quy trình hiện hữu phục vụ trực tiếp thư mục public nên cần lưu các đầu ra cùng mã nguồn. Sửa nguồn rồi biên dịch lại.

Đã giải mã dữ liệu từ office-image.js thành office-map.webp, so sánh bằng nhau từng byte, 1459 x 786, SHA-256 `1a8e43a462bc840f1efb262d472a48fbac425d1f8cf9a4a2ec94936561646da9`. Logo lumiel-angel.png cũng khớp từng byte. Giữ nguyên CSS, CEO LUMIEL và 12 phòng.

Giữ Python cho council_inbox.py và customer_requests.py vì hai tiện ích dùng kênh vận hành có quyền riêng. deploy_cloudflare.py phụ thuộc vào cơ chế cấp thông tin xác thực hiện có. Không chạy ba tiện ích này. Giữ tests/browser.py vì Playwright Python chặn được cả HTTP và WebSocket, có thể dùng cùng kịch bản trên bản cũ và mới.

## Bằng chứng cục bộ

- Bản gốc qua npm test nhưng kiểm tra kiểu báo TS18047 tại app.ts dòng 195 và 196. Kiểm thử trình duyệt ban đầu dừng vì tìm 13 biển tên đã bỏ. Tài liệu bàn giao V2.3 xác nhận đã bỏ câu “Một mình LUMIEL”. Mã kiểm tra mặc định của STEWARDSHIP là 09 ở cả hai bản, thay kỳ vọng 13 đã lỗi thời.
- Chạy cùng kịch bản hồi quy đã hiệu chỉnh trên bản gốc và bản chuyển đổi. Cả hai qua các thao tác mở và đóng 12 phòng, đăng nhập, phân quyền, tạo và duyệt việc, đăng xuất, đồng bộ và cách ly bản xem trước. So sánh hành vi theo các điểm kiểm tra, chưa so sánh mọi điểm ảnh.
- Bản cuối qua npm ci ở cả hai thư mục, npm run typecheck và npm run build. Hai lần biên dịch cùng môi trường cho cùng SHA-256 trên cả 10 tệp JavaScript.
- npm test đạt cả bốn nhóm. PGlite trong bộ nhớ kiểm tra quyền khách, quản trị thiếu MFA, người dùng có MFA thiếu quyền và quản trị đủ hai lớp. Kiểm tra quyền Hội đồng, sự đồng ý liên hệ, giới hạn 3 yêu cầu mỗi địa chỉ và 30 toàn hệ thống trong giờ, chuyển trạng thái, phiên bản, phụ thuộc, nhật ký và phục hồi dữ liệu mẫu.
- Playwright Chromium đạt ở 390 và 1440 px. Kiểm tra chạm và rê chuột, bố cục, CSP, ẩn mật khẩu, đăng ký và xác minh MFA mô phỏng, từ chối quyền, duyệt việc, trạng thái chưa nhận của ba người nhận mẫu, xóa nội dung khi đăng xuất. Kiểm tra 10 phản hồi hoặc đầu vào sai và ngân sách hợp lệ 0,29 USD. Không có kết nối dịch vụ hoặc WebSocket trên bản xem trước, kể cả khi kích hoạt sự kiện gửi biểu mẫu.
- npm audit ở cả hai thư mục báo 0 lỗ hổng đã biết lúc kiểm tra. So khớp cấu hình gốc và kiểm tra các mẫu khóa phổ biến trong nguồn trình duyệt và đầu ra. JWT công khai có vai trò anon. Không phát hiện khóa đặc quyền trong phạm vi này.

## Dựng bản xem trước và kiểm tra lại

Môi trường đã dùng Node 24.22.3, npm 11.19.1, Python 3.12, Playwright 1.62.0 và Chromium 156. Từ thư mục gốc, chạy các lệnh sau.

```sh
npm ci
npm ci --prefix tests
npm run build
npm test
python tests/browser.py
git diff --exit-code -- public/assets
python -m http.server 4173 --bind 127.0.0.1 --directory public
```

Nếu máy chưa có Playwright, cài bằng `python -m pip install playwright==1.62.0` và `python -m playwright install chromium`. Mở http://127.0.0.1:4173/ và http://127.0.0.1:4173/admin.html. Tại địa chỉ này đăng nhập và ghi dữ liệu bị vô hiệu hóa. Máy chủ tĩnh Python không áp dụng tệp _headers. Bộ kiểm thử trình duyệt tự nạp CSP từ tệp đó.

## Giới hạn và hoàn tác

- Chưa kiểm tra tài khoản thật, Supabase hoặc Cloudflare trực tiếp, Safari, thiết bị di động vật lý và mọi kết hợp dữ liệu cũ. Dữ liệu khác cấu trúc có thể làm phần liên quan báo lỗi tải. Hội đồng vẫn ghi tin, người nhận và liên kết bằng các yêu cầu riêng. Nếu mất mạng sau một lần ghi, cần làm mới trước khi gửi lại.
- Đã tham chiếu tài liệu đối chiếu V5.1 và bàn giao V2.3 trong kho. Chưa có bản riêng Master System Instructions V2.3.1 trong nhánh để xác nhận từng điều khoản.
- Angel GPT đối chiếu kiểu dữ liệu và điều kiện duyệt. Angel Muse kiểm tra lại giao diện, 12 phòng và cách ly bản xem trước. Minh Trí quyết định nghiệm thu riêng.
- Hoàn tác bằng `git revert <SHA-bàn-giao>` trên nhánh riêng rồi kiểm tra lại. Hoặc dựng thư mục độc lập bằng `git worktree add --detach ../lumiel-before-ts 5631b68e3265587d12870fe2ec6f377ac9be69d2` để lấy nguyên bộ public cũ. Không trộn HTML cũ với tài nguyên mới. Bản cũ có hai lỗi kiểm tra kiểu đã nêu. Không cần phục hồi cơ sở dữ liệu.
