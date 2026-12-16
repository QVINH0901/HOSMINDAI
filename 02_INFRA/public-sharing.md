# Chia sẻ Web và API HOSMIND AI

Để deploy backend Render và frontend Vercel riêng, dùng [hướng dẫn mới](render-vercel.md). `render.yaml` hiện phục vụ phương án này. Phần tunnel bên dưới dành cho bản kết hợp Web/API trên máy cục bộ.

## Mở cổng 8000

Thực hiện trong thư mục chứa `run.py`. Khi chưa có bản build Web hoặc sau khi sửa giao diện, chạy hai lệnh đầu với Node.js và npm đã cài. Máy đã có `01_SOURCE_CODE/apps/web/dist/index.html` có thể chạy ngay lệnh thứ ba.

```bash
npm --prefix 01_SOURCE_CODE/apps/web ci
npm --prefix 01_SOURCE_CODE/apps/web run build
python3 run.py
```

Chờ `Application startup complete`. Mở [trang chính](http://127.0.0.1:8000/), [Swagger](http://127.0.0.1:8000/docs), [OpenAPI](http://127.0.0.1:8000/openapi.json) hoặc [health](http://127.0.0.1:8000/health). Khi chưa có Web, trang chính chuyển đến `/docs`. Máy chủ phục vụ cả `/api/health` và `/health`. QR lấy địa chỉ của trang đang mở. Với người thử từ xa, tạo QR từ trang HTTPS công khai.

Khi thấy `ERR_CONNECTION_REFUSED`, kiểm tra Terminal chạy API. Trên macOS, `lsof -nP -iTCP:8000 -sTCP:LISTEN` cho biết tiến trình nào đang giữ cổng. Nếu không có tiến trình, khởi động lại. Nếu cổng do ứng dụng khác sử dụng, chọn `python3 run.py serve --port 8001` và đổi cổng trên liên kết cũng như lệnh tunnel. `0.0.0.0` là địa chỉ máy chủ lắng nghe trên mọi giao diện mạng. Trình duyệt trên máy chủ dùng `127.0.0.1`.

## Link thử tạm thời

Bản công khai cho phép mọi người có link dùng chung tài khoản demo, gồm cả quyền quản lý dữ liệu thử. Chỉ dùng dữ liệu giả lập. `ALLOW_PUBLIC_DEMO=1` cùng `DEMO_MODE=1` tắt LLM bên ngoài và hiển thị cảnh báo dùng chung. Để mỗi phiên dùng SQLite tạm, đặt thêm `EPHEMERAL_DEMO=1` như lệnh dưới đây. Không đặt biến này trên môi trường lưu dữ liệu khách sạn thật.

Trước khi bắt đầu một phiên mới, dừng tunnel và máy chủ cũ. Trên macOS/Linux, sau khi build Web, mở Terminal thứ nhất tại thư mục dự án.

```bash
DEMO_MODE=1 AUTO_SEED_DEMO=true ALLOW_PUBLIC_DEMO=1 EPHEMERAL_DEMO=1 CORS_ORIGINS='*' python3 run.py serve --host 0.0.0.0 --port 8000
```

Kiểm tra `/health` trả `demo=true` và màn hình có dòng **Bản thử dùng chung**. Trên máy Mac của nhóm, bản `cloudflared` đã tải nằm ở `../../work/cloudflared` tính từ thư mục chứa `run.py`. Mở Terminal thứ hai ở cùng thư mục.

```bash
../../work/cloudflared tunnel --no-autoupdate --url http://127.0.0.1:8000
```

Trên máy khác, cài `cloudflared` rồi thay `../../work/cloudflared` bằng `cloudflared`. Dùng địa chỉ HTTPS có đuôi `.trycloudflare.com` do lệnh in ra. Thêm `/docs` vào cuối địa chỉ để mở Swagger. Chọn **Vào trải nghiệm HOSMIND demo** trên Web. Tên miền này được cấp theo phiên. Máy phải thức, có mạng và duy trì cả hai tiến trình.

**Kết thúc phiên** bằng `Ctrl+C` tại Terminal tunnel trước rồi tại Terminal API. Với tiến trình chạy nền, dùng `pgrep -fl cloudflared` và `lsof -nP -iTCP:8000 -sTCP:LISTEN` để xác nhận đúng PID trước khi chạy `kill -TERM PID_TUNNEL` rồi `kill -TERM PID_API`. Dừng tunnel trước khi dùng lại cổng với dữ liệu khác.

## Cấu hình tên và CORS

Đặt trong `.env` bên cạnh `run.py` hoặc trong biến môi trường triển khai. Khởi động lại sau khi đổi. Biến môi trường tiến trình có ưu tiên cao hơn `.env`.

| Biến | Ý nghĩa |
| --- | --- |
| `PROJECT_NAME` | Tiêu đề tab Web do FastAPI phục vụ, Swagger và `info.title` của OpenAPI. Mặc định `HOSMIND AI`. |
| `HOST`, `PORT` | Uvicorn sử dụng các biến này khi chưa chỉ định `--host` và `--port`. Khi chạy thật, mặc định lắng nghe trên `0.0.0.0`. |
| `CORS_ORIGINS` | Danh sách origin gồm giao thức, tên miền và cổng nếu cần, phân cách bằng dấu phẩy. Ví dụ `https://app.example.com,https://portal.example.com`. Để trống khi Web cùng origin với API. Dùng `*` cho bản giả lập công khai. CORS không thay thế xác thực và phân quyền. |
| `HOSMIND_API` | Địa chỉ đích cho Vite khi phát triển. Web đã build gọi `/api` tương đối trên chính tên miền của nó. |
| `WEB_DIST` | Vị trí thư mục build chứa `index.html` và `assets/`. Chỉ trỏ tới thư mục tài nguyên Web công khai. Bản demo công khai dùng cố định `01_SOURCE_CODE/apps/web/dist`. |

## Render và Railway

1. Đưa thư mục có `run.py`, `requirements.txt`, `render.yaml`, `Procfile`, `01_SOURCE_CODE/` và `03_DEMO_DATA/` vào kho mã. Dùng thư mục này làm gốc triển khai. Loại `.env`, `.runtime`, `.venv`, `node_modules`, `dist`, khóa, bản sao dữ liệu và log khỏi kho. Web sẽ được build trên máy chủ.
2. Trên Render, dùng Blueprint từ [render.yaml](../render.yaml). Cấu hình này tạo một web service trả phí; PostgreSQL ngoài Neon/Supabase được cấu hình qua `DATABASE_URL`. Xem [hướng dẫn 24/7](../HUONG_DAN_VAN_HANH_24_7.md) và kiểm tra chi phí trước khi tạo tài nguyên. Đổi `PROJECT_NAME` chỉ đổi tiêu đề.
3. Đặt `DATA_KEY` bằng khóa Fernet mới cho DB mới và lưu ở nơi riêng. Với DB đã có dữ liệu, giữ đúng khóa ban đầu. Tạo khóa bằng lệnh dưới đây trong môi trường đã cài `requirements.txt`. Không đưa giá trị in ra vào mã nguồn, log hay cuộc trò chuyện.

```bash
python -c 'from cryptography.fernet import Fernet; print(Fernet.generate_key().decode())'
```

4. Điền `DATABASE_URL` từ nhà cung cấp PostgreSQL; Render cấp `PORT` cho web. Bản chạy thật dùng `DEMO_MODE=0`, `AUTO_SEED_DEMO=false`. Sau lần khởi động đầu tiên, mở Shell của dịch vụ và chạy lệnh sau để tạo tài khoản đầu tiên. Chọn mã khách sạn riêng, vai trò `manager`, bộ phận `management`. Đăng nhập bằng mã đã tạo thay cho `demo`.

```bash
PYTHONPATH=01_SOURCE_CODE/services/api:01_SOURCE_CODE/services python -m app.cli admin
```

5. Với Railway, đặt các biến `DEMO_MODE=0`, `DATABASE_URL`, `DATA_KEY`, `PROJECT_NAME` và `CORS_ORIGINS` trong dịch vụ. Dùng môi trường build có Python và Node, chạy các lệnh `buildCommand` trong `render.yaml`. Dùng phần sau `web:` trong [Procfile](../Procfile) làm Start Command. Dùng `/health` để kiểm tra dịch vụ.
6. Xác minh `demo=false`, tài khoản, báo cáo và dữ liệu sau khi khởi động lại. Ảnh OCR đang chờ duyệt nằm trên đĩa cục bộ của tiến trình và có thể mất khi thay phiên bản. Cấu hình này dành cho một tiến trình web. Xem thêm [quy trình vận hành, sao lưu và quản lý dữ liệu](deployment-runbook.md).
