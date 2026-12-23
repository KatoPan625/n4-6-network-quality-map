# N4.6 – Kế hoạch kiểm thử hệ thống

- Dự án: HKDN UTH – VNPT NET, N4.6
- Phạm vi: Bản đồ số hiển thị chất lượng mạng di động 4G theo khu vực.
- Người phụ trách tài liệu: Vũ (Data/QA)
- Người review kỹ thuật: An (Backend)
- Người review giao diện: Đức (Frontend)
- Người review nghiệp vụ: Đạt (Lead)
- Phiên bản: 1.1
- Ngày cập nhật: 12/12/2026

## 1. Mục đích

Tài liệu xác định phạm vi, phương pháp, dữ liệu đầu vào, tiêu chí đạt và lịch kiểm thử cho hệ thống N4.6.

Mục tiêu:

- Xác minh dữ liệu mô phỏng có đầy đủ và đúng cấu trúc.
- Kiểm tra phép tính KPI và tổng hợp từ cell lên phường, tỉnh.
- Kiểm tra API trả đúng dữ liệu, trạng thái và thông tin nguồn.
- Kiểm tra bản đồ, màn hình chi tiết, so sánh và chức năng xuất báo cáo CSV theo phạm vi triển khai.
- Kiểm tra hiệu năng, khả năng xử lý dữ liệu thiếu và dữ liệu không hợp lệ.
- Đối chiếu kết quả hệ thống với phép tính độc lập.
- Kiểm tra khả năng tái tạo dữ liệu và chạy lại bộ kiểm thử.
- Tổng hợp kết quả, lỗi và minh chứng phục vụ báo cáo, demo và bàn giao.

## 2. Phạm vi kiểm thử

### 2.1. Trong phạm vi

| Nhóm | Nội dung |
|---|---|
| Dữ liệu | 996 cell, 4 KPI, 720 giờ, 2.868.480 bản ghi |
| KPI | CSSR, Service Drop All, User Throughput, Traffic |
| Tổng hợp | Cell → phường → tỉnh |
| Thời gian | Theo giờ, theo ngày, múi giờ Việt Nam |
| Trạng thái | `ok`, `partial`, `missing`, `invalid`, `no_positive_traffic` |
| Bản đồ | Ranh giới, tô màu theo chất lượng, trạng thái thiếu dữ liệu |
| Hiệu năng | Thời gian phản hồi API, gzip, cache |
| Bảo mật | Không trả tọa độ trạm/cell, mã cell hoặc dữ liệu thuê bao trong phạm vi API công bố |
| API | Health, KPI, nguồn, vùng, giá trị KPI, chuỗi thời gian, so sánh, xếp hạng vùng chất lượng kém |
| Xuất báo cáo | CSV theo khu vực, KPI và khoảng thời gian thông qua API Export |
| Tái lập | Sinh lại dữ liệu bằng script, seed và cấu hình đã ghi nhận |

### 2.2. Ngoài phạm vi bản 1

- Nhập dữ liệu trực tiếp qua `POST /api/v1/imports`.
- Xuất PDF.
- Xác thực người dùng và phân quyền nhiều tài khoản.
- Đánh giá chất lượng mạng thực tế của nhà mạng.
- Kiểm thử tải quy mô lớn hoặc triển khai production.

**Lưu ý:**
- Dữ liệu CSV được tạo từ chức năng Export của API; việc nạp dữ liệu mô phỏng vào CSDL được thực hiện bằng script, không thông qua API nhập CSV.
- Các chức năng Rankings và CSV Export đã có endpoint và hợp đồng API tương ứng trong tài liệu API. Hai chức năng này thuộc phạm vi kiểm thử, không còn được xem là hạng mục chờ thiết kế hợp đồng API.
- Kiểm thử giao diện và kiểm thử tích hợp toàn hệ thống cần được thực hiện theo tiến độ tích hợp Frontend và Backend.

## 3. Môi trường và dữ liệu kiểm thử

### 3.1. Môi trường

| Thành phần | Công cụ / cấu hình |
|---|---|
| Hệ điều hành | Windows, PowerShell |
| CSDL | PostgreSQL 17 + PostGIS 3.5 |
| Backend | FastAPI, Python, SQLAlchemy |
| Frontend | React, Leaflet |
| Kiểm thử tự động | pytest |
| Kiểm thử hợp đồng API | Bruno |
| Kiểm tra dữ liệu | `qa_simulation.py` |
| Kiểm tra code | Ruff |
| CI | GitHub Actions |
| Đo hiệu năng | `bench_api.py` |

