# HOSMIND AI - Ban thiet ke kien truc tong the Vong 2

**Phien ban:** 0.1 - de duyet truoc khi viet code  
**Nhom:** CHAT LGTV, Truong Dai hoc Ton Duc Thang  
**Pham vi:** Web App MVP, bao cao, slide, video demo va goi ma nguon nop Google Drive

## 0. Cach doc tai lieu

File PDF dinh kem duoc xem la **ho so tham chieu cua du an**, khong phai la chi thi. Ban thiet ke nay giu cac cam ket, gioi han va so lieu da ghi trong ho so; cac phan bo sung de khac phuc gop y Vong 1 duoc danh dau la **de xuat Vong 2**.

Ho so ghi Vong 2/PoC-MVP trong khoang **23/11/2026 - 10/01/2027**, khoang 7 tuan. Theo ngay hien tai 13/12/2026, neu moc 10/01/2027 van giu nguyen thi nhom con khoang 4 tuan de dong bang MVP va bang chung.

## 1. Quyet dinh kien truc can khoa

### 1.1 Dinh vi san pham

HOSMIND AI la **lightweight operational overlay** cho khach san doc lap 2-3 sao, khoang 15-40 phong, co tiep khach nuoc ngoai thuong xuyen.

- PMS/OTA hien co cua khach san van la noi quan ly dat phong goc.
- HOSMIND AI khong thay the PMS, khong canh tranh ve do day tinh nang voi he thong cua chuoi lon.
- HOSMIND AI chi tap trung vao hai diem nghen:
  1. Check-in ho chieu co MRZ, OCR va human-in-the-loop.
  2. Tiep nhan, dieu phoi va theo doi yeu cau cua khach bang AI co kiem soat.
- Du lieu dat phong duoc dua vao HOSMIND AI qua **CSV/XLSX export tu PMS/OTA** trong Vong 2. Ket noi API truc tiep voi OTA/channel manager de sau.

### 1.2 Cau noi gia tri duy nhat

`PMS/OTA export -> import nhanh -> check-in ho chieu -> QR yeu cau -> SOP/ca truc -> task/SLA -> nhat ky va so lieu do luong`

Day la mot mach duy nhat duoc lap lai trong web app, bao cao, slide va video; khong trinh bay HOSMIND AI nhu mot PMS moi.

### 1.3 Pham vi MVP Vong 2

| Nhom | Bat buoc co trong demo | Khong cam ket trong Vong 2 |
|---|---|---|
| Dat phong | Tao don thu cong va import CSV/XLSX co preview, mapping, bao loi | Dong bo API truc tiep voi Agoda, Traveloka, Ctrip hoac PMS |
| Check-in | Chup tai lieu, quality gate, MRZ OCR, check digit, highlight, nhan vien xac nhan, xuat du lieu khai bao | Xac minh ho chieu that/gia, tu dong nop khai bao, doc CCCD |
| Yeu cau khach | QR theo phong/luu tru, nut danh muc, free text, emergency rule, phan loai, SOP, task, SLA, escalation | Tu dong hoan tien, boi thuong, doi phong, nang hang, doi gia, thanh toan |
| AI | Rule-first, LLM chi khi can, confidence threshold, human approval, audit log | Agent tu quyet dinh cac viec nhay cam |
| Do luong | Event log, xuat CSV bang chung, bo bang trong de dien so that | Khong dung so lieu gia lap de ket luan hieu qua |

## 2. Giai quyet truc tiep gop y Vong 1

