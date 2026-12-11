# N4.6 – Kết quả kiểm thử hệ thống

- **Dự án:** HKDN UTH – VNPT NET, N4.6
- **Phạm vi:** Bản đồ số hiển thị chất lượng mạng di động 4G theo khu vực
- **Người phụ trách:** Vũ – Data/QA
- **Người review kỹ thuật:** An
- **Người review nghiệp vụ:** Đạt
- **Phiên bản:** 1.1
- **Ngày cập nhật:** 11/12/2026

---

## 1. Mục đích

Tài liệu ghi nhận kết quả thực tế của các đợt kiểm thử hệ thống N4.6, bao gồm kiểm thử dữ liệu mô phỏng, backend/API, chất lượng mã nguồn và hiệu năng.

Các tiêu chí và kịch bản kiểm thử chi tiết được quy định tại [`test-plan.md`](./test-plan.md).

**Lưu ý:**
- Kết quả PASS được ghi nhận khi có log kiểm thử tương ứng.
- Benchmark được ghi nhận riêng theo số liệu thực tế, không mặc định đạt tiêu chí nghiệm thu.
- Những chức năng chưa triển khai hoặc chưa kiểm thử không được đánh dấu PASS.

## 2. Tổng hợp kết quả

| Hạng mục | Kết quả ngày 11/12/2026 | Trạng thái |
|---|---:|---|
| QA dữ liệu mô phỏng | 41/41 | PASS |
| Pytest backend | 30 passed | PASS |
| Bruno API | 11/11 requests | PASS |
| Ruff check | All checks passed | PASS |
| Ruff format | 21 files already formatted | PASS |
| Benchmark API | 7 endpoint, 0 lỗi HTTP | Đã đo – 2 chỉ tiêu p50 chưa đạt |
| Đối chiếu KPI độc lập | Chưa có kết quả tổng hợp | PLANNED |
| Kiểm thử frontend | Chưa tổng hợp | PLANNED |
| Kiểm thử tích hợp toàn hệ thống | Chưa tổng hợp | PLANNED |
| CSV Export | Chờ chức năng được triển khai | BLOCKED |

## 3. Kết quả kiểm thử dữ liệu mô phỏng

Nguồn dữ liệu kiểm thử chính: `SIM-4G-2026-10`.

| Chỉ tiêu | Kết quả kỳ vọng | Kết quả ghi nhận |
|---|---:|---:|
| Số cell 4G | 996 | 996 |
| Số KPI | 4 | 4 |
| Số mốc thời gian | 720 giờ | 720 giờ |
| Tổng số bản ghi KPI | 2.868.480 | 2.868.480 |
| Khoảng thời gian | 01/10–31/10/2026 | Đã sinh đủ 720 giờ |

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

## 4. Kết quả kiểm thử Backend/API

### 4.1. Pytest

| Chỉ tiêu | Kết quả |
|---|---:|
| Tổng số test | 30 |
| Passed | 30 |
| Failed | 0 |
| Thời gian chạy | 45,67 giây |
| Cảnh báo | 1 StarletteDeprecationWarning |

**Kết luận:** PASS – toàn bộ 30 test thành công.

Cảnh báo liên quan đến việc sử dụng `httpx` với `starlette.testclient` đã được ghi nhận, không làm thất bại lần chạy.

Log: `evidence/pytest_run.txt`.

### 4.2. Bruno API

Đã thực hiện kiểm thử 11 request trong collection `backend/bruno`:

| STT | Request | HTTP kỳ vọng | Kết quả |
|---:|---|---:|---|
| 01 | Health DB | 200 | PASS |
| 02 | KPI list | 200 | PASS |
| 03 | Sources | 200 | PASS |
| 04 | Regions tỉnh | 200 | PASS |
| 05 | Regions phường | 200 | PASS |
| 06 | KPI values giờ | 200 | PASS |
| 07 | KPI values ngày | 200 | PASS |
| 08 | Region detail | 200 | PASS |
| 09 | Compare | 200 | PASS |
| 10 | Unknown KPI | 404 | PASS |
| 11 | Giờ lẻ | 422 | PASS |

