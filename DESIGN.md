# N4.6 – Tài liệu thiết kế giải pháp

**Đề tài:** Xây dựng bản đồ số hiển thị chất lượng mạng theo khu vực  
**Nhóm:** 07 – HKDN UTH–VNPT NET  
**Phiên bản tài liệu:** 0.98 – Bản cập nhật thiết kế tuần 6  
**Ngày cập nhật:** 11/12/2026  
**Phạm vi:** Mạng di động 4G; dữ liệu KPI cấp Cell theo giờ; tổng hợp và hiển thị theo Phường/Tỉnh.  
**Trạng thái:** Bản cập nhật để rà soát chéo. Đã cập nhật Backend/API theo tài liệu An ngày 11/12; bổ sung phương pháp mô phỏng, kế hoạch kiểm thử và kết quả phân bố `quality_level` do Vũ cung cấp; bổ sung thiết kế Frontend theo nội dung PR #32 ngày 11/12 (PR đang mở, chờ review/merge).

> **Quy ước về trạng thái:** Tài liệu phân biệt nội dung đã có trong `main`, nội dung đã được thống nhất nhưng chưa triển khai, và nội dung đang chờ review. Các con số kiểm thử/hiệu năng đều ghi kèm nguồn và điều kiện đo; không xem số đo lab là SLA production.

---

## 1. Mục tiêu và phạm vi

Hệ thống cung cấp bản đồ số để nhân viên kỹ thuật giám sát có thể theo dõi chất lượng mạng di động 4G theo khu vực hành chính, xem biến động KPI theo thời gian, so sánh hai mốc và xác định những khu vực có chất lượng thấp.

### 1.1. Phạm vi phiên bản 1

| Nội dung | Phạm vi thiết kế |
|---|---|
| Công nghệ mạng | 4G; cấu trúc có thể mở rộng RAT trong tương lai nhưng dữ liệu giai đoạn 1 chỉ nạp 4G |
| Khu vực | 34 tỉnh/thành; dữ liệu chi tiết cấp phường/xã gồm 168 đơn vị thuộc TP.HCM |
| Dữ liệu Cell | 996 Cell mô phỏng; Cell liên kết tỉnh và phường/xã theo dữ liệu ranh giới hiện có |
| Thời gian | Dữ liệu gốc theo giờ; API hỗ trợ xem theo giờ hoặc theo ngày |
| KPI | CSSR, Service Drop All, User Throughput (Downlink), Traffic |
| Nguồn dữ liệu | `BE-SAMPLE` phục vụ test; `SIM-4G-2026-10` phục vụ demo và đánh giá phân bố |
| Người dùng | Nhân viên kỹ thuật giám sát; phiên bản demo chạy local, một người dùng |
| Nền tảng demo | Docker Compose trên máy local |

### 1.2. Ngoài phạm vi phiên bản 1

- Không triển khai thu thập dữ liệu mạng thật trực tiếp từ hệ thống VNPT NET trong phạm vi demo hiện tại.
- Không triển khai nhập file qua API `POST /imports`; dữ liệu được nạp bằng script Backend.
- Không xuất PDF; chức năng xuất báo cáo được chốt ở định dạng CSV.
- Không lưu tọa độ trạm/Cell, mã thuê bao hoặc thông tin cá nhân.
- Không triển khai xác thực và phân quyền nhiều người dùng trong bản demo local.
- Không mô phỏng đầy đủ các quy trình handover/di chuyển thuê bao giữa Cell.

---

## 2. Yêu cầu và nguyên tắc thiết kế

### 2.1. Yêu cầu chức năng chính

| Mã nhóm | Yêu cầu | Cách đáp ứng |
|---|---|---|
| Bản đồ | Hiển thị chất lượng theo tỉnh và phường/xã | Leaflet hiển thị GeoJSON; ghép kết quả KPI với ranh giới bằng `region_code` |
| Lọc dữ liệu | Chọn nguồn, KPI, cấp vùng và thời gian | Frontend lấy danh mục KPI/nguồn từ API; giới hạn thời gian theo khoảng nguồn |
| Chú giải | Phân biệt Tốt/Trung bình/Kém và trạng thái dữ liệu | Dùng `quality_level`, `threshold_type`, `status` và `reason` từ API |
| Chi tiết vùng | Xem chuỗi KPI của một vùng | Gọi `/api/v1/regions/{code}/kpis` và hiển thị chuỗi thời gian |
| So sánh | So sánh hai mốc A và B, hiển thị chênh lệch | Gọi `/api/v1/compare`; `delta = value_b - value_a` |
| Xếp hạng | Liệt kê vùng có chất lượng thấp theo KPI và kỳ | `GET /api/v1/rankings` – đã triển khai trong PR #28 |
| Xuất dữ liệu | Tải CSV theo khu vực, KPI, loại thời gian và khoảng ngày | `GET /api/v1/exports` – đã merge PR #30 theo cập nhật Backend ngày 11/12 |

### 2.2. Nguyên tắc xuyên suốt

1. Dùng mã ổn định (`region_code`, `cell_code`, `kpi_code`, `source_code`) để trao đổi giữa CSDL, Backend, Frontend và file dữ liệu; không dùng khóa tự tăng làm mã giao tiếp.
2. Không viết cứng danh sách KPI hoặc nguồn dữ liệu trong Frontend; lấy từ API.
3. Dữ liệu mô phỏng phải được gắn nhãn rõ ràng (`data_nature = simulated`).
4. Dữ liệu thiếu phải thể hiện bằng `NULL` và trạng thái tương ứng; không thay dữ liệu thiếu bằng số 0.
5. Một quy tắc tính KPI phải được dùng thống nhất trong View, API, hiển thị và công cụ đối chiếu độc lập.
6. Mọi thời gian nghiệp vụ sử dụng `Asia/Ho_Chi_Minh`.
7. Các quyết định đã chốt phải có ngày và căn cứ trong Issue #19 hoặc tài liệu liên quan.

---

## 3. Quyết định thiết kế đã thống nhất

Các quyết định nghiệp vụ dưới đây được chốt tại Issue #19 ngày 02–04/12/2026.

| Ngày chốt | Nội dung | Quyết định |
|---|---|---|
| 02/12 | Nhập dữ liệu | Không làm `POST /imports` trong phiên bản 1; nạp dữ liệu bằng script Backend |
| 02/12 | Xuất báo cáo | Dùng `GET /api/v1/exports`, định dạng CSV theo khu vực, KPI và khoảng thời gian; không xuất PDF trong phiên bản 1 |
| 02/12 | Biểu đồ so sánh | Có biểu đồ so sánh hai mốc; Vũ phụ trách dữ liệu và phần so sánh, Đức phụ trách tích hợp/hiển thị trên Frontend |
| 02/12 | Xếp hạng vùng kém | Bổ sung danh sách xếp hạng khu vực chất lượng thấp theo KPI và khoảng thời gian |
| 02/12 | Demo | Chạy local bằng Docker Compose |
| 02/12 | Hiệu năng `/regions` | p50 không vượt 17 ms cấp Tỉnh và 5,7 ms cấp Phường trong cùng điều kiện benchmark ngày 27/11 (local, SIM-4G, 100 lần gọi) |
| 02/12 | Độ chính xác | Đối chiếu kết quả tổng hợp API với phép tính độc lập từ dữ liệu Cell; thống nhất công thức, trọng số Traffic và quy tắc làm tròn |
| 04/12 | Xếp hạng | Chỉ áp dụng cho 3 KPI chất lượng; tối đa 31 ngày; `partial` được xếp hạng nếu có giá trị hợp lệ, `missing` bị loại; `poor_hours` đếm từ dữ liệu giờ |
| 04/12 | CSV | UTF-8 BOM; dòng đầu tiên là tên cột, không có 3 dòng ghi chú đầu file; có `source_code`, `data_nature`, thêm `exported_at` |
| 04/12 | Thời gian truy vấn | Múi giờ Việt Nam; `from` và `to` phải truyền cùng nhau hoặc bỏ trống cùng nhau; tối đa 31 ngày; sai phạm trả 422 |

### 3.1. Đặc tả chức năng xuất CSV đã chốt

Endpoint có dạng:

```text
GET /api/v1/exports?kpi=cssr&level=ward&from=2026-10-01&to=2026-10-30&period_type=day&region=25750&source=SIM-4G-2026-10
```

Quy tắc đã thống nhất:

