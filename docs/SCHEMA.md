# N4.6 – Database Schema (cập nhật 23/12/2026)

**Đề tài:** Xây dựng bản đồ số hiển thị chất lượng mạng theo khu vực
**Phạm vi:** Mạng di động 4G · dữ liệu KPI cấp Cell theo giờ · tổng hợp cấp Phường/Tỉnh
**CSDL:** PostgreSQL 17 + PostGIS 3.5 · schema PostgreSQL: `n46`
**Ngày cập nhật:** 23/12/2026
**Trạng thái** — Rà soát theo `main` tại `e6157bb` ngày 23/12/2026. Giữ nguyên DDL.

---

## 1. Mục tiêu và phạm vi thiết kế

CSDL lưu dữ liệu ranh giới hành chính, danh mục Cell 4G, danh mục KPI, ngưỡng phân loại chất lượng, thông tin nguồn dữ liệu và giá trị KPI theo từng Cell/giờ. Backend sử dụng các View và Materialized View để cung cấp số liệu theo giờ/ngày cho bản đồ, màn hình chi tiết, so sánh và các chức năng giám sát.

| Nội dung | Quy ước hiện tại |
|---|---|
| Công nghệ mạng | Giai đoạn 1 chỉ sử dụng 4G; trường `rat` cho phép `4G`/`5G` để có thể mở rộng sau này |
| Phạm vi hành chính | 34 tỉnh/thành; dữ liệu phường/xã chi tiết gồm 168 đơn vị thuộc TP.HCM |
| Danh mục Cell | 996 Cell mô phỏng, gồm 336 ở TP.HCM và 660 ở 33 tỉnh/thành còn lại; không lưu tọa độ trạm/Cell |
| KPI | `cssr`, `service_drop_all`, `user_throughput`, `traffic` |
| Độ phân giải gốc | Một bản ghi KPI cho một Cell, một KPI, một mốc giờ và một nguồn dữ liệu |
| Múi giờ | `Asia/Ho_Chi_Minh` (UTC+07:00) |
| Khoảng dữ liệu SIM-4G | Từ `2026-10-01 00:00:00+07` đến trước `2026-10-31 00:00:00+07` — 720 giờ |
| Bản chất dữ liệu | Các nguồn hiện có là dữ liệu mô phỏng; API phải công bố `data_nature = simulated` |
| Mã trao đổi | API vùng, giao diện và CSV dùng `region_code`, `kpi_code`, `source_code`. `cell_code` chỉ dùng nội bộ. |

`period_to` là mốc kết thúc **không bao gồm** (exclusive). Vì vậy, 30 ngày đầu tháng 10/2026 được biểu diễn bằng khoảng `[2026-10-01 00:00 +07, 2026-10-31 00:00 +07)`.

## 2. Căn cứ và tình trạng cập nhật đến 23/12/2026

