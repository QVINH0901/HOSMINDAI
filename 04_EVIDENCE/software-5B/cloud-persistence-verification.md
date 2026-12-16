# Kiểm chứng nâng cấp Cloud và số đo vận hành

Các kết quả dưới đây là kiểm thử phần mềm bằng dữ liệu giả lập, không phải kết quả thử nghiệm tại khách sạn.

| Hạng mục | Kết quả kiểm tra |
| --- | --- |
| Backend unit/integration/e2e | 74 test đạt |
| Frontend TypeScript + Vite production build | Đạt |
| Kiểm tra cấu hình API local/cloud | 4 test đạt |
| Playwright trên Chromium | 10 test đạt |
| Uvicorn bind `0.0.0.0` bằng cổng động | Đạt trên máy phát triển |
| GET `/health` | HTTP 200, `status=ok`, timestamp UTC |
| HEAD `/health` | HTTP 200, không có body |
| Xuất CSV thử nghiệm | Có nhãn nguồn, OCR, Agent/SLA và benchmark; chỉ quản lý được tải |
| Kiểm tra YAML Render | Cả bản standalone và bản Techstartup parse hợp lệ |
| Kết nối database Neon/Supabase thật | Chưa thực hiện; cần `DATABASE_URL` và `DATA_KEY` của môi trường triển khai |
| Render/Vercel/UptimeRobot thực tế | Chưa triển khai trong đợt sửa mã nguồn này |

Kiểm thử bổ sung bao gồm tắt `AUTO_SEED_DEMO` để giữ DB trống, chuẩn hóa `postgres://` và nạp dialect psycopg2 mà không kết nối mạng, ghi thời lượng check-in và tỷ lệ sửa 1/6 trường trên ảnh giả lập, khóa tải CSV với tài khoản lễ tân, ghi kết quả hoàn tất/đánh giá lại SLA và cảnh báo chuyển quản lý. Các thời gian đo trong test chỉ phục vụ kiểm tra chức năng; không dùng làm bằng chứng tăng hiệu quả của nhóm.

Hướng dẫn vận hành: [HUONG_DAN_VAN_HANH_24_7.md](../../HUONG_DAN_VAN_HANH_24_7.md).
