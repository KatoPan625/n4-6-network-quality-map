# N4.6 – Thiết kế Backend

- Người soạn: An (Backend & API). Cập nhật: 27/11/2026. Dùng cho mốc thiết kế tuần 6 (06–12/12/2026).
- Căn cứ: schema `db/N4.6_Database_Schema.sql` (thiết kế `docs/SCHEMA.md`, Đạt), hợp đồng API `backend/docs/api-contract.md` (Đạt chấp nhận 21/11), mã nguồn `backend/` trên `main`.
- Phạm vi: mạng di động 4G, KPI theo cell, tổng hợp lên 34 tỉnh/thành và 168 phường/xã TP.HCM, theo giờ và theo ngày. Dữ liệu là dữ liệu mô phỏng.

## 1. Mục tiêu và ràng buộc

| Yêu cầu | Cách Backend đáp ứng |
| --- | --- |
| Mỗi KPI có đơn vị, thời gian cập nhật, chú giải, cách tính (tiêu chí nghiệm thu) | Bảng `kpis` lưu `unit`, `description`, `calculation_method`, `reference_name`; mỗi giá trị vùng trả `updated_at`; ngưỡng trả `quality_level` + `threshold_type` |
| Không lộ tọa độ trạm, thuê bao | CSDL không có cột tọa độ cell; cell chỉ gắn mã tỉnh/phường; API không trả mã cell |
| Dữ liệu mô phỏng phải được ghi rõ | Mọi phản hồi dữ liệu có `source.data_nature = "simulated"` |
| Thiếu dữ liệu không được hiểu nhầm là 0 | Thiếu: `value: null` + `status: "missing"`; 0 là số đo thật |
| Chức năng dạng demo, người dùng là nhân viên kỹ thuật giám sát | API chỉ đọc (GET), chạy local, 1 người dùng; chưa có đăng nhập |

## 2. Kiến trúc

```mermaid
flowchart LR
  subgraph L["Nạp dữ liệu (chạy tay, theo lô)"]
    R[load_regions.py<br/>GeoJSON 34 tỉnh + 168 phường]
    S[load_sample.py<br/>BE-SAMPLE 72 giờ]
    G[generate_simulation.py<br/>SIM-4G-2026-10 720 giờ]
  end
  subgraph D["PostgreSQL 17 + PostGIS 3.5 (Docker)"]
    T[(Bảng gốc<br/>regions, cells, kpis,<br/>kpi_thresholds, data_sources,<br/>cell_kpi_values)]
    V[View nghiệp vụ<br/>v_region_kpi, v_region_kpi_daily]
    M[(Materialized view<br/>mv_region_kpi, mv_region_kpi_daily)]
  end
  A[FastAPI<br/>backend/app]
  F[Frontend React + Leaflet<br/>localhost:5173]
  R --> T
  S --> T
  G --> T
  T --> V -->|REFRESH sau mỗi lần nạp| M
  M --> A
  T -->|kpis, sources, ranh giới| A
  A -->|JSON / GeoJSON, gzip| F
```

| Thành phần | Công nghệ | Vai trò |
| --- | --- | --- |
| CSDL | PostgreSQL 17 + PostGIS 3.5, image `postgis/postgis:17-3.5`, container `n46-postgis`, `restart: unless-stopped` | Lưu dữ liệu gốc, tính tổng hợp, ranh giới |
| API | FastAPI, SQLAlchemy (SQL thuần qua `text()`), psycopg 3, quản lý gói bằng `uv` | Đọc và trả dữ liệu; không ghi |
| Nạp dữ liệu | Script Python trong `backend/scripts/` | Nạp ranh giới, sinh dữ liệu mô phỏng, refresh MV |
| Kiểm thử | pytest, Bruno, `qa_simulation.py` (35 kiểm tra), `bench_api.py`, `verify_aggregation.py` (đối chiếu độc lập) | Kiểm tra API, dữ liệu và thời gian phản hồi |

Quyết định chính:

- **Tính tổng hợp trong CSDL, không trong Python.** Công thức trọng số traffic, phân loại ngưỡng và trạng thái vùng nằm ở view SQL, để một nơi duy nhất định nghĩa cách tính và dễ đối chiếu.
- **API đọc materialized view.** View gốc tính chuỗi thời gian một vùng mất khoảng 10,7 giây; MV còn khoảng 0,7 ms và cho kết quả khớp 100% (kiểm 19/11). Đổi lại phải refresh sau mỗi lần nạp (mục 4.3).
- **Không dùng ORM model.** Truy vấn chủ yếu đọc view có sẵn; SQL thuần ngắn và dễ đối chiếu với schema.

