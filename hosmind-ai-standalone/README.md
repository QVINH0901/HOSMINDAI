# HOSMIND AI · Ứng dụng web độc lập

Ứng dụng React + TypeScript + Vite + Tailwind CSS, chạy hoàn toàn trong trình duyệt. Không cần máy chủ FastAPI, tài khoản, API key hoặc cơ sở dữ liệu để trải nghiệm. Đây là một bản độc lập, không thay đổi ứng dụng Backend/PWA đã có.

Bản công khai: <https://hosmind-ai.vercel.app/>. Mã nguồn nằm trong kho `QVINH0901/HOSMINDAI`, thư mục `hosmind-ai-standalone`. Xem [biên bản kiểm thử và giới hạn sử dụng](evidence/KIEM_THU_BAN_GIAO.md).

## Chạy ngay

Yêu cầu Node.js 22.12+ hoặc 24 LTS và npm.

```bash
npm install
npm run dev
```

Mở địa chỉ Vite hiển thị. Kiểm tra bản phát hành:

```bash
npm ci
npm run build
npm run preview
```

## Nghiệp vụ có thể thao tác

- Sidebar 9 nhóm: sơ đồ phòng; cơ sở/tầng/phòng/nhật ký; loại phòng/giá/cài đặt; dịch vụ/kho; công nợ/thu/chi; doanh thu/dọn phòng/bảo trì; khách/booking/đồ để quên; nhân sự/giao ca/giao tiền; AI/QR/benchmark/hướng dẫn.
- Dữ liệu mẫu từ nghiệp vụ dự án gốc: 3 tầng 2–4, mỗi tầng 5 phòng, 2 loại phòng; 10 dịch vụ. Có khách đang ở, booking, công nợ, lịch bảo trì và đồ để quên minh họa.
- Nhận phòng bằng MRZ TD3 hoặc TD1 nhập tay; kiểm tra checksum 7–3–1; tô ký tự dễ nhầm; sửa thông tin; xác nhận có con người; ảnh chỉ nằm trong object URL tạm và được thu hồi khi đóng/xác nhận. Có mẫu hộ chiếu và CCCD giả lập.
- Đồng hồ nhắc nội bộ 12 giờ; CSV đối chiếu khai báo; không tự khai báo cho cơ quan chức năng.
- Dịch vụ trừ kho cùng giao dịch; chuyển phòng giữ giá đã chụp; gia hạn kiểm tra booking; trả phòng lập hóa đơn, phiếu thu, công nợ và việc dọn phòng.
- Gói giờ 2 giờ; qua đêm tới 10h; ngày tới 12h; ân hạn 15 phút; phụ thu cuối tuần theo múi giờ Việt Nam. Kế thừa logic `operations/pricing.py` của dự án gốc.
- Cổng khách mô phỏng song ngữ; tách việc gộp; lọc từ khẩn cấp trước phân loại; tra SOP, đề xuất người trong ca; lễ tân giao việc; giám sát thời hạn và cảnh báo chuyển cấp. Cấp 3 bắt buộc Quản lý duyệt trước giao việc; không có công cụ Agent thay đổi giá/hóa đơn/thu chi/công nợ.
- Nhập CSV có cột `room,name,phone,arrival,departure`. Tải file mẫu 10 phòng trực tiếp trong ứng dụng; nhập nguyên tử: một dòng lỗi không lưu các dòng trước.
- CRUD cấu hình, kho, nhân sự, đồ để quên; giao ca/giao tiền; thu nợ; biểu đồ doanh thu; CSV xuất số liệu; in A5 / lưu PDF bằng hộp thoại in.
- Đổi vai trò Quản lý / Lễ tân / Buồng phòng; giao diện lẫn hàm nghiệp vụ kiểm tra quyền.

## Lưu trữ và sao lưu

Dữ liệu JSON ở localStorage khóa `hosmind.standalone.v3`. Mỗi thay đổi được kiểm tra rồi ghi nguyên tử trước khi cập nhật giao diện. Có kiểm tra phiên bản dữ liệu, đồng bộ sự kiện giữa các tab cùng trình duyệt và chặn ghi đè revision cũ.

Cài đặt & Mẫu in → Xuất sao lưu JSON. Nhập sao lưu sẽ kiểm tra định dạng và tải bản hiện tại trước khi thay thế. Khôi phục dữ liệu mẫu cũng tải bản sao lưu trước. Xóa dữ liệu website, dùng chế độ ẩn danh hoặc đổi trình duyệt có thể làm mất dữ liệu; localStorage không phải lưu trữ cloud bền vững.

