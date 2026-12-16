<!-- Gợi ý dàn trang PDF: A4 dọc, lề 20–22 mm, phông hỗ trợ tiếng Việt 11–12 pt. Tách trang bìa, tạo mục lục tự động từ tiêu đề cấp 2 và 3, đánh số trang. Lặp hàng tiêu đề cho bảng dài, giữ chú thích cùng hình. Thay bốn khung hình ở mục 4.3 bằng ảnh dữ liệu giả lập đã che mã truy cập. Mỗi hình nên dưới 2 MB. Kiểm tra phông, liên kết, bảng, dung lượng PDF thực tế dưới 40 MB sau khi xuất. -->

**TỔNG LIÊN ĐOÀN LAO ĐỘNG VIỆT NAM**  
**TRƯỜNG ĐẠI HỌC TÔN ĐỨC THẮNG**  
**KHOA CÔNG NGHỆ THÔNG TIN**

CUỘC THI Ý TƯỞNG KHỞI NGHIỆP TRONG LĨNH VỰC CÔNG NGHỆ THÔNG TIN  
**TECH STARTUP CHALLENGER 2027**

# HOSMIND AI

**BÁO CÁO DỰ ÁN VÒNG 2**

Nền tảng hỗ trợ nhận phòng bằng hộ chiếu và điều phối yêu cầu cho khách sạn độc lập bằng AI có kiểm soát

**Lĩnh vực** · Du lịch và lưu trú  
**Nhóm thực hiện** · CHAT LGTV

Hồ Hoàng Trí (trưởng nhóm) · Nguyễn Thanh Phong · Bùi Quang Vinh  
Nguyễn Đa Lin · Đỗ Thị Hoàng My

TP. Hồ Chí Minh, ngày 14 tháng 12 năm 2026

---

## Phần 1. Tóm tắt điều hành và bài toán tại khách sạn độc lập

### 1.1. Tóm tắt điều hành

Khi lễ tân đang kiểm tra hộ chiếu của khách tại quầy, phòng 302 nhắn yêu cầu kiểm tra máy lạnh và mang thêm hai khăn tắm. Lễ tân cần nhập đúng thông tin của khách đang đứng tại quầy, đồng thời bảo đảm cả kỹ thuật lẫn buồng phòng đều nhận được phần việc của mình. Khi đổi ca, người tiếp quản cần biết việc nào đã xong và việc nào khách vẫn đang chờ. Tình huống minh họa này là cơ sở để nhóm chọn hai quy trình đầu tiên của HOSMIND AI.

**HOSMIND AI là lớp tăng tốc vận hành nhẹ cho khách sạn độc lập 15–40 phòng.** Khách sạn giữ phần mềm quản lý khách sạn hiện hữu (PMS) để quản lý đặt phòng, tồn phòng, giá và thanh toán. Lễ tân lấy danh sách khách đến từ tệp CSV/XLSX, kiểm tra thông tin hộ chiếu đã được máy đọc và xác nhận nhận phòng. Trong thời gian lưu trú, khách có thể gửi yêu cầu bằng tiếng Việt hoặc tiếng Anh qua mã QR riêng. Hệ thống đề xuất đầu việc, người trực và thời hạn. Người có thẩm quyền quyết định giao việc.

Đến ngày chốt báo cáo, nhóm đã xây dựng ứng dụng web với bốn màn hình, dịch vụ xử lý nghiệp vụ và công cụ đo theo lô. Trên bộ giả lập đã lưu, hệ thống đọc đúng cả sáu trường ở **2/3 ảnh** và phân loại đúng toàn bộ tập nhãn ở **12/12 câu** với quy tắc cục bộ và bộ lọc khẩn. Một ảnh còn sai quốc tịch và ngày sinh. Quy mô mẫu nhỏ và cách tạo mẫu chỉ cho phép kiểm tra hoạt động của phần mềm. Hiệu quả tại quầy, an toàn trong ca trực và mức sẵn lòng chi trả còn phải đo tại cơ sở.

Nhóm đề xuất bán thuê bao theo khách sạn với ba mức **1,5 triệu, 2 triệu và 2,5 triệu đồng/tháng**. Trong kịch bản giả định có hai cơ sở mới trả phí mỗi tháng, dòng tiền tháng chuyển dương ở tháng 7 và lũy kế chuyển dương ở tháng 12. Nếu mỗi tháng chỉ có một cơ sở mới dùng gói giữa, dòng tiền cả năm âm 105 triệu đồng. Vì vậy, trước khi mở rộng, nhóm cần xác minh cả giá trị thời gian tiết kiệm cho khách sạn lẫn chi phí để có và phục vụ một khách hàng trả phí.

### 1.2. Khách hàng mục tiêu và người ra quyết định

Phạm vi ưu tiên của hồ sơ Vòng 1 là khách sạn độc lập khoảng 2–3 sao tại TP. Hồ Chí Minh, có 15–40 phòng và thường tiếp nhận khách nước ngoài. Nhóm chọn tiêu chí vận hành để sàng lọc cơ sở thử nghiệm. Khách sạn cần có người phụ trách ca, cho phép đối chiếu quy trình hiện hành và có cách lấy danh sách khách đến. Cơ sở chưa dùng PMS có thể tạo đơn tại quầy. Với cơ sở đã dùng PMS, khả năng xuất tệp và thời gian đối soát là hai điều kiện cần kiểm tra đầu tiên.

| Người liên quan | Quyết định hoặc công việc | Điều cần kiểm chứng |
| --- | --- | --- |
| Chủ cơ sở hoặc quản lý | Quyết định mua, quy định quyền duyệt và chịu trách nhiệm tổ chức vận hành | Chi phí thuê bao có tương xứng với lợi ích ròng và mức rủi ro chấp nhận được không? |
| Lễ tân, trưởng ca | Nhận khách, đối chiếu hộ chiếu, tiếp nhận và giao việc | Thời gian giảm được có lớn hơn công nhập tệp, sửa lỗi và chuyển giữa hai hệ thống không? |
| Buồng phòng, kỹ thuật | Nhận đúng việc, xử lý, báo kết quả và bàn giao | Việc nào cần ưu tiên, ai chịu trách nhiệm và ai xác nhận đã xử lý xong? |
| Khách lưu trú | Nêu nhu cầu và xác nhận kết quả | Khách có thể gửi nhiều yêu cầu, hiểu trạng thái và yêu cầu làm lại bằng ngôn ngữ phù hợp không? |

Hồ sơ Vòng 1 dẫn các khảo sát về nhân lực ngành lưu trú và mức ứng dụng công nghệ tại doanh nghiệp du lịch (tr. 4, tài liệu [3] và [4] của hồ sơ gốc). Phạm vi các khảo sát khác với nhóm khách sạn mục tiêu tại TP. Hồ Chí Minh. Nhóm dùng chúng để hình thành câu hỏi phỏng vấn và chưa suy ra quy mô thị trường, tỷ lệ mua hay số giờ tiết kiệm.

### 1.3. Hai điểm nghẽn và mục tiêu kiểm chứng

**Nhập thông tin hộ chiếu.** Đơn đặt phòng đã có tên và thời gian lưu trú, nhưng nhân viên vẫn phải đối chiếu giấy tờ, kiểm tra từng ký tự và chuẩn bị dữ liệu khai báo. Máy đọc nhanh chỉ có giá trị nếu sau khi cộng thời gian chụp lại, sửa lỗi và kiểm tra, nhân viên vẫn hoàn tất công việc sớm hơn. Sai số ở số hộ chiếu có thể lọt qua phép kiểm tra số học.

**Điều phối yêu cầu.** Một tin nhắn có thể chứa nhiều việc thuộc các bộ phận khác nhau. Nếu chỉ chuyển nguyên tin nhắn cho một người, công việc còn lại có thể mất dấu khi bàn giao ca. Tách việc cần đi cùng người nhận, thời hạn, quyền phê duyệt và phản hồi của khách. Một yêu cầu nhạy cảm như hoàn tiền phải được chuyển đến quản lý ngay cả khi cùng tin nhắn có một việc thông thường.

| Mục tiêu từ Vòng 1 | Chỉ tiêu đánh giá chính tại cơ sở | Điều kiện để diễn giải |
| --- | --- | --- |
| Giảm ít nhất 30% thời gian nhập thông tin nhận phòng | Mức giảm tương đối của trung vị số giây từ lúc nhận giấy tờ đến lúc đối chiếu xong | Cùng điểm bắt đầu và kết thúc, gồm cả lần quét lỗi, nhập tay và sửa dữ liệu. Theo dõi riêng tổng thời gian tại quầy. |
| Giảm ít nhất 20% yêu cầu trễ hoặc bỏ sót | Mức giảm tương đối của số yêu cầu có ít nhất một việc trễ hoặc bị bỏ sót trên 100 yêu cầu đủ thời gian theo dõi | Dùng cùng quy tắc hạn xử lý ở hai kỳ. Kiểm đếm độc lập cả yêu cầu chưa được ghi vào ứng dụng. |

Đây là hai **mục tiêu thử nghiệm**. Cách chuẩn hóa trên 100 yêu cầu giúp so sánh các kỳ có lượng khách khác nhau. Phần 4 trình bày cách ghi nhận tử số, mẫu số và trường hợp chưa thể kết luận.

## Phần 2. Giải pháp HOSMIND AI và kiến trúc công nghệ thực tế

### 2.1. Dòng dữ liệu và phạm vi trách nhiệm

Trong bản sản phẩm khả dụng tối thiểu (MVP), **lượt lưu trú** liên kết một đơn đặt phòng đã xác nhận với quyền truy cập của khách, hồ sơ hỗ trợ khai báo và các yêu cầu phát sinh. Một yêu cầu có thể sinh nhiều công việc. Cách tổ chức này cho phép lễ tân theo dõi từng việc mà vẫn giữ được ngữ cảnh ban đầu của khách.

| Lớp hệ thống | Thành phần đã triển khai | Trách nhiệm trong MVP |
| --- | --- | --- |
| Giao diện web | React, TypeScript, Vite, Tailwind CSS | Sơ đồ phòng và nhận phòng, cổng khách Việt–Anh, bảng điều phối và bảng đo lường. Vite chuyển tiếp yêu cầu `/api` đến dịch vụ nghiệp vụ khi chạy cục bộ. |
| Dịch vụ nghiệp vụ | Python, FastAPI, REST, hợp đồng OpenAPI | Xác thực nhân viên, giới hạn dữ liệu theo khách sạn và vai trò, nhập lô, xác nhận lưu trú, kiểm tra quyền duyệt, xuất dữ liệu. |
| Nhận dạng và phân loại | `small-mrz`, ONNX Runtime, bộ quy tắc, bộ kết nối mô hình ngôn ngữ tùy chọn | Đọc ảnh tại máy chủ ứng dụng. Chỉ phần phân loại câu chữ có tùy chọn gọi mô hình ngôn ngữ bên ngoài. |
| Dữ liệu | SQLAlchemy, SQLite mặc định | Liên kết đơn, lượt ở, quy trình chuẩn, ca trực, yêu cầu, công việc, cảnh báo và kết quả đo. Có cấu hình chuyển sang PostgreSQL. |
| Tác vụ định kỳ | Bộ lập lịch tích hợp, tùy chọn Redis và tiến trình xử lý nền | Kiểm tra hạn công việc, nhắc khai báo và dọn ảnh hết hạn. OCR, gọi mô hình và đo theo lô hiện thực thi trong yêu cầu HTTP. |

Phiên trình diễn cục bộ dùng cơ sở dữ liệu tạm, sơ đồ 16 phòng và 12 đơn giả lập. Tệp kiểm tra nhập lô gồm 10 dòng riêng. Khi chạy với dữ liệu thông thường, sơ đồ lấy thông tin từ các đơn đã biết. Nhân viên cần kiểm tra tồn phòng tại PMS trước khi cam kết với khách. Cấu hình cục bộ hoạt động sau khi cài đặt mà không yêu cầu PostgreSQL, Redis hay khóa dịch vụ AI.

### 2.2. Từ tệp PMS/OTA đến đơn sẵn sàng nhận phòng