- `kpi`: hỗ trợ cả bốn KPI (`cssr`, `service_drop_all`, `user_throughput`, `traffic`).
- `level`: `province` hoặc `ward`, mặc định `province`.
- `period_type`: `hour` hoặc `day`, mặc định `day`.
- `region`: có thể lặp tham số để chọn nhiều khu vực; `source` dùng để chọn nguồn dữ liệu.
- Lọc theo KPI, cấp vùng, khu vực, nguồn và khoảng thời gian.
- Tối đa 31 ngày cho mỗi lần xuất; `from` và `to` phải truyền cùng nhau hoặc cùng bỏ trống. Nếu chỉ truyền một mốc, API trả 422.
- Nếu bỏ trống cả hai mốc, sử dụng toàn bộ khoảng dữ liệu của nguồn chỉ khi khoảng đó không vượt quá 31 ngày; nếu nguồn dài hơn 31 ngày, người dùng phải chỉ định khoảng ngày cụ thể.
- Hai đầu ngày `from` và `to` đều được tính (inclusive); thời gian được diễn giải theo `Asia/Ho_Chi_Minh`.
- Content-Type: `text/csv; charset=utf-8`; file mã hóa UTF-8 có BOM (`EF BB BF`) để Excel đọc đúng tiếng Việt và dùng CRLF làm ký tự xuống dòng.
- Tên file theo mẫu `n46_<kpi>_<level>_<period_type>_<from>_<to>.csv`.
- Dòng đầu tiên là header. Không thêm ba dòng mô tả ở đầu file.
- Giữ các trường `source_code`, `data_nature`; bổ sung `exported_at`.
- Ô thiếu dữ liệu để trống, không ghi `0`.
- Không có PDF trong phiên bản 1.

Các cột dự kiến theo Issue #19: `region_code`, `region_name`, `kpi_code`, `unit`, `period_type`, `period`, `value`, `status`, `reason`, `quality_level`, `threshold_type`, `cells_reported`, `cells_total`, `updated_at`, `source_code`, `data_nature`, `exported_at`.

**Trạng thái cập nhật 11/12/2026:** Theo tài liệu Backend/API của An, endpoint `/api/v1/exports` đã được merge trong PR #30. Kết quả kiểm thử local ngày 10/12: pytest 50 passed, Bruno 15/15 request, script đối chiếu 15/15 ca; file CSV mẫu có BOM UTF-8. Bản PR #30 tạo toàn bộ file trong bộ nhớ; phần streaming theo lô 5.000 dòng đã được viết và đang chờ PR riêng dự kiến 17/12, chưa xem là đã merge.

---

## 4. Kiến trúc tổng thể

### 4.1. Kiến trúc logic

```mermaid
flowchart LR
    subgraph INGEST[Quy trình nạp dữ liệu theo lô]
        R[load_regions.py<br/>GeoJSON tỉnh/phường]
        B[load_sample.py<br/>BE-SAMPLE]
        S[generate_simulation.py<br/>SIM-4G-2026-10]
        Q[qa_simulation.py<br/>QA dữ liệu]
    end

    subgraph DB[PostgreSQL 17 + PostGIS 3.5]
        T[(Bảng gốc<br/>regions, cells, kpis,<br/>kpi_thresholds, data_sources,<br/>cell_kpi_values)]
        V[View nghiệp vụ<br/>v_region_kpi<br/>v_region_kpi_daily]
        M[(Materialized View<br/>mv_region_kpi<br/>mv_region_kpi_daily)]
    end

    API[FastAPI<br/>Backend/API]
    UI[React + Vite<br/>Leaflet + Chart.js]

    R --> T
    B --> T
    S --> T
    Q -. kiểm tra .-> T
    T --> V --> M
    T --> API
    M --> API
    API -->|JSON / GeoJSON| UI
```

### 4.2. Thành phần và trách nhiệm

| Thành phần | Công nghệ/công cụ | Trách nhiệm |
|---|---|---|
| CSDL | PostgreSQL 17, PostGIS 3.5 | Lưu ranh giới, Cell, KPI, nguồn, ngưỡng và dữ liệu gốc |
| Nạp dữ liệu | Python scripts trong `backend/scripts/` | Nạp GeoJSON, dữ liệu mẫu, sinh dữ liệu mô phỏng và chạy QA |
| Tổng hợp | SQL View và Materialized View | Tính KPI từ Cell lên Phường/Tỉnh, theo giờ/ngày |
| Backend/API | FastAPI, SQLAlchemy, psycopg 3, quản lý môi trường bằng `uv` | Cung cấp API đọc dữ liệu và xử lý quy tắc nghiệp vụ |
| Frontend | React + Vite | Quản lý bộ lọc, điều hướng, trạng thái tải/lỗi và gọi API |
| Bản đồ | Leaflet | Hiển thị ranh giới và tô màu theo chất lượng KPI |
| Biểu đồ | Chart.js | Hiển thị chuỗi thời gian và so sánh |
| Kiểm thử API | pytest, Bruno | Kiểm thử tự động và kiểm tra hợp đồng API |
| CI | GitHub Actions | Chạy Ruff, pytest, lint và build khi có Pull Request/push theo workflow |
| Demo | Docker Compose | Khởi động PostgreSQL/PostGIS và môi trường chạy local |

### 4.3. Luồng xử lý dữ liệu

1. Script nạp ranh giới tỉnh/phường và danh mục Cell.
2. Script nạp dữ liệu thử `BE-SAMPLE` hoặc sinh dữ liệu mô phỏng `SIM-4G-2026-10`.
3. Giá trị KPI gốc được lưu tại `cell_kpi_values` theo từng nguồn, Cell, KPI và giờ.
4. View nghiệp vụ thực hiện tổng hợp Cell → Phường/Tỉnh và xác định trạng thái/nhãn chất lượng.
5. Materialized View lưu kết quả tổng hợp để API truy vấn nhanh.
6. FastAPI trả JSON/GeoJSON; Frontend ghép kết quả KPI với ranh giới qua `region_code`.

Việc nạp/cập nhật dữ liệu hoặc ngưỡng phải đi kèm refresh hai Materialized View trước khi sử dụng kết quả mới. Các script nạp hiện có thực hiện bước refresh sau khi nạp thành công.

---

## 5. Thiết kế dữ liệu và CSDL

### 5.1. Quy mô và quy ước

| Hạng mục | Thiết kế |
|---|---|
| Database | PostgreSQL 17 + PostGIS 3.5 |
| Schema | `n46` |
| Đơn vị không gian | Tỉnh/thành và Phường/Xã |
| Số vùng | 34 tỉnh/thành; 168 phường/xã chi tiết thuộc TP.HCM |
| Số Cell | 996 Cell mô phỏng |
| KPI | 4 loại |
| Khoảng dữ liệu SIM-4G | 01/10/2026 đến hết 30/10/2026, 720 mốc giờ |
| Thời gian | `TIMESTAMPTZ`, `Asia/Ho_Chi_Minh` |
| Hình học | `MultiPolygon`, SRID 4326 |

### 5.2. Các bảng nghiệp vụ

Schema hiện tại sử dụng sáu bảng nghiệp vụ chính:

| Bảng | Vai trò | Khóa/liên kết chính |
|---|---|---|
| `regions` | Danh mục vùng và hình học ranh giới | `region_id`, `region_code`, `parent_region_id` |
| `cells` | Danh mục Cell 4G | `cell_id`, `cell_code`, `province_id`, `ward_id` |
| `data_sources` | Metadata từng nguồn dữ liệu | `source_id`, `source_code`, `period_from`, `period_to`, `is_default` |
| `kpis` | Danh mục KPI, đơn vị, cách tính và cách tổng hợp | `kpi_id`, `kpi_code`, `aggregation_rule` |
| `kpi_thresholds` | Ngưỡng Good/Medium/Poor và căn cứ | `kpi_id`, `quality_level`, `threshold_type` |
| `cell_kpi_values` | Giá trị KPI gốc theo Cell/giờ/nguồn | `source_id`, `cell_id`, `kpi_id`, `period_start` |

### 5.3. Mô hình quan hệ

```mermaid
erDiagram
    REGIONS ||--o{ REGIONS : parent_region_id
    REGIONS ||--o{ CELLS : province_id
    REGIONS o|--o{ CELLS : ward_id
    DATA_SOURCES ||--o{ CELL_KPI_VALUES : source_id
    CELLS ||--o{ CELL_KPI_VALUES : cell_id
    KPIS ||--o{ CELL_KPI_VALUES : kpi_id
    KPIS ||--o{ KPI_THRESHOLDS : kpi_id
```

Nguyên tắc chính:

- `regions` tự liên kết để mô tả cấp Tỉnh và Phường/Xã. Phường/Xã tham chiếu tỉnh thông qua `parent_region_id`.
- Mỗi Cell bắt buộc có `province_id`. `ward_id` có thể NULL ở tỉnh chưa có dữ liệu phường/xã chi tiết; tại tỉnh đã có dữ liệu phường/xã, Cell phải gắn đúng phường thuộc tỉnh đó.
- Cell không lưu tọa độ trạm/Cell. Dữ liệu vùng được xác định theo quan hệ hành chính.
- `cell_kpi_values` có khóa duy nhất theo `(source_id, cell_id, kpi_id, period_start)`.
- `kpi_thresholds` không áp dụng cho KPI `traffic`.

### 5.4. View và Materialized View

| Đối tượng | Mục đích |
|---|---|
| `v_region_kpi` | Tổng hợp KPI cấp vùng theo giờ; nguồn logic chuẩn để đối chiếu |
| `v_region_kpi_daily` | Tổng hợp KPI cấp vùng theo ngày địa phương |
| `v_kpi_threshold_check` | Kiểm tra độ phủ/liên tục/chiều của các khoảng ngưỡng |
| `mv_region_kpi` | Bản tổng hợp theo giờ để API đọc |
| `mv_region_kpi_daily` | Bản tổng hợp theo ngày để API đọc |

