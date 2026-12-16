# Thành phần bên thứ ba

Bản giao mã nguồn của CHAT LGTV chưa chỉ định giấy phép phát hành riêng. Kho mã không kèm môi trường Python hay tệp trọng số mô hình. Các gói bên ngoài được cài qua `requirements.txt` và tùy chọn `02_INFRA/requirements-deploy.txt`.

| Nhóm | Gói trực tiếp |
| --- | --- |
| HTTP và tài liệu | FastAPI, Uvicorn, Pydantic, python-multipart, fastapi-offline, HTTPX |
| Dữ liệu | SQLAlchemy, cryptography, python-dotenv, openpyxl, defusedxml |
| Nhận dạng | small-mrz 0.1.2, ONNX Runtime, opencv-python-headless, NumPy, Pillow |
| Web | React, React DOM, TypeScript, Vite, Tailwind CSS, Lucide React, qrcode.react, Inter qua Fontsource |
| Kiểm thử | pytest, Playwright |
| Triển khai tùy chọn | psycopg, redis |

`small-mrz` của Manmohan Mehra cung cấp mô hình định vị và nhận dạng MRZ qua gói Python. HOSMIND tự tính bốn chữ số kiểm tra TD3 trong `checkin/mrz_check.py`. Swagger được phục vụ từ `fastapi-offline`. Các ảnh mẫu đi kèm là dải văn bản tổng hợp được sinh từ `03_DEMO_DATA/sample-mrz-consented-or-synthetic/generate.py`.

Hai ảnh minh họa giao diện lấy từ Unsplash, gồm [room-hotel.jpg](https://images.unsplash.com/photo-1611892440504-42a792e24d32) và [guest-hotel.jpg](https://images.unsplash.com/photo-1566073771259-6a8506099945). Đây là ảnh trang trí cho bản mẫu. Nhóm chưa có dữ liệu về khách sạn thử nghiệm qua các hình ảnh này.

Tra phiên bản web trong `01_SOURCE_CODE/apps/web/package-lock.json` và giấy phép trong metadata gói đã cài. Kiểm tra điều khoản của thư viện, tài nguyên Swagger, ảnh, trọng số và phông chữ trước khi phát hành kèm các thành phần này.
