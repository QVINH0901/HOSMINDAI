# Phạm vi bản nâng cấp 5B

## Có thể trình diễn

- Tạo booking, xem trước và xác nhận nhập CSV/XLSX, đọc hộ chiếu TD3 tại máy chủ, đối chiếu thủ công, xóa ảnh, xuất CSV, ghi nhận đã khai báo và trả phòng.
- Token cho từng lượt lưu trú, yêu cầu tiếng Việt hoặc tiếng Anh, tách việc theo danh mục, đề xuất trực ca, quyết định của nhân viên, cảnh báo SLA, xác nhận hoặc mở lại việc.
- Swagger chạy từ tài nguyên cục bộ. `GET /events` dành cho quản lý. Bộ đo dùng cùng hàm nhận diện và phân loại với quy trình nghiệp vụ.
- Quản trị cơ sở, tầng, phòng, loại phòng, bảng giá và báo giá, dịch vụ/tồn kho, công nợ, phiếu thu/chi, doanh thu/đối soát, khách hàng, đồ để quên, lịch dọn phòng/bảo trì, nhân viên và bàn giao có giao diện kết nối API 5A. In phiếu nhận phòng, phiếu thu và hóa đơn nội bộ theo 80 mm/A4.

## Giới hạn cần nói rõ khi demo

- Mỗi đơn hỗ trợ một hồ sơ hộ chiếu chính. `guests` là số khách của booking. Chưa có hồ sơ cho từng người đi cùng. Phòng lấy từ danh mục API; CSV/XLSX chỉ nhập booking, chưa đồng bộ hai chiều về PMS.
- OCR hỗ trợ TD3 thông dụng. Số giấy tờ kéo dài sang trường tùy chọn, ảnh mờ và năm sinh có thế kỷ không rõ cần nhân viên đối chiếu. Check digit chỉ kiểm tra tính nhất quán, không xác thực giá trị pháp lý, tính thật giả hay hiệu lực hộ chiếu.
- CSV hỗ trợ điền biểu mẫu theo trang 16 của `Chat LGTV-report.pdf`. Nhân viên chịu trách nhiệm khai trên hệ thống bên ngoài và kiểm tra hạn phù hợp với cơ sở. Mốc 12 giờ trong API là cấu hình nghiệp vụ cố định của bản thử. Chưa kết nối cổng tiếp nhận.
- Cổng khách hiện phản hồi ngay khi gửi. Giao diện nhân viên truy vấn định kỳ khoảng 15 giây khi tab hiển thị, cổng khách khoảng 5 giây. Cần có người trực. Chưa có SMS, cuộc gọi tự động hoặc thông báo đẩy. Token khách được thu hồi khi nhân viên trả phòng.
- Seed có 15 phòng trên 3 tầng; màn hình lấy trạng thái từ API. Booking demo dùng mã ngoài danh mục sẽ xuất hiện trong nhóm riêng khi đang giữ phòng. Chế độ vận hành thật yêu cầu mã phòng hợp lệ. Mã QR trỏ đến địa chỉ web đang mở; loopback chỉ dùng được trên cùng máy.
- Hóa đơn là phiếu nội bộ, chưa phát hành hóa đơn điện tử hoặc tự thu/hoàn tiền qua ngân hàng. Báo cáo doanh thu theo ngày xuất hóa đơn, dòng tiền theo ngày lập phiếu, dịch vụ theo ngày thêm vào phòng. Chưa có đảo phiếu đã chốt, lịch đặt từng khung giờ trong cùng ngày, đồng bộ PMS/ngân hàng hoặc cấu hình in dùng chung giữa thiết bị.
- Agent 1 dùng từ khóa, nút dịch vụ và bộ phân loại LLM tùy chọn. Agent 2 và 3 dùng SOP, truy vấn dữ liệu và quy tắc trạng thái. Các bước quan sát, đề xuất và phản hồi có giới hạn. Mô hình chỉ trả nhãn cùng độ tin cậy. Cả ba agent đều không có quyền đổi phòng thật, ghi giá, thanh toán, bồi thường hay hoàn tiền.
- Từ khóa có thể bỏ sót cách diễn đạt mới hoặc báo nhầm. Nút khẩn cấp luôn đi thẳng tới cảnh báo. Văn bản gửi ra ngoài được lọc từ vựng và che định danh theo mẫu, vẫn có nguy cơ với tên riêng trùng từ thông dụng. Mặc định không gọi nhà cung cấp ngoài.
- Chưa có đánh giá hiệu quả tại khách sạn. Dữ liệu giả lập chỉ phục vụ thử hệ thống. Khi quay video, tránh để lộ token và chỉ dùng tài liệu giả lập.

## Trước khi thử tại cơ sở

Thống nhất danh mục SOP, người trực, số liên hệ, quy trình báo động và cách đối chiếu biểu mẫu với quản lý. Rà soát mục đích và quyền xử lý dữ liệu, thời hạn lưu hồ sơ, quyền truy cập tệp tải về, quy trình xóa và sao lưu. Thử nghiệm bản cài riêng theo [hướng dẫn vận hành](../02_INFRA/deployment-runbook.md).
