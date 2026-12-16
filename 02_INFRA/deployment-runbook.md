# Vận hành backend 5A

Khi nâng từ 2A, dừng các tiến trình ghi, sao lưu nhất quán cơ sở dữ liệu cùng khóa giải mã và kiểm tra khả năng phục hồi ở môi trường riêng. Giữ cấu hình `DEMO_MODE`, `HOSMIND_DATA`, `DATABASE_URL` và `DATA_KEY` của cơ sở tương ứng. Chạy `python3 run.py migrate` một lần trước khi bật các tiến trình. Phiên bản 5A thêm 17 bảng, giữ các bảng 2A và tạo liên kết danh bạ cho đơn cũ. Không tính lại doanh thu từ các lượt đã đóng trước nâng cấp. Trước khi tiếp tục với khách đang ở, xác nhận mã phòng, loại và giá có hiệu lực từ ngày đến. Xem [quy tắc tính tiền và chuyển đổi 5A](../00_README/backend-5A.md).

## Cấu hình cục bộ

Chạy `python3 run.py` ở thư mục gốc. Thư mục `.runtime/` chứa SQLite, khóa `local.key` và ảnh tạm mã hóa trong `scans/`. Có thể đặt `HOSMIND_DATA` vào thư mục riêng. Dùng một thư mục chưa có dữ liệu để bắt đầu bài demo mới. Giữ khóa đi kèm cơ sở dữ liệu cũ để tránh mất khả năng giải mã.

`GET /health` trả trạng thái `ok`, timestamp UTC và chế độ `demo`; `HEAD /health` trả 200 không có body. Endpoint này không truy vấn DB. Để kiểm tra DB, đăng nhập, gọi `GET /setup`, tạo một booking giả lập và đối chiếu `GET /events` bằng tài khoản quản lý. OpenAPI có tại `/openapi.json`. Biến môi trường của tiến trình được ưu tiên hơn `.env` ở thư mục gốc. Xem [hướng dẫn vận hành 24/7](../HUONG_DAN_VAN_HANH_24_7.md) cho PostgreSQL và monitoring.

## Bộ phân loại tùy chọn

Giữ trống các biến `LLM_` để chạy cục bộ. Khi được phép xử lý dữ liệu với nhà cung cấp, cấu hình ba giá trị trong `.env` theo [mẫu](../.env.example) rồi khởi động lại.

| Biến | Giá trị cần cấp |
| --- | --- |
| `LLM_URL` | URL đầy đủ dạng HTTPS của endpoint chat completions. Chỉ cho phép HTTP với loopback |
| `LLM_API_KEY` | Khóa dịch vụ, gửi qua Bearer |
| `LLM_MODEL` | Tên mô hình hỗ trợ trả nội dung JSON |
| `LLM_TIMEOUT_SECONDS` | Mặc định 3 giây cho từng thao tác mạng, giới hạn trong khoảng 0,2 đến 10 |
| `LLM_MIN_CONFIDENCE` | Ngưỡng chấp nhận mặc định 0,80 |

Nội dung `choices[0].message.content` là chuỗi JSON theo dạng `{"categories":["towels","maintenance"],"confidence":0.92}`. Chỉ nhãn thuộc SOP mẫu được chấp nhận. Kiểm tra `mode` trong `/requests/{request_id}`. `no_key`, `invalid_endpoint`, `invalid_label`, `low_confidence` và `unavailable_or_invalid` dùng phân loại theo quy tắc. `other` chuyển lễ tân xác minh. Mô hình không hạ rủi ro đã nhận biết tại máy chủ. Với bộ đo câu yêu cầu, cấu hình LLM cũng được áp dụng và có thể phát sinh phí dịch vụ.

## PostgreSQL và Redis tùy chọn

Dùng môi trường riêng cho cơ sở, tránh tái sử dụng kho dữ liệu demo. Chạy các lệnh từ thư mục gốc trên macOS hoặc Linux. Cài gói bổ sung trước khi cấu hình kết nối.

