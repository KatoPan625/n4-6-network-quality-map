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
  - Ranh giới hành chính sử dụng bản trích xuất `myleo198/sapnhap-bando-vn` từ `sapnhap.bando.com.vn` (Bộ NN&MT), giấy phép `CC BY-NC 4.0`, ghi attribution bắt buộc trên bản đồ. Không dùng nền bản đồ bên thứ ba (dùng nền màu trơn `#e2e8f0`) và vẽ lớp GeoJSON cố định cho Quần đảo Hoàng Sa (Việt Nam) và Quần đảo Trường Sa (Việt Nam) bằng màu trung tính, không tô theo KPI.

### 1.2. Phạm vi chức năng (`FR-02` đến `FR-06` và phần bổ sung theo #19)

| Mã yêu cầu | Chức năng | API sử dụng | Trạng thái & phạm vi thiết kế |
| --- | --- | --- | --- |
| `FR-02` | Bản đồ chất lượng mạng 34 tỉnh & 168 phường TP.HCM (kèm drill-down TP.HCM) | `GET /api/v1/regions`, `GET /api/v1/kpi-values` | **Đã có (PR #10)** — Kế thừa `MapView.jsx`, giữ nguyên zoom khi đổi lọc |
| `FR-03` | Bộ lọc KPI, Giờ/Ngày, mốc thời gian giới hạn theo nguồn, nguồn mặc định | `GET /api/v1/kpis`, `GET /api/v1/sources` | **Đã có (PR #10, PR #16)** |
| `FR-04` | Chú giải (`Legend`) và hiển thị dữ liệu thiếu / không có lưu lượng / một phần cell | `GET /api/v1/kpis`, `GET /api/v1/kpi-values` | **Đã có & hoàn thiện (#41)** — Đủ 4 thông tin nghiệm thu, tách `cell`/`cell-giờ` |
| `FR-05` | Màn chi tiết vùng & biểu đồ chuỗi thời gian | `GET /api/v1/regions/{code}/kpis` | **Đã có & hoàn thiện (#41)** — Mốc đang chọn, `updated_at`, cách tính động, trạng thái toàn `null` |
| `FR-06` | So sánh hai mốc thời gian (A vs B) | `GET /api/v1/compare` | **Thiết kế mới (#50)** — Bảng đối chiếu `value_a`, `value_b`, `delta`, `reason_a`/`reason_b`, biểu đồ cột nhóm |
| Bổ sung (#19) | Danh sách xếp hạng vùng chất lượng kém | `GET /api/v1/rankings` | **Đã có (An — #51 / PR #58)** — Áp dụng cho 3 KPI chất lượng, khoảng ngày tối đa 31 ngày |
| Bổ sung (#54 / #82) | Tab danh sách các đợt vùng mất số liệu | `GET /api/v1/data-gaps` | **Đã có (#82)** — Đặt cạnh tab Xếp hạng trong `RankingsPanel.jsx`, mở được cả khi chọn `traffic` |
| Bổ sung (#19) | Xuất báo cáo CSV theo khu vực, KPI và khoảng thời gian | `GET /api/v1/exports` | **Thiết kế mới (#46)** — UTF-8 có BOM, tối đa 31 ngày, ô thiếu để trống |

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
|        ( BẢN ĐỒ LEAFLET WGS84 — NỀN MÀU TRƠN )          | Xuất báo cáo CSV (Popover)      | |
|                                                         | Cấp: [Tỉnh / Phường]  KPI: [..] | |
|     [Vùng Tốt: xanh lá]   [Vùng Trung bình: vàng]       | Khu vực: [Tất cả / Chọn vùng..] | |
|     [Vùng Kém: đỏ]        [Thiếu cell: viền đứt cam]    | Chu kỳ: [Giờ | Ngày]            | |
|     [Missing / 0 traffic: xám]                          | Từ ngày: [2026-10-01] (<= 31ng) | |
|     [Hoàng Sa / Trường Sa (Việt Nam): màu trung tính]   | Đến ngày:[2026-10-15]           | |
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
| Leaflet | Ranh giới: sapnhap.bando.com.vn (Bộ NN&MT)    +---------------------------------+ |
+---------------------------------------------------------------------------------------------+
```

- **Quy tắc Popover/Modal Xuất CSV (`GET /api/v1/exports`):**
  - Mặc định điền sẵn `kpi`, `level`, `period_type`, `source` đang chọn trên bản đồ; khoảng ngày `from` – `to` giới hạn nằm trong `[period_from, period_to)` và không vượt quá **31 ngày** (`(to - from) + 1 <= 31`).
  - Cho phép chọn `Tất cả vùng` (không truyền `region`) hoặc chọn một/nhiều mã vùng (`region=...&region=...`).
  - Bấm `Tải .csv` gọi `fetch('/api/v1/exports?...')` → kiểm tra `res.ok` → đọc `res.blob()` (giữ nguyên UTF-8 có BOM, không dùng `res.text()` hay mở thẳng URL) và lấy tên tệp từ header `Content-Disposition`; báo lỗi ngay trong popover nếu API lỗi/mất mạng và khóa nút khi đang tải.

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

- **Tab `Mất số liệu` (`GET /api/v1/data-gaps`, Issue #82):**
  - Đặt cạnh tab `Xếp hạng kém` trong `RankingsPanel.jsx` (dùng lại bộ lọc cấp vùng, số dòng, `Từ ngày`–`Đến ngày` tối đa 31 ngày) và có nút mở nhanh riêng trên `FilterBar`.
  - API không có tham số `kpi`, vì vậy tab luôn mở được cả khi đang chọn KPI định lượng `traffic`.
  - Mỗi dòng hiển thị: tên vùng (kèm mã), số giờ của đợt, khoảng giờ bắt đầu–kết thúc (`+07:00`), số cell còn gửi số liệu lúc thấp nhất / tổng số cell (vd: `"Thủ đô Hà Nội: 1 giờ, 20:00–21:00 ngày 02/10, lúc thấp nhất còn 0/20 cell"`), tổng `cell_hours_missing`, badge `Thiếu toàn bộ cell` / `Thiếu một phần cell`, badge **`Kéo tới hết kỳ`** khi `ongoing: true`, và nhãn `Bắt đầu trước "Từ ngày"` khi đợt bắt đầu trước `from`.
  - Bấm vào dòng sẽ phóng tới và tô viền vùng trên bản đồ; nút `Xem chi tiết` mở `RegionModal`.
  - Luôn giữ nhãn **"Dữ liệu mô phỏng"** và ghi chú rõ **"Mất số liệu chưa chắc là mất sóng"** (tuyệt đối không dùng cụm "mất sóng").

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
    Init --> DefaultAt["Chọn nguồn is_default (SIM-4G-2026-10)<br/>Đặt mốc mặc định 20:00 ngày đầu & gọi /kpi-values"]
    DefaultAt --> Map["Hiển thị Bản đồ 34 tỉnh + Chú giải (Legend)"]

    Map -->|"Đổi KPI / Chu kỳ / Giờ / Nguồn"| Filter["Cập nhật biên min/max; reset mốc nếu ngoài nguồn<br/>Chỉ gọi /kpi-values + setStyle (giữ nguyên zoom)"]
    Filter --> Map

    Map -->|"Click TP.HCM (mã 79) ở cấp tỉnh"| Drill["Gọi /regions?level=ward & /kpi-values?level=ward<br/>Zoom vào 168 phường/xã TP.HCM"]
    Drill -->|"Bấm 'Quay lại cấp Tỉnh'"| Map

    Map -->|"Bấm 'Xếp hạng kém' (3 KPI chất lượng)"| Rank["Mở RankingsPanel -> gọi /rankings (<= 31 ngày)"]
    Rank -->|"Click 1 vùng trong bảng"| Focus["Zoom bản đồ tới vùng & highlight"]
    Focus --> Detail

    Map -->|"Click tỉnh khác / phường / 'Biểu đồ TP.HCM'"| Detail["Mở RegionModal -> gọi /regions/{code}/kpis<br/>Vẽ biểu đồ chuỗi thời gian (Chart.js)"]
    Drill -->|"Click 1 phường"| Detail

    Detail -->|"Bấm 'So sánh mốc khác'"| Compare["Mở CompareView -> gọi /compare (A vs B)<br/>Bảng + Biểu đồ cột nhóm + Delta"]
    Map -->|"Bấm 'So sánh' trên FilterBar"| Compare

    Map -->|"Bấm 'Xuất CSV'"| Export["Mở Popover chọn vùng & khoảng ngày (<= 31 ngày)<br/>Tải GET /api/v1/exports (.csv UTF-8 BOM)"]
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

---

## 4. Bảng trạng thái hiển thị (State Matrix)

Quy định xử lý đồng nhất cho cả **7 trạng thái** trên Bản đồ (`MapView` + `Legend` + `Tooltip`), Chi tiết (`RegionModal`), So sánh (`CompareView`), Xếp hạng (`RankingsPanel`) và Xuất CSV (`GET /api/v1/exports`):

| # | Trạng thái | Điều kiện dữ liệu / API | Bản đồ (`MapView`) & Tooltip | Chi tiết (`RegionModal`) / So sánh (`CompareView`) / Xếp hạng (`RankingsPanel`) / CSV |
| --- | --- | --- | --- | --- |
| 1 | **`ok`** (Đủ dữ liệu, có ngưỡng) | `status: "ok"`, `value !== null`, `quality_level` thuộc `good` / `medium` / `poor` | Tô màu đặc theo ngưỡng `team_proposed`: Tốt `#10b981` (xanh lá), Trung bình `#f59e0b` (vàng cam), Kém `#ef4444` (đỏ); viền liền `#334155`. Tooltip hiện giá trị + đơn vị, badge mức chất lượng, `● Đầy đủ (OK)`. | • `RegionModal`: Vẽ điểm nối liên tục trên đường.<br>• `CompareView`: Hiển thị `value_a`/`value_b` + `delta` tô màu cải thiện/suy giảm.<br>• `RankingsPanel`: Xếp hạng bình thường theo trọng số traffic và `poor_hours`.<br>• CSV: Ghi đầy đủ `value`, `status=ok`, `quality_level`. |
| 2 | **`partial`** (Thiếu một phần cell) | `status: "partial"`, `value !== null`, vẫn có `quality_level` và `cells_reported < cells_total` (theo ngày: `cell_hours_reported < cell_hours_expected`) | **Vẫn tô màu nền theo `quality_level`**, nhưng thêm **viền nét đứt màu cam** (`color: '#d97706'`, `weight: 2.5`, `dashArray: '5, 5'`). Tooltip hiển thị `Dữ liệu một phần (x/y cell)` kèm cảnh báo thiếu cell. | • `RegionModal`: Vẫn vẽ giá trị trên biểu đồ, tooltip điểm ghi rõ `(Một phần: x/y cell)`.<br>• `CompareView`: Hiện giá trị kèm huy hiệu cảnh báo `⚠ partial` ở mốc bị thiếu cell.<br>• `RankingsPanel`: **Vẫn tham gia xếp hạng** nhưng gắn cờ cảnh báo `partial` + `cell_hours_reported/cell_hours_expected`.<br>• CSV: Ghi `value`, `status=partial`, `cells_reported/cells_total`. |
| 3 | **`missing`** (Không có dữ liệu) | `status: "missing"`, `value: null`, `quality_level: null` | Tô **màu xám `#9ca3af`**, viền mặc định. Tooltip và thông báo hiển thị rõ **"Không có dữ liệu"** — **tuyệt đối không quy đổi hay hiển thị thành `0`** (vì `0` là số đo thật). | • `RegionModal`: Ngắt nét biểu đồ tại điểm `null` (`spanGaps: false`), tooltip ghi `"Không có dữ liệu (status: missing)"`.<br>• `CompareView`: Cột mốc thiếu ghi `"Không có dữ liệu"`, cột `delta` để **`—`** (`null`).<br>• `RankingsPanel`: **Không xuất hiện** trong danh sách (API bỏ qua vùng thiếu dữ liệu cả khoảng).<br>• CSV: **Để trống ô `value`**, không ghi `0`. |
| 4 | **`no_positive_traffic`** (Không có lưu lượng) | `reason: "no_positive_traffic"`, `value: null`, `quality_level: null` | Tô **màu xám xanh `#64748b`**. Tooltip hiển thị thông báo tách riêng: **"Không có lưu lượng (traffic = 0)"** và giải thích không tính được trung bình có trọng số traffic. | • `RegionModal`: Ngắt nét tại điểm `null`, phân biệt nguyên nhân do lưu lượng bằng 0.<br>• `CompareView`: Ghi rõ `"Không có lưu lượng"`, `delta` để **`—`**.<br>• `RankingsPanel`: **Không xuất hiện** trong bảng xếp hạng.<br>• CSV: **Để trống ô `value`**, cột `reason` ghi `no_positive_traffic`. |
| 5 | **Chưa có ngưỡng / KPI định lượng** (`quality_level: null` dù có `value`) | `value !== null` và `quality_level: null`: gồm KPI không đánh giá tốt/kém (`is_quality_kpi: false`, như `traffic`) hoặc KPI chất lượng chưa nạp ngưỡng | • Với `is_quality_kpi: false` (`traffic`): Tô **màu đơn sắc trung tính `#38bdf8`**, **không phân loại Tốt/Trung bình/Kém**, ẩn dòng `"Chất lượng"` trên Tooltip.<br>• Với KPI chất lượng chưa có ngưỡng: Tô màu xám trung tính `#94a3b8`, ghi `"Chưa có ngưỡng đánh giá"`. | • `RegionModal`: Vẽ chuỗi giá trị bình thường (trục Y bắt đầu từ `0` với KPI không phân loại chất lượng).<br>• `CompareView`: Hiển thị `value_a`, `value_b` và `delta` trung tính (không tô xanh/đỏ tốt-xấu).<br>• `RankingsPanel`: **Vô hiệu hóa / không hỗ trợ** khi chọn `traffic` (tránh lỗi `422` từ API).<br>• CSV: Xuất giá trị bình thường, ô `quality_level` & `threshold_type` để trống. |
| 6 | **Lỗi API / Ràng buộc thời gian** | HTTP `422` (sai định dạng `at`, ngoài `[period_from, period_to)`, khoảng `from`–`to` > 31 ngày hoặc thiếu 1 đầu ở `/rankings`/`/exports`, gọi `/rankings` với `traffic`), `404`, `503` (mất CSDL), `500`/`502` / mất mạng | Banner cảnh báo phía trên bản đồ tách biệt 3 luồng (`initError`, `geoJsonError`, `kpiError`) để không ghi đè lỗi khởi động; giữ nguyên ranh giới bản đồ đã tải và kèm nút thử lại / đóng. Chủ động chặn trước lỗi `422` bằng `min`/`max`, `disabled` nút tiến-lùi, và kiểm tra tối đa 31 ngày ở UI. | • `RegionModal` / `CompareView` / `RankingsPanel` / `Export`: Hiển thị hộp lỗi rõ ràng ngay trong modal/drawer kèm nguyên nhân từ `detail` của API và nút `[ Thử lại ]`. Với ràng buộc > 31 ngày hoặc thiếu `from`/`to`, nút tải/xem báo lỗi ngay trên form trước khi gọi API. |
| 7 | **Đang tải (`loading`)** | Đang chờ phản hồi bất đồng bộ từ API | Tách biệt cờ `loadingGeoJson` và `loadingKpi` (`isLoading = loadingGeoJson || loadingKpi`). Hiện badge `"Đang cập nhật..."` trên `FilterBar`. **Giữ nguyên góc nhìn/zoom hiện tại của bản đồ** khi đang tải số liệu KPI mới. | • `RegionModal` / `CompareView` / `RankingsPanel`: Hiện trạng thái `"Đang tải dữ liệu..."` trong vùng nội dung; khóa tạm nút thao tác trùng lặp khi đang tải CSV để tránh bấm nhiều lần. |

---

## 5. Quy tắc hiển thị 4 thông tin nghiệm thu cho mỗi KPI

Theo tiêu chí nghiệm thu dự án (và mục 1 của [`backend/docs/backend-design.md`](../../backend/docs/backend-design.md)), mỗi chỉ số KPI (`cssr`, `service_drop_all`, `user_throughput`, `traffic`) đọc động từ `GET /api/v1/kpis` và phải hiển thị đầy đủ **4 yếu tố bắt buộc** trên giao diện:

| KPI (`kpi_code`) | 1. Đơn vị đo (`unit`) | 2. Thời gian cập nhật (`updated_at`) | 3. Chú giải (`Legend`) | 4. Cách tính / Công thức tổng hợp (`calculation_method`, `aggregation_rule`) |
| --- | --- | --- | --- | --- |
| **`cssr`**<br>*(Call Setup Success Rate / A1)* | **`%`** | Lấy `max(updated_at)` khác `null` trong mảng `items` (giờ VN `+07:00`) | Thang màu 3 mức theo `team_proposed` (`good` ≥ 98%, `medium` 95–98%, `poor` < 95%); các trạng thái `partial`, `no_positive_traffic`, `missing`; nhãn **"Dữ liệu mô phỏng"**; nguồn ranh giới | **Cấp cell (mô phỏng):** `(ΣRRC.ConnEstabSucc / ΣRRC.ConnEstabAtt) × (S1SIG.ConnEstabSucc / S1SIG.ConnEstabAtt) × (ΣERAB.EstabInitSuccNbr / ΣERAB.EstabInitAttNbr) × 100`.<br>**Tổng hợp vùng:** `Σ(KPI × traffic) / Σ traffic` (`traffic_weighted`). Ghi chú CSSR là tên Mentor dùng cho `A1` (`3GPP TS 32.450 V19.0.0`, mục 6.1.1). |
| **`service_drop_all`**<br>*(Service Drop All)* | **`%`** | Lấy `max(updated_at)` khác `null` trong mảng `items` (giờ VN `+07:00`) | Thang màu 3 mức đảo chiều `higher_is_better: false` theo `team_proposed` (`good` ≤ 2%, `medium` > 2–≤ 5%, `poor` > 5%); trạng thái `partial`/`missing`/`no_positive_traffic`; nhãn **"Dữ liệu mô phỏng"** | **Cấp cell (mô phỏng):** `Số E-RAB giải phóng bất thường còn dữ liệu trong buffer / Tổng số E-RAB giải phóng × 100`.<br>**Tổng hợp vùng:** `Σ(KPI × traffic) / Σ traffic` (`traffic_weighted`). Ghi rõ đây là công thức vận hành nhóm chọn, **không phải** công thức `events/second` của 3GPP mục 6.2.1. |
| **`user_throughput`**<br>*(User Throughput Downlink)* | **`Mbps`** | Lấy `max(updated_at)` khác `null` trong mảng `items` (giờ VN `+07:00`) | Thang màu 3 mức theo `team_proposed` (`good` ≥ 16 Mbps, `medium` 5–16 Mbps, `poor` < 5 Mbps); trạng thái `partial`/`missing`/`no_positive_traffic`; nhãn **"Dữ liệu mô phỏng"** | **Cấp cell (mô phỏng):** `(ThpVolDl / ThpTimeDl) / 1000` (quy đổi kbit/s → Mbps theo `3GPP TS 32.450 V19.0.0`, mục 6.3.1).<br>**Tổng hợp vùng:** `Σ(KPI × traffic) / Σ traffic` (`traffic_weighted`). |
| **`traffic`**<br>*(Traffic Volume)* | **`GB`** *(thập phân `10^9` byte)* | Lấy `max(updated_at)` khác `null` trong mảng `items` (giờ VN `+07:00`) | Hiển thị màu đơn sắc trung tính (`#38bdf8`), ghi rõ **"Chỉ số định lượng (không phân loại chất lượng)"**; trạng thái `partial`/`missing`; nhãn **"Dữ liệu mô phỏng"** | **Cấp cell (mô phỏng):** Tổng lượng traffic của cell trong 1 giờ (GB thập phân, không dùng GiB).<br>**Tổng hợp vùng:** Cộng tổng `SUM(Traffic_cell)` (`aggregation_rule: "sum"`); dùng làm trọng số cho 3 KPI chất lượng. |

### Vị trí hiển thị 4 yếu tố trên các màn hình giao diện

| Thành phần nghiệm thu | Vị trí hiển thị trên UI |
| --- | --- |
| **1. Đơn vị đo** | • Sau tên KPI trong dropdown chọn KPI (`FilterBar`, `RegionModal`, `CompareView`, `RankingsPanel`, `Export`).<br>• Thẻ badge nổi bật ở phần đầu khung `Legend`.<br>• Tooltip bản đồ cạnh giá trị số, trục tung (`Y-axis`) và tooltip biểu đồ `Chart.js`.<br>• Cột `unit` trong tệp CSV xuất ra. |
| **2. Thời gian cập nhật** | • Dòng **`Cập nhật:`** trong khung `Legend` (tính `max(updated_at)` khác `null` trên toàn bộ `items`, hiển thị giờ Việt Nam `+07:00`).<br>• Dòng thông tin mốc đang chọn trong `RegionModal`.<br>• Cột `updated_at` trong tệp CSV (cùng mốc `exported_at`). |
| **3. Chú giải (`Legend`)** | • Khung `Legend` cố định góc dưới bên phải bản đồ (`MapView`), luôn hiển thị đồng thời: tên & đơn vị KPI, mốc `at` & `updated_at`, hộp cảnh báo **"Dữ liệu mô phỏng"** kèm `source_code` + `data_nature`, quy ước màu mức chất lượng ghi rõ **`team_proposed`** (không gọi là chuẩn), ký hiệu viền nét đứt `partial`, màu xám `no_positive_traffic`/`missing` và bản quyền ranh giới dưới chân bản đồ. |
| **4. Cách tính & Công thức tổng hợp** | • Biểu tượng `(i) Cách tính` ngay cạnh đơn vị KPI trong `Legend` (bấm/rê để xem popover nội dung `kpi.calculation_method`, `kpi.reference_name` và công thức tổng hợp `kpi.aggregation_rule` đọc trực tiếp từ `GET /api/v1/kpis`).<br>• Dòng tóm tắt `"Tổng hợp vùng & Cách tính"` ngay dưới thanh chọn KPI trong `RegionModal`, `RankingsPanel` và `CompareView`. |

---

## 6. Đề xuất thư viện biểu đồ & Phân công triển khai (Rà soát cùng Đạt và An)

### 6.1. Đề xuất thư viện biểu đồ cho màn So sánh (`CompareView`)
- **Lựa chọn đề xuất:** Tiếp tục sử dụng **`Chart.js`** (`chart.js` phiên bản `^4.6.1`, có thể dùng trực tiếp `chart.js/auto` qua `useRef` giống `RegionModal.jsx` hoặc kết hợp wrapper `react-chartjs-2`).
- **Căn cứ kỹ thuật:**
  1. **Đã có sẵn và chạy ổn định trong dự án:** `chart.js` đã được cài đặt trong `frontend/package.json` và vận hành mượt trên `RegionModal.jsx`; tái sử dụng giúp **không tăng kích thước bundle** và không phải thêm thư viện phụ thuộc mới (như Recharts hay ECharts).
  2. **Đáp ứng đủ nhu cầu màn So sánh:** Hỗ trợ sẵn **Grouped Bar Chart** (cột nhóm đặt cạnh nhau cho `value_a` và `value_b` của các tỉnh/phường), kết hợp cấu hình `scales` tự động theo `valid_min` và `tooltip` tùy biến để in rõ `delta`, tỷ lệ `%`, trạng thái `partial`/`missing` và chiều cải thiện theo `higher_is_better`.
  3. **Đồng bộ giao diện & hiệu năng:** Giữ nhất quán phong cách hiển thị, font chữ và bảng màu giữa biểu đồ chuỗi thời gian (`RegionModal`) và biểu đồ so sánh (`CompareView`).

### 6.2. Phân công triển khai (theo quyết định đã chốt tại Issue #19)

| Thành viên | Phần việc phụ trách trong giai đoạn triển khai tiếp theo | Đầu ra & kiểm tra |
| --- | --- | --- |
| **Đức** (`@DucTran0810`) | • Thiết kế giao diện (`frontend/docs/design.md`).<br>• Hoàn thiện chi tiết KPI & 4 thông tin nghiệm thu (`#41`).<br>• Triển khai chức năng **Xuất báo cáo CSV (`#46`, `GET /api/v1/exports`)**.<br>• Triển khai code giao diện và biểu đồ **So sánh (`#50`, `CompareView`, `/api/v1/compare`)** bằng `Chart.js`. | Đạt CI (`npm run lint` 0 lỗi, `npm run build` thành công) và kiểm thử thực tế khớp 7 trạng thái + 4 tiêu chí KPI. |
| **Vũ** | • Chuẩn bị/rà soát dữ liệu mô phỏng (phân hóa vùng, ca `partial`, `missing`, `no_positive_traffic`, sự cố 15/10).<br>• Kiểm tra đối chiếu giá trị, xếp hạng, `delta` và tệp CSV xuất ra từ giao diện so với số liệu kiểm thử độc lập (`#40`, `#53`). | Xác nhận số liệu trên bản đồ, bảng xếp hạng, màn so sánh và CSV khớp dữ liệu nguồn. |
| **An** (`@KatoPan625`) & **Đạt** | • An triển khai **Bảng xếp hạng vùng chất lượng kém (`RankingsPanel`, `#51` / PR #58)** và rà soát khớp hợp đồng API `backend/docs/api-contract.md`.<br>• Đạt rà soát nghiệp vụ `FR-02`–`FR-06` và ghép nội dung vào tài liệu thiết kế tổng hợp `docs/DESIGN.md`. | Duyệt & merge PR của các issue giao diện vào `main`. |