**Tổng hợp lần chạy ngày 11/12/2026:**

- Requests: 11/11 Passed.
- Tests: 11/11.
- Assertions: 0/0.
- Thời gian chạy trong lần lưu log: 1.528 ms.

Lưu ý: Bộ Bruno hiện xác nhận các HTTP status code theo test script; chưa có assertion kiểm tra sâu nội dung response.

Log: `evidence/bruno_run.txt`.

### 4.3. Ruff

| Hạng mục | Kết quả | Trạng thái |
|---|---|---|
| Ruff check | All checks passed! | PASS |
| Ruff format | 21 files already formatted | PASS |

Minh chứng:
- `evidence/ruff_check.txt`
- `evidence/ruff_format.txt`

## 5. Đối chiếu kết quả tính KPI

Mục tiêu là đối chiếu kết quả API với phép tính độc lập từ dữ liệu nguồn.

| Nội dung | Trạng thái |
|---|---|
| Kiểm tra traffic bằng phép SUM | PLANNED |
| Kiểm tra KPI chất lượng bằng trung bình có trọng số traffic | PLANNED |
| Kiểm tra trường hợp thiếu dữ liệu | PLANNED |
| Kiểm tra trường hợp không có traffic dương | PLANNED |
| Kiểm tra kết quả tổng hợp tỉnh/phường | PLANNED |

Nguyên tắc đối chiếu:

- `traffic`: tính tổng.
- `cssr`, `service_drop_all`, `user_throughput`: tính trung bình có trọng số traffic hợp lệ.
- Nếu không có traffic dương để tính trọng số, kết quả KPI chất lượng là `NULL`.
- Không tự gán giá trị KPI cho trường hợp thiếu dữ liệu.

**Lưu ý:** Các kịch bản dữ liệu thiếu và traffic bằng 0 đã được kiểm tra trong QA dữ liệu; điều này không thay thế cho việc đối chiếu độc lập kết quả tính toán của API.

## 6. Frontend và kiểm thử tích hợp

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

## 7. Hiệu năng

### 7.1. Điều kiện benchmark

- Ngày chạy: 11/12/2026.
- Môi trường: Server local.
- Máy chạy: `LEGION-5-PRO-HOANG-VU`.
- Nguồn dữ liệu: `SIM-4G-2026-10`.
- Quy mô dữ liệu: 34 tỉnh, 168 phường, 996 cell, 4 KPI, 720 giờ.
- Số lần chạy: 100 lần/endpoint.
- Tổng số request đo: 700.
- Số request lỗi: 0.

### 7.2. Kết quả đo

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

### 7.3. Đối chiếu mục tiêu

| Endpoint | Mục tiêu p50 | Thực tế p50 | Đánh giá |
|---|---:|---:|---|
| `/regions` cấp tỉnh | ≤17 ms | 19,9 ms | Chưa đạt |
| `/regions` cấp phường | ≤5,7 ms | 7,7 ms | Chưa đạt |

Hai endpoint trên chưa đáp ứng mục tiêu p50 trong kế hoạch kiểm thử.

Các endpoint còn lại được ghi nhận làm baseline. Chưa tự kết luận đạt hoặc không đạt do chưa có ngưỡng nghiệm thu tương ứng được xác nhận.

**Kết luận hiệu năng:** Đã hoàn thành đo baseline trong môi trường lab, không có request lỗi. Cần tiếp tục phân tích và tối ưu hai endpoint `/regions` cấp tỉnh và cấp phường, sau đó chạy benchmark lại để đánh giá.

Log: `evidence/bench_baseline.txt`.

Ảnh: `evidence/2026-12-11_bench_baseline.png`.

## 8. Chức năng chưa kiểm thử

| Chức năng | Lý do | Trạng thái |
|---|---|---|
| CSV Export | Chờ triển khai và thống nhất hợp đồng API | BLOCKED |
| Xếp hạng khu vực chất lượng kém | Chờ hoàn thiện API và tham số | BLOCKED |

Không ghi nhận PASS cho các chức năng chưa được triển khai hoặc chưa có hợp đồng API thống nhất.