1. **Lấy danh sách khách đến.** Lễ tân xuất tệp từ PMS hoặc kênh đặt phòng trực tuyến (OTA). Hệ thống đọc CSV UTF-8 dùng dấu phẩy hoặc chấm phẩy, hoặc trang tính đầu của XLSX. Mỗi tệp tối đa 4 MB, 1.000 dòng dữ liệu và 100 cột.
2. **Đối chiếu cột.** Bảy trường cần có gồm nguồn, mã đơn, tên khách, phòng, ngày đến, ngày đi và số khách. Có thể ánh xạ tiêu đề khác tên. Giá VND là trường tùy chọn của đơn. Các tác nhân AI không có công cụ sửa giá.
3. **Xem trước và xử lý ngoại lệ.** Nhân viên kiểm tra lỗi theo dòng, mã đơn trùng trong cùng khách sạn và nguồn, hoặc khoảng ngày chồng lên nhau trong cùng phòng. Người đã tạo lô xác nhận trong 30 phút. Hệ thống kiểm tra lại trước khi ghi các dòng hợp lệ.
4. **Đối soát trong ca.** Lễ tân so số đơn đã ghi với danh sách nguồn, giải quyết dòng lỗi và kiểm tra thay đổi sát giờ đến. Khách vãng lai hoặc đơn riêng có thể được tạo thủ công. Việc hủy, đổi ngày và đổi phòng tại PMS chưa tự cập nhật sang HOSMIND.

Quy trình nhập tệp giúp cơ sở thử trên một ca mà chưa cần cấp quyền API cho hệ thống bên ngoài. Để đánh giá lợi ích, nhóm sẽ tính cả thời gian xuất, ánh xạ, xử lý trùng và cập nhật thay đổi. Chi phí này đặc biệt quan trọng với khách sạn thường xuyên đổi phòng vào phút cuối.

### 2.3. Đọc hộ chiếu và xác nhận tại quầy

**Thu nhận và đọc ảnh.** Lễ tân chọn đúng đơn, chụp hoặc tải ảnh JPEG/PNG tối đa 8 MB và 16 megapixel. Hệ thống xử lý hướng ảnh, chuyển thang xám, đánh giá chất lượng và nhận dạng ký tự quang học (OCR) ở vùng đọc bằng máy (MRZ). Phạm vi hiện tại là hộ chiếu TD3 thông dụng với hai dòng, mỗi dòng 44 ký tự. Khi lượt đầu có lỗi và kích thước cho phép, hệ thống đọc lại ở 75% kích thước, chọn kết quả có ít trường cần xem lại hơn và giữ lượt đầu nếu bằng nhau. Lễ tân có thể chụp lại hoặc nhập tay khi máy không đọc được.

**Kiểm tra và chỉ ra chỗ dễ nhầm.** Mô-đun `mrz_check.py` áp dụng quy tắc của ICAO Doc 9303. Chữ số giữ giá trị 0–9, chữ cái A–Z nhận giá trị 10–35, ký tự đệm `<` nhận giá trị 0. Hệ thống nhân lần lượt với trọng số 7, 3, 1 lặp lại rồi lấy tổng chia dư cho 10. Bốn phép kiểm tra áp dụng cho số hộ chiếu, ngày sinh, ngày hết hạn và chuỗi tổng hợp.

Chữ G có giá trị 16, chênh đúng 10 so với số 6. Với bất kỳ trọng số nào trong ba trọng số trên, thay G bằng 6 vẫn cho cùng số dư. Vì vậy, ngay cả khi cả bốn phép kiểm tra đều đạt, giao diện vẫn tô vàng hoặc cam **mọi chữ cái trong số hộ chiếu**. Với số giả lập `L898902C3`, hai vị trí được tô là L và C, ứng với chỉ số 0 và 7 khi đếm từ 0. Nhân viên phải so cả dãy với giấy tờ, kể cả các chữ số không được tô vì máy có thể đã đọc một chữ cái thành số.

**Quyết định của nhân viên.** Lễ tân kiểm tra họ tên, số hộ chiếu, quốc tịch, ngày sinh, giới tính và ngày hết hạn, sửa sai và xác nhận đã đối chiếu. Hạn được phép tạm trú cần kiểm tra riêng. Khi nhân viên xác nhận thành công, máy chủ xóa ảnh tạm của đơn, giao diện bỏ ảnh xem trước và hệ thống lưu thông tin đã xác nhận ở dạng mã hóa. Phép kiểm tra MRZ chỉ cho biết tính nhất quán của ký tự. Nhân viên vẫn chịu trách nhiệm kiểm tra giấy tờ theo nghiệp vụ của cơ sở.

MVP hỗ trợ một hồ sơ hộ chiếu chính cho mỗi đơn. Nếu một đơn có nhiều khách, số lượng khách trong đơn chưa đại diện cho hồ sơ của từng người. Cơ sở phải xử lý đầy đủ những người đi cùng theo quy trình hiện hành. Đây là giới hạn cần xử lý trước khi mở rộng cho khách đoàn.

### 2.4. Nhắc và chuẩn bị dữ liệu khai báo tạm trú

Khi nhận phòng, nhân viên có thể ghi nhận giờ khách đến thực tế. Nếu bỏ trống, hệ thống lấy giờ xác nhận. Nhập muộn có thể làm sai đồng hồ nhắc nên trưởng ca cần đối chiếu mốc đến. Giao diện nhắc **khai điện tử ngay khi khách đến**. Đồng hồ 12 giờ hỗ trợ theo dõi trường hợp phải chuyển phiếu giấy, tính từ giờ đến. Hệ thống nhắc lễ tân trong giờ cuối và báo quản lý khi đến hạn nếu hồ sơ chưa được đánh dấu đã khai. Phạm vi pháp lý của từng mốc nằm ở mục 6.2.

Nút **Xuất dữ liệu khai báo** tạo CSV theo thứ tự sáu trường trong hồ sơ gốc, tr. 16. Thứ tự gồm họ tên, giới tính, ngày sinh, quốc tịch, số hộ chiếu và thời gian dự kiến tạm trú tại cơ sở. Trường cuối lấy từ lịch đặt phòng nên phải kiểm tra lại khi khách thay đổi kế hoạch. Khi đã có hạn tạm trú đối chiếu riêng, API hỗ trợ chèn trường này sau số hộ chiếu bằng tùy chọn `include_permit=true`.

Tệp giúp người được ủy quyền đối chiếu và điền biểu mẫu. HOSMIND ghi nhận riêng thời điểm xuất và thời điểm nhân viên xác nhận đã khai bên ngoài. Nhóm chưa kiểm chứng khả năng nhập trực tiếp tệp trên cổng tiếp nhận và chưa triển khai tự động nộp hồ sơ.

### 2.5. Cổng khách QR và ba tác nhân có kiểm soát

Sau khi nhận phòng, khách dùng mã QR gắn với lượt lưu trú và chọn tiếng Việt hoặc tiếng Anh. Khách có thể bấm nút dịch vụ, nhập mô tả tự do, theo dõi công việc và phản hồi mà không phải tạo tài khoản. Hệ thống kiểm tra mã truy cập để giới hạn dữ liệu trong lượt ở đó và thu hồi quyền khi nhân viên trả phòng. Lễ tân cũng có thể ghi yêu cầu thay khách đến quầy hoặc gọi điện. Tỷ lệ sử dụng QR cần được đo riêng vì khách có thể tiếp tục chọn các kênh quen thuộc.

**Cảnh báo khẩn được kiểm tra đầu tiên.** Nút khẩn và bộ từ khóa Việt–Anh nhận diện các dấu hiệu như cháy, khói, cấp cứu, ngộ độc hoặc té ngã. Khi khớp, hệ thống ưu tiên duy nhất nhãn khẩn, tạo cảnh báo đỏ và trả thông tin liên hệ lễ tân. Người trực phải xử lý theo phương án khẩn cấp tại cơ sở ngay khi nhận tin. Thao tác phê duyệt trên phần mềm không phải điều kiện để ứng cứu. Các nội dung khác trong cùng tin cần được rà lại sau khi đã xử lý tình huống khẩn.

Nhóm vận dụng nguyên tắc ReAct của Yao và cộng sự (2023) trong phạm vi công cụ cố định. Mỗi tác nhân nhận thông tin, thực hiện thao tác được phép và ghi lại kết quả quan sát để người dùng kiểm tra. Nhật ký hiển thị công cụ, nhãn, quy trình được chọn, trạng thái và quyết định của người dùng. Chỉ tác nhân tiếp nhận có thể gọi mô hình ngôn ngữ lớn (LLM). Hai tác nhân còn lại dựa vào dữ liệu nghiệp vụ và quy tắc xác định trước.

| Tác nhân | Cách xử lý đã triển khai | Điểm kiểm soát của con người |
| --- | --- | --- |
| 1. Tiếp nhận và hiểu yêu cầu | Lọc khẩn, nhận nút dịch vụ, phân tích câu theo danh mục, có thể bổ sung nhiều nhãn từ LLM. | Nội dung chưa rõ được đưa vào nhóm cần hỏi lại. Nhân viên kiểm tra nội dung khách gửi và các việc được đề xuất. |
| 2. Lập kế hoạch và phân công | Tra quy trình vận hành chuẩn (SOP) theo khách sạn, lấy bộ phận và thời hạn xử lý cam kết (SLA). Với việc được phép đề xuất, ưu tiên người đang trực, đúng bộ phận và có ít việc chưa đóng hơn. | Mỗi việc chờ người có thẩm quyền duyệt. Khi thiếu người trực, trưởng ca phải bố trí lại. Yêu cầu cấp 3 chuyển thẳng đến quản lý. |
| 3. Giám sát và xác nhận | Theo dõi hạn tính từ thời điểm tiếp nhận, nhắc lễ tân khi còn tối đa 5 phút, báo quản lý khi đến hạn, hỗ trợ đóng hoặc mở lại việc. | Nhân viên báo đã làm xong. Khách, lễ tân hoặc quản lý xác nhận kết quả hoặc yêu cầu làm lại. |

**Cơ chế dự phòng (Fallback).** Mặc định ứng dụng dùng quy tắc và nút dịch vụ. Khi cơ sở cho phép dùng LLM, lớp trung gian loại chuỗi chứa số, địa chỉ thư điện tử, liên kết và một số mẫu tên riêng, sau đó lọc theo vốn từ cho phép. Mô hình chỉ được trả về nhãn trong danh mục và độ tin cậy. Ngưỡng mặc định là 0,80. Nhãn hợp lệ có thể bổ sung vào kết quả cục bộ. Mô hình không được xóa một rủi ro mà quy tắc đã phát hiện. Khi thiếu khóa, mất kết nối, phản hồi sai cấu trúc hoặc độ tin cậy thấp, hệ thống dùng kết quả cục bộ và chuyển nội dung chưa rõ cho lễ tân.

### 2.6. Quyền quyết định và cách tính hạn xử lý

| Cấp | Tình huống và thời hạn trong SOP mẫu | Quyền quyết định |
| --- | --- | --- |
| 1. Dịch vụ thông thường | Nước uống 10 phút, khăn 15 phút, kiểm tra thiết bị 20 phút | Lễ tân hoặc quản lý xác nhận giao việc. Nhân viên bộ phận chỉ xử lý việc được giao. |
| 2. Cần xác minh | Trả phòng muộn 15 phút, nội dung chưa rõ 10 phút | Lễ tân hoặc quản lý kiểm tra chính sách, hỏi lại khách và quyết định. |
| 3. Nhạy cảm hoặc khẩn | Hoàn tiền, giảm giá, đổi phòng, bồi thường, thanh toán có mốc xem xét mẫu 10 phút. Tình huống khẩn có cảnh báo ngay. | Chỉ quản lý có quyền duyệt hoặc từ chối từng việc trong hệ thống. Mọi giao dịch và thay đổi phòng thực tế do người có thẩm quyền thực hiện bên ngoài. |