Các chỉ mục chính trên Materialized View phục vụ truy vấn theo KPI/cấp vùng/thời gian và theo vùng/KPI/chuỗi thời gian. Chi tiết trường, ràng buộc, chỉ mục và DDL được duy trì trong tài liệu [Database Schema](SCHEMA.md) và các script SQL tương ứng.

> **Lưu ý tích hợp:** Bản Schema cập nhật ngày 05/12 là đầu vào cho tài liệu này. Cần đồng bộ bản cập nhật đó vào `docs/SCHEMA.md` trong repository; bản `docs/SCHEMA.md` hiện trên `main` tại thời điểm đối chiếu vẫn hiển thị trạng thái kiểm thử ngày 19/11/2026. Không xem tài liệu mô tả mới là bằng chứng rằng DDL đã được migration hoặc nghiệm thu lại.

---

## 6. Danh mục KPI và quy tắc tổng hợp

### 6.1. Danh mục KPI

| `kpi_code` | Tên hiển thị | Đơn vị | Quy tắc tổng hợp vùng | Chiều chất lượng |
|---|---|---:|---|---|
| `cssr` | Call Setup Success Rate (CSSR / A1) | % | `traffic_weighted` | Cao hơn tốt hơn |
| `service_drop_all` | Service Drop All | % | `traffic_weighted` | Thấp hơn tốt hơn |
| `user_throughput` | User Throughput (Downlink) | Mbps | `traffic_weighted` | Cao hơn tốt hơn |
| `traffic` | Traffic Volume | GB thập phân | `sum` | Không áp dụng |

### 6.2. Định nghĩa và công thức KPI

**CSSR**

CSSR là tên Mentor sử dụng cho chỉ số tương ứng A1 – Initial E-RAB establishment success rate trong tài liệu 3GPP TS 32.450 V19.0.0 (2025-10), mục 6.1.1.

```text
CSSR (%) =
    (Σ RRC.ConnEstabSucc / Σ RRC.ConnEstabAtt)
  × (S1SIG.ConnEstabSucc / S1SIG.ConnEstabAtt)
  × (Σ ERAB.EstabInitSuccNbr / Σ ERAB.EstabInitAttNbr)
  × 100
```

Dữ liệu hiện tại được mô phỏng trực tiếp thành giá trị KPI cuối cùng tại Cell/giờ; các counter thành phần không được lưu trong CSDL.

**Service Drop All**

```text
Service Drop All (%) =
    số E-RAB giải phóng bất thường khi vẫn còn dữ liệu trong buffer
    / tổng số E-RAB giải phóng
    × 100
```

Đây là định nghĩa dạng phần trăm do nhóm lựa chọn theo thực tiễn vận hành, **không phải công thức do 3GPP quy định**. Nếu tổng số E-RAB giải phóng bằng 0, KPI không xác định: lưu `status = missing`, `value = NULL`; không tự gán bằng 0.

**User Throughput (Downlink)**

```text
User Throughput (kbit/s) = ThpVolDl / ThpTimeDl
User Throughput (Mbps)   = (ThpVolDl / ThpTimeDl) / 1000
```

Tham chiếu 3GPP TS 32.450 V19.0.0 (2025-10), mục 6.3.1. CSDL lưu giá trị Mbps cuối cùng ở cấp Cell/giờ.

**Traffic**

- Lưu tổng lượng Traffic của Cell trong một giờ, đơn vị GB thập phân (`1 GB = 10^9 byte`).
- Traffic được cộng bằng `SUM` khi tổng hợp lên Phường/Tỉnh.
- Traffic là trọng số cho ba KPI chất lượng còn lại.

### 6.3. Công thức tổng hợp Cell → Phường/Tỉnh

Với CSSR, Service Drop All và User Throughput:

```text
KPI_region(hour) =
    SUM(KPI_cell(hour) × Traffic_cell(hour))
    / SUM(Traffic_cell(hour))
```

Chỉ Cell có cả KPI hợp lệ và Traffic hợp lệ tại cùng nguồn, cùng Cell, cùng giờ mới được xét. Chỉ Traffic dương (`> 0`) đóng góp trọng số. Traffic của Cell bị thiếu KPI tương ứng không được đưa vào mẫu số.

Với Traffic:

```text
Traffic_region(hour) = SUM(Traffic_cell(hour))
```

Theo ngày, dữ liệu được tổng hợp từ các bản ghi Cell-hour theo lịch `Asia/Ho_Chi_Minh`; không tạo bảng ngày nhập liệu riêng.

### 6.4. Trạng thái dữ liệu và phân loại

| Trạng thái | Ý nghĩa ở cấp vùng | Giá trị/API |
|---|---|---|
| `ok` | Tất cả Cell/Cell-hour kỳ vọng có dữ liệu hợp lệ | Có `value` nếu phép tính xác định |
| `partial` | Có dữ liệu nhưng thiếu một phần Cell/Cell-hour | Có thể có `value` và `quality_level`; Frontend cần gắn cảnh báo |
| `missing` | Không có Cell/Cell-hour báo cáo hợp lệ | `value = null` |
| `no_positive_traffic` | Có KPI/Traffic hợp lệ nhưng tổng Traffic dương bằng 0 | `value = null`, API trả `reason = no_positive_traffic` |
| Chưa có ngưỡng | Không thể gán mức chất lượng | `quality_level = null` |

`partial` là trạng thái suy ra ở cấp vùng, không phải trạng thái lưu trực tiếp cho bản ghi Cell. Khi vùng `partial` vẫn có giá trị KPI, hệ thống tiếp tục phân loại theo ngưỡng; Frontend đồng thời phải báo dữ liệu chưa đầy đủ.

Các ngưỡng hiện dùng `threshold_type = team_proposed` cho ba KPI chất lượng. Đây là ngưỡng nhóm đề xuất để demo, không được trình bày như tiêu chuẩn chính thức của VNPT/3GPP. KPI `traffic` không có mức tốt/kém.

---

## 7. Thiết kế Backend và hợp đồng API

### 7.1. Nguyên tắc Backend

- FastAPI cung cấp các endpoint đọc dữ liệu; trong phiên bản 1 không có API nhập file.
- Dữ liệu tổng hợp theo giờ/ngày được tính trong SQL View; API đọc kết quả từ Materialized View đã refresh.
- SQL truy vấn dùng tham số bind; không ghép trực tiếp giá trị người dùng vào câu SQL.
- Mã vùng/KPI/nguồn là mã trao đổi; không trả khóa tự tăng hoặc mã Cell ra Frontend.
- Danh mục KPI được đọc từ CSDL, tránh viết cứng trong code giao diện.
- Khi nguồn không được truyền, Backend sử dụng nguồn có `is_default = true`.

### 7.2. Danh sách endpoint

| Endpoint | Mục đích | Trạng thái tại 11/12/2026 |
|---|---|---|
| `GET /health` | Kiểm tra Backend còn sống | Đã có |
| `GET /health/db` | Kiểm tra kết nối CSDL | Đã có |
| `GET /api/v1/kpis` | Danh sách KPI, đơn vị, cách tính, cách tổng hợp | Đã có |
| `GET /api/v1/sources` | Danh sách nguồn và khoảng thời gian | Đã có |
| `GET /api/v1/regions` | Ranh giới GeoJSON theo cấp Tỉnh/Phường | Đã có; có cache GeoJSON trong bộ nhớ |
| `GET /api/v1/kpi-values` | Giá trị một KPI tại một giờ/ngày cho các vùng | Đã có |
| `GET /api/v1/regions/{code}/kpis` | Chuỗi thời gian KPI của một vùng | Đã có |
| `GET /api/v1/compare` | So sánh hai mốc và trả `delta` | Đã có |
| `GET /api/v1/rankings` | Xếp hạng vùng chất lượng kém theo KPI/kỳ | Đã triển khai, PR #28 merged ngày 09/12 |
| `GET /api/v1/exports` | Xuất CSV theo vùng/KPI/kỳ/loại thời gian | Đã merge PR #30 theo tài liệu Backend ngày 11/12 |

### 7.3. Quy tắc API chung

- Prefix: `/api/v1/`; riêng health endpoint không có prefix.
- JSON UTF-8; bản đồ dùng GeoJSON WGS84 (EPSG:4326), geometry `MultiPolygon`.
- Thời gian trả về theo giờ Việt Nam (`+07:00`).
- `period_from` là mốc bắt đầu có bao gồm; `period_to` là mốc kết thúc không bao gồm: `[period_from, period_to)`.
- `at` ngoài khoảng dữ liệu nguồn hoặc không đúng đầu giờ trả 422.
- Mã vùng không tồn tại hoặc không đúng cấp trả 404.
- Khi không kết nối được CSDL, endpoint đọc CSDL trả HTTP 503 dạng JSON `{"detail": "Khong ket noi duoc CSDL"}`.

### 7.4. Endpoint xếp hạng vùng chất lượng kém

Ví dụ:

```text
GET /api/v1/rankings?kpi=cssr&level=ward&from=2026-10-01&to=2026-10-30&limit=10&source=SIM-4G-2026-10
```

Quy tắc đã triển khai trong PR #28:

- Chỉ nhận ba KPI chất lượng: `cssr`, `service_drop_all`, `user_throughput`. Nếu truyền `traffic`, API trả 422.
- `level`: `province` hoặc `ward`, mặc định `ward`.
- `limit`: từ 1 đến 50, mặc định 10.
- `from` và `to` phải truyền cùng nhau hoặc cùng bỏ trống; ngày bắt đầu và kết thúc đều được tính; khoảng tối đa 31 ngày.
- Giá trị KPI của cả khoảng được tính theo trọng số Traffic trên toàn bộ các giờ, không lấy trung bình cộng giá trị từng ngày.
- Xếp từ kém nhất: CSSR/User Throughput thấp trước; Service Drop All cao trước. Nếu bằng nhau, sắp theo `region_code`.
- Trả `rank`, `value`, `quality_level`, `poor_hours`, `status`, `cell_hours_reported`, `cell_hours_expected`, `updated_at` và thông tin KPI/nguồn/kỳ.
- Vùng `partial` vẫn được xếp hạng nếu có giá trị hợp lệ; vùng `missing` hoặc `no_positive_traffic` không có trong danh sách.
- `poor_hours` được đếm từ dữ liệu tổng hợp theo giờ.

PR #28 được merge ngày 09/12/2026. Kết quả chạy trên CSDL local được ghi nhận: pytest 46 passed, script đối chiếu 15/15, Bruno 13/13, Ruff check/format sạch. Với SIM-4G tháng 10, phép đo `/rankings` qua TestClient 10 lần ghi nhận p50 70 ms cấp Phường và 18 ms cấp Tỉnh; đây là số đo lab, khác điều kiện benchmark 100 lần của `/regions`.

### 7.5. Endpoint xuất báo cáo CSV

Ví dụ:

```text
GET /api/v1/exports?kpi=cssr&level=ward&period_type=hour&from=2026-10-15&to=2026-10-15
```

**Tham số:**

- `kpi`: nhận cả bốn KPI `cssr`, `service_drop_all`, `user_throughput`, `traffic`.
- `level`: `province` hoặc `ward`; mặc định `province`.
- `period_type`: `hour` hoặc `day`; mặc định `day`.
- `from`, `to`: phải truyền cả hai hoặc bỏ trống cả hai; khoảng tối đa 31 ngày, áp dụng cùng quy tắc ngày Việt Nam như `/rankings`.
- `region`: có thể truyền lặp để giới hạn nhiều khu vực.
- `source`: chọn nguồn dữ liệu; nếu bỏ trống, dùng nguồn mặc định theo quy tắc chung.

**Định dạng file:**

- Content-Type: `text/csv; charset=utf-8`.
- Mã hóa UTF-8 có BOM (`EF BB BF`) để Excel đọc đúng tiếng Việt; xuống dòng CRLF.
- Tên file: `n46_<kpi>_<level>_<period_type>_<from>_<to>.csv`.
- Dòng đầu tiên là header, không có các dòng ghi chú phía trước.
- Thứ tự cột: `region_code`, `region_name`, `kpi_code`, `unit`, `period_type`, `period`, `value`, `status`, `reason`, `quality_level`, `threshold_type`, `cells_reported`, `cells_total`, `updated_at`, `source_code`, `data_nature`, `exported_at`.
- Giá trị phải khớp với `/api/v1/kpi-values` tại cùng nguồn, vùng, KPI và mốc thời gian. Dữ liệu thiếu để trống, không thay bằng `0`.
- `data_nature = simulated` cho biết file chứa dữ liệu mô phỏng; `exported_at` ghi thời điểm tạo file.
- Hàm kiểm tra khoảng ngày `day_range` được dùng chung với `/rankings` để tránh khác biệt quy tắc thời gian giữa hai endpoint.

**Kết quả kiểm thử local do nhóm cung cấp ngày 10/12/2026:** Ruff check và format sạch trên 22 file; pytest 50 passed; script `verify_aggregation.py` 15/15 ca khớp; Bruno 15/15 request đạt. File mẫu xuất 34 tỉnh theo ngày có 35 dòng (gồm header) và BOM UTF-8. Theo tài liệu Backend cập nhật 11/12, chức năng đã được merge trong PR #30.

