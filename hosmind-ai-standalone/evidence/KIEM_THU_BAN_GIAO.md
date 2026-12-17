# HOSMIND AI độc lập — Biên bản bàn giao

Ngày kiểm tra: 17/12/2026 (giờ Việt Nam).

## Website và mã nguồn

- Website production: <https://hosmind-ai.vercel.app/>.
- Kho mã nguồn: <https://github.com/QVINH0901/HOSMINDAI/tree/main/hosmind-ai-standalone>.
- Nền tảng: React, TypeScript, Vite, Tailwind CSS; triển khai Vercel, không cần Backend hoặc biến môi trường.
- Production đã mở bằng một phiên Chromium mới, không đăng nhập Vercel và không dùng token bỏ qua bảo vệ.
- Người dùng khác nhận dữ liệu mẫu mới trong trình duyệt của họ; không nhận bộ dữ liệu thao tác thử của người kiểm tra.

## Kết quả kiểm thử

`npm run build` hoàn tất: TypeScript không báo lỗi, Vite tạo thành công bản production.

Bản bàn giao ban đầu đạt **4/4 bài kiểm thử** trên local và tên miền production. Bản rà soát ngày 17/12/2026 mở rộng thành **6 bài kiểm thử giao diện/nghiệp vụ**, đã đạt **6/6 trên local**, và thêm **4/4 kiểm thử cấu hình cloud**. Kết quả production mới nhất được lưu trong `playwright-public.json` khi chạy lại sau triển khai. Không xem kết quả này là số liệu thử nghiệm thực địa tại khách sạn.

| Bài kiểm thử                     | Các điều kiện đã xác nhận                                                                                                                                                                                                                                                                                                                     |
| -------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Luồng lưu trú xuyên suốt         | MRZ mẫu hợp lệ cả 4 checksum, tô nổi ký tự dễ nhầm, xác nhận có con người, xóa tham chiếu ảnh tạm; đồng hồ 12 giờ; bán 2 chai nước và trừ đúng tồn kho; yêu cầu gộp tách thành 2 việc; Lễ tân bị khóa duyệt Cấp 3; Quản lý duyệt; giao việc và hoàn thành; trả phòng lập hóa đơn; tải CSV; stylesheet in ẩn Sidebar; dữ liệu còn sau tải lại. |
| Booking, benchmark và phân quyền | CSV có phòng không tồn tại không ghi một phần; CSV mẫu nhập được 10 booking; chạy 50 trường hợp MRZ và 200 câu giả lập; xuất CSV; Buồng phòng không thể nhận phòng.                                                                                                                                                                           |
| Điện thoại và quản trị           | Viewport 390 × 844; mở menu, thêm dịch vụ, tải lại vẫn còn; trang không tràn ngang.                                                                                                                                                                                                                                                           |
| Quy tắc nghiệp vụ                | Checksum sai bị phát hiện; chặn bán quá tồn; chặn quyền tài chính; Cấp 3 không được giao trước duyệt; Agent không thay đổi phiếu thu; lọc khẩn cấp ưu tiên; SLA quá hạn chỉ chuyển cấp một lần; CSV vô hiệu hóa công thức; loại khoản thu được giữ trên hóa đơn khi đổi tên mặt hàng.                                                         |

Hai bài kiểm thử mới duyệt 29 màn hình quản trị cùng sơ đồ phòng, phát hiện lỗi JavaScript/console/tài nguyên tải trang; đồng thời kiểm tra các mức giá 0 đồng vẫn giữ nguyên sau lưu, tải lại và mở sửa.

Cài mới/build bằng npm 12.2.3 đã chạy không có cảnh báo cấu hình hoặc install script; `npm audit` trả về 0 lỗ hổng được ghi nhận cho lockfile tại thời điểm kiểm tra. Xem [chi tiết khắc phục Vercel](KHAC_PHUC_CANH_BAO_VERCEL.md).

Ngoài kiểm thử tự động, đã thao tác trên Chrome tại production: nhận phòng 201 bằng hộ chiếu mẫu → thêm 2 chai nước → gửi “Thêm 2 khăn tắm và giảm giá 20%” → Quản lý phê duyệt việc nhạy cảm → trả phòng và xuất CSV hóa đơn. Đây là giao dịch mô phỏng trong localStorage, không phát sinh thanh toán thật.

## Dữ liệu và khả năng khôi phục

- Dữ liệu mẫu: 3 tầng, 15 phòng, 2 loại phòng, 10 mặt hàng/dịch vụ; kèm booking, khách lưu trú, hóa đơn công nợ, bảo trì, giao ca và đồ để quên giả lập.
- Khóa lưu trữ: `hosmind.standalone.v3`. Không ghi ảnh hộ chiếu vào localStorage.
- Có sao lưu/nhập JSON và nút Khôi phục dữ liệu mẫu. Khôi phục sẽ tải bản sao lưu trước khi thay thế dữ liệu.
- Mọi giao dịch chỉnh sửa chạy trên bản sao, kiểm tra và lưu trước khi thay giao diện; chặn ghi đè từ tab có revision cũ.
- Xuất CSV và in phiếu/hóa đơn là chức năng của trình duyệt, không cần máy chủ.

## Giới hạn phải giữ khi trình bày

1. localStorage tách riêng từng trình duyệt/thiết bị, có thể mất khi xóa dữ liệu website. Không có đồng bộ cloud hoặc giao tiếp QR giữa hai máy. Sao lưu JSON thường xuyên khi thử nghiệm.
2. Thanh đổi vai trò là mô phỏng phân quyền; không phải hệ thống xác thực cho nhiều nhân viên.
3. MRZ được phân tích từ dòng nhập hoặc mẫu. Ảnh chỉ phục vụ đối chiếu, chưa có OCR từ điểm ảnh. Mẫu CCCD không chứng minh khả năng OCR CCCD.
4. Điều phối sử dụng quy tắc cục bộ, không gọi LLM. Nhật ký hiển thị bước kiểm tra/SOP/phân công/chuyển cấp, không phải suy nghĩ nội bộ của mô hình.
5. Bộ benchmark giả lập kiểm tra parser/checksum và phân loại quy tắc. 50 biến thể MRZ không phải 50 ảnh thật; 200 câu gồm 10 tình huống lặp. Số liệu phỏng vấn khách sạn và đánh giá thực địa vẫn là **[CHỜ ĐIỀN SỐ LIỆU THỰC TẾ CỦA NHÓM]**.
6. Mốc 12 giờ là nhắc nội bộ; CSV cần đối chiếu với cổng khai báo trước khi sử dụng. Phiếu in là chứng từ nội bộ, chưa phải hóa đơn điện tử.
7. App chạy độc lập phía client sau khi tải trang; không tuyên bố khả năng tải trang lần đầu khi mất Internet. Việc phục vụ website không phụ thuộc máy tính cá nhân đang bật.
8. Phiên Codex này không có công cụ xuất React Artifact tương tác ngay trong nội dung chat. Bản chạy đầy đủ được cung cấp qua website và bản xem trước trong panel trình duyệt của Codex.

## Tự kiểm tra lại

```bash
npm ci
npm run build
npx playwright install chromium
npm test
```

Kiểm thử tên miền production trong phiên trình duyệt mới:

```bash
TEST_BASE_URL=https://hosmind-ai.vercel.app npm test
```

Các ca kiểm thử chỉ dùng dữ liệu giả lập trong trình duyệt cô lập, không ghi vào cơ sở dữ liệu khách sạn hoặc dữ liệu của thiết bị khác.