### 3.2. Nguồn dữ liệu

| Nguồn | Phạm vi | Mục đích |
|---|---|---|
| `SIM-4G-2026-10` | 996 cell, 720 giờ | Nguồn mô phỏng chính, kiểm thử tổng thể và demo |
| `BE-SAMPLE` | 996 cell, 72 giờ | Dữ liệu thử có tình huống cố định, phục vụ kiểm thử Backend |

Không sử dụng `BE-SAMPLE` để thay thế kết quả QA của bộ mô phỏng chính.

### 3.3. Thông tin dữ liệu mô phỏng chính

| Thuộc tính | Giá trị |
|---|---|
| Source | `SIM-4G-2026-10` |
| Số cell | 996 |
| Số KPI | 4 |
| Số mốc giờ | 720 |
| Khoảng thời gian | 01/10/2026 00:00 đến 31/10/2026 00:00 (mốc kết thúc không bao gồm) |
| Múi giờ | `Asia/Ho_Chi_Minh` |
| Tổng số bản ghi KPI | 2.868.480 |
| Seed | 202610 |
| Method version | Ghi theo phiên bản script sinh dữ liệu thực tế |

Dữ liệu mô phỏng không phải số đo thực tế của VNPT NET. Các ngưỡng phân loại `team_proposed` là ngưỡng do nhóm đề xuất, không được xem là ngưỡng chính thức của VNPT.

### 3.4. Các ca dữ liệu đặc biệt

| Tình huống | Dữ liệu kiểm thử | Kết quả mong đợi |
|---|---|---|
| Phường chất lượng kém | 25760, 25768 | Có giá trị chất lượng thấp theo kịch bản mô phỏng |
| Sự cố | Phường 25750, ngày 15/10/2026, khoảng 20:00–23:00 | KPI biến động theo kịch bản, có ghi chú sự cố |
| Thiếu dữ liệu tỉnh | Tỉnh 01, 02/10/2026 20:00 | `missing`, value NULL |
| Thiếu một phần dữ liệu | Phường 25747, 02/10/2026 20:00 | `partial` khi vẫn còn dữ liệu hợp lệ |
| Traffic bằng 0 | Phường 25750, 02/10/2026 20:00 | Traffic bằng 0 là dữ liệu hợp lệ; KPI chất lượng không có trọng số traffic dương có thể là `no_positive_traffic` |
| Dữ liệu invalid | Cell HCM-25760-1, Throughput, 02/10/2026 20:00 | Value NULL, trạng thái invalid, có ghi chú |

## 4. Danh sách kiểm thử

Các mã dưới đây là mã test nội bộ của kế hoạch, không phải mã FR/NFR chính thức.

### 4.1. Kiểm thử dữ liệu

| Test ID | Nội dung | Dữ liệu / phương pháp | Kết quả mong đợi |
|---|---|---|---|
| DATA-01 | Kiểm tra số lượng cell | CSDL sau khi nạp dữ liệu | Có 996 cell |
| DATA-02 | Kiểm tra số bản ghi KPI | `SIM-4G-2026-10` | Có 2.868.480 bản ghi |
| DATA-03 | Kiểm tra số mốc giờ | Truy vấn dữ liệu nguồn chính | Có 720 mốc giờ liên tục |
| DATA-04 | Kiểm tra thời gian bắt đầu/kết thúc | Truy vấn MIN/MAX | Bắt đầu 01/10 00:00, kết thúc 30/10 23:00 |
| DATA-05 | Kiểm tra dữ liệu thiếu | Truy vấn status `missing` | Có bản ghi thiếu, value NULL |
| DATA-06 | Kiểm tra dữ liệu invalid | Truy vấn status `invalid` | Có bản ghi invalid và quality_note |
| DATA-07 | Kiểm tra kịch bản Poor | Phường 25760, 25768 | Có giá trị kém theo các KPI chất lượng |
| DATA-08 | Kiểm tra sự cố | Phường 25750, ngày 15/10 | Có ghi chú sự cố và biến động KPI |
| DATA-09 | Kiểm tra traffic bằng 0 | Phường 25750, ngày 02/10 20:00 | Traffic bằng 0 là dữ liệu hợp lệ |
| DATA-10 | Kiểm tra metadata | Bảng `data_sources` | Đúng source, seed, version, timezone, period |
| DATA-11 | Kiểm tra tính liên tục | Truy vấn chuỗi thời gian theo cell | Không có mốc giờ trùng hoặc sai thứ tự ngoài các tình huống được cấu hình |
| DATA-12 | Kiểm tra khả năng tái tạo | Chạy lại script với seed và cấu hình cố định | Dữ liệu được tái tạo theo cùng phương pháp và cấu hình |

