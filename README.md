# HOSMIND AI | Hồ sơ dự thi Vòng 2

**Tech Startup Challenger 2027**  
Nhóm CHAT LGTV, Khoa Công nghệ thông tin, Trường Đại học Tôn Đức Thắng

HOSMIND AI hỗ trợ khách sạn độc lập **15–40 phòng** đối chiếu hộ chiếu khi nhận khách và điều phối yêu cầu trong thời gian lưu trú. Tình huống trình diễn dùng dữ liệu giả lập của phòng 302.

**Bản nâng cấp 5B** kết nối giao diện với API 5A cho quản trị phòng, giá, kho, hóa đơn, công nợ, đối soát, khách hàng, nhân sự, bàn giao và bảo trì. Thanh bên thu gọn, menu theo quyền, thao tác nhanh từ phòng và mẫu in 80 mm/A4 dùng được trên máy tính lẫn điện thoại. OCR MRZ, QR song ngữ, điều phối ba Agent và benchmark tiếp tục có trong menu. [Hướng dẫn giao diện 5B](00_README/frontend-5B.md) · [Hướng dẫn API 5A](00_README/backend-5A.md) · [Hợp đồng OpenAPI](01_SOURCE_CODE/packages/contracts/openapi.json). Chọn một nơi ghi nhận tiền chính thức khi thử song song với PMS để tránh ghi trùng.

**Xem hồ sơ** · [Báo cáo dự án](02_BAO_CAO_VONG_2/HOSMIND-AI_Bao-cao-du-an_Vong-2.md) · [Dàn ý 12 slide](03_SLIDE_THUYET_TRINH/Dan_y_12_Slide_HOSMIND_AI.md) · [Kịch bản video 04:30](04_VIDEO_DEMO/Kich_ban_Video_Demo_4p30s.md) · [Số liệu và biểu mẫu](04_EVIDENCE/evidence-index.md)

## Đẩy GitHub và deploy Render + Vercel

Xem [hướng dẫn GitHub → Render API + Vercel Web](02_INFRA/render-vercel.md) để push repository, chọn đúng Root Directory và dán từng cặp biến môi trường. `render.yaml` cấu hình một API worker, cổng động `$PORT`, PostgreSQL ngoài, không seed dữ liệu và dịch vụ Render luôn hoạt động. Cần điền `DATABASE_URL`, `DATA_KEY` và origin Vercel trước khi deploy. Vercel build từ `01_SOURCE_CODE/apps/web`, bật nguồn ngoài Root Directory để đọc OpenAPI và cấu hình `VITE_API_URL` bằng URL Render. Xem [hướng dẫn vận hành 24/7](HUONG_DAN_VAN_HANH_24_7.md) để tạo database, tài khoản quản lý và monitor `/health`. Free tier phù hợp thử nghiệm; không cung cấp cam kết 24/7 hoặc sao lưu tự động.

`.gitignore` loại thư viện đã cài, build, dữ liệu SQLite, khóa, `.env` và ZIP. `.env.example` gồm biến backend và biến công khai của frontend. `GEMINI_API_KEY` chỉ ở backend; không bao giờ đặt khóa vào biến `VITE_*`.

## Dùng chung Web và API trên cổng 8000