Các mốc trên là cấu hình mẫu do nhóm soạn, cần được trưởng ca và cố vấn rà soát. Cả ba tác nhân đều không có công cụ sửa giá, thu tiền, hoàn tiền hoặc đổi phòng thực tế. Khi một yêu cầu có nhiều nội dung, mức rủi ro cao nhất áp dụng cho **toàn bộ** các việc cùng yêu cầu. Ví dụ, nếu khách đồng thời xin khăn và yêu cầu hoàn tiền, cả hai việc đều chờ quản lý. Nhóm cần đo thêm thời gian chờ của việc thường trong trường hợp này.

**Tình huống phòng 302.** Với câu “Phòng 302 máy lạnh kêu to, cho mình thêm 2 khăn tắm”, hệ thống tạo một việc kiểm tra thiết bị cho kỹ thuật và một việc giao khăn cho buồng phòng. Giả sử tin đến lúc 14 giờ và SOP mẫu được giữ nguyên, hạn của hai việc lần lượt là 14 giờ 20 và 14 giờ 15. Nếu lễ tân duyệt lúc 14 giờ 05, buồng phòng còn 10 phút. Sau khi buồng phòng báo xong, khách vẫn có thể yêu cầu làm lại nếu nhận thiếu khăn.

Bộ lập lịch mặc định kiểm tra khoảng 15 giây một lần. Khi đang hiển thị, màn hình nhân viên truy vấn khoảng 15 giây một lần và cổng khách khoảng 5 giây một lần. Thời điểm tạo cảnh báo có thể sớm hơn lúc nhân viên nhìn thấy. Ứng dụng chưa tự gọi điện hoặc gửi tin nhắn. Khi công việc chuyển sang trạng thái nhân viên báo xong, bộ giám sát tạm ngừng nhắc hạn cho việc đó. Thời gian chờ khách xác nhận phải được theo dõi riêng để tránh đánh đồng báo xong với khách đã hài lòng.

## Phần 3. Định vị cạnh tranh và chiến lược sản phẩm

### 3.1. Phạm vi cạnh tranh

**HOSMIND AI không thay thế PMS lõi.** Câu hỏi mua hàng đối với chủ khách sạn là liệu bổ sung hai quy trình này có tiết kiệm đủ công và giảm đủ lỗi so với tiếp tục sử dụng bộ công cụ hiện có hay không. Khách hàng đầu tiên mà nhóm muốn tiếp cận là cơ sở có thể quyết định thử tại một quầy lễ tân, giữ nguyên hợp đồng PMS và đánh giá kết quả theo từng ca.

| Tiêu chí | Hệ thống phục vụ chuỗi lớn, ví dụ bối cảnh Vinpearl và dòng PMS OPERA | PMS phổ thông, ví dụ Cloudbeds, eZee, KiotViet | HOSMIND AI |
| --- | --- | --- | --- |
| Bài toán trọng tâm | Quản trị đồng nhất nhiều bộ phận hoặc cơ sở theo quy trình của chuỗi | Vận hành nghiệp vụ phòng và đặt phòng theo cấu hình từng cơ sở | Đối chiếu hộ chiếu và theo dõi yêu cầu từ lúc tiếp nhận đến xác nhận |
| Nguồn dữ liệu chính | Hệ thống nghiệp vụ do chuỗi lựa chọn và quản trị | PMS mà cơ sở đang sử dụng | Nhận bản trích xuất hoặc đơn nhập tại quầy. PMS giữ quyền quản lý tồn, giá và giao dịch. |
| Cách triển khai cần đánh giá | Quyền tích hợp, tiêu chuẩn của chuỗi, thẩm định tập trung | Phiên bản, gói đang thuê, tính năng sẵn có và phần mở rộng | Thử bằng CSV/XLSX, rà lỗi theo dòng, xác nhận nhập. Chưa cần tích hợp API hai chiều. |
| Nhận phòng và phục vụ khách | Khảo sát quy trình và các hệ thống đã tích hợp tại chuỗi | Kiểm tra OCR, giao việc, cảnh báo và chi phí mô-đun ở gói thực tế | MRZ có đối chiếu, QR Việt–Anh, tách việc, phân quyền, nhắc SLA |
| Tiêu chí ra quyết định | Phù hợp quản trị toàn hệ thống và yêu cầu tích hợp | Tổng chi phí sử dụng PMS cùng chức năng bổ sung | Giá trị tăng thêm trong mỗi ca sau khi trừ chi phí đối soát và thuê bao |

Đây là so sánh theo **nhóm nhu cầu mua và sử dụng** từ hồ sơ Vòng 1, tr. 8–9. Vinpearl là ví dụ về bối cảnh chuỗi, còn OPERA là tên một dòng phần mềm. Bảng không xác nhận quan hệ sử dụng giữa hai bên. Nhóm chưa kiểm toán tính năng, giá hay hợp đồng của từng nhà cung cấp. Việc một cơ sở đã có OCR hoặc bảng giao việc cần được kiểm tra trực tiếp trước khi đề xuất thử.

### 3.2. Khi nào giải pháp bổ sung có giá trị?

| Hiện trạng tại cơ sở | Đề xuất và tiêu chí quyết định |
| --- | --- |
| Có PMS, xuất được danh sách khách đến, còn nhập lại giấy tờ hoặc giao việc qua tin nhắn | Thử nhập một tệp đã khử định danh, đo thời gian đối soát và quan sát một ca bàn giao. Tiếp tục nếu lợi ích ròng có thể đo được. |
| PMS đã giải quyết tốt cả hai quy trình | So sánh chi phí tăng thêm với mô-đun sẵn có. Dừng chào bán nếu việc mở thêm màn hình làm tăng công hoặc không đem lại lợi ích rõ ràng. |
| Không xuất được tệp, thay đổi đơn liên tục hoặc cần đồng bộ tức thời | Ghi nhận chi phí nhập lại và yêu cầu tích hợp. Hoãn triển khai khi độ trễ của dữ liệu có thể khiến lễ tân xử lý sai. |
| Quy trình phụ thuộc phê duyệt tập trung toàn chuỗi | Để ngoài phạm vi tiếp cận ban đầu. Nhóm chưa có căn cứ để cam kết tích hợp và hỗ trợ ở quy mô chuỗi. |

### 3.3. Lộ trình tạo lợi thế có thể kiểm chứng

Ưu tiên trước mắt là giảm công đối soát. Với mỗi nguồn đặt phòng, nhóm xin mẫu tiêu đề trống hoặc dữ liệu giả lập, ghi tỷ lệ dòng hợp lệ lần đầu, số phút xử lý ngoại lệ và lỗi do danh sách cũ. Chỉ ưu tiên kết nối API khi nhiều cơ sở gặp cùng giới hạn, nhà cung cấp cho phép và chi phí phục vụ sau tích hợp phù hợp với giá thuê bao.

Ưu tiên tiếp theo là tích lũy hướng dẫn nghiệp vụ đã được người trực ca xác nhận, mẫu ánh xạ tệp và bộ câu Việt–Anh được phép sử dụng. Mỗi thay đổi quy tắc cần được so trên bộ kiểm thử giữ riêng. Giá trị cạnh tranh sẽ được đánh giá qua thời gian triển khai, tỷ lệ phải sửa đề xuất, tỷ lệ việc trễ, mức sử dụng sau thử và quyết định trả phí. Khả năng đọc ký tự hay gọi LLM riêng lẻ có thể được các nhà cung cấp khác triển khai.

## Phần 4. Kết quả hoàn thiện MVP và kiểm chứng thực nghiệm

### 4.1. Bằng chứng kỹ thuật từ Bước 2A và 2B

Nhóm phân biệt kiểm thử chức năng, đo thuật toán trên dữ liệu tổng hợp và đo tác động khi có nhân viên, khách lưu trú tham gia. Mỗi loại trả lời một câu hỏi riêng. Các kết quả dưới đây chốt theo bản mã nguồn và bằng chứng ngày 14/12/2026.

| Hạng mục | Kết quả ghi nhận | Phạm vi kết luận |
| --- | --- | --- |
| Backend 2A | 42 kiểm thử đạt. Lần chạy lại có một cảnh báo thư viện kiểm thử về khả năng tương thích trong tương lai. | Đã thử nhận phòng, kiểm tra MRZ, nhập lô, phân quyền, điều phối, mốc hạn và xuất kết quả trong môi trường tạm. |
| Bản dựng frontend 2B | Kiểm tra TypeScript và đóng gói ứng dụng bằng Vite thành công. | Xác nhận mã giao diện có thể biên dịch và đóng gói. |
| Tích hợp web và API | 3 kiểm thử đạt trong lượt kiểm tra Bước 2B. Lượt đối chiếu sau đó bị chặn quyền mở cổng cục bộ trước khi chạy ca thử. | Đối chiếu hợp đồng OpenAPI qua Vite, nhập tệp mẫu và xuất kết quả, nhận phòng, thời hạn, tạo yêu cầu và thu hồi quyền QR khi trả phòng. |
| Thao tác trên web | Đã kiểm tra thủ công bốn màn hình bằng dữ liệu giả lập. Có 4 kịch bản tự động hóa trình duyệt. Môi trường kiểm tra hạn chế khởi chạy Chromium nên chưa ghi nhận 4 ca này đạt tự động. | Có thể trình diễn luồng nghiệp vụ chính. Cần chạy lại bộ trình duyệt đầy đủ trước khi bàn giao bản triển khai tại cơ sở. |

Trong lượt thao tác thủ công, luồng mẫu `WEB-302` cho thấy L và C được tô trong số hộ chiếu, sau xác nhận xuất hiện đồng hồ 12 giờ. Cổng khách cho phép đổi ngôn ngữ và gửi yêu cầu. Bảng điều phối ghi nhận việc tách máy lạnh và khăn, chặn lễ tân duyệt yêu cầu cấp 3 và cho phép quản lý xử lý quyết định nội bộ. Màn hình đo chạy được hai bộ mẫu. Mốc SLA trong kiểm thử tự động được điều khiển trong cơ sở dữ liệu tạm. Các phản hồi LLM hợp lệ và lỗi mạng trong kiểm thử được mô phỏng.

### 4.2. Kết quả đo có thể đối chiếu

**Từ phép thử số kiểm tra đến nhận dạng ảnh.** Hồ sơ Vòng 1, tr. 6, ghi nhận bộ mô phỏng với hạt giống 2026 phát hiện 92,08% lỗi thay một ký tự bất kỳ ở số hộ chiếu trong 20.000 lần thử, nhưng chỉ phát hiện 0/14.042 trường hợp nhầm G với 6. Thay một chữ số bằng chữ số khác ở trường ngày được phát hiện trong 100% của 20.000 lần thử tương ứng. Đối tượng thử lúc đó là chuỗi có lỗi do nhóm chủ động tạo. Vòng 2 đo thêm toàn bộ quá trình đọc từ ảnh đến dữ liệu trước khi nhân viên sửa.

**Hai lượt đo trên dữ liệu giả lập ngày 14/12/2026** có nhãn nguồn `synthetic_demo`. Đơn vị thời gian là mili giây trên mỗi mẫu, đo tại máy chủ.

| Phép đo | Đúng hoàn toàn | Sai | Trung bình | Phân vị 95 (P95) |
| --- | --- | --- | --- | --- |
| OCR MRZ, khớp đủ sáu trường | 2/3 ảnh (66,67%) | 1/3 ảnh | 196,878 ms | 247,891 ms |
| Phân loại yêu cầu, khớp toàn bộ tập nhãn | 12/12 câu (100%) | 0/12 câu | 0,196 ms | 2,080 ms |

| Ảnh tổng hợp | Số lượt đọc | Hai dòng thô đúng ngay lượt đầu | Bốn số kiểm tra đạt | Kết quả sáu trường trước khi sửa |
| --- | --- | --- | --- | --- |
| 01 | 1 | Có | Có | Đúng đủ sáu trường |
| 02 | 2 | Không | Có | Đúng đủ sáu trường sau khi máy đọc lại |
| 03 | 2 | Không | Không | Sai quốc tịch và ngày sinh |