### 4.2. Kiểm thử API

| Test ID | Nội dung | Dữ liệu / phương pháp | Kết quả mong đợi |
|---|---|---|---|
| API-01 | Health check | `GET /health` | HTTP 200, status ok |
| API-02 | Health DB | `GET /health/db` | Kết nối CSDL và PostGIS thành công |
| API-03 | Danh mục KPI | `GET /api/v1/kpis` | Đủ 4 KPI, đúng thứ tự và đơn vị |
| API-04 | Danh sách nguồn | `GET /api/v1/sources` | Có các nguồn đã cấu hình; nguồn mặc định đúng |
| API-05 | Ranh giới tỉnh | `GET /api/v1/regions` | GeoJSON có 34 tỉnh |
| API-06 | Ranh giới phường | `GET /api/v1/regions?level=ward` | Có 168 phường |
| API-07 | Nén dữ liệu | Gửi `Accept-Encoding: gzip` | Phản hồi được gzip khi client hỗ trợ |
| API-08 | Tham số sai | Gửi level hoặc period_type không hợp lệ | HTTP 422 |
| API-09 | Mã vùng không tồn tại | Gửi region code không hợp lệ | HTTP 404 |
| API-10 | Truy vấn ngoài thời gian | `at` ngoài khoảng nguồn | Trả lỗi theo hợp đồng API |
| API-11 | Giá trị KPI theo vùng | `GET /api/v1/kpi-values` | Trả đúng KPI, cấp vùng, thời điểm và trạng thái |
| API-12 | Chuỗi thời gian vùng | `GET /api/v1/regions/{code}/kpis` | Trả chuỗi thời gian đúng vùng và KPI |
| API-13 | So sánh hai thời điểm | `GET /api/v1/compare` | Delta = B - A; xử lý NULL đúng hợp đồng |
| API-14 | Nguồn không tồn tại | Gửi source không hợp lệ | Trả lỗi phù hợp theo hợp đồng API |
| API-15 | KPI không tồn tại | Gửi KPI không hợp lệ | HTTP 404 hoặc mã lỗi theo hợp đồng API |
| API-16 | Kiểm tra timezone | Gửi thời gian có offset khác nhau | Quy đổi và lọc thời gian đúng theo quy tắc API |

### 4.3. Kiểm thử tính toán KPI và tổng hợp

| Test ID | Nội dung | Dữ liệu / phương pháp | Kết quả mong đợi |
|---|---|---|---|
| KPI-01 | Tính CSSR cấp vùng | Đối chiếu SQL và bảng tính độc lập | Kết quả khớp trong sai số làm tròn |
| KPI-02 | Tính Service Drop | Đối chiếu SQL và bảng tính độc lập | Kết quả khớp |
| KPI-03 | Tính Throughput | Đối chiếu SQL và bảng tính độc lập | Kết quả khớp |
| KPI-04 | Tính Traffic | So sánh tổng cell và tổng vùng | Kết quả bằng tổng các cell hợp lệ |
| KPI-05 | Vùng partial | Phường 25747 | Có value nếu còn dữ liệu hợp lệ, status partial |
| KPI-06 | Vùng missing | Tỉnh 01 | Value NULL, status missing |
| KPI-07 | Không có traffic dương | Phường 25750 | KPI chất lượng value NULL, reason `no_positive_traffic` |
| KPI-08 | Phân loại chất lượng | Đối chiếu bảng ngưỡng | Good/Medium/Poor đúng ngưỡng |
| KPI-09 | Kiểm tra biên ngưỡng | Service Drop bằng 2 và 5 | Phân loại đúng theo quy tắc biên ngưỡng đã thống nhất |
| KPI-10 | So sánh hai thời điểm | `GET /api/v1/compare` | Delta = B - A; xử lý thiếu một phía đúng hợp đồng |
| KPI-11 | Chuỗi thời gian | `GET /api/v1/regions/{code}/kpis` | Đủ mốc thời gian theo yêu cầu |
| KPI-12 | Tổng hợp theo ngày | Đối chiếu dữ liệu giờ và kết quả ngày | Giá trị và trạng thái ngày đúng quy tắc |
| KPI-13 | Tổng hợp cấp tỉnh | Đối chiếu cell/phường với tỉnh | Kết quả khớp phép tính độc lập |
| KPI-14 | Kiểm tra bộ lọc vùng | Thay đổi cấp vùng, mã vùng và thời gian | Kết quả đúng theo bộ lọc |

