# Khắc phục cảnh báo Vercel

Ngày rà soát: 17/12/2026.

## Hai cảnh báo trong bản trước

Deployment trước `3zoKuTmFPKxmFyHjoh75kauAFUVU`, commit `5a2703c`, vẫn ở trạng thái Ready nhưng có hai loại cảnh báo:

1. `npm warn Unknown env config "cache-dir"` xuất hiện ở bước install/build.
2. `esbuild@0.28.2 ... install scripts not yet covered by allowScripts`.

Đây là cảnh báo của quá trình đóng gói, không phải thông báo ứng dụng bị sập. Mục màu xanh “2 Khuyến nghị” trong Deployment Settings là nhóm khác: build đồng thời và hạn chế lệch phiên bản frontend/backend. Các đề xuất đó không phải lỗi biên dịch.

## Thay đổi

- `scripts/cloud-build.mjs` chuẩn hóa biến môi trường npm `cache_dir` sang cấu hình `cache`; ưu tiên cấu hình cache hợp lệ đã có. Không đặt `loglevel=error`, không lọc dòng log hoặc bỏ qua mã thoát lỗi.
- `vercel.json` gọi script trên cho cả cài đặt và build. Bước cài đặt dùng `npm ci` theo `package-lock.json` để các lần deploy nhận cùng phiên bản dependency.
- `package.json` cho phép script cài đặt của đúng `esbuild@0.28.2`. Dependency tùy chọn `fsevents` chỉ dành cho macOS, đã có binary đi kèm, được khai báo không chạy script. Không cho phép toàn bộ script của mọi dependency.
- Sửa biểu mẫu loại phòng để giữ nguyên các mức giá 0 đồng khi mở chỉnh sửa.
- Bổ sung kiểm thử duyệt toàn bộ màn hình, lỗi runtime/tải tài nguyên, giữ giá 0, chuẩn hóa môi trường và đối chiếu esbuild với lockfile.

## Xác minh tại máy

- Cài mới và build với npm 12.2.3, có chủ động truyền biến cache cũ: hoàn tất, không có cảnh báo cấu hình/install script.
- TypeScript và Vite: build thành công.
- Kiểm thử cấu hình: 4/4 đạt.
- Playwright: 6/6 đạt; gồm luồng MRZ → minibar → QR → duyệt Cấp 3 → xuất hóa đơn, cùng mobile, CSV, benchmark và toàn bộ menu.
- Audit dependency theo lockfile: 0 lỗ hổng được npm ghi nhận tại thời điểm chạy.

## Cách xác minh bản Vercel sau khi đẩy mã

Trong Deployments, chọn bản mới nhất của nhánh `main`, thay vì mở lại deployment cũ. Bản cũ giữ nhật ký lịch sử và vẫn có hai cảnh báo cũ; không xóa nhật ký để che cảnh báo.

Kiểm tra trạng thái Ready, phần Build Logs không còn hai nội dung trên; sau đó kiểm thử website ở phiên chưa đăng nhập Vercel:

```bash
npm run test:config
TEST_BASE_URL=https://hosmind-ai.vercel.app npm test
```

Kết quả tự động thực tế của production và kiểm tra HTTP/route được lưu trong `playwright-public.json` và `public-check.json` của gói bàn giao. Mọi kiểm thử chỉ dùng dữ liệu giả lập ở trình duyệt cô lập.