Cả ba ảnh đều đọc được. Họ tên, số hộ chiếu, giới tính và ngày hết hạn đúng ở 3/3 ảnh. Ngày sinh và quốc tịch đúng ở 2/3 ảnh. Chỉ 1/3 ảnh có hai dòng thô trùng tuyệt đối ngay lần đọc đầu. Sai số của ảnh 03 cho thấy cần kiểm tra cả các trường ngoài số hộ chiếu. Ba ảnh chưa đủ để ước lượng độ chính xác theo loại máy, ánh sáng hoặc góc chụp.

Trong 12 câu, 10 câu được xử lý khi chưa cấu hình khóa dịch vụ (`no_key`), hai câu qua bộ lọc khẩn (`emergency`). Cả hai câu khẩn đều được nhận diện. Lượt này không gọi LLM bên ngoài. Kết quả 12/12 chỉ phản ánh độ khớp với bộ câu đi kèm. Để biết LLM có làm tăng độ chính xác đủ bù thêm chi phí và thời gian chờ hay không, cần so hai chế độ trên cùng bộ câu độc lập ở mục 4.6.

Độ trễ được đo bằng đồng hồ đơn điệu của máy chủ, bao gồm nạp mô hình khi phát sinh và lượt đọc lại. Phép đo loại trừ thời gian tải tệp, chuẩn bị nhãn, ghi cơ sở dữ liệu và thao tác của nhân viên. P95 là phần tử thứ `làm tròn lên(0,95 × n)` sau khi sắp tăng, đếm từ 1. Với hai bộ nhỏ này, P95 chính là giá trị lớn nhất. Khi gộp lô phải tính lại từ từng dòng, tránh lấy trung bình các P95.

### 4.3. Minh chứng giao diện của bốn phân hệ

> **[CHÈN ẢNH 4.1 · LỄ TÂN VÀ CHECK-IN]**  
> Dùng đơn giả lập WEB-302. Ghép hai trạng thái trước và sau xác nhận để thấy ký tự L, C được tô, bốn phép kiểm tra, phần ảnh xem trước đã biến mất, đồng hồ và nút xuất dữ liệu.

*Hình 4.1. Nhân viên đối chiếu hộ chiếu và chuyển sang theo dõi khai báo sau khi xác nhận.*

> **[CHÈN ẢNH 4.2 · CỔNG KHÁCH QR]**  
> Chụp màn hình điện thoại với lựa chọn Việt–Anh, nút nhanh và câu yêu cầu về máy lạnh cùng khăn tắm. Che mã QR, địa chỉ chứa mã truy cập và thông tin nhận dạng.

*Hình 4.2. Khách gửi một tin nhắn có hai nhu cầu trong cùng lượt lưu trú.*

> **[CHÈN ẢNH 4.3 · ĐIỀU PHỐI VÀ SLA]**  
> Chụp hai việc tương ứng với Hình 4.2, nhật ký công cụ, bộ phận, thời hạn và một yêu cầu hoàn tiền riêng đang chờ quản lý duyệt.

*Hình 4.3. Lễ tân theo dõi từng việc và quản lý xem xét yêu cầu cấp 3.*

> **[CHÈN ẢNH 4.4 · BẢNG ĐO LƯỜNG]**  
> Hiển thị tên bộ mẫu giả lập, số mẫu đúng và sai, độ trễ cùng lựa chọn xuất CSV/JSON. Khi dùng lượt chạy khác, ghi ngày và mã lượt của ảnh để đối chiếu.

*Hình 4.4. Kết quả kiểm tra trên bộ giả lập có nhãn nguồn và có thể xuất để rà soát.*

### 4.4. Kế hoạch phỏng vấn 8–10 khách sạn độc lập

Đơn vị khảo sát là một cơ sở riêng biệt. Hai người trả lời tại cùng khách sạn cung cấp hai góc nhìn nhưng chỉ được tính một cơ sở. Nhóm dự kiến tiếp cận cả ba dải quy mô phòng trong bảng giá, ưu tiên người trực tiếp nhận phòng, trưởng ca và người có quyền mua. Mỗi cuộc trao đổi ghi mã cơ sở, ngày, vai trò, quy mô, phạm vi đồng ý và tình huống gần nhất có thể mô tả. Chỉ sử dụng trích dẫn khi được cho phép.

Phỏng vấn bắt đầu bằng một lượt khách có hộ chiếu và một yêu cầu nhiều việc đã xảy ra. Người phỏng vấn hỏi cách xuất danh sách, ai soát dữ liệu, ai nhận bàn giao và khi nào quản lý phải duyệt. Hỏi ngân sách mở và đơn vị thanh toán trước khi đưa ba gói đề xuất để giảm ảnh hưởng của giá gợi ý. Ghi riêng ý định dùng thử, ý định mua và thỏa thuận đã ký. Với từng câu, công bố số cơ sở có câu trả lời hợp lệ và số bỏ trống.

| Chỉ tiêu tổng hợp | Cách ghi kết quả | Kết quả khảo sát |
| --- | --- | --- |
| Phạm vi thực thu | Số cơ sở duy nhất, số người, dải phòng và vai trò | [CHỜ ĐIỀN SỐ LIỆU THỰC TẾ CỦA NHÓM] |
| Phần mềm và khả năng xuất dữ liệu | Số cơ sở dùng PMS, xuất CSV, XLSX hoặc chưa xuất được. Ghi rõ trường còn thiếu. | [CHỜ ĐIỀN SỐ LIỆU THỰC TẾ CỦA NHÓM] |
| Trở ngại khi nhận khách | Số cơ sở phải nhập lại thông tin, bước thường phát sinh lỗi và ví dụ đã ẩn danh | [CHỜ ĐIỀN SỐ LIỆU THỰC TẾ CỦA NHÓM] |
| Yêu cầu phòng và bàn giao | Kênh tiếp nhận, số cơ sở từng gặp trễ hoặc sót việc trong khoảng hồi cứu đã thống nhất | [CHỜ ĐIỀN SỐ LIỆU THỰC TẾ CỦA NHÓM] |
| Quyền xử lý | Người duyệt đổi phòng hoặc hoàn tiền, người trực khẩn cấp và kênh liên hệ thay thế | [CHỜ ĐIỀN SỐ LIỆU THỰC TẾ CỦA NHÓM] |
| Mức sẵn lòng chi trả | Trung vị, khoảng giá theo đồng/cơ sở/tháng, số người có quyền mua trả lời và lý do từ chối | [CHỜ ĐIỀN SỐ LIỆU THỰC TẾ CỦA NHÓM] |
| Mức cam kết | Số cơ sở quan tâm, đồng ý thử bằng văn bản, đề nghị báo giá và trả tiền thực tế, ghi riêng từng bước | [CHỜ ĐIỀN SỐ LIỆU THỰC TẾ CỦA NHÓM] |

Đây là mẫu chọn có chủ đích để phát hiện vấn đề và sàng lọc đối tác thử nghiệm. Không suy rộng tỷ lệ của mẫu cho mọi khách sạn tại TP. Hồ Chí Minh. Nếu chưa đủ 8 cơ sở khi chốt kỳ, báo cáo số đã tiếp cận và phần còn thiếu.

### 4.5. Kiểm thử OCR trên 50 ảnh hộ chiếu

Nhóm dự kiến đánh giá 50 ảnh TD3 có căn cứ xử lý hợp lệ. Dùng mã mẫu thay tên người, ghi điều kiện chụp trước khi xem đầu ra, phân biệt ánh sáng đều, lóa, nghiêng và mờ. Nếu có nhiều lần chụp của cùng một giấy tờ, ghi số giấy tờ độc lập và không để ảnh cùng giấy tờ xuất hiện ở cả nhóm điều chỉnh thuật toán và nhóm đánh giá. Kho giữ ảnh và hai dòng chuẩn tách khỏi thư mục nộp bài.

Hai người đọc độc lập từng ảnh, đối chiếu hai dòng và thống nhất đáp án chuẩn trước khi chạy. Mọi ảnh đủ điều kiện đã đưa vào tập đo đều nằm trong mẫu số, kể cả ảnh phần mềm không đọc được. Ảnh không thể xác lập đáp án chuẩn phải được ghi lý do loại trước phép thử. Lưu kết quả ban đầu trước khi cho nhân viên sửa, sau đó đo riêng số lần sửa và thời gian xác nhận.

| Chỉ tiêu trên ảnh thật | Cách tính | Kết quả |
| --- | --- | --- |
| Cỡ mẫu và điều kiện chụp | Số ảnh thu được, loại trước đo, đưa vào đo, số giấy tờ riêng và phân bố điều kiện | [CHỜ ĐIỀN SỐ LIỆU THỰC TẾ CỦA NHÓM] |
| Không đọc được | Số ảnh không trả kết quả / tổng ảnh đo | [CHỜ ĐIỀN SỐ LIỆU THỰC TẾ CỦA NHÓM] |
| Khớp hai dòng thô | Số ảnh khớp tuyệt đối hai dòng ngay lượt đầu / tổng ảnh đo | [CHỜ ĐIỀN SỐ LIỆU THỰC TẾ CỦA NHÓM] |
| Đúng cả hồ sơ trước sửa | Số ảnh đúng cả sáu trường sau bước đọc máy / tổng ảnh đo | [CHỜ ĐIỀN SỐ LIỆU THỰC TẾ CỦA NHÓM] |
| Đúng từng trường | Sáu tỷ lệ riêng cho họ tên, số hộ chiếu, quốc tịch, ngày sinh, giới tính và ngày hết hạn, cùng mẫu số tổng ảnh đo | [CHỜ ĐIỀN SỐ LIỆU THỰC TẾ CỦA NHÓM] |
| Lỗi lọt qua kiểm tra | Số ảnh đạt bốn phép kiểm tra nhưng vẫn sai ít nhất một trường / số ảnh đạt bốn phép kiểm tra. Ghi riêng cặp G/6 nếu có. | [CHỜ ĐIỀN SỐ LIỆU THỰC TẾ CỦA NHÓM] |
| Độ trễ nhận dạng | Trung bình và P95 theo ms/ảnh, tách ghi chú lần nạp mô hình đầu tiên | [CHỜ ĐIỀN SỐ LIỆU THỰC TẾ CỦA NHÓM] |
| Can thiệp của nhân viên | Số hồ sơ cần sửa hoặc nhập lại / số hồ sơ thử tại quầy, kèm số giây đối chiếu | [CHỜ ĐIỀN SỐ LIỆU THỰC TẾ CỦA NHÓM] |

### 4.6. Kiểm thử phân loại trên 200 câu yêu cầu

Tập đánh giá dự kiến gồm 200 câu Việt–Anh đã loại dữ liệu nhận dạng, tách khỏi tập dùng viết quy tắc và 12 ví dụ trình diễn. Ghi nguồn, ngôn ngữ và loại câu, bao gồm câu đơn, câu gộp, câu chưa rõ, tình huống nhạy cảm, câu khẩn và câu dễ báo khẩn nhầm. Nếu cần bổ sung tình huống mô phỏng hiếm để kiểm tra an toàn, báo cáo thành bộ riêng. Nhóm không tính các câu bổ sung đó vào số yêu cầu thực nhận.

Hai người gán nhãn độc lập theo cùng phiên bản danh mục. Giữ đủ nhãn cho câu gộp thông thường, ưu tiên duy nhất nhãn `emergency` khi có tình huống khẩn và dùng `other` khi thiếu thông tin. Giải quyết bất đồng trước khi xem dự đoán. Chạy cùng thứ tự mẫu ở chế độ cục bộ và chế độ có LLM khi được phép. Với lượt có cấu hình LLM, ghi rõ số câu thực sự gọi được mô hình và số câu phải dùng dự phòng.