Nếu đã có bản build tại `01_SOURCE_CODE/apps/web/dist`, chạy `python3 run.py` để mở [Web](http://127.0.0.1:8000/), [Swagger](http://127.0.0.1:8000/docs) và [trạng thái API](http://127.0.0.1:8000/health) trên cùng cổng. Khi chưa build Web, trang gốc chuyển đến Swagger. Lệnh `npm run demo` ở phần tiếp theo dùng hai cổng riêng 5173 và 8010, nên lệnh đó không tự mở cổng 8000.

Xem [chia sẻ qua Cloudflare và triển khai Render](02_INFRA/public-sharing.md) để tạo link HTTPS cho bản thử, cấu hình CORS và chọn tên dịch vụ. Chỉ chia sẻ bản demo tạm có dữ liệu giả lập. Bản chạy thật dùng tài khoản, khóa và cơ sở dữ liệu riêng.

## Chạy thử bằng một lệnh

Tải **toàn bộ thư mục `HOSMIND-AI-VONG-2`** từ Google Drive, giải nén và mở Terminal tại thư mục chứa `run.py` và `requirements.txt`. Google Drive dùng để xem và tải hồ sơ. Ứng dụng chạy trên máy người thử. Các liên kết tương đối trong tài liệu hoạt động khi giữ nguyên cây thư mục sau khi tải.

Cần **Python 3.11 trở lên** có `venv` và `pip`, **Node.js 20.19.x hoặc từ 22.12**, cùng **npm**. Lần đầu cần mạng để tải thư viện và mô hình OCR. SQLite, bộ lập lịch và bộ phân loại cục bộ đã có sẵn trong cấu hình demo. Không cần khóa AI, PostgreSQL hay Redis.

**Lần đầu** dùng Terminal trên macOS/Linux hoặc Command Prompt (`cmd.exe`) trên Windows. Chạy nguyên dòng dưới đây. Lệnh đầu cài thư viện web, sau đó trình khởi động tự chuẩn bị môi trường Python và mở cả hai dịch vụ.

```bash
npm --prefix 01_SOURCE_CODE/apps/web ci && npm --prefix 01_SOURCE_CODE/apps/web run demo
```

**Mở [http://127.0.0.1:5173](http://127.0.0.1:5173)** sau khi Terminal in địa chỉ web. Chọn **Vào trải nghiệm HOSMIND demo** để vào vai quản lý. Có sẵn 3 tầng, 15 phòng, 2 loại phòng, giá giờ/đêm/ngày, 10 dịch vụ và lịch sử mẫu 5A. Lần đăng nhập đầu tạo thêm 12 booking giả lập cùng yêu cầu mẫu. Chỉ dùng ảnh và dữ liệu tổng hợp trong phiên này.

**Các lần tiếp theo** chỉ cần khởi động lại hai dịch vụ.

```bash
npm --prefix 01_SOURCE_CODE/apps/web run demo
```

Giữ Terminal mở trong lúc dùng. Tải kết quả muốn giữ trước khi nhấn `Ctrl+C`. Chế độ này dùng API cổng 8010, cơ sở dữ liệu tạm và dọn dữ liệu khi dừng bình thường. Trình đơn **góc trên bên phải** đổi tài khoản demo giữa Quản lý, Lễ tân, Buồng phòng, Kỹ thuật và Ca đêm. Mỗi lựa chọn đăng nhập tài khoản thật trên API demo; dữ liệu và thao tác tuân theo RBAC. Trên điện thoại, dùng thanh dưới hoặc menu góc trên trái.

## Thử nhanh nghiệp vụ 5B

1. **Sơ đồ khách sạn** lấy phòng và tầng từ API. Lọc trạng thái hoặc tìm phòng/khách, bấm phòng trống để tạo booking, bấm phòng chờ để quét MRZ, chọn cách tính giờ/đêm/ngày trước khi nhận. Sau xác nhận, in phiếu nhận phòng và trao QR cho khách.
2. Bấm phòng đang ở để **thêm minibar**, gia hạn, gửi yêu cầu hộ khách. Vai quản lý có thêm **chuyển phòng**. Tồn kho và tạm tính được máy chủ kiểm tra khi ghi.
3. Chọn **Thanh toán & trả phòng**, đối chiếu các dòng tiền phòng, dịch vụ và quá giờ, nhập tiền mặt/chuyển khoản thực nhận. Chuyển khoản cần mã tài khoản và mã giao dịch. Phần thiếu phải chọn bên nợ và hạn thu. Đánh dấu đã đối chiếu rồi xác nhận. Xem, in hoặc xuất HTML hóa đơn đã chốt.
4. Vào **Công nợ & Thu chi** để lọc nợ khách/OTA hoặc quá hạn. Mở hóa đơn để thu tiếp. Quản lý xem phiếu thu, lập phiếu chi và đối soát số dư thực tế với sổ. Dùng **Doanh thu & Thống kê** để chọn khoảng ngày và tra dọn phòng/bảo trì.
5. **Nhân viên & Ca trực** quản lý tài khoản theo bộ phận và giờ làm. Biên bản giao ca/giao tiền chỉ được người nhận xác nhận; số tiền chênh lệch được hiển thị trong lịch sử.
6. **Loại phòng & Cài đặt → Cài đặt & mẫu in** chọn cuộn 80 mm hoặc A4, lời cuối phiếu và chỗ ký. Tùy chọn lưu riêng trên trình duyệt theo khách sạn. Chọn khổ tương ứng trong hộp thoại máy in; có thể chọn lưu PDF.

## Thử nhanh bốn màn hình

| Màn hình | Thao tác của giám khảo | Kết quả có thể kiểm tra |
| --- | --- | --- |
| 1. Sơ đồ & check-in | Tìm `WEB-302` ở danh sách đặt phòng. Bấm **Dùng ảnh MRZ giả lập**, **Đọc vùng MRZ**, đối chiếu sáu trường và cách tính tiền rồi **Xác nhận check-in**. | Chữ L và C tô vàng trong `L898902C3`. Sau xác nhận, ảnh tạm biến mất, đồng hồ nhắc hồ sơ giấy đếm từ gần 12 giờ, có nút **Xuất dữ liệu khai báo** và **In phiếu nhận phòng**. Khai điện tử ngay khi khách đến. |
| 2. Cổng khách lưu trú | Bấm **Xem cổng khách**, chọn phòng 302. Đổi VI/EN, trở lại VI rồi gửi câu mẫu bên dưới một lần. | Khách thấy hai việc, **Thêm khăn** và **Hoàn tiền**, mỗi việc có một hạn phản hồi. |
| 3. Điều phối & SLA | Mở vai `LT` để xem **Chi tiết** phòng 302, sau đó dùng `QL` mở **Không gian duyệt của quản lý**. Chọn `linen` cho việc thêm khăn, bấm **Phê duyệt và giao việc**. Dùng `BP` để **Bắt đầu**, **Báo hoàn tất**. | Cả hai việc chờ quản lý do cùng tin có nội dung cấp 3. Khách có thể xác nhận **Xong rồi** cho việc giao khăn. Phê duyệt việc xem xét hoàn tiền chỉ cập nhật nội bộ. |
| 4. Benchmark | Trở lại vai `QL`, chạy hai bộ mẫu **Yêu cầu dịch vụ** và **Quét vùng hộ chiếu MRZ**. Tải CSV hoặc JSON. | Xem số đúng, lỗi, độ trễ và nhãn **DỮ LIỆU GIẢ LẬP**. Có thể đối chiếu với [lượt đo đã lưu](04_EVIDENCE/synthetic-demo/). |

> Phòng 302 cho mình thêm 2 khăn tắm và xin hoàn tiền vì phòng ồn.

**Để thử đúng luồng từ CSV trong video**, dùng cách chạy riêng bên dưới với cơ sở dữ liệu trống. Chọn [tệp 10 đơn](03_DEMO_DATA/synthetic-bookings/bookings-10.csv), bấm **Import Booking CSV/XLSX**, **Kiểm tra và xem trước**, xác nhận các dòng hợp lệ, rồi vào **Tất cả** tìm `DEMO-001`. Dùng **Chọn ảnh** và [ảnh MRZ số 1](03_DEMO_DATA/sample-mrz-consented-or-synthetic/synthetic-1.png). Đơn `WEB-302` thuộc bộ dữ liệu tạo sẵn. Hai đơn có thể trùng lịch khi thử chung một phiên.

**Để thử đề xuất nhân viên tự động**, mở tin có sẵn của phòng 301 trong chế độ demo. Đây là yêu cầu máy lạnh và khăn thuộc cấp thông thường. Lễ tân kiểm tra ca và bấm giao việc. Riêng tin gộp phòng 302 có hoàn tiền, chỉ quản lý được chọn người và duyệt. Hạn mẫu để xem xét hoàn tiền là 10 phút tính từ lúc khách gửi. Nhật ký ghi nhận cảnh báo trước hạn và khi trễ nếu việc còn chờ.

## Bản đồ thư mục Google Drive

| Thư mục hoặc tệp | Nội dung nên mở |
| --- | --- |
| `00_README/` | [Tài khoản mẫu](00_README/demo-credentials.example.md), [phạm vi MVP](00_README/scope-and-limitations.md), [đối chiếu chức năng với kiểm thử](00_README/traceability-matrix.md), [thiết kế ban đầu](00_README/HOSMIND-AI_Vong-2_Thiet-ke-kien-truc-tong-the.md). Khi có khác biệt, đối chiếu bản triển khai và báo cáo Vòng 2. |
| `01_SOURCE_CODE/` | [Web React, TypeScript, Vite và Tailwind](01_SOURCE_CODE/apps/web/), [API FastAPI](01_SOURCE_CODE/services/api/app/), [OCR và tác vụ nền](01_SOURCE_CODE/services/worker/), [hợp đồng OpenAPI](01_SOURCE_CODE/packages/contracts/openapi.json), [kiểm thử](01_SOURCE_CODE/tests/) |
| `02_BAO_CAO_VONG_2/` | [Báo cáo Markdown](02_BAO_CAO_VONG_2/HOSMIND-AI_Bao-cao-du-an_Vong-2.md). Phần 4 trình bày bằng chứng, Phần 5 trình bày giả định kinh doanh, Phần 6 tập hợp pháp lý và rủi ro. |
| `02_INFRA/` | [Hướng dẫn vận hành, cấu hình nhà cung cấp, lưu trữ và triển khai](02_INFRA/deployment-runbook.md) |
| `03_DEMO_DATA/` | [CSV 10 đơn](03_DEMO_DATA/synthetic-bookings/bookings-10.csv), [mẫu cột](03_DEMO_DATA/booking-import-templates/template.csv), [3 ảnh MRZ](03_DEMO_DATA/sample-mrz-consented-or-synthetic/), [đáp án MRZ](03_DEMO_DATA/sample-mrz-consented-or-synthetic/manifest.json), [12 câu mẫu](03_DEMO_DATA/synthetic-request-cases/requests.json) |
| `03_SLIDE_THUYET_TRINH/` | [Dàn ý 12 slide và lời thuyết trình](03_SLIDE_THUYET_TRINH/Dan_y_12_Slide_HOSMIND_AI.md) |
| `04_VIDEO_DEMO/` | [Kịch bản quay phòng 302, 04:30](04_VIDEO_DEMO/Kich_ban_Video_Demo_4p30s.md) |
| `04_EVIDENCE/` | [Quy tắc đo, hai lượt chạy giả lập và biểu mẫu thực địa](04_EVIDENCE/evidence-index.md) |
| Thư mục gốc | [Trình khởi động](run.py), [thư viện Python](requirements.txt), [cấu hình mẫu](.env.example), [nguồn tài nguyên và thư viện bên thứ ba](LICENSE-AND-THIRD-PARTY-NOTICES.md) |

## Pháp lý và phạm vi bằng chứng

Xem **Phần 6, mục 6.1–6.4** của [báo cáo](02_BAO_CAO_VONG_2/HOSMIND-AI_Bao-cao-du-an_Vong-2.md) để đối chiếu trách nhiệm xử lý dữ liệu, khai báo tạm trú, biện pháp hiện có và việc cần làm trước thí điểm. Các văn bản tham chiếu gồm [Luật 91/2025/QH15](https://congbao.chinhphu.vn/van-ban/luat-so-91-2025-qh15-45578/57730.htm), [Nghị định 356/2025/NĐ-CP](https://vanban.chinhphu.vn/?docid=216387&pageid=27160) và [Thông tư 87/2026/TT-BCA](https://congbao.chinhphu.vn/van-ban/thong-tu-so-87-2026-tt-bca-469804.htm). Xuất CSV giúp nhân viên đối chiếu thông tin. Người có thẩm quyền vẫn phải khai và kiểm tra kết quả bên ngoài.

Ngày 14/12/2026, bộ mẫu đi kèm ghi nhận [2/3 ảnh khớp đủ sáu trường](04_EVIDENCE/synthetic-demo/mrz.json) và [12/12 câu đúng tập nhãn](04_EVIDENCE/synthetic-demo/requests.json) ở chế độ cục bộ. Kết quả này chỉ mô tả bộ giả lập. Kết quả phỏng vấn 8–10 khách sạn, 50 ảnh thật, 200 câu và thử tại cơ sở vẫn là **[CHỜ ĐIỀN SỐ LIỆU THỰC TẾ CỦA NHÓM]**.

## Lưu ý khi mở demo

- **Thiếu lệnh hoặc môi trường.** Kiểm tra `node --version`, `npm --version` và `python3 --version` trên macOS/Linux hoặc `python --version` trên Windows. Trình khởi động dùng `python` trên Windows và `python3` trên macOS/Linux. Có thể đặt biến `PYTHON` trỏ tới tệp thực thi phù hợp. Với Windows PowerShell cũ, mở `cmd.exe` để chạy dòng cài đặt ở trên.
- **Cổng đang bận.** Trên macOS/Linux có thể chạy `DEMO_WEB_PORT=5174 DEMO_API_PORT=8011 npm --prefix 01_SOURCE_CODE/apps/web run demo` và mở địa chỉ mới mà Terminal in ra. Nếu hệ điều hành cấm mở cổng cục bộ, cần chạy ở môi trường cho phép dịch vụ trên máy cá nhân.
- **Không thấy đơn vừa nhập.** Ngày trong CSV cố định. Chuyển bộ lọc từ **Hôm nay** sang **Tất cả** rồi tìm theo mã đơn. Kiểm tra lý do trùng tại màn hình xem trước.
- **Thử trên một máy.** Bấm **Sao chép liên kết** ở màn hình xác nhận rồi mở trong cửa sổ riêng để thử vai khách. `127.0.0.1` chỉ hoạt động trên chính máy đang chạy. Để quét bằng điện thoại khác, cần địa chỉ HTTPS của môi trường thử riêng có chuyển tiếp `/api` mà cả hai thiết bị truy cập được. Mở trang lễ tân từ địa chỉ đó trước khi tạo QR. Trả phòng thu hồi mã khách.

## Kiểm tra gói chia sẻ công khai

- Giữ nguyên thư mục gốc, kể cả `run.py`, `requirements.txt`, `package-lock.json` và thư mục dữ liệu mẫu. Dùng một bản riêng để cài, chạy thử và quay. Thư mục nộp chỉ chứa mã nguồn, tài liệu, dữ liệu tổng hợp và biểu mẫu trống hoặc đã ẩn danh, được phép công bố.
- Sau khi nhóm xuất bản, đặt báo cáo PDF dưới 40 MB vào `02_BAO_CAO_VONG_2/`, slide PDF dưới 25 MB vào `03_SLIDE_THUYET_TRINH/` và video MP4 tối đa 5 phút, dưới 600 MB vào `04_VIDEO_DEMO/`. Bản Markdown hiện là báo cáo, dàn ý và kịch bản để sản xuất các tệp này.
- Loại `.env`, `.runtime/`, `.venv/`, `node_modules/`, `dist/`, `test-results/`, bộ nhớ đệm, bản sao cơ sở dữ liệu, khóa, liên kết QR, bản quay thô và mọi ảnh hoặc tệp khai báo thật. Giữ `.env.example` chỉ chứa giá trị mẫu. Không công khai máy chủ dùng tài khoản demo.
- Khi chia sẻ Drive, chỉ cấp quyền xem và cho phép tải bộ hồ sơ. Mở liên kết trong cửa sổ chưa đăng nhập, kiểm tra có thể đọc README, tải thư mục và giải nén đủ các tệp. Khi Drive không mở trực tiếp liên kết Markdown, dùng đường dẫn thư mục trong bảng trên.

---

## Hướng dẫn kỹ thuật

### Chạy từng dịch vụ và giữ dữ liệu

Mở hai Terminal tại thư mục gốc. Nếu chưa cài thư viện web, chạy `npm --prefix 01_SOURCE_CODE/apps/web ci` một lần. Dừng phiên `run demo` trước để giải phóng cổng 5173.

| Terminal | Lệnh | Địa chỉ mặc định |
| --- | --- | --- |
| 1. API | `python3 run.py` hoặc `py -3.12 run.py` trên Windows | [Swagger](http://127.0.0.1:8000/docs) |
| 2. Web | `npm --prefix 01_SOURCE_CODE/apps/web run dev` | [Ứng dụng](http://127.0.0.1:5173) |

Chờ API khởi động rồi vào web với mã khách sạn `demo` và tài khoản `manager` / `Demo-manager-27` hoặc `desk` / `Demo-desk-27`. Ở chế độ này, web không tự tạo booking. Dữ liệu mặc định nằm trong `.runtime/`. `npm run dev` đọc `VITE_API_URL`, mặc định `http://localhost:8000`; Vite đọc `.env` ở gốc dự án. `npm run demo` luôn dùng `/api` qua proxy đến API tạm riêng. Khi production chưa khai báo `VITE_API_URL`, bản kết hợp FastAPI dùng `/api` cùng origin. Backend hỗ trợ cả đường dẫn gốc Swagger và tiền tố `/api`. Không đưa khóa backend vào biến `VITE_`.

Trong chế độ này, đăng nhập các vai bằng [tài khoản mẫu](00_README/demo-credentials.example.md) ở các hồ sơ trình duyệt riêng. Dùng liên kết QR ngay sau xác nhận, vì tải lại trang có thể làm mất liên kết trong bộ nhớ giao diện. Chỉ sử dụng tệp tổng hợp khi thử.

### Kiểm tra mã nguồn

Tại thư mục gốc chạy `python3 run.py test`. Để kiểm tra web, chạy các lệnh sau. Lệnh cài Chromium chỉ cần chạy lần đầu hoặc khi đổi phiên bản Playwright. `npm test` tự mở web và API tạm trên cổng 5186 và 8016.

```bash
cd 01_SOURCE_CODE/apps/web
npm run build
npx playwright install chromium
npm test
```

`npm run build` kiểm tra TypeScript và tạo `dist/`. Với API mặc định đang chạy, dùng `npm run preview` để kiểm tra bản build. `npm test -- tests/contract.spec.ts` chạy ba kiểm thử tích hợp qua Vite, không yêu cầu Chromium. `npm test -- tests/flows.spec.ts` chạy bốn kịch bản OCR/QR/AI/benchmark. `npm test -- tests/operations.spec.ts` kiểm tra các màn hình quản trị, desktop/mobile, bán dịch vụ, chuyển phòng, công nợ và bàn giao. Các bài UI cần Chromium và quyền mở cổng cục bộ; ảnh kiểm thử nằm trong `test-results/`, không đưa vào gói source.

`npm run test:config` chạy bốn test lựa chọn backend local/cloud, header xác thực và proxy demo bằng Node, không cần mở cổng. Backend có thêm test seed 10 phòng qua hai lần khởi động và CORS mặc định/allowlist. Biến `DEMO_ROOM_COUNT=10` tạo 10 phòng cho database mới; giá trị `15` giữ seed local 5B. Khởi động lại không đổi số phòng đã lưu.

Đóng gói lại toàn bộ mã nguồn và tài liệu sau khi sửa bằng `python3 01_SOURCE_CODE/scripts/package_release.py`. Gói `HOSMIND-AI-VONG-2_Buoc-5B.zip` được tạo cạnh thư mục dự án, bỏ thư viện đã cài, build, cơ sở dữ liệu, khóa và cấu hình bí mật.

### Chạy riêng backend

Mở Terminal tại thư mục `HOSMIND-AI-VONG-2` đã giải nén. Dùng Python 3.11 trở lên có `venv` và `pip`. Lần đầu cần mạng để cài thư viện, kể cả mô hình OCR đi kèm gói `small-mrz`.

```bash
python3 run.py
```

Trên Windows với Python 3.12, dùng `py -3.12 run.py`. Chờ dòng `Application startup complete`, mở [Swagger](http://127.0.0.1:8000/docs). Dừng bằng Ctrl+C. Nếu cổng đã bận, trên macOS/Linux chạy `PORT=8001 python3 run.py` và mở cổng 8001.

Lệnh tự tạo `.venv`, khóa cục bộ, SQLite, tài khoản, SOP mẫu và lịch nền. Giữ nguyên cấu hình để chạy ngoại tuyến sau khi cài. Không cần tạo `.env` hoặc nhập API key. Lần mở sau giữ dữ liệu cũ. `python3 run.py seed` khởi tạo dữ liệu mẫu 5A khi chưa có hồ sơ demo, gồm 3 tầng, 15 phòng, 10 dịch vụ và 4 lượt đã trả phòng. Các lượt này không giữ chỗ của 10 đơn CSV. `python3 run.py test` dùng cơ sở dữ liệu và thư mục ảnh tạm riêng.

### Thử ngay trong Swagger

1. Mở `POST /auth/login`, chọn **Try it out**, gửi JSON bên dưới rồi bấm **Execute**.
2. Lấy đúng giá trị `access_token`, bấm **Authorize** ở đầu trang, nhập token không kèm dấu nháy hay tiền tố `Bearer`. Phiên có hiệu lực 8 giờ. [Danh sách tài khoản mẫu](00_README/demo-credentials.example.md) dùng để thử phân quyền.
3. Mở `POST /benchmarks/demo/{kind}`, lần lượt chọn `requests` và `mrz`. Mỗi lần trả về một `id`, `summary` và `rows`. Lần đầu đọc ảnh có thể lâu hơn vì phải nạp mô hình.
4. Dùng `id` làm `run_id` tại `GET /benchmarks/{run_id}/export`. Chọn `format=json` hoặc `format=csv` và tải kết quả.

```json
{"hotel_id":"demo","username":"manager","password":"Demo-manager-27"}
```

### Từ đặt phòng đến nhận phòng

**Nhập tệp.** Trong `POST /bookings/import`, chọn [bookings-10.csv](03_DEMO_DATA/synthetic-bookings/bookings-10.csv), giữ `mapping` là `{}`. Trên cơ sở dữ liệu trống, `valid` bằng 10. Đọc lỗi theo dòng, rồi dùng cùng tài khoản gọi `POST /bookings/import/{batch_id}/confirm` trong 30 phút. Chỉ các dòng hợp lệ mới được ghi. Hệ thống kiểm tra lại trước khi ghi cả lô. Mã đặt phòng trùng theo nguồn hoặc phòng trùng khoảng ngày sẽ bị báo lỗi. Lấy `booking_ids[0]` của phòng 302 hoặc tra `GET /bookings`.

Tệp CSV UTF-8 dùng dấu phẩy hoặc chấm phẩy. XLSX dùng trang tính đầu. Giới hạn 4 MB, 1.000 dòng dữ liệu, 100 cột. Dùng [mẫu tiêu đề](03_DEMO_DATA/booking-import-templates/template.csv), ngày `YYYY-MM-DD` hoặc `DD/MM/YYYY`, giá VND nguyên tùy chọn. Có thể ánh xạ tên cột theo dạng `{"Reservation number":"reference","Họ tên khách":"guest_name"}`.

**Tạo thủ công.** Có thể gửi `POST /bookings` với dữ liệu sau. Dùng `id` trong phản hồi làm `booking_id`.

```json
{"source":"DIRECT","reference":"WALKIN-01","guest_name":"DEMO BLUE","room":"203","arrival":"2027-01-03","departure":"2027-01-06","guests":1}
```

**Đọc hộ chiếu.** Gọi `POST /checkin/{booking_id}/scan`, chọn [synthetic-1.png](03_DEMO_DATA/sample-mrz-consented-or-synthetic/synthetic-1.png). Dùng JPEG/PNG tối đa 8 MB và 16 megapixel. `bbox_xyxy` thuộc hệ tọa độ `image_size` của lượt OCR được chọn. `letter_positions` tính từ 0 trong `fields.passport_number`. Với số `L898902C3`, cần tô vị trí 0 và 7. Đọc `checks`, `review_fields` và đối chiếu cả sáu trường kể cả khi `all_checks_pass` bằng `true`. G và 6 có thể cho cùng số kiểm tra.

`POST /checkin/check` kiểm tra hai dòng `line1`, `line2` dạng TD3 dài 44 ký tự, dùng được độc lập với OCR. Thuật toán 7, 3, 1 lấy dư 10 kiểm số hộ chiếu, ngày sinh, ngày hết hạn và số tổng hợp. Ảnh không đọc được trả 422 để chụp lại hoặc nhập tay.

**Xác nhận.** Tại `POST /checkin/{booking_id}/confirm`, thay `MA_QUET_TRA_VE` bằng `scan_id`. Sửa dữ liệu theo bản gốc trong `corrections`, có thể dùng `{}` nếu mọi trường đã đúng. Nhân viên nhập riêng hạn tạm trú `permit_until`. `arrived_at` là giờ đến thực tế có múi giờ, mặc định là thời điểm xác nhận nếu bỏ trống.

```json
{
  "scan_id": "MA_QUET_TRA_VE",
  "reviewed": true,
  "permit_until": "2027-01-31",
  "corrections": {"full_name":"ERIKSSON ANNA MARIA","nationality":"UTO"}
}
```

Khi nhập tay, bỏ `scan_id` và điền đủ sáu trường như sau.

```json
{
  "reviewed": true,
  "permit_until": "2027-01-31",
  "corrections": {
    "full_name":"SAMPLE BLUE", "passport_number":"G12345678", "nationality":"UTO",
    "birth_date":"1999-03-07", "sex":"M", "expiry_date":"2031-02-02"
  }
}
```

Sau xác nhận, hệ thống xóa các bản ảnh tạm của đơn, lưu thông tin đã đối chiếu ở dạng mã hóa và trả `stay_id` cùng `guest_token` một lần. Ảnh bỏ dở được mã hóa và dọn ở lượt quét nền sau khi hết hạn, mặc định 15 phút. Không đưa token, tệp khai báo, ảnh thật, `.env` hoặc `.runtime/` lên Drive.

### Nhắc khai báo

`GET /stays` trả `declare_online_now`, `paper_reminder_at` và `seconds_remaining`. Giao diện nên nhắc khai trực tuyến ngay khi nhận phòng. Bộ đếm 12 giờ cho phiếu giấy lấy mốc từ giờ khách đến. Hệ thống nhắc trước một giờ và báo quản lý khi hết giờ. Đây là quy ước vận hành của bản thử.

`GET /stays/{stay_id}/declaration.csv` xuất CSV UTF-8 có BOM theo sáu trường ở trang 16 của `Chat LGTV-report.pdf`. Thứ tự là họ tên, giới tính, ngày sinh, quốc tịch, số hộ chiếu, thời gian dự kiến tạm trú tại cơ sở. Tùy chọn `include_permit=true` chèn hạn tạm trú sau số hộ chiếu khi đã nhập `permit_until`. Hệ thống không tự lấy hạn hộ chiếu làm hạn tạm trú.

Dữ liệu dùng để nhân viên đối chiếu và điền biểu mẫu. Chưa kiểm chứng khả năng nhập tệp trực tiếp trên cổng Bộ Công an. Xuất file chỉ cập nhật `exported_at`. Sau khi khai bên ngoài, nhân viên mới gọi `POST /stays/{stay_id}/declared`.

### Từ yêu cầu đến xác nhận hoàn tất

1. Khách gửi `POST /guest/requests` kèm header `X-Guest-Token` lấy ở bước nhận phòng. Lễ tân có thể gửi `POST /stays/{stay_id}/requests` bằng token nhân viên. Thử `{"text":"Phòng 302 máy lạnh kêu to, cho mình thêm 2 khăn tắm"}` hoặc `{"button":"towels"}`. Tra danh mục và ca trực ở `GET /setup`.
2. Mở `GET /requests/{request_id}` để xem nội dung, dấu vết công cụ, đề xuất kỹ thuật và buồng phòng. `GET /tasks` liệt kê công việc theo quyền. Xem `GET /alerts` và xác nhận đã đọc bằng `POST /alerts/{alert_id}/ack`.
3. Gửi `POST /tasks/{task_id}/decision` với `{"decision":"approve"}` hoặc `{"decision":"reject"}`. Có thể thêm `assignee_id` của người đang trực. Cấp 1 và 2 chờ lễ tân hoặc quản lý duyệt. Cấp 3 khóa mọi việc trong cùng yêu cầu, chỉ quản lý được quyết định từng việc. Thử `{"text":"Tôi muốn đổi phòng và hoàn tiền"}` với tài khoản `desk`, rồi `manager`. Quyết định chỉ cập nhật công việc nội bộ.
4. Đăng nhập bằng tài khoản được giao, chọn lại **Authorize**. Gọi `POST /tasks/{task_id}/progress?action=start`, sau đó `action=done`. Khách dùng `POST /guest/tasks/{task_id}/verify?decision=verify` hoặc `decision=reopen`. Lễ tân và quản lý dùng `/tasks/{task_id}/progress` với `action=verify` hoặc `action=reopen`.
5. Thử `{"text":"Có khói ở hành lang"}`. Bộ lọc khẩn chạy trước LLM, trả `alert=red`, số liên hệ lễ tân và tạo cảnh báo. Khách sạn cần cấu hình `FRONT_DESK_PHONE` trước khi dùng. Cảnh báo trong API cần màn hình trực theo dõi. Hệ thống không tự gọi điện. Với công việc thông thường, lịch nền kiểm tra mỗi 15 giây, nhắc khi còn tối đa 5 phút và báo quản lý khi tới hạn.
6. `GET /guest/tasks` chỉ hiển thị việc của lượt lưu trú. `POST /stays/{stay_id}/checkout` lập hóa đơn, ghi nhận các khoản thu gửi kèm và vô hiệu hóa token khách. Gọi không có nội dung như Web 2B sẽ ghi toàn bộ số còn thiếu thành công nợ khách. `POST /auth/logout` thu hồi phiên nhân viên.

### Đo trên bộ dữ liệu riêng

Quyền `manager` dùng `POST /benchmarks/requests` cho tối đa 500 mẫu. [Bộ 12 câu giả lập](03_DEMO_DATA/synthetic-request-cases/requests.json) là mảng để đặt vào trường `samples`.

```json
{"samples":[{"text":"Thêm khăn","expected":["towels"]},{"button":"wifi","expected":["wifi"]}]}
```

`POST /benchmarks/mrz` nhận multipart gồm tệp [manifest.json](03_DEMO_DATA/sample-mrz-consented-or-synthetic/manifest.json), trường `images` lặp cho từng ảnh và `authorized=true` khi có quyền xử lý. Mỗi tên ảnh phải khớp đúng một mục `image`, `line1`, `line2`. Giới hạn 1–100 ảnh, 8 MB mỗi ảnh, 128 MB toàn yêu cầu kể cả phần mô tả. Chia nhỏ lô lớn. Đo đồng bộ nên cần đợi kết thúc lô.

`synthetic_demo` đánh dấu dữ liệu giả lập. `uploaded_unverified` đánh dấu dữ liệu bên ngoài chưa xác minh. Xem [cách tính và mẫu bằng chứng](04_EVIDENCE/evidence-index.md). Số đo thực địa của nhóm vẫn là **[CHỜ ĐIỀN SỐ LIỆU THỰC TẾ CỦA NHÓM]**.

### Tài liệu kỹ thuật

- [Phạm vi và giới hạn](00_README/scope-and-limitations.md)
- [Từ yêu cầu đến mã nguồn và kiểm thử](00_README/traceability-matrix.md)
- [Cấu hình LLM, PostgreSQL, Redis và vận hành](02_INFRA/deployment-runbook.md)
- [Đặc tả API khi máy chủ chạy](http://127.0.0.1:8000/openapi.json)
