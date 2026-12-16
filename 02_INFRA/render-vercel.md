# Deploy HOSMIND AI lên Render + Vercel

Tài liệu này triển khai bản **dữ liệu thật, không seed demo**. Xem [Hướng dẫn vận hành 24/7](../HUONG_DAN_VAN_HANH_24_7.md) để tạo PostgreSQL, giữ `DATA_KEY`, khởi tạo tài khoản quản lý và cài UptimeRobot.

## Render API

Repository root là thư mục chứa `README.md`, `requirements.txt`, `render.yaml` và `01_SOURCE_CODE/`. Tại Render chọn **New → Blueprint**, kết nối GitHub repository và chọn Blueprint `render.yaml`. Cấu hình thủ công tương đương:

**Nếu dùng kho `CyrusHo7/Techstartup`:** source nằm trong thư mục con `hosmind-ai-vong2`. Chọn Blueprint path `hosmind-ai-vong2/02_INFRA/render-techstartup.yaml` (đã có `rootDir: hosmind-ai-vong2`), hoặc tạo Web Service thủ công với Root Directory `hosmind-ai-vong2`. Trên Vercel dùng Root Directory `hosmind-ai-vong2/01_SOURCE_CODE/apps/web` và bật nguồn ngoài Root Directory. Các lệnh build/start bên dưới không đổi.

| Thiết lập | Giá trị |
| --- | --- |
| Name | `hosmind-ai-vong2` nếu còn khả dụng |
| Root Directory | Gốc repository |
| Runtime | Python |
| Build Command | `pip install -r requirements.txt` |
| Start Command | `PYTHONPATH=01_SOURCE_CODE/services/api:01_SOURCE_CODE/services uvicorn app.main:app --host 0.0.0.0 --port $PORT --workers 1` |
| Health Check Path | `/health` |
| Compute | Paid web service để không spin down khi idle |

Khai báo trên Render:

```dotenv
PYTHON_VERSION=3.12.10
DEMO_MODE=0
AUTO_SEED_DEMO=false
ALLOW_PUBLIC_DEMO=0
PROJECT_NAME=HOSMIND AI
DATABASE_URL=<PostgreSQL connection string>
DATA_KEY=<Fernet key giữ cố định>
CORS_ORIGINS=<origin Vercel chính xác>
```

`render.yaml` đã cấu hình các biến không bí mật và yêu cầu nhập ba biến cuối. CORS origin chỉ gồm scheme + hostname, không có path; nhiều origin phân tách bằng dấu phẩy. Tránh wildcard trên môi trường vận hành nếu đã biết domain frontend.

Với `DEMO_MODE=0`, khởi động lần đầu tạo bảng trống và không có tài khoản/phòng/booking mẫu. Từ Render Shell chạy lệnh sau để tạo tài khoản manager đầu tiên, rồi cấu hình khách sạn trong Web:

```bash
PYTHONPATH=01_SOURCE_CODE/services/api:01_SOURCE_CODE/services python -m app.cli admin
```

Kiểm tra `https://<service>.onrender.com/health` và `/docs`. Health trả tiến trình API, không chạy truy vấn database. Đăng nhập từ giao diện để kiểm tra kết nối PostgreSQL.

## Vercel Web

Import cùng repository trên Vercel và chọn:

| Thiết lập | Giá trị |
| --- | --- |
| Framework | Vite |
| Root Directory | `01_SOURCE_CODE/apps/web` |
| Include source files outside Root Directory | Bật, để đọc OpenAPI contract |
| Install Command | `npm ci` |
| Build Command | `npm run build` |
| Output Directory | `dist` |

Environment Variables ở Production:

```dotenv
VITE_API_URL=https://<service>.onrender.com
VITE_DEMO_MODE=0
```

Sau khi Vercel deploy, cập nhật `CORS_ORIGINS` trên Render đúng với URL Vercel Production, rồi redeploy backend. Nếu dùng domain riêng, thêm origin mới vào allowlist. Không đưa `DATABASE_URL`, `DATA_KEY`, `GEMINI_API_KEY` hoặc các khóa backend vào Vercel/biến `VITE_*`.

`vercel.json` đã rewrite các route frontend về `/index.html`, nên tải lại trang ở menu con không trả 404. `VITE_API_URL` là origin API, không thêm `/api`.

## Kiểm tra sau deploy

1. `GET /health` trả HTTP 200 và JSON có `status: "ok"`, `timestamp`.
2. Đăng nhập manager, tạo tầng/phòng, thêm booking rồi kiểm tra các bảng sau khi khởi động lại service.
3. Mở form check-in, quét ảnh được phép dùng, sửa thử một trường và xác nhận. Trong Benchmark tải **Xuất dữ liệu thống kê thử nghiệm (CSV)** để kiểm tra dòng `checkin`.
4. Tạo yêu cầu guest, phân công, hoàn tất và xác nhận task để kiểm tra `agent_flow`, `sla_complete` và kết quả Agent 3 trong CSV.
5. Xác nhận `/health` và log provider không thay thế được kiểm tra backup/restore database.

Render Free spin down khi rảnh và filesystem của service không bền vững. PostgreSQL Free của Render có giới hạn thời gian tồn tại/backup. Dùng hosting/database có chính sách uptime, lưu trữ và backup phù hợp với dữ liệu thật; ping 5 phút là phép đo khả dụng, không phải đảm bảo 24/7.

## Tài liệu nhà cung cấp

- [Render FastAPI](https://render.com/docs/deploy-fastapi)
- [Render Blueprint specification](https://render.com/docs/blueprint-spec)
- [Render Free limitations](https://render.com/docs/free)
- [Vercel Vite](https://vercel.com/docs/frameworks/frontend/vite)
- [Vercel Root Directory](https://vercel.com/docs/deployments/configure-a-build#root-directory)
