# N4.6 – Tài liệu thiết kế giải pháp

**Đề tài:** Bản đồ số hiển thị chất lượng mạng di động 4G theo khu vực\
**Nhóm:** 07 – HKDN UTH–VNPT NET\
**Phiên bản tài liệu:** 1.1 – Rà soát KPI và cập nhật triển khai\
**Ngày cập nhật:** 23/12/2026\
**Phạm vi:** Mạng di động 4G; dữ liệu KPI cấp Cell theo giờ; tổng hợp và hiển thị theo Phường/Tỉnh.
**Trạng thái:** Đối chiếu với [main tại e6157bb](https://github.com/KatoPan625/n4-6-network-quality-map/commit/e6157bbd685bc404710e404d23de6353ca96b39b). Xem [minh chứng #42](RA_SOAT_42.md).

> **Quy ước trạng thái:** “Đã merge” nghĩa là thay đổi đã có trên nhánh `main`. “Đã viết/chờ PR” nghĩa là đã có code hoặc tài liệu trên nhánh làm việc nhưng chưa được hợp nhất. Các kết quả kiểm thử dưới đây ghi theo lượt chạy và commit cụ thể, không được hiểu là nghiệm thu production.

---

## 1. Mục tiêu và phạm vi

Hệ thống cung cấp bản đồ số để nhân viên kỹ thuật giám sát theo dõi chất lượng mạng di động 4G theo khu vực hành chính, xem biến động KPI theo thời gian, so sánh hai mốc và xác định những khu vực có chất lượng thấp.

### 1.1. Phạm vi phiên bản 1

| Nội dung | Phạm vi thiết kế |
|---|---|
| Công nghệ mạng | Giai đoạn 1 sử dụng 4G; cấu trúc dữ liệu có trường RAT để có thể mở rộng sau này |
| Khu vực | 34 tỉnh/thành và 168 phường/xã có dữ liệu chi tiết trong bộ dữ liệu hiện tại |
| Dữ liệu Cell | 996 Cell mô phỏng |
| KPI | CSSR, Service Drop All, User Throughput (Downlink), Traffic |
| Độ phân giải | Dữ liệu gốc theo Cell/giờ; có thể tổng hợp theo giờ hoặc ngày |
| Nguồn dữ liệu | `BE-SAMPLE` phục vụ kiểm thử; `SIM-4G-2026-10` phục vụ demo và đánh giá phân bố |
| Người dùng | Nhân viên kỹ thuật giám sát hệ thống |
| Môi trường demo | Chạy local bằng Docker Compose |

### 1.2. Ngoài phạm vi phiên bản 1

- Không kết nối trực tiếp để thu thập số liệu mạng thật từ hệ thống VNPT NET trong phạm vi demo hiện tại.
- Không triển khai API nhập file `POST /imports`; dữ liệu được nạp bằng script Backend.
- Chức năng xuất báo cáo dùng CSV; không triển khai xuất PDF trong phiên bản 1.
- Không lưu số thuê bao, dữ liệu cá nhân hoặc tọa độ trạm/Cell.
- Bản demo local chưa có xác thực và phân quyền nhiều người dùng.
- Không mô phỏng đầy đủ handover hoặc di chuyển thuê bao giữa các Cell.

## 2. Yêu cầu và nguyên tắc thiết kế

### 2.1. Yêu cầu chức năng chính

| Nhóm chức năng | Yêu cầu | Cách đáp ứng |
|---|---|---|
| Bản đồ | Hiển thị chất lượng theo Tỉnh/Phường | Leaflet hiển thị GeoJSON; ghép KPI với ranh giới qua `region_code` |
| Bộ lọc | Chọn nguồn, KPI, cấp vùng và thời gian | Frontend lấy danh mục từ API; giới hạn thời gian theo nguồn |
| Chú giải | Phân biệt Good/Medium/Poor và trạng thái dữ liệu | Sử dụng `quality_level`, `threshold_type`, `status`, `reason` |
| Chi tiết vùng | Xem KPI và chuỗi thời gian của vùng | `/api/v1/regions/{code}/kpis` |
| So sánh | So sánh hai mốc A/B và chênh lệch | `/api/v1/compare`, `delta = value_b - value_a` |
| Xếp hạng | Liệt kê vùng có chất lượng thấp theo KPI/khoảng ngày | `/api/v1/rankings` |
| Xuất báo cáo | Tải CSV theo KPI, khu vực và khoảng thời gian | `/api/v1/exports` |

### 2.2. Nguyên tắc xuyên suốt

1. API vùng, Frontend và CSV dùng mã ổn định (`region_code`, `kpi_code`, `source_code`). Chỉ dùng `cell_code` nội bộ khi nạp và đối chiếu dữ liệu.
2. Frontend lấy danh sách KPI và nguồn dữ liệu từ API, không viết cứng trong giao diện.
3. Dữ liệu mô phỏng phải được gắn nhãn `data_nature = simulated`.
4. Dữ liệu thiếu được biểu diễn bằng `NULL` và trạng thái tương ứng; không thay bằng số 0.
5. Công thức KPI phải thống nhất giữa View, API, giao diện và công cụ đối chiếu độc lập.
6. Thời gian nghiệp vụ sử dụng `Asia/Ho_Chi_Minh`.
7. Phân biệt rõ chức năng đã merge với phần đang chờ PR hoặc mới ở mức kế hoạch.

## 3. Quyết định thiết kế tại Issue #19

Các quyết định nghiệp vụ được thống nhất trong Issue #19 ngày 02–04/12/2026.

| Ngày | Nội dung | Quyết định |
|---|---|---|
| 02/12 | Nhập dữ liệu | Không triển khai `POST /imports` trong phiên bản 1; nạp dữ liệu bằng script Backend |
| 02/12 | Xuất báo cáo | Dùng `GET /api/v1/exports`, định dạng CSV; không xuất PDF trong phiên bản 1 |
| 02/12 | Biểu đồ so sánh | Có biểu đồ so sánh hai mốc; Vũ phụ trách dữ liệu/đối chiếu, Đức tích hợp và hiển thị trên Frontend |
| 02/12 | Xếp hạng vùng kém | Bổ sung chức năng xếp hạng khu vực chất lượng thấp theo KPI và khoảng thời gian |
| 02/12 | Demo | Chạy local bằng Docker Compose |
| 02/12 | Hiệu năng `/regions` | Mục tiêu p50 không vượt 17 ms cấp Tỉnh và 5,7 ms cấp Phường trong điều kiện benchmark đã thống nhất |
| 02/12 | Độ chính xác | Đối chiếu số liệu API với phép tính độc lập từ dữ liệu Cell |
| 04/12 | Xếp hạng | Chỉ áp dụng ba KPI chất lượng; tối đa 31 ngày; `partial` vẫn được xếp hạng nếu có giá trị, `missing` bị loại; `poor_hours` đếm từ dữ liệu giờ |
| 04/12 | CSV | UTF-8 BOM, CRLF, dòng đầu là header; có `source_code`, `data_nature`, `exported_at`; tối đa 31 ngày |
| 04/12 | Thời gian | Dùng múi giờ Việt Nam; `from` và `to` phải truyền cùng nhau hoặc cùng bỏ trống; khoảng truy vấn tối đa 31 ngày |

### 3.1. Quy tắc xuất CSV

- Hỗ trợ cả bốn KPI: `cssr`, `service_drop_all`, `user_throughput`, `traffic`.
- `level`: `province` hoặc `ward`, mặc định `province`.
- `period_type`: `hour` hoặc `day`, mặc định `day`.
- `from` và `to` phải truyền cả hai hoặc bỏ trống cả hai; khoảng tối đa 31 ngày, theo giờ Việt Nam.
- `region` có thể truyền lặp để chọn nhiều khu vực; `source` chọn nguồn dữ liệu.
- Content-Type: `text/csv; charset=utf-8`; file UTF-8 BOM và xuống dòng CRLF.
- Tên file: `n46_<kpi>_<level>_<period_type>_<from>_<to>.csv`.
- Dòng đầu tiên là header, không có các dòng ghi chú trước header.
- Các cột: `region_code`, `region_name`, `kpi_code`, `unit`, `period_type`, `period`, `value`, `status`, `reason`, `quality_level`, `threshold_type`, `cells_reported`, `cells_total`, `updated_at`, `source_code`, `data_nature`, `exported_at`.
- Số liệu phải khớp `/api/v1/kpi-values` ở cùng nguồn, vùng, KPI và mốc thời gian. Giá trị thiếu để trống, không thay bằng 0.

### 3.2. Trạng thái các quyết định

- `/rankings` đã được triển khai trong PR #28 và merge vào `main`.
- `/exports` đã được triển khai trong PR #30 và merge vào `main`.
- Đã merge xuất CSV theo lô (#43) và demo Backend bằng Docker (#49).

## 4. Kiến trúc tổng thể

### 4.1. Kiến trúc logic

```mermaid
flowchart LR
    subgraph INGEST[Quy trình nạp dữ liệu]
        R[load_regions.py<br/>GeoJSON ranh giới]
        B[load_sample.py<br/>BE-SAMPLE]
        S[generate_simulation.py<br/>SIM-4G-2026-10]
    end
    subgraph DB[PostgreSQL 17 + PostGIS 3.5]
        T[(Bảng dữ liệu gốc)]
        V[View nghiệp vụ<br/>v_region_kpi<br/>v_region_kpi_daily]
        M[(Materialized View<br/>mv_region_kpi<br/>mv_region_kpi_daily)]
    end
    API[FastAPI Backend]
    UI[React + Vite<br/>Leaflet + Chart.js]
    R --> T
    B --> T
    S --> T
    T --> V --> M
    M --> API
    T --> API
    API -->|JSON / GeoJSON / CSV| UI
```

### 4.2. Thành phần và trách nhiệm

| Thành phần | Công nghệ/công cụ | Trách nhiệm |
|---|---|---|
| CSDL | PostgreSQL 17, PostGIS 3.5 | Lưu ranh giới, Cell, KPI, nguồn, ngưỡng và giá trị gốc |
| Nạp dữ liệu | Python scripts | Nạp GeoJSON, dữ liệu thử và dữ liệu mô phỏng; chạy QA |
| Tổng hợp | SQL View/Materialized View | Tổng hợp Cell → Phường/Tỉnh theo giờ/ngày |
| Backend/API | FastAPI, SQLAlchemy, psycopg 3, `uv` | Cung cấp API đọc và xử lý quy tắc nghiệp vụ |
| Frontend | React + Vite | Bộ lọc, điều hướng, trạng thái và gọi API |
| Bản đồ | Leaflet | Hiển thị ranh giới, tô màu theo KPI |
| Biểu đồ | Chart.js (`react-chartjs-2`) | Hiển thị chuỗi thời gian và so sánh |
| Kiểm thử | pytest, Bruno, Ruff | Kiểm thử Backend, hợp đồng API, chất lượng mã |
| CI | GitHub Actions | Tự động kiểm tra Backend và Frontend |
| Demo | Docker Compose | Khởi động CSDL và dịch vụ local |

### 4.3. Luồng dữ liệu

1. Nạp ranh giới hành chính và danh mục Cell.
2. Nạp `BE-SAMPLE` hoặc sinh/nạp `SIM-4G-2026-10`.
3. Lưu KPI gốc tại `cell_kpi_values` theo nguồn, Cell, KPI và giờ.
4. View nghiệp vụ tổng hợp Cell lên Phường/Tỉnh, xác định trạng thái và nhãn chất lượng.
5. Refresh Materialized View để API truy vấn kết quả tổng hợp.
6. FastAPI trả JSON/GeoJSON/CSV; Frontend kết hợp kết quả KPI với ranh giới qua `region_code`.

Khi dữ liệu hoặc ngưỡng thay đổi, phải refresh hai Materialized View trước khi sử dụng kết quả mới.

## 5. Thiết kế Database

### 5.1. Quy mô và quy ước

| Hạng mục | Thiết kế |
|---|---|
| Hệ quản trị | PostgreSQL 17 + PostGIS 3.5 |
| Schema | `n46` |
| Địa lý | 34 tỉnh/thành; 168 phường/xã chi tiết |
| Cell | 996 Cell mô phỏng |
| KPI | 4 KPI |
| Dữ liệu SIM-4G | 01–30/10/2026, 720 mốc giờ |
| Thời gian | `TIMESTAMPTZ`, `Asia/Ho_Chi_Minh` |
| Hình học | `MultiPolygon`, SRID 4326 |

### 5.2. Các bảng nghiệp vụ

| Bảng | Vai trò | Trường/quan hệ chính |
|---|---|---|
| `regions` | Danh mục vùng và ranh giới | `region_id`, `region_code`, `parent_region_id`, `geom` |
| `cells` | Danh mục Cell | `cell_id`, `cell_code`, `province_id`, `ward_id`, `rat`, `is_active` |
| `data_sources` | Metadata nguồn dữ liệu | `source_id`, `source_code`, khoảng thời gian, `method_version`, `random_seed`, `is_default` |
| `kpis` | Danh mục KPI | `kpi_id`, `kpi_code`, `unit`, `aggregation_rule`, `higher_is_better` |
| `kpi_thresholds` | Ngưỡng phân loại chất lượng | `kpi_id`, `quality_level`, `threshold_type` |
| `cell_kpi_values` | Giá trị KPI gốc theo Cell/giờ | `source_id`, `cell_id`, `kpi_id`, `period_start`, `value`, `status` |

### 5.3. Quan hệ dữ liệu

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

- `regions` tự liên kết để biểu diễn Tỉnh và Phường/Xã.
- Mỗi Cell bắt buộc gắn một Tỉnh; `ward_id` có thể NULL ở tỉnh chưa có dữ liệu phường chi tiết. Khi có dữ liệu Phường, Cell phải được gán đúng phường thuộc tỉnh đó.
- Không lưu tọa độ trạm/Cell.
- Khóa duy nhất nghiệp vụ của `cell_kpi_values`: `(source_id, cell_id, kpi_id, period_start)`.
- `kpi_thresholds` chỉ áp dụng cho KPI chất lượng, không áp dụng `traffic`.

### 5.4. View và Materialized View

| Đối tượng | Chức năng |
|---|---|
| `v_region_kpi` | Tổng hợp KPI cấp vùng theo giờ và phân loại chất lượng |
| `v_region_kpi_daily` | Tổng hợp KPI cấp vùng theo ngày địa phương |
| `v_kpi_threshold_check` | Kiểm tra cấu hình/liên tục các khoảng ngưỡng |
| `mv_region_kpi` | Lưu kết quả tổng hợp theo giờ để API truy vấn |
| `mv_region_kpi_daily` | Lưu kết quả tổng hợp theo ngày để API truy vấn |

Chi tiết trường, kiểu dữ liệu, ràng buộc, trigger và chỉ mục được duy trì trong [Database Schema](SCHEMA.md) và các script SQL tương ứng.

## 6. KPI và quy tắc tổng hợp

### 6.1. Danh mục KPI

| `kpi_code` | Tên | Đơn vị | Quy tắc tổng hợp | Chiều chất lượng |
|---|---|---:|---|---|
| `cssr` | Call Setup Success Rate (CSSR/A1) | % | `traffic_weighted` | Cao hơn tốt hơn |
| `service_drop_all` | Service Drop All | % | `traffic_weighted` | Thấp hơn tốt hơn |
| `user_throughput` | User Throughput (Downlink) | Mbps | `traffic_weighted` | Cao hơn tốt hơn |
| `traffic` | Traffic Volume | GB thập phân | `sum` | Không áp dụng |

### 6.2. Định nghĩa và công thức

**CSSR:** Tên Mentor dùng cho chỉ số tương ứng A1 – Initial E-RAB establishment success rate theo 3GPP TS 32.450 V19.0.0 (2025-10), mục 6.1.1. Dữ liệu hiện tại lưu giá trị KPI cuối cùng được mô phỏng tại Cell/giờ; không lưu counter thành phần để tính lại.

```text
CSSR (%) =
  (Σ RRC.ConnEstabSucc / Σ RRC.ConnEstabAtt)
  × (S1SIG.ConnEstabSucc / S1SIG.ConnEstabAtt)
  × (Σ ERAB.EstabInitSuccNbr / Σ ERAB.EstabInitAttNbr)
  × 100
```

**Service Drop All:** Công thức tỷ lệ do nhóm lựa chọn cho dữ liệu mô phỏng, không trình bày như công thức do 3GPP quy định.

```text
Service Drop All (%) =
  số E-RAB giải phóng bất thường khi vẫn còn dữ liệu trong buffer
  / tổng số E-RAB giải phóng × 100
```

Nếu mẫu số bằng 0, KPI không xác định; lưu `status = missing`, `value = NULL`.

**User Throughput (Downlink):** Tham chiếu 3GPP TS 32.450 V19.0.0 (2025-10), mục 6.3.1.

```text
User Throughput (kbit/s) = ThpVolDl / ThpTimeDl
User Throughput (Mbps)   = (ThpVolDl / ThpTimeDl) / 1000
```

**Traffic:** Lưu tổng lượng Traffic trong giờ, đơn vị GB thập phân (`1 GB = 10^9 byte`); khi tổng hợp vùng dùng `SUM` và làm trọng số cho ba KPI chất lượng.

### 6.3. Công thức tổng hợp Cell → Phường/Tỉnh

Với ba KPI chất lượng (`cssr`, `service_drop_all`, `user_throughput`):

```text
KPI_region(hour) =
    SUM(KPI_cell(hour) × Traffic_cell(hour))
    / SUM(Traffic_cell(hour))
```

Chỉ Cell có KPI hợp lệ và Traffic hợp lệ tại cùng nguồn, cùng Cell, cùng giờ mới được xét; chỉ Traffic dương (`> 0`) đóng góp vào tử số và mẫu số. Traffic của Cell thiếu KPI tương ứng không được đưa vào mẫu số.

Với Traffic:

```text
Traffic_region(hour) = SUM(Traffic_cell(hour))
```

Theo ngày, tổng hợp từ bản ghi Cell-hour theo lịch `Asia/Ho_Chi_Minh`; không tạo bảng ngày nhập liệu riêng. Giá trị của một khoảng nhiều ngày được tính theo trọng số Traffic trên toàn bộ giờ trong khoảng, không lấy trung bình cộng các ngày.

### 6.4. Ngưỡng phân loại `team_proposed`

| KPI | Good | Medium | Poor |
|---|---|---|---|
| CSSR | ≥ 98% | 95% đến dưới 98% | < 95% |
| Service Drop All | ≤ 2% | > 2% đến 5% | > 5% |
| User Throughput | ≥ 16 Mbps | 5 đến dưới 16 Mbps | < 5 Mbps |

Các ngưỡng trên là `team_proposed`, do nhóm đề xuất cho demo; không trình bày như tiêu chuẩn chính thức của VNPT hoặc 3GPP. `traffic` không có mức Good/Medium/Poor.

### 6.5. Trạng thái dữ liệu

| Trạng thái | Ý nghĩa | Giá trị |
|---|---|---|
| `ok` | Đủ Cell/Cell-hour kỳ vọng có dữ liệu hợp lệ | Có `value` nếu phép tính xác định |
| `partial` | Có dữ liệu nhưng thiếu một phần Cell/Cell-hour | Có thể có `value` và `quality_level`; Frontend cần gắn cờ |
| `missing` | Không có dữ liệu hợp lệ để tính | `value = null` |
| `no_positive_traffic` | Không có Traffic dương để tính trung bình có trọng số | `value = null`, kèm `reason` |

`partial` là trạng thái suy ra ở cấp vùng, không phải trạng thái ghi trực tiếp cho bản ghi Cell. Vùng `partial` vẫn có thể được phân loại nếu có giá trị hợp lệ. Trường hợp `quality_level = null` không được giao diện tự gán Good/Medium/Poor.

## 7. Thiết kế Backend và API

### 7.1. Nguyên tắc Backend

- FastAPI cung cấp các endpoint đọc dữ liệu; phiên bản 1 không triển khai API nhập file.
- API đọc kết quả tổng hợp từ Materialized View sau khi được refresh.
- Truy vấn SQL sử dụng tham số bind.
- Khi bỏ trống `source`, Backend dùng nguồn mặc định `SIM-4G-2026-10` theo cấu hình nguồn.
- Không trả khóa tự tăng, mã Cell hoặc tọa độ ra Frontend.

### 7.2. Danh sách API và trạng thái

| Endpoint | Chức năng | Trạng thái cập nhật 23/12/2026 |
|---|---|---|
| `GET /health`, `/health/db` | Kiểm tra Backend/CSDL | Đã merge |
| `GET /api/v1/kpis`, `/sources` | Danh mục KPI và nguồn dữ liệu | Đã merge |
| `GET /api/v1/regions?level=` | GeoJSON Tỉnh/Phường | Đã merge; GeoJSON đơn giản hóa và cache trong bộ nhớ |
| `GET /api/v1/kpi-values` | KPI của các vùng tại một giờ/ngày | Đã merge |
| `GET /api/v1/regions/{code}/kpis` | Chuỗi thời gian KPI của một vùng | Đã merge |
| `GET /api/v1/compare` | So sánh hai mốc và trả `delta` | Đã merge |
| `GET /api/v1/rankings` | Xếp hạng vùng chất lượng kém | Đã merge trong PR #28 |
| `GET /api/v1/exports` | Xuất CSV | #30, #43 và #57 đã merge |

### 7.3. Quy tắc API chung

- Prefix API: `/api/v1/`; endpoint health không dùng prefix.
- JSON UTF-8; bản đồ dùng GeoJSON WGS84 (EPSG:4326), geometry `MultiPolygon`.
- Thời gian nghiệp vụ theo `Asia/Ho_Chi_Minh`.
- Khoảng nguồn dùng `[period_from, period_to)`; `period_to` không bao gồm.
- Mã vùng không tồn tại hoặc sai cấp trả 404; tham số không hợp lệ trả 422.
- Khi không kết nối được CSDL, endpoint cần CSDL trả HTTP 503 với JSON `{"detail": "Khong ket noi duoc CSDL"}`.

### 7.4. Xếp hạng vùng chất lượng kém

Ví dụ:

```text
GET /api/v1/rankings?kpi=cssr&level=ward&from=2026-10-01&to=2026-10-30&limit=10&source=SIM-4G-2026-10
```

Quy tắc:

- Chỉ nhận ba KPI chất lượng; `traffic` trả 422.
- `level`: `province` hoặc `ward`, mặc định `ward`; `limit` từ 1 đến 50, mặc định 10.
- `from` và `to` phải truyền cùng nhau hoặc cùng bỏ trống; ngày đầu/cuối được tính; tối đa 31 ngày.
- KPI của cả khoảng được tính theo trọng số Traffic trên tất cả giờ, không lấy trung bình cộng theo ngày.
- CSSR và User Throughput xếp giá trị thấp trước; Service Drop All xếp giá trị cao trước; nếu bằng nhau, sắp theo `region_code`.
- Trả `rank`, `value`, `quality_level`, `poor_hours`, `status`, `cell_hours_reported`, `cell_hours_expected` và `updated_at`.
- Vùng `partial` vẫn được xếp hạng nếu có giá trị hợp lệ; `missing` và `no_positive_traffic` bị loại.

PR #28 đã merge. Kết quả kiểm thử trên `main` sau đó được cập nhật tại mục 12.

### 7.5. Xuất báo cáo CSV

Ví dụ:

```text
GET /api/v1/exports?kpi=cssr&level=ward&period_type=hour&from=2026-10-15&to=2026-10-15
```

Quy tắc:

- `kpi` nhận cả bốn KPI; `level` mặc định `province`; `period_type` mặc định `day`.
- `from`/`to` phải truyền cả hai hoặc bỏ trống cả hai; tối đa 31 ngày.
- `region` có thể lặp; `source` chọn nguồn dữ liệu.
- Content-Type `text/csv; charset=utf-8`; UTF-8 BOM; CRLF.
- Tên file `n46_<kpi>_<level>_<period_type>_<from>_<to>.csv`.
- Header là dòng đầu tiên, gồm 17 cột theo API Contract: `region_code`, `region_name`, `kpi_code`, `unit`, `period_type`, `period`, `value`, `status`, `reason`, `quality_level`, `threshold_type`, `cells_reported`, `cells_total`, `updated_at`, `source_code`, `data_nature`, `exported_at`.
- Giá trị phải giống `/kpi-values` ở cùng điều kiện; dữ liệu thiếu để trống, không ghi 0.

Sau [#43](https://github.com/KatoPan625/n4-6-network-quality-map/pull/43), `/exports` đọc bằng con trỏ phía máy chủ và gửi CSV theo lô 5.000 dòng. [#57](https://github.com/KatoPan625/n4-6-network-quality-map/pull/57) lấy mã KPI cho tên file từ danh mục và giới hạn bộ lọc ở 200 mã vùng mỗi yêu cầu. Vượt giới hạn trả HTTP 422.

### 7.6. Quyết định vận hành liên quan Backend

- PR #26 đã merge: PostgreSQL chỉ bind `127.0.0.1`; thêm timeout kết nối và xử lý `OperationalError` để API trả 503 thống nhất khi mất CSDL.
- PR #29 đã merge: GitHub Actions giới hạn `GITHUB_TOKEN` ở quyền `contents: read`.
- `setup_demo.ps1 -WithSample` dựng CSDL, nạp dữ liệu và chạy API qua profile `demo`. `docker compose up -d --wait` mặc định chỉ bật CSDL. Frontend chạy riêng.

## 8. Thiết kế Frontend

Thiết kế chi tiết được duy trì trong `frontend/docs/design.md` và được bổ sung qua PR #32. PR #32 đã được merge; Issue #17 đã đóng theo thông tin cập nhật của Đạt ngày 12/12/2026.

### 8.1. Màn hình và chức năng

1. **Bản đồ:** bộ lọc nguồn, KPI, cấp vùng và thời gian; ranh giới Tỉnh/Phường, chú giải và trạng thái dữ liệu.
2. **Chi tiết vùng:** giá trị KPI, đơn vị, thời gian cập nhật, trạng thái và biểu đồ chuỗi thời gian.
3. **So sánh:** hai mốc A/B, giá trị và chênh lệch `B − A` qua `/api/v1/compare`.
4. **Xếp hạng:** danh sách vùng chất lượng kém theo `/api/v1/rankings`.
5. **Xuất dữ liệu:** nút tải CSV theo bộ lọc đang chọn qua `/api/v1/exports`.

### 8.2. Luồng sử dụng

```mermaid
flowchart TD
    A[Mở ứng dụng] --> B[Tải danh mục KPI và nguồn]
    B --> C[Chọn nguồn]
    C --> D[Chọn KPI, cấp vùng và thời gian]
    D --> E[Tải GeoJSON và KPI]
    E --> F[Hiển thị bản đồ và chú giải]
    F --> G{Thao tác}
    G --> H[Chi tiết vùng]
    G --> I[So sánh hai mốc]
    G --> J[Xếp hạng vùng kém]
    G --> K[Xuất CSV]
```

### 8.3. Quy tắc trạng thái hiển thị

| Dữ liệu API | Cách thể hiện |
|---|---|
| `ok` | Tô màu theo `quality_level`, hiển thị giá trị và chú giải |
| `partial` | Vẫn hiển thị giá trị/phân loại nếu hợp lệ; gắn cờ dữ liệu chưa đầy đủ |
| `missing` | Màu xám, thể hiện không có dữ liệu; không thay bằng 0 |
| `no_positive_traffic` | Thể hiện không có Traffic dương để tính trung bình có trọng số |
| `quality_level: null` | Không tự gán mức Good/Medium/Poor |
| Loading | Hiển thị trạng thái đang tải, không trình bày dữ liệu cũ như dữ liệu mới |
| API lỗi | Hiển thị thông báo lỗi, không chuyển lỗi thành dữ liệu rỗng hoặc 0 |

### 8.4. Thông tin KPI và biểu đồ

Giao diện phải thể hiện hoặc cho phép truy cập bốn thông tin: đơn vị đo (`unit`), thời điểm cập nhật (`updated_at`), chú giải (`Legend`) và cách tính/công thức. Áp dụng cho `cssr`, `service_drop_all`, `user_throughput`, `traffic`.

Thiết kế đề xuất Chart.js thông qua `react-chartjs-2` cho biểu đồ. Theo phân công tại Issue #19, Vũ phụ trách dữ liệu và phần so sánh; Đức tích hợp và hiển thị biểu đồ trên Frontend.

## 9. Phương pháp dữ liệu mô phỏng và kết quả phân bố

### 9.1. Nguồn dữ liệu

| Nguồn | Mục đích | Đặc điểm |
|---|---|---|
| `BE-SAMPLE` | Kiểm thử Backend/CI và trường hợp biên | Bộ dữ liệu kiểm thử cố định |
| `SIM-4G-2026-10` | Demo bản đồ và đánh giá phân bố chất lượng | 996 Cell × 4 KPI × 720 giờ = 2.868.480 bản ghi KPI |

Dữ liệu SIM-4G là dữ liệu mô phỏng, không phải số đo thực tế của VNPT NET.

### 9.2. SIM-4G v1.1

Theo tài liệu Vũ và kết quả cập nhật sau khi PR #31 được merge:

- Seed: `202610`; `method_version = sim-4g-v1.1`.
- Phân hóa chất lượng theo tỉnh, phường và Cell.
- Giữ các tình huống `missing`, `partial`, Traffic bằng 0, `invalid` và `incident`.
- Phân bố chất lượng lấy trực tiếp từ trường `quality_level` của `n46.mv_region_kpi`, không tự hard-code ngưỡng phân loại trong báo cáo QA.
- Đường cong tải v1.1: hệ số `L` bằng 0,2 từ 01:00–05:00; 0,6 từ 06:00–18:00 và 23:00–00:00; 1,0 từ 19:00–22:00. Đường cong này khác v1.0; khi so sánh dữ liệu phải căn cứ `method_version`.
- User Throughput được mô phỏng theo `55 - 12 × L + N_speed + 7 × Q` Mbps, với `N_speed ~ Uniform(-2; 2)`; hồ sơ Medium giảm 36 Mbps, Poor giảm 50 Mbps, sau đó giới hạn tối thiểu 0,5 Mbps. Đây là tham số mô phỏng, không phải số đo mạng thực tế.
- Ở bộ dữ liệu hiện tại, User Throughput chủ yếu được phân loại Good/Medium; tại các mốc trong mục 9.3 chỉ có khoảng 2–3 Phường và không có Tỉnh ở mức Poor.

PR #31 đã merge vào `main` (commit `9bb2897`) và kéo theo phần code SIM-4G v1.1 từ PR #24. PR #24 được đóng sau khi thay đổi đã được đưa vào `main` thông qua PR #31; Issue #12 cũng đã đóng theo cập nhật của An/Đạt ngày 12/12/2026. Không mô tả PR #24 là một lần merge độc lập.

### 9.3. Phân bố chất lượng từ Materialized View

Các tỷ lệ dưới đây được Vũ truy vấn trực tiếp từ `n46.mv_region_kpi`, theo `quality_level` (`good`, `medium`, `poor`). Thời gian hiển thị là giờ Việt Nam.

**02/10/2026 lúc 20:00 (+07:00)**

| Cấp khu vực | KPI | Good | Medium | Poor | Số vùng được phân loại |
|---|---|---:|---:|---:|---:|
| Phường | CSSR | 22,75% | 45,51% | 31,74% | 167 |
| Phường | Service Drop All | 26,35% | 50,30% | 23,35% | 167 |
| Phường | User Throughput | 61,68% | 37,13% | 1,20% | 167 |
| Tỉnh | CSSR | 27,27% | 39,39% | 33,33% | 33 |
| Tỉnh | Service Drop All | 33,33% | 48,48% | 18,18% | 33 |
| Tỉnh | User Throughput | 78,79% | 21,21% | 0,00% | 33 |

**15/10/2026 lúc 20:00 (+07:00)**

| Cấp khu vực | KPI | Good | Medium | Poor | Số vùng được phân loại |
|---|---|---:|---:|---:|---:|
| Phường | CSSR | 21,43% | 47,02% | 31,55% | 168 |
| Phường | Service Drop All | 25,00% | 51,19% | 23,81% | 168 |
| Phường | User Throughput | 62,50% | 35,71% | 1,79% | 168 |
| Tỉnh | CSSR | 26,47% | 41,18% | 32,35% | 34 |
| Tỉnh | Service Drop All | 32,35% | 50,00% | 17,65% | 34 |
| Tỉnh | User Throughput | 79,41% | 20,59% | 0,00% | 34 |

**Giải thích số lượng tại ngày 02/10:**

- Tỉnh `01` ở trạng thái `missing`, không có giá trị KPI để phân loại.
- Phường `25750` có Traffic bằng 0, dẫn đến `no_positive_traffic`; ba KPI chất lượng có giá trị `NULL`, không có `quality_level`.
- Vì vậy, tại mốc 02/10 có 167/168 Phường và 33/34 Tỉnh được phân loại. Đây là hai trường hợp dữ liệu được mô tả trong kịch bản mô phỏng, không phải lỗi thiếu bản ghi phân loại ngoài dự kiến.

**Nhận xét:**

- CSSR và Service Drop All có phân bố ở cả ba mức Good/Medium/Poor tại cả hai cấp vùng và hai thời điểm.
- User Throughput chủ yếu ở mức Good và Medium; tỷ lệ Poor cấp Phường thấp, lần lượt 1,20% và 1,79%; không có Tỉnh ở mức Poor tại hai mốc.
- Kết quả cho thấy dữ liệu mô phỏng tạo khác biệt chất lượng giữa khu vực và giữa KPI; không dùng để kết luận chất lượng mạng thực tế.

### 9.4. Kịch bản dữ liệu và tài liệu mô phỏng

Các kịch bản được ghi nhận gồm:

- Tỉnh thiếu dữ liệu: `01`.
- Phường `partial`: `25747`.
- Phường Traffic bằng 0 và có kịch bản sự cố: `25750`.
- Phường chất lượng kém: `25760`, `25768`.
- Cell invalid: `HCM-25760-1`.
- Sự cố tại phường `25750` ngày 15/10/2026.

Tài liệu chi tiết phương pháp mô phỏng được duy trì tại `backend/docs/data-simulation.md`.

## 10. Kế hoạch và kết quả kiểm thử

### 10.1. Phạm vi kiểm thử

| Lớp kiểm thử | Công cụ/tài liệu | Mục tiêu |
|---|---|---|
| CSDL | PostgreSQL/PostGIS, DDL và script refresh | Kiểm tra bảng, khóa, ràng buộc, View/MV |
| Dữ liệu mô phỏng | `qa_simulation.py`, `data-simulation.md` | Kiểm tra quy mô, miền giá trị, missing/partial/invalid/incident và phân bố |
| Backend/API | pytest | Kiểm tra tham số, trạng thái, ngưỡng, lỗi 404/422/503 và endpoint nghiệp vụ |
| Rankings | `/api/v1/rankings`, Bruno, `test-plan.md` | Kiểm tra KPI/cấp vùng, thứ tự xếp hạng và các trường hợp hợp đồng API |
| CSV Export | `/api/v1/exports`, Bruno, `test-plan.md` | Kiểm tra tham số, cấu trúc/encoding/filename, dữ liệu thiếu/partial và thứ tự dòng |
| Hợp đồng API | Bruno | Kiểm tra request/response theo API Contract |
| Đối chiếu độc lập | `verify_aggregation.py` | Tính lại trực tiếp từ `cell_kpi_values`, so sánh với API |
| Frontend | lint/build và kiểm thử luồng giao diện | Kiểm tra build và hiển thị bản đồ/bộ lọc/chi tiết/so sánh |
| CI | GitHub Actions | Chạy tự động kiểm tra Backend và Frontend trên PR |
| Liên thông | Docker Compose | Kiểm tra luồng dữ liệu mẫu → CSDL → API → giao diện |

### 10.2. Kết quả kiểm tra trên `main`

Theo An, sau khi PR #31 merge vào `main` tại commit `9bb2897`, nhóm chạy lại các kiểm tra và ghi nhận:

| Hạng mục | Kết quả | Phạm vi/ghi chú |
|---|---:|---|
| `qa_simulation.py` | 41/41 PASS | QA dữ liệu SIM-4G v1.1 |
| `pytest` | 50 passed | Backend test suite trên `main` |
| `verify_aggregation.py` | 15/15 đạt | Đối chiếu độc lập các trường hợp tổng hợp/API |
| Bruno | 15/15 PASS | Bộ request API trên nguồn mặc định |
| `/regions` p50 cấp Tỉnh | 16,9 ms | Benchmark `bench_api.py` trên `main` |
| `/regions` p50 cấp Phường | 5,6 ms | Benchmark `bench_api.py` trên `main` |

Hai chỉ tiêu p50 `/regions` vẫn đạt mục tiêu đã chốt tại Issue #19: không vượt 17 ms cấp Tỉnh và 5,7 ms cấp Phường.

#### Kết quả bổ sung theo báo cáo Vũ trong PR #34

PR #34 đã merge vào `main`; các kết quả sau được ghi nhận trong `backend/docs/test-results.md` cập nhật ngày 12/12/2026:

| Hạng mục | Kết quả được báo cáo | Trạng thái |
|---|---:|---|
| Pytest | 50/50 PASS | PASS |
| Bruno | 15/15 Tests PASS; Assertions 0/0 | PASS request; không diễn giải thành assertions đã chạy |
| Đối chiếu độc lập | 15/15 trường hợp, 0 sai lệch | PASS |
| Ruff check / format | PASS / 25 files đã đúng định dạng | PASS |
| Rankings | 2 request Bruno và 3 ca đối chiếu độc lập | PASS |
| CSV Export | 2 kịch bản; chi tiết bên dưới | PASS trong phạm vi đã kiểm tra |
| Frontend integration | Chưa xác nhận tích hợp hoàn chỉnh | PENDING |
| Đối chiếu toàn bộ CSV với `/kpi-values` | Chưa thực hiện | PENDING |

Hai kịch bản CSV gồm xuất CSSR theo ngày cho 34 tỉnh (34 dòng dữ liệu, 17 cột, UTF-8 BOM) và xuất CSSR theo giờ cho hai phường (48 dòng), bao gồm `partial` tại `25747` cùng `no_positive_traffic` tại `25750` được để trống đúng cách. Báo cáo không xem preview dữ liệu từ API là bằng chứng Frontend đã tích hợp hoàn chỉnh.

#### Kiểm tra tooltip trong PR #35 của Đức

PR #35 đã merge (`779db3f`). báo cáo của Đức ghi nhận `npm run lint` và `npm run build` đạt. Kiểm tra thủ công với tên vùng chứa `<b>` cho thấy tooltip hiển thị nguyên văn thẻ thay vì định dạng HTML; tên vùng gốc đã được khôi phục. CI của PR #35 đạt 2/2 checks. Đây là kiểm tra khắc phục tooltip, không thay thế kiểm thử tích hợp Frontend/toàn hệ thống đang `PENDING`.

**Lưu ý về các lượt kiểm thử cũ:** Báo cáo ban đầu của Vũ có Pytest 30/30 và Bruno 11/11 ở giai đoạn trước; tài liệu Backend trước đó cũng từng ghi QA 35/35. Các con số này là kết quả của lượt/bộ kiểm tra trước, không cộng dồn với kết quả cập nhật ngày 12/12. Lượt kiểm tra của An tại commit `9bb2897` là mốc đã xác nhận trước đó; kết quả mới của Vũ đã được ghi vào `main` qua PR #34.

#### Cập nhật tháng 12 sau PR #34

[#49](https://github.com/KatoPan625/n4-6-network-quality-map/pull/49) ghi nhận QA 41/41. [#57](https://github.com/KatoPan625/n4-6-network-quality-map/pull/57) ghi nhận pytest 53 ca đạt, Bruno 15/15 request và 48/48 assertion.

Ngày 23/12, `verify_aggregation.py` khớp 15/15 ca. Đối chiếu 16 file CSV theo giờ ngày 02/10/2026 trên hai nguồn, bốn KPI và hai cấp vùng cho thấy 38.784 dòng khớp `/kpi-values` ở các trường chung. Phạm vi này chưa bao gồm mọi ngày và mọi bộ lọc. Xem [bảng rà soát](RA_SOAT_42.md).

### 10.3. Benchmark và giới hạn hiệu năng

Tài liệu Backend của An ghi nhận benchmark ngày 07/12 trên máy local, nguồn `SIM-4G-2026-10`, một client, 100 lần gọi và gzip:

| Endpoint | p50 | p95 | Ghi chú |
|---|---:|---:|---|
| `/regions` (34 Tỉnh) | 14,7 ms | 16,7 ms | Số đo trước lượt recheck trên commit `9bb2897` |
| `/regions?level=ward` (168 Phường) | 5,2 ms | 5,8 ms | Số đo trước lượt recheck trên commit `9bb2897` |
| `/kpi-values` (giờ, 168 Phường) | 8,0 ms | 9,3 ms | Local, SIM-4G |
| `/regions/79/kpis` (720 giờ × 4 KPI) | 42,6 ms | 50,0 ms | Local, SIM-4G |
| `/compare` (ngày, 34 Tỉnh) | 6,4 ms | 7,5 ms | Local, SIM-4G |
| `/rankings` (30 ngày, Phường/Tỉnh) | 56,7 / 14,9 ms | 61,9 / 17,2 ms | Local, SIM-4G |
| `/exports` (30 ngày theo ngày, 168 Phường) | 101,4 ms | 110,2 ms | Bản xuất file trong bộ nhớ |

Lượt recheck của An trên `main` tại commit `9bb2897` ghi nhận `/regions` p50 16,9 ms cấp Tỉnh và 5,6 ms cấp Phường, đạt mục tiêu tại thời điểm đo. Báo cáo benchmark mới hơn của Vũ trong PR #34 có kết quả khác và chưa xác nhận được chính xác commit chạy; xem mục dưới đây, không gộp hai lượt đo thành một.

**Benchmark do Vũ báo cáo trong PR #34 (11/12/2026):** 700 request, không có lỗi HTTP.

| Endpoint | p50 | p95 | Max | Đánh giá |
|---|---:|---:|---:|---|
| `/regions` – 34 Tỉnh | 19,9 ms | 22,6 ms | 48,6 ms | Chưa đạt mục tiêu p50 17 ms |
| `/regions?level=ward` | 7,7 ms | 8,6 ms | 41,2 ms | Chưa đạt mục tiêu p50 5,7 ms |

Tài liệu Vũ nêu HEAD `9f3dee5` tại thời điểm rà soát nhưng chưa có log xác nhận trực tiếp commit HEAD lúc chạy benchmark.

Theo [#56](https://github.com/KatoPan625/n4-6-network-quality-map/pull/56), ngày 22/12 An đo trên máy local, commit `f2eb350`, nguồn SIM-4G-2026-10, một client, gzip, 100 lần mỗi ca qua `127.0.0.1`. Cả 11 ca đều không có lỗi. p50 `/regions` đạt 14,3 ms cấp tỉnh và 5,4 ms cấp phường. Kết quả chỉ áp dụng cho môi trường đo này.

Tải đồng thời trên endpoint nặng nhất (chuỗi 720 giờ): 10 client p50 291 ms; 30 client p50 871 ms; mức quan sát khoảng 33 request/giây với một tiến trình Uvicorn. Refresh Materialized View mất khoảng 25 giây và khóa đọc trong thời gian refresh. Khi demo, không nạp dữ liệu hoặc sửa ngưỡng trong lúc trình diễn.

### 10.4. Kế hoạch kiểm thử tiếp theo

Kế hoạch kiểm thử chi tiết theo FR/NFR và từng giai đoạn được duy trì trong `backend/docs/test-plan.md`. Các hạng mục còn mở theo báo cáo đã merge trong PR #34:

| Hạng mục | Trạng thái |
|---|---|
| Frontend integration và kiểm thử luồng toàn hệ thống | `PENDING` |
| Đối chiếu toàn bộ nội dung CSV với `/kpi-values` | `PENDING` |
| Chạy lại benchmark `/regions` và lưu commit chính xác của lần đo | Cần thực hiện |

Các kiểm tra còn lại cần bao phủ `ok`, `partial`, `missing`, `invalid`, zero traffic và incident; chỉ chuyển `PENDING` thành `PASS` khi có kết quả chạy và minh chứng tương ứng.

## 11. Bảo mật, quyền riêng tư và vận hành

### 11.1. Quyền riêng tư

- Không lưu dữ liệu thuê bao, thông tin cá nhân hoặc tọa độ trạm/Cell.
- API không trả mã Cell hoặc khóa nội bộ CSDL.
- Chỉ dùng mã vùng hành chính để liên kết dữ liệu hiển thị.
- Nguồn ranh giới phải giữ attribution và tuân thủ giấy phép dữ liệu được ghi trong tài liệu nguồn (CC BY-NC 4.0 theo API/Backend Design).

### 11.2. Bảo vệ kết nối CSDL

PR #26 đã merge: Docker Compose bind PostgreSQL vào `127.0.0.1`, tránh mở cổng CSDL trên mọi interface mạng; thêm `connect_timeout` và handler `OperationalError`. Khi mất kết nối CSDL, các endpoint cần CSDL trả HTTP 503 dạng JSON thống nhất. Thời gian thực tế có thể khoảng 10 giây do `localhost` lần lượt thử IPv6 và IPv4.

### 11.3. Quyền CI

PR #29 đã merge, giới hạn `GITHUB_TOKEN` bằng `permissions: contents: read`. Workflow hiện chỉ cần đọc source để checkout, cài thư viện, chạy test/lint/build; không cần quyền ghi repository.

### 11.4. Phạm vi vận hành

- CORS cho phép `http://localhost:5173` và `http://127.0.0.1:5173`.
- Mật khẩu CSDL lưu trong `.env`, không commit; `.env.example` chỉ là mẫu.
- Bản demo chưa có đăng nhập; phù hợp phạm vi local một người dùng.
- Không mở dịch vụ CSDL/API ra LAN hoặc Internet khi chưa có xác thực, HTTPS và cấu hình CORS phù hợp.
- `setup_demo.ps1 -WithSample` dựng CSDL, nạp dữ liệu và chạy API qua profile `demo`. `docker compose up -d --wait` mặc định chỉ bật CSDL. Frontend chạy riêng.

## 12. Rủi ro, giới hạn và việc cần hoàn thiện

| Vấn đề | Trạng thái và hướng xử lý |
|---|---|
| Tooltip bản đồ | #35 đã merge. Phần nhãn nguồn và thông báo khi thiếu dữ liệu trong màn chi tiết thuộc #41. |
| Streaming CSV | #43 đã merge. Nếu kết nối ngắt sau HTTP 200, file có thể thiếu dữ liệu. |
| Đối chiếu CSV | #42 đã kiểm tra ngày 02/10/2026. Theo dõi phạm vi còn lại ở #40. |
| Frontend integration | Báo cáo đã merge trong PR #34 chưa xác nhận kiểm thử Frontend/toàn hệ thống; tiếp tục để `PENDING` đến khi có minh chứng |
| Demo Docker | #49 đã merge. Kiểm tra trên máy khác thuộc #47. |
| Benchmark tải đồng thời | Một tiến trình Uvicorn có p50 tăng lên 871 ms ở 30 client; demo giới hạn số người dùng đồng thời |
| Refresh Materialized View | Refresh mất khoảng 25 giây và khóa đọc; không refresh trong lúc demo |
| Xác thực | Chưa có xác thực người dùng; chỉ phù hợp môi trường demo local |
| Ngưỡng KPI | `team_proposed` là ngưỡng nhóm đề xuất; nếu có chuẩn nghiệp vụ chính thức được cung cấp thì cần rà soát lại |

Xem [tài liệu CSDL](SCHEMA.md) để đối chiếu cách tổng hợp, ngưỡng và thời điểm cập nhật. Đợt rà soát #42 ngày 23/12 dựa trên DDL tại `e6157bb`. Bản 05/12 được nhắc trong kế hoạch trước đây chưa được tìm thấy riêng trong lịch sử `main`.

## 13. Tổ chức tài liệu và rà soát chéo

`docs/DESIGN.md` là tài liệu giải pháp tổng thể; không thay thế các tài liệu chuyên sâu.

| Tài liệu | Nội dung chi tiết | Phần liên quan trong DESIGN.md |
|---|---|---|
| `docs/SCHEMA.md` | Bảng, khóa, ràng buộc, KPI, View/MV và quy tắc CSDL | Mục 5–6 |
| `backend/docs/backend-design.md` | Kiến trúc Backend, vận hành, API, bảo mật, hiệu năng | Mục 4, 7, 11–12 |
| `backend/docs/api-contract.md` | Tham số, JSON, trạng thái và mã lỗi API | Mục 7–8 |
| `frontend/docs/design.md` | Wireframe, luồng giao diện, trạng thái, biểu đồ | Mục 8 |
| `backend/docs/data-simulation.md` | Phương pháp mô phỏng, giả định, giới hạn, từ điển dữ liệu | Mục 9 |
| `backend/docs/test-plan.md` | Phạm vi, test case và kế hoạch kiểm thử | Mục 10 |
| `backend/docs/test-results.md` | Kết quả kiểm thử thực tế | Mục 10 |
| `backend/evidence/` | Ảnh/log minh chứng kiểm thử nội bộ; thư mục bị ignore | Mục 10 |

### 13.1. Trách nhiệm rà soát

- Đạt: tổng hợp kiến trúc, yêu cầu, Database/KPI, quyết định Issue #19 và điều phối rà soát chéo.
- An: rà soát Backend/API, hợp đồng API, bảo mật, vận hành và hiệu năng.
- Đức: rà soát wireframe, luồng giao diện, trạng thái hiển thị và tích hợp biểu đồ.
- Vũ: rà soát phương pháp mô phỏng, phân bố dữ liệu, QA và test plan.

## 14. Trạng thái PR và Issue liên quan

Đối chiếu lịch sử `main` đến `e6157bb` ngày 23/12/2026.

| PR/Issue | Nội dung | Trạng thái ghi nhận |
|---|---|---|
| PR #25 | Script đối chiếu API với phép tính độc lập | Đã merge; công cụ đối chiếu được dùng trong lượt kiểm tra 15/15 |
| PR #26 | Giới hạn PostgreSQL localhost và xử lý 503 | Đã merge |
| PR #28 | API `/rankings` | Đã merge |
| PR #29 | Giới hạn quyền CI `contents: read` | Đã merge |
| PR #30 | API `/exports` CSV | Đã merge, bổ sung streaming ở #43 |
| PR #31 | Tài liệu dữ liệu mô phỏng/kế hoạch kiểm thử và code SIM-4G v1.1 | Đã merge vào `main` tại commit `9bb2897` |
| PR #24 | Thay đổi phương pháp sinh SIM-4G v1.1 | Đã đóng; thay đổi code được đưa vào `main` thông qua PR #31, không ghi là merge độc lập |
| PR #32 | Thiết kế giao diện Frontend | Đã merge; Issue #17 đã đóng |
| PR #33 | Tài liệu thiết kế giải pháp tổng thể | Đang được rà soát; cập nhật theo góp ý của An và tóm tắt kết quả PR #34 |
| PR #34 | Cập nhật phương pháp dữ liệu mô phỏng và kế hoạch/kết quả kiểm thử | Đã merge vào `main` ngày 12/12; CI 3/3 đạt |
| [#35](https://github.com/KatoPan625/n4-6-network-quality-map/pull/35) | Escape tooltip | Đã merge (`779db3f`) |
| [#43](https://github.com/KatoPan625/n4-6-network-quality-map/pull/43) | Gửi CSV theo lô | Đã merge (`47ae59e`) |
| [#44](https://github.com/KatoPan625/n4-6-network-quality-map/pull/44) | Kiểm tra nội dung phản hồi Bruno | Đã merge (`7a4d117`) |
| [#49](https://github.com/KatoPan625/n4-6-network-quality-map/pull/49) | Docker cho Backend | Đã merge (`e46f245`) |
| [#56](https://github.com/KatoPan625/n4-6-network-quality-map/pull/56) | Đo thêm xếp hạng và xuất CSV | Đã merge (`5baa819`) |
| [#57](https://github.com/KatoPan625/n4-6-network-quality-map/pull/57) | Giới hạn mã vùng và gia cố kết nối CSDL | Đã merge (`e6157bb`) |
| Issue #12 | Phân hóa dữ liệu mô phỏng | Đã đóng theo cập nhật của An |
| Issue #17 | Thiết kế giao diện Frontend | Đã đóng sau PR #32 |
| Issue #18 | Phương pháp dữ liệu mô phỏng và kế hoạch kiểm thử | PR #31 và PR #34 đã merge; Issue đã đóng ngày 12/12 |
| Issue #27 | Tooltip bản đồ chưa escape dữ liệu HTML | Đã đóng, bản sửa #35 đã merge |
| Issue #19 | Tài liệu thiết kế giải pháp tuần 6 và quyết định kỹ thuật | Căn cứ tổng hợp tài liệu tuần 6; cập nhật trạng thái sau khi chốt DESIGN v1.0 |

## 15. Tài liệu tham chiếu và lịch sử phiên bản

### 15.1. Tài liệu/GitHub tham chiếu

- [Issue #19 – Tài liệu thiết kế giải pháp tuần 6](https://github.com/KatoPan625/n4-6-network-quality-map/issues/19)
- [Issue #17 – Thiết kế giao diện Frontend](https://github.com/KatoPan625/n4-6-network-quality-map/issues/17)
- [Issue #18 – Phương pháp dữ liệu mô phỏng và kế hoạch kiểm thử](https://github.com/KatoPan625/n4-6-network-quality-map/issues/18)
- [Issue #27 – Tooltip bản đồ chưa escape dữ liệu HTML](https://github.com/KatoPan625/n4-6-network-quality-map/issues/27)
- [PR #25 – Đối chiếu API với phép tính độc lập](https://github.com/KatoPan625/n4-6-network-quality-map/pull/25)
- [PR #26 – Bảo vệ kết nối CSDL và xử lý 503](https://github.com/KatoPan625/n4-6-network-quality-map/pull/26)
- [PR #28 – API xếp hạng vùng kém](https://github.com/KatoPan625/n4-6-network-quality-map/pull/28)
- [PR #29 – Giới hạn quyền CI](https://github.com/KatoPan625/n4-6-network-quality-map/pull/29)
- [PR #30 – API xuất CSV](https://github.com/KatoPan625/n4-6-network-quality-map/pull/30)
- [PR #31 – Tài liệu mô phỏng và kiểm thử; cập nhật SIM-4G v1.1](https://github.com/KatoPan625/n4-6-network-quality-map/pull/31)
- [PR #32 – Thiết kế giao diện Frontend](https://github.com/KatoPan625/n4-6-network-quality-map/pull/32)
- [PR #33 – Tài liệu thiết kế giải pháp tổng thể](https://github.com/KatoPan625/n4-6-network-quality-map/pull/33)
- [PR #34 – Cập nhật tài liệu mô phỏng và kết quả kiểm thử](https://github.com/KatoPan625/n4-6-network-quality-map/pull/34)
- [PR #35 – Escape dữ liệu API trong HTML tooltip bản đồ](https://github.com/KatoPan625/n4-6-network-quality-map/pull/35)

### 15.2. Lịch sử phiên bản

| Phiên bản | Ngày | Nội dung |
|---|---|---|
| 0.98 | 11/12/2026 | Bản tổng hợp thiết kế trước rà soát cuối |
| 1.0 | 12/12/2026 | Chốt thiết kế tuần 6; chuyển tài liệu sang `docs/DESIGN.md`; cập nhật trạng thái PR/Issue, mô phỏng v1.1, kết quả test và các hạng mục còn PENDING |
| 1.1 | 23/12/2026 | Cập nhật các PR đã merge đến #57, kết quả đối chiếu #42 và phạm vi kiểm thử |