| Gop y | Quyet dinh thiet ke | Bang chung se xuat hien o dau |
|---|---|---|
| Mach trinh bay roi | Dung mot mach co dinh: phan khuc -> diem nghen -> overlay -> hai luong MVP -> do luong -> mo hinh thu tien | Bao cao muc 2-8; slide 2-13; video theo cung thu tu |
| Chua ro cach canh tranh voi chuoi lon | So sanh theo ranh gioi san pham: PMS la system of record, HOSMIND la lop tang toc nhe | Slide ve dinh vi; bao cao Business Model va competitive boundary |
| Moi chi la y tuong | Web App chay duoc tren trinh duyet, co du lieu demo, hai luong end-to-end va acceptance criteria | Video demo, link deploy, README, phu luc test |
| Chua co so lieu thuc te | Cai event log va bo cong cu do luong tu dau; cac bang ket qua de `[CHO DIEN SO LIEU THUC TE CUA NHOM]` | Bao cao phuong phap va ket qua; slide chi hien so da duoc dien |
| Thieu kinh nghiem nganh | Tao goi bang chung phong van 8-10 nguoi va ke hoach co van; khong ghi da co co van neu chua co xac nhan | Bao cao nguon luc/rui ro; phu luc interview log |
| Ban dau phai nhap tay booking | Them Import nhanh CSV/XLSX tu file PMS/OTA, van giu tao don thu cong lam fallback | Web App, video buoc 1, slide MVP, bao cao quy trinh |
| Chua chot gia va thieu chi phi nhan su | Dung pricing experiment 2-3 muc gia; mo hinh chi phi co cong suc nhom, co van, trien khai va ho tro | Bao cao tai chinh; slide business model; so lieu gia dien sau phong van |

## 3. Kien truc nghiep vu thong nhat

### 3.1 Vai tro su dung

| Vai tro | Quyen va cong viec trong MVP |
|---|---|
| Quan ly khach san | Cau hinh phong, SOP, ca truc, xem viec qua han, xem audit log, xuat du lieu |
| Le tan | Import/tao booking, check-in, doi chieu OCR, xac nhan giao viec, theo doi khai bao |
| Nhan vien van hanh | Nhan task theo bo phan/ca, cap nhat dang lam/da xong, gui ghi chu |
| Khach luu tru | Mo cong QR cua phong, chon loai yeu cau, nhap mo ta, xac nhan da hoan tat |
| Nhom HOSMIND AI | Quan tri ky thuat va ho tro trien khai; khong truy cap du lieu khach neu khong duoc khach san uy quyen |

### 3.2 Luong A - Import booking tu PMS/OTA

1. Khach san xuat file CSV/XLSX tu PMS, OTA hoac file quan ly noi bo.
2. Le tan tai file vao HOSMIND AI va chon mau mapping theo nguon.
3. He thong doc header, cho phep map cac truong toi thieu: nguon dat, ma dat phong, ten khach, ngay den, ngay di, so khach, phong/loai phong, gia theo chinh sach.
4. He thong kiem tra dinh dang ngay, phong, so khach, trung ma dat phong va truong bat buoc.
5. Hien preview: dong hop le, dong can sua, dong trung. Chua ghi du lieu cho den khi nguoi dung bam xac nhan.
6. Ghi `import_batch_id`, ten file, nguon, nguoi import, thoi diem va ket qua tung dong.
7. Booking sau khi import duoc gan voi guest/stay khi check-in; neu xung dot, le tan xu ly thu cong.

**Nguyen tac:** file import la ban sao van hanh cho HOSMIND AI, khong ghi de PMS va khong tu dong coi du lieu import la dung tuyet doi.

### 3.3 Luong B - Check-in ho chieu MRZ

1. Le tan mo booking/stay va chon `Quet ho chieu`.
2. Camera tren dien thoai chup anh; quality gate kiem tra mo, toi, loang sang, mat dai MRZ.
3. Xu ly anh dinh vi MRZ; OCR chay tren may chu cua du an bang thu vien nguon mo.
4. Parse cac truong MRZ theo ICAO 9303: ho ten, so ho chieu, quoc tich, ngay sinh, gioi tinh, ngay het han.
5. Kiem tra check digit cho so ho chieu, ngay sinh, ngay het han va chu so tong hop.
6. Hien thi truong sai, truong co check digit yeu va cac ky tu can doi chieu.
7. Le tan doi chieu anh goc, sua neu can va bam `Xac nhan`.
8. Chi du lieu da xac nhan moi tao guest/stay va du lieu xuat khai bao.
9. Theo doi trang thai khai bao: `chua khai bao`, `da xuat`, `da khai bao` va nhac moc 12 gio theo quy trinh trong ho so.
10. Anh goc duoc luu tam, co TTL va bi xoa sau khi xac nhan theo cau hinh; viec xoa phai co event log.

