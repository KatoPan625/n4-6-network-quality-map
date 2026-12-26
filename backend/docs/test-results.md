# N4.6 – Kết quả kiểm thử hệ thống

- **Dự án:** HKDN UTH – VNPT NET, N4.6
- **Phạm vi:** Bản đồ số hiển thị chất lượng mạng di động 4G theo khu vực
- **Người phụ trách:** Vũ – Data/QA
- **Người review kỹ thuật:** An
- **Người review nghiệp vụ:** Đạt
- **Phiên bản:** 1.4
- **Ngày cập nhật:** 27/12/2026

---

## 1. Mục đích

Tài liệu ghi nhận kết quả thực tế của các đợt kiểm thử hệ thống N4.6, bao gồm kiểm thử dữ liệu mô phỏng, backend/API, chất lượng mã nguồn, đối chiếu dữ liệu và hiệu năng.

Các tiêu chí và kịch bản kiểm thử chi tiết được quy định tại [`test-plan.md`](./test-plan.md).

**Lưu ý:**
- Kết quả PASS được ghi nhận khi có log hoặc minh chứng kiểm thử tương ứng.
- Benchmark được ghi nhận riêng theo số liệu thực tế, không mặc định đạt tiêu chí nghiệm thu.
- Những chức năng chưa triển khai hoặc chưa kiểm thử không được đánh dấu PASS.
- Bruno Tests và Assertions là hai chỉ số riêng biệt; không đồng nhất 15/15 Tests với 15 Assertions.

## 2. Tổng hợp kết quả

| Hạng mục | Kết quả đã ghi nhận | Trạng thái |
|---|---:|---|
| QA dữ liệu mô phỏng | 41/41 PASS (lần chạy 11/12) | PASS |
| Pytest | 50/50 PASS (12/12) | PASS |
| Bruno | 17/17 Tests PASS, 56/56 Assertions PASS (26/12) | PASS |
| Ruff check | All checks passed! (12/12) | PASS |
| Ruff format | 25 files already formatted (12/12) | PASS |
| Kiểm tra tổng hợp độc lập | 15/15 trường hợp, 0 sai lệch (12/12) | PASS |
| Rankings | 2 request Bruno và 3 trường hợp đối chiếu độc lập | PASS |
| CSV Export | HTTP 200, kiểm tra cấu trúc và dữ liệu CSV | PASS |
| Frontend | Chưa xác nhận tích hợp hoàn chỉnh | PENDING |
| Tích hợp toàn hệ thống | Chưa xác nhận | PENDING |

Các kết quả được ghi nhận từ những lần chạy thực tế có log hoặc file minh chứng tương ứng.

Bruno ngày 26/12/2026 đã chạy collection gồm 17 request: 17/17 Tests PASS, 56/56 Assertions PASS, 0 request lỗi. Log: `evidence/bruno_run_issue40_20261226.txt`.

Các hạng mục chưa thực hiện hoặc chưa có minh chứng tương ứng không được đánh dấu PASS.

## 3. Kết quả kiểm thử dữ liệu mô phỏng

Nguồn dữ liệu kiểm thử chính: `SIM-4G-2026-10`.

| Chỉ tiêu | Kết quả kỳ vọng | Kết quả ghi nhận |
|---|---:|---:|
| Số cell 4G | 996 | 996 |
| Số KPI | 4 | 4 |
| Số mốc thời gian | 720 giờ | 720 giờ |
| Tổng số bản ghi KPI | 2.868.480 | 2.868.480 |
| Khoảng thời gian | 01/10/2026 00:00 đến trước 31/10/2026 00:00 | Đã sinh đủ 720 giờ |

Các kịch bản dữ liệu đặc biệt phục vụ kiểm thử:

- Khu vực có chất lượng KPI thấp.
- Khu vực có sự cố mạng mô phỏng.
- Khu vực thiếu dữ liệu.
- Khu vực có dữ liệu không đầy đủ.
- Trường hợp lưu lượng bằng 0.
- Trường hợp dữ liệu KPI không hợp lệ.