### 4.4. Kiểm thử giao diện

| Test ID | Nội dung | Dữ liệu / phương pháp | Kết quả mong đợi |
|---|---|---|---|
| UI-01 | Tô màu bản đồ | Chọn KPI và thời gian | Màu đúng theo quality_level |
| UI-02 | Hiển thị partial | Chọn khu vực thiếu một phần | Có thông tin chất lượng và cảnh báo partial |
| UI-03 | Hiển thị missing | Chọn khu vực không có dữ liệu | Hiển thị trạng thái thiếu dữ liệu, không hiển thị thành 0 |
| UI-04 | Hiển thị no_positive_traffic | Chọn khu vực không có traffic dương | Có chú thích không đủ traffic để tính KPI chất lượng |
| UI-05 | Chi tiết khu vực | Chọn một tỉnh/phường | Hiển thị chuỗi thời gian KPI |
| UI-06 | So sánh thời gian | Chọn hai mốc A và B | Hiển thị giá trị và mức thay đổi |
| UI-07 | Thay đổi bộ lọc | Thay KPI, thời gian và cấp vùng | Bản đồ cập nhật đúng dữ liệu |
| UI-08 | Loading và lỗi API | Giả lập phản hồi chậm hoặc lỗi | Giao diện có trạng thái loading và thông báo lỗi phù hợp |

### 4.5. Kiểm thử bảo mật và riêng tư

| Test ID | Nội dung | Dữ liệu / phương pháp | Kết quả mong đợi |
|---|---|---|---|
| SEC-01 | Kiểm tra thông tin cell | Kiểm tra JSON phản hồi API | Không trả mã cell nếu không thuộc dữ liệu công bố |
| SEC-02 | Kiểm tra tọa độ | Kiểm tra GeoJSON và API | Không có tọa độ trạm/cell |
| SEC-03 | Kiểm tra dữ liệu cá nhân | Kiểm tra schema và phản hồi | Không có dữ liệu thuê bao |
| SEC-04 | Kiểm tra cấu hình | Rà soát cấu hình và tài liệu demo | Không đưa mật khẩu, token hoặc thông tin bí mật vào mã nguồn và minh chứng |

### 4.6. Kiểm thử hiệu năng và xuất báo cáo

| Test ID | Nội dung | Dữ liệu / phương pháp | Kết quả mong đợi |
|---|---|---|---|
| PERF-01 | Hiệu năng ranh giới tỉnh | Chạy `bench_api.py`, 100 lần | p50 không vượt 17 ms theo điều kiện nghiệm thu đã thống nhất |
| PERF-02 | Hiệu năng ranh giới phường | Chạy `bench_api.py`, 100 lần | p50 không vượt 5,7 ms theo điều kiện nghiệm thu đã thống nhất |
| PERF-03 | Hiệu năng API KPI | Đo p50/p95 | Ghi nhận kết quả, đối chiếu baseline |
| PERF-04 | Kiểm tra cache | Gửi các request lặp lại | Cache hoạt động đúng theo cấu hình |
| RANK-01 | Xếp hạng vùng chất lượng kém | Gọi `GET /api/v1/rankings` với tham số hợp lệ | Trả về danh sách vùng theo tiêu chí xếp hạng trong hợp đồng API |
| EXPORT-01 | Xuất CSV | Gọi `GET /api/v1/exports` với tham số hợp lệ | Trả về nội dung CSV theo hợp đồng API |
| EXPORT-02 | Kiểm tra giới hạn xuất | Gửi tham số hoặc khoảng thời gian không hợp lệ | API xử lý đúng theo hợp đồng API |
| EXPORT-03 | Kiểm tra cấu trúc CSV | Kiểm tra header, số cột, Content-Type và filename | Đúng hợp đồng API |
| EXPORT-04 | Kiểm tra encoding CSV | Kiểm tra UTF-8 BOM và dữ liệu tiếng Việt | Đọc đúng tiếng Việt |
| EXPORT-05 | Kiểm tra dữ liệu thiếu | Xuất CSV với trường hợp missing, partial, no_positive_traffic | Giá trị thiếu để trống, trạng thái và reason đúng |
| EXPORT-06 | Kiểm tra thứ tự dòng | Kiểm tra region_code và period | Sắp xếp đúng theo hợp đồng API |