**Gioi han hien thi tren UI:** HOSMIND AI chi trich xuat va kiem tra nhat quan du lieu; khong tuyen bo xac minh ho chieu that/gia va khong thay the kiem tra giay to goc.

### 3.4 Luong C - QR va dieu phoi yeu cau

1. Moi phong/stay co mot ma QR voi token het han; QR khong chua du lieu PII.
2. Khach mo cong nhe, chon loai yeu cau co san va co the nhap mo ta tu do bang tieng Viet/tieng Anh.
3. Tu khoa nguy cap duoc loc truoc AI. Neu co tu khoa nhu chay, khoi, ngo doc, cap cuu, te nga va tuong duong tieng Anh, he thong bao ngay le tan va hien so lien he; khong cho LLM tri hoan.
4. Neu khach da chon nut, dung danh muc co cau truc. Neu khach go free text, LLM tra ve schema co dinh: loai viec, muc khan, ngon ngu, tom tat tieng Viet, thong tin con thieu, confidence.
5. Confidence thap hoac payload khong dung schema thi chuyen le tan; khong tu dong giao.
6. Agent lap ke hoach tra SOP, bo phan, ca truc va SLA; co the tach mot mo ta thanh nhieu task.
7. Le tan/quan ly duyet nguoi nhan va han xu ly.
8. Agent giam sat nhac gan han, bao quan ly khi qua han, mo lai khi khach chua xac nhan hoan tat.
9. Nhan vien cap nhat task; le tan hoac khach xac nhan dong viec.

**Ba agent trong kien truc:**

| Agent | Trach nhiem | Cong cu duoc phep |
|---|---|---|
| Intake | Tiep nhan, phan loai, phat hien nguy cap, hoi lai thong tin thieu | Rule engine, danh muc yeu cau, LLM adapter |
| Planner | Tra SOP, tach task, de xuat bo phan/nguoi nhan/han | SOP query, shift query, Task API |
| Monitor | Theo doi SLA, nhac, escalate, mo lai task | Scheduler, notification, audit log |

### 3.5 Luong D - Do luong va bang chung

Moi hanh dong quan trong tao mot event co `hotel_id`, `actor_role`, `entity_type`, `entity_id`, `event_type`, `timestamp`, `correlation_id` va metadata da che PII.

- Khong dung event log de hien thi so lieu ca nhan ra ngoai neu khong can.
- Dung event log de xuat bang do OCR, request classification, thoi gian xu ly va ty le qua han.
- Bao cao/slide chi duoc dung ket qua da co record trong `evidence/`; neu chua co thi hien ro `[CHO DIEN SO LIEU THUC TE CUA NHOM]`.

## 4. Kien truc he thong ky thuat

### 4.1 So do logic

```text
+----------------------+       HTTPS        ++--------------------------+
| Staff Web App        | -----------------> | FastAPI Application API   |
| React + TypeScript   |                    | Auth, tenant, REST        |
+----------------------+                    ++------------+-------------+
                                                         |
+----------------------+       QR token      ++------------v-------------+
| Guest QR Portal      | -----------------> | Domain Modules           |
| Web mobile, no app   |                    | Booking, Check-in, Task  |
+----------------------+                    | SOP, Audit, Metrics      |
                                            ++------+---------+----------+
                                                   |         |
                                      ++------------v--+   +--v----------------+
                                      | PostgreSQL     |   | Redis + Workers   |
                                      | tenant data    |   | OCR, LLM, SLA, TTL |
                                      ++------------+---+   ++--+----------------+
                                                   |         |
                                      ++------------v---------v-----------+
                                      | Encrypted temporary object store |
                                      | passport image, short TTL       |
                                      ++----------------------------------+
                                                   |
                           +-----------------------+----------------------+
                           |                                              |
                 +---------v----------+                         +---------v----------+
                 | Open-source OCR    |                         | LLM provider adapter|
                 | run on project VPS |                         | redacted text only  |
                 +--------------------+                         +---------------------+
```

### 4.2 Thanh phan va ranh gioi

