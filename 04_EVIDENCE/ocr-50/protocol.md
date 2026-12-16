# Đo OCR 50 ảnh

1. Chỉ thu thập khi có quyền xử lý. Gán mã mẫu và giữ tệp gốc ở kho riêng có kiểm soát truy cập. Không lưu ảnh thực trong dự án.
2. Hai người đối chiếu độc lập hai dòng TD3. Lập `manifest.json` trong vùng riêng theo [mẫu tổng hợp](../../03_DEMO_DATA/sample-mrz-consented-or-synthetic/manifest.json). Phân loại điều kiện chụp trước khi chạy.
3. Chạy `POST /benchmarks/mrz` với manifest và ảnh tương ứng. Ghi nhận mọi ảnh không đọc được. Dùng `sample` theo thứ tự manifest để đối chiếu. Đo sửa tay ở luồng check-in riêng, không đưa vào tỷ lệ OCR ban đầu.
4. Đối chiếu số lượng, ghi mã lần chạy và số liệu đã loại định danh vào `results.csv`. Xóa dữ liệu gốc theo thỏa thuận với người cung cấp.

Kết quả thực tế vẫn là [CHỜ ĐIỀN SỐ LIỆU THỰC TẾ CỦA NHÓM].