```bash
python3 -m venv .venv
.venv/bin/python -m pip install -r 02_INFRA/requirements-deploy.txt
.venv/bin/python -c 'from cryptography.fernet import Fernet; print(Fernet.generate_key().decode())'
```

Lệnh cuối sinh khóa mới cho cơ sở dữ liệu trống. Bảo quản khóa bên ngoài mã nguồn, dùng chung cho API và worker. Đặt biến môi trường hoặc `.env` riêng với các giá trị triển khai thực. Các chuỗi `THAY_` dưới đây chỉ mô tả vị trí cần điền. Có thể để trống `REDIS_URL` để giữ lịch nền cục bộ cả khi dùng PostgreSQL.

```dotenv
DEMO_MODE=0
AUTO_SEED_DEMO=false
DATA_KEY=THAY_KHOA_FERNET
DATABASE_URL=postgresql://hosmind:THAY_MAT_KHAU@127.0.0.1:5432/hosmind
REDIS_URL=redis://127.0.0.1:6379/0
HOSMIND_DATA=/var/lib/hosmind
HOST=127.0.0.1
PORT=8000
FRONT_DESK_PHONE=THAY_SO_TRUC
SCAN_TTL_SECONDS=900
TICK_SECONDS=15
```

Chuẩn bị cơ sở dữ liệu và tài khoản PostgreSQL có quyền tạo bảng. Cấp quyền đọc ghi thư mục dữ liệu cho tài khoản dịch vụ. `python3 run.py migrate` tạo bảng còn thiếu và thêm các cột đo lường mới của `experiment_metrics`. Lệnh không tự chuyển dữ liệu SQLite sang PostgreSQL hoặc xóa dữ liệu cũ. Sao lưu và lập migration riêng trước các đợt đổi schema khác.

1. Dùng `python3 run.py admin` cho từng tài khoản. Chọn cùng mã khách sạn, tránh mã `demo` khi đã tắt chế độ demo. Tạo `manager` thuộc `management`, `reception` thuộc `reception`, `staff` thuộc `housekeeping` hoặc `engineering`. Mật khẩu nhập tương tác từ 12 ký tự. SOP mẫu được khởi tạo theo khách sạn. Kiểm tra và điều chỉnh ca `shift_start`, `shift_end` và bảng `sop` theo thực tế trước khi mở thử.
2. Khởi động một tiến trình `python3 run.py`. Nếu dùng Redis, mở terminal thứ hai và chạy `python3 run.py worker`. Dùng chung DB và vùng ảnh mã hóa. Mỗi môi trường dùng một Redis DB riêng.
3. Lịch nền gửi tín hiệu `tick` qua Redis khi worker đang hoạt động. Nếu không thấy worker hoặc mất kết nối, API chạy dọn ảnh và kiểm tra hạn tại chỗ. OCR, gọi LLM và benchmark vẫn chạy trong yêu cầu HTTP. Lên lịch đo lô lớn ngoài giờ trực và điều chỉnh thời gian chờ của proxy.
4. Kiểm tra `GET /health` có `demo=false`, phân quyền, ca trực, cảnh báo, xóa ảnh sau xác nhận và dọn ảnh bỏ dở. Thử phục hồi dữ liệu đã mã hóa trong môi trường cô lập. Trước khi mở ra mạng, dùng HTTPS, hạn chế quyền truy cập API nội bộ và Swagger, giới hạn lưu lượng, tránh ghi nội dung yêu cầu, token hoặc ảnh vào log.

## Lưu trữ

Kho ảnh tạm không thuộc phạm vi sao lưu. Bản xác nhận lưu thông tin đã mã hóa trong DB. Xóa ảnh tạm không xóa thủ công các bản tải xuống hoặc bản sao tại thiết bị người dùng. Chưa có lịch hủy hồ sơ lưu trú dài hạn. Thống nhất thời hạn với cơ sở và kiểm soát bản sao lưu trước khi thu dữ liệu thật. Khi dịch vụ ngừng, quá trình dọn TTL tạm dừng và chạy lại lúc khởi động.