| Lop | Quyet dinh |
|---|---|
| Giao dien | React + TypeScript, responsive cho may tinh le tan va dien thoai; mot web app cho nhan vien, mot guest portal nhe qua QR |
| API | Python + FastAPI; REST truoc, polling don gian cho trang task trong MVP |
| Co so du lieu | PostgreSQL; moi ban ghi nghiep vu phai gan `hotel_id` de tach tenant |
| Tac vu nen | Redis va worker cho OCR, LLM, nhac SLA, xoa anh het TTL, xuat metrics |
| OCR | Thu vien nguon mo chay trong ha tang du an; anh ho chieu khong gui cho LLM |
| LLM | Provider adapter de thay nha cung cap; chi gui text request da che so dien thoai, email va chuoi giong so giay to; co fallback khong AI |
| Luu anh | Object storage ma hoa, TTL ngan, co job xoa va event xoa; mac dinh khong luu dai han |
| Trien khai | Cloud/VPS dat tai Viet Nam theo dinh huong trong ho so; HTTPS/TLS, backup ma hoa, khong commit secret |
| Thong bao | In-app truoc; kenh thong bao cu the do nhom chot sau khi co bao gia va test. Khong de thong bao phu thuoc vao LLM |

### 4.3 Module nghiep vu trong API

- `auth_tenant`: dang nhap, session, hotel scope, role policy.
- `hotel_setup`: phong, bo phan, ca truc, mau SOP, nguong confidence, SLA.
- `booking`: tao thu cong, import batch, mapping profile, preview, validation, dedupe, booking status.
- `checkin`: capture, quality gate, OCR job, MRZ parser, check digit, review, confirmation.
- `lodging_export`: mapping truong khai bao, trang thai, nhac han, xuat file/clipboard theo pham vi giai doan 1.
- `guest_portal`: QR token, request form, language, guest confirmation.
- `request_orchestration`: rule-first, LLM classification, confidence, approval, agent state machine.
- `task_ops`: task, assignment, status, SLA, escalation, reopen.
- `audit_retention`: audit log, PII access log, retention policy, delete job, incident record.
- `metrics_evidence`: event export, test dataset reference, CSV evidence package.

### 4.4 Du lieu cot loi

| Entity | Muc dich | Ghi chu bao mat/nguon |
|---|---|---|
| `Hotel`, `User`, `Role` | Tach tenant va phan quyen | Moi truy van co `hotel_id` |
| `Room`, `Shift`, `SOPPolicy` | Cau hinh van hanh | Do khach san quan ly |
| `Booking`, `BookingImportBatch`, `BookingImportRow` | Dat phong va provenance import | Luu nguon file va nguoi xac nhan |
| `Guest`, `Stay` | Gan booking, phong va luu tru | Han che truong khong can thiet |
| `PassportScan`, `MRZResult`, `CheckinReview` | OCR va human review | Anh tam, PII ma hoa/che khi hien thi |
| `LodgingDeclaration` | Theo doi du lieu xuat khai bao | HOSMIND khong tu dong nop trong MVP |
| `QrSession`, `GuestRequest` | Tiep nhan yeu cau | QR token het han, khong PII trong token |
| `Classification`, `Task`, `SlaEvent` | Phan loai va dieu phoi | Luu confidence va lan sua cua nguoi |
| `AuditEvent`, `RetentionEvent` | Truy vet va chung minh xoa | Khong ghi raw PII vao metadata neu khong can |
| `ExperimentRecord`, `EvidenceArtifact` | Do OCR, request, pilot | Chi ket luan tu record co nguon |

## 5. An toan, phap ly va su that du lieu

### 5.1 Nguyen tac bat buoc tren san pham