**Kết quả QA ngày 11/12/2026:**

| Chỉ tiêu | Kết quả |
|---|---:|
| Tổng số tiêu chí | 41 |
| Số tiêu chí đạt | 41 |
| Số tiêu chí không đạt | 0 |
| Kết luận | PASS |

Log: `evidence/qa_simulation_run.txt`.

Lưu ý: Đây là kết quả QA của lần chạy đã ghi nhận ngày 11/12, không phải một lần chạy QA mới ngày 12/12.

## 4. Kết quả kiểm thử Backend/API

### 4.1. Pytest

Kết quả kiểm thử trên phiên bản main, chạy ngày 12/12/2026.

| Chỉ tiêu | Kết quả |
|---|---:|
| Tổng số test | 50 |
| Passed | 50 |
| Failed | 0 |
| Thời gian chạy | 99,66 giây |
| Cảnh báo | 1 StarletteDeprecationWarning |

**Trạng thái: PASS.**

Toàn bộ 50 test đều thành công. Cảnh báo `StarletteDeprecationWarning` được ghi nhận riêng, không làm thất bại lần chạy.

Log: `evidence/pytest_run.txt`.

### 4.2. Bruno API

Collection kiểm thử API được lưu tại `backend/bruno`.

Kết quả chạy collection ngày 26/12/2026:

| Chỉ tiêu | Kết quả |
|---|---:|
| Tổng request | 17 |
| Request Passed | 17 |
| Request Failed | 0 |
| Tests | 17/17 |
| Assertions | 56/56 |
| Thời gian chạy | 3.638 ms |
| Exit code | 0 |

**Trạng thái: PASS.**

Collection bao gồm các nhóm kiểm thử:

- Health DB.
- Danh sách KPI và nguồn dữ liệu.
- Danh sách tỉnh, phường.
- Giá trị KPI theo giờ và ngày.
- Chi tiết KPI theo khu vực.
- So sánh KPI, bao gồm sự hiện diện của `reason_a` và `reason_b`.
- Kiểm tra KPI không hợp lệ.
- Kiểm tra tham số thời gian không hợp lệ.
- Rankings và trường hợp không hỗ trợ xếp hạng theo traffic.
- CSV Export và trường hợp thiếu tham số `to`.
- Trạng thái `partial` của KPI cấp phường theo giờ và ngày.

Các request trả về HTTP 404 hoặc 422 trong những trường hợp kiểm thử lỗi được tính PASS khi đúng với kết quả kỳ vọng của kịch bản.

**Lưu ý:** Lần chạy có xuất hiện thông báo QuickJS engine crashed during cleanup; Bruno ghi nhận quá trình chạy không bị ảnh hưởng. Execution Summary vẫn PASS và exit code bằng 0.

Lệnh chạy: `bru.cmd run -r --env local`.

Commit nền lúc kiểm thử: `5e0d236`.

Log: `evidence/bruno_run_issue40_20261226.txt`.

### 4.3. Ruff

Kết quả kiểm tra ngày 12/12/2026:

| Hạng mục | Kết quả | Trạng thái |
|---|---|---|
| Ruff check | All checks passed! | PASS |
| Ruff format | 25 files already formatted | PASS |

Minh chứng:

- `evidence/ruff_check.txt`
- `evidence/ruff_format.txt`

## 5. Đối chiếu kết quả tính KPI

Mục tiêu là đối chiếu kết quả API với phép tính độc lập từ dữ liệu nguồn.

### 5.1. Kết quả kiểm tra

Ngày chạy: 12/12/2026.

| API | Số trường hợp | Kết quả |
|---|---:|---|
| `/kpi-values` | 6 | 6/6 không sai lệch |
| `/compare` | 3 | 3/3 không sai lệch |
| `/regions/{code}/kpis` | 3 | 3/3 không sai lệch |
| `/rankings` | 3 | 3/3 không sai lệch |
| **Tổng cộng** | **15** | **15/15 không sai lệch** |

- Tổng số trường hợp: 15.
- Số trường hợp sai lệch: 0.
- Exit code: 0.
- Kết luận: PASS.

