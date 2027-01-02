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
| Pytest | 61/61 PASS (27/12) | PASS |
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

Đã xác minh độc lập kết quả tổng hợp KPI từ dữ liệu cell-level với API.

Script `scripts/verify_issue40_reconciliation.py` đọc dữ liệu KPI cell trực tiếp từ PostgreSQL, tự tính kết quả tổng hợp và gọi API `/api/v1/kpi-values` để đối chiếu.

**Phạm vi gồm 4 trường hợp đại diện**, mỗi trường hợp kiểm tra đủ 4 KPI (`cssr`, `service_drop_all`, `user_throughput`, `traffic`):

| Trường hợp | Nguồn | Khu vực | Thời điểm |
|---|---|---|---|
| 1 | `SIM-4G-2026-10` | Phường 25750 | 15/10/2026 20:00 |
| 2 | `SIM-4G-2026-10` | Phường 25750 | 15/10/2026 23:00 |
| 3 | `SIM-4G-2026-10` | Tỉnh 79 | 15/10/2026 20:00 |
| 4 | `BE-SAMPLE` | Phường 25747 | 02/10/2026 20:00 |

| Chỉ tiêu | Kết quả |
|---|---:|
| Số trường hợp | 16 |
| PASS | 16 |
| FAIL | 0 |
| Sai lệch ghi nhận | 0 |
| Exit code | 0 |
| Kết luận | PASS |

**Phương pháp đối chiếu:**

- `traffic` được tính bằng SUM.
- Ba KPI chất lượng được tính bằng trung bình có trọng số Traffic.
- So sánh giá trị độc lập với API trong sai số cho phép của script.
- Kiểm tra thêm `status`, `reason`, `cells_reported` và `cells_total`.

Phiên bản dữ liệu mô phỏng: `sim-4g-v1.1` đối với nguồn `SIM-4G-2026-10`; nguồn `BE-SAMPLE` được kiểm tra riêng.

**Ví dụ tính toán 1 – SIM-4G-2026-10, phường 25750, CSSR, 15/10/2026 20:00**

Dữ liệu cell nguồn:

| Cell | CSSR | Traffic |
|---|---:|---:|
| Cell 1 | 89.151300 | 1.535400 |
| Cell 2 | 87.481900 | 1.025000 |

Kết quả tính độc lập:

- Tử số có trọng số: `226.551853520000`.
- Mẫu số có trọng số: `2.560400`.
- Kết quả độc lập: `88.48299231370098422121543509`.
- Kết quả API: `88.48299231370099`.
- Sai lệch tuyệt đối: khoảng `5.78e-15`.

Công thức:

`(89.151300 x 1.535400 + 87.481900 x 1.025000) / 2.560400`

**Ví dụ tính toán 2 – BE-SAMPLE, phường 25747, CSSR, 02/10/2026 20:00**

Dữ liệu cell nguồn:

| Cell | CSSR | Traffic | Trạng thái đầu vào CSSR |
|---|---:|---:|---|
| Cell 1 | NULL | 2.505300 | missing |
| Cell 2 | 97.927500 | 1.572500 | ok |

Kết quả tính độc lập:

- Tử số có trọng số: `153.990993750000`.
- Mẫu số có trọng số: `1.572500`.
- Kết quả độc lập: `97.927500`.
- Kết quả API: `97.9275`.
- Trạng thái khu vực: `partial`.
- `cells_reported`: 1/2.

Công thức:

`(97.927500 x 1.572500) / 1.572500 = 97.927500`

Giá trị CSSR bị thiếu được loại khỏi phép tính có trọng số. Traffic tương ứng cũng không được đưa vào mẫu số CSSR.

**Các phép tính KPI bổ sung của BE-SAMPLE tại cùng phường và thời điểm:**

| KPI | Tử số có trọng số / SUM | Mẫu số | Kết quả độc lập |
|---|---:|---:|---:|
| service_drop_all | 4.835220270000 | 4.077800 | 1.185742378243170336946392663 |
| user_throughput | 126.595927080000 | 4.077800 | 31.04515353376820834763843249 |
| traffic | SUM = 4.077800 | N/A | 4.077800 |

