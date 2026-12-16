# Hướng dẫn vận hành HOSMIND AI trên Cloud 24/7

Tài liệu này dùng cấu hình production cho **một khách sạn**, với Frontend trên Vercel, FastAPI trên Render và PostgreSQL do Neon hoặc Supabase quản lý. Bản chạy thật tắt tài khoản/dữ liệu demo, không tự nạp booking mẫu và giữ các số đo thử nghiệm trong database.

> PostgreSQL bền vững hơn SQLite trên filesystem tạm của hosting, nhưng không có dịch vụ nào đảm bảo “không bao giờ mất dữ liệu”. Dùng gói có backup phù hợp, xuất bản sao định kỳ và kiểm tra phục hồi trước khi nhập dữ liệu vận hành.

## 1. Tạo PostgreSQL

### Neon

1. Tạo project tại [Neon Console](https://console.neon.tech/) và chọn region gần dịch vụ Render.
2. Mở **Connect**, chọn database/role và sao chép connection string PostgreSQL. Giữ thông số SSL mà Neon cấp; không chép chuỗi có placeholder.
3. Nếu dùng database gói miễn phí cho thử nghiệm, đọc giới hạn inactivity, compute và backup hiện hành. Gói miễn phí phù hợp pilot nhỏ, nhưng không phải cam kết 24/7.

### Supabase

1. Tạo project tại [Supabase Dashboard](https://supabase.com/dashboard) và chọn region gần Render.
2. Mở **Connect** để lấy connection string. Vì backend Render có thể chạy trên mạng IPv4, dùng **Session pooler** nếu kết nối trực tiếp báo lỗi IPv6. Chọn chuỗi Session, thường dùng cổng `5432`; tránh Transaction pooler cho cấu hình SQLAlchemy hiện tại.
3. Bật SSL theo chuỗi kết nối và mã hóa ký tự đặc biệt trong mật khẩu URL (ví dụ `#`, `@`, `/`, `?`).

Chuỗi có thể bắt đầu bằng `postgres://` hoặc `postgresql://`; backend tự chuẩn hóa sang driver `psycopg2`. Mẫu định dạng:

```text
postgresql://USER:PASSWORD@HOST:5432/DATABASE?sslmode=require
```

Không đặt giá trị thật vào GitHub, Vercel, tài liệu chia sẻ hoặc ảnh chụp màn hình.

## 2. Tạo khóa mã hóa và cấu hình Render

Tại máy nhóm, tạo một khóa Fernet riêng:

```bash
python3 -c "from cryptography.fernet import Fernet; print(Fernet.generate_key().decode())"
```

Lưu khóa ở nơi an toàn. Nếu thay `DATA_KEY` sau khi đã lưu hồ sơ, hệ thống không thể giải mã lại dữ liệu cá nhân đã mã hóa.

1. Đưa repository lên GitHub, mở Render và tạo dịch vụ từ Blueprint bằng `render.yaml` ở thư mục gốc. Blueprint cấu hình web service `starter`, một worker Uvicorn và `/health`.
   Với kho **CyrusHo7/Techstartup**, dùng Blueprint path `hosmind-ai-vong2/02_INFRA/render-techstartup.yaml`, hoặc tạo Web Service thủ công với Root Directory `hosmind-ai-vong2`. Đó là cấu hình dành riêng cho dự án nằm trong thư mục con của kho.
2. Khi Render hỏi các biến bí mật, nhập:

   | Biến | Giá trị |
   | --- | --- |
   | `DATABASE_URL` | Connection string PostgreSQL của Neon/Supabase |
   | `DATA_KEY` | Khóa Fernet vừa tạo |
   | `CORS_ORIGINS` | Origin Vercel chính xác, ví dụ `https://hosmind-ai-vong2.vercel.app` |

   Các biến `DEMO_MODE=0`, `AUTO_SEED_DEMO=false` và `ALLOW_PUBLIC_DEMO=0` đã nằm trong Blueprint. Không thêm `EPHEMERAL_DEMO=1`.
3. Chọn **Deploy**. Mở `https://<tên-dịch-vụ>.onrender.com/health`. Kỳ vọng JSON có `status: "ok"` và timestamp UTC. `/health` chỉ xác nhận tiến trình web còn phản hồi; endpoint này không kiểm tra database.
4. Nếu đổi `DATABASE_URL` hoặc `DATA_KEY`, khởi động lại dịch vụ và kiểm tra đăng nhập, tạo bản ghi thử rồi tải CSV thống kê.

Render gói Free tự spin down sau 15 phút không có traffic, filesystem của web service không bền vững, và PostgreSQL Free của Render hết hạn sau 30 ngày, không có backup. Vì vậy Blueprint chọn web service trả phí và cơ sở dữ liệu PostgreSQL ngoài. Chi phí thực tế phụ thuộc bảng giá, region và mức dùng hiện hành; xem trang giá trước khi tạo tài nguyên.

## 3. Tạo tài khoản quản lý đầu tiên

Database production bắt đầu sạch: hệ thống tạo bảng nhưng không tạo phòng/booking/tài khoản mẫu. Sau khi Render deploy, mở Shell của web service và chạy từ thư mục gốc repository:

```bash
PYTHONPATH=01_SOURCE_CODE/services/api:01_SOURCE_CODE/services python -m app.cli admin
```

Nhập mã khách sạn riêng, tên tài khoản, vai trò `manager`, bộ phận `management` và mật khẩu dài ít nhất 12 ký tự. Đăng nhập bằng tài khoản đó, rồi vào **Khách sạn**, **Loại phòng & Cài đặt**, **Sơ đồ Khách sạn**, **Dịch vụ & Kho** và **Nhân viên & Ca trực** để cấu hình dữ liệu cơ sở. Chỉ nhập dữ liệu được khách sạn cho phép nhóm xử lý.

## 4. Deploy Frontend lên Vercel

1. Import cùng repository GitHub vào Vercel.
2. Đặt **Root Directory** là `01_SOURCE_CODE/apps/web` (với kho Techstartup: `hosmind-ai-vong2/01_SOURCE_CODE/apps/web`) và bật quyền đọc file bên ngoài Root Directory để lấy hợp đồng OpenAPI tại `01_SOURCE_CODE/packages/contracts/openapi.json`.
3. Đặt **Environment Variables**:

   ```dotenv
   VITE_API_URL=https://<tên-dịch-vụ>.onrender.com
   VITE_DEMO_MODE=0
   ```

4. Deploy lại sau khi lưu biến. Sao chép origin Production của Vercel (chỉ gồm scheme và hostname) vào `CORS_ORIGINS` trên Render, phân tách nhiều origin bằng dấu phẩy. Redeploy backend nếu Render yêu cầu.
5. Mở trang Vercel, đăng nhập bằng tài khoản quản lý, tạo tầng/phòng và kiểm tra các luồng. Không đưa `DATABASE_URL`, `DATA_KEY`, `GEMINI_API_KEY` vào Vercel hoặc biến bắt đầu bằng `VITE_`.

## 5. Theo dõi `/health` mỗi 5 phút

1. Tạo tài khoản tại [UptimeRobot](https://uptimerobot.com/), chọn **Add New Monitor** → **HTTP(s)**.
2. Đặt tên `HOSMIND AI API`, nhập URL `https://<tên-dịch-vụ>.onrender.com/health`.
3. Chọn interval **5 minutes** (gói Free hiện áp dụng chu kỳ này) và trạng thái mong đợi `2xx`. Phương thức `HEAD` được hỗ trợ; nếu gói/cài đặt cho phép chọn `GET`, có thể dùng `GET` để xem JSON timestamp. Lưu monitor và bật kênh cảnh báo email.

UptimeRobot vừa theo dõi khả dụng vừa gửi request đến web service; đây không phải cam kết uptime của Render hay database, cũng không thay thế backup. Gói Render trả phí không ngủ khi idle. Nếu dùng web service Free cho demo, có thể gặp cold start và không nên dựa vào monitor để coi đó là dịch vụ vận hành liên tục.

## 6. Lưu và xuất dữ liệu thử nghiệm

Backend ghi các sự kiện không chứa nội dung hộ chiếu/câu yêu cầu thô:

- Thời gian nhận phòng từ lúc mở form đến lúc xác nhận, nguồn OCR/nhập tay, số trường MRZ đã đối chiếu và số trường lễ tân sửa.
- Chế độ, nhãn, độ tin cậy và thời gian Agent 1; kế hoạch SOP, phân công và thời gian Agent 2.
- Cảnh báo quá hạn, thời gian hoàn tất, kết quả kiểm tra/reopen và thời gian Agent 3.
- Các lượt Benchmark được gắn nguồn synthetic hoặc dữ liệu tải lên.

Trong **Benchmark Dashboard**, dùng nút **Xuất dữ liệu thống kê thử nghiệm (CSV)**. Bản tải xuống dành cho Quản lý, gồm cả các lượt demo được gắn nhãn và dữ liệu vận hành. Trường không thể đo do thiếu mốc bắt đầu để trống; không điền số ước tính vào báo cáo. CSV không xuất tên khách, số hộ chiếu, nội dung yêu cầu hoặc token.

Đo thời gian dùng timestamp máy chủ khi API nhận mốc mở form và xác nhận, bao gồm thao tác chụp/quét/đối chiếu sau mốc bắt đầu. `synthetic_demo` là dữ liệu chế độ demo; `hotel_observation` chỉ có nghĩa là quan sát trong chế độ vận hành, chưa tự chứng minh hiệu quả thực nghiệm. Tỷ lệ OCR sửa tay tính trên 6 trường MRZ so với dữ liệu được nhân viên xác nhận, không thay cho accuracy trên tập ảnh có nhãn độc lập. Nhập tay toàn bộ để trống tỷ lệ OCR. Dữ liệu benchmark tải lên vẫn phải được nhóm kiểm tra nguồn và quyền sử dụng.

Đổi `DATABASE_URL` chỉ đổi nơi lưu các giao dịch tiếp theo, không tự chuyển file SQLite cũ sang PostgreSQL. Nếu đã có số liệu cần giữ, sao lưu SQLite và `DATA_KEY` ban đầu, đối chiếu các CSV đã xuất và lập kế hoạch chuyển dữ liệu trước khi đổi môi trường. Không xóa dữ liệu cũ chỉ vì database mới đã khởi động thành công.

Ảnh hộ chiếu gốc chỉ được giữ tạm để đối chiếu và bị xóa khi xác nhận check-in; không sao lưu ảnh này vào Google Drive. Dữ liệu hồ sơ và nội dung yêu cầu lưu trong PostgreSQL ở dạng mã hóa ứng dụng, nên phải giữ `DATA_KEY` cùng chế độ bảo mật với mật khẩu database.

## 7. Backup và kiểm tra phục hồi

1. Bật backup tự động/PITR nếu gói PostgreSQL hỗ trợ và chính sách lưu giữ phù hợp với khách sạn.
2. Với gói miễn phí không có backup tự động, định kỳ dùng `pg_dump` từ máy được phép truy cập database, mã hóa bản dump và lưu bản sao ở một nơi độc lập với nhà cung cấp database.
3. Ghi ngày, người thực hiện, nơi lưu dump và mã phiên bản ứng dụng. Thử restore vào database riêng trước khi coi backup là dùng được.
4. Sao lưu `DATA_KEY` riêng; không lưu cùng file dump hoặc trong repository công khai. Thiếu khóa có thể khiến bản phục hồi không giải mã được dữ liệu cá nhân.
5. Kiểm tra quota, kết nối, cảnh báo uptime và khả năng phục hồi định kỳ. Theo dõi usage/billing để tránh dịch vụ bị tạm dừng do hết hạn mức.

Gói miễn phí của Supabase có thể bị pause khi thiếu hoạt động và không có backup tự động; gói Render PostgreSQL Free hết hạn sau 30 ngày. Hãy xác nhận giới hạn provider trước khi dùng cho thử nghiệm tại khách sạn hoặc nhập dữ liệu khách thật.

## Tài liệu nhà cung cấp

- [Render Free instance limitations](https://render.com/docs/free)
- [Render web services](https://render.com/docs/web-services)
- [Supabase connection methods](https://supabase.com/docs/guides/database/connecting-to-postgres)
- [Supabase backups](https://supabase.com/docs/guides/platform/backups)
- [Supabase Free plan pause policy](https://supabase.com/docs/guides/platform/free-project-pausing)
- [UptimeRobot monitor interval](https://help.uptimerobot.com/en/articles/11360876-what-is-a-monitoring-interval-in-uptimerobot)