## 9. Danh sách lỗi và vấn đề cần theo dõi

| ID | Mô tả | Mức độ | Người phụ trách | Trạng thái |
|---|---|---|---|---|
| PERF-01 | p50 API `/regions` cấp tỉnh là 19,9 ms, vượt mục tiêu 17 ms | Cần theo dõi | Backend | Chưa xử lý |
| PERF-02 | p50 API `/regions` cấp phường là 7,7 ms, vượt mục tiêu 5,7 ms | Cần theo dõi | Backend | Chưa xử lý |
| TECH-01 | Pytest xuất hiện StarletteDeprecationWarning khi sử dụng httpx với TestClient | Thấp | Backend | Đã ghi nhận |

Chưa ghi nhận lỗi chức năng làm thất bại các lần chạy QA, Pytest hoặc Bruno ngày 11/12/2026.

## 10. Minh chứng kiểm thử

Tất cả đường dẫn dưới đây tính từ thư mục `backend/`.

### 10.1. Log kiểm thử

| Hạng mục | File minh chứng |
|---|---|
| QA dữ liệu | `evidence/qa_simulation_run.txt` |
| Pytest | `evidence/pytest_run.txt` |
| Bruno API | `evidence/bruno_run.txt` |
| Ruff check | `evidence/ruff_check.txt` |
| Ruff format | `evidence/ruff_format.txt` |
| Benchmark | `evidence/bench_baseline.txt` |
| Git history | `evidence/git_log.txt` |

### 10.2. Ảnh minh chứng

| Hạng mục | File ảnh | Nội dung |
|---|---|---|
| API KPI | `evidence/2026-12-11_api_kpi_values_partial.png` | Response API trong trường hợp dữ liệu thiếu |
| Preview bản đồ | `evidence/2026-12-11_e2e_ward_map_preview.png` | Preview dữ liệu phường từ API |
| Swagger | `evidence/2026-12-11_swagger_docs.png` | Tài liệu API |
| Pytest | `evidence/2026-12-11_pytest.png` | Kết quả kiểm thử Pytest |
| Bruno | `evidence/2026-12-11_bruno_run.png` | Kết quả 11 request Bruno |
| Benchmark | `evidence/2026-12-11_bench_baseline.png` | Kết quả đo hiệu năng |
| Git history | `evidence/2026-12-11_git_log.png` | Lịch sử commit |

Các minh chứng frontend và video demo tích hợp sẽ được bổ sung sau khi hoàn thành kiểm thử frontend.

## 11. Kết luận

Tại ngày 11/12/2026, các kết quả kiểm thử đã thực hiện và có log minh chứng:

- QA dữ liệu mô phỏng: 41/41 PASS.
- Pytest backend: 30/30 PASS.
- Bruno API: 11/11 request PASS.
- Ruff check: PASS.
- Ruff format: PASS.
- Benchmark: 7 endpoint, 700 request đo, không có request lỗi.

Tuy nhiên, benchmark cho thấy hai chỉ tiêu p50 của API `/regions` cấp tỉnh và cấp phường chưa đạt mục tiêu trong kế hoạch. Đây là các vấn đề cần tiếp tục theo dõi và tối ưu.

Các hạng mục đối chiếu KPI độc lập, frontend, tích hợp toàn hệ thống, CSV Export và xếp hạng khu vực vẫn cần được triển khai hoặc kiểm thử bổ sung.

**Kết luận chung:** Backend đã có kết quả kiểm thử chức năng và chất lượng mã nguồn tốt trong phạm vi đã thực hiện. Chưa đủ cơ sở để kết luận toàn bộ hệ thống N4.6 đã hoàn thành kiểm thử nghiệm thu.

---

## 12. Lịch sử cập nhật

| Phiên bản | Ngày | Nội dung |
|---|---|---|
| 1.0 | 11/12/2026 | Tạo tài liệu tổng hợp kết quả kiểm thử ban đầu |
| 1.1 | 11/12/2026 | Cập nhật kết quả QA 41/41, Pytest 30/30, Bruno 11/11, Ruff, benchmark, Git history và danh sách minh chứng thực tế |