**Lưu ý:** Các endpoint Rankings và CSV Export đã được triển khai trên nhánh `main`. Việc đánh dấu PASS cần căn cứ vào kết quả chạy thực tế và bằng chứng kiểm thử.

## 5. Đối chiếu phép tính độc lập

Đây là bước quan trọng để xác nhận kết quả tổng hợp của hệ thống không chỉ đúng về mặt cấu trúc mà còn đúng về mặt số học.

### 5.1. Chọn dữ liệu đối chiếu

| Ca | Cấp vùng | Thời điểm | Mục đích |
|---|---|---|---|
| CALC-01 | Phường thông thường | 02/10/2026 20:00 | Đối chiếu dữ liệu thông thường |
| CALC-02 | Phường 25747 | 02/10/2026 20:00 | Đối chiếu vùng partial |
| CALC-03 | Phường 25750 | 02/10/2026 20:00 | Đối chiếu vùng không có traffic dương |
| CALC-04 | Phường 25760 | 15/10/2026 20:00 | Đối chiếu khu vực chất lượng kém |
| CALC-05 | Phường 25750 | 15/10/2026 20:00 | Đối chiếu khu vực có sự cố mô phỏng |
| CALC-06 | Tỉnh có nhiều cell | 15/10/2026 20:00 | Đối chiếu tổng hợp cấp tỉnh |

### 5.2. Phương pháp

1. Truy vấn dữ liệu cell từ `n46.cell_kpi_values`.
2. Lọc đúng nguồn `SIM-4G-2026-10`, KPI và thời điểm.
3. Loại các bản ghi không hợp lệ hoặc thiếu theo quy tắc schema.
4. Với CSSR, Service Drop và Throughput, tính trung bình có trọng số Traffic.
5. Với Traffic, tính tổng các giá trị hợp lệ theo quy tắc dữ liệu.
6. So sánh kết quả tính độc lập với `n46.mv_region_kpi`.
7. Ghi lại giá trị tính độc lập, giá trị hệ thống và sai lệch.

Công thức:

`KPI_vùng = SUM(KPI_cell × Traffic_cell) / SUM(Traffic_cell)`

`Traffic_vùng = SUM(Traffic_cell)`

Chỉ sử dụng cell có KPI hợp lệ và Traffic hợp lệ, dương khi tính trung bình có trọng số. Nếu không có traffic dương hợp lệ, KPI chất lượng phải trả về NULL với trạng thái phù hợp.

### 5.3. Công cụ

- PostgreSQL: truy vấn dữ liệu cell và materialized view.
- Excel: tính lại độc lập bằng công thức hoặc SUMPRODUCT.
- Sai số cho phép: căn cứ độ chính xác lưu trữ và quy tắc làm tròn của hệ thống. Ghi nhận sai lệch thực tế; không tự đặt ngưỡng sai lệch mới khi chưa được nhóm xác nhận.

### 5.4. Minh chứng cần lưu

- Câu lệnh SQL truy vấn dữ liệu đầu vào.
- Bảng tính độc lập.
- Kết quả từ API hoặc materialized view.
- Giá trị chênh lệch giữa hai kết quả.
- Ngày giờ kiểm thử và commit được kiểm thử.

## 6. Tiêu chí nghiệm thu theo chức năng

