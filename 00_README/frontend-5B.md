# Giao diện HOSMIND AI 5B

Frontend nằm tại `01_SOURCE_CODE/apps/web`, dùng React, TypeScript, Vite, Tailwind CSS và Lucide. Tất cả thao tác nghiệp vụ gọi API 5A qua lớp client chung, dùng `VITE_API_URL` khi deploy riêng, mặc định `http://localhost:8000` khi phát triển local. Chế độ demo tạm vẫn gọi `/api` qua proxy riêng; bản production cùng FastAPI có thể dùng `/api` nếu không đặt URL. Frontend không chứa API key của LLM. Danh mục tuyến có kiểm tra kiểu theo `packages/contracts/openapi.json`. Đường dẫn API, phân quyền và cấu trúc dữ liệu 2A tiếp tục được sử dụng. Xem [deploy Render + Vercel](../02_INFRA/render-vercel.md).

## Chạy ứng dụng

Tại thư mục dự án chứa `run.py`, cài Python 3.11+ và Node.js 20.19+ hoặc 22.12+, npm rồi chạy:

```bash
npm --prefix 01_SOURCE_CODE/apps/web ci && npm --prefix 01_SOURCE_CODE/apps/web run demo
```

Mở [localhost:5173](http://127.0.0.1:5173). Bấm **Vào trải nghiệm HOSMIND demo**. API riêng chạy trên cổng 8010 với SQLite tạm; dừng bình thường bằng Ctrl+C sẽ dọn dữ liệu demo. Lần đầu có 3 tầng, 15 phòng và dữ liệu quản trị mẫu từ seed 5A, sau đó giao diện tạo thêm 12 booking và các yêu cầu mẫu. Không dùng dữ liệu thực ở chế độ này.

Để giữ dữ liệu giữa các lần mở, chạy `python3 run.py` tại Terminal thứ nhất và `npm --prefix 01_SOURCE_CODE/apps/web run dev` tại Terminal thứ hai. API mặc định cổng 8000. Tài khoản demo và cách tạo cơ sở thật nằm trong [README](../README.md) và [hướng dẫn triển khai](../02_INFRA/deployment-runbook.md). Bản build dùng cùng FastAPI được tạo bằng `npm --prefix 01_SOURCE_CODE/apps/web run build`; FastAPI đọc `dist/` khi khởi động.

## Các màn hình

| Nhóm | Thao tác trên giao diện | API chính |
| --- | --- | --- |
| Sơ đồ khách sạn | Phòng theo tầng, trạng thái, tìm kiếm, tạo booking, import có xem trước, nhận phòng MRZ và chọn cách tính giá | `/hotel`, `/floors`, `/rooms`, `/room-types`, `/bookings`, `/checkin` |
| Thao tác tại phòng | Dịch vụ/minibar, gia hạn, chuyển phòng cho quản lý, yêu cầu hộ khách, khai báo, phiếu nhận phòng, thanh toán/trả phòng | `/stays/{stay_id}/services`, `/extend`, `/transfer`, `/requests`, `/bill`, `/checkout`, `/declaration.csv`, `/declared` |
| Khách sạn | Tạo/sửa hồ sơ cơ sở, tầng, phòng; nhật ký lọc nhân viên/hành động/đối tượng | `/hotel`, `/floors`, `/rooms`, `/events` |
| Loại phòng & Cài đặt | Tạo/sửa loại phòng, giá có hiệu lực, giá giờ/đêm/ngày, cuối tuần và quá giờ; tính báo giá; thiết lập máy in tại thiết bị | `/room-types`, `/rates`, `/rates/quote`; mẫu in lưu tại trình duyệt |
| Dịch vụ & Kho | Danh mục, tồn, tạo/sửa giá dịch vụ, nhập/giảm tồn có lý do, lịch sử biến động, tổng dịch vụ bán theo kỳ | `/services`, `/services/{service_id}/stock`, `/stock-entries`, `/reports/services` |
| Công nợ & Thu chi | Phiếu thu/chi, nợ khách/OTA, nợ quá hạn, danh sách hóa đơn còn nợ, thu tiếp hóa đơn | `/vouchers`, `/expenses`, `/receivables`, `/invoices`, `/invoices/{invoice_id}/payments` |
| Doanh thu & Thống kê | Biểu đồ cơ cấu doanh thu, hóa đơn, đối soát số dư, thống kê và lịch dọn phòng/bảo trì, xác nhận hoàn thành | `/reports/summary`, `/reports/reconcile`, `/invoices`, `/work-orders` |
| Khách hàng | Đang ở, chờ nhận/import, khách theo ngày, danh bạ, sửa liên hệ, tra lịch sử và gắn đơn khách quay lại, đồ để quên và trả đồ | `/guests`, `/customers`, `/bookings/{booking_id}/customer`, `/lost-found` |
| Nhân viên & Ca trực | Tạo/sửa nhân viên, giờ làm, quyền theo bộ phận, khóa tài khoản, bàn giao ca/tiền và xác nhận số thực nhận | `/staff`, `/handovers`, `/handovers/recipients`, `/handovers/{handover_id}/accept` |
| AI & Cổng khách | Điều phối SLA, duyệt Cấp 3, log ba Agent, QR Việt/Anh, benchmark và hướng dẫn thao tác | API `/tasks`, `/requests`, `/alerts`, `/guest`, `/benchmarks` hiện có |

Các danh sách lịch sử dùng phân trang 200 dòng theo API. Danh bạ hiển thị lịch sử liên quan trong trang kết quả của API; trường hợp lịch sử trên 200 dòng nên dùng màn hình khách theo ngày để tra từng kỳ. Biểu đồ chỉ sử dụng số trả từ báo cáo API. Dữ liệu giả lập không được mô tả thành kết quả thực địa.

## Vai trò và phiên làm việc

Thanh bên lọc theo quyền máy chủ. Quản lý có toàn bộ nghiệp vụ. Lễ tân có đặt/nhận/trả phòng, thu hóa đơn, công nợ, khách hàng và lịch công việc; kho, phiếu chi, đối soát và nhân sự dành cho quản lý. Nhân viên buồng phòng/kỹ thuật chỉ thấy công việc thuộc quyền, sơ đồ không chứa tên khách, đồ họ ghi nhận và bàn giao ca của họ. Người nhận mới xác nhận được biên bản. Khóa hoặc đổi bộ phận/mật khẩu thu hồi phiên theo API.

Chuyển nhanh **góc trên bên phải** chỉ xuất hiện trong chế độ demo. Mỗi lựa chọn đăng nhập một tài khoản demo và thu hồi phiên cũ. Giao diện xoá dữ liệu màn hình của vai cũ trước khi hiển thị dữ liệu vai mới. Cơ sở vận hành dùng đăng nhập thực và đăng xuất khi đổi người trực.

Ba Agent tiếp tục có danh mục công cụ hạn chế ở backend. Phê duyệt yêu cầu Cấp 3 chỉ duyệt công việc; quản lý phải thực hiện chuyển phòng hoặc nghiệp vụ tài chính ở màn hình tương ứng. Frontend không bổ sung tool tài chính cho Agent.

## Thanh toán và mẫu in

Phiếu nhận phòng có mã booking, phòng, khách, ngày nhận/trả. Hóa đơn dùng các dòng tiền phòng, dịch vụ, quá giờ và lịch sử chuyển từ máy chủ. Phiếu thu in theo từng khoản nhận thực tế. In bằng iframe riêng có print stylesheet, không đưa thanh bên hoặc nút bấm vào phiếu; mẫu khổ cuộn có vùng nội dung 72 mm, A4 có lề 16 mm. Tùy chọn máy in được lưu riêng theo mã khách sạn trên trình duyệt, có nút in thử.

Trước khi trả phòng, nhân viên đối chiếu tổng tạm tính, số tiền mặt/chuyển khoản và số dư nợ. Máy chủ kiểm lại `expected_total_vnd`; nếu giá thay đổi sau lúc xem, đóng tạm tính và mở lại để nhận số mới. Chuyển khoản cần mã tài khoản và mã giao dịch. Khoản ghi sổ có `request_id` cố định trong lần mở biểu mẫu để tránh ghi lặp khi bấm liên tiếp. Khi mạng mất sau khi lưu, kiểm tra lịch sử trước khi mở biểu mẫu mới.

Hóa đơn tải về là HTML của API và dùng phiên nhân viên để tải, không đưa token vào URL. Đây là chứng từ nội bộ. In PDF qua hộp thoại máy in; hóa đơn điện tử, đảo phiếu đã chốt và ngân hàng tự động chưa tích hợp trong 5A.

## Kiểm thử và đóng gói

```bash
python3 run.py test
npm --prefix 01_SOURCE_CODE/apps/web run build
```

Kiểm thử frontend từ `01_SOURCE_CODE/apps/web`:

```bash
npx playwright install chromium
npm test
```

`contract.spec.ts` kiểm tra API qua Vite; `flows.spec.ts` kiểm tra bốn luồng OCR/QR/AI/benchmark; `operations.spec.ts` kiểm tra màn hình, chiều rộng 1440/390/320 px, minibar, chuyển phòng, gia hạn, hóa đơn và bàn giao tiền. Test tự chạy API và Vite tạm trên 8016/5186, không dùng cơ sở dữ liệu đang vận hành. Ảnh kiểm thử được tạo dưới `test-results/`.

Đóng gói bằng `python3 01_SOURCE_CODE/scripts/package_release.py`. ZIP gồm mã nguồn, lockfile, cấu hình mẫu, dữ liệu giả lập và tài liệu, bỏ dữ liệu chạy, môi trường đã cài, khóa, `.env`, build và kết quả test. Người nhận giải nén và chạy lệnh demo bên trên.

Xem [phạm vi và giới hạn](scope-and-limitations.md). Số liệu phỏng vấn, OCR trên ảnh thật và thử tại khách sạn tiếp tục mang nhãn **[CHỜ ĐIỀN SỐ LIỆU THỰC TẾ CỦA NHÓM]**.
