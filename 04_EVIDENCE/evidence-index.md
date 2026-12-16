# Nhật ký bằng chứng Vòng 2

Xem hai lượt đo minh họa xuất từ API trên dữ liệu **giả lập**. Kết quả gồm [12 câu yêu cầu](synthetic-demo/requests.json) và [3 ảnh MRZ](synthetic-demo/mrz.json). Mỗi tệp có bản CSV tương ứng trong cùng thư mục. Thời gian phụ thuộc máy chạy và trạng thái nạp mô hình.

| Bộ cần thu thập | Nguồn và biểu mẫu | Trạng thái |
| --- | --- | --- |
| OCR 50 ảnh | [Quy trình](ocr-50/protocol.md), [bảng đối chiếu](ocr-50/ground-truth-template.csv) | [CHỜ ĐIỀN SỐ LIỆU THỰC TẾ CỦA NHÓM] |
| Phân loại 200 câu | [Hướng dẫn](requests-200/labeling-guide.md), [bảng nhãn](requests-200/dataset-template.csv) | [CHỜ ĐIỀN SỐ LIỆU THỰC TẾ CỦA NHÓM] |
| Phỏng vấn 8–10 khách sạn | [Phiếu phỏng vấn](interviews-8-10/interview-form.md), [bảng tổng hợp](interviews-8-10/anonymized-summary.csv) | [CHỜ ĐIỀN SỐ LIỆU THỰC TẾ CỦA NHÓM] |
| Thí điểm tại 1–2 cơ sở | [Biên bản mẫu](pilot-1-2-hotels/consent-and-result-template.md) | [CHỜ ĐIỀN SỐ LIỆU THỰC TẾ CỦA NHÓM] |

## Cách đọc báo cáo API

- Chỉ `manager` được chạy và xuất báo cáo. `source=synthetic_demo` dùng 12 câu và 3 ảnh giả lập đóng gói sẵn. `source=uploaded_unverified` do người dùng tải lên, cần xác nhận nguồn và quyền sử dụng. Không trộn hai loại nguồn vào một kết quả.
- `accuracy` của yêu cầu tính số câu có tập nhãn dự đoán đúng hoàn toàn chia tổng số câu. Thứ tự và nhãn trùng không ảnh hưởng. `emergency_recall` bằng số câu khẩn được phát hiện trên số câu khẩn đã gán nhãn, trả `null` nếu không có câu khẩn.
- `accuracy` của MRZ tính số ảnh khớp đủ sáu trường trước khi người sửa trên tổng ảnh. `field_accuracy` tính riêng từng trường. Ảnh không đọc được tính sai và được cộng vào `unreadable`. `raw_accuracy` yêu cầu hai dòng thô ngay lượt đầu trùng tuyệt đối. `checks_pass` chỉ phản ánh bốn chữ số kiểm tra.
- `read_image` đọc lại ở 75% kích thước khi lần đầu có lỗi và kích thước cho phép. Máy chọn lần đọc có ít trường cần kiểm tra hơn, giữ lần đầu nếu hòa. Không sử dụng nhãn chuẩn trong quyết định này.
- `latency_ms` đo bằng đồng hồ đơn điệu `perf_counter` cho từng mẫu, gồm thời gian nạp mô hình lần đầu nếu có, xử lý lại ảnh hoặc gọi nhà cung cấp. Không gồm tải lên, chuẩn bị nhãn, ghi DB và thời gian nhân viên. `mean_ms` là trung bình, `p95_ms` là phần tử thứ `ceil(0,95 × n)` khi sắp tăng, đếm từ 1.
- JSON có `summary` và `rows`. CSV lặp các cột `summary_` trên mỗi dòng của cùng lượt chạy. Không cộng các cột này theo dòng. Nếu ghép nhiều lô, tính lại từ `rows` theo số mẫu thực tế, không lấy trung bình các P95.

Lưu riêng ID lần chạy, ngày đo, cấu hình máy, phiên bản ứng dụng, chế độ phân loại và mã bộ dữ liệu. Không đưa ảnh, MRZ, tên khách, thông tin liên lạc hay lời nhắn nguyên gốc vào hồ sơ nộp. Chỉ thay nhãn chờ khi có bằng chứng đã được đối chiếu.