Mỗi thiết bị có bộ dữ liệu riêng. QR mở website nhưng không gửi yêu cầu qua thiết bị khác. Role switch là mô phỏng quyền, không phải xác thực người dùng. Bản này phù hợp demo/đào tạo/thử nghiệp vụ trên một máy; chưa thay thế bản có Backend khi vận hành nhiều nhân viên.

## Trung thực về AI, OCR và số liệu

- Không có OCR từ điểm ảnh: ảnh chỉ để đối chiếu, parser xử lý MRZ nhập hoặc mẫu. CCCD QR không phải TD1; không gọi mẫu CCCD là OCR CCCD.
- Không gọi LLM hoặc truyền dữ liệu khách ra ngoài. Bộ điều phối là fallback có quy tắc. Log là các bước xử lý và hành động, không phải suy nghĩ bí mật của LLM.
- Benchmark 50 dòng MRZ là các biến thể kiểm checksum; 200 câu là 10 tình huống lặp. Kết quả là kiểm thử logic giả lập, không đại diện 50 ảnh thật hoặc 200 câu độc lập ngoài thực địa.
- Đo thời gian từ mở form đến xác nhận, số trường sửa sau trích xuất, độ trễ phân loại, thời gian SLA thực tế trên trình duyệt. Xuất CSV tách nguồn dữ liệu mẫu / nhập tay.
- Giữ nhãn `[CHỜ ĐIỀN SỐ LIỆU THỰC TẾ CỦA NHÓM]`; không suy diễn kết quả khách sạn từ benchmark giả lập.
- Mốc 12 giờ là nhắc vận hành nội bộ. CSV chưa được chứng nhận đúng định dạng cổng khai báo nào. Phiếu in là chứng từ nội bộ, không phải hóa đơn điện tử hợp pháp.

## Kiểm thử

```bash
npx playwright install chromium
npm test
```

Bộ Playwright chạy luồng nhận phòng MRZ → minibar → QR → duyệt Cấp 3 → trả phòng/in/xuất CSV, lưu sau reload, xóa ảnh tạm; CSV lỗi không nhập dở; benchmark; CRUD mobile; khóa quyền/không sửa tiền từ Agent; cảnh báo SLA và chặn CSV formula injection.

Kiểm tra riêng cấu hình build cloud:

```bash
npm run test:config
```

Bộ kiểm thử cũng duyệt toàn bộ màn hình quản trị, phát hiện lỗi JavaScript/tải tài nguyên và kiểm tra biểu mẫu giữ nguyên giá 0 đồng khi mở sửa.

## Deploy Vercel

Import kho GitHub, chọn Root Directory chứa file này (khi ở kho HOSMINDAI: `hosmind-ai-standalone`), preset Vite, Output `dist`; lệnh cài đặt và build do `vercel.json` quản lý. Không khai báo biến môi trường. `vercel.json` có rewrite SPA và các header bảo mật. Production domain cần mở được trong trình duyệt chưa đăng nhập Vercel. Không tải bản sao lưu khách hoặc `.env` vào GitHub.

`vercel.json` dùng `node scripts/cloud-build.mjs install` và `node scripts/cloud-build.mjs build` để chạy `npm ci` từ lockfile và build. Script chuẩn hóa biến cloud `npm_config_cache_dir` cũ thành `npm_config_cache`, giữ cấu hình cache đã chỉ định nếu có, không giảm mức log hoặc bỏ qua lỗi. `allowScripts` chỉ phê duyệt `esbuild@0.28.2`; khi nâng phiên bản cần rà soát lại script tương ứng. `fsevents` là dependency theo dõi tệp chỉ dành cho macOS, có sẵn binary; không cần chạy script cài đặt và được khai báo chặn rõ ràng. Linux trên Vercel không cài dependency tùy chọn này. Không cần đổi Node.js trong dashboard để xử lý hai cảnh báo này.

## Cấu trúc

```text
src/
  domain.ts       # State, mẫu, MRZ, pricing, kho, thu chi, SOP, benchmark
  App.tsx         # Shell, điều hướng, giao dịch localStorage, sao lưu, in
  Rooms.tsx       # Phòng, booking CSV, MRZ, nhận/trả phòng
  Admin.tsx       # Quản trị, tài chính, khách, nhân sự và vận hành
  AI.tsx          # Cổng khách, điều phối và benchmark
  ui.tsx          # Thành phần giao diện và xuất tệp
  style.css       # Tailwind, responsive và stylesheet in
public/           # Icon và manifest, không chứa dữ liệu khách
tests/            # Kiểm thử tổng thể và quy tắc an toàn
scripts/          # Khởi chạy build cloud và kiểm thử cấu hình
evidence/         # Biên bản kiểm thử, ảnh chụp giao diện
vercel.json
package-lock.json
```