## 3. Mã nguồn

| Tệp | Nội dung |
| --- | --- |
| `app/config.py` | Đọc cấu hình CSDL từ `.env` (`DB_NAME`, `DB_USER`, `DB_PASSWORD`, `DB_HOST`, `DB_PORT`) |
| `app/db.py` | Engine SQLAlchemy; mỗi kết nối đặt `search_path=n46,public` và `timezone=Asia/Ho_Chi_Minh`; mỗi request một session |
| `app/main.py` | Khởi tạo app, CORS, gzip; endpoint `/health`, `/health/db`, `/kpis`, `/sources`, `/regions` |
| `app/routes_kpi.py` | Endpoint `/kpi-values`, `/regions/{code}/kpis`, `/compare`; kiểm tra tham số thời gian, chọn nguồn |
| `scripts/` | `load_regions.py`, `load_sample.py`, `generate_simulation.py`, `qa_simulation.py`, `bench_api.py`, `export_openapi.py` |
| `tests/` | `test_api.py` (health, ranh giới, gzip), `test_kpi_api.py` (giá trị KPI, trạng thái, ngưỡng, điểm biên) |
| `docs/` | `api-contract.md`, `openapi.json`, tài liệu này |

## 4. CSDL

### 4.1. Bảng chính (schema PostgreSQL `n46`)

