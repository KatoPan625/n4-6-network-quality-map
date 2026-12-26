# N4.6 – Kết quả kiểm thử hệ thống

- **Dự án:** HKDN UTH – VNPT NET, N4.6
- **Phạm vi:** Bản đồ số hiển thị chất lượng mạng di động 4G theo khu vực
- **Người phụ trách:** Vũ – Data/QA
- **Người review kỹ thuật:** An
- **Người review nghiệp vụ:** Đạt
- **Phiên bản:** 1.3
- **Ngày cập nhật:** 26/12/2026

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
| Pytest | 50/50 PASS (12/12); 53/53 PASS (26/12) | PASS |
| Bruno | 15/15 Tests PASS (12/12) | PASS |
| Ruff check | All checks passed! (12/12) | PASS |
| Ruff format | 25 files already formatted (12/12) | PASS |
| Kiểm tra tổng hợp độc lập | 15/15 lịch sử; 16/16 bổ sung ngày 26/12 | PASS |
| Rankings | 2 request Bruno và 3 trường hợp đối chiếu độc lập | PASS |
| CSV Export | 43.740/43.740 dòng đối chiếu độc lập với API (26/12) | PASS |
| Đối chiếu KPI Issue #40 | 16/16 trường hợp PASS (26/12) | PASS |
| Benchmark API | 11 endpoint, 1.100 request, 0 lỗi (26/12) | RECORDED |
| Frontend | Chưa xác nhận tích hợp hoàn chỉnh | PENDING |
| Tích hợp toàn hệ thống | Chưa xác nhận | PENDING |

Các kết quả được ghi nhận từ những lần chạy thực tế có log hoặc file minh chứng tương ứng.

Bruno ngày 12/12 đã chạy collection hiện tại gồm 15 request. Kết quả lần chạy trước 11/11 không còn được dùng làm kết quả hiện tại.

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

#### Pytest bổ sung ngày 26/12/2026

Lần chạy bổ sung trên branch Issue #40:

| Chỉ tiêu | Kết quả |
|---|---:|
| Tổng số test | 53 |
| Passed | 53 |
| Failed | 0 |
| Thời gian chạy | 77,65 giây |
| Cảnh báo | 1 StarletteDeprecationWarning |
| Exit code | 0 |
| Kết luận | PASS |

Cảnh báo liên quan đến việc sử dụng `httpx` với `starlette.testclient`; không làm thất bại bộ kiểm thử.

Log: `evidence/pytest_issue40_20261226.txt`.


### 4.2. Bruno API

Collection kiểm thử API được lưu tại `backend/bruno`.

Kết quả chạy collection ngày 12/12/2026:

| Chỉ tiêu | Kết quả |
|---|---:|
| Tổng request | 15 |
| Request Passed | 15 |
| Request Failed | 0 |
| Tests | 15/15 |
| Assertions | 0/0 |
| Thời gian chạy | 3.150 ms |
| Exit code | 0 |

**Trạng thái: PASS.**

Collection bao gồm các nhóm kiểm thử:

- Health DB.
- Danh sách KPI và nguồn dữ liệu.
- Danh sách tỉnh, phường.
- Giá trị KPI theo giờ và ngày.
- Chi tiết KPI theo khu vực.
- So sánh KPI.
- Kiểm tra KPI không hợp lệ.
- Kiểm tra tham số thời gian không hợp lệ.
- Rankings và trường hợp không hỗ trợ xếp hạng theo traffic.
- CSV Export và trường hợp thiếu tham số `to`.

Các request trả về HTTP 404 hoặc 422 trong những trường hợp kiểm thử lỗi được tính PASS khi đúng với kết quả kỳ vọng của kịch bản.

**Lưu ý:** Bruno ghi nhận 15/15 Tests PASS nhưng Assertions là 0/0. Không diễn giải kết quả này thành 15 assertions đã được thực thi.

Log: `evidence/bruno_run.txt`.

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