**Giới hạn và hướng tối ưu:** Bản xuất CSV đã merge (PR #30) tạo file trong bộ nhớ; trường hợp lớn nhất theo báo cáo khoảng 23 MB (theo giờ, 168 phường, 30 ngày). An cho biết phương án streaming theo lô 5.000 dòng đã được viết, với byte đầu tiên sau khoảng 0,13 giây, hoàn tất khoảng 2,5 giây và gzip còn khoảng 1,6 MB; thay đổi này đang chờ PR riêng dự kiến 17/12. Không ghi nhận streaming là đã có trên `main` cho đến khi PR đó được merge.

---

## 8. Thiết kế Frontend và luồng sử dụng

### 8.1. Công nghệ và cấu trúc màn hình

Frontend sử dụng React + Vite; Leaflet hiển thị bản đồ; Chart.js hiển thị chuỗi thời gian và dữ liệu so sánh. Người dùng chính là nhân viên kỹ thuật giám sát. Theo phân công đã thống nhất, Vũ phụ trách chuẩn bị dữ liệu và logic đối chiếu cho biểu đồ so sánh; Đức tích hợp và hiển thị biểu đồ trên giao diện Frontend.

Màn hình chức năng gồm:

1. **Màn bản đồ:** bộ lọc nguồn, KPI, cấp vùng và mốc thời gian; bản đồ màu theo chất lượng; chú giải và trạng thái tải/lỗi.
2. **Màn chi tiết vùng:** tên/mã vùng, KPI, đơn vị, thời điểm cập nhật, trạng thái dữ liệu, cách tính và biểu đồ chuỗi thời gian.
3. **Màn so sánh:** hai mốc A/B, giá trị tương ứng và chênh lệch `B − A`.
4. **Danh sách xếp hạng:** vùng có KPI chất lượng thấp trong khoảng được chọn; thể hiện thứ hạng và `poor_hours`.
5. **Xuất báo cáo:** vị trí nút xuất CSV theo bộ lọc đang chọn; Frontend cần tích hợp endpoint `/api/v1/exports` và xử lý tải file theo tên file do Backend trả về.

### 8.2. Luồng sử dụng chính

```mermaid
flowchart TD
    A[Mở ứng dụng] --> B[Tải danh mục KPI và nguồn]
    B --> C[Chọn nguồn mặc định / nguồn khác]
    C --> D[Chọn KPI, cấp vùng, giờ/ngày]
    D --> E[Tải ranh giới và KPI]
    E --> F[Hiển thị bản đồ + chú giải]
    F --> G{Người dùng chọn thao tác}
    G -->|Bấm một vùng| H[Xem chi tiết và chuỗi thời gian]
    G -->|Chọn mốc A/B| I[So sánh hai mốc và delta]
    G -->|Mở xếp hạng| J[Xem các vùng chất lượng kém]
    G -->|Xuất CSV| K[Gọi /api/v1/exports và tải file CSV]
```

### 8.3. Bộ lọc nguồn và thời gian

- Khi khởi động, Frontend gọi `GET /api/v1/kpis` và `GET /api/v1/sources`.
- Tự chọn nguồn có `is_default = true`; nguồn mặc định hiện tại trong API Contract là `SIM-4G-2026-10`.
- Khi đổi nguồn, mốc thời gian được reset về mốc hợp lệ của nguồn mới.
- Các ô chọn giờ/ngày bị giới hạn theo `[period_from, period_to)`; các nút lùi/tiến bị vô hiệu hóa ở biên dữ liệu.
- Tất cả phép tính biên giờ/ngày sử dụng `Asia/Ho_Chi_Minh` để tránh lệch múi giờ trình duyệt.
- PR #22 đã hoàn thiện phần chọn nguồn mặc định động, đồng bộ nguồn hiển thị và giới hạn thời gian theo nguồn; lint/build thành công.

### 8.4. Bảng quy tắc hiển thị

| Trạng thái API | Hiển thị bản đồ | Thông tin bổ sung |
|---|---|---|
| `ok` | Tô theo `quality_level` | Giá trị, đơn vị, chú giải, thời điểm cập nhật |
| `partial` | Vẫn tô theo `quality_level` nếu có giá trị | Viền nét đứt/biểu tượng cảnh báo và số Cell/Cell-hour báo cáo so với kỳ vọng |
| `missing` | Màu xám | Không hiển thị giá trị thay thế; `value = null` |
| `no_positive_traffic` | Màu xám | Chú thích không có Traffic dương; `value = null` |
| Chưa có ngưỡng | Không tự suy diễn mức tốt/kém | `quality_level = null`; ghi rõ chưa có ngưỡng |
| Đang tải | Hiển thị trạng thái loading | Tránh thể hiện dữ liệu cũ như kết quả mới |
| Lỗi API | Hiển thị thông báo lỗi | Không tự đổi lỗi thành dữ liệu rỗng hoặc 0 |

### 8.5. Thông tin bắt buộc cho mỗi KPI

Mỗi KPI trên bản đồ/màn chi tiết/bản xuất phải thể hiện hoặc truy cập được:

- Đơn vị (`unit`).
- Thời điểm cập nhật (`updated_at`).
- Chú giải và chiều tốt/xấu (`higher_is_better`).
- Cách tính/định nghĩa (`calculation_method`, `reference_name`).
- Loại ngưỡng (`threshold_type`), đặc biệt khi dùng `team_proposed`.
- Bản chất dữ liệu (`data_nature`), hiển thị nhãn “Dữ liệu mô phỏng” cho nguồn mô phỏng.

### 8.6. Thiết kế giao diện chi tiết theo Issue #17

Theo nội dung PR #32 (`frontend/docs/design.md`) do Đức soạn ngày 11/12/2026, thiết kế Frontend chi tiết bao phủ các yêu cầu FR-02 đến FR-07 và đồng bộ với `backend/docs/api-contract.md` cùng các quyết định tại Issue #19.

**Phạm vi thiết kế giao diện:**

- Bản đồ tỉnh/phường, bộ lọc nguồn dữ liệu, KPI, cấp vùng và thời gian, cùng chú giải chất lượng.
- Màn chi tiết khu vực và cách thể hiện thông tin KPI, chuỗi thời gian.
- So sánh hai mốc thời gian thông qua `/api/v1/compare`.
- Bảng xếp hạng khu vực chất lượng kém thông qua `/api/v1/rankings`.
- Chức năng xuất báo cáo CSV thông qua `/api/v1/exports`, tuân thủ giới hạn tối đa 31 ngày.

**Wireframe và luồng sử dụng:** Tài liệu Frontend mô tả bố cục cho bốn màn hình/thành phần chính và biểu đồ luồng thao tác của nhân viên kỹ thuật giám sát. Chi tiết wireframe và mô tả màn hình được duy trì trong `frontend/docs/design.md`; mục này chỉ tổng hợp quyết định thiết kế ở mức hệ thống.

**Quy tắc trạng thái hiển thị:**

| Trạng thái/dữ liệu API | Quy tắc thiết kế giao diện |
|---|---|
| `ok` | Hiển thị giá trị và phân loại chất lượng theo ngưỡng nếu có |
| `partial` | Vẫn hiển thị giá trị/phân loại nếu hợp lệ, đồng thời gắn cờ dữ liệu chưa đầy đủ |
| `missing` | Thể hiện không có dữ liệu; không thay bằng 0 |
| `no_positive_traffic` | Thể hiện không có Traffic dương để tính trung bình có trọng số |
| `quality_level: null` | Không tự gán Good/Medium/Poor khi KPI chưa có ngưỡng |
| Đang tải | Có trạng thái loading, tránh hiển thị dữ liệu cũ như kết quả mới |
| API lỗi | Hiển thị thông báo lỗi; không chuyển lỗi thành dữ liệu rỗng hoặc số 0 |

**Thông tin KPI:** Giao diện phải có cách thể hiện đơn vị đo (`unit`), thời điểm cập nhật mới nhất (`updated_at`), chú giải (`Legend`) và công thức/cách tính cho cả bốn KPI: `cssr`, `service_drop_all`, `user_throughput`, `traffic`.

**Biểu đồ và phân công:** Tài liệu đề xuất Chart.js thông qua `react-chartjs-2` cho biểu đồ so sánh. Vũ phụ trách dữ liệu và phần so sánh; Đức phụ trách tích hợp và hiển thị biểu đồ trên Frontend. Việc phân công này không thay đổi trách nhiệm chuyên môn của từng thành viên.

**Trạng thái tài liệu:** PR #32 bổ sung `frontend/docs/design.md` (283 dòng, một tệp thay đổi) và đang ở trạng thái Open tại thời điểm cập nhật bản DESIGN này. Nội dung PR khai báo đã đối chiếu endpoint, tham số và trường dữ liệu với API Contract, bao gồm `/rankings` và `/exports`, đồng thời yêu cầu của Issue #17 đã được phản ánh trong tài liệu. Chỉ ghi nhận tài liệu đã có trên `main` và đóng Issue #17 sau khi PR được review, merge thành công. Việc có tài liệu thiết kế không đồng nghĩa toàn bộ chức năng giao diện đã được triển khai xong.

---

## 9. Dữ liệu mô phỏng, giả định và giới hạn

### 9.1. Hai nguồn dữ liệu

| Nguồn | Mục đích | Đặc điểm |
|---|---|---|
| `BE-SAMPLE` | Kiểm thử Backend/CI và các tình huống biên | Bộ dữ liệu kiểm thử cố định; API Contract ghi nhận khoảng 72 giờ |
| `SIM-4G-2026-10` | Demo bản đồ và kiểm tra phân bố chất lượng theo khu vực | 996 Cell, 4 KPI, 720 giờ, 2.868.480 bản ghi; dữ liệu mô phỏng tháng 10/2026 |

Không được mô tả hai nguồn trên như số liệu đo thực tế của VNPT NET.

### 9.2. Cập nhật phương pháp mô phỏng `sim-4g-v1.1`

Báo cáo Vũ ngày 05/12 và PR #24 ghi nhận:

- Tái sử dụng `make_cells()` và `load_factor()` từ `load_sample.py`.
- Thêm độ lệch chất lượng xác định theo tỉnh, phường và Cell; seed `202610`.
- Phân hóa ba KPI chất lượng: CSSR, Service Drop All và User Throughput.
- Giữ các trường hợp `missing`, `partial`, Traffic bằng 0, `invalid` và `incident`.
- Cập nhật `method_version = sim-4g-v1.1`.

**Thay đổi quy luật tải theo giờ cần ghi rõ trong tài liệu phương pháp:** PR #24 ghi nhận hàm `load_factor` được tái sử dụng từ `load_sample.py`, dẫn đến lịch hệ số tải khác phiên bản SIM-4G trước đó. Lịch cũ: 0–5h = 0,25; 6–8h = 0,65; 9–16h = 0,55; 17–18h = 0,85; 19–22h = 1,0; 23h = 0,45. Lịch dùng lại: 1–5h = 0,2; 19–22h = 1,0; các giờ còn lại (gồm 0h và 23h) = 0,6.

**Cập nhật review theo kết quả Vũ cung cấp ngày 11/12:** Báo cáo phân bố đã bổ sung đủ ba KPI chất lượng (`cssr`, `service_drop_all`, `user_throughput`) tại hai mốc 02/10 và 15/10 lúc 20:00. Vũ cho biết các nhãn `quality_level` được đọc trực tiếp từ `n46.mv_region_kpi`, không tự phân loại lại trong báo cáo. Đây là phần bằng chứng đáp ứng các góp ý về bảng phân bố và nguồn nhãn chất lượng. Tuy nhiên, trạng thái merge của PR #24 phải được xác nhận trực tiếp trên GitHub trước khi kết luận `sim-4g-v1.1` đã có trong `main`; tài liệu này không suy ra trạng thái merge chỉ từ bảng kết quả.

### 9.3. Kết quả phân bố chất lượng từ Materialized View

Vũ cung cấp kết quả truy vấn trực tiếp trường `quality_level` (`good`, `medium`, `poor`) từ `n46.mv_region_kpi`. Các tỷ lệ dưới đây mô tả phân bố của ba KPI chất lượng tại hai thời điểm kiểm tra; tỷ lệ được làm tròn đến hai chữ số thập phân.

**Mốc 02/10/2026 lúc 20:00 (+07:00)**

| Cấp khu vực | KPI | Good | Medium | Poor | Tổng số bản ghi được phân loại |
|---|---|---:|---:|---:|---:|
| Phường | CSSR | 22,75% | 45,51% | 31,74% | 167 |
| Phường | Service Drop All | 26,35% | 50,30% | 23,35% | 167 |
| Phường | User Throughput | 61,68% | 37,13% | 1,20% | 167 |
| Tỉnh | CSSR | 27,27% | 39,39% | 33,33% | 33 |
| Tỉnh | Service Drop All | 33,33% | 48,48% | 18,18% | 33 |
| Tỉnh | User Throughput | 78,79% | 21,21% | 0,00% | 33 |

**Mốc 15/10/2026 lúc 20:00 (+07:00)**

| Cấp khu vực | KPI | Good | Medium | Poor | Tổng số bản ghi được phân loại |
|---|---|---:|---:|---:|---:|
| Phường | CSSR | 21,43% | 47,02% | 31,55% | 168 |
| Phường | Service Drop All | 25,00% | 51,19% | 23,81% | 168 |
| Phường | User Throughput | 62,50% | 35,71% | 1,79% | 168 |
| Tỉnh | CSSR | 26,47% | 41,18% | 32,35% | 34 |
| Tỉnh | Service Drop All | 32,35% | 50,00% | 17,65% | 34 |
| Tỉnh | User Throughput | 79,41% | 20,59% | 0,00% | 34 |

**Nhận xét theo kết quả được cung cấp:**

- CSSR có phân bố ở cả ba mức Good, Medium và Poor tại cả hai cấp khu vực ở hai thời điểm kiểm tra.
- Service Drop All cũng thể hiện đủ ba mức chất lượng ở cấp Phường và Tỉnh, hỗ trợ nhận diện các vùng có tỷ lệ rớt dịch vụ cao.
- User Throughput chủ yếu nằm ở mức Good và Medium; tỷ lệ Poor ở cấp Phường thấp (1,20% tại 02/10 và 1,79% tại 15/10), không ghi nhận vùng Tỉnh ở mức Poor tại hai mốc.
- Phân bố cho thấy bộ dữ liệu mô phỏng tạo ra khác biệt giữa các vùng và giữa các KPI. Đây là kết quả trên dữ liệu mô phỏng, không phải đo lường chất lượng mạng thực tế.

**Lưu ý về số lượng vùng được phân loại:** Tại 02/10, kết quả có 167 Phường và 33 Tỉnh; tại 15/10 có 168 Phường và 34 Tỉnh. Các tổng số trong bảng là số bản ghi có `quality_level` được tính vào phân bố, không tự động xem là tổng số vùng cấu hình. Trước khi nghiệm thu bản 1.0, cần ghi rõ nguyên nhân vùng không có nhãn phân loại tại 02/10 (ví dụ trạng thái dữ liệu hoặc thiếu giá trị/ngưỡng) nếu truy vấn kiểm tra xác định được; không tự suy đoán nguyên nhân.

**Các kịch bản dữ liệu đã được báo cáo trong PR #24:**

- Tỉnh thiếu dữ liệu: `01`.
- Phường `partial`: `25747`.
- Phường Traffic bằng 0 và có kịch bản sự cố: `25750`.
- Phường chất lượng kém: `25760`, `25768`.
- Cell invalid: `HCM-25760-1`.
- Sự cố tại phường `25750` ngày 15/10/2026.

### 9.4. Tài liệu phương pháp mô phỏng và kế hoạch kiểm thử (Issue #18)

Theo nội dung Vũ cập nhật cho Issue #18, hai tài liệu chính đã được tạo:

- `backend/docs/data-simulation.md`: mô tả nguồn và phạm vi dữ liệu mô phỏng; quy mô dữ liệu, KPI, cách phân bổ Cell theo khu vực; quy luật biến động theo giờ/khu vực; các kịch bản mô phỏng; giả định, giới hạn và cách tái tạo/QA dữ liệu.
- `backend/docs/test-plan.md`: xác định phạm vi kiểm thử chức năng và phi chức năng; trường hợp kiểm thử, dữ liệu đầu vào và kết quả mong đợi; phương pháp, công cụ, tiêu chí đánh giá; kiểm tra tính chính xác KPI/tổng hợp vùng và kế hoạch theo giai đoạn.

Các nội dung bổ sung được Vũ nêu gồm:

- `backend/docs/test-results.md`: tài liệu tổng hợp kết quả kiểm thử thực tế. Nội dung báo cáo ghi QA dữ liệu mô phỏng 41/41 PASS, pytest 30 passed, Bruno 11/11, Ruff check/format PASS và benchmark 700 request không có lỗi HTTP; đồng thời nêu một số endpoint chưa đạt mục tiêu p50 và các hạng mục còn thiếu. Tuy nhiên, checklist Issue #18 được cung cấp chưa đánh dấu `[x]` cho mục `test-results.md`; cần xác nhận trạng thái file/commit trước khi coi deliverable này hoàn tất.
- `backend/evidence/`: lưu ảnh chụp, log và kết quả chạy kiểm thử nội bộ. Thư mục nằm trong `.gitignore`, không được đưa vào PR; cần bảo quản nội bộ và dùng để đối chiếu `test-results.md`.

**Giới hạn diễn giải:** Các kết quả kiểm thử nêu trên là kết quả Vũ báo cáo cho bộ kiểm thử/tài liệu Issue #18. Không đồng nhất chúng với các lượt kiểm thử Backend mới hơn do An báo cáo (pytest 50, Bruno 15/15) hoặc với QA 35/35 được nêu riêng trong tài liệu Backend ngày 11/12. Các con số có thể thuộc phạm vi/lượt chạy khác nhau; khi tổng hợp nghiệm thu cần ghi rõ công cụ, phạm vi và thời điểm của từng lượt, không cộng hoặc thay thế lẫn nhau.

### 9.5. Giới hạn dữ liệu

- Không phải dữ liệu đo thực tế của VNPT; không dùng để kết luận chất lượng mạng thực tế.
- Chỉ mô phỏng 4G; chưa mô phỏng đầy đủ 5G, handover hoặc di động thuê bao giữa các Cell.
- Danh sách Cell và trạng thái hoạt động được xem là cố định trong 30 ngày mô phỏng.
- Service Drop All là định nghĩa phần trăm nhóm lựa chọn, không phải công thức 3GPP.
- Ngưỡng `team_proposed` là ngưỡng demo do nhóm đề xuất.
- Các số liệu phân bố và QA v1.1 là kết quả do Vũ cung cấp từ môi trường/nhánh kiểm tra; chỉ ghi nhận là đã có trên `main` sau khi xác nhận PR #24 đã merge. Tại mốc 02/10, bảng phân bố chỉ có 167 Phường và 33 Tỉnh được phân loại; cần làm rõ các vùng không có `quality_level`.

---

## 10. Bảo mật, quyền riêng tư và vận hành

### 10.1. Quyền riêng tư

- Không lưu dữ liệu thuê bao, thông tin cá nhân hoặc tọa độ trạm/Cell.
- API không trả mã Cell hoặc khóa nội bộ của CSDL.
- Chỉ sử dụng mã vùng hành chính để liên kết dữ liệu hiển thị.
- Ranh giới hành chính được tham chiếu từ bộ trích xuất `myleo198/sapnhap-bando-vn`, giấy phép hiển thị CC BY-NC 4.0; cần ghi attribution và tuân thủ giới hạn sử dụng phi thương mại.

### 10.2. Bảo vệ kết nối CSDL

PR #26 được merge ngày 07/12/2026, xử lý hai vấn đề:

1. Docker Compose bind cổng PostgreSQL vào `127.0.0.1` thay vì mọi interface mạng, hạn chế thiết bị khác trong LAN truy cập trực tiếp CSDL.
2. Thêm `connect_timeout` 5 giây và handler `OperationalError`; endpoint đọc CSDL trả `503 {"detail": "Khong ket noi duoc CSDL"}` khi không kết nối được. Do `localhost` thử IPv6 và IPv4 lần lượt, thời gian báo lỗi thực tế có thể khoảng 10 giây.

Container cũ cần được tạo lại bằng `docker compose up -d --wait` trong thư mục `backend/` để áp dụng bind mới; volume dữ liệu được giữ nguyên theo mô tả PR.

### 10.3. Quyền CI

PR #29 được merge ngày 09/12/2026, thêm `permissions: contents: read` cho workflow CI. Workflow chỉ cần đọc mã nguồn để checkout, cài phụ thuộc, chạy test/lint/build; không cần quyền ghi lên repository. Hai job Backend và Frontend đã được kiểm tra với quyền mới.

### 10.4. Phạm vi triển khai

- Demo dùng Docker Compose trên máy local.
- API hiện chỉ đọc (`GET`); không có đăng nhập trong phiên bản demo một người dùng.
- CORS chỉ cho `http://localhost:5173`.
- Mật khẩu CSDL lưu trong `.env`, không commit; `.env.example` chỉ là mẫu.
- Nếu triển khai nhiều người dùng hoặc đưa lên môi trường truy cập từ xa, cần thiết kế xác thực, phân quyền, HTTPS và chính sách CORS phù hợp. Cấu hình hiện tại không được coi là cấu hình production.

### 10.5. Rủi ro Frontend cần theo dõi

Issue #27 ghi nhận tooltip bản đồ có thể ghép trực tiếp các giá trị API vào chuỗi HTML mà chưa escape. Đây là rủi ro XSS nếu tên vùng/KPI chứa ký tự HTML. Cần escape tất cả dữ liệu động trước khi đưa vào HTML hoặc tạo tooltip bằng DOM và gán `textContent`; kiểm thử bằng chuỗi chứa `<b>`/thẻ HTML trước khi đóng Issue. Không sử dụng dữ liệu API chưa escape trong HTML.

---

## 11. Kiểm thử và tiêu chí đánh giá

### 11.1. Các lớp kiểm thử

| Lớp | Công cụ/phương pháp | Mục tiêu |
|---|---|---|
| Cấu trúc CSDL | SQL trên PostgreSQL 17 + PostGIS 3.5 | Tạo bảng, ràng buộc, trigger, View và Materialized View đúng cấu trúc |
| Chất lượng dữ liệu mô phỏng | `qa_simulation.py`, `backend/docs/data-simulation.md` | Kiểm số dòng, miền giá trị, kịch bản missing/partial/invalid/incident, phân bố chất lượng và khả năng tái tạo dữ liệu |
| Backend/API | pytest | Kiểm tra health, tham số, trạng thái dữ liệu, ngưỡng, lỗi 404/422/503, xếp hạng và xuất CSV |
| Hợp đồng API | Bruno | Kiểm thử request/response với nguồn dữ liệu và luồng thực tế |
| Đối chiếu độc lập | `scripts/verify_aggregation.py` | Tính lại từ `cell_kpi_values`, so với API; không dựa vào View/MV để tránh dùng chung logic cần kiểm chứng |
| Frontend | `npm run lint`, `npm run build` | Kiểm tra chất lượng mã và khả năng build |
| CI | GitHub Actions | Tự động chạy Backend và Frontend trên Pull Request/push theo cấu hình workflow |
| Kế hoạch kiểm thử | `backend/docs/test-plan.md` | Xác định phạm vi chức năng/phi chức năng, test case, đầu vào, kết quả mong đợi, công cụ và lịch kiểm thử theo giai đoạn |
| Kết quả và minh chứng | `backend/docs/test-results.md`, `backend/evidence/` | Lưu kết quả chạy thực tế và minh chứng nội bộ để reviewer đối chiếu; evidence không đưa vào PR do bị ignore |
| Demo liên thông | Docker Compose | Xác nhận DB, Backend, Frontend chạy cùng môi trường và hiển thị đúng dữ liệu |

### 11.2. Kết quả kiểm thử đã có

| Hạng mục | Kết quả được ghi nhận | Phạm vi/căn cứ |
|---|---:|---|
| QA dữ liệu SIM-4G v1.1 | 41/41 PASS | Kết quả QA do Vũ báo cáo trong nội dung Issue #18; phạm vi/lượt chạy cần đối chiếu với báo cáo Backend 35/35 riêng biệt |
| Phân bố `quality_level` từ `n46.mv_region_kpi` | 3 KPI chất lượng × 2 mốc thời gian × 2 cấp khu vực | Vũ cung cấp bảng tỷ lệ Good/Medium/Poor tại 02/10 và 15/10/2026 lúc 20:00; số lượng được phân loại lần lượt là 167/33 và 168/34 |
| QA Backend `qa_simulation.py` | 35/35 PASS | Kết quả được An ghi trong tài liệu Backend cập nhật 11/12; không gộp với QA 41/41 của Vũ khi chưa xác nhận cùng bộ kiểm tra |
| Pytest theo báo cáo phương pháp/kiểm thử của Vũ | 30 passed | Kết quả Vũ cung cấp trong nội dung Issue #18; là lượt/bộ kiểm thử riêng với các kết quả Backend cập nhật sau đó |
| Bruno theo báo cáo phương pháp/kiểm thử của Vũ | 11/11 PASS | Kết quả Vũ cung cấp trong nội dung Issue #18 |
| Benchmark theo báo cáo Vũ | 700 request, không có lỗi HTTP | Báo cáo Vũ; ghi nhận một số endpoint chưa đạt mục tiêu p50 nhưng nội dung cung cấp chưa nêu endpoint/số đo cụ thể |
| Đối chiếu độc lập trước bổ sung rankings | 12/12 ca khớp, sai số cho phép `1e-6` | PR #25, đã merge ngày 07/12 |
| Pytest sau bổ sung rankings | 46 passed | PR #28, đã merge ngày 09/12 |
| Đối chiếu độc lập sau bổ sung rankings | 15/15 ca khớp | PR #28; bao gồm 3 ca `/rankings` |
| Bruno (sau `/rankings`) | 13/13 PASS | PR #28 trên CSDL local BE-SAMPLE + SIM-4G |
| Kiểm thử mới nhất có `/exports` | Pytest 50 passed | Cập nhật triển khai endpoint xuất CSV ngày 10/12; kiểm thử local |
| Bruno mới nhất có `/exports` | 15/15 PASS | Cập nhật triển khai endpoint xuất CSV ngày 10/12; kiểm thử local |
| Đối chiếu độc lập mới nhất | 15/15 ca khớp | `verify_aggregation.py`, cập nhật ngày 10/12 |
| CSV mẫu | 35 dòng gồm header, BOM UTF-8 đúng | 34 tỉnh, một ngày; kiểm tra byte đầu `EF BB BF` |
| Ruff check / Ruff format | PASS | PR #28 |
| Frontend lint / build | PASS | PR #22 và các CI liên quan |
| CI read-only token | Backend và Frontend đều xanh | PR #29, đã merge ngày 09/12 |

**Công cụ đối chiếu độc lập:** `verify_aggregation.py` đọc trực tiếp dữ liệu Cell từ `cell_kpi_values`, tính lại KPI chất lượng bằng `Σ(KPI_cell × traffic_cell) / Σ traffic_cell`, tính Traffic bằng tổng, xác định trạng thái/nhãn chất lượng và so với các API. Công cụ hiện đối chiếu `/kpi-values`, `/compare`, `/regions/{code}/kpis`; PR #28 bổ sung đối chiếu `/rankings`. Công cụ cần CSDL đã nạp dữ liệu; không cần khởi động API server theo hướng dẫn PR #25.

### 11.3. Chỉ tiêu hiệu năng

Các kết quả dưới đây do An báo cáo, đo ngày 07/12/2026 trên máy local với nguồn `SIM-4G-2026-10`, một client, 100 lần gọi và gzip (trừ khi ghi chú khác). Đây là số đo thử nghiệm, không phải SLA production.

| Endpoint | p50 | p95 | Điều kiện/ghi chú |
|---|---:|---:|---|
| `/regions` (34 tỉnh) | 14,7 ms | 16,7 ms | Đạt mục tiêu p50 ≤ 17 ms |
| `/regions?level=ward` (168 phường) | 5,2 ms | 5,8 ms | Đạt mục tiêu p50 ≤ 5,7 ms |
| `/kpi-values` (giờ, 168 phường) | 8,0 ms | 9,3 ms | Local, SIM-4G |
| `/regions/79/kpis` (720 giờ × 4 KPI) | 42,6 ms | 50,0 ms | Local, SIM-4G |
| `/compare` (ngày, 34 tỉnh) | 6,4 ms | 7,5 ms | Local, SIM-4G |
| `/rankings` (30 ngày, phường) | 56,7 ms | 61,9 ms | Local, SIM-4G |
| `/rankings` (30 ngày, tỉnh) | 14,9 ms | 17,2 ms | Local, SIM-4G |
| `/exports` (30 ngày theo ngày, 168 phường) | 101,4 ms | 110,2 ms | Bản tạo file trong bộ nhớ; số đo trước tối ưu streaming |

Tải đồng thời trên endpoint nặng nhất (chuỗi 720 giờ): 10 client có p50 291 ms; 30 client có p50 871 ms; mức trần quan sát khoảng 33 request/giây với một tiến trình Uvicorn. Refresh hai Materialized View sau nạp dữ liệu mất khoảng 25 giây và khóa đọc trong thời gian refresh; không nạp dữ liệu hoặc sửa ngưỡng trong lúc demo.

Mốc tham chiếu `/regions` ban đầu sau cache là p50 17 ms cấp Tỉnh và 5,7 ms cấp Phường; kết quả đo mới 14,7 ms và 5,2 ms đều đạt giới hạn đã chốt. Các benchmark cần được lặp lại trong cùng điều kiện nếu dùng để so sánh phiên bản.

### 11.4. Kế hoạch kiểm thử tiếp theo

- **Tuần 7:** Kiểm thử liên thông Backend–Frontend–CSDL; chọn 3–5 vùng/giờ để tính tay và so với API bằng `verify_aggregation.py`; kiểm tra các tình huống `partial`, `missing`, zero traffic và incident.
- **Tuần 8:** Chạy lại độc lập các ca kiểm thử, xác nhận kết quả với người kiểm tra khác và lưu minh chứng.
- **Tuần 13:** Kiểm thử hồi quy sau các thay đổi tích hợp/tối ưu.
- **Tuần 16:** Chạy bộ kiểm thử cuối, ghi nhận kết quả và hoàn thiện hồ sơ bàn giao.

Danh sách ca chi tiết theo FR-02 đến FR-08 và NFR-01 đến NFR-06 được duy trì trong `backend/docs/test-plan.md` do Vũ xây dựng theo Issue #18. `DESIGN.md` chỉ tổng hợp phạm vi, nguyên tắc và mốc kiểm thử chung; không thay thế test plan chi tiết.

---

## 12. Rủi ro, giới hạn và việc cần hoàn thiện

| Vấn đề | Trạng thái/cách xử lý |
|---|---|
| Dữ liệu SIM-4G v1.1 | Đã có bảng phân bố ba KPI tại hai mốc 02/10 và 15/10, đọc trực tiếp `quality_level` từ Materialized View; vẫn cần xác nhận trạng thái merge PR #24 và làm rõ 1 Phường/1 Tỉnh chưa có bản ghi phân loại tại mốc 02/10 |
| Thiết kế UI chi tiết | Đức đã gửi `frontend/docs/design.md` trong PR #32 (đang mở); bao gồm wireframe, luồng sử dụng, trạng thái dữ liệu, thông tin bốn KPI và thiết kế so sánh/xếp hạng/xuất CSV. Cần review và merge PR trước khi xác nhận tài liệu trên `main`; không đồng nhất tài liệu thiết kế với việc hoàn tất triển khai UI |
| Phương pháp mô phỏng và test plan | Vũ đã tạo `backend/docs/data-simulation.md` và `backend/docs/test-plan.md`; cần rà soát chéo và bảo đảm nội dung được dẫn chiếu đúng trong DESIGN.md |
| Test results | `test-results.md` được mô tả nhưng checklist Issue #18 chưa đánh dấu hoàn tất; xác nhận file/commit và thống nhất phạm vi các kết quả 41/41, 35/35, 30 passed trước khi chốt nghiệm thu |
| Minh chứng QA | `backend/evidence/` nằm trong `.gitignore`, không nằm trong PR; cần giữ nội bộ và bảo đảm `test-results.md` dẫn chiếu minh chứng có thể kiểm tra |
| Xuất CSV | PR #30 đã merge theo tài liệu Backend ngày 11/12. Bản hiện tại tạo file trong bộ nhớ; phương án streaming theo lô 5.000 dòng đã viết nhưng chờ PR riêng dự kiến 17/12 |
| Tooltip XSS | Issue #27 yêu cầu escape dữ liệu động API trước khi ghép HTML; cần kiểm thử và đóng issue |
| Xác thực người dùng | Chưa có trong bản demo local; phải bổ sung nếu triển khai nhiều người dùng/truy cập từ xa |
| Dữ liệu mô phỏng | Không đại diện dữ liệu đo mạng VNPT; mọi màn hình/bản xuất phải ghi rõ nhãn mô phỏng |
| Ngưỡng chất lượng | `team_proposed` là ngưỡng đề xuất; cần xác nhận nếu có chuẩn nội bộ VNPT được cung cấp |
| Làm mới MV | Quên refresh sau khi cập nhật dữ liệu/ngưỡng có thể khiến API trả dữ liệu cũ; phải giữ bước refresh trong script vận hành |

---

## 13. Tổ chức tài liệu và rà soát chéo

`docs/DESIGN.md` là tài liệu giải pháp tổng thể, không thay thế các tài liệu chuyên sâu. Các tài liệu liên quan được duy trì riêng và được dẫn chiếu như sau:

| Tài liệu | Nội dung chi tiết | Phần trong DESIGN.md |
|---|---|---|
| `docs/SCHEMA.md` | Bảng, khóa, ràng buộc, KPI, View/MV và quy tắc CSDL | Mục 5–6 |
| `backend/docs/backend-design.md` | Kiến trúc Backend, vận hành, API, bảo mật và hiệu năng | Mục 4, 7, 10–11 |
| `backend/docs/api-contract.md` | Tham số, JSON, trạng thái và mã lỗi API | Mục 7–8 |
| `frontend/docs/design.md` (PR #32, Issue #17) | Wireframe, luồng giao diện, trạng thái hiển thị, chi tiết so sánh/xếp hạng/xuất CSV; PR đang mở tại thời điểm cập nhật | Mục 8 |
| `backend/docs/data-simulation.md` (theo Issue #18) | Phương pháp mô phỏng, giả định, giới hạn và từ điển dữ liệu | Mục 9 |
| `backend/docs/test-plan.md` (theo Issue #18) | Phạm vi kiểm thử chức năng/phi chức năng, test case, đầu vào, kết quả mong đợi, công cụ và kế hoạch tuần 7–16 | Mục 11 |
| `backend/docs/test-results.md` (bổ sung Issue #18) | Kết quả kiểm thử thực tế; checklist cần xác nhận trạng thái hoàn thành | Mục 11 |
| `backend/evidence/` (nội bộ, bị ignore) | Ảnh chụp, log và minh chứng kiểm thử dùng để đối chiếu | Mục 11 |

Trước khi chốt bản 1.0:

- Đạt rà soát phần kiến trúc, CSDL, KPI và các quyết định nghiệp vụ.
- An rà soát phần Backend/API, mã lỗi, vận hành và độ khớp API Contract.
- Đức rà soát luồng giao diện, wireframe, trạng thái và thông tin KPI hiển thị.
- Vũ rà soát `data-simulation.md`, `test-plan.md`, xác nhận trạng thái `test-results.md` và tính nhất quán giữa số liệu QA/pytest/Bruno với minh chứng trong `backend/evidence/`.
- Các góp ý cần được ghi nhận trên Issue #19 hoặc issue tương ứng; chỉ đánh dấu hoàn thành khi phần tài liệu và minh chứng đã có.

---

## 14. Tài liệu và minh chứng tham chiếu

- [Issue #19 – Tài liệu thiết kế giải pháp tuần 6 và các quyết định cần chốt](https://github.com/KatoPan625/n4-6-network-quality-map/issues/19)
- [Issue #17 – Thiết kế giao diện cho tài liệu thiết kế tuần 6](https://github.com/KatoPan625/n4-6-network-quality-map/issues/17)
- [Issue #18 – Phương pháp dữ liệu mô phỏng và kế hoạch kiểm thử](https://github.com/KatoPan625/n4-6-network-quality-map/issues/18)
- [Issue #27 – Rà soát bảo mật tooltip bản đồ](https://github.com/KatoPan625/n4-6-network-quality-map/issues/27)
- [PR #20 – API Contract v1 và Backend Design](https://github.com/KatoPan625/n4-6-network-quality-map/pull/20)
- [PR #22 – Nguồn mặc định và giới hạn thời gian trên Frontend](https://github.com/KatoPan625/n4-6-network-quality-map/pull/22)
- [PR #24 – Phân hóa dữ liệu SIM-4G theo vùng](https://github.com/KatoPan625/n4-6-network-quality-map/pull/24) – đang mở/chờ xử lý review tại thời điểm cập nhật.
- [PR #25 – Script đối chiếu API với phép tính độc lập](https://github.com/KatoPan625/n4-6-network-quality-map/pull/25) – merged 07/12/2026.
- [PR #26 – Giới hạn PostgreSQL ở localhost và trả 503 khi mất CSDL](https://github.com/KatoPan625/n4-6-network-quality-map/pull/26) – merged 07/12/2026.
- [PR #28 – API xếp hạng vùng chất lượng kém](https://github.com/KatoPan625/n4-6-network-quality-map/pull/28) – merged 09/12/2026.
- [PR #29 – Giới hạn quyền GITHUB_TOKEN chỉ đọc mã nguồn](https://github.com/KatoPan625/n4-6-network-quality-map/pull/29) – merged 09/12/2026.
- [PR #30 – GET /api/v1/exports xuất CSV theo khu vực, KPI và khoảng ngày](https://github.com/KatoPan625/n4-6-network-quality-map/pull/30) – đã merge theo tài liệu Backend cập nhật 11/12/2026.
- [PR #32 – Thiết kế giao diện chi tiết, so sánh, xếp hạng và thiếu dữ liệu](https://github.com/KatoPan625/n4-6-network-quality-map/pull/32) – bổ sung `frontend/docs/design.md`; đang Open/chờ review tại thời điểm cập nhật.
- `backend/docs/data-simulation.md`, `backend/docs/test-plan.md`, `backend/docs/test-results.md` và `backend/evidence/` – đầu ra do Vũ mô tả theo Issue #18; trạng thái checklist của `test-results.md` cần xác nhận.

---

## 15. Lịch sử phiên bản

| Phiên bản | Ngày | Thay đổi |
|---|---|---|
| 0.9 | 10/12/2026 | Tổng hợp kiến trúc, CSDL, KPI, Backend/API, Frontend, dữ liệu mô phỏng, bảo mật và kiểm thử theo trạng thái dự án tuần 6 |
| 0.95 | 10/12/2026 | Bổ sung đặc tả `/api/v1/exports`, định dạng CSV, kết quả kiểm thử local, giới hạn bộ nhớ và cập nhật kế hoạch tích hợp Frontend |
| 0.96 | 11/12/2026 | Cập nhật Backend/API theo tài liệu An ngày 11/12; ghi nhận PR #30; bổ sung phương pháp dữ liệu mô phỏng, test plan, test results và minh chứng theo Issue #18 của Vũ; cập nhật benchmark/rủi ro và phân biệt các lượt QA |
| 0.97 | 11/12/2026 | Bổ sung bảng phân bố Good/Medium/Poor của ba KPI tại hai mốc 02/10 và 15/10/2026 từ `n46.mv_region_kpi`; cập nhật nhận xét và lưu ý về số lượng vùng được phân loại tại mốc 02/10 |
| 0.98 | 11/12/2026 | Bổ sung thiết kế Frontend theo PR #32: phạm vi FR-02–FR-07, wireframe bốn màn hình/thành phần, luồng thao tác, quy tắc trạng thái, thông tin bắt buộc của bốn KPI và phân công biểu đồ; ghi rõ PR còn mở/chờ review |
| 1.0 | Dự kiến trước 12/12/2026 | Rà soát chéo, xác minh trạng thái các PR, tích hợp các tài liệu thành phần đã merge và chốt tài liệu thiết kế chung |

---

## 16. Ghi chú khi đưa tài liệu vào repository

Thư mục `docs/` hiện được `.gitignore` bỏ qua ngoại trừ một số file được cho phép. Để thêm tài liệu này lên GitHub, cập nhật `.gitignore` trong cùng Pull Request bằng quy tắc:

```gitignore
!/docs/DESIGN.md
```

Đồng thời cần đồng bộ bản Schema ngày 05/12 vào `docs/SCHEMA.md` nếu repository vẫn đang giữ bản 19/11. Không thay đổi DDL chỉ vì tài liệu được cập nhật; chỉ thay đổi SQL khi có diff cấu trúc đã được review và kiểm thử.