| Bảng | Nội dung | Ghi chú |
| --- | --- | --- |
| `regions` | 34 tỉnh + 168 phường, `region_code`, `region_level`, `parent_region_id`, `geom` MultiPolygon 4326 | Index GiST trên `geom`; trigger kiểm tra quan hệ tỉnh – phường |
| `cells` | 996 cell 4G, `cell_code`, `province_id`, `ward_id`, `is_active` | Không có tọa độ |
| `kpis` | 4 KPI: `cssr`, `service_drop_all`, `user_throughput`, `traffic` | Đơn vị, chiều tốt (`higher_is_better`), cách tổng hợp, cách tính |
| `kpi_thresholds` | Ngưỡng tốt / trung bình / kém cho 3 KPI chất lượng | `threshold_type = team_proposed` (PR #8) |
| `data_sources` | `BE-SAMPLE`, `SIM-4G-2026-10` | `data_nature`, khoảng `period_from`/`period_to`; chỉ một nguồn `is_default` |
| `cell_kpi_values` | Mỗi cell × KPI × giờ × nguồn một dòng; `status` ok/missing/invalid | Khóa duy nhất `(source_id, cell_id, kpi_id, period_start)`; ràng buộc giá trị hữu hạn, `invalid` phải có ghi chú |

Số liệu trên CSDL local ngày 27/11: `cell_kpi_values` 3.155.328 dòng (923 MB, gồm cả hai nguồn), `mv_region_kpi` 639.936 dòng (193 MB), `mv_region_kpi_daily` 26.664 dòng (8,5 MB).

### 4.2. Tổng hợp cell → vùng

- KPI chất lượng: `Σ(KPI_cell × traffic_cell) / Σ traffic_cell`, chỉ tính cell có KPI hợp lệ và traffic > 0.
- `traffic`: cộng tổng traffic hợp lệ của mọi cell.
- Theo ngày: tổng hợp theo ngày giờ Việt Nam; trạng thái dựa trên số cell-giờ báo cáo so với số cell-giờ cần có.

| Trạng thái vùng | Điều kiện | API trả |
| --- | --- | --- |
| `ok` | Mọi cell (cell-giờ với dữ liệu ngày) đều báo cáo | `value`, `quality_level` |
| `partial` | Thiếu một phần | Vẫn có `value` và `quality_level`, kèm `cells_reported`/`cells_total` |
| `missing` | Không cell nào báo cáo | `value: null` |
| `no_positive_traffic` | Có báo cáo nhưng tổng traffic dương bằng 0 | `value: null`, `reason: "no_positive_traffic"` |

Phân loại ngưỡng dùng biên `'[)'` cho KPI càng cao càng tốt và `'(]'` cho KPI càng thấp càng tốt, nên `service_drop_all` đúng 2% là Tốt, đúng 5% là Trung bình (có test).

### 4.3. Materialized view và refresh

- `mv_region_kpi` (giờ) và `mv_region_kpi_daily` (ngày) là `SELECT *` từ view gốc; có index `(kpi_code, region_level, thời gian)` cho bản đồ và `(region_code, kpi_code, thời gian)` cho chuỗi thời gian.
- Refresh không tự động. Sau khi nạp hoặc sửa `regions`, `cells`, `cell_kpi_values`, `data_sources`, `kpi_thresholds` phải chạy `db/N4.6_Refresh_Materialized_Views.sql`. `load_sample.py` và `generate_simulation.py` tự refresh.
- Refresh không dùng `CONCURRENTLY` vì dữ liệu nạp theo lô; trong lúc refresh, API đọc MV sẽ chờ.
- `updated_at` của vùng là thời điểm cập nhật mới nhất của các dòng `cell_kpi_values` (KPI và traffic) tạo nên giá trị đó, không phải thời điểm refresh.

## 5. API

Chi tiết tham số và JSON mẫu: `backend/docs/api-contract.md`. Tóm tắt:

| Endpoint | Đọc từ | Dùng cho |
| --- | --- | --- |
| `GET /health`, `/health/db` | – / `postgis_lib_version()` | Kiểm tra Backend và CSDL |
| `GET /api/v1/kpis` | `kpis` | Danh mục KPI, chú giải, cách tính |
| `GET /api/v1/sources` | `data_sources` | Chọn nguồn, giới hạn bộ chọn thời gian |
| `GET /api/v1/regions?level=` | `regions` (`ST_SimplifyPreserveTopology` → `ST_Multi`) | Ranh giới GeoJSON, tải một lần |
| `GET /api/v1/kpi-values` | `mv_region_kpi` / `mv_region_kpi_daily` | Tô màu bản đồ ở một giờ hoặc một ngày |
| `GET /api/v1/regions/{code}/kpis` | Hai MV | Chuỗi thời gian một vùng (màn chi tiết) |
| `GET /api/v1/compare` | Hai MV | So sánh hai mốc, trả `delta` |

Quy ước giữ khi sửa code:

- Trao đổi bằng mã (`region_code`, `kpi_code`, `source_code`); không trả khóa tự tăng.
- Danh sách KPI đọc từ CSDL; thêm KPI mới không cần sửa API.
- Tham số `source` bỏ trống thì dùng nguồn `is_default` (hiện là `SIM-4G-2026-10`).
- Mốc thời gian vào và ra theo giờ Việt Nam (`+07:00`); `at` ngoài khoảng của nguồn hoặc không đúng đầu giờ trả 422.
- Lỗi trả `{"detail": ...}`: 404 (không có KPI, vùng, nguồn), 422 (tham số sai), 503 (mất CSDL).
- Truy vấn dùng tham số bind (`:at`, `:regions`), không ghép chuỗi giá trị người dùng vào SQL.

## 6. Bảo mật và quyền riêng tư

- Không có dữ liệu cá nhân: không thuê bao, không tọa độ trạm/cell; API không trả mã cell.
- API chỉ có GET; CORS chỉ cho `http://localhost:5173`.
- Mật khẩu CSDL nằm trong `.env` (không commit); `.env.example` là mẫu.
- Chưa có xác thực: phù hợp demo chạy local. Nếu triển khai cho nhiều người dùng phải thêm xác thực và siết CORS.
- Ranh giới hành chính dùng giấy phép CC BY-NC 4.0: chỉ dùng phi thương mại, ghi attribution trên bản đồ.

## 7. Hiệu năng

Baseline 27/11/2026 trên `SIM-4G-2026-10` (máy local, 1 client, 100 lần mỗi endpoint, đã bật gzip). Số đo quy mô lab, không phải chỉ tiêu nghiệm thu.

| Endpoint | p50 | p95 |
| --- | ---: | ---: |
| `/regions` (34 tỉnh) | 126 ms | 144 ms |
| `/regions?level=ward` (168 phường) | 149 ms | 161 ms |
| `/kpi-values` (giờ, 168 phường) | 6,5 ms | 7,6 ms |
| `/kpi-values` (ngày, 168 phường) | 6,3 ms | 7,2 ms |
| `/regions/79/kpis` (720 giờ × 4 KPI) | 38 ms | 42 ms |
| `/regions/79/kpis` (30 ngày × 4 KPI) | 6,0 ms | 7,6 ms |
| `/compare` (ngày, 34 tỉnh) | 5,1 ms | 5,7 ms |

- Gzip (`GZipMiddleware`, `minimum_size=1000`, `compresslevel=5`): ranh giới tỉnh 425 KB → 126 KB, phường 167 KB → 38 KB.
- Ranh giới từng là phần chậm nhất (truy vấn, chuyển JSON khoảng 425 KB mỗi lần gọi). Từ 30/11 API giữ kết quả đã chuyển JSON trong bộ nhớ theo `(level, simplify)`, tối đa 16 tổ hợp: p50 còn 17 ms (tỉnh) và 5,7 ms (phường). Ranh giới chỉ đổi khi chạy lại `load_regions.py`; khi đó phải khởi động lại API.
- Frontend tải ranh giới một lần rồi chỉ gọi `/kpi-values` khi đổi bộ lọc.

## 8. Vận hành

Trong `backend/` (PowerShell):

```powershell
docker compose up -d --wait
uv sync
uv run python scripts/load_regions.py
uv run python scripts/load_sample.py          # BE-SAMPLE, dùng cho pytest
uv run python scripts/generate_simulation.py  # SIM-4G-2026-10, khoảng 1–2 phút
uv run python scripts/qa_simulation.py        # 35 kiểm tra dữ liệu
uv run uvicorn app.main:app --reload
```

- Cập nhật CSDL đã có từ trước: `docker cp ..\db n46-postgis:/tmp/` rồi `docker exec n46-postgis psql -q -U n46 -d n46 -v ON_ERROR_STOP=1 -f /tmp/db/<file>.sql` (thêm `-1` cho file ngưỡng). Dùng PowerShell; Git Bash đổi đường dẫn `/tmp`.
- Làm lại từ đầu: `docker compose down -v` (xóa toàn bộ dữ liệu CSDL local) rồi chạy lại các bước trên.

## 9. Kiểm thử

| Loại | Công cụ | Nội dung | Kết quả 27/11 |
| --- | --- | --- | --- |
| API | pytest | Trạng thái ok/partial/missing/invalid, `no_positive_traffic`, ngưỡng và điểm biên, 404/422, gzip, cache ranh giới, không lộ dữ liệu cell. Dùng `BE-SAMPLE` vì có ca kiểm thử cố định | 27/27 (30/11) |
| Tự động | GitHub Actions (`.github/workflows/ci.yml`) | Mỗi PR và mỗi lần push `main`: ruff, pytest trên CSDL PostGIS mới, lint và build Frontend | Chạy thử các bước trên CSDL trống: đạt |
| Hợp đồng | Bruno | 13 request trên nguồn mặc định (gồm `/rankings`); kiểm tra nguồn trả về là `SIM-4G-2026-10` và có giá trị `ok` | 13/13 |
| Dữ liệu | `qa_simulation.py` | Số dòng, khoảng giá trị, kịch bản phường kém và sự cố | 35/35 |
| Hiệu năng | `bench_api.py` | p50/p95; dừng nếu nguồn mặc định chưa có dữ liệu | Mục 7 |

## 10. Rủi ro và hướng mở rộng

| Vấn đề | Ảnh hưởng | Hướng xử lý |
| --- | --- | --- |
| Quên refresh MV sau khi nạp | API trả số cũ | Script nạp tự refresh; ghi rõ trong README và mục 4.3 |
| Dữ liệu mô phỏng ít phân hóa giữa vùng | Bản đồ gần một màu | Issue #12 (Vũ, hạn 12/12); Backend chạy lại QA, Bruno, baseline khi merge |
| Ngưỡng `team_proposed`, `service_drop_all` là công thức nhóm tự chốt | Có thể khác cách VNPT dùng | Ghi rõ trong `calculation_method` và chú giải; sửa bảng ngưỡng rồi refresh, không sửa code |
| `cell_kpi_values` tăng tuyến tính theo số giờ (khoảng 840 MB cho 30 ngày × 996 cell × 4 KPI, tính cả index) | Refresh lâu hơn khi nhiều tháng | Đủ cho phạm vi demo; nếu mở rộng: chia partition theo tháng, refresh theo khoảng |
| Chưa có xác thực | Không triển khai công khai được | Ngoài phạm vi demo; thêm khi có yêu cầu |
| Xuất báo cáo, xếp hạng vùng kém | Có `GET /rankings` (04/12); chưa có `/exports` | Đã chốt ở #19: xếp hạng xong tuần 6; `GET /exports` CSV đã chốt quy tắc (hợp đồng API mục 6), làm trước tuần 12. Nhập file (`POST /imports`) không làm ở bản 1, dữ liệu nạp bằng script |