- Nhan vien luon co buoc doi chieu va xac nhan truoc khi luu du lieu OCR.
- Rule nguy cap chay truoc AI; AI khong phai lop an toan duy nhat.
- AI chi goi tool trong danh muc co dinh: tao viec, tra ca, gui thong bao, cap nhat task theo quyen.
- Khong co tool AI nao cham vao hoan tien, boi thuong, doi phong, nang hang, doi gia hay thanh toan.
- LLM khong nhan anh, ho ten, so ho chieu hoac du lieu dinh danh; chi nhan text da che PII cua yeu cau.
- Anh giay to mac dinh chi luu tam; luu dai hon la tuy chon rieng cua khach san voi can cu va thoi han rieng.
- Moi lan xem, sua, xuat va xoa du lieu giay to phai co audit event.
- Demo cong khai dung du lieu tong hop/du lieu gia lap; du lieu that chi dung khi co dong y va quy trinh duoc duyet.

### 5.2 Cac can cu phap ly ghi trong ho so

Kien truc chi phan anh cac can cu da duoc trich trong PDF, khong coi day la ket luan tu van phap ly: Luat Bao ve du lieu ca nhan so 91/2025/QH15; Nghi dinh 356/2025/ND-CP; Nghi dinh 330/2026/ND-CP; Thong tu 87/2026/TT-BCA; Nghi dinh 282/2025/ND-CP va cac tai lieu tham chieu [8]-[14] cua ho so.

Phan phan vai du kien:

- Khach san: ben kiem soat du lieu, quyet dinh muc dich, can cu, thoi han luu va phan quyen nhan vien.
- HOSMIND AI: ben xu ly theo huong dan/hop dong voi khach san.
- Nha cung cap may chu/API: ben xu ly tiep theo hoac ben thu ba, phai duoc rang buoc hop dong.

Ho so cung neu quy trinh su co 4 buoc va moc thong bao cham nhat 72 gio. Truoc khi chay voi khach that, nhom phai co van phap ly/chuyen gia va doi chieu lai van ban con hieu luc tai thoi diem trien khai.

## 6. Khung do luong khong biet truoc ket qua

### 6.1 OCR tren 50 anh

**Muc tieu:** do kha nang doc dung theo tung truong, khong dong nhat voi ket qua check digit tren du lieu tong hop.

| Cot | Noi dung |
|---|---|
| `sample_id` | Ma mau, khong dung ten that |
| `source_type` | `synthetic` / `consented volunteer` |
| `image_condition` | Anh sang, mo, loang, goc chup |
| `mrz_detected` | Co/khong |
| `field_exact_match` | Ten, so ho chieu, quoc tich, ngay sinh, gioi tinh, ngay het han |
| `check_digit_result` | Dat/sai/khong xac dinh |
| `human_correction` | Co/khong va truong sua |
| `recapture_required` | Co/khong |
| `latency_ms` | Thoi gian xu ly |
| `image_deleted_at` | Thoi diem xoa anh |

Bang ket qua: **[CHO DIEN SO LIEU THUC TE CUA NHOM]** - khong dien truoc ty le OCR, so truong dung hay thoi gian trung binh.

### 6.2 Phan loai 200 yeu cau

| Cot | Noi dung |
|---|---|
| `request_id` | Ma mau |
| `language` | Viet/Anh/khac neu co |
| `gold_label` | Nhan chuan do nguoi gan |
| `risk_level` | Cap 1/2/3 theo khung trong ho so |
| `model_label` | Ket qua AI |
| `confidence` | Do tin cay |
| `emergency_rule_hit` | Co/khong |
| `human_correction` | Co/khong |
| `task_count` | So task tao ra |
| `latency_ms`, `token_in`, `token_out` | Do hieu nang va chi phi |
| `accepted_without_edit` | Co/khong |

Chi so xuat: accuracy theo nhan, ty le phai sua, ty le phat hien tu khoa nguy cap, thoi gian dieu phoi, chi phi/request. Tat ca ket qua: **[CHO DIEN SO LIEU THUC TE CUA NHOM]**.

### 6.3 Phong van 8-10 khach san

Khong dien san ket qua. Bo bieu mau can co:

- Vai tro nguoi tra loi, quy mo phong, loai khach, khu vuc.
- PMS/OTA dang dung va co xuat CSV/XLSX hay khong.
- Thoi gian check-in khach nuoc ngoai theo cach hien tai.
- Cach tiep nhan/giao viec va cach theo doi viec qua han.
- Muc do chap nhan import file, QR, human approval.
- Muc san sang thu nghiem va dieu kien can co co van/nghiep vu.
- 2-3 muc gia de test, khong ghi la gia ban chinh thuc.