Mục tiêu là đối chiếu kết quả API với phép tính độc lập từ dữ liệu cell nguồn, kiểm tra phép tổng hợp và các trường thông tin trả về.

### 5.1. Kết quả kiểm tra lịch sử

Ngày chạy: 12/12/2026.

| API | Số trường hợp | Kết quả |
|---|---:|---|
| `/kpi-values` | 6 | 6/6 không sai lệch |
| `/compare` | 3 | 3/3 không sai lệch |
| `/regions/{code}/kpis` | 3 | 3/3 không sai lệch |
| `/rankings` | 3 | 3/3 không sai lệch |
| **Tổng cộng** | **15** | **15/15 không sai lệch** |

### 5.2. Đối chiếu độc lập bổ sung ngày 26/12/2026

Script `scripts/verify_issue40_reconciliation.py` đọc dữ liệu KPI cell trực tiếp từ PostgreSQL, tự tính kết quả tổng hợp và gọi API `/api/v1/kpi-values` để đối chiếu.

Phạm vi gồm 4 trường hợp đại diện, mỗi trường hợp kiểm tra đủ 4 KPI (`cssr`, `service_drop_all`, `user_throughput`, `traffic`):

| Trường hợp | Nguồn | Khu vực | Thời điểm |
|---|---|---|---|
| 1 | `SIM-4G-2026-10` | Phường 25750 | 15/10/2026 20:00 |
| 2 | `SIM-4G-2026-10` | Phường 25750 | 15/10/2026 23:00 |
| 3 | `SIM-4G-2026-10` | Tỉnh 79 | 15/10/2026 20:00 |
| 4 | `BE-SAMPLE` | Phường 25747 | 02/10/2026 20:00 |

Kết quả:

| Chỉ tiêu | Kết quả |
|---|---:|
| Số trường hợp | 16 |
| PASS | 16 |
| FAIL | 0 |
| Sai lệch ghi nhận | 0 |
| Exit code | 0 |
| Kết luận | PASS |

Phương pháp đối chiếu:
- `traffic` được tính bằng SUM.
- Ba KPI chất lượng được tính bằng trung bình có trọng số Traffic.
- So sánh giá trị độc lập với API trong sai số cho phép của script.
- Kiểm tra thêm `status`, `reason`, `cells_reported` và `cells_total`.

Phiên bản dữ liệu mô phỏng: `sim-4g-v1.1` đối với nguồn `SIM-4G-2026-10`; nguồn `BE-SAMPLE` được kiểm tra riêng.

Lưu ý: Đây là 4 trường hợp đại diện, không phải kiểm thử vét cạn mọi trạng thái dữ liệu hoặc mọi tổ hợp khu vực và thời gian.


#### Worked numerical examples

**Example 1 - SIM-4G-2026-10, ward 25750, CSSR, 15/10/2026 20:00**

Raw cell inputs:

| Cell | CSSR | Traffic |
|---|---:|---:|
| HCM-25750-1 | 89.151300 | 1.535400 |
| HCM-25750-2 | 87.481900 | 1.025000 |

Independent calculation:

- Weighted numerator: `226.551853520000`.
- Weighted denominator: `2.560400`.
- Independent result: `88.48299231370098422121543509`.
- API result: `88.48299231370099`.
- Absolute difference: approximately `5.78e-15`.

Formula:

`(89.151300 x 1.535400 + 87.481900 x 1.025000) / 2.560400`

**Example 2 - BE-SAMPLE, ward 25747, CSSR, 02/10/2026 20:00**

Raw cell inputs:

| Cell | CSSR | Traffic | CSSR input status |
|---|---:|---:|---|
| HCM-25747-1 | NULL | 2.505300 | missing |
| HCM-25747-2 | 97.927500 | 1.572500 | ok |

Independent calculation:

- Weighted numerator: `153.990993750000`.
- Weighted denominator: `1.572500`.
- Independent result: `97.927500`.
- API result: `97.9275`.
- Region status: `partial`.
- `cells_reported`: 1/2.

Formula:

`(97.927500 x 1.572500) / 1.572500 = 97.927500`

The missing CSSR value is excluded from the weighted calculation. Its traffic value is not included in the CSSR denominator.

**Additional BE-SAMPLE KPI calculations for the same ward and timestamp**

| KPI | Weighted numerator / SUM | Denominator | Independent result |
|---|---:|---:|---:|
| service_drop_all | 4.835220270000 | 4.077800 | 1.185742378243170336946392663 |
| user_throughput | 126.595927080000 | 4.077800 | 31.04515353376820834763843249 |
| traffic | SUM = 4.077800 | N/A | 4.077800 |

**Calculation and comparison rules**

- `traffic` is aggregated using SUM.
- `cssr`, `service_drop_all` and `user_throughput` use traffic-weighted averages.
- Only valid KPI inputs with valid traffic inputs are eligible for weighted calculations; only positive traffic contributes to the weighted denominator.
- No pre-rounding is applied before comparison.
- The script uses an absolute tolerance of `0.000001`.
- API comparison also checks `status`, `reason`, `cells_reported` and `cells_total`.

**Data method versions verified in PostgreSQL**

| Source | method_version | is_default |
|---|---|---|
| `SIM-4G-2026-10` | `sim-4g-v1.1` | true |
| `BE-SAMPLE` | `be-sample` | false |

Evidence: `evidence/verify_issue40_reconciliation_20261226.txt`.

These examples illustrate representative calculations. They do not constitute exhaustive testing of every region, timestamp or data-quality state.

### 5.3. Kết quả kiểm tra tổng hợp lịch sử

Script `scripts/verify_aggregation.py` đã ghi nhận 15/15 trường hợp PASS trong lần kiểm tra trước. Kết quả này được giữ lại như bằng chứng kiểm thử lịch sử.

### 5.4. Công cụ và minh chứng

| Hạng mục | File |
|---|---|
| Script đối chiếu lịch sử | `scripts/verify_aggregation.py` |
| Log đối chiếu lịch sử | `evidence/verify_aggregation.txt` |
| Script đối chiếu Issue #40 | `scripts/verify_issue40_reconciliation.py` |
| Log đối chiếu Issue #40 | `evidence/verify_issue40_reconciliation_20261226.txt` |

**Kết luận:** Hai lần đối chiếu độc lập đã ghi nhận lần lượt 15/15 và 16/16 trường hợp không sai lệch trong phạm vi kiểm thử tương ứng.

## 6. Kiểm thử CSV Export

Endpoint kiểm thử: `GET /api/v1/exports`.

### 6.1. Kiểm tra cấu trúc và định dạng CSV lịch sử

Ngày kiểm thử: 12/12/2026.

Kiểm tra CSV cấp tỉnh với KPI `cssr`, phạm vi ngày 15/10/2026:
- HTTP Status: 200.
- Content-Type: `text/csv; charset=utf-8`.
- UTF-8 BOM: Có.
- Số cột: 17.
- Số dòng dữ liệu: 34.
- Kết quả: PASS.

File lịch sử: `evidence/csv_export_sim_2026-10-15.csv`.

### 6.2. Kiểm tra dữ liệu phường và trường hợp đặc biệt lịch sử

Ngày kiểm thử: 12/12/2026.

Nguồn `BE-SAMPLE`, KPI `cssr`, cấp phường, theo giờ ngày 02/10/2026, khu vực 25747 và 25750.

| Tiêu chí | Kết quả |
|---|---|
| HTTP Status | 200 |
| Số dòng dữ liệu | 48 |
| Dữ liệu partial tại 25747 lúc 20:00 | Có, value = 97.9275 |
| 25750 lúc 20:00 | Value để trống, reason = `no_positive_traffic` |
| Thứ tự region_code và period | Đúng |
| Kết quả | PASS |