| Hạng mục | Tiêu chí đạt |
|---|---|
| Dữ liệu | Đúng số lượng cell, KPI, bản ghi và khoảng thời gian |
| KPI | Mỗi KPI có tên, đơn vị, cách tính và thời gian cập nhật |
| Tổng hợp | Kết quả traffic-weighted và traffic SUM khớp phép tính độc lập |
| Chú giải | Có phân loại chất lượng và thông tin loại ngưỡng |
| Bản đồ | Màu thể hiện đúng giá trị và quality_level |
| Dữ liệu thiếu | Không hiển thị NULL thành 0 |
| Partial | Hiển thị đúng trạng thái dữ liệu một phần |
| No positive traffic | Không tính KPI chất lượng khi không có traffic dương hợp lệ |
| Chi tiết | Hiển thị chuỗi thời gian đúng vùng và KPI |
| So sánh | Delta tính đúng bằng B - A |
| Nguồn | Hiển thị rõ dữ liệu mô phỏng |
| Bảo mật | Không lộ dữ liệu không thuộc phạm vi công bố |
| CSV | Xuất đúng dữ liệu theo bộ lọc đã chốt, đúng định dạng và hợp đồng API |
| Hiệu năng | Đạt chỉ tiêu p50 đã được nhóm thống nhất trong điều kiện đo quy định |

Các chức năng chưa triển khai hoặc chưa sẵn sàng kiểm thử được đánh dấu
`PLANNED` hoặc `BLOCKED` tùy tình trạng thực tế.
Chỉ đánh dấu `PASS` khi đã thực hiện kiểm thử và có minh chứng tương ứng.

## 7. Theo dõi kết quả kiểm thử

Kết quả kiểm thử thực tế được ghi nhận theo từng lần chạy trong tài liệu riêng `backend/docs/test-results.md`.

Mỗi lần cập nhật kết quả cần ghi rõ:

- Ngày giờ chạy.
- Git commit được kiểm thử.
- Source dữ liệu.
- Phiên bản phương pháp dữ liệu mô phỏng.
- Công cụ và lệnh kiểm thử.
- Tổng số test, số PASS, FAIL và SKIP.
- Các cảnh báo phát sinh.
- Log và ảnh chụp minh chứng.

Không sử dụng kết quả của lần chạy trước để kết luận trạng thái tại commit mới. Các chức năng Rankings và CSV Export chỉ được đánh dấu PASS khi có kết quả kiểm thử thực tế và minh chứng tương ứng.

## 8. Kế hoạch kiểm thử theo tuần

| Giai đoạn | Công việc Data/QA | Phối hợp | Đầu ra |
|---|---|---|---|
| Tuần 6 (06–12/12/2026) | Hoàn thiện dữ liệu demo bản đầu, kế hoạch kiểm thử và các trường hợp đối chiếu | An, Đạt | `test-plan.md`, `data-simulation.md`, bộ dữ liệu và kết quả QA |
| Tuần 7 (13–19/12/2026) | Nạp dữ liệu mẫu bằng script, kiểm thử liên thông và các tình huống thiếu/lỗi dữ liệu | An, Đức | Biên bản test tích hợp dữ liệu → CSDL → API → bản đồ |
| Tuần 8 (20–26/12/2026) | Chạy thử độc lập, đối chiếu số liệu, ghi lỗi và đo hiệu năng ban đầu | An, Đức | Kết quả kiểm thử prototype, bảng đối chiếu và danh sách lỗi |
| Tuần 9 (27/12/2026–02/01/2027) | Kiểm tra tái lập demo, hỗ trợ đánh giá chéo và tổng hợp phản hồi | Cả nhóm | Kết quả chạy thử và danh sách vấn đề cần khắc phục |
| Tuần 10–11 (03–16/01/2027) | Hoàn thiện dữ liệu mô phỏng, biểu đồ so sánh và đối chiếu kết quả KPI giờ/ngày | An, Đức, Đạt | Bộ dữ liệu hoàn thiện và kết quả đối chiếu |
| Tuần 12 (17–23/01/2027) | Kiểm thử chức năng đợt 1, dữ liệu lỗi/trùng và kết quả CSV theo phạm vi triển khai | An, Đức | Bộ kết quả kiểm thử chức năng và xuất báo cáo |
| Tuần 13 (24–30/01/2027) | Kiểm thử hồi quy, liên thông, hiệu năng và quyền riêng tư | An, Đức | Báo cáo hồi quy, hiệu năng và danh sách lỗi |
| Tuần 14–15 (31/01–13/02/2027) | Rà soát dữ liệu, kết quả kiểm thử và nội dung demo theo lịch nhóm | Cả nhóm | Minh chứng và danh sách việc còn mở |
| Tuần 16 (14–20/02/2027) | Kiểm thử tổng thể, hiệu năng, riêng tư và khả năng cài đặt/chạy lại | An, Đức, Đạt | Báo cáo kiểm thử cuối và hướng dẫn tái lập |