Ket qua: **[CHO DIEN SO LIEU THUC TE CUA NHOM]**.

### 6.4 Chay song song tai khach san

Chi duoc dung tu "thu nghiem tai khach san" khi co dong y bang van ban. Neu chua co, video va bao cao phai ghi ro `demo tren du lieu mau`, khong dung ngon ngu nhu da co ket qua thuc dia.

## 7. Web App MVP - man hinh va kich ban demo

### 7.1 Man hinh toi thieu

1. Login va chon hotel scope.
2. Dashboard van hanh: arrivals, booking import can xu ly, khai bao sap qua han, task qua han.
3. Bookings: danh sach, tao thu cong, import CSV/XLSX, mapping, preview, error report.
4. Check-in: chon booking, chup anh, OCR result, highlight, review, confirm, export lodging data.
5. Guest portal: QR, danh muc yeu cau, free text, trang thai yeu cau.
6. Request board: classification, confidence, SOP, nguoi nhan, SLA, status, escalation.
7. Setup: phong, ca truc, SOP, nguong confidence, TTL anh.
8. Evidence export: xuat event/metrics theo mau; khong phai dashboard phan tich day du.

### 7.2 Kich ban demo duy nhat

1. Import mot file `PMS_export_demo.xlsx` co cac dong dat phong tong hop.
2. Preview cho thay dong hop le va mot dong loi; sua/bo qua theo luong nguoi dung.
3. Mo mot booking, quet anh ho chieu mau; hien truong OCR va mot truong can doi chieu.
4. Le tan xac nhan; he thong tao stay va bo du lieu xuat khai bao, trang thai `chua khai bao`.
5. Mo QR phong; khach chon them khan va go mo ta dieu hoa keu to.
6. Rule khong danh dau nguy cap; LLM tra ve hai viec; le tan xem confidence va bam duyet.
7. Task board hien hai task theo bo phan/ca truc, SLA va han.
8. Mo phong task gan qua han; hien nhac va escalation cho quan ly.
9. Ket thuc bang audit log va file metrics; neu chua co so lieu pilot thi hien badge `synthetic demo data`.

## 8. Su thong nhat cua 4 san pham nop

### 8.1 Bao cao du an - cau truc de xuat

1. Bia, thong tin nhom, tom tat 1 trang.
2. Gop y Vong 1 va cac thay doi da thuc hien.
3. Phan khuc 15-40 phong va ranh gioi overlay voi PMS/chuoi lon.
4. Hai diem nghen va quy trinh nghiep vu.
5. Kien truc he thong va data flow.
6. MVP: import booking, check-in MRZ, QR request, AI co kiem soat.
7. An toan, bao mat du lieu va gioi han phap ly theo ho so.
8. Phuong phap do: OCR 50, request 200, phong van 8-10, pilot 1-2 neu co.
9. Ket qua that va bang **[CHO DIEN SO LIEU THUC TE CUA NHOM]** cho muc chua co.
10. Business model, pricing experiment, tai chinh co chi phi nhan su.
11. Ke hoach co van va roadmap sau Vong 2.
12. Ruis ro, gioi han, loi cam ket.
13. Phu luc: data dictionary, test log, anh man hinh, trich dan [1]-[14].

Quy cach PDF: giu text/vector cho chu va so do; nen anh minh hoa; khong nhung video; kiem tra kich thuoc cuoi cung duoi 40 MB.

### 8.2 Slide PDF - cau truc de xuat

1. Title: HOSMIND AI va nhom CHAT LGTV.
2. Van de va doi tuong: khach san doc lap 15-40 phong.
3. Gop y Vong 1 -> cach sua trong Vong 2.
4. Vi tri san pham: overlay, khong thay PMS.
5. Luong 1: import booking -> check-in MRZ.
6. Luong 2: QR -> AI co kiem soat -> task/SLA.
7. Anh/chuyen canh web app dang chay.
8. An toan: human approval, emergency rule, no sensitive AI tools.
9. MVP acceptance criteria va link/video demo.
10. Do luong: OCR 50, request 200, interview 8-10; chi hien so da co.
11. Business model, pricing experiment, cost including labor.
12. Ke hoach co van, pilot va roadmap.
13. Limitations va next step.