File lịch sử: `evidence/csv_export_missing_data.csv`.

### 6.3. Đối chiếu độc lập CSV Export với `/kpi-values`

Ngày chạy: 26/12/2026.

Script: `scripts/verify_issue40_csv.py`.

Script gửi yêu cầu tới endpoint export, sau đó đối chiếu từng dòng CSV với dữ liệu từ `/api/v1/kpi-values`. Phạm vi gồm hai nguồn `SIM-4G-2026-10`, `BE-SAMPLE`; cấp tỉnh, cấp phường; dữ liệu theo giờ và ngày; đủ bốn KPI.

Các phạm vi export gồm:
- SIM: dữ liệu ngày cấp tỉnh trong tháng 10/2026.
- SIM: dữ liệu ngày cấp phường trong tháng 10/2026.
- SIM: dữ liệu giờ cấp tỉnh ngày 15/10/2026.
- SIM: dữ liệu giờ cấp phường ngày 15/10/2026.
- BE-SAMPLE: dữ liệu ngày của phường 25747 trong phạm vi 01–03/10/2026.
- BE-SAMPLE: dữ liệu giờ của phường 25747 ngày 02/10/2026.

Kết quả đối chiếu:

| Chỉ tiêu | Kết quả |
|---|---:|
| Export requests | 24 |
| API requests | 540 |
| Tổng số dòng CSV đối chiếu | 43.740 |
| Dòng PASS | 43.740 |
| Dòng FAIL | 0 |
| UTF-8 BOM | Có |
| Kết luận | PASS |

Các trường được kiểm tra gồm 17 cột CSV, giá trị KPI, status, reason, quality_level, threshold_type, cells_reported, cells_total và region_name. Script cũng kiểm tra metadata, xử lý ô trống tương ứng với giá trị API `None`, và sai số giá trị số trong ngưỡng cho phép.

**Kết luận:** Đã hoàn thành đối chiếu độc lập toàn bộ 43.740 dòng CSV thuộc các phạm vi đã nêu với endpoint `/kpi-values`. Kết quả 43.740/43.740 PASS, không có dòng sai lệch.

Log: `evidence/verify_issue40_csv_20261226.txt`.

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

- Ngày chạy: 26/12/2026.
- Thời điểm ghi log: 09:18.
- Môi trường: Server local trên Windows.
- Máy chạy: `LEGION-5-PRO-HOANG-VU`.
- Nguồn dữ liệu: `SIM-4G-2026-10`.
- Quy mô dữ liệu: 34 tỉnh, 168 phường, 996 cell, 4 KPI, 720 giờ.
- Số lần chạy: 100 lần/endpoint.
- Số endpoint: 11.
- Tổng số request đo: 1.100.
- Số request lỗi: 0.
- HEAD tại thời điểm benchmark: `5e0d236169c364e0f1ebc44ef66889fa7c147106`.
- Lệnh: `uv run python .\scripts\bench_api.py 100`.

### 8.2. Kết quả đo ngày 26/12/2026

Đơn vị: ms.

| Endpoint | p50 | p95 | Max | Lỗi |
|---|---:|---:|---:|---:|
| GET `/regions` – 34 tỉnh | 19,5 | 24,1 | 28,2 | 0 |
| GET `/regions?level=ward` | 8,5 | 9,8 | 15,3 | 0 |
| GET `/kpi-values` – giờ, phường | 11,5 | 13,5 | 14,8 | 0 |
| GET `/kpi-values` – ngày, phường | 10,9 | 13,1 | 15,4 | 0 |
| GET `/regions/79/kpis` – 720 giờ | 65,3 | 74,6 | 89,2 | 0 |
| GET `/regions/79/kpis` – 30 ngày | 9,7 | 11,5 | 14,2 | 0 |
| GET `/compare` – ngày, tỉnh | 8,5 | 9,8 | 10,3 | 0 |
| GET `/rankings` – phường, 30 ngày | 83,5 | 106,6 | 124,9 | 0 |
| GET `/rankings` – tỉnh, 30 ngày | 21,9 | 24,1 | 27,9 | 0 |
| GET `/exports` – 30 ngày, phường | 156,3 | 172,7 | 206,1 | 0 |
| GET `/exports` – giờ, tỉnh, 1 ngày | 37,0 | 42,5 | 56,0 | 0 |