| Chỉ tiêu | Quy tắc báo cáo cho từng chế độ | Kết quả |
| --- | --- | --- |
| Thành phần tập đo | Số câu đủ điều kiện, Việt/Anh, đơn/gộp, khẩn, cấp 3 và số câu hai người gán nhãn khác nhau ban đầu | [CHỜ ĐIỀN SỐ LIỆU THỰC TẾ CỦA NHÓM] |
| Phân loại đúng toàn bộ | Số câu khớp chính xác tập nhãn chuẩn / tổng câu. Thiếu hoặc thừa một nhãn đều tính sai. | [CHỜ ĐIỀN SỐ LIỆU THỰC TẾ CỦA NHÓM] |
| Tách yêu cầu gộp | Số câu gộp đúng đủ nhãn / tổng câu gộp, kèm các cặp thường bị sót | [CHỜ ĐIỀN SỐ LIỆU THỰC TẾ CỦA NHÓM] |
| Nhận diện khẩn | Số câu khẩn phát hiện đúng / tổng câu khẩn thật. Báo riêng số bỏ sót và số báo khẩn nhầm. | [CHỜ ĐIỀN SỐ LIỆU THỰC TẾ CỦA NHÓM] |
| Bảo vệ quyết định cấp 3 | Số câu nhạy cảm nhận đúng rủi ro / tổng câu nhạy cảm. Kiểm tra riêng quyền duyệt trên luồng tạo việc. | [CHỜ ĐIỀN SỐ LIỆU THỰC TẾ CỦA NHÓM] |
| Hoạt động của LLM và dự phòng | Số câu theo chế độ xử lý, tỷ lệ phải dự phòng và lý do | [CHỜ ĐIỀN SỐ LIỆU THỰC TẾ CỦA NHÓM] |
| Độ trễ và chi phí | Trung bình và P95 theo ms/câu, tổng chi phí gọi dịch vụ và chi phí phân bổ trên mỗi câu | [CHỜ ĐIỀN SỐ LIỆU THỰC TẾ CỦA NHÓM] |
| Sửa đề xuất tại quầy | Số yêu cầu phải chỉnh thủ công / số yêu cầu được nhân viên rà soát, phân theo nguyên nhân | [CHỜ ĐIỀN SỐ LIỆU THỰC TẾ CỦA NHÓM] |

### 4.7. Đo tác động tại 1–2 khách sạn

Sau khi có văn bản đồng ý, nhóm đề xuất thử song song trong 4–8 tuần. Mỗi khách sạn có kỳ ghi nhận quy trình hiện tại và kỳ dùng HOSMIND. Ghép các ca tương đồng về ngày trong tuần, lượng khách đến, số nhân viên và loại giấy tờ. Ghi rõ thời gian làm quen, các sự cố và thay đổi chính sách. Nếu hai kỳ chênh lệch đáng kể về tải công việc, trình bày theo từng ca và từng cơ sở thay vì gộp thành một tỷ lệ.

| Chỉ số tại cơ sở | Trước khi dùng | Trong khi dùng |
| --- | --- | --- |
| Số ca, lượt nhận phòng bằng hộ chiếu và yêu cầu đủ thời gian theo dõi | [CHỜ ĐIỀN SỐ LIỆU THỰC TẾ CỦA NHÓM] | [CHỜ ĐIỀN SỐ LIỆU THỰC TẾ CỦA NHÓM] |
| Trung vị giây từ nhận giấy tờ đến đối chiếu xong | [CHỜ ĐIỀN SỐ LIỆU THỰC TẾ CỦA NHÓM] | [CHỜ ĐIỀN SỐ LIỆU THỰC TẾ CỦA NHÓM] |
| Tổng thời gian tại quầy và công chuẩn bị, đối soát danh sách phân bổ trên một lượt | [CHỜ ĐIỀN SỐ LIỆU THỰC TẾ CỦA NHÓM] | [CHỜ ĐIỀN SỐ LIỆU THỰC TẾ CỦA NHÓM] |
| Số hồ sơ nhập sai còn lại sau khi nhân viên đã xác nhận / số hồ sơ được kiểm lại | [CHỜ ĐIỀN SỐ LIỆU THỰC TẾ CỦA NHÓM] | [CHỜ ĐIỀN SỐ LIỆU THỰC TẾ CỦA NHÓM] |
| Trung vị giây từ tiếp nhận đến quyết định giao việc | [CHỜ ĐIỀN SỐ LIỆU THỰC TẾ CỦA NHÓM] | [CHỜ ĐIỀN SỐ LIỆU THỰC TẾ CỦA NHÓM] |
| Số việc trễ / số việc đã đến hạn | [CHỜ ĐIỀN SỐ LIỆU THỰC TẾ CỦA NHÓM] | [CHỜ ĐIỀN SỐ LIỆU THỰC TẾ CỦA NHÓM] |
| Số yêu cầu có việc trễ hoặc bỏ sót trên 100 yêu cầu | [CHỜ ĐIỀN SỐ LIỆU THỰC TẾ CỦA NHÓM] | [CHỜ ĐIỀN SỐ LIỆU THỰC TẾ CỦA NHÓM] |
| Số việc phải làm lại và thời gian từ khi báo xong đến khi xác nhận | [CHỜ ĐIỀN SỐ LIỆU THỰC TẾ CỦA NHÓM] | [CHỜ ĐIỀN SỐ LIỆU THỰC TẾ CỦA NHÓM] |

**Quy tắc đếm.** Trưởng ca lập sổ đối chiếu độc lập, ghi mã yêu cầu đến qua QR, điện thoại hoặc trực tiếp, loại tin nhắc trùng và tách các nhu cầu thành việc. Dùng cùng một thời hạn quy ước cho mỗi loại việc ở hai kỳ. Việc trễ là việc chưa được báo xong khi tới hạn hoặc được báo xong sau hạn. Việc bỏ sót là nhu cầu hợp lệ có trong sổ nhưng không có người tiếp nhận xử lý khi đối soát đến hạn. Khi đủ thời gian theo dõi tất cả các việc trong một yêu cầu, chỉ đếm yêu cầu đó một lần nếu có ít nhất một việc trễ hoặc bị bỏ sót. Ghi riêng các trường hợp khách hủy và lý do loại.

**Quy tắc so sánh.** Mức giảm tương đối bằng `(chỉ số trước − chỉ số trong thử) / chỉ số trước × 100%`. Nếu chỉ số trước bằng 0, báo chênh lệch tuyệt đối và không kết luận tỷ lệ giảm. Khi một nhóm không có mẫu, ghi rõ không tính được sau khi chốt dữ liệu. Chỉ đối chiếu mục tiêu 30% và 20% khi đủ mẫu số và có thể so sánh hai kỳ. Các thay đổi quan sát được ở 1–2 khách sạn chưa đủ để khẳng định quan hệ nhân quả cho toàn thị trường.

**Quản lý bằng chứng.** Mỗi lượt đo lưu mã lượt, ngày, phiên bản phần mềm, máy chạy, cấu hình, mã tập dữ liệu và người kiểm tra. Tệp tải lên mang nhãn `uploaded_unverified` cho đến khi nhóm xác minh nguồn và quyền sử dụng. Hệ thống xuất số liệu cấp mẫu và tổng hợp. Thời gian tại quầy, ghi nhận bỏ sót, chi phí và phản hồi của khách cần bổ sung từ biên bản độc lập. Chỉ thay nhãn chờ khi đã đối chiếu được số liệu với bằng chứng gốc.

## Phần 5. Mô hình kinh doanh, chiến lược giá và dự phóng tài chính

### 5.1. Người trả tiền và cách tiếp cận thị trường

HOSMIND AI dự kiến cung cấp phần mềm theo thuê bao tháng cho từng cơ sở. Chủ khách sạn hoặc quản lý có thẩm quyền quyết định mua. Khách lưu trú sử dụng cổng QR trong thời gian ở mà không trả phí cho HOSMIND. Doanh thu cơ sở chỉ gồm tiền thuê bao. Hỗ trợ tùy chỉnh SOP chuyên sâu hoặc tích hợp theo yêu cầu có thể được báo giá riêng sau khi xác định khối lượng công việc. Dự phóng dưới đây chưa ghi nhận nguồn thu này.

Quy trình tiếp cận bắt đầu bằng giới thiệu qua mạng lưới nhà trường, cộng đồng chủ khách sạn hoặc cơ sở giới thiệu. Nhóm trình diễn tại quầy với tệp giả lập có cấu trúc gần với tệp của khách sạn, cùng quản lý xác định một chỉ tiêu cần cải thiện rồi thống nhất thời hạn dùng thử. Cuối kỳ, hai bên đối chiếu kết quả và chi phí trước khi đề nghị thuê bao. Chỉ công bố trường hợp triển khai khi cơ sở đồng ý với nội dung đã ẩn danh.

Để đánh giá hiệu quả kênh bán, nhóm theo dõi số cơ sở được liên hệ, số buổi trình diễn, số cơ sở bắt đầu thử, số phát sinh kỳ thanh toán đầu tiên và số gia hạn. Cần lưu ngày chuyển bước và công bán hàng của cả những trường hợp từ chối. Một buổi trình diễn hoặc một lời hứa dùng thử chưa tạo ra doanh thu.

### 5.2. Ba gói giá đề xuất

Hồ sơ Vòng 1, tr. 17–18, dùng ví dụ 100.000 đồng/phòng/tháng, tương ứng 2 triệu đồng cho cơ sở 20 phòng. Vòng 2 đề xuất tính theo dải phòng để chủ cơ sở biết trước khoản phải trả hằng tháng. Theo cách này, khách sạn 20 phòng thuộc gói 1,5 triệu đồng. Mốc bình quân 2 triệu đồng của mô hình mới phụ thuộc vào cơ cấu khách hàng. Ba giá dưới đây là **mức chào thử để kiểm chứng**, chưa có bằng chứng khách sạn chấp nhận mua.

| Gói | Quy mô | Giá đề xuất mỗi cơ sở/tháng | Công hỗ trợ dự toán mỗi tháng | Biến phí mỗi tháng | Phần đóng góp mỗi tháng |
| --- | --- | ---: | ---: | ---: | ---: |
| Gọn | 15–20 phòng | 1.500.000 đ | 1 giờ | 200.000 đ | 1.300.000 đ |
| Tiêu chuẩn | 21–30 phòng | 2.000.000 đ | 1,5 giờ | 300.000 đ | 1.700.000 đ |
| Mở rộng | 31–40 phòng | 2.500.000 đ | 2 giờ | 400.000 đ | 2.100.000 đ |

Cả ba gói sử dụng hai luồng nghiệp vụ chính, nhập tệp, kiểm tra MRZ, phân quyền, duyệt cấp 3 và cảnh báo. Giờ hỗ trợ là định mức dùng để tính chi phí nội bộ. Trước khi ký hợp đồng, nhóm cần kiểm tra nhu cầu hỗ trợ ngoài giờ và làm rõ phạm vi dịch vụ. Các biện pháp bảo vệ dữ liệu được áp dụng cho cả ba gói.

**Cách kiểm tra giá trị cho khách sạn.** Tính số giờ công ròng mỗi tháng từ tổng phút giảm được khi tiếp nhận hộ chiếu và điều phối, trừ công xuất tệp, đối soát, nhập lại và đào tạo phân bổ. Nhân số giờ ròng với chi phí nhân công theo giờ do cơ sở cung cấp, cộng chi phí xử lý lại tránh được nếu có chứng từ và chưa tính vào giờ công. So sánh giá trị này với phí thuê bao và chi phí khác khi dùng thêm phần mềm. Thời gian rảnh để phục vụ khách tốt hơn chỉ được quy thành tiền tiết kiệm thực chi khi cơ sở có căn cứ về chi phí đã giảm.

### 5.3. Cơ sở lập chi phí

Từ đây đến hết Phần 5, đơn vị tiền là **triệu đồng** nếu không ghi khác. Các khoản là giả định lập ngân sách cho 12 tháng kinh doanh đầu tiên. Nhóm giữ mức tham chiếu 8 triệu đồng/tháng của hồ sơ cũ cho hạ tầng và dịch vụ chung, phân bổ lại các khoản bên trong, tách chi phí thu hút khách hàng và bổ sung tiền công. Mức 100.000 đồng/giờ là đơn giá kế hoạch để tính đủ công việc của nhóm, cần điều chỉnh theo chi phí thực tế khi ký hợp đồng lao động hoặc dịch vụ.