**Quy tắc tính toán và đối chiếu:**

- `traffic` được tổng hợp bằng SUM.
- `cssr`, `service_drop_all` và `user_throughput` sử dụng trung bình có trọng số Traffic.
- Chỉ các đầu vào KPI hợp lệ và Traffic hợp lệ mới được đưa vào phép tính có trọng số; chỉ Traffic dương được tính vào mẫu số có trọng số.
- Không làm tròn trước khi so sánh.
- Script sử dụng sai số tuyệt đối cho phép `0.000001`.
- Đối chiếu API cũng kiểm tra `status`, `reason`, `cells_reported` và `cells_total`.

**Phiên bản phương pháp dữ liệu được xác minh trong PostgreSQL:**

| Source | method_version | is_default |
|---|---|---|
| `SIM-4G-2026-10` | `sim-4g-v1.1` | true |
| `BE-SAMPLE` | `be-sample` | false |

Minh chứng: `evidence/verify_issue40_reconciliation_20261226.txt`.

Các ví dụ trên minh họa phép tính đại diện, không có nghĩa là đã kiểm thử vét cạn mọi khu vực, thời điểm hoặc trạng thái chất lượng dữ liệu.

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

Đối chiếu độc lập toàn bộ dữ liệu CSV với API `/kpi-values` được thực hiện riêng tại phần xác minh Issue #40 bên dưới.

## 7. Frontend và kiểm thử tích hợp

### 7.1. Kết quả kiểm thử giao diện và đối chiếu API

**Đợt kiểm tra bổ sung ngày 02/01/2027**

- Người kiểm tra: An.
- Người cập nhật tài liệu: Vũ (Data/QA).
- Commit được kiểm tra: `d1ac6ad` (main).
- Nguồn dữ liệu: `SIM-4G-2026-10` và `BE-SAMPLE`.
- Môi trường: máy An.
- Cách kiểm tra: thay đổi bộ lọc trên giao diện, đối chiếu màu sắc, nội dung và giá trị hiển thị với API.

