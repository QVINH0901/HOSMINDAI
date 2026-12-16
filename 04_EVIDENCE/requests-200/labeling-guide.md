# Đo phân loại 200 câu

Tách dữ liệu kiểm thử khỏi câu dùng viết quy tắc. Xóa thông tin nhận dạng trước khi gán nhãn. Hai người chọn nhãn trong `GET /setup` độc lập, thống nhất trước khi chạy. Giữ tất cả nhãn trong yêu cầu gộp thông thường. Khi có tình huống khẩn, nhãn ưu tiên duy nhất là `emergency`. Khi không đủ thông tin, chọn `other`.

Đưa từng câu đã ẩn danh vào `samples` của `POST /benchmarks/requests` theo [mẫu](../../03_DEMO_DATA/synthetic-request-cases/requests.json). Giữ nguyên thứ tự. Đo riêng chế độ quy tắc và LLM nếu đã cấu hình. Tổng hợp theo mã câu, cặp nhãn và `mode`. Thời gian điều phối thực, tỷ lệ người sửa và chi phí cần thu riêng tại cơ sở.

Kết quả thực tế vẫn là [CHỜ ĐIỀN SỐ LIỆU THỰC TẾ CỦA NHÓM].
