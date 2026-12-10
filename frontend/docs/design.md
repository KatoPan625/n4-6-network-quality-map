# N4.6 — Thiết kế Giao diện Frontend (Tuần 6)

- **Người soạn:** Trần Đình Đức (`@DucTran0810`) — Frontend.
- **Ngày hoàn thiện:** 10–11/12/2026 (Issue #17, mốc ghép vào `docs/DESIGN.md` trước 12/12/2026).
- **Căn cứ:**
  - Hợp đồng API bản 1: [`backend/docs/api-contract.md`](../../backend/docs/api-contract.md) (cập nhật 04/12/2026: gồm `/rankings` và `/exports`).
  - Thiết kế Backend: [`backend/docs/backend-design.md`](../../backend/docs/backend-design.md).
  - Thiết kế CSDL: [`docs/SCHEMA.md`](../../docs/SCHEMA.md).
  - Quyết định nhóm tại **Issue #19** (02/12/2026 và 04/12/2026).
  - Mã nguồn Frontend hiện có trên `main`: [`frontend/src/`](../src/) (PR #10, PR #16).

---

## 1. Tổng quan, Mục tiêu & Phạm vi đã chốt (Issue #19)

### 1.1. Mục tiêu và người dùng
- **Đối tượng sử dụng:** Nhân viên kỹ thuật giám sát chất lượng mạng di động **4G** theo vùng địa lý (34 tỉnh/thành phố và 168 phường/xã TP.HCM), theo giờ và theo ngày.
- **Môi trường triển khai:** Demo chạy **local** bằng Docker Compose (`backend/` chạy FastAPI + PostGIS tại `:8000`, `frontend/` chạy Vite + React + Leaflet + Chart.js tại `:5173`). API chỉ đọc (`GET`), chưa có đăng nhập/xác thực ở bản 1.
- **Nguyên tắc dữ liệu & bảo mật:**
  - Nguồn mặc định lấy động từ `GET /api/v1/sources` (`SIM-4G-2026-10`, 30 ngày `01–30/10/2026`, nguồn phụ thử nghiệm `BE-SAMPLE` `01–03/10/2026`); luôn gắn nhãn **"Dữ liệu mô phỏng"** khi `source.data_nature = "simulated"`.
  - Danh mục KPI lấy động từ `GET /api/v1/kpis`, không viết cứng ngưỡng hay danh sách KPI ở Frontend.
  - Không lưu, không hiển thị tọa độ trạm/cell hay dữ liệu thuê bao; chỉ hiển thị số liệu tổng hợp cấp tỉnh/phường.
  - Ranh giới hành chính sử dụng bản trích xuất `myleo198/sapnhap-bando-vn` từ `sapnhap.bando.com.vn` (Bộ NN&MT), giấy phép `CC BY-NC 4.0`, ghi attribution bắt buộc trên bản đồ.

### 1.2. Phạm vi chức năng (`FR-02` đến `FR-07`)

| Mã yêu cầu | Chức năng | API sử dụng | Trạng thái & phạm vi thiết kế |
| --- | --- | --- | --- |
| `FR-02` | Bản đồ chất lượng mạng 34 tỉnh & 168 phường TP.HCM (kèm drill-down TP.HCM) | `GET /api/v1/regions`, `GET /api/v1/kpi-values` | **Đã có (PR #10)** — Kế thừa `MapView.jsx`, giữ nguyên zoom khi đổi lọc |
| `FR-03` | Bộ lọc KPI, Giờ/Ngày, mốc thời gian giới hạn theo nguồn, nguồn mặc định & Chú giải | `GET /api/v1/kpis`, `GET /api/v1/sources` | **Đã có (PR #10, PR #16)** — Thiết kế bổ sung nút Xếp hạng, So sánh, Xuất CSV & công thức tính |
| `FR-04` | Màn chi tiết vùng & biểu đồ chuỗi thời gian | `GET /api/v1/regions/{code}/kpis` | **Đã có (PR #10)** — Mở rộng hiển thị tóm tắt trạng thái mốc hiện tại & nút chuyển sang So sánh |
| `FR-05` | So sánh hai mốc thời gian (A vs B) | `GET /api/v1/compare` | **Thiết kế mới** — Bảng đối chiếu `value_a`, `value_b`, `delta`, biểu đồ cột nhóm và nút Xuất CSV |
| `FR-06` | Danh sách xếp hạng vùng chất lượng kém | `GET /api/v1/rankings` | **Thiết kế mới (Issue #19, PR #28)** — Áp dụng cho 3 KPI chất lượng, khoảng ngày tối đa 31 ngày |
| `FR-07` | Xuất báo cáo CSV theo khu vực, KPI và khoảng thời gian | `GET /api/v1/exports` | **Thiết kế mới (Issue #19, PR #30)** — UTF-8 có BOM, tối đa 31 ngày, ô thiếu để trống |

### 1.3. Ngoài phạm vi bản 1 (Không triển khai theo Issue #19)
- **Không làm xuất báo cáo PDF:** Bản 1 chỉ hỗ trợ xuất CSV qua `GET /api/v1/exports`.
- **Không làm nhập file dữ liệu từ giao diện (`POST /api/v1/imports`):** Dữ liệu mô phỏng và ranh giới được nạp qua script Backend (`load_regions.py`, `load_sample.py`, `generate_simulation.py`).

---

## 2. Wireframe giao diện (Bố cục dự kiến)

Các sơ đồ dưới đây kế thừa thanh bộ lọc (`FilterBar`), bản đồ (`MapView`) và chú giải (`Legend`) đang chạy ở phiên bản hiện tại, đồng thời mở rộng vị trí đặt **Xếp hạng vùng kém**, **So sánh**, **Xuất CSV** và **Chi tiết vùng**.

### 2.1. Màn hình 1 — Màn bản đồ chính (`MapView`) & Popover Xuất CSV

Nút **Xếp hạng vùng kém**, **So sánh** và **Xuất CSV** được đặt thành cụm thao tác ở góc phải của thanh công cụ (`FilterBar`) để người dùng thao tác ngay trên bối cảnh KPI, cấp vùng và nguồn đang xem.

```text
+---------------------------------------------------------------------------------------------+
| N4.6 Mạng 4G   Cấp: [Tỉnh (34)|Phường TP.HCM]  KPI: [CSSR (%)|v]  Chu kỳ: [Giờ|Ngày]        |
| UTH-VNPT NET   Thời điểm: [<|2026-10-15 20:00|>]  Nguồn: [SIM-4G-2026-10 (Mặc định)|v]      |
|                [ 🏆 Xếp hạng kém ]  [ 📊 So sánh ]  [ 📥 Xuất CSV ]   (Đang cập nhật...)    |
+---------------------------------------------------------------------------------------------+
| [+]  [📊 Biểu đồ TP.HCM]   (Khi xem phường: [⬅ Quay lại cấp Tỉnh (34)] [168 Phường TP.HCM]) |
| [-]                                                                                         |
|                                                         +---------------------------------+ |
|              ( BẢN ĐỒ LEAFLET WGS84 )                   | Xuất báo cáo CSV (Popover)      | |
|                                                         | Cấp: [Tỉnh / Phường]  KPI: [..] | |
|     [Vùng Tốt: xanh lá]   [Vùng Trung bình: vàng]       | Khu vực: [Tất cả / Chọn vùng..] | |
|     [Vùng Kém: đỏ]        [Thiếu cell: viền đứt cam]    | Chu kỳ: [Giờ | Ngày]            | |
|     [Missing / 0 traffic: xám]                          | Từ ngày: [2026-10-01] (<= 31ng) | |
|                                                         | Đến ngày:[2026-10-15]           | |
|   +--------------------------------------------+        | [ Hủy ]       [ 📥 Tải .csv ]   | |
|   | Tooltip khi rê chuột:                      |        +---------------------------------+ |
|   | Phường Thủ Dầu Một (25747)                 |                                            |
|   | Giá trị: 97.93 % | Chất lượng: Trung bình  |        +---------------------------------+ |
|   | Trạng thái: ● Dữ liệu một phần (1/2 cell)  |        | Call Setup Success Rate (CSSR)  | |
|   | ⚠ Thiếu một phần cell (viền nét đứt)       |        | Đơn vị: %  |  (i) Cách tính     | |
|   +--------------------------------------------+        | Thời điểm: 2026-10-15 20:00     | |
|                                                         | Cập nhật: 23:33:14 03/12/2026   | |
|                                                         | +-----------------------------+ | |
|                                                         | | ⚠ Dữ liệu mô phỏng          | | |
|                                                         | | Nguồn: SIM-4G-2026-10       | | |
|                                                         | +-----------------------------+ | |
|                                                         | Mức chất lượng (team_proposed): | |
|                                                         | [■] Tốt  [■] T.Bình  [■] Kém    | |
|                                                         | [⬚] Một phần (viền nét đứt)     | |
|                                                         | [■] Traffic = 0  [■] Missing    | |
| OpenStreetMap | Ranh giới: sapnhap.bando.com.vn         +---------------------------------+ |
+---------------------------------------------------------------------------------------------+
```

- **Quy tắc Popover/Modal Xuất CSV (`GET /api/v1/exports`):**
  - Mặc định điền sẵn `kpi`, `level`, `period_type`, `source` đang chọn trên bản đồ; khoảng ngày `from` – `to` giới hạn nằm trong `[period_from, period_to)` và không vượt quá **31 ngày** (`(to - from) + 1 <= 31`).
  - Cho phép chọn `Tất cả vùng` (không truyền `region`) hoặc chọn một/nhiều mã vùng (`region=...&region=...`).
  - Bấm `Tải .csv` gọi trực tiếp URL `/api/v1/exports?...` để trình duyệt tải tệp `n46_<kpi>_<level>_<period_type>_<from>_<to>.csv` (UTF-8 có BOM, không có dòng ghi chú).

### 2.2. Màn hình 2 — Bảng/Drawer Xếp hạng vùng chất lượng kém (`RankingsPanel`)

Mở từ nút `🏆 Xếp hạng kém` trên `FilterBar`. Thiết kế dạng Drawer trượt bên phải (rộng ~440 px) để không che toàn bộ bản đồ, giúp người dùng bấm vào vùng kém là bản đồ phóng tới ngay vùng đó.

```text
+---------------------------------------------+-----------------------------------------------+
|                                             | Xếp hạng vùng chất lượng kém              [X] |
|                                             | KPI: Call Setup Success Rate (CSSR) (%)       |
|                                             | Cách tính: Σ(KPI × traffic) / Σ traffic       |
|                                             +-----------------------------------------------+
|                                             | Cấp: [Phường (TP.HCM)|Tỉnh]  Top: [10 |v]    |
|     BẢN ĐỒ LEAFLET (Vùng được chọn          | Từ ngày: [2026-10-01]  Đến ngày: [2026-10-30] |
|     từ bảng xếp hạng được tự động           | (Tối đa 31 ngày · Nguồn: SIM-4G-2026-10)      |
|     flyToBounds & highlight viền xanh)      +---+-------------------+--------+------+-------+
|                                             | # | Vùng              | Giá trị| Giờ  | Trạng |
|                                             |   |                   |        | kém  | thái  |
|                                             +---+-------------------+--------+------+-------+
|                                             | 1 | P. Phú Lợi        | 89.21% | 18h  | [ok]  |
|                                             |   | (25750)           | [Kém]  |      |       |
|                                             +---+-------------------+--------+------+-------+
|                                             | 2 | P. Bình Dương     | 92.08% | 720h | [⚠    |
|                                             |   | (25760)           | [Kém]  |      | part.]|
|                                             +---+-------------------+--------+------+-------+
|                                             | 3 | P. Phú An         | 92.06% | 720h | [ok]  |
|                                             |   | (25768)           | [Kém]  |      |       |
|                                             +---+-------------------+--------+------+-------+
|                                             | * Vùng missing / traffic=0 không xếp hạng.    |
|                                             | * Bấm dòng để zoom bản đồ | [Xem chi tiết ->] |
+---------------------------------------------+-----------------------------------------------+
```

- **Lưu ý theo `/api/v1/rankings`:**
  - Nếu KPI đang chọn có `is_quality_kpi === false` (như `traffic`), nút `🏆 Xếp hạng kém` bị vô hiệu hóa (hoặc hiển thị thông báo `"Chỉ áp dụng xếp hạng cho 3 KPI chất lượng (CSSR, Service Drop All, User Throughput)"`), tránh gửi request `422`.
  - Hiển thị đủ `rank`, `region_name` (`region_code`), `value` + `unit`, `quality_level`, `poor_hours` (số giờ ở mức `poor`), và cờ cảnh báo `partial` kèm `cell_hours_reported / cell_hours_expected`.

### 2.3. Màn hình 3 — Màn chi tiết vùng (`RegionModal`)

Mở khi click một tỉnh (trừ TP.HCM ở cấp tỉnh dùng để drill-down), click một phường ở TP.HCM, bấm nút `📊 Biểu đồ TP.HCM`, hoặc bấm `Xem chi tiết` từ bảng xếp hạng.

```text
+-----------------------------------------------------------------------------------+
| Phường Phú Lợi (25750)                                                        [X] |
| Cấp: Phường / Xã (Trực thuộc TP.HCM - 79)                                         |
+-----------------------------------------------------------------------------------+
| Mốc đang chọn (2026-10-15 20:00):   Giá trị: 89.21 %  |  Mức: [Kém] (team_proposed)|
| Trạng thái: ● Đầy đủ (2/2 cell)    Cập nhật: 23:33:14 03/12/2026                  |
+-----------------------------------------------------------------------------------+
| Chọn KPI: [CSSR (%) |v]   Chu kỳ: [Theo Giờ | Theo Ngày]   [ 📊 So sánh mốc khác ]|
| Công thức: CSSR (%) = ... | Tổng hợp vùng: Σ(KPI × traffic) / Σ traffic           |
+-----------------------------------------------------------------------------------+
|  100% |                                                                           |
|   95% |------*---*-----*                                   *-----*-----           |
|   90% |                 \             [Điểm sự cố]        /                       |
|   85% |                  *-----------*-------------------*                        |
|       +-------------------------------------------------------------------------- |
|       01/10 00:00      08/10 00:00      15/10 20:00      23/10 00:00  30/10 23:00 |
|       (Chuỗi đầy đủ theo khoảng nguồn; điểm value=null tự ngắt nét spanGaps=false)|
+-----------------------------------------------------------------------------------+
| * Nguồn: SIM-4G-2026-10 (Dữ liệu mô phỏng 4G)                            [ Đóng ] |
+-----------------------------------------------------------------------------------+
```

### 2.4. Màn hình 4 — Màn so sánh hai mốc thời gian (`CompareView` / Modal)

Mở từ nút `📊 So sánh` trên `FilterBar` hoặc từ nút `📊 So sánh mốc khác` trong `RegionModal`, gọi `GET /api/v1/compare`.

```text
+---------------------------------------------------------------------------------------------+
| So sánh KPI giữa hai mốc thời gian                                                      [X] |
+---------------------------------------------------------------------------------------------+
| KPI: [CSSR (%) |v]   Cấp: [Tỉnh (34)|Phường]   Chu kỳ: [Ngày|Giờ]   Khu vực: [Tất cả |v]    |
| Mốc A: [2026-10-01]    Mốc B: [2026-10-30]    Nguồn: [SIM-4G-2026-10]     [ 📥 Xuất CSV ]   |
+---------------------------------------------------------------------------------------------+
| Biểu đồ cột nhóm (Chart.js — Mốc A [Xanh dương] vs Mốc B [Xanh ngọc]):                      |
|  100% |  [A][B]   [A][B]   [A][B]                                                           |
|   90% |  | || |   | || |   | || |   ... (Top vùng biến động mạnh nhất / vùng đang lọc)      |
|       +------------------------------------------------------------------------------------ |
|          P. Phú Lợi    P. Bình Dương    P. Thủ Dầu Một                                      |
+---------------------------------------------------------------------------------------------+
| Bảng đối chiếu chi tiết (khớp /api/v1/compare):                                             |
| Mã    | Tên vùng          | Mốc A (status / mức)  | Mốc B (status / mức)  | Chênh (B - A)   |
|-------+-------------------+-----------------------+-----------------------+-----------------|
| 25747 | P. Thủ Dầu Một    | 98.52% [ok / Tốt]     | 97.93% [⚠ part. / TB] | -0.59 % (-0.6%) |
| 25750 | P. Phú Lợi        | Không có DL [missing] | 98.40% [ok / Tốt]     | — (thiếu A)     |
| 25760 | P. Bình Dương     | 93.52% [ok / Kém]     | 94.10% [ok / Kém]     | +0.58 % (+0.6%) |
+---------------------------------------------------------------------------------------------+
| * Quy ước màu Delta: xanh lá = cải thiện, đỏ = suy giảm (đảo chiều theo higher_is_better).  |
+---------------------------------------------------------------------------------------------+
```

- **Quy tắc hiển thị cột Chênh lệch (`delta`):**
  - Giá trị tuyệt đối lấy trực tiếp từ trường `delta = value_b − value_a` do API trả về (đã làm tròn 4 chữ số).
  - Tỷ lệ `%` hiển thị kèm tính tại Frontend khi `value_a` khác `0` và `delta !== null`.
  - Màu xu hướng phụ thuộc `kpi.higher_is_better`:
    - `higher_is_better === true` (`cssr`, `user_throughput`): `delta > 0` là cải thiện (xanh lá), `delta < 0` là suy giảm (đỏ).
    - `higher_is_better === false` (`service_drop_all`): `delta < 0` là cải thiện (xanh lá), `delta > 0` là suy giảm (đỏ).
    - `higher_is_better === null` (`traffic`): hiển thị màu trung tính, không gắn nhãn cải thiện/suy giảm.

---

## 3. Luồng sử dụng chính (User Flow)

```mermaid
flowchart TD
    Start["Mở ứng dụng (localhost:5173)"] --> Init["Gọi song song /kpis, /sources, /regions?level=province"]
    Init --> DefaultAt["Chọn nguồn is_default (SIM-4G-2026-10)\nĐặt mốc mặc định 20:00 ngày đầu & gọi /kpi-values"]
    DefaultAt --> Map["Hiển thị Bản đồ 34 tỉnh + Chú giải (Legend)"]

    Map -->|"Đổi KPI / Chu kỳ / Giờ / Nguồn"| Filter["Cập nhật biên min/max; reset mốc nếu ngoài nguồn\nChỉ gọi /kpi-values + setStyle (giữ nguyên zoom)"]
    Filter --> Map

    Map -->|"Click TP.HCM (mã 79) ở cấp tỉnh"| Drill["Gọi /regions?level=ward & /kpi-values?level=ward\nZoom vào 168 phường/xã TP.HCM"]
    Drill -->|"Bấm 'Quay lại cấp Tỉnh'"| Map

    Map -->|"Bấm 'Xếp hạng kém' (3 KPI chất lượng)"| Rank["Mở RankingsPanel -> gọi /rankings (<= 31 ngày)"]
    Rank -->|"Click 1 vùng trong bảng"| Focus["Zoom bản đồ tới vùng & highlight"]
    Focus --> Detail

    Map -->|"Click tỉnh khác / phường / 'Biểu đồ TP.HCM'"| Detail["Mở RegionModal -> gọi /regions/{code}/kpis\nVẽ biểu đồ chuỗi thời gian (Chart.js)"]
    Drill -->|"Click 1 phường"| Detail

    Detail -->|"Bấm 'So sánh mốc khác'"| Compare["Mở CompareView -> gọi /compare (A vs B)\nBảng + Biểu đồ cột nhóm + Delta"]
    Map -->|"Bấm 'So sánh' trên FilterBar"| Compare

    Map -->|"Bấm 'Xuất CSV'"| Export["Mở Popover chọn vùng & khoảng ngày (<= 31 ngày)\nTải GET /api/v1/exports (.csv UTF-8 BOM)"]
    Compare -->|"Bấm 'Xuất CSV'"| Export
```

### Mô tả chi tiết các bước nghiệp vụ
1. **Khởi động & thiết lập mặc định:** Hệ thống tải danh mục KPI (`/api/v1/kpis`), danh sách nguồn (`/api/v1/sources`) và GeoJSON 34 tỉnh (`/api/v1/regions?level=province`). Chọn nguồn có `is_default: true` (`SIM-4G-2026-10`), đặt mốc giờ đầu là `20:00` ngày đầu tiên của nguồn (`2026-10-01T20:00`), gọi `/api/v1/kpi-values` và tô màu bản đồ.
2. **Lọc & chuyển cấp hành chính (Drill-down TP.HCM):**
   - Đổi KPI, chu kỳ (`hour`/`day`), thời điểm hoặc nguồn: `MapView` giữ nguyên góc nhìn/zoom hiện tại và chỉ gọi `setStyle` cập nhật màu, viền nét đứt (`partial`) và tooltip động. Nếu đổi nguồn khiến mốc hiện tại nằm ngoài `[period_from, period_to)`, tự động đưa mốc về mốc hợp lệ của nguồn mới.
   - Ở cấp tỉnh, click vào **TP.HCM (`79`)** để chuyển sang **168 phường/xã TP.HCM** (`level=ward`); bấm nút `⬅ Quay lại cấp Tỉnh / Thành phố (34 vùng)` để trở về toàn quốc. Khi ở cấp tỉnh vẫn có nút `📊 Biểu đồ TP.HCM` để xem chuỗi thời gian tổng hợp của toàn TP.HCM.
3. **Tìm điểm nóng qua Bảng xếp hạng vùng kém (`/api/v1/rankings`):** Nhân viên kỹ thuật mở Drawer xếp hạng, chọn KPI chất lượng và khoảng ngày (tối đa 31 ngày) để xem top vùng kém nhất theo trung bình trọng số traffic và số giờ kém (`poor_hours`); click một dòng để bản đồ tự động phóng tới vị trí vùng đó.
4. **Xem chi tiết vùng (`/api/v1/regions/{code}/kpis`):** Khi bấm vào một vùng, `RegionModal` hiển thị giá trị mốc hiện tại, trạng thái dữ liệu và biểu đồ chuỗi thời gian (giờ/ngày) toàn bộ khoảng nguồn.
5. **So sánh hai mốc A vs B (`/api/v1/compare`):** Từ thanh công cụ hoặc từ màn chi tiết vùng, người dùng chọn hai mốc `a` và `b` (ví dụ trước và trong ngày sự cố `15/10/2026`) để đối chiếu `value_a`, `value_b`, `delta`, tỷ lệ `%` và xu hướng cải thiện/suy giảm.
6. **Xuất báo cáo CSV (`/api/v1/exports`):** Từ màn bản đồ hoặc màn so sánh, mở Popover chọn phạm vi (cấp vùng, chọn tất cả hoặc các mã vùng cụ thể), KPI, chu kỳ (`hour`/`day`), khoảng ngày `from` – `to` (tối đa 31 ngày) và bấm tải về tệp `.csv` UTF-8 có BOM.