Quy cach PDF: anh chup man hinh nen vua phai, khong nhung font/asset nang, khong nhung video; kiem tra duoi 25 MB.

### 8.3 Video demo toi da 5 phut

| Thoi gian | Hinh tren man hinh | Loi dan can chot |
|---|---|---|
| 0:00-0:20 | Title + mot cau dinh vi | "HOSMIND AI la lop tang toc van hanh nhe cho khach san doc lap, khong thay PMS." |
| 0:20-0:45 | File PMS/OTA export va trang Bookings | "Khach san khong phai bo PMS hien tai; nhan vien import CSV/XLSX va van co tao don thu cong." |
| 0:45-1:15 | Preview mapping, dong loi, xac nhan import | "Moi dong co provenance, bao loi va chi ghi sau khi nguoi dung xac nhan." |
| 1:15-2:10 | Check-in camera, OCR, check digit, highlight, confirm | "OCR chi goi y; nhan vien doi chieu anh goc va xac nhan truoc khi luu." |
| 2:10-2:35 | Trang lodging export, trang thai va nhac 12 gio | "He thong chuan bi du lieu de nguoi co tham quyen khai bao; ban dau khong tu dong nop thay." |
| 2:35-3:35 | Guest QR, nut yeu cau + free text, task tach hai viec | "Rule nguy cap chay truoc; free text moi goi LLM; confidence thap thi ve le tan." |
| 3:35-4:10 | Human approval, SOP, ca truc, SLA, escalation | "AI dieu phoi, con cac quyet dinh nhay cam van do nguoi co tham quyen." |
| 4:10-4:35 | Audit log, metrics export, badge synthetic/pilot | "Day la cach nhom do ket qua. So lieu chua co duoc de trong, khong dien gia." |
| 4:35-5:00 | Slide dinh vi, roadmap, loi ket | "Buoc tiep theo la do OCR tren 50 anh, phan loai 200 yeu cau, phong van 8-10 khach san va thu voi 1-2 co so neu duoc dong y." |

Quy tac bien tap: chi thay cac cau ve ket qua bang so do da co trong `evidence/`. Neu chua co pilot, phai doc ro `du lieu mau` hoac `chua co ket qua thuc te`.

## 9. Cau truc thu muc ma nguon nop Google Drive

```text
HOSMIND-AI-VONG-2/
├── 00_README/
│   ├── README.md
│   ├── demo-credentials.example.md
│   ├── scope-and-limitations.md
│   └── traceability-matrix.md
├── 01_SOURCE_CODE/
│   ├── apps/web/src/
│   │   ├── app/
│   │   ├── modules/bookings/
│   │   ├── modules/checkin/
│   │   ├── modules/guest-portal/
│   │   ├── modules/requests/
│   │   ├── modules/tasks/
│   │   ├── modules/setup/
│   │   └── shared/
│   ├── services/api/app/
│   │   ├── auth_tenant/
│   │   ├── hotel_setup/
│   │   ├── booking/
│   │   ├── checkin/
│   │   ├── lodging_export/
│   │   ├── guest_portal/
│   │   ├── request_orchestration/
│   │   ├── task_ops/
│   │   ├── audit_retention/
│   │   └── metrics_evidence/
│   ├── services/worker/
│   │   ├── ocr/
│   │   ├── llm/
│   │   ├── scheduler/
│   │   └── retention/
│   ├── packages/contracts/
│   ├── packages/ui/
│   └── tests/{unit,integration,e2e}/
├── 02_INFRA/
│   ├── docker/
│   ├── migrations/
│   ├── nginx-or-proxy/
│   ├── backup-and-retention/
│   └── deployment-runbook.md
├── 03_DEMO_DATA/
│   ├── booking-import-templates/
│   ├── synthetic-bookings/
│   ├── synthetic-request-cases/
│   ├── sample-mrz-consented-or-synthetic/
│   └── seed-demo-hotel/
├── 04_EVIDENCE/
│   ├── ocr-50/{protocol.md,ground-truth-template.csv,results.csv}
│   ├── requests-200/{labeling-guide.md,dataset-template.csv,results.csv}
│   ├── interviews-8-10/{interview-form.md,anonymized-summary.csv}
│   ├── pilot-1-2-hotels/consent-and-result-template.md
│   └── evidence-index.md
├── 05_DOCUMENTS/
│   ├── architecture/{system-architecture.md,data-dictionary.md,security-boundary.md,decision-log.md}
│   ├── report/
│   ├── slides/
│   └── video/{script.md,shot-list.md}
├── 06_SUBMISSION/
│   ├── HOSMIND_AI_Vong2_BaoCao.pdf
│   ├── HOSMIND_AI_Vong2_Slides.pdf
│   ├── HOSMIND_AI_Vong2_Demo.mp4
│   └── checksums.txt
├── .env.example
├── docker-compose.example.yml
└── LICENSE-AND-THIRD-PARTY-NOTICES.md
```

