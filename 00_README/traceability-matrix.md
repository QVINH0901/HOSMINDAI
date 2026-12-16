# Đối chiếu chức năng và kiểm thử

Đường dẫn trong bảng tính từ `01_SOURCE_CODE`. Mở [hướng dẫn thử API](../README.md) để chạy lại trên trình duyệt.

| Tình huống | Mã chính | Kiểm thử |
| --- | --- | --- |
| Đặt phòng và xác nhận lô | `services/api/app/booking/routes.py` | `tests/integration/test_bookings.py` |
| Bốn chữ số và vị trí chữ cái | `services/api/app/checkin/mrz_check.py` | `tests/unit/test_mrz.py` |
| Tiền xử lý ảnh, nhận phòng, xóa ảnh | `services/worker/ocr/reader.py`, `services/api/app/checkin/routes.py`, `services/worker/retention/cleanup.py` | `tests/e2e/test_stays.py` |
| Mốc nhắc và thứ tự trường CSV | `services/api/app/lodging_export/routes.py` | `tests/e2e/test_stays.py` |
| Cảnh báo trước LLM, lọc PII, dự phòng | `services/api/app/request_orchestration/agents.py`, `services/worker/llm/adapter.py` | `tests/unit/test_agents.py` |
| Phân ca, tách việc, khóa cấp 3, cảnh báo, xác nhận | `services/api/app/task_ops/routes.py`, `services/api/app/guest_portal/routes.py`, `services/worker/scheduler/jobs.py` | `tests/e2e/test_dispatch.py` |
| Phiên nhân viên, quyền khách và phân tách cơ sở | `services/api/app/auth_tenant/access.py`, `services/api/app/db.py` | `tests/e2e/test_dispatch.py`, `tests/e2e/test_stays.py` |
| Chạy lô, đo thời gian, xuất báo cáo | `services/api/app/metrics_evidence/routes.py` | `tests/integration/test_benchmarks.py` |
| Giao diện lễ tân, nhập lô và đối chiếu MRZ | `apps/web/src/modules/bookings`, `apps/web/src/modules/checkin` | `apps/web/tests/flows.spec.ts` |
| QR song ngữ, nhật ký và quyết định theo quyền | `apps/web/src/modules/guest-portal`, `apps/web/src/modules/requests`, `apps/web/src/modules/tasks` | `apps/web/tests/flows.spec.ts` |
| Đo mẫu, xuất CSV và JSON trên web | `apps/web/src/modules/benchmark` | `apps/web/tests/flows.spec.ts` |
| Hợp đồng OpenAPI, nhận phòng, QR và xuất dữ liệu qua Vite | `apps/web/src/shared/api.ts`, `packages/contracts/openapi.json` | `apps/web/tests/contract.spec.ts` |

Các mốc giờ trong kiểm thử SLA được điều khiển trong cơ sở dữ liệu tạm. Các lỗi mạng, phản hồi sai và phản hồi LLM hợp lệ được mô phỏng. Kiểm thử ảnh chạy mô hình cục bộ trên các ảnh tổng hợp đi kèm.
