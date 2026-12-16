# Tài khoản mẫu tại khách sạn `demo`

Các tài khoản công khai sau chỉ dùng trên máy cục bộ khi `DEMO_MODE=1`.

| username | password | Quyền | Ca mẫu theo giờ Việt Nam |
| --- | --- | --- | --- |
| manager | Demo-manager-27 | Quản lý, duyệt cấp 3, benchmark, nhật ký | Cả ngày |
| desk | Demo-desk-27 | Lễ tân, đặt phòng, nhận phòng, duyệt cấp 1 và 2 | Cả ngày |
| tech | Demo-tech-27 | Kỹ thuật | Cả ngày |
| linen | Demo-linen-27 | Buồng phòng | Cả ngày |
| night | Demo-night-27 | Buồng phòng | 22 giờ tới 6 giờ hôm sau |

Chọn `POST /auth/login` rồi xác thực bằng `access_token`. Khi kiểm tra nhiều vai trò, thay token trong Swagger. Mỗi tài khoản nhân viên bộ phận chỉ thấy công việc đã được giao cho mình.
