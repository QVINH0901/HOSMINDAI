# Kiểm chứng phần mềm 5B

Đây là kiểm chứng phần mềm bằng dữ liệu giả lập, không phải kết quả vận hành tại khách sạn.

| Kiểm tra | Kết quả đã xác nhận |
| --- | --- |
| `npm run build` trên mã nguồn | TypeScript không có lỗi; Vite tạo bản production thành công. |
| `python3 run.py test` | 65 bài qua; một cảnh báo deprecation từ Starlette TestClient/httpx. |
| `contract.spec.ts` qua API/Vite trong lượt phát triển trước | 3 bài qua, gồm OpenAPI, CSV, benchmark và nhận/trả phòng thu hồi QR. |
| Kiểm tra trực quan sơ đồ trong lượt phát triển trước | Đã mở sơ đồ 15 phòng, thu gọn sidebar, kiểm tra chiều rộng desktop 1440 px và mobile 390 px bằng trình duyệt tích hợp. |
| Gói ZIP | Đã kiểm tra CRC, danh sách 130 tệp trước khi thêm biên bản này; có mã nguồn, lockfile, dữ liệu mẫu, tài liệu. Không có node_modules, dist, runtime, cơ sở dữ liệu hay khóa cục bộ. |
| Giải nén và cài lại frontend | `npm ci --offline` từ cache tại máy phát triển cài 91 gói; bản giải nén chạy `npm run build` thành công. Máy mới dùng `npm ci` với mạng. |
| Backend từ bản giải nén | 65 bài qua. |
| Phát hiện bộ Playwright từ bản giải nén | 10 bài được nhận diện trong 3 tệp. Đây là xác nhận nạp test, không phải 10 bài đã chạy qua. |

## Kiểm tra chưa hoàn tất trong phiên đóng gói

Các ca trình duyệt mới trong `operations.spec.ts` và toàn bộ hồi quy UI chưa chạy xong. Sandbox chặn mở cổng localhost và khởi động Chromium; các yêu cầu xét duyệt ngoài sandbox hết thời gian. Không ghi nhận chúng là PASS. Sau khi giải nén ở môi trường cho phép localhost, tại `01_SOURCE_CODE/apps/web` chạy `npx playwright install chromium`, rồi `npm test` để chạy đủ 10 bài. Kiểm tra bản in trên máy in thực của quầy trước khi dùng chính thức.

Các ca mới bao gồm mở toàn bộ màn hình quản trị, kiểm tra tràn ngang ở 390/320 px, bán minibar giảm kho, chuyển phòng/gia hạn, thanh toán kết hợp, nợ OTA, thu nợ và bàn giao tiền bằng đúng người nhận. Test dùng cơ sở dữ liệu tạm do `scripts/demo.mjs` mở; không chạy trên cơ sở dữ liệu khách sạn đang sử dụng.

Kết quả phỏng vấn, 50 ảnh thật, 200 câu thực và thử nghiệm tại khách sạn là **[CHỜ ĐIỀN SỐ LIỆU THỰC TẾ CỦA NHÓM]**.