| Khoản cố định hằng tháng | Cơ sở tính | Số tiền |
| --- | --- | ---: |
| Hạ tầng nền | Máy chủ, lưu trữ được phép sao lưu và giám sát | 3,0 |
| Công cụ chung | Công cụ phát triển, kiểm thử và vận hành | 1,0 |
| Tư vấn pháp lý và bảo vệ dữ liệu | Ngân sách dự kiến cho rà soát hồ sơ và quy trình | 2,0 |
| Cố vấn nghiệp vụ lưu trú | Dự toán phản biện SOP, huấn luyện và rà soát ca thử | 2,0 |
| Kỹ thuật máy chủ, OCR và phân loại | 3 thành viên × 20 giờ × 0,1 | 6,0 |
| Giao diện và kiểm thử | 1 thành viên × 20 giờ × 0,1 | 2,0 |
| Nghiệp vụ và vận hành chung | 1 thành viên × 20 giờ × 0,1 | 2,0 |
| **Tổng cố định** | **8,0 chi phí chung và 10,0 tiền công nhóm** | **18,0** |

| Khoản phụ thuộc quy mô | Cách tính theo cơ sở | Chi phí |
| --- | --- | ---: |
| Công nghệ theo mức dùng | Tài nguyên xử lý tăng thêm và ngân sách gọi LLM nếu bật, lần lượt theo ba gói | 0,10 / 0,15 / 0,20 mỗi tháng |
| Nhân sự hỗ trợ định kỳ | 1 / 1,5 / 2 giờ hỗ trợ riêng cho từng cơ sở × 0,1 | 0,10 / 0,15 / 0,20 mỗi tháng |
| Tìm kiếm khách hàng | Đi lại, tiếp cận, tài liệu, trình diễn và dùng thử trước bán phân bổ cho mỗi cơ sở trả phí mới | 0,60 một lần |
| Nhân sự bán hàng | 6 giờ tiếp cận, trình diễn và theo dõi, đã phân bổ công cho cả cơ hội không thành công | 0,60 một lần |
| Nhân sự triển khai sau bán | 6 giờ kiểm tra tệp, cấu hình, rà soát SOP và hướng dẫn ca trực × 0,1 | 0,60 một lần |

**Chi phí thu hút một khách hàng trả phí (CAC)** bằng tổng chi tiếp cận, thử trước bán và tiền công bán hàng chia cho số cơ sở mới trả phí cùng nhóm cơ hội. Giả định CAC bằng 0,60 + 0,60 = **1,20 triệu đồng/cơ sở**. Chi phí triển khai sau bán là 0,60 triệu đồng, tính riêng để nhận diện trường hợp cấu hình quá tốn công. Mỗi cơ sở mới làm phát sinh 1,80 triệu đồng một lần. Nếu chưa có cơ sở trả phí, ghi tổng chi đã bỏ ra và để CAC ở trạng thái chưa tính được.

Giờ hỗ trợ, bán hàng và bàn giao tính ngoài 100 giờ vận hành cố định. Mỗi giờ chỉ ghi một nhóm công việc. Khi vận hành, cần lấy nhật ký hỗ trợ, hóa đơn tài nguyên và lượng sử dụng dịch vụ để thay dự toán. Phí LLM được tính từ lượng đơn vị văn bản đầu vào và đầu ra nhân với đơn giá tương ứng của nhà cung cấp. Lượt đo cục bộ ở Phần 4 không đủ để xác định chi phí đó.

### 5.4. Dự phóng dòng tiền 12 tháng

Kịch bản cơ sở bắt đầu từ tháng đầu tiên có doanh thu, không gắn với thời gian diễn ra cuộc thi. Mỗi tháng có hai cơ sở mới trả phí từ đầu tháng. Tháng lẻ thêm một gói Gọn và một gói Mở rộng, tháng chẵn thêm hai gói Tiêu chuẩn. Mỗi cặp mang lại đúng 4,0 doanh thu và 0,6 biến phí hằng tháng. Giả sử chưa có khách rời dịch vụ, không có công nợ và thu đủ phí trong tháng. CAC và chi triển khai được ghi vào tháng có khách mới. Nếu chi tiếp cận phát sinh sớm hơn hoặc khách thanh toán chậm, nhu cầu tiền mặt sẽ cao hơn.

Gọi `N` là số cơ sở trả phí trong tháng và `M` là số cơ sở mới trả phí tháng đó. Với cơ cấu gói trên, **dòng tiền ròng tháng = 2,0 × N − 0,30 × N − 18,0 − 1,20 × M − 0,60 × M**. Cột biến phí gồm công nghệ và nhân sự hỗ trợ theo tháng. Cột cố định gồm tiền công nhóm và chi phí chung. Số lũy kế tính từ 0, trước khi tính vốn góp hoặc vay.

| Tháng | Cơ sở | Thu | Biến phí | Cố định | CAC | Triển khai | Ròng | Lũy kế |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 1 | 2 | 4,0 | 0,6 | 18,0 | 2,4 | 1,2 | −18,2 | −18,2 |
| 2 | 4 | 8,0 | 1,2 | 18,0 | 2,4 | 1,2 | −14,8 | −33,0 |
| 3 | 6 | 12,0 | 1,8 | 18,0 | 2,4 | 1,2 | −11,4 | −44,4 |
| 4 | 8 | 16,0 | 2,4 | 18,0 | 2,4 | 1,2 | −8,0 | −52,4 |
| 5 | 10 | 20,0 | 3,0 | 18,0 | 2,4 | 1,2 | −4,6 | −57,0 |
| 6 | 12 | 24,0 | 3,6 | 18,0 | 2,4 | 1,2 | −1,2 | −58,2 |
| 7 | 14 | 28,0 | 4,2 | 18,0 | 2,4 | 1,2 | 2,2 | −56,0 |
| 8 | 16 | 32,0 | 4,8 | 18,0 | 2,4 | 1,2 | 5,6 | −50,4 |
| 9 | 18 | 36,0 | 5,4 | 18,0 | 2,4 | 1,2 | 9,0 | −41,4 |
| 10 | 20 | 40,0 | 6,0 | 18,0 | 2,4 | 1,2 | 12,4 | −29,0 |
| 11 | 22 | 44,0 | 6,6 | 18,0 | 2,4 | 1,2 | 15,8 | −13,2 |
| 12 | 24 | 48,0 | 7,2 | 18,0 | 2,4 | 1,2 | 19,2 | 6,0 |
| **Năm** | **24 cuối kỳ** | **312,0** | **46,8** | **216,0** | **28,8** | **14,4** | **6,0** | **6,0** |

Tổng cộng có 156 tháng thuê bao của các cơ sở trong năm. Trong 46,8 biến phí, 23,4 dành cho công nghệ và 23,4 cho nhân sự hỗ trợ. Tổng tiền công của nhóm gồm 120,0 cố định, 23,4 hỗ trợ, 14,4 bán hàng và 14,4 triển khai, bằng **172,2 triệu đồng**. Các khoản này đã có trong bảng dòng tiền. Ngân sách chuyên gia bên ngoài nằm ở chi phí chung.

Đây là mô hình dòng tiền vận hành giản lược trước thuế, chưa tính thuế giá trị gia tăng, thuế thu nhập, đầu tư ban đầu, chi phí phát triển trước khi bán, dòng tiền tài trợ và nghĩa vụ lao động phát sinh theo hình thức tuyển dụng thực tế. Kết quả lũy kế cuối năm chỉ phản ánh phạm vi đã tính. Nhóm cần lập lại ngân sách theo báo giá, hình thức pháp nhân và kỳ thu tiền trước khi cam kết thương mại.

### 5.5. Điểm hòa vốn, vốn lưu động và năng lực phục vụ

- **Duy trì số khách hiện có.** Với phần đóng góp bình quân 1,70 triệu đồng/cơ sở/tháng và chưa phát sinh khách mới, cần làm tròn lên `18 / 1,70`, tương ứng 11 cơ sở trả phí.
- **Trong tháng có hai cơ sở mới.** Cộng 2,4 CAC và 1,2 triển khai vào chi phí cố định. Ngưỡng hòa vốn là làm tròn lên `21,6 / 1,70`, tương ứng 13 cơ sở với cơ cấu giá bình quân đã nêu. Kịch bản tăng theo cặp đạt 14 cơ sở ở tháng 7, tạo dòng tiền tháng dương 2,2 triệu đồng.
- **Bù phần âm lũy kế.** Khoản thiếu hụt lớn nhất ở cuối tháng 6 là 58,2 triệu đồng. Lũy kế trở lại dương trong tháng 12. Nếu cộng dự phòng minh họa 10%, nhu cầu vốn lưu động theo số dư cuối tháng là 64,02 triệu đồng. Chưa có cam kết cấp vốn cho khoản này.
- **Sức phục vụ.** Ở tháng 12, 24 cơ sở cần 36 giờ hỗ trợ, 12 giờ bán hàng và 12 giờ triển khai ngoài 100 giờ cố định. Tổng 160 giờ/tháng tương đương bình quân 32 giờ cho mỗi thành viên nếu chia đều. Nhóm cần đối chiếu lịch học, chênh lệch kỹ năng và nhu cầu trực ngoài giờ trước khi nhận thêm khách hàng.

Mốc khoảng 5 khách sạn trong hồ sơ Vòng 1 được tính với 8 triệu đồng cố định và chưa tính công nhóm, CAC hay công triển khai. Việc đưa các khoản này vào dòng tiền làm thay đổi cả điểm hòa vốn và quy mô vốn cần chuẩn bị.

### 5.6. Độ nhạy và quyết định thương mại hóa

| Kịch bản giả định, mỗi lần thay một yếu tố | Phép tính dòng tiền năm, triệu đồng | Ròng năm |
| --- | --- | ---: |
| Hai cơ sở mới mỗi tháng, giá và chi phí như trên | 156 × 1,70 − 216 − 24 × 1,80 | 6,0 |
| Một cơ sở mới mỗi tháng, đều dùng gói Tiêu chuẩn với mức đóng góp bằng bình quân | 78 × 1,70 − 216 − 12 × 1,80 | −105,0 |
| CAC tăng 50%, từ 1,20 lên 1,80 | 156 × 1,70 − 216 − 24 × 2,40 | −8,4 |
| Giảm đồng loạt 10% giá thuê bao, giữ nguyên biến phí | 156 × 1,50 − 216 − 24 × 1,80 | −25,2 |
| Mất bốn tháng thuê bao gói Tiêu chuẩn do khách ngừng sử dụng, chi phí thu hút đã phát sinh | 152 × 1,70 − 216 − 24 × 1,80 | −0,8 |

Với 156 tháng thuê bao, giá trung bình cần đạt để dòng tiền năm bằng 0 xấp xỉ `0,30 + (216 + 43,2) / 156 = 1,962` triệu đồng/tháng. Biên dự phòng so với giá bình quân 2 triệu đồng rất hẹp. Nhóm sẽ ưu tiên đo chi phí có được một cơ sở trả phí, số giờ hỗ trợ sau tháng đầu và tỷ lệ gia hạn trước khi đề xuất giảm giá. Nếu chi phí tăng hoặc tỷ lệ chuyển đổi thấp, cần điều chỉnh quy trình triển khai, cơ cấu gói hoặc tốc độ mở rộng rồi tính lại dòng tiền.

## Phần 6. Bảo vệ dữ liệu cá nhân, quản trị rủi ro và cố vấn ngành lưu trú

### 6.1. Phạm vi xử lý và trách nhiệm của các bên

Hồ sơ Vòng 1, tr. 14–17, đặt yêu cầu bảo vệ dữ liệu ngay từ khâu nhận giấy tờ. Nhóm đối chiếu thiết kế với Luật Bảo vệ dữ liệu cá nhân số **91/2025/QH15** và Nghị định số **356/2025/NĐ-CP**. Điều 3 của Nghị định liệt kê số hộ chiếu trong nhóm dữ liệu cá nhân cơ bản. Một tin nhắn tự do có thể chứa thêm thông tin sức khỏe hoặc dữ liệu khác cần bảo vệ ở mức cao hơn. Nhóm cần phân loại theo nội dung và mục đích sử dụng thực tế của từng luồng. Ba cấp rủi ro giao việc tại mục 2.6 là quy tắc vận hành riêng của ứng dụng.