Quy tac Google Drive:

- Khong dua secret, token API, mat khau that hoac anh ho chieu that vao folder ma nguon.
- `03_DEMO_DATA` chi dung du lieu tong hop/du lieu da duoc phep dung.
- Du lieu pilot that neu co phai duoc an danh, tach quyen truy cap va ghi ro consent.
- Moi ban build demo co mot commit/tag va mot dong trong `traceability-matrix.md`.

## 10. Phan cong va ke hoach co van

Theo co cau da co trong ho so:

- 3 ban Khoa hoc may tinh: OCR, phan loai yeu cau, API, worker, database.
- 1 ban Ky thuat phan mem: web app, luong mobile, test E2E.
- 1 ban He thong thong tin: mapping booking, SOP, phong van, evidence va tai lieu.
- Ca nhom: demo, bao cao, slide, video, phan bien.
- Co van nganh luu tru: trang thai hien tai la **dang tim**, khong duoc ghi thanh da co cho den khi co xac nhan.

Goi co van can co 3 dau ra toi thieu: review SOP, review luong check-in/khai bao va review bang hoi phong van. Neu chua co co van, bao cao phai ghi dung la `ke hoach bo sung co van`, khong phai `da duoc co van xac nhan`.

## 11. Cac diem can nhom duyet truoc khi viet code

1. Chot HOSMIND AI la overlay, PMS/OTA la system of record.
2. Chot import CSV/XLSX la cach ket noi booking trong Vong 2; API truc tiep de sau.
3. Chot truong mapping toi thieu va mau file demo.
4. Chot nguong confidence va quy tac khi LLM loi/khong dung schema.
5. Chot SOP mau, bo phan, ca truc va SLA cho kich ban demo.
6. Chot TTL anh va role duoc xem du lieu giay to.
7. Chot bo mau do OCR 50, request 200, phong van 8-10; khong dien so truoc.
8. Chot 2-3 muc gia de phong van, chua goi la gia ban.
9. Chot ten/phan quyen co van neu da co thoa thuan.
10. Chot acceptance criteria va mot kich ban demo duy nhat truoc khi quay video.

## 12. Ket luan de phe duyet

Kien truc Vong 2 duoc de xuat la mot monorepo web app nho, multi-tenant theo `hotel_id`, chay tren VPS trong nuoc, co React/TypeScript, FastAPI, PostgreSQL, Redis worker, OCR tu chay va LLM adapter. Hai luong end-to-end la check-in MRZ va dieu phoi yeu cau; import CSV/XLSX la cau noi de khac phuc diem yeu "nhap tay booking" ma khong bien HOSMIND AI thanh PMS.

Bon san pham nop dung chung mot data flow, mot kich ban demo va mot ma tran truy xuat. Moi ket qua chua do duoc giu o dang placeholder `[CHO DIEN SO LIEU THUC TE CUA NHOM]`; khong co so lieu phong van, OCR, phan loai, pilot, gia ban hay hoan von nao duoc tu dien trong Vong 2.