### 5.2. Phạm vi đối chiếu

Kiểm tra hai nguồn dữ liệu `BE-SAMPLE` và `SIM-4G-2026-10`, ở cấp phường và tỉnh, theo giờ và ngày.

Các nội dung được kiểm tra:

- Traffic được tổng hợp bằng phép SUM.
- Ba KPI chất lượng được tính bằng trung bình có trọng số Traffic.
- Xử lý dữ liệu thiếu và dữ liệu không hợp lệ.
- Đối chiếu kết quả giữa dữ liệu cell và API.
- Đối chiếu các trường hợp Rankings.

### 5.3. Công cụ và minh chứng

- Script: `scripts/verify_aggregation.py`.
- Log: `evidence/verify_aggregation.txt`.
- Log cảnh báo: `evidence/verify_aggregation_warnings.txt`.

**Kết luận:** 15/15 trường hợp đối chiếu không ghi nhận sai lệch.

## 6. Kiểm thử CSV Export

Endpoint kiểm thử: `GET /api/v1/exports`.

Ngày kiểm thử: 12/12/2026.

### 6.1. Kiểm tra CSV cấp tỉnh

Tham số kiểm thử:

- KPI: `cssr`.
- Level: `province`.
- Period type: `day`.
- Khoảng thời gian: 15/10/2026.

| Tiêu chí | Kết quả |
|---|---|
| HTTP Status | 200 |
| Content-Type | `text/csv; charset=utf-8` |
| Content-Disposition | Đúng quy ước filename |
| UTF-8 BOM | Có |
| Số cột | 17 |
| Số dòng dữ liệu | 34 |
| Kết quả | PASS |

File: `evidence/csv_export_sim_2026-10-15.csv`.

### 6.2. Kiểm tra CSV cấp phường và dữ liệu thiếu

Tham số kiểm thử:

- KPI: `cssr`.
- Level: `ward`.
- Period type: `hour`.
- Ngày: 02/10/2026.
- Khu vực: `25747`, `25750`.
- Source: `BE-SAMPLE`.

| Tiêu chí | Kết quả |
|---|---|
| HTTP Status | 200 |
| Content-Type | `text/csv; charset=utf-8` |
| Số dòng dữ liệu | 48 |
| Số phường | 2 |
| Dữ liệu partial tại 25747 lúc 20:00 | Có, value = 97.9275 |
| Dữ liệu không có positive traffic tại 25750 lúc 20:00 | Value để trống, reason = `no_positive_traffic` |
| Thứ tự region_code và period | Đúng |
| Kết quả | PASS |

Các trường hợp dữ liệu đặc biệt tại 20:00:

| Region code | Value | Status | Reason |
|---|---:|---|---|
| 25747 | 97.9275 | partial | — |
| 25750 | Để trống | ok | no_positive_traffic |

Kết quả xác nhận giá trị thiếu được xuất dưới dạng ô trống thay vì tự chuyển thành 0.

File: `evidence/csv_export_missing_data.csv`.

### 6.3. Kết luận CSV Export

Các kiểm tra đã thực hiện xác nhận:

- Endpoint trả về HTTP 200.
- Content-Type đúng định dạng CSV.
- Filename theo quy ước.
- File CSV có UTF-8 BOM.
- Cấu trúc có đủ 17 cột.
- Số dòng dữ liệu đúng với phạm vi truy vấn.
- Trường hợp dữ liệu partial được thể hiện đúng.
- Trường hợp không có positive traffic có giá trị để trống.
- Dữ liệu được sắp xếp theo `region_code`, sau đó `period`.

**Trạng thái: PASS đối với các tiêu chí CSV đã kiểm tra.**

Chưa ghi nhận phép đối chiếu độc lập toàn bộ nội dung CSV với endpoint `/kpi-values`; không xem đây là tiêu chí đã hoàn thành.

## 7. Frontend và kiểm thử tích hợp