| Bên tham gia | Vai trò dự kiến cần xác lập trong hợp đồng | Việc phải thống nhất trước khi thử thật |
| --- | --- | --- |
| Khách sạn | Bên kiểm soát hoặc bên kiểm soát và xử lý, tùy hoạt động thực tế | Mục đích, căn cứ xử lý, người được xem và xuất hồ sơ, người khai báo, thời hạn lưu, đầu mối nhận yêu cầu của khách |
| Đơn vị cung cấp HOSMIND | Bên xử lý trong phạm vi thực hiện theo chỉ dẫn của khách sạn | Thỏa thuận xử lý dữ liệu, công việc được phép làm, cách bảo vệ, hỗ trợ thực hiện quyền của khách, trả hoặc hủy dữ liệu và báo sự cố |
| Nhà cung cấp hạ tầng hoặc dịch vụ AI | Xác định vai trò theo luồng dữ liệu và điều khoản dịch vụ thực tế | Nơi xử lý, phạm vi truy cập, lưu nhật ký, sử dụng lại dữ liệu, nhà thầu tiếp theo và thủ tục khi kết thúc dịch vụ |

Khách sạn cần phân biệt mục đích thực hiện nghĩa vụ khai báo với việc dùng ảnh để đo OCR, đưa ví dụ vào bài thi hoặc phát triển mô hình. Nhóm chỉ thu dữ liệu đánh giá khi đã có căn cứ phù hợp cho mục đích đó, thông báo rõ phạm vi và lưu bằng chứng đồng ý khi cần. Nhóm không sử dụng ảnh giấy tờ của khách để huấn luyện mô hình. Khách có đầu mối tại cơ sở để yêu cầu xem, sửa hoặc xóa dữ liệu theo điều kiện áp dụng. Việc tiếp nhận, xác minh, xử lý và phản hồi yêu cầu cần có hồ sơ theo dõi.

Trước khi xử lý dữ liệu thật, nhóm và khách sạn cần rà soát nghĩa vụ đánh giá tác động xử lý, chuyển dữ liệu cá nhân xuyên biên giới và cập nhật hồ sơ theo Điều 20–22 của Luật cùng hướng dẫn của Nghị định 356. Việc áp dụng ngoại lệ hoặc cơ chế dành cho doanh nghiệp nhỏ, khởi nghiệp phải xét theo Điều 38 và hoạt động thực tế. Nhóm dự kiến ưu tiên hạ tầng tại Việt Nam, lưu sơ đồ đường đi của dữ liệu và giữ LLM bên ngoài ở trạng thái tắt cho đến khi hoàn tất rà soát nhà cung cấp. Chưa có kết luận thẩm định tuân thủ cho một bản cài tại khách sạn.

**Điều kiện kinh doanh có thể ảnh hưởng đến dự toán.** Nếu HOSMIND vận hành phần mềm để xử lý dữ liệu cá nhân thay khách sạn, nhóm cần cùng chuyên gia xác định dịch vụ có thuộc phạm vi Điều 21 Nghị định 356 hay không. Nếu thuộc diện điều chỉnh, cần đối chiếu các Điều 22–25 về tư cách tổ chức, năng lực nhân sự, hạ tầng, hồ sơ đánh giá và chứng nhận theo quy định áp dụng tại thời điểm triển khai. Nhóm chưa có bằng chứng đáp ứng điều kiện nhân sự chuyên môn này. Ngân sách tư vấn ở Phần 5 chưa bao gồm chi phí tuyển thêm nhân sự chuyên trách hoặc hoàn tất thủ tục phát sinh. Trước khi chào bán, nhóm sẽ tính lại điểm hòa vốn theo phương án được thẩm định.

### 6.2. Khai báo tạm trú cho người nước ngoài

Thông tư **87/2026/TT-BCA** ngày 09/06/2026, hiệu lực từ 24/07/2026, quy định cách thức khai báo và tiếp nhận thông tin tạm trú của người nước ngoài tại Việt Nam. Theo khoản 3 Điều 3 và Điều 5, cơ sở lưu trú có trách nhiệm tổ chức khai báo. Chủ sở hữu, người đại diện theo pháp luật hoặc người được ủy quyền là người thực hiện. Tài khoản lễ tân trên HOSMIND chỉ thể hiện quyền thao tác nội bộ. Cơ sở cần kiểm tra thẩm quyền khai báo riêng.

| Bước nghiệp vụ | Yêu cầu cần đối chiếu theo Thông tư 87 | Hỗ trợ và giới hạn của MVP |
| --- | --- | --- |
| Khai điện tử | Khoản 2 Điều 7 yêu cầu thực hiện ngay khi người nước ngoài đến cơ sở. | Nhắc khai ngay. Người có thẩm quyền đăng nhập hệ thống của Bộ Công an, thực hiện và kiểm tra kết quả. |
| Chuẩn bị thông tin | Khoản 3 Điều 7 phân biệt hạn theo chứng nhận, gia hạn hoặc thẻ tạm trú với khoảng thời gian khách dự kiến ở tại cơ sở. | Tệp sáu trường mặc định cần bổ sung thông tin về hạn tạm trú. API có tùy chọn xuất thêm khi đã nhập. Nhân viên kiểm tra giấy tờ gốc và thông tin từng người. |
| Dùng Phiếu khai báo tạm trú | Theo Điều 9, gửi ngay phiếu bằng phương thức liên lạc phù hợp đến Công an cấp xã, sau đó chuyển trực tiếp phiếu trong 12 giờ từ khi khách đến. Địa bàn vùng sâu, vùng xa có thời hạn chuyển trực tiếp 24 giờ. | Bộ đếm đang cố định 12 giờ, chưa tự xác định địa bàn. Tệp CSV chỉ hỗ trợ nhập thông tin. Người khai thực hiện các bước gửi và chuyển phiếu theo mẫu quy định. |
| Kiểm tra hoàn thành | Đối chiếu kết quả tiếp nhận theo phương thức đã sử dụng, lưu bằng chứng theo quy trình của khách sạn. | Hệ thống ghi riêng mốc xuất tệp và mốc nhân viên đánh dấu đã khai. Chưa đối soát tự động với cơ quan tiếp nhận. |

**Mốc 12 giờ chỉ phục vụ việc theo dõi chuyển trực tiếp phiếu.** Cơ sở vẫn phải thực hiện bước gửi ngay theo phương thức áp dụng. Hạn hộ chiếu không xác định hạn được phép tạm trú. Khi có thay đổi quy định hoặc biểu mẫu, quản lý cơ sở cần rà lại hướng dẫn, danh mục trường và cấu hình nhắc trước khi tiếp tục sử dụng.

### 6.3. Biện pháp đã có và điều kiện trước thí điểm

| Dữ liệu hoặc điểm kiểm soát | Cơ chế hiện có | Việc còn phải hoàn tất |
| --- | --- | --- |
| Ảnh hộ chiếu trong luồng nhận phòng | Xử lý OCR tại máy chủ ứng dụng, mã hóa ảnh tạm và xóa sau xác nhận. Ảnh bỏ dở có thời hạn mặc định 15 phút, được dọn ở lượt nền tiếp theo khi dịch vụ hoạt động. | Kiểm tra xóa sau gián đoạn, loại kho ảnh tạm khỏi sao lưu, quản lý ảnh nguồn còn trên thiết bị. Kiểm soát riêng ảnh dùng làm bộ đo. |
| Hồ sơ đã xác nhận và tệp xuất | Mã hóa thông tin hộ chiếu đã xác nhận, phân quyền theo vai trò và cơ sở, có nhật ký sự kiện nghiệp vụ. | Hoàn thiện thời hạn lưu dài hạn, kiểm tra độ bao phủ nhật ký truy cập, quản lý khóa, tệp tải xuống, sao lưu và bằng chứng hủy. |
| Quyền QR và tài khoản | Mã khách gắn với lượt ở, thu hồi khi trả phòng. Nhân viên được giới hạn theo chức năng. | Tắt chế độ demo, dùng tài khoản riêng, thiết lập HTTPS, kiểm tra bàn giao ca và cách xử lý khi lộ liên kết. |
| Nội dung gửi mô hình bên ngoài | Mặc định tắt. Lớp trung gian che thông tin nhận dạng và chỉ cho phép phản hồi theo danh mục. Ảnh và hồ sơ MRZ nằm ngoài luồng gọi LLM. | Thử trường hợp tên riêng trùng từ thường, rà soát nguy cơ nhận dạng lại và nơi xử lý. Tắt tích hợp nếu chưa kiểm soát được rủi ro. |
| Dữ liệu nghiên cứu và bài dự thi | Bộ minh họa đi kèm dùng ảnh và câu tổng hợp. Dữ liệu tải lên mang nhãn nguồn riêng. | Tách kho gốc khỏi hồ sơ dự thi, phân công người kiểm tra số liệu và xác nhận hủy theo thỏa thuận. Chỉ đưa kết quả đã khử nhận dạng vào báo cáo. |

Xóa ảnh tạm trên máy chủ không làm mất ảnh trên điện thoại, bản tải về hoặc dữ liệu đã xác nhận trong cơ sở dữ liệu. Bản thí điểm phải có lịch xử lý riêng cho từng nhóm dữ liệu. Nhóm đề xuất kiểm tra thực tế một chu kỳ tạo, truy cập, xuất, thu hồi quyền và hủy hồ sơ bằng dữ liệu tổng hợp trước khi mở quyền cho người dùng tại cơ sở.

### 6.4. Quản trị rủi ro và xử lý sự cố

| Tình huống cần theo dõi | Biện pháp xử lý và điều kiện dừng | Đầu mối dự kiến |
| --- | --- | --- |
| Đơn nhập bị trùng, sai phòng hoặc dữ liệu đã cũ | Đối chiếu lại PMS trước nhận phòng. Tạm dừng nhập lô có lỗi hệ thống và kiểm tra các đơn đã ghi. | Trưởng ca và phụ trách tích hợp |
| OCR đọc sai nhưng bốn phép kiểm tra đạt | Đối chiếu đủ sáu trường, nhập tay khi nghi ngờ. Nếu có sai sót sau xác nhận, rà hồ sơ liên quan và sửa theo quy trình của cơ sở. | Lễ tân và phụ trách OCR |
| Đồng hồ khai báo sai giờ đến hoặc thiếu người đi cùng | Đối chiếu sổ đến, chứng từ và danh sách từng khách. Tiếp tục khai theo quy trình hiện hành ngay cả khi ứng dụng gián đoạn. | Người được ủy quyền khai báo |
| Bỏ sót tình huống khẩn hoặc không có người theo dõi cảnh báo | Duy trì số liên hệ và kênh trực tại cơ sở. Nếu bỏ sót, dừng thử luồng liên quan, bảo đảm người trực tiếp nhận và rà soát trước khi mở lại. | Quản lý trực ca |
| Phân loại sai cấp 3, đề xuất sai người hoặc thiếu SOP | Chuyển quản lý kiểm tra. Tạm ngừng luồng nếu người ngoài thẩm quyền có thể phê duyệt. Rà nhật ký và chạy lại kịch bản kiểm quyền. | Quản lý và phụ trách ứng dụng |
| Sự cố lộ hồ sơ, tệp xuất hoặc mã khách | Cô lập phạm vi, thu hồi quyền liên quan, giữ bằng chứng tối thiểu, báo ngay đầu mối cơ sở và thực hiện quy trình thông báo. | Phụ trách dữ liệu của hai bên |
| Mất mạng, dịch vụ ngừng hoặc số việc chờ tăng nhanh | Chuyển sang sổ ca và điện thoại. Đối soát lại việc đang mở, ảnh hết hạn và mốc nhắc khi khôi phục. Chỉ mất LLM thì tiếp tục dùng quy tắc. | Trưởng ca và nhóm kỹ thuật |
| Công hỗ trợ hoặc CAC vượt giả định | Ghi công theo cơ sở, tính lại phần đóng góp và dòng tiền. Hạn chế nhận mới khi lịch hỗ trợ chưa bảo đảm. | Trưởng nhóm và phụ trách nghiệp vụ |

