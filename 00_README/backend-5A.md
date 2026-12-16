# HOSMIND AI | Hướng dẫn backend 5A

Các nghiệp vụ quản trị chạy trên FastAPI, SQLAlchemy và SQLite. Giao diện [Web 5B](frontend-5B.md) đã kết nối các nghiệp vụ này và lấy danh mục 15 phòng từ `GET /rooms`. Tài liệu dưới đây hướng dẫn gọi API trực tiếp; các tài liệu dự thi trước 5A/5B mô tả phạm vi MVP ban đầu.

## Khởi động

Từ thư mục chứa `run.py`, chạy `python3 run.py`. Mở [Swagger cục bộ](http://127.0.0.1:8000/docs), chọn `POST /auth/login` và đăng nhập với `hotel_id` là `demo`, `username` là `manager`, `password` là `Demo-manager-27`. Đưa giá trị `access_token` vào **Authorize**. Dùng các [tài khoản mẫu](demo-credentials.example.md) để thử những vai trò khác nhau. Không dùng thông tin khách thật trong demo.

| Lệnh | Tác dụng |
| --- | --- |
| `python3 run.py seed` | Tạo mẫu trên SQLite demo, giữ thay đổi đã có khi chạy lại. Chạy API cũng tự khởi tạo lần đầu. |
| `python3 run.py migrate` | Tạo bảng còn thiếu và bổ sung liên kết danh bạ cho đơn cũ. Chế độ demo cũng tạo mẫu. |
| `python3 run.py test` | Chạy toàn bộ kiểm thử trên thư mục SQLite và ảnh tạm tách biệt. |
| `python3 run.py admin` | Tạo tài khoản cơ sở qua Terminal. Chọn `manager`, bộ phận `management` cho lần đầu. |

Mẫu giả lập có các tầng 2, 3, 4, mỗi tầng 5 phòng, hai loại phòng, sáu mức giá cơ sở, tám mặt hàng theo dõi tồn và hai dịch vụ không quản lý tồn. Bốn đơn `SAMPLE5A` đã trả phòng vào ngày trước lần khởi tạo. Kiểm tra `GET /invoices` để biết ngày phát sinh chính xác. Có phiếu thu tiền mặt, chuyển khoản, chi vận hành, nợ khách, nợ đại lý, giao ca, giao tiền, đồ để quên, dọn phòng và lịch bảo trì. Giá và doanh thu mẫu chỉ dùng kiểm thử phần mềm.

## Ca thử tại quầy

1. Mở `GET /rooms` lấy `id` của phòng trống. Tạo đơn `POST /bookings` với `room` là **mã** phòng hoặc nhập [CSV 10 đơn](../03_DEMO_DATA/synthetic-bookings/bookings-10.csv) qua `/bookings/import` và `/bookings/import/{batch_id}/confirm`. Dùng `booking_ids[0]` để thử đơn 302 trên cơ sở demo mới. Các ngày đặt trong CSV là dữ liệu giả lập. Khi chạy lại, thay mã tham chiếu và chọn khoảng ngày trống.
2. Tải [ảnh TD3 mẫu](../03_DEMO_DATA/sample-mrz-consented-or-synthetic/synthetic-1.png) lên `POST /checkin/{booking_id}/scan`. Đối chiếu `fields`, `checks` và `letter_positions`. Gửi `POST /checkin/{booking_id}/confirm` với `scan_id` thực từ phản hồi, `reviewed` bằng `true`, `corrections` là `{}` và `rate_mode` là `daily`, `overnight` hoặc `hourly`. Ảnh tạm bị xóa khi xác nhận. Mốc nhắc 12 giờ tính từ `arrival`. Các API xuất khai báo, QR, yêu cầu, SLA và benchmark tiếp tục dùng như [hướng dẫn 2A](../README.md).
3. Lấy `stay_id`. Khi chuyển phòng, quản lý gọi `POST /stays/{stay_id}/transfer` với trường `room_id` lấy từ `/rooms`. Khi gia hạn, lễ tân gọi `POST /stays/{stay_id}/extend` với `departure` dạng `YYYY-MM-DD` sau ngày trả cũ. Hệ thống từ chối phòng đã có khách, tạm khóa, thiếu sức chứa hoặc trùng lịch. Đổi phòng giữ giá đã chốt, lịch sử chuyển, mã QR, giờ đến và hạn nhắc ban đầu.
4. Tìm `WATER` qua `GET /services`, thay giá trị `service_id` bên dưới bằng `id` tương ứng và gửi `POST /stays/{stay_id}/services`. Giao dịch ghi cả dòng bán lẫn biến động kho. Giá bán về sau không làm thay đổi dòng đã ghi.

```json
{"request_id":"ban-302-001","service_id":"ID_CUA_WATER","quantity":2}
```

5. Gọi `GET /stays/{stay_id}/bill` và đối chiếu `lines`, `room_vnd`, `service_vnd`, `total_vnd`. Ví dụ dưới áp dụng khi khách ở một đơn vị ngày giá 700.000 đồng, mua hai chai nước giá 10.000 đồng mỗi chai và chưa phát sinh quá giờ. Thay `expected_total_vnd` bằng số vừa xem. Gửi `POST /stays/{stay_id}/checkout`.

```json
{
  "expected_total_vnd": 720000,
  "payments": [
    {"request_id":"thu-302-001","method":"cash","amount_vnd":200000},
    {"request_id":"thu-302-002","method":"transfer","account":"QUAY01","bank_ref":"GD302A","amount_vnd":400000}
  ],
  "debtor_kind":"ota",
  "debtor_name":"Đại lý mẫu",
  "due_date":"2027-01-31"
}
```

6. Kiểm tra `invoice.balance_vnd`. Với các số trên, đại lý còn nợ 120.000 đồng. `GET /receivables?debtor_kind=ota`, `GET /receivables?overdue=true` và `GET /invoices?unpaid=true` liệt kê các số dư dương. Gọi `POST /invoices/{invoice_id}/payments` với đối tượng `Payment` mới, chẳng hạn `{"request_id":"thu-302-003","method":"cash","amount_vnd":120000}`. Lấy chi tiết qua `GET /invoices/{invoice_id}`. `GET /invoices/{invoice_id}/print` trả HTML có nút in. Khi gọi từ giao diện, tải HTML bằng phiên nhân viên rồi mở bản in riêng, tránh truyền token trong URL. Đây là phiếu thanh toán nội bộ. Chưa tích hợp phát hành hóa đơn điện tử hoặc xử lý tiền qua ngân hàng.

**Giao dịch và thử lại.** Mỗi thao tác bán hàng, đổi tồn, thu, chi hoặc bàn giao cần một `request_id` riêng. Khi mạng gián đoạn, dùng lại mã của cùng thao tác và kiểm tra sổ trước khi tạo mã khác. Mã trùng trong cùng loại sổ và khách sạn trả `409`. Cặp mã tài khoản và mã giao dịch chuyển khoản cũng phải duy nhất. Không dùng số tài khoản đầy đủ hoặc tên khách làm mã. Máy chủ từ chối thu quá số dư, bán vượt tồn và đóng lượt lần thứ hai. Một lỗi trong lệnh trả phòng hoàn tác toàn bộ hóa đơn, phiếu thu và trạng thái trả phòng của lệnh đó. Dịch vụ đã ghi ở thao tác trước vẫn còn trên phòng.

**Tương thích Web 2B.** Khi gọi checkout không gửi nội dung, API vẫn xuất hóa đơn và ghi phần chưa thu vào nợ khách, mặc định đến hạn vào ngày xuất. Nhân viên phải xác nhận riêng tiền thực nhận qua `/payments`. Cơ sở demo cho phép mã phòng tự do của Web 2B. Với mã ngoài danh mục, giá ngày theo `price_vnd` đã nhập, mặc định 0 nếu bỏ trống. Khi tắt demo, phòng phải có trong danh mục để đặt hoặc nhận phòng.

## Chính sách giá

Mọi khoản tiền là số nguyên VND. Múi giờ nghiệp vụ là UTC+7. Quản lý dùng `PUT /hotel`, sau đó `POST /floors`, `/room-types`, `/rooms`, `/rates`. Danh mục có `GET` tương ứng và `PUT /<danh-mục>/{id}` để cập nhật đầy đủ. Dùng `active=false` để ngừng bán. `POST /rates/quote` nhận `room_id`, `mode`, `arrival` và `departure` dạng ISO 8601 kèm múi giờ, ví dụ `2027-01-04T14:00:00+07:00`.

| Quy tắc | Cách tính trong 5A |
| --- | --- |
| Hiệu lực | Theo loại phòng, chế độ và ngày bắt đầu từng đơn vị tính. Bao gồm `valid_from` và `valid_until`. Khi trùng khoảng, ngày bắt đầu gần nhất được ưu tiên. Báo giá mới thiếu giá trả `409`. |
| Theo giờ | Một gói `included_hours` tính từ thời điểm đến, sau đó tính giờ tăng thêm. |
| Theo ngày | Tối thiểu một đêm. Tính theo chênh lệch ngày thực tế. Mốc trả theo `checkout_hour` của đơn vị cuối. |
| Qua đêm | Nhận trước giờ trả buổi sáng thì mốc trả đầu tiên thuộc cùng ngày. Nhận từ giờ trả trở đi thì mốc đầu tiên thuộc ngày kế tiếp. |
| Quá giờ | Trừ `grace_minutes` sau mốc trả. Mỗi phần giờ còn lại được làm tròn lên một giờ, nhân `overtime_vnd`. |
| Cuối tuần | Thứ Bảy và Chủ nhật cộng `weekend_percent` trên giá cơ sở từng đơn vị, làm tròn đến đồng. Không cộng trên phí quá giờ. |
| Giá trong CSV hoặc đơn tay | `price_vnd` là giá thỏa thuận **mỗi ngày**, đã gồm cuối tuần. Chỉ áp dụng cho `daily`. Nếu nguồn ghi tổng cả kỳ, cần quy đổi trước khi nhập. |
| Thay đổi giữa kỳ | Khi nhận phòng, máy chủ lưu bộ giá áp dụng. Nếu hết kỳ giá mà khách vẫn ở, dùng mức gần nhất trong bộ đã chốt và đánh dấu `rate_carried_forward=true`. Kiểm tra dòng này trước khi thu. |

Ngày đặt phòng 2A vẫn là khoảng từ ngày đến đến trước ngày đi, với ngày đi sau ngày đến. Đơn theo giờ vẫn giữ chỗ theo ngày cho đến khi trả. Tiền tính từ giờ đến thực tế tới thời điểm checkout trên máy chủ. Lịch đặt nhiều khung giờ trong cùng ngày chưa được tách riêng.

## Sổ vận hành

| Phân hệ | Cách dùng |
| --- | --- |
| Kho | `POST /services` nhận `opening_stock`. `POST /services/{service_id}/stock` nhận `request_id`, `delta` có dấu và `reason`. `GET /stock-entries?service_id=...` tra biến động. Dịch vụ `tracked=false` không trừ kho. |
| Thu chi | Khoản thu luôn gắn một hóa đơn. `POST /expenses` nhận các trường như khoản thu kèm `note` bắt buộc. `GET /vouchers` lọc theo `kind`, `method`, `day`, `account`. |
| Báo cáo | `GET /reports/summary` và `GET /reports/services` nhận `start`, `end`, bao gồm hai ngày, tối đa 366 ngày. Doanh thu tính theo ngày xuất hóa đơn. Dịch vụ bán tính theo ngày thêm vào phòng. Dòng tiền tính theo ngày ghi phiếu. Dư nợ của hóa đơn trong kỳ là số còn thiếu tại thời điểm xem. |
| Đối soát | `POST /reports/reconcile` nhận `start`, `end`, `method`, `opening_vnd`, `closing_vnd`. Với `transfer`, thêm `account`. Chênh lệch bằng số cuối thực tế do quản lý nhập trừ số dự kiến từ đầu kỳ cộng thu trừ chi. Kết quả lưu trong `/events?action=reconciled`. |
| Buồng phòng, kỹ thuật | `POST /work-orders` giao `cleaning` hoặc `maintenance` cho đúng bộ phận, kèm `room_id`, `assignee_id`, `scheduled`, `instructions` và `equipment` khi bảo trì. `GET /work-orders?pending=true` xem lịch. Người phụ trách hoặc quản lý gọi `POST /work-orders/{order_id}/complete`. Báo cáo tách lượt dọn theo lịch và lượt dọn từ yêu cầu QR đã được xác nhận. |
| Khách | `GET /guests` lọc `status=reserved`, `checked_in`, `checked_out`, `customer_id` và `day`. Khách đã nhận phòng lọc theo giờ ở thực tế. Danh bạ `/customers` hỗ trợ xem, tạo, cập nhật. Dùng `PUT /bookings/{booking_id}/customer` để gắn khách quay lại sau khi đối chiếu. Hệ thống không tự gộp khách trùng tên. |
| Đồ để quên | `POST /lost-found` nhận `room_id`, `description`, `storage` và `stay_id` tùy chọn. `GET /lost-found?returned=false` xem đồ chưa trả. Lễ tân hoặc quản lý gửi `recipient`, `note` đến `POST /lost-found/{item_id}/return`. |
| Nhân sự | `GET /staff`, `POST /staff`, `PUT /staff/{staff_id}`. Mật khẩu từ 12 ký tự. Thay đổi bộ phận, quyền, mật khẩu hoặc khóa tài khoản sẽ thu hồi phiên. Ca qua đêm dùng giờ bắt đầu lớn hơn giờ kết thúc, ví dụ 22 và 6. |
| Bàn giao | Chọn người nhận tại `GET /handovers/recipients`. `POST /handovers` nhận `request_id`, `kind=shift` hoặc `cash`, `receiver_id`, `note`, thêm `amount_vnd` khi giao tiền. Người nhận gọi `POST /handovers/{handover_id}/accept` với `{}` cho giao ca hoặc `received_vnd` cho giao tiền. `GET /handovers` lọc `kind` và `pending`. Chênh lệch bằng thực nhận trừ số giao. Giao tiền nội bộ không tạo doanh thu hoặc phiếu thu lần hai. |

## Quyền và giới hạn

- **Quản lý** quản trị cơ sở, bảng giá, danh mục, tồn kho, nhân sự, chuyển phòng, chi phí, báo cáo, đối soát và nhật ký. `GET /events` lọc theo `action`, `subject`, `actor`, `offset`. Các danh sách lịch sử phân trang theo `offset`, tối đa 200 bản ghi mỗi lần.
- **Lễ tân** đặt, nhận, gia hạn, thêm dịch vụ, xuất hóa đơn, thu nợ, tra cứu khách, trả đồ, lập lịch và bàn giao. **Buồng phòng và kỹ thuật** truy cập việc được giao, báo đồ nhặt được và giao ca. Giao tiền chỉ dành cho lễ tân và quản lý. Không tự xác nhận bàn giao của mình.
- **Ba Agent** chỉ phân loại, đề xuất, cảnh báo và theo dõi nhiệm vụ. Duyệt yêu cầu hoàn tiền hoặc đổi phòng ở `/tasks` không thay đổi giá, phòng, kho, hóa đơn, tiền hay công nợ. Quyền chuyển phòng thực tế nằm ở API quản lý riêng.
- **Dữ liệu cũ** được giữ nguyên. Lượt đã đóng trước nâng cấp không có hóa đơn hồi tố. Với lượt đang mở từ 2A, đối chiếu đơn giá trước lần tạm tính, chuyển phòng hoặc trả phòng đầu tiên. Bộ giá được chốt tại thao tác đó. Liên kết danh bạ được tạo một lần cho mỗi đơn.
- **Trước khi thử tại cơ sở**, dùng cơ sở dữ liệu riêng, `DEMO_MODE=0`, khóa mã hóa riêng và kiểm tra phục hồi bản sao lưu theo [hướng dẫn triển khai](../02_INFRA/deployment-runbook.md). Đối chiếu giá, hạn, quy trình thu tiền và quyền của nhân viên với cơ sở. Các con số mẫu chưa phản ánh kết quả thực địa. Chưa có quy trình đảo phiếu đã chốt, đồng bộ ngân hàng hoặc PMS hai chiều.

Xem [mã nghiệp vụ](../01_SOURCE_CODE/services/api/app/operations/), [kiểm thử tích hợp](../01_SOURCE_CODE/tests/integration/test_operations.py) và [OpenAPI](../01_SOURCE_CODE/packages/contracts/openapi.json).