## 9. Phân công trách nhiệm

| Thành viên | Vai trò kiểm thử | Đầu ra / trách nhiệm |
|---|---|---|
| Vũ – Data/QA | Phụ trách chính dữ liệu và kiểm thử tích hợp | Dữ liệu mô phỏng, script QA, test plan, dữ liệu đối chiếu, biểu đồ so sánh, bộ test tích hợp và báo cáo kết quả |
| An – Backend | Review kỹ thuật và kiểm thử Backend/API | Rà soát hợp đồng API, truy vấn, tổng hợp KPI, lỗi Backend và hiệu năng |
| Đức – Frontend | Review và kiểm thử giao diện | Rà soát bản đồ, bộ lọc, chú giải, chi tiết, so sánh, loading và trạng thái lỗi |
| Đạt – Lead | Review nghiệp vụ và điều phối | Xác nhận yêu cầu, KPI, quy tắc tổng hợp, tiêu chí nghiệm thu và kết quả tổng thể |

Quy trình phối hợp:

1. Vũ chuẩn bị dữ liệu mô phỏng và bộ số liệu đối chiếu.
2. An kiểm tra dữ liệu sau khi nạp vào CSDL và kết quả API.
3. Đức kiểm tra dữ liệu được hiển thị trên giao diện.
4. Vũ điều phối kiểm thử liên thông và tổng hợp lỗi.
5. An review kỹ thuật, Đức review giao diện và Đạt review nghiệp vụ.
6. Các lỗi được giao người xử lý và kiểm thử lại trước khi đánh dấu hoàn thành.

Mỗi test case cần có người thực hiện chính và người review phù hợp. Không đánh dấu hoàn thành khi chưa có kết quả kiểm tra và minh chứng.

## 10. Theo dõi lỗi và kết quả

Mỗi lỗi cần ghi nhận:

- Test ID.
- Ngày giờ phát hiện.
- Commit hoặc phiên bản đang kiểm thử.
- Nguồn dữ liệu và tham số đầu vào.
- Các bước tái hiện.
- Kết quả thực tế.
- Kết quả mong đợi.
- Mức độ ảnh hưởng.
- Người xử lý.
- Kết quả kiểm thử lại.
- Link minh chứng.

Trạng thái test case:

| Trạng thái | Ý nghĩa |
|---|---|
| `PASS` | Đã thực hiện và đạt kết quả mong đợi |
| `FAIL` | Đã thực hiện nhưng không đạt |
| `PLANNED` | Đã lên kế hoạch nhưng chưa thực hiện |
| `BLOCKED` | Chưa thể thực hiện do phụ thuộc hoặc chức năng chưa sẵn sàng |
| `SKIP` | Không thực hiện, có ghi rõ lý do |

Một test case chỉ được đánh dấu PASS sau khi có kết quả chạy thực tế và bằng chứng tương ứng.

## 11. Liên kết với yêu cầu FR/NFR

Các test ID trong tài liệu này là mã kiểm thử nội bộ, không phải mã yêu cầu FR/NFR chính thức.