| Mã ca / Hạng mục | Phạm vi kiểm tra | Kết quả |
|---|---|---|
| UI-01, UI-07 | Màu và số liệu từng vùng; 7 cấu hình KPI, giờ/ngày, tỉnh/phường, nguồn dữ liệu; 908 lượt vùng đối chiếu `/kpi-values` | Đạt – khớp hết |
| UI-02, UI-03, UI-04 | BE-SAMPLE lúc 20:00 ngày 02/10: phường 25747 partial, phường 25760 có cell invalid, Hà Nội missing, phường 25750 không có traffic | Đạt – trạng thái chính xác, dữ liệu thiếu không hiển thị thành 0 |
| UI-05 | Chi tiết phường 25750 lúc 20:00 ngày 15/10; CSSR 88,48%, mức kém; biểu đồ thể hiện sự cố | Đạt |
| UI-06 – So sánh (#50) | 4 cặp mốc thời gian, 404 dòng; tính lại B − A từ `/kpi-values`; thiếu một bên hiển thị `—` | Đạt – khớp hết |
| Xếp hạng (#51) | 3 cấu hình, 80 dòng; thứ tự, giá trị, mức chất lượng, số giờ kém; bấm dòng để phóng bản đồ; traffic không hỗ trợ xếp hạng | Đạt |
| Xuất CSV (#46) | 4 file tải từ giao diện, 9.900 dòng đối chiếu `/kpi-values`; kiểm tra BOM, dữ liệu thiếu để trống, khoảng ngày sai | Đạt – khớp hết |
| UI-08 – Xử lý lỗi API | API chậm, giả lập 503, tắt API thật; thử lại sau khi bật API | Đạt một phần – chức năng báo lỗi và thử lại hoạt động, còn lỗi hiển thị HTML 502 |
| Giao diện điện thoại | Kích thước 375 × 812; bản đồ, xếp hạng, so sánh, xuất CSV | Đạt – không tràn ngang |

Phân chia môi trường kiểm tra:
- UI-01 đến UI-05 và UI-07: chạy bằng `npm run dev`.
- So sánh, xếp hạng, xuất CSV, giao diện điện thoại và kiểm tra tắt API: chạy trên bản Docker dựng từ `main`, cổng 8080.

### 7.2. Lỗi phát hiện cần theo dõi

**FE-API-502 – Hiển thị nguyên HTML lỗi 502 khi API không khả dụng**

- Người phát hiện: An.
- Ngày phát hiện: 02/01/2027.
- Môi trường: Docker, dựng từ main.
- Bước tái hiện:
  1. Dừng container `n46-api`.
  2. Mở bảng xếp hạng hoặc bấm nút Tải CSV.
  3. Quan sát thông báo lỗi trên giao diện.
- Kết quả thực tế: giao diện hiển thị nguyên nội dung HTML `502 Bad Gateway` của nginx.
- Kết quả mong đợi: hiển thị thông báo lỗi thân thiện, không hiển thị mã HTML hoặc nội dung phản hồi thô.
- Nguyên nhân được ghi nhận: `parseErrorDetail` và `fetchRankings` trong `frontend/src/api/client.js` xử lý nội dung phản hồi không phải JSON chưa phù hợp.
- Ảnh hưởng: không làm sai dữ liệu, nhưng trải nghiệm xử lý lỗi chưa đạt.
- Trạng thái: cần tạo issue riêng và phân công người phụ trách.

### 7.3. Các nội dung còn chưa hoàn thành

| Nội dung | Trạng thái |
|---|---|
| Bảng nghiệm thu 4 KPI × 4 tiêu chí tại bản đồ, màn chi tiết và CSV | Đã lập 48 ô; 25 PASS, 19 chưa kiểm tra, 4 chờ xác nhận |
| Lưu CSV thật bằng trình duyệt và mở bằng Excel | PLANNED |
| Dựng và kiểm tra trên máy khác theo Issue #52 | PLANNED |
| Xác nhận với Đạt về việc CSV không có cột `calculation_method` theo quyết định Issue #19 | Chờ xác nhận |
| Tạo issue riêng cho lỗi hiển thị HTML 502 | Chưa thực hiện |

**Lưu ý:** Kết quả ở trên do An thực hiện trên máy An và Vũ cập nhật lại tài liệu. Không dùng các kết quả này để khẳng định Vũ đã trực tiếp chạy lại toàn bộ kiểm thử.

Các kết quả kiểm thử này bổ sung cho kết quả Issue #40. Bảng nghiệm thu 48 ô của Issue #53 đã được lập tại mục 13.2. Tại thời điểm cập nhật, có 25 ô PASS, 19 ô chưa kiểm tra và 4 ô chờ xác nhận.

Ảnh preview dữ liệu bản đồ phường từ API ở đợt trước:

`evidence/2026-12-11_e2e_ward_map_preview.png`

Ảnh preview này không thay thế ảnh chụp xác nhận các kiểm thử giao diện trong đợt 02/01/2027.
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

### 8.3. Đối chiếu mục tiêu giữa hai máy

Mục tiêu p50 đề xuất: 17 ms cho tỉnh và 5,7 ms cho phường.

| Máy đo | Ngày đo | Province p50 | Ward p50 | Đánh giá |
|---|---|---:|---:|---|
| Máy An | 24/12/2026 | 15,5 ms | 5,3 ms | Đạt cả hai mục tiêu |
| Máy Vũ | 26/12/2026 | 19,5 ms | 8,5 ms | Chưa đạt cả hai mục tiêu |

Kết quả được ghi nhận riêng theo từng máy. Không dùng kết quả của máy này để thay thế kết quả của máy kia.

**Kết luận:** Hai chỉ tiêu p50 đạt trên máy An, chưa đạt trên máy Vũ. Cần tiếp tục theo dõi và tối ưu hiệu năng trên môi trường máy Vũ.

Log: `evidence/bench_baseline.txt`.

Ảnh: `evidence/2026-12-11_bench_baseline.png`.

## 9. Danh sách lỗi và vấn đề cần theo dõi

| ID | Mô tả | Mức độ | Người phụ trách | Trạng thái |
|---|---|---|---|---|
| PERF-01 | p50 API `/regions` cấp tỉnh: mục tiêu 17 ms; máy An 15,5 ms; máy Vũ 19,5 ms | Cần theo dõi | Backend | Đạt trên máy An, chưa đạt trên máy Vũ |
| PERF-02 | p50 API `/regions` cấp phường: mục tiêu 5,7 ms; máy An 5,3 ms; máy Vũ 8,5 ms | Cần theo dõi | Backend | Đạt trên máy An, chưa đạt trên máy Vũ |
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

Tại ngày 27/12/2026, các kết quả kiểm thử và đối chiếu được ghi nhận như sau:

- QA dữ liệu mô phỏng: 41/41 PASS (lần chạy ngày 11/12).
- Pytest: 61/61 PASS (27/12), có 1 cảnh báo `StarletteDeprecationWarning`.
- Bruno: 17/17 Tests PASS, 56/56 Assertions PASS (26/12).
- Ruff check: PASS.
- Ruff format: PASS.
- Đối chiếu KPI tổng hợp độc lập: 16/16 trường hợp PASS.
- CSV Export: 43.740/43.740 dòng đối chiếu khớp với API `/kpi-values`, không có dòng trùng hoặc sai lệch.
- Benchmark API: 11 endpoint, 1.100 request, 0 request lỗi (26/12).

**Đánh giá hiệu năng:**

- PERF-01 – API `/regions` cấp tỉnh: đạt mục tiêu p50 trên máy An (15,5 ms), chưa đạt trên máy Vũ (19,5 ms).
- PERF-02 – API `/regions` cấp phường: đạt mục tiêu p50 trên máy An (5,3 ms), chưa đạt trên máy Vũ (8,5 ms).

Các hạng mục chưa hoàn tất:
- Frontend: chưa xác nhận kiểm thử giao diện thực tế.
- Tích hợp toàn hệ thống: chưa xác nhận kiểm thử liên thông.

**Kết luận chung:** Các kiểm thử Backend/API, đối chiếu KPI và CSV Export đã có kết quả đạt trong phạm vi kiểm thử được ghi nhận. Hai chỉ tiêu hiệu năng PERF-01 và PERF-02 đạt trên máy An nhưng chưa đạt trên máy Vũ. Chưa đủ cơ sở kết luận toàn bộ hệ thống N4.6 đã hoàn thành nghiệm thu do kiểm thử Frontend và tích hợp toàn hệ thống chưa được xác nhận.

---

## 12. Lịch sử cập nhật

| Phiên bản | Ngày | Nội dung |
|---|---|---|
| 1.0 | 11/12/2026 | Tạo tài liệu tổng hợp kết quả kiểm thử ban đầu |
| 1.1 | 11/12/2026 | Cập nhật kết quả QA 41/41, Pytest 30/30, Bruno 11/11, Ruff, benchmark, Git history và danh sách minh chứng thực tế |
| 1.2 | 12/12/2026 | Cập nhật Pytest 50/50, Bruno 15/15, Ruff, đối chiếu độc lập 15/15, Rankings và kết quả kiểm thử CSV Export |
| 1.3 | 26/12/2026 | Cập nhật Bruno 17/17 Tests, 56/56 Assertions; bổ sung kiểm thử trạng thái partial theo giờ và ngày; lưu log Issue #40 |
| 1.4 | 27/12/2026 | Bổ sung KPI reconciliation 16/16, CSV 43.740/43.740, Pytest 61/61, Ruff và benchmark API. |

---

## Cập nhật kết quả xác minh Issue #40 – PR #75

**Ngày cập nhật:** 27/12/2026

### 1. Kết quả kiểm thử

| Hạng mục | Kết quả | Trạng thái |
|---|---:|---|
| Pytest backend | 61/61 passed | PASS |
| Ruff check | All checks passed | PASS |
| Ruff format | 29 files already formatted | PASS |
| Bruno API collection | 17/17 tests, 56/56 assertions | PASS |
| KPI reconciliation độc lập | 16/16 | PASS |
| CSV đối chiếu với API | 43.740/43.740 dòng | PASS |

Pytest có 1 cảnh báo StarletteDeprecationWarning liên quan đến httpx và TestClient. Cảnh báo không làm thất bại kiểm thử.

### 2. Đối chiếu KPI tổng hợp

Đã xác minh độc lập kết quả tổng hợp KPI từ dữ liệu cell-level với API.

Kết quả: **16/16 trường hợp PASS**.

### 3. Đối chiếu CSV Export

| Chỉ tiêu | Kết quả |
|---|---:|
| Phạm vi kiểm tra | 6 |
| Số lượt export | 24 |
| Số API calls | 540 |
| Số mốc thời gian dự kiến mỗi phạm vi | 135 |
| Số dòng dữ liệu CSV | 43.740 |
| Số dòng đối chiếu thành công | 43.740 |
| Dòng CSV trùng lặp | 0 |
| Lỗi đối chiếu | 0 |

**Kết luận: PASS – 43.740/43.740 dòng khớp API.**

Verifier kiểm tra tập region_code tại từng mốc thời gian, số mốc dự kiến, dữ liệu thiếu, dữ liệu thừa, bản ghi trùng và giá trị KPI.

### 4. Benchmark API

Môi trường: LEGION-5-PRO-HOANG-VU; 100 lần đo mỗi endpoint.

Dữ liệu: SIM-4G-2026-10.

- Ngày chạy: 26/12/2026.
- Thời điểm ghi log: 09:18.
- Môi trường: Server local trên Windows.
- Quy mô dữ liệu: 34 tỉnh, 168 phường, 996 cell, 4 KPI, 720 giờ.
- Số endpoint: 11.
- Tổng số request đo: 1.100.
- Số request lỗi: 0.
- HEAD tại thời điểm benchmark: `5e0d236169c364e0f1ebc44ef66889fa7c147106`.
- Lệnh: `uv run python .\\scripts\\bench_api.py 100`.

| Endpoint | p50 (ms) | p95 (ms) | Max (ms) | Errors |
|---|---:|---:|---:|---:|
| GET /regions – province | 19.5 | 24.1 | 28.2 | 0 |
| GET /regions – ward | 8.5 | 9.8 | 15.3 | 0 |
| GET /kpi-values – hour, ward | 11.5 | 13.5 | 14.8 | 0 |
| GET /kpi-values – day, ward | 10.9 | 13.1 | 15.4 | 0 |
| GET /regions/79/kpis – 720 hours | 65.3 | 74.6 | 89.2 | 0 |
| GET /regions/79/kpis – 30 days | 9.7 | 11.5 | 14.2 | 0 |
| GET /compare – day, province | 8.5 | 9.8 | 10.3 | 0 |
| GET /rankings – ward, 30 days | 83.5 | 106.6 | 124.9 | 0 |
| GET /rankings – province, 30 days | 21.9 | 24.1 | 27.9 | 0 |
| GET /exports – 30 days, ward | 156.3 | 172.7 | 206.1 | 0 |
| GET /exports – hour, province, 1 day | 37.0 | 42.5 | 56.0 | 0 |

Tổng cộng: **1.100 requests, 0 errors**.

### 5. Đánh giá mục tiêu hiệu năng

| Mã | Endpoint | Mục tiêu p50 | Thực tế p50 | Đánh giá |
|---|---|---:|---:|---|
| PERF-01 | GET /regions – province | 17 ms | 19,5 ms | Đạt trên máy An, chưa đạt trên máy Vũ |
| PERF-02 | GET /regions – ward | 5,7 ms | 8,5 ms | Đạt trên máy An, chưa đạt trên máy Vũ |

Hai mục tiêu trên chưa đạt ngưỡng p50 đề xuất khi đo trên máy Vũ. Các endpoint benchmark còn lại không ghi nhận lỗi trong 100 lần đo mỗi endpoint.

### Ghi chú

Các trường hợp missing, invalid, no_positive_traffic, traffic = 0 và sai lệch sau làm tròn sẽ tiếp tục được hoàn thiện ở PR tiếp theo.
---

## 13. Kiểm thử chức năng đợt 1 — Issue #53

- **Ngày kiểm thử:** 02/01/2027
- **Người thực hiện:** Vũ (Data/QA)
- **Nhánh:** `test/issue-53-nghiem-thu-chuc-nang`
- **Commit được kiểm thử:** `d1ac6adfed77100bbb880fa3645191a9dd7759a5`
- **Frontend:** Vite tại `http://127.0.0.1:5173/`
- **Backend:** API tại `http://127.0.0.1:8000/`
- **Nguồn dữ liệu:** Môi trường Issue #47 lượt 1.
- **Phương pháp:** Kiểm thử thủ công trên giao diện và xác nhận kết quả từ người thực hiện.

### 13.1. Kết quả kiểm thử giao diện

| Hạng mục | Nội dung đã kiểm tra | Kết quả ghi nhận |
|---|---|---|
| Giao diện | Frontend khởi chạy và hiển thị | Đã xác nhận đạt |
| Bản đồ | Hiển thị chất lượng CSSR cấp phường | Đã xác nhận đạt |
| Chi tiết khu vực | Phường 25747: chuỗi thời gian, đơn vị, thời điểm cập nhật, phương pháp tính | Đã xác nhận đạt |
| Dữ liệu thiếu | Không chuyển dữ liệu thiếu thành giá trị 0 trong màn hình chi tiết | Đã xác nhận đạt |
| Rankings | Thứ tự CSSR, giá trị, cảnh báo partial và thao tác chọn vùng để zoom | Đã xác nhận đạt |
| Comparison | Giá trị A/B, chênh lệch B−A và xử lý thiếu dữ liệu một phía | Đã xác nhận đạt |
| CSV Export | Đơn vị, updated_at, quality_level, dữ liệu thiếu để trống và hiển thị tiếng Việt | Đã xác nhận đạt |
| CSV Export | Kiểm tra khoảng thời gian không hợp lệ | Đã xác nhận đạt |
| API lỗi | Dừng API có kiểm soát và quan sát giao diện hiển thị thông báo lỗi | Đã xác nhận đạt |



### 13.2. Ma trận nghiệm thu 4 KPI × 4 tiêu chí × 3 bề mặt

Quy ước:
- **PASS:** Có bằng chứng kiểm thử cho đúng KPI, tiêu chí và bề mặt.
- **CHƯA KIỂM TRA:** Chưa có bằng chứng đủ cụ thể.
- **CHỜ XÁC NHẬN:** Chờ xác nhận nghiệp vụ hoặc quyết định thiết kế.

| KPI | Bề mặt | Đơn vị | Thời điểm cập nhật | Chú giải màu / mức chất lượng | Phương pháp tính |
|---|---|---|---|---|---|
| `cssr` | Bản đồ | CHƯA KIỂM TRA | CHƯA KIỂM TRA | PASS | CHƯA KIỂM TRA |
| `cssr` | Chi tiết | PASS | PASS | CHƯA KIỂM TRA | PASS |
| `cssr` | CSV | PASS | PASS | PASS | CHỜ XÁC NHẬN |
| `service_drop_all` | Bản đồ | CHƯA KIỂM TRA | CHƯA KIỂM TRA | CHƯA KIỂM TRA | CHƯA KIỂM TRA |
| `service_drop_all` | Chi tiết | PASS | PASS | CHƯA KIỂM TRA | PASS |
| `service_drop_all` | CSV | PASS | PASS | PASS | CHỜ XÁC NHẬN |
| `user_throughput` | Bản đồ | CHƯA KIỂM TRA | CHƯA KIỂM TRA | CHƯA KIỂM TRA | CHƯA KIỂM TRA |
| `user_throughput` | Chi tiết | PASS | PASS | CHƯA KIỂM TRA | PASS |
| `user_throughput` | CSV | PASS | PASS | PASS | CHỜ XÁC NHẬN |
| `traffic` | Bản đồ | CHƯA KIỂM TRA | CHƯA KIỂM TRA | CHƯA KIỂM TRA | CHƯA KIỂM TRA |
| `traffic` | Chi tiết | PASS | PASS | CHƯA KIỂM TRA | PASS |
| `traffic` | CSV | PASS | PASS | PASS | CHỜ XÁC NHẬN |

**Căn cứ ghi nhận:**

- Bản đồ CSSR: Vũ đã xác nhận hiển thị chất lượng CSSR cấp phường; An đã kiểm tra màu sắc và giá trị theo các cấu hình trên giao diện. Chỉ đánh dấu PASS cho ô chú giải CSSR; chưa suy rộng sang ba KPI còn lại.
- Chi tiết: Vũ xác nhận đã kiểm tra cả 4 KPI tại phường 25747 về đơn vị, thời điểm cập nhật và phương pháp tính.
- CSV: Vũ xác nhận đã kiểm tra cả 4 KPI về đơn vị, `updated_at`, `quality_level` và dữ liệu thiếu để trống.
- `calculation_method` trong CSV: hiện chưa có cột theo quyết định thiết kế Issue #19; chờ Đạt xác nhận trước khi kết luận tiêu chí này.

**Tổng hợp trạng thái ma trận (02/01/2027):**

| Trạng thái | Số ô | Tỷ lệ |
|---|---:|---:|
| PASS | 25 | 52,08% |
| CHƯA KIỂM TRA | 19 | 39,58% |
| CHỜ XÁC NHẬN | 4 | 8,33% |
| **Tổng cộng** | **48** | **100%** |

Ma trận đã được lập đủ 48 ô nhưng chưa hoàn thành nghiệm thu.

### 13.3. Vấn đề cần xác nhận nghiệp vụ

| Nội dung | Hiện trạng | Việc cần thực hiện |
|---|---|---|
| `calculation_method` trong CSV | CSV hiện chưa có cột phương pháp tính theo quyết định thiết kế Issue #19 | Chờ Đạt xác nhận có cần bổ sung cột hay chấp nhận thiết kế hiện tại |
| Đối chiếu CSV với API | Đã kiểm tra hiển thị và các trường dữ liệu trên giao diện tải xuống | Cần hoàn tất đối chiếu nội dung CSV với `/api/v1/kpi-values` |
| Nghiệm thu 4 KPI | Chưa kiểm tra đầy đủ cả 4 KPI trên mọi bề mặt giao diện | Tiếp tục kiểm tra và bổ sung bằng chứng cho các ô chưa đạt trạng thái PASS |

### 13.4. Phạm vi chưa được kết luận hoàn thành

- Chưa hoàn tất nghiệm thu toàn bộ 48 ô trong ma trận 4 KPI × 4 tiêu chí × 3 bề mặt.
- Chưa kết luận toàn bộ các KPI đều hiển thị đúng trên bản đồ, chi tiết và CSV.
- Chưa hoàn tất kiểm thử toàn bộ ba khu vực theo yêu cầu đối chiếu của Issue #53.
- Chưa có xác nhận nghiệp vụ của Đạt về `calculation_method` trong CSV.
- Chưa kết luận hoàn thành nghiệm thu chức năng đợt 1.

### 13.5. Kết luận tạm thời

Issue #53 đã được triển khai kiểm thử chức năng đợt 1 trên giao diện sau khi PR #75 được hợp nhất vào `main`.

Vũ đã trực tiếp kiểm tra và xác nhận một số chức năng gồm: bản đồ CSSR cấp phường, chi tiết phường 25747 với cả 4 KPI, Rankings, Comparison, CSV Export với cả 4 KPI, kiểm tra khoảng thời gian không hợp lệ và trạng thái lỗi API.

Ngoài ra, An đã thực hiện đợt kiểm tra bổ sung trên máy An ngày 02/01/2027. Kết quả được ghi nhận riêng tại mục 7, bao gồm đối chiếu giao diện với API, các trạng thái dữ liệu, xếp hạng, so sánh, CSV Export, giao diện điện thoại và xử lý lỗi API.

Ma trận nghiệm thu 4 KPI × 4 tiêu chí × 3 bề mặt đã được lập đủ 48 ô:
- 25 ô PASS.
- 19 ô CHƯA KIỂM TRA.
- 4 ô CHỜ XÁC NHẬN.

**Kết luận:** Issue #53 chưa hoàn thành nghiệm thu chức năng đợt 1. Cần tiếp tục kiểm tra các ô còn thiếu bằng chứng, hoàn tất đối chiếu CSV với API, xác nhận nghiệp vụ về `calculation_method` trong CSV, kiểm tra trên máy khác theo Issue #52 và theo dõi lỗi hiển thị HTML 502 khi API không khả dụng.