| Nội dung | Trạng thái |
|---|---|
| Hiển thị bản đồ theo khu vực trên frontend | PLANNED |
| Hiển thị chất lượng KPI | PLANNED |
| Lọc theo thời gian và KPI | PLANNED |
| Hiển thị chi tiết tỉnh/phường | PLANNED |
| Kiểm tra dữ liệu Frontend so với API | PLANNED |
| Kiểm tra luồng dữ liệu toàn hệ thống | PLANNED |

Đã có ảnh preview dữ liệu bản đồ phường được dựng từ API:

`evidence/2026-12-11_e2e_ward_map_preview.png`

Ảnh này là preview từ dữ liệu API, không phải ảnh chụp xác nhận frontend đã tích hợp hoàn chỉnh.

Cập nhật kết quả kiểm thử frontend và tích hợp sau khi thực hiện kiểm thử thực tế.

## 8. Hiệu năng

### 8.1. Điều kiện benchmark

- Ngày chạy: 11/12/2026.
- Môi trường: Server local.
- Máy chạy: `LEGION-5-PRO-HOANG-VU`.
- Nguồn dữ liệu: `SIM-4G-2026-10`.
- Quy mô dữ liệu: 34 tỉnh, 168 phường, 996 cell, 4 KPI, 720 giờ.
- Số lần chạy: 100 lần/endpoint.
- Tổng số request đo: 700.
- Số request lỗi: 0.
- HEAD hiện tại khi rà soát tài liệu: `9f3dee53672110de3d5088f6f37889650d4a006d` (11/12/2026).
- Commit gần nhất thay đổi `backend/scripts/bench_api.py` trước thời điểm benchmark: `985850807a964b99c570207bc4244ab125c4f2c8` (27/11/2026, PR #13).
- Lưu ý: Chưa có log Git xác nhận trực tiếp commit HEAD tại thời điểm chạy benchmark ngày 11/12/2026.

### 8.2. Kết quả đo

Đơn vị: ms.

| Endpoint | p50 | p95 | Max | Lỗi |
|---|---:|---:|---:|---:|
| GET `/regions` – 34 tỉnh | 19,9 | 22,6 | 48,6 | 0 |
| GET `/regions?level=ward` | 7,7 | 8,6 | 41,2 | 0 |
| GET `/kpi-values` – giờ, phường | 10,7 | 12,9 | 36,5 | 0 |
| GET `/kpi-values` – ngày, phường | 11,1 | 13,6 | 36,0 | 0 |
| GET `/regions/79/kpis` – 720 giờ | 60,3 | 68,8 | 112,2 | 0 |
| GET `/regions/79/kpis` – 30 ngày | 10,3 | 12,4 | 22,1 | 0 |
| GET `/compare` – ngày, tỉnh | 9,0 | 11,1 | 12,8 | 0 |

### 8.3. Đối chiếu mục tiêu

| Endpoint | Mục tiêu p50 | Thực tế p50 | Đánh giá |
|---|---:|---:|---|
| `/regions` cấp tỉnh | ≤17 ms | 19,9 ms | Chưa đạt |
| `/regions` cấp phường | ≤5,7 ms | 7,7 ms | Chưa đạt |

**Lưu ý về môi trường đo:**

Benchmark được thực hiện trên Windows với môi trường local. Việc sử dụng `localhost` có thể phát sinh thêm độ trễ do quá trình phân giải địa chỉ IPv6 (`::1`). Có thể thử sử dụng `127.0.0.1` trong lần benchmark tiếp theo để đối chiếu.

Do đó, cần phân biệt độ trễ đo được trong môi trường thử nghiệm với hiệu năng thực tế của endpoint. Công cụ `bench_api.py` có thể được cải tiến trong đợt kiểm thử tiếp theo.

Hai endpoint trên chưa đáp ứng mục tiêu p50 trong kế hoạch kiểm thử.

Các endpoint còn lại được ghi nhận làm baseline. Chưa tự kết luận đạt hoặc không đạt do chưa có ngưỡng nghiệm thu tương ứng được xác nhận.

**Kết luận hiệu năng:** Đã hoàn thành đo baseline trong môi trường lab, không có request lỗi. Cần tiếp tục phân tích và tối ưu hai endpoint `/regions` cấp tỉnh và cấp phường, sau đó chạy benchmark lại để đánh giá.

Log: `evidence/bench_baseline.txt`.

Ảnh: `evidence/2026-12-11_bench_baseline.png`.

## 9. Danh sách lỗi và vấn đề cần theo dõi

| ID | Mô tả | Mức độ | Người phụ trách | Trạng thái |
|---|---|---|---|---|
| PERF-01 | p50 API `/regions` cấp tỉnh là 19,9 ms, vượt mục tiêu 17 ms | Cần theo dõi | Backend | Chưa xử lý |
| PERF-02 | p50 API `/regions` cấp phường là 7,7 ms, vượt mục tiêu 5,7 ms | Cần theo dõi | Backend | Chưa xử lý |
| TECH-01 | Pytest xuất hiện StarletteDeprecationWarning khi sử dụng httpx với TestClient | Thấp | Backend | Đã ghi nhận |

Chưa ghi nhận lỗi làm thất bại các lần chạy QA, Pytest, Bruno và đối chiếu tổng hợp đã nêu trong tài liệu.

## 10. Minh chứng kiểm thử

Tất cả đường dẫn dưới đây tính từ thư mục `backend/`.

### 10.1. Log và file kết quả

| Hạng mục | File minh chứng |
|---|---|
| QA dữ liệu | `evidence/qa_simulation_run.txt` |
| Pytest | `evidence/pytest_run.txt` |
| Bruno API | `evidence/bruno_run.txt` |
| Ruff check | `evidence/ruff_check.txt` |
| Ruff format | `evidence/ruff_format.txt` |
| Benchmark | `evidence/bench_baseline.txt` |
| Git history | `evidence/git_log.txt` |
| Đối chiếu tổng hợp KPI | `evidence/verify_aggregation.txt` |
| Cảnh báo đối chiếu KPI | `evidence/verify_aggregation_warnings.txt` |
| CSV Export cấp tỉnh | `evidence/csv_export_sim_2026-10-15.csv` |
| CSV Export dữ liệu thiếu cấp phường | `evidence/csv_export_missing_data.csv` |

### 10.2. Ảnh minh chứng

| Hạng mục | File ảnh | Nội dung |
|---|---|---|
| API KPI | `evidence/2026-12-11_api_kpi_values_partial.png` | Response API trong trường hợp dữ liệu thiếu |
| Preview bản đồ | `evidence/2026-12-11_e2e_ward_map_preview.png` | Preview dữ liệu phường từ API |
| Swagger | `evidence/2026-12-11_swagger_docs.png` | Tài liệu API |
| Pytest | `evidence/2026-12-11_pytest.png` | Kết quả kiểm thử Pytest |
| Bruno | `evidence/2026-12-11_bruno_run.png` | Ảnh kết quả Bruno lần chạy trước |
| Benchmark | `evidence/2026-12-11_bench_baseline.png` | Kết quả đo hiệu năng |
| Git history | `evidence/2026-12-11_git_log.png` | Lịch sử commit |

Lưu ý: Ảnh Bruno ngày 11/12 là minh chứng của lần chạy cũ; kết quả Bruno ngày 12/12 được xác nhận bằng log `evidence/bruno_run.txt`.

Các minh chứng frontend và video demo tích hợp sẽ được bổ sung sau khi hoàn thành kiểm thử frontend.

## 11. Kết luận

Tại ngày 26/12/2026, tài liệu được cập nhật thêm kết quả Bruno API; các kết quả kiểm thử trước đó vẫn giữ theo ngày chạy và minh chứng tương ứng:

- QA dữ liệu mô phỏng: 41/41 PASS (lần chạy đã ghi nhận ngày 11/12).
- Pytest: 50/50 PASS, 1 cảnh báo.
- Bruno: 17/17 Tests PASS, 56/56 Assertions PASS, exit code 0 (chạy ngày 26/12).
- Ruff check: PASS.
- Ruff format: PASS, 25 files đã đúng định dạng.
- Đối chiếu độc lập: 15/15 trường hợp không có sai lệch.
- Rankings: đã kiểm tra qua Bruno và script đối chiếu độc lập.
- CSV Export: PASS đối với các tiêu chí cấu trúc, định dạng, dữ liệu thiếu, dữ liệu partial và thứ tự dòng đã kiểm tra.
- Benchmark: 7 endpoint, 700 request đo, không có request lỗi.

Các hạng mục chưa hoàn tất:

- Frontend: cần xác nhận kiểm thử giao diện thực tế.
- Tích hợp toàn hệ thống: cần thực hiện kiểm thử liên thông.
- CSV Export: chưa thực hiện đối chiếu độc lập toàn bộ nội dung với `/kpi-values`.
- Hiệu năng: cần tiếp tục tối ưu hai endpoint `/regions` cấp tỉnh và cấp phường.

Benchmark hiện tại cho thấy hai chỉ tiêu p50 của API `/regions` cấp tỉnh và cấp phường chưa đạt mục tiêu trong kế hoạch.

**Kết luận chung:** Các kiểm thử backend/API, đối chiếu dữ liệu và CSV Export trong phạm vi đã thực hiện đều có kết quả đạt và có minh chứng. Tuy nhiên, chưa đủ cơ sở để kết luận toàn bộ hệ thống N4.6 đã hoàn thành kiểm thử nghiệm thu do frontend và kiểm thử tích hợp toàn hệ thống vẫn chưa được xác nhận.

---

## 12. Lịch sử cập nhật

| Phiên bản | Ngày | Nội dung |
|---|---|---|
| 1.0 | 11/12/2026 | Tạo tài liệu tổng hợp kết quả kiểm thử ban đầu |
| 1.1 | 11/12/2026 | Cập nhật kết quả QA 41/41, Pytest 30/30, Bruno 11/11, Ruff, benchmark, Git history và danh sách minh chứng thực tế |
| 1.2 | 12/12/2026 | Cập nhật Pytest 50/50, Bruno 15/15, Ruff, đối chiếu độc lập 15/15, Rankings và kết quả kiểm thử CSV Export |
| 1.3 | 26/12/2026 | Cập nhật Bruno 17/17 Tests, 56/56 Assertions; bổ sung kiểm thử trạng thái partial theo giờ và ngày; lưu log Issue #40 |

<!-- ISSUE40-PR75-VERIFICATION-UPDATE -->

## C?p nh?t k?t qu? x?c minh Issue #40 ? PR #75

**Ngày cập nhật:** 27/12/2026
**Ph?m vi:** ??i chi?u ??c l?p KPI t?ng h?p, CSV Export, ki?m th? v? benchmark backend.

### 1. K?t qu? ki?m th?

| H?ng m?c | K?t qu? | Tr?ng th?i |
|---|---:|---|
| Pytest backend | 54/54 passed | PASS |
| Ruff check | All checks passed | PASS |
| Ruff format | 29 files already formatted | PASS |
| Bruno API collection | 17/17 tests, 56/56 assertions | PASS |
| KPI reconciliation ??c l?p | 16/16 | PASS |
| CSV ??i chi?u v?i API | 43.740/43.740 rows | PASS |

Pytest c? 1 c?nh b?o `StarletteDeprecationWarning` li?n quan ??n vi?c s? d?ng `httpx` v?i `starlette.testclient`. C?nh b?o kh?ng l?m th?t b?i ki?m th?.

### 2. ??i chi?u KPI t?ng h?p

Reviewer ?? x?c minh ??c l?p k?t qu? ??i chi?u KPI t?ng h?p: **16/16 tr??ng h?p PASS**.

C?c tr??ng h?p ki?m tra bao g?m d? li?u ??u v?o, m?u s? t?nh to?n v? c?ch x? l? cell thi?u d? li?u. K?t qu? ???c ??i chi?u v?i logic t?ng h?p c?a API.

### 3. ??i chi?u CSV Export

Verifier ki?m tra d? li?u CSV v?i API tr?n to?n b? c?c m?c th?i gian d? ki?n, kh?ng ch? nh?ng m?c xu?t hi?n trong CSV.

| Ch? ti?u | K?t qu? |
|---|---:|
| S? ph?m vi ki?m tra | 6 |
| S? l??t export | 24 |
| S? API calls | 540 |
| S? m?c th?i gian d? ki?n m?i ph?m vi | 135 |
| S? d?ng d? li?u CSV | 43.740 |
| S? d?ng ??i chi?u th?nh c?ng | 43.740 |
| D?ng CSV tr?ng l?p | 0 |
| S? l?i ??i chi?u | 0 |

**K?t lu?n:** PASS ? 43.740/43.740 d?ng kh?p API. Verifier ki?m tra t?p `region_code` t?i t?ng m?c th?i gian, s? m?c th?i gian d? ki?n, d? li?u thi?u, d? li?u th?a, b?n ghi tr?ng v? c?c gi? tr? KPI.

### 4. Benchmark API

M?i tr??ng: `LEGION-5-PRO-HOANG-VU`; 100 l?n ?o m?i endpoint; d? li?u `SIM-4G-2026-10` g?m 34 t?nh, 168 ph??ng, 996 cell, 4 KPI v? 720 gi?.

| Endpoint | p50 (ms) | p95 (ms) | Max (ms) | Errors |
|---|---:|---:|---:|---:|
| GET /regions ? province | 19.5 | 24.1 | 28.2 | 0 |
| GET /regions ? ward | 8.5 | 9.8 | 15.3 | 0 |
| GET /kpi-values ? hour, ward | 11.5 | 13.5 | 14.8 | 0 |
| GET /kpi-values ? day, ward | 10.9 | 13.1 | 15.4 | 0 |
| GET /regions/79/kpis ? 720 hours | 65.3 | 74.6 | 89.2 | 0 |
| GET /regions/79/kpis ? 30 days | 9.7 | 11.5 | 14.2 | 0 |
| GET /compare ? day, province | 8.5 | 9.8 | 10.3 | 0 |
| GET /rankings ? ward, 30 days | 83.5 | 106.6 | 124.9 | 0 |
| GET /rankings ? province, 30 days | 21.9 | 24.1 | 27.9 | 0 |
| GET /exports ? 30 days, ward | 156.3 | 172.7 | 206.1 | 0 |
| GET /exports ? hour, province, 1 day | 37.0 | 42.5 | 56.0 | 0 |

T?ng c?ng: **1.100 requests, 0 errors**.

### 5. ??nh gi? m?c ti?u hi?u n?ng

| M? | Endpoint | M?c ti?u p50 | Th?c t? p50 | ??nh gi? |
|---|---|---:|---:|---|
| PERF-01 | GET /regions ? province | 17 ms | 19.5 ms | Ch?a ??t |
| PERF-02 | GET /regions ? ward | 5.7 ms | 8.5 ms | Ch?a ??t |

Hai m?c ti?u tr?n ch?a ??t ng??ng p50 ?? xu?t. C?c endpoint benchmark c?n l?i kh?ng ghi nh?n l?i trong 100 l?n ?o m?i endpoint. Kh?ng k?t lu?n to?n b? m?c ti?u hi?u n?ng ?? ??t.

### 6. Ghi ch? v? minh ch?ng

Hai file log benchmark v? pytest ???c gi? ? m?y ch?y ki?m th?, kh?ng ??a v?o Git tracking theo y?u c?u review. K?t qu? trong t?i li?u ph?n ?nh l?n ch?y ng?y 26/12/2026 v? x?c minh CSV ng?y 27/12/2026.

### 7. L?ch s? c?p nh?t

| Phi?n b?n | Ng?y | N?i dung |
|---|---|---|
| 1.4 | 27/12/2026 | B? sung k?t qu? x?c minh ??c l?p KPI 16/16, CSV 43.740/43.740, Pytest 54/54, Ruff, benchmark v? ??nh gi? c?c m?c ti?u PERF. |