Exit code: 0.

### 8.3. Đối chiếu mục tiêu

| Endpoint | Mục tiêu p50 | Thực tế p50 | Đánh giá |
|---|---:|---:|---|
| `/regions` cấp tỉnh | ≤17 ms | 19,5 ms | Chưa đạt |
| `/regions` cấp phường | ≤5,7 ms | 8,5 ms | Chưa đạt |

Hai endpoint `/regions` cấp tỉnh và cấp phường tiếp tục chưa đạt mục tiêu p50. Các endpoint còn lại được ghi nhận làm baseline; chưa tự kết luận đạt hoặc không đạt do chưa có ngưỡng nghiệm thu tương ứng được xác nhận.

Benchmark được thực hiện trong môi trường local trên máy Windows. Kết quả phản ánh môi trường thử nghiệm tại thời điểm đo, không đại diện cho hiệu năng production. Các lần chạy khác nhau có thể dao động.

**Kết luận hiệu năng:** Đã đo 11 endpoint với 1.100 request, không có request lỗi. Hai chỉ tiêu PERF-01 và PERF-02 vẫn cần được phân tích và tối ưu.

Log: `evidence/bench_api_issue40_20261226.txt`.

Kết quả benchmark lịch sử ngày 11/12 được giữ trong `evidence/bench_baseline.txt`.

## 9. Danh sách lỗi và vấn đề cần theo dõi

| ID | Mô tả | Mức độ | Người phụ trách | Trạng thái |
|---|---|---|---|---|
| PERF-01 | p50 API `/regions` cấp tỉnh là 19,5 ms, vượt mục tiêu 17 ms | Cần theo dõi | Backend | Chưa xử lý |
| PERF-02 | p50 API `/regions` cấp phường là 8,5 ms, vượt mục tiêu 5,7 ms | Cần theo dõi | Backend | Chưa xử lý |
| TECH-01 | Pytest xuất hiện StarletteDeprecationWarning khi sử dụng httpx với TestClient | Thấp | Backend | Đã ghi nhận |

Các lần chạy đối chiếu KPI, CSV và benchmark ngày 26/12 có kết quả PASS trong phạm vi đã thực hiện. Việc này không thay thế kiểm thử vét cạn mọi trạng thái dữ liệu hoặc kiểm thử frontend/tích hợp toàn hệ thống.

## 10. Minh chứng kiểm thử

Tất cả đường dẫn dưới đây tính từ thư mục `backend/`.

### 10.1. Log và file kết quả

| Hạng mục | File minh chứng |
|---|---|
| QA dữ liệu | `evidence/qa_simulation_run.txt` |
| Pytest | `evidence/pytest_run.txt` |
| Pytest bổ sung 26/12 | `evidence/pytest_issue40_20261226.txt` |
| Bruno API | `evidence/bruno_run.txt` |
| Ruff check | `evidence/ruff_check.txt` |
| Ruff format | `evidence/ruff_format.txt` |
| Benchmark lịch sử | `evidence/bench_baseline.txt` |
| Benchmark Issue #40 ngày 26/12 | `evidence/bench_api_issue40_20261226.txt` |
| Git history | `evidence/git_log.txt` |
| Đối chiếu tổng hợp KPI lịch sử | `evidence/verify_aggregation.txt` |
| Cảnh báo đối chiếu KPI lịch sử | `evidence/verify_aggregation_warnings.txt` |
| Script đối chiếu KPI Issue #40 | `scripts/verify_issue40_reconciliation.py` |
| Log đối chiếu KPI Issue #40 | `evidence/verify_issue40_reconciliation_20261226.txt` |
| Script đối chiếu CSV Issue #40 | `scripts/verify_issue40_csv.py` |
| Log đối chiếu CSV Issue #40 | `evidence/verify_issue40_csv_20261226.txt` |
| CSV Export cấp tỉnh lịch sử | `evidence/csv_export_sim_2026-10-15.csv` |
| CSV Export dữ liệu thiếu cấp phường lịch sử | `evidence/csv_export_missing_data.csv` |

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

