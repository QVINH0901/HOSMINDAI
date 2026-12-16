# Hợp đồng HTTP cho frontend

Bản 5A giữ các đường dẫn 2A và bổ sung API quản trị. Xem [luồng nghiệp vụ, quyền, dữ liệu mẫu và ví dụ JSON](../../../00_README/backend-5A.md). Các yêu cầu `PUT` cập nhật đầy đủ bản ghi. `POST /stays/{stay_id}/checkout` trả thêm `invoice`. Khi không gửi `payments`, số dư dương của hóa đơn chuyển thành công nợ. Hãy dùng `expected_total_vnd` để kiểm tra tổng tiền so với tạm tính.

Tệp `openapi.json` là đặc tả do FastAPI sinh. Khi cập nhật backend, từ thư mục gốc chạy script sau để đồng bộ hợp đồng mà Frontend dùng cho kiểm tra kiểu. Script sử dụng thư mục tạm, không cần khởi động server hay ghi vào database dự án.

```bash
python3 01_SOURCE_CODE/scripts/export_openapi.py
```

Trên server đang chạy, `GET /openapi.json` vẫn cung cấp mô tả API runtime hiện hành.

- Gửi `Authorization: Bearer TOKEN_NHAN_VIEN` cho API nội bộ, `X-Guest-Token: TOKEN_KHACH` cho `/guest/`. Lấy `hotel_id` theo phiên đã đăng nhập. Không nhúng tên khách hoặc hộ chiếu vào QR.
- Dùng `GET /tasks`, `GET /alerts` và `GET /stays` để cập nhật trạng thái. Hiển thị `letter_positions` theo chỉ số bắt đầu từ 0. Xóa bản xem trước ảnh và nội dung MRZ khỏi bộ nhớ giao diện sau xác nhận.
- Đối với `401`, yêu cầu đăng nhập lại hoặc kiểm tra phiên khách. `403` là thiếu quyền. `409` cần đọc thông báo và tải lại trạng thái. `413` là vượt kích thước. `422` bao gồm lỗi nhập liệu và yêu cầu chụp lại.
- Đối với `alert=red`, hiển thị ngay số liên hệ `contact_reception` và cảnh báo cho nhân viên. Tách việc ứng phó khẩn cấp tại cơ sở khỏi thao tác phê duyệt hồ sơ công việc.
- Phần lớn phản hồi nghiệp vụ là JSON động, có ví dụ gọi trong README và kiểm tra cấu trúc thực tế tại `01_SOURCE_CODE/tests`. Tệp OpenAPI mô tả đường dẫn, tham số và dữ liệu đầu vào.