Đối chiếu với [DDL tại e6157bb](https://github.com/KatoPan625/n4-6-network-quality-map/blob/e6157bb/db/N4.6_Database_Schema.sql) và [kết quả rà soát #42](https://github.com/KatoPan625/n4-6-network-quality-map/issues/42#issuecomment-7973737157).

| Căn cứ | Nội dung liên quan Schema | Tình trạng được ghi nhận |
|---|---|---|
| Database DDL | Sáu bảng nghiệp vụ, ràng buộc, trigger, View và Materialized View | Cấu trúc nền Backend đang sử dụng |
| PR #20, #21, #22 | API Contract, kiểm tra mã vùng, chọn nguồn mặc định và giới hạn thời gian | Đã hoàn tất; không đổi DDL |
| PR #24, #31 | Dữ liệu SIM-4G v1.1, seed `202610`, phân hóa theo khu vực | PR #24 được đưa vào `main` qua PR #31 (commit `9bb2897`) |
| PR #25, #34 | Đối chiếu độc lập từ `cell_kpi_values` và cập nhật kết quả kiểm thử | Đã merge; công cụ đối chiếu được dùng trong các lượt kiểm tra |
| PR #26 | Bind PostgreSQL vào localhost và xử lý lỗi kết nối trả 503 | Đã merge; thay đổi vận hành, không đổi Schema |
| PR #28, #30 | API rankings và CSV exports | Đã merge; dùng cấu trúc dữ liệu hiện có |
| PR #29 | Giới hạn quyền `GITHUB_TOKEN` của CI | Đã merge; không đổi Schema |
| PR #32 | Thiết kế Frontend | Đã merge; không đổi Schema |
| [#35](https://github.com/KatoPan625/n4-6-network-quality-map/pull/35) | Escape tooltip | Đã merge (`779db3f`) |
| [#43](https://github.com/KatoPan625/n4-6-network-quality-map/pull/43) | Gửi CSV theo lô | Đã merge (`47ae59e`) |
| [#44](https://github.com/KatoPan625/n4-6-network-quality-map/pull/44) | Kiểm tra nội dung phản hồi Bruno | Đã merge (`7a4d117`) |
| [#49](https://github.com/KatoPan625/n4-6-network-quality-map/pull/49) | Docker cho Backend | Đã merge (`e46f245`) |
| [#56](https://github.com/KatoPan625/n4-6-network-quality-map/pull/56) | Đo thêm xếp hạng và xuất CSV | Đã merge (`5baa819`) |
| [#57](https://github.com/KatoPan625/n4-6-network-quality-map/pull/57) | Giới hạn mã vùng và gia cố kết nối CSDL | Đã merge (`e6157bb`) |

**Kết luận về cấu trúc:** Các cập nhật dữ liệu mô phỏng, API rankings/exports, đối chiếu độc lập, Frontend, bảo vệ kết nối và CI không yêu cầu thêm bảng/cột. `data_sources` đã có `method_version` và `random_seed` để ghi nhận phiên bản thuật toán và seed. Không thay DDL nếu chưa có yêu cầu nghiệp vụ và diff SQL được kiểm tra.

## 3. Mô hình quan hệ dữ liệu

```mermaid
erDiagram
    REGIONS ||--o{ REGIONS : "parent_region_id"
    REGIONS ||--o{ CELLS : "province_id"
    REGIONS o|--o{ CELLS : "ward_id"
    DATA_SOURCES ||--o{ CELL_KPI_VALUES : "source_id"
    CELLS ||--o{ CELL_KPI_VALUES : "cell_id"
    KPIS ||--o{ CELL_KPI_VALUES : "kpi_id"
    KPIS ||--o{ KPI_THRESHOLDS : "kpi_id"
```

- `regions` tự liên kết để mô tả tỉnh và phường/xã.
- `cells` bắt buộc gắn với một tỉnh; có thể gắn với một phường/xã khi dữ liệu cấp phường tồn tại.
- `cell_kpi_values` là bảng dữ liệu đo/mô phỏng ở cấp Cell, liên kết đến nguồn, Cell và KPI.
- `kpi_thresholds` lưu ngưỡng phân loại cho KPI chất lượng.
- Hai Materialized View tổng hợp từ các bảng gốc; không phải bảng nhập liệu độc lập.

## 4. Các bảng dữ liệu

### 4.1. `regions` – Ranh giới hành chính

| Trường chính | Kiểu/ý nghĩa |
|---|---|
| `region_id` | `BIGSERIAL`, khóa chính nội bộ |
| `region_code` | `TEXT`, duy nhất, mã hành chính dùng để trao đổi |
| `region_name` | `VARCHAR(255)`, tên đơn vị hành chính |
| `region_level` | `province` hoặc `ward` |
| `parent_region_id` | Khóa ngoại tự tham chiếu; tỉnh không có cha, phường/xã thuộc một tỉnh |
| `geom` | `geometry(MultiPolygon, 4326)`, hình học ranh giới |
| `created_at`, `updated_at` | Thời điểm tạo/cập nhật |

**Ràng buộc và chỉ mục:**

- `region_code` là duy nhất; `region_level` chỉ nhận `province` hoặc `ward`.
- Bản ghi cấp tỉnh phải có `parent_region_id = NULL`; bản ghi cấp phường phải tham chiếu đến một tỉnh.
- Hình học phải hợp lệ và không rỗng.
- Có GiST index trên `geom`, B-tree index trên `parent_region_id` và `region_level`.
- Trigger `validate_region_hierarchy()` kiểm tra quan hệ cấp tỉnh – phường.

Phạm vi dữ liệu hiện tại gồm 34 tỉnh/thành và 168 phường/xã thuộc TP.HCM. Mã vùng là khóa trao đổi với API và Frontend; không dùng tên vùng để liên kết.

### 4.1.1. Nguồn ranh giới

- Nguồn chính do nhóm cung cấp: Hugging Face `myleo198/sapnhap-bando-vn`; giấy phép hiển thị CC BY-NC 4.0. Cần ghi attribution và không dùng cho mục đích thương mại nếu chưa có quyền khác.
- Nguồn dự phòng: GitHub `thanglequoc/vietnamese-provinces-database`; cần kiểm tra lại độ cập nhật và giấy phép trước khi dùng thay thế.

### 4.2. `cells` – Danh mục Cell

| Trường chính | Kiểu/ý nghĩa |
|---|---|
| `cell_id` | `BIGSERIAL`, khóa chính nội bộ |
| `cell_code` | `TEXT`, duy nhất, mã Cell ổn định |
| `province_id` | Khóa ngoại bắt buộc đến `regions.region_id` cấp tỉnh |
| `ward_id` | Khóa ngoại tùy điều kiện đến `regions.region_id` cấp phường/xã |
| `rat` | `VARCHAR(8)`, mặc định `4G`, cho phép `4G` hoặc `5G` |
| `is_active` | Cell có được tính trong kỳ dữ liệu hay không |
| `created_at`, `updated_at` | Thời điểm tạo/cập nhật |

**Ràng buộc:**

- `province_id` phải tham chiếu đến vùng cấp tỉnh.
- Nếu `ward_id` có giá trị, vùng đó phải là phường/xã và thuộc đúng tỉnh được ghi trong `province_id`.
- Tỉnh chưa có dữ liệu phường/xã được phép có Cell với `ward_id = NULL`.
- Khi tỉnh đã có dữ liệu phường/xã, Cell thuộc tỉnh đó phải được gán `ward_id`.
- Danh sách Cell và `is_active` được giả định cố định trong kỳ mô phỏng 30 ngày; phạm vi hiện tại không quản lý lịch sử bật/tắt Cell.
- Không lưu tọa độ trạm hoặc tọa độ Cell; API cũng không trả mã Cell.

Các index hiện có gồm `province_id`, `ward_id` (lọc `ward_id IS NOT NULL`) và `is_active`.

### 4.3. `data_sources` – Nguồn và metadata dữ liệu

| Trường chính | Kiểu/ý nghĩa |
|---|---|
| `source_id` | `BIGSERIAL`, khóa chính nội bộ |
| `source_code` | `TEXT`, duy nhất; ví dụ `BE-SAMPLE`, `SIM-4G-2026-10` |
| `source_name`, `description` | Tên và mô tả nguồn |
| `source_type` | `simulation`, `public_dataset`, `field_measurement`, `company_data` hoặc `other` |
| `data_nature` | `real` hoặc `simulated` |
| `spatial_scope` | Mô tả phạm vi không gian của nguồn |
| `period_from`, `period_to` | Thời điểm đầu và cuối (cuối không bao gồm) |
| `timezone_name` | Múi giờ, mặc định và hiện dùng `Asia/Ho_Chi_Minh` |
| `collection_method` | Phương pháp thu thập/sinh dữ liệu |
| `method_version` | Phiên bản phương pháp sinh dữ liệu |
| `random_seed` | Seed phục vụ tái tạo dữ liệu mô phỏng |
| `assumptions`, `limitations` | Giả định và giới hạn của nguồn |
| `source_url` | Đường dẫn tham chiếu, có thể NULL |
| `is_default`, `is_active` | Trạng thái mặc định và hoạt động |
| `created_at`, `updated_at` | Thời điểm tạo/cập nhật |

**Ràng buộc:**

- `period_from < period_to`; hai mốc phải thẳng đầu giờ địa phương.
- Nguồn có `source_type = simulation` phải có `data_nature = simulated`.
- Nguồn mặc định phải ở trạng thái hoạt động; partial unique index bảo đảm chỉ có tối đa một nguồn mặc định.
- API `GET /api/v1/sources` cung cấp `source_code`, `data_nature`, `period_from`, `period_to` và `is_default` để Frontend chọn nguồn và giới hạn bộ lọc thời gian.

**Các nguồn dùng trong dự án:**

| Nguồn | Vai trò | Thời gian/phạm vi |
|---|---|---|
| `BE-SAMPLE` | Bộ dữ liệu thử có kịch bản cố định, dùng cho pytest/CI và kiểm tra hành vi biên | 72 giờ từ 01/10/2026; 996 Cell, 4 KPI |
| `SIM-4G-2026-10` | Bộ dữ liệu mô phỏng chính dùng cho demo bản đồ và đánh giá phân bố theo vùng | 01–30/10/2026, 720 giờ; 996 Cell, 4 KPI; nguồn mặc định theo API Contract |

**Cập nhật SIM-4G v1.1:** Thuật toán phân hóa theo tỉnh, phường và Cell dùng seed `202610`, `method_version = sim-4g-v1.1`. Thay đổi được đưa vào `main` qua PR #31 (commit `9bb2897`); metadata được lưu bằng các trường hiện có. Không thêm cột chỉ để nhận phiên bản v1.1.

### 4.4. `kpis` – Danh mục KPI

| Trường chính | Kiểu/ý nghĩa |
|---|---|
| `kpi_id` | `BIGSERIAL`, khóa chính nội bộ |
| `kpi_code` | `TEXT`, duy nhất; mã KPI dùng trong API |
| `kpi_name`, `kpi_group` | Tên hiển thị và nhóm KPI |
| `unit` | Đơn vị đo |
| `higher_is_better` | Chiều chất lượng; NULL với KPI tổng lượng Traffic |
| `is_quality_kpi`, `is_ratio` | Cờ KPI chất lượng và KPI tỷ lệ |
| `aggregation_rule` | `traffic_weighted` hoặc `sum` |
| `valid_min`, `valid_max` | Khoảng giá trị hợp lệ |
| `description`, `calculation_method` | Mô tả và cách tính/định nghĩa KPI |
| `reference_name` | Tài liệu tham chiếu nếu có |
| `display_order`, `is_active` | Thứ tự hiển thị và trạng thái sử dụng |
| `created_at`, `updated_at` | Thời điểm tạo/cập nhật |

Bốn KPI đang dùng:

| `kpi_code` | Tên | Đơn vị | Quy tắc tổng hợp | Chiều chất lượng |
|---|---|---:|---|---|
| `cssr` | Call Setup Success Rate (CSSR / A1) | % | `traffic_weighted` | Cao hơn tốt hơn |
| `service_drop_all` | Service Drop All | % | `traffic_weighted` | Thấp hơn tốt hơn |
| `user_throughput` | User Throughput (Downlink) | Mbps | `traffic_weighted` | Cao hơn tốt hơn |
| `traffic` | Traffic Volume | GB thập phân | `sum` | Không áp dụng |

**Lưu ý về định nghĩa KPI:**

- CSSR là tên Mentor dùng cho chỉ số tương ứng A1 – Initial E-RAB establishment success rate theo 3GPP TS 32.450 V19.0.0 (2025-10), mục 6.1.1.
- Service Drop All sử dụng định nghĩa tỷ lệ do nhóm lựa chọn theo thực tiễn vận hành; không ghi đây là công thức do 3GPP quy định. Nếu mẫu số bằng 0, giá trị KPI không xác định và phải lưu `missing`, `value = NULL`.
- User Throughput là Downlink, lưu theo Mbps; công thức tham chiếu 3GPP TS 32.450 V19.0.0 (2025-10), mục 6.3.1.
- Traffic lưu theo GB thập phân (`1 GB = 10^9 byte`), không dùng GiB. Traffic được cộng tổng khi tổng hợp và làm trọng số cho ba KPI chất lượng.
- Giá trị KPI cuối cùng được sinh/lưu trực tiếp ở cấp Cell/giờ; CSDL hiện không lưu counter thành phần để tính lại CSSR, Service Drop All hay User Throughput.

Các CHECK constraint bảo đảm `aggregation_rule` nhất quán với `is_quality_kpi`, `is_ratio` phù hợp đơn vị `%`, chiều tốt/xấu có giá trị hợp lệ và miền giá trị hợp lệ.

Các định nghĩa/công thức được giữ để đối chiếu cách mô phỏng; CSDL chỉ lưu giá trị KPI cuối cùng ở cấp Cell/giờ, không lưu counter thành phần:

```text
CSSR (%) =
  (Σ RRC.ConnEstabSucc / Σ RRC.ConnEstabAtt)
  × (S1SIG.ConnEstabSucc / S1SIG.ConnEstabAtt)
  × (Σ ERAB.EstabInitSuccNbr / Σ ERAB.EstabInitAttNbr)
  × 100

Service Drop All (%) =
  số E-RAB giải phóng bất thường khi vẫn còn dữ liệu trong buffer
  / tổng số E-RAB giải phóng × 100

User Throughput (kbit/s) = ThpVolDl / ThpTimeDl
User Throughput (Mbps)   = (ThpVolDl / ThpTimeDl) / 1000
```

Service Drop All là định nghĩa nhóm chọn cho dữ liệu mô phỏng, không trình bày như công thức do 3GPP quy định. Nếu mẫu số bằng 0, KPI không xác định và phải được lưu là `missing` với `value = NULL`.

### 4.5. `kpi_thresholds` – Ngưỡng phân loại

| Trường chính | Kiểu/ý nghĩa |
|---|---|
| `threshold_id` | `BIGSERIAL`, khóa chính nội bộ |
| `kpi_id` | Khóa ngoại đến `kpis` |
| `quality_level` | `good`, `medium`, `poor` |
| `min_value`, `max_value` | Cận khoảng giá trị phân loại |
| `threshold_type` | `standard` hoặc `team_proposed` |
| `threshold_basis` | Căn cứ thiết lập ngưỡng |
| `reference_name`, `reference_url` | Tài liệu tham chiếu, nếu có |
| `notes`, `updated_at` | Ghi chú và thời điểm cập nhật |

- Chỉ KPI chất lượng mới được gán ngưỡng.
- Mỗi KPI có tối đa một dòng cho mỗi mức chất lượng; khoảng ngưỡng không được chồng lấn.
- Ngưỡng do nhóm đề xuất phải mang nhãn `team_proposed`, không trình bày như tiêu chuẩn pháp lý/chuẩn chính thức của nhà mạng.
- View áp dụng biên `[)` khi KPI càng cao càng tốt và `(]` khi KPI càng thấp càng tốt. Vùng `partial` vẫn được phân loại nếu có `value` hợp lệ; nếu `value` là NULL thì `quality_level` là NULL.
- `traffic` không có ngưỡng chất lượng.

Các mức `team_proposed` dùng cho demo theo [thiết kế §6.4](DESIGN.md). Nhóm chưa có ngưỡng chính thức của nhà mạng.

| KPI | Tốt | Trung bình | Kém |
|---|---|---|---|
| CSSR (%) | ≥ 98 | ≥ 95 và < 98 | < 95 |
| Service Drop All (%) | ≤ 2 | > 2 và ≤ 5 | > 5 |
| User Throughput (Mbps) | ≥ 16 | ≥ 5 và < 16 | < 5 |

Traffic không phân loại. Khi không có cặp hợp lệ, vùng có `status=missing`. Khi có báo cáo hợp lệ nhưng tổng trọng số bằng 0, trạng thái vẫn phản ánh độ đầy đủ. Với KPI chất lượng, API `/kpi-values` trả `value=null`, `reason=no_positive_traffic` và CSV để trống giá trị. Bản thân Traffic bằng 0 vẫn là số 0 hợp lệ.

### 4.6. `cell_kpi_values` – Giá trị KPI gốc theo Cell/giờ

| Trường chính | Kiểu/ý nghĩa |
|---|---|
| `cell_kpi_value_id` | `BIGSERIAL`, khóa chính nội bộ |
| `source_id` | Khóa ngoại đến `data_sources` |
| `cell_id` | Khóa ngoại đến `cells` |
| `kpi_id` | Khóa ngoại đến `kpis` |
| `period_start` | Mốc giờ, kiểu `TIMESTAMPTZ` |
| `value` | Giá trị KPI; NULL khi missing/invalid |
| `status` | `ok`, `missing`, `invalid` |
| `quality_note` | Ghi chú bắt buộc nếu `status = invalid` |
| `updated_at` | Thời điểm cập nhật bản ghi |

Khóa duy nhất nghiệp vụ: `(source_id, cell_id, kpi_id, period_start)`.

**Quy tắc dữ liệu:**

- `ok` yêu cầu `value IS NOT NULL`.
- `missing` và `invalid` yêu cầu `value IS NULL`.
- `invalid` phải có `quality_note` giải thích.
- Giá trị phải hữu hạn; giá trị `ok` phải nằm trong miền hợp lệ khai báo tại `kpis`.
- `period_start` phải nằm trong khoảng của nguồn `[period_from, period_to)` và thẳng đầu giờ `Asia/Ho_Chi_Minh`.
- Không dùng số 0 để thay thế dữ liệu thiếu. Số 0 chỉ được lưu khi đó là giá trị hợp lệ, ví dụ Traffic bằng 0.
- Trường `status = partial` không thuộc danh mục trạng thái của bản ghi Cell. `partial` là trạng thái **suy ra ở cấp vùng** khi chỉ một phần Cell/Cell-hour có dữ liệu hợp lệ.

Các index chính:

- `(source_id, kpi_id, period_start)` phục vụ truy vấn một KPI tại một mốc giờ trên toàn bộ Cell.
- `(cell_id, source_id, period_start, kpi_id)` phục vụ lịch sử KPI của một Cell.

## 5. Quy tắc tổng hợp Cell → Phường/Tỉnh

### 5.1. Ba KPI chất lượng

Áp dụng cho `cssr`, `service_drop_all`, `user_throughput`:

```text
KPI_region(hour) =
    SUM(KPI_cell(hour) * Traffic_cell(hour))
    / SUM(Traffic_cell(hour))
```

Chỉ một Cell có cả KPI hợp lệ và Traffic hợp lệ tại **cùng nguồn, cùng Cell, cùng giờ** mới được đưa vào phép tính. Chỉ Traffic dương (`> 0`) mới đóng góp vào tử số và mẫu số trọng số.

- Cell có KPI hợp lệ và Traffic hợp lệ bằng 0 vẫn được tính là đã báo cáo, nhưng không đóng góp trọng số.
- Không đưa Traffic của Cell thiếu KPI tương ứng vào mẫu số.
- Nếu toàn vùng không có Traffic dương, kết quả KPI chất lượng là NULL và `aggregation_status = no_positive_traffic`.

### 5.2. KPI Traffic

```text
Traffic_region(hour) = SUM(Traffic_cell(hour))
```

Cộng tất cả giá trị Traffic hợp lệ của các Cell trong vùng, không phụ thuộc các KPI chất lượng khác có đủ dữ liệu hay không.

### 5.3. Độ phủ và trạng thái vùng

- `cells_total`: số Cell `is_active` được gán cho vùng.
- `cells_reported`: số Cell có KPI hợp lệ; với KPI traffic-weighted phải có thêm bản ghi Traffic hợp lệ cùng Cell/giờ. Traffic bằng 0 vẫn được tính là đã báo cáo.
- `cells_weighted`: số Cell có KPI hợp lệ và Traffic dương, thực sự tham gia trung bình có trọng số.
- `status = ok`: tất cả Cell/Cell-hour kỳ vọng đều báo cáo hợp lệ.
- `status = partial`: có dữ liệu nhưng số Cell/Cell-hour báo cáo ít hơn mức kỳ vọng.
- `status = missing`: không có Cell/Cell-hour báo cáo hợp lệ.
- `aggregation_status = no_positive_traffic`: có bản ghi hợp lệ nhưng tổng trọng số Traffic dương bằng 0; `value = NULL` và API trả `reason = no_positive_traffic`.

`status` và `aggregation_status` có ý nghĩa khác nhau. API trình bày `status` theo `ok/partial/missing`; `no_positive_traffic` được thể hiện qua `reason`.

### 5.4. Tổng hợp theo ngày

Không lưu bảng ngày riêng. `v_region_kpi_daily` tổng hợp lại từ dữ liệu Cell-hour trong lịch `Asia/Ho_Chi_Minh`. Trạng thái ngày dựa trên số Cell-hour báo cáo so với số Cell-hour kỳ vọng (`cell_hours_reported` / `cell_hours_expected`), không chỉ dựa vào việc một Cell từng có ít nhất một giờ dữ liệu.

## 6. View và Materialized View

| Đối tượng | Loại | Chức năng |
|---|---|---|
| `v_region_kpi` | View | Nguồn logic chuẩn tổng hợp Cell → Phường/Tỉnh theo giờ; bao gồm phân loại ngưỡng |
| `v_region_kpi_daily` | View | Nguồn logic chuẩn tổng hợp theo ngày từ các bản ghi Cell-hour |
| `v_kpi_threshold_check` | View | Kiểm tra đủ ba mức ngưỡng và tính liên tục/đúng chiều của các khoảng |
| `mv_region_kpi` | Materialized View | Lưu sẵn kết quả tổng hợp theo giờ để API truy vấn |
| `mv_region_kpi_daily` | Materialized View | Lưu sẵn kết quả tổng hợp theo ngày để API truy vấn |

Hai View gốc là nguồn logic để đối chiếu; API đọc hai Materialized View sau khi đã refresh. Việc phân loại ngưỡng được thực hiện ngay trong hai View gốc thông qua `LEFT JOIN kpi_thresholds` khi `value IS NOT NULL`, nên vùng `partial` vẫn có thể mang `quality_level`.

Riêng nguồn `SIM-4G-2026-10` có 202 vùng × 4 KPI × 720 giờ, tương ứng 581.760 dòng theo giờ và 24.240 dòng theo ngày. Khi kiểm tra số dòng cần lọc theo nguồn để tách `BE-SAMPLE`.

**Index trên Materialized View:**

| Đối tượng | Index | Phục vụ |
|---|---|---|
| `mv_region_kpi` | `(kpi_code, region_level, period_start)` | Một KPI, một cấp vùng, một mốc giờ |
| `mv_region_kpi` | `(region_code, kpi_code, period_start)` | Chuỗi thời gian một KPI của một vùng |
| `mv_region_kpi_daily` | `(kpi_code, region_level, local_date)` | Một KPI, một cấp vùng, một ngày |
| `mv_region_kpi_daily` | `(region_code, kpi_code, local_date)` | Chuỗi thời gian ngày của một vùng |

**Refresh:** Materialized View không tự refresh khi bảng gốc thay đổi. Sau khi nạp/cập nhật ranh giới, Cell, KPI, nguồn hoặc ngưỡng, phải refresh hai MV và chạy `ANALYZE`. `load_sample.py` và `generate_simulation.py` có bước refresh sau khi nạp dữ liệu. Nếu chỉ sửa bảng gốc mà không refresh, API có thể trả dữ liệu tổng hợp cũ.

`updated_at` của vùng phản ánh mốc cập nhật mới nhất của dữ liệu KPI và Traffic liên quan. Chỉ làm mới MV hoặc đổi ngưỡng không nhất thiết thay đổi mốc này.

```sql
REFRESH MATERIALIZED VIEW n46.mv_region_kpi;
REFRESH MATERIALIZED VIEW n46.mv_region_kpi_daily;
ANALYZE n46.mv_region_kpi;
ANALYZE n46.mv_region_kpi_daily;
```

## 7. Dữ liệu mô phỏng và kiểm soát chất lượng

### 7.1. Bộ dữ liệu SIM-4G-2026-10

Theo báo cáo dữ liệu mô phỏng và thay đổi được đưa vào `main` qua PR #31:

- 996 Cell × 4 KPI × 720 giờ = **2.868.480 bản ghi KPI**.
- Khoảng dữ liệu: 01–30/10/2026 theo giờ Việt Nam.
- Seed: `202610`.
- `method_version`: `sim-4g-v1.1`.
- Thuật toán bổ sung độ lệch chất lượng xác định theo tỉnh, phường và Cell để tăng phân hóa không gian.
- Bảo toàn các trường hợp QA: thiếu dữ liệu (`missing`), dữ liệu một phần (`partial` ở cấp vùng), Traffic bằng 0, bản ghi không hợp lệ (`invalid`) và sự cố (`incident`).

Kịch bản QA được ghi nhận trong PR #24 gồm: tỉnh thiếu dữ liệu `01`; phường partial `25747`; phường zero-traffic/sự cố `25750`; các phường chất lượng kém `25760`, `25768`; một Cell có trạng thái `invalid`; sự cố tại phường `25750` ngày 15/10/2026.

Tại mốc 15/10/2026 20:00, phân bố CSSR được báo cáo như sau:

| Cấp vùng | Good | Medium | Poor |
|---|---:|---:|---:|
| Phường | 36 (21,43%) | 79 (47,02%) | 53 (31,55%) |
| Tỉnh | 9 (26,47%) | 14 (41,18%) | 11 (32,35%) |

Báo cáo trên `main` sau PR #31 ghi nhận QA 41/41, Pytest 50/50, đối chiếu độc lập 15/15 và Bruno 15/15. [#49](https://github.com/KatoPan625/n4-6-network-quality-map/pull/49) ghi nhận QA 41/41. [#57](https://github.com/KatoPan625/n4-6-network-quality-map/pull/57) ghi nhận pytest 53 ca đạt, Bruno 15/15 request và 48/48 assertion. Khi đổi thuật toán, cần giữ đồng bộ `method_version`, seed và mô tả phương pháp trong `data_sources`.

### 7.2. BE-SAMPLE

`BE-SAMPLE` là bộ dữ liệu thử có các trường hợp cố định phục vụ pytest/CI và kiểm tra hành vi biên như `partial`, `missing`, `no_positive_traffic` và vùng có chất lượng kém. API Contract ghi nhận bộ dữ liệu này có 72 giờ từ 01/10/2026. Đây không phải nguồn dữ liệu đo thực tế.

### 7.3. Phân biệt kết quả dữ liệu và kiểm thử API

QA dữ liệu (41/41) kiểm tra chất lượng và phân bố dữ liệu mô phỏng. Công cụ `verify_aggregation.py` tính độc lập từ `cell_kpi_values` rồi đối chiếu API. Theo kết quả được tổng hợp trong `docs/DESIGN.md` đến 12/12, đối chiếu đạt 15/15 trường hợp; PR #25 đã merge và không bổ sung bảng/cột.

Ngày 23/12, `verify_aggregation.py` khớp 15/15 ca. Đối chiếu 16 file CSV theo giờ ngày 02/10/2026 trên hai nguồn, bốn KPI và hai cấp vùng cho thấy 38.784 dòng khớp `/kpi-values` ở các trường chung. Phạm vi này chưa bao gồm mọi ngày và mọi bộ lọc. Trong mẫu API, giao diện và CSV đã kiểm tra, không thấy mã cell, tọa độ trạm hoặc thông tin thuê bao. Theo dõi nhãn nguồn và tooltip biểu đồ ở #41.

Theo [#56](https://github.com/KatoPan625/n4-6-network-quality-map/pull/56), ngày 22/12 An đo trên máy local, commit `f2eb350`, nguồn SIM-4G-2026-10, một client, gzip, 100 lần mỗi ca qua `127.0.0.1`. Cả 11 ca đều không có lỗi. p50 `/regions` đạt 14,3 ms cấp tỉnh và 5,4 ms cấp phường. Kết quả chỉ áp dụng cho môi trường đo này.

## 8. Liên kết với Backend/API và các quyết định chức năng

CSDL phục vụ các endpoint đọc được nêu trong API Contract:

| API | Dữ liệu CSDL chính |
|---|---|
| `GET /api/v1/kpis` | `kpis` |
| `GET /api/v1/sources` | `data_sources` |
| `GET /api/v1/regions` | `regions` |
| `GET /api/v1/kpi-values` | `mv_region_kpi` hoặc `mv_region_kpi_daily` |
| `GET /api/v1/regions/{code}/kpis` | Hai Materialized View |
| `GET /api/v1/compare` | Hai Materialized View |
| `GET /api/v1/rankings` | Hai Materialized View |
| `GET /api/v1/exports` | Hai Materialized View; định dạng CSV ở tầng API |

Các chức năng đã chốt tại Issue #19 nhưng không yêu cầu tạo bảng dữ liệu mới trong phạm vi hiện tại:

- **Xếp hạng vùng chất lượng kém:** dùng ba KPI chất lượng (`cssr`, `service_drop_all`, `user_throughput`); tối đa 31 ngày gồm cả ngày đầu/cuối; `partial` được xếp hạng nếu có giá trị KPI hợp lệ, `missing` bị loại; `poor_hours` đếm từ dữ liệu tổng hợp theo giờ. Traffic không phải KPI tốt/xấu nên không dùng để xếp hạng.
- **Xuất CSV:** `GET /api/v1/exports`; theo vùng, KPI và khoảng thời gian; tối đa 31 ngày mỗi lần; file UTF-8 BOM; dòng đầu tiên là header (không có ba dòng chú thích đầu file); giữ `source_code`, `data_nature` và thêm `exported_at`.
- **Khoảng thời gian:** dùng `Asia/Ho_Chi_Minh`. Nếu bỏ trống cả `from` và `to`, dùng toàn bộ khoảng nguồn khi không quá 31 ngày; nếu nguồn dài hơn 31 ngày phải yêu cầu chọn khoảng cụ thể. Chỉ truyền một đầu hoặc khoảng không hợp lệ thì API trả 422.
- **Nhập file:** không triển khai `POST /imports` trong phiên bản 1; nạp dữ liệu bằng script Backend.

Các API xếp hạng/xuất dữ liệu là lớp xử lý đọc và định dạng dữ liệu đã có; không tự phát sinh bảng lưu trữ mới nếu không có yêu cầu nghiệp vụ mới.

Sau [#43](https://github.com/KatoPan625/n4-6-network-quality-map/pull/43), `/exports` đọc bằng con trỏ phía máy chủ và gửi CSV theo lô 5.000 dòng. [#57](https://github.com/KatoPan625/n4-6-network-quality-map/pull/57) lấy mã KPI cho tên file từ danh mục và giới hạn bộ lọc ở 200 mã vùng mỗi yêu cầu. Vượt giới hạn trả HTTP 422.

## 9. Quy tắc thời gian, thiếu dữ liệu và quyền riêng tư

- Lưu mốc giờ ở `TIMESTAMPTZ`, diễn giải theo `Asia/Ho_Chi_Minh`; mốc phải thẳng đầu giờ địa phương.
- Khoảng nguồn dữ liệu theo quy tắc `[period_from, period_to)`.
- Không dùng `0` thay cho dữ liệu thiếu. `value = NULL` phải đi cùng trạng thái `missing` hoặc `invalid` ở bảng gốc.
- Trạng thái `partial` được suy ra từ độ phủ Cell/Cell-hour ở cấp vùng, không ghi trực tiếp vào `cell_kpi_values`.
- Không lưu số thuê bao, dữ liệu cá nhân hoặc tọa độ trạm/Cell. API không trả `cell_code`/khóa nội bộ.
- Demo chạy local; Backend hiện chỉ cung cấp API GET và chưa có xác thực người dùng. Không xem cấu hình demo local là thiết kế triển khai production.
- PostgreSQL trong Docker Compose được bind vào `127.0.0.1`; lỗi kết nối CSDL được Backend chuẩn hóa thành HTTP 503 (PR #26). Đây là biện pháp cho môi trường demo local, không thay thế xác thực hoặc cấu hình bảo mật production.
- Dữ liệu SIM-4G là dữ liệu mô phỏng, không phải phép đo của VNPT và không dùng để kết luận chất lượng mạng thực tế.
- Nguồn ranh giới được API Contract ghi nhận từ bộ trích xuất `myleo198/sapnhap-bando-vn`, giấy phép CC BY-NC 4.0; cần ghi attribution và tuân thủ giới hạn sử dụng phi thương mại.

## 10. Quy trình nạp dữ liệu và kiểm tra

`setup_demo.ps1 -WithSample` dựng CSDL, nạp dữ liệu và chạy API qua profile `demo`. `docker compose up -d --wait` mặc định chỉ bật CSDL. Frontend chạy riêng.

Các bước kiểm tra khi nạp thủ công gồm

1. Khởi động PostgreSQL 17 + PostGIS 3.5 bằng Docker Compose. Nạp ngưỡng từ `db/N4.6_KPI_Thresholds.sql`.
2. Chạy `load_regions.py` để nạp ranh giới hành chính.
3. Chạy `load_sample.py` để nạp nguồn `BE-SAMPLE` phục vụ kiểm thử.
4. Chạy `generate_simulation.py` để sinh/nạp `SIM-4G-2026-10` và cập nhật metadata nguồn (phương pháp, phiên bản, seed, giả định, giới hạn).
5. Refresh hai Materialized View sau khi dữ liệu và ngưỡng đã nạp.
6. Chạy kiểm tra QA, pytest, Ruff, Bruno và script đối chiếu độc lập; lưu log, ngày chạy và commit tương ứng.
7. Kiểm tra API trả đúng mã vùng, KPI, nguồn, trạng thái và thời gian; đối chiếu kết quả với phép tính độc lập từ dữ liệu Cell.

Các lệnh chi tiết chạy hệ thống nằm trong `backend/README.md`; tài liệu này mô tả mô hình dữ liệu và không thay thế runbook vận hành.

## 11. Những điểm cần giữ đồng bộ khi cập nhật Schema

1. Khi đổi phương pháp mô phỏng, phải cập nhật metadata của `data_sources` (`method_version`, `random_seed`, `collection_method`, `assumptions`, `limitations`) cùng lúc với script tạo dữ liệu.
2. Khi thay đổi KPI hoặc chiều tốt/xấu, cập nhật `kpis`, ngưỡng trong `kpi_thresholds`, kiểm thử biên và mô tả trên API.
3. Khi thay đổi cách tính hoặc cách xử lý missing/partial/zero traffic, phải đồng bộ View gốc, Materialized View, API Contract và script đối chiếu độc lập.
4. Khi nạp lại dữ liệu/ranh giới/ngưỡng, refresh Materialized View trước khi đánh giá kết quả từ API.
5. Khi thêm API rankings/exports, ưu tiên sử dụng cấu trúc hiện có; chỉ thêm bảng/cột khi có dữ liệu nghiệp vụ cần lưu lâu dài mà các bảng hiện tại không biểu diễn được.
6. Mọi thay đổi SQL cần chạy trên CSDL sandbox hoặc môi trường kiểm thử mới, chạy toàn bộ test liên quan và xác nhận không làm sai lệch số liệu trước khi hợp nhất.

### 11.1. Truy vấn đối chiếu

Truy vấn KPI CSSR cấp tỉnh theo một giờ:

```sql
SELECT region_code, region_name, value, cells_reported, cells_total,
       status, aggregation_status, traffic_weight_gb, updated_at
FROM n46.mv_region_kpi
WHERE region_level = 'province'
  AND kpi_code = 'cssr'
  AND period_start = TIMESTAMPTZ '2026-10-01 08:00:00+07';
```

Truy vấn KPI User Throughput cấp phường theo ngày:

```sql
SELECT region_code, region_name, local_date, value,
       cell_hours_reported, cell_hours_expected, status
FROM n46.mv_region_kpi_daily
WHERE region_level = 'ward'
  AND kpi_code = 'user_throughput'
  AND local_date = DATE '2026-10-01';
```

Kiểm tra ngưỡng KPI:

```sql
SELECT * FROM n46.v_kpi_threshold_check;
```

Kiểm tra vùng `partial` vẫn có phân loại sau khi đã nạp đầy đủ ngưỡng:

```sql
SELECT COUNT(*) AS partial_without_quality
FROM n46.mv_region_kpi
WHERE status = 'partial'
  AND value IS NOT NULL
  AND is_quality_kpi IS TRUE
  AND quality_level IS NULL;
-- Kỳ vọng: 0, khi mọi KPI chất lượng đã có ngưỡng phủ giá trị.
```

## 12. Tài liệu tham chiếu

- [Database DDL – `db/N4.6_Database_Schema.sql`](https://github.com/KatoPan625/n4-6-network-quality-map/blob/main/db/N4.6_Database_Schema.sql)
- [Backend Design](https://github.com/KatoPan625/n4-6-network-quality-map/blob/main/backend/docs/backend-design.md)
- [API Contract v1](https://github.com/KatoPan625/n4-6-network-quality-map/blob/main/backend/docs/api-contract.md)
- [PR #20 – API Contract và Backend Design](https://github.com/KatoPan625/n4-6-network-quality-map/pull/20)
- [PR #21 – Kiểm tra mã vùng và xử lý 404](https://github.com/KatoPan625/n4-6-network-quality-map/pull/21)
- [PR #22 – Nguồn dữ liệu mặc định và bộ lọc thời gian](https://github.com/KatoPan625/n4-6-network-quality-map/pull/22)
- [PR #24 – Phân hóa dữ liệu SIM-4G, `sim-4g-v1.1`](https://github.com/KatoPan625/n4-6-network-quality-map/pull/24)
- [PR #25 – Đối chiếu API với phép tính độc lập](https://github.com/KatoPan625/n4-6-network-quality-map/pull/25)
- [PR #26 – Bảo vệ kết nối CSDL và xử lý 503](https://github.com/KatoPan625/n4-6-network-quality-map/pull/26)
- [PR #28 – API xếp hạng vùng chất lượng kém](https://github.com/KatoPan625/n4-6-network-quality-map/pull/28)
- [PR #30 – API xuất CSV](https://github.com/KatoPan625/n4-6-network-quality-map/pull/30)
- [PR #31 – Dữ liệu mô phỏng SIM-4G v1.1](https://github.com/KatoPan625/n4-6-network-quality-map/pull/31)
- [PR #34 – Cập nhật kết quả kiểm thử](https://github.com/KatoPan625/n4-6-network-quality-map/pull/34)
- [Issue #19 – Quyết định thiết kế tuần 6](https://github.com/KatoPan625/n4-6-network-quality-map/issues/19)

---

**Ghi chú phiên bản** — Bản 23/12 giữ cấu trúc tài liệu 16/12. Theo [kết quả review #59](https://github.com/KatoPan625/n4-6-network-quality-map/pull/59#issuecomment-7977442847), dùng mã yêu cầu gốc làm quy ước chung, giữ NFR-01 đến NFR-05. Thiết kế Frontend cần đồng bộ cách đánh số FR-04 đến FR-06 trong #41 hoặc #46.