Tại ngày 26/12/2026, các kết quả kiểm thử và đối chiếu có minh chứng gồm:

- QA dữ liệu mô phỏng: 41/41 PASS (kết quả lịch sử đã ghi nhận ngày 11/12).
- Pytest: 50/50 PASS, 1 cảnh báo (kết quả lịch sử trong báo cáo).
- Pytest bổ sung ngày 26/12: 53/53 PASS, 1 cảnh báo, exit code 0.
- Bruno: 15/15 Tests PASS, exit code 0 (kết quả lịch sử trong báo cáo).
- Ruff check: PASS.
- Ruff format: PASS, 25 files đã đúng định dạng.
- Đối chiếu KPI lịch sử: 15/15 trường hợp không có sai lệch.
- Đối chiếu KPI bổ sung ngày 26/12: 16/16 PASS, 0 FAIL.
- Đối chiếu CSV với `/kpi-values`: 43.740/43.740 dòng PASS, 0 FAIL.
- Benchmark ngày 26/12: 11 endpoint, 1.100 request, 0 request lỗi.

Các hạng mục chưa hoàn tất:

- Frontend: cần xác nhận kiểm thử giao diện thực tế sau khi hoàn thành phần phụ thuộc Issue #41.
- Tích hợp toàn hệ thống: cần thực hiện kiểm thử liên thông thực tế.
- Hiệu năng: hai endpoint `/regions` cấp tỉnh và cấp phường chưa đạt mục tiêu p50.
- Trạng thái dữ liệu: các trường hợp đại diện đã được đối chiếu; chưa xem đây là kiểm thử vét cạn tất cả trạng thái và tổ hợp dữ liệu.

Benchmark ngày 26/12 ghi nhận p50 `/regions` cấp tỉnh là 19,5 ms và cấp phường là 8,5 ms, đều cao hơn mục tiêu tương ứng.

**Kết luận chung:** Các kiểm thử backend/API, đối chiếu KPI độc lập và đối chiếu CSV trong phạm vi đã thực hiện đều có kết quả và file minh chứng. Tuy nhiên, chưa đủ cơ sở để kết luận toàn bộ hệ thống N4.6 đã hoàn thành kiểm thử nghiệm thu do frontend và kiểm thử tích hợp toàn hệ thống chưa được xác nhận.

## 12. Lịch sử cập nhật

| Phiên bản | Ngày | Nội dung |
|---|---|---|
| 1.0 | 11/12/2026 | Tạo tài liệu tổng hợp kết quả kiểm thử ban đầu |
| 1.1 | 11/12/2026 | Cập nhật kết quả QA 41/41, Pytest 30/30, Bruno 11/11, Ruff, benchmark, Git history và danh sách minh chứng thực tế |
| 1.2 | 12/12/2026 | Cập nhật Pytest 50/50, Bruno 15/15, Ruff, đối chiếu độc lập 15/15, Rankings và kết quả kiểm thử CSV Export |
| 1.3 | 26/12/2026 | Bổ sung đối chiếu KPI độc lập 16/16, đối chiếu CSV với `/kpi-values` 43.740/43.740 dòng, benchmark 11 endpoint/1.100 request và cập nhật danh sách minh chứng Issue #40, Pytest bổ sung 53/53 PASS ngày 26/12 |