Đối chiếu ngày 23/12/2026 theo [bản yêu cầu khởi đầu, dòng 26–42](https://github.com/KatoPan625/n4-6-network-quality-map/blob/591d7cc/docs/REQUIREMENTS.md#L26), [thiết kế Frontend §1.2](../../frontend/docs/design.md) và [quyết định #19](https://github.com/KatoPan625/n4-6-network-quality-map/issues/19). Theo [kết quả review #59](https://github.com/KatoPan625/n4-6-network-quality-map/pull/59#issuecomment-7977442847), dùng mã yêu cầu gốc làm quy ước chung và chỉ giữ NFR-01 đến NFR-05. Cột cuối ghi cách đánh số hiện có của Frontend để đối chiếu trong lúc chờ Đức đồng bộ ở #41 hoặc #46. Kết quả thực hiện ghi ở [test-results.md](test-results.md).

| Mã gốc | Yêu cầu | Ca kiểm thử hoặc minh chứng | Đối chiếu phạm vi hiện tại |
|---|---|---|---|
| FR-02 | Bản đồ chất lượng tương tác | API-05, API-06, API-11, UI-01 | Frontend FR-02 |
| FR-03 | Lọc vùng, KPI, thời gian | API-03, API-04, API-08–11, API-16, UI-07 | Frontend FR-03 |
| FR-04 | Chú giải, màu và phân biệt thiếu dữ liệu với 0 | DATA-09, KPI-05–08, UI-01–04 | Frontend gộp chú giải vào FR-03 |
| FR-05 | Chi tiết KPI của vùng | API-12, UI-05, #41 | Frontend FR-04 |
| FR-06 | So sánh hai kỳ | API-13, UI-06, #50 | Frontend FR-05 |
| FR-07 | Xuất báo cáo | EXPORT-01–06, #40, #46 | Frontend FR-07, định dạng CSV |
| FR-08 | Dữ liệu demo và hướng dẫn nạp | DATA-01–06, DATA-10–12, #45, #47 | Theo #19, nạp bằng script, bỏ luồng nhập file trên giao diện |
| NFR-01 | Bảo vệ dữ liệu | SEC-01–04, [rà soát #42](../../docs/RA_SOAT_42.md) | Kiểm cả API, GeoJSON, giao diện và CSV |
| NFR-02 | Đơn vị, cách tính, chú giải, thời điểm cập nhật | API-03, KPI-01–04, UI-01, UI-05, #41, #53 | CSV 17 cột thiếu cách tính, chờ quyết định ở #53 |
| NFR-03 | Nguồn, giấy phép và ghi công bản đồ | [SCHEMA §4.1.1](../../docs/SCHEMA.md), [MapView](../../frontend/src/components/MapView.jsx) | Kiểm thủ công ghi công nền và ranh giới |
| NFR-04 | Thao tác và hiệu năng lab | UI-07–08, PERF-01–04, #40 | Tách kết quả theo máy, SHA và cấu hình đo |
| NFR-05 | Tái lập demo | DATA-12, API-01–02, #47 | Đề xuất trong bản gốc, cần minh chứng máy khác |

FR-04 là chú giải và dữ liệu thiếu, FR-05 là chi tiết, FR-06 là so sánh theo mã gốc đã chốt. Xếp hạng là phần bổ sung theo #19, không có mã yêu cầu gốc riêng, được kiểm bằng RANK-01 (#51, #53). Nhãn FR-06 cho xếp hạng trong thiết kế Frontend cần được Đức sửa khi đồng bộ ở #41 hoặc #46.

## 12. Checklist review tài liệu

- [ ] An xác nhận nội dung kỹ thuật, công thức và phương pháp kiểm thử.
- [ ] Đức xác nhận nội dung kiểm thử giao diện và luồng sử dụng.
- [ ] Đạt xác nhận tiêu chí nghiệp vụ và cách hiển thị.
- [ ] Đối chiếu công thức với script sinh dữ liệu thực tế.
- [ ] Đối chiếu trạng thái và cách tổng hợp với `docs/SCHEMA.md`.
- [ ] Đối chiếu endpoint với `backend/docs/api-contract.md`.
- [ ] Đối chiếu kiến trúc và môi trường với `backend/docs/backend-design.md`.
- [ ] Cập nhật kết quả kiểm thử mới nhất vào `backend/docs/test-results.md`.
- [ ] Bổ sung mã FR/NFR sau khi có tài liệu đặc tả chính thức.
- [ ] Cập nhật tài liệu khi có thay đổi phạm vi hoặc tiêu chí nghiệm thu.

---

**Kết luận:** Đây là kế hoạch kiểm thử phiên bản 1.1. Các nội dung, kết quả và tiêu chí được cập nhật theo tình trạng triển khai thực tế, phản hồi của thành viên review và xác nhận của mentor VNPT NET.