**Xử lý vi phạm dữ liệu.** Khi phát hiện dấu hiệu vi phạm, người phụ trách ghi nhận thời điểm phát hiện, cô lập phần bị ảnh hưởng và báo ngay cho khách sạn. Nếu HOSMIND là bên xử lý, nhóm phải thông báo kịp thời cho bên kiểm soát hoặc bên kiểm soát và xử lý. Các bên xác định phạm vi, lập biên bản, thực hiện nghĩa vụ thông báo, ngăn chặn thiệt hại và theo dõi khắc phục.

Theo khoản 1 Điều 23 Luật 91/2025/QH15, với vi phạm có thể gây tổn hại tới quốc phòng, an ninh, trật tự, an toàn xã hội hoặc xâm phạm các quyền lợi về tính mạng, sức khỏe, danh dự, nhân phẩm, tài sản nêu tại khoản này, bên kiểm soát, bên kiểm soát và xử lý hoặc bên thứ ba thuộc diện áp dụng phải thông báo tới cơ quan chuyên trách bảo vệ dữ liệu cá nhân **chậm nhất 72 giờ kể từ khi phát hiện**. Cần rà soát cả những nghĩa vụ thông báo khác theo trường hợp cụ thể. Việc cô lập sự cố và báo nội bộ phải bắt đầu ngay khi phát hiện.

### 6.5. Năng lực nhóm và lộ trình bổ sung cố vấn

CHAT LGTV gồm năm sinh viên năm nhất Trường Đại học Tôn Đức Thắng. Theo phân công dự kiến trong hồ sơ gốc, ba thành viên Khoa học máy tính phụ trách OCR, phân loại, máy chủ và dữ liệu. Một thành viên Kỹ thuật phần mềm phụ trách ứng dụng web và kiểm thử. Một thành viên Hệ thống thông tin phụ trách phỏng vấn, phân tích quy trình và quản lý phiên bản SOP. Trưởng nhóm phối hợp lịch làm việc, rà bằng chứng và theo dõi ngân sách.

Khoảng trống chính là kinh nghiệm trực ca, xử lý tình huống ngoại lệ và thẩm định cách bàn giao giữa các bộ phận. Nhóm dự kiến mời một quản lý khách sạn độc lập hoặc trưởng bộ phận lễ tân đã trực tiếp tiếp nhận khách nước ngoài, sử dụng PMS và điều phối buồng phòng. Cố vấn ngành sẽ rà soát quy trình, thời hạn và thực hành tại quầy. Chuyên gia pháp lý phụ trách phần căn cứ xử lý dữ liệu và nghĩa vụ của từng bên. Hồ sơ hiện có chưa ghi nhận xác nhận tham gia của cố vấn hay thỏa thuận thí điểm đã ký.

| Thời gian dự kiến | Người phụ trách và hoạt động | Bằng chứng cần có để chuyển bước |
| --- | --- | --- |
| 15–22/12/2026 | Trưởng nhóm và phụ trách nghiệp vụ đề nghị giảng viên, cựu sinh viên và cơ sở lưu trú giới thiệu ứng viên. Gửi bản mô tả vai trò, lịch góp ý và hai tình huống mẫu. | Danh sách ứng viên theo vai trò, phạm vi hỗ trợ, phản hồi và xác nhận nếu có. Chỉ công bố danh tính khi được phép. |
| 23/12/2026–10/01/2027 | Tổ chức buổi rà soát nhận phòng và buổi rà soát bàn giao ca nếu có người nhận lời. Tiếp cận 8–10 cơ sở, chuẩn bị tập ảnh và bổ sung kết quả đủ căn cứ vào hồ sơ Vòng 2. | Biên bản góp ý, phiên bản SOP có lịch sử sửa, mẫu tệp giả lập, số mẫu đã thu và số còn thiếu. Nếu chưa có cố vấn, giữ nhãn SOP mẫu của nhóm. |
| 18/01–21/02/2027, nếu vào vòng tiếp theo | Hoàn thiện phép đo 50 ảnh và 200 câu theo tiến độ thu thập, kiểm tra lỗi quan trọng, thống nhất kế hoạch chạy song song và rà soát bảo vệ dữ liệu. | Kết quả theo mẫu, bản phân tích lỗi, danh sách người trực, thỏa thuận với cơ sở và tiêu chí dừng. |
| Từ tháng 03/2027, khi đủ điều kiện | Chạy song song 4–8 tuần tại 1–2 khách sạn. Trưởng ca và nhóm rà số liệu hằng tuần, cố vấn phản biện trước khi chốt kết quả. | Biên bản trước và trong thử, sự cố và cách xử lý, giờ hỗ trợ, quyết định mua hoặc lý do từ chối, xác nhận kết thúc và xử lý dữ liệu. |

Các khoảng thời gian chính bám theo kế hoạch Vòng 1, tr. 9–10. Những mốc tiếp cận cố vấn là đề xuất tổ chức công việc của Vòng 2. Khi chưa có cơ sở đồng ý hoặc chưa hoàn tất đánh giá rủi ro, nhóm tiếp tục kiểm tra bằng dữ liệu tổng hợp và công bố đúng phần còn thiếu.

### 6.6. Kết luận và điều kiện để mở rộng

HOSMIND AI đã có thể trình diễn từ lúc nhận tệp đặt phòng đến khi lễ tân xác nhận giấy tờ, khách gửi yêu cầu và từng bộ phận báo kết quả. Kết quả trên ảnh tổng hợp cho thấy một lỗi cụ thể cần tiếp tục xử lý. Mô hình tài chính cũng cho thấy khả năng bù chi phí phụ thuộc mạnh vào tốc độ có khách hàng trả phí và chi phí phục vụ.

Quyết định mở rộng sẽ dựa trên ba nhóm bằng chứng. Thứ nhất, khách sạn xác nhận giảm công sau khi đã tính thời gian đối soát và có thể kiểm tra tỷ lệ sai sau xác nhận. Thứ hai, số yêu cầu trễ hoặc bị bỏ sót giảm trong khi trách nhiệm trực khẩn và quyền duyệt vẫn được bảo đảm. Thứ ba, khách sạn chấp nhận trả mức phí đủ bù chi phí hỗ trợ, triển khai và thu hút khách hàng. Nếu một điều kiện chưa có bằng chứng, nhóm ưu tiên giải quyết điểm đó trước khi nhận thêm cơ sở.

---

## Tài liệu tham khảo và hồ sơ đối chiếu

### Hồ sơ gốc và căn cứ kỹ thuật

1. CHAT LGTV, Trường Đại học Tôn Đức Thắng (15/11/2026). *HOSMIND AI, hồ sơ Vòng 1 Tech Startup Challenger 2027*, tệp `Chat LGTV-report.pdf`. Các trang 3–5 trình bày bài toán và mục tiêu, tr. 6–13 trình bày kỹ thuật và kế hoạch, tr. 14–17 trình bày pháp lý, tr. 17–19 trình bày tài chính và nhân lực, tr. 20–21 liệt kê nguồn tham khảo.
2. International Civil Aviation Organization (2021). *Doc 9303, Machine Readable Travel Documents*, ấn bản thứ 8. Tài liệu [5] trong hồ sơ gốc, dùng cho cấu trúc MRZ và quy tắc số kiểm tra.
3. Yao, S. và cộng sự (2023). [ReAct: Synergizing Reasoning and Acting in Language Models](https://arxiv.org/abs/2210.03629). ICLR. Tài liệu [6] trong hồ sơ gốc, làm cơ sở cho cách tổ chức các bước quan sát và hành động.
4. CHAT LGTV. [Thiết kế kiến trúc tổng thể Vòng 2](../00_README/HOSMIND-AI_Vong-2_Thiet-ke-kien-truc-tong-the.md), [hướng dẫn chạy MVP](../README.md), [phạm vi và giới hạn](../00_README/scope-and-limitations.md), [hướng dẫn vận hành](../02_INFRA/deployment-runbook.md). Khi mô tả tính năng đã có, nhóm căn cứ vào bản triển khai Bước 2A–2B.

### Căn cứ pháp lý trong hồ sơ Vòng 1

5. Quốc hội (26/06/2025). [Luật Bảo vệ dữ liệu cá nhân số 91/2025/QH15](https://congbao.chinhphu.vn/van-ban/luat-so-91-2025-qh15-45578/57730.htm). Đối chiếu các Điều 20–23, 37 và 38. Tài liệu [8] của hồ sơ gốc.
6. Chính phủ (31/12/2025). [Nghị định số 356/2025/NĐ-CP quy định chi tiết một số điều và biện pháp thi hành Luật Bảo vệ dữ liệu cá nhân](https://vanban.chinhphu.vn/?docid=216387&pageid=27160). Đối chiếu các Điều 3–4, 10, 21–25 và hướng dẫn hồ sơ, trách nhiệm liên quan. Tài liệu [9] của hồ sơ gốc.
7. Bộ Công an (09/06/2026). [Thông tư số 87/2026/TT-BCA quy định cách thức thực hiện khai báo, tiếp nhận thông tin tạm trú của người nước ngoài tại Việt Nam](https://congbao.chinhphu.vn/van-ban/thong-tu-so-87-2026-tt-bca-469804.htm). Đối chiếu khoản 3 Điều 3 và các Điều 5, 7, 9, 10. Tài liệu [12] của hồ sơ gốc.
8. Bộ Công an (23/10/2026). [Khai báo tạm trú cho người nước ngoài, cơ sở lưu trú cần chủ động](https://bocongan.gov.vn/chinh-sach-phap-luat/bai-viet/khai-bao-tam-tru-cho-nguoi-nuoc-ngoai-co-so-luu-tru-can-chu-dong-1792748300). Tài liệu [11] của hồ sơ gốc.

### Danh mục bằng chứng và biểu mẫu của dự án

Các liên kết nội bộ được tính từ thư mục báo cáo. Đối với bản in, có thể tra theo tên tệp trong thư mục dự án `HOSMIND-AI-VONG-2`.

| Nội dung đối chiếu | Tệp và biểu mẫu kèm theo |
| --- | --- |
| Mã nguồn và kiểm thử | [Ma trận chức năng](../00_README/traceability-matrix.md), [OpenAPI](../01_SOURCE_CODE/packages/contracts/openapi.json), [kiểm thử backend](../01_SOURCE_CODE/tests/), [tích hợp web](../01_SOURCE_CODE/apps/web/tests/contract.spec.ts), [kịch bản trình duyệt](../01_SOURCE_CODE/apps/web/tests/flows.spec.ts) |
| Nhập tệp và đo mẫu | [CSV 10 đơn](../03_DEMO_DATA/synthetic-bookings/bookings-10.csv), [quy tắc tính chỉ số](../04_EVIDENCE/evidence-index.md), [lượt đo 3 ảnh MRZ](../04_EVIDENCE/synthetic-demo/mrz.json), [lượt đo 12 câu](../04_EVIDENCE/synthetic-demo/requests.json) |
| Phỏng vấn cơ sở | [Phiếu hỏi](../04_EVIDENCE/interviews-8-10/interview-form.md), [bảng tổng hợp ẩn danh](../04_EVIDENCE/interviews-8-10/anonymized-summary.csv) |
| OCR trên 50 ảnh | [Quy trình đo](../04_EVIDENCE/ocr-50/protocol.md), [mẫu đối chiếu](../04_EVIDENCE/ocr-50/ground-truth-template.csv), [bảng kết quả](../04_EVIDENCE/ocr-50/results.csv) |
| Phân loại 200 câu | [Quy tắc gán nhãn](../04_EVIDENCE/requests-200/labeling-guide.md), [mẫu dữ liệu](../04_EVIDENCE/requests-200/dataset-template.csv), [bảng kết quả](../04_EVIDENCE/requests-200/results.csv) |
| Thử song song tại cơ sở | [Biên bản chuẩn bị và đo trước, trong thử nghiệm](../04_EVIDENCE/pilot-1-2-hotels/consent-and-result-template.md) |

**Ghi chú về tính trung thực của dữ liệu.** Các bảng chờ ở Phần 4 thể hiện phần nghiên cứu chưa có số đo được xác nhận. Những con số ở Phần 5 là giả định và kết quả tính toán theo kịch bản. Chỉ công bố kết quả thực địa có nguồn, cỡ mẫu, phương pháp và phạm vi sử dụng rõ ràng.
