# N4.6 – Phương pháp xây dựng dữ liệu mô phỏng 4G

- Người phụ trách: Vũ
- Nguồn dữ liệu: `SIM-4G-2026-10`
- Phiên bản phương pháp: `sim-4g-v1.1`
- Seed: `202610`
- Thời gian dữ liệu: 01/10/2026 00:00 đến trước 31/10/2026 00:00 (giờ Việt Nam)
- Trạng thái: Tài liệu phương pháp dữ liệu mô phỏng.

## 1. Mục đích và phạm vi

Bộ dữ liệu `SIM-4G-2026-10` được xây dựng nhằm phục vụ:

- Trình diễn bản đồ số chất lượng mạng di động 4G.
- Kiểm thử API và chức năng tổng hợp KPI theo tỉnh, phường.
- Kiểm tra khả năng hiển thị các trạng thái dữ liệu đầy đủ, thiếu một phần, thiếu hoàn toàn và dữ liệu không hợp lệ.
- Kiểm tra khả năng phát hiện khu vực có chất lượng mạng kém và tình huống sự cố.
- Đối chiếu kết quả tổng hợp giữa dữ liệu cell và dữ liệu cấp vùng.

**Lưu ý:** Đây là dữ liệu được sinh bằng chương trình Python, không phải số đo thực tế từ VNPT NET hoặc bất kỳ nhà mạng nào. Các giá trị chỉ phục vụ mô phỏng, kiểm thử và trình diễn; không dùng để đánh giá chất lượng mạng thực tế.

### 1.1. Quy mô

| Thành phần | Quy mô |
|---|---:|
| Phạm vi hành chính | 34 tỉnh/thành |
| Phường/xã TP.HCM | 168 |
| Cell 4G | 996 |
| Thời gian | 30 ngày |
| Số mốc giờ | 720 |
| KPI trên mỗi cell tại mỗi giờ | 4 |
| Tổng số bản ghi dự kiến | 2.868.480 |

Công thức tính số bản ghi:

`996 cell × 720 giờ × 4 KPI = 2.868.480 bản ghi`

Múi giờ sử dụng: `Asia/Ho_Chi_Minh` (UTC+07:00).

Khoảng thời gian có dạng `[period_from, period_to)`: thời điểm bắt đầu được tính, thời điểm kết thúc không được tính.

## 2. Nguồn và phương pháp sinh dữ liệu

### 2.1. Thành phần chương trình

| Tệp | Vai trò |
|---|---|
| `backend/scripts/generate_simulation.py` | Sinh dữ liệu chính `SIM-4G-2026-10`, áp dụng mô hình KPI và kịch bản mô phỏng |
| `backend/scripts/load_sample.py` | Cung cấp cấu trúc cell và hàm hệ số tải theo giờ được dùng chung |
| `backend/scripts/qa_simulation.py` | Kiểm tra số lượng, khoảng thời gian, trạng thái, kịch bản và phân bố chất lượng |
| `db/N4.6_Refresh_Materialized_Views.sql` | Làm mới dữ liệu tổng hợp phục vụ API |

`SIM-4G-2026-10` và `BE-SAMPLE` là hai nguồn riêng biệt:

- `SIM-4G-2026-10`: bộ mô phỏng chính, có dữ liệu 30 ngày và được đặt làm nguồn mặc định.
- `BE-SAMPLE`: bộ dữ liệu thử của Backend, có 72 giờ và các tình huống cố định phục vụ kiểm thử API.

Hai nguồn không được xem là một bộ dữ liệu duy nhất.

### 2.2. Seed và khả năng tái lập

Chương trình sử dụng:

- `SEED = 202610`
- `METHOD_VERSION = sim-4g-v1.1`

Seed cố định giúp kết quả ngẫu nhiên có thể tái lập khi giữ nguyên dữ liệu đầu vào, cấu hình, phiên bản chương trình và môi trường chạy.

Thông tin nguồn, phương pháp, phiên bản, seed, thời gian và bản chất dữ liệu mô phỏng được lưu trong bảng `n46.data_sources`.

## 3. Phân bổ cell và hồ sơ chất lượng

### 3.1. Phân bổ cell

Tổng cộng có 996 cell 4G:

- 336 cell tại 168 phường/xã TP.HCM, tương ứng 2 cell/phường.
- 660 cell tại 33 tỉnh/thành còn lại, tương ứng 20 cell/tỉnh.

Mỗi cell được gắn với mã tỉnh và mã phường tương ứng theo dữ liệu vùng hành chính. Hệ thống không lưu hoặc trả về tọa độ trạm.

### 3.2. Hồ sơ chất lượng

Chương trình phân loại cell thành ba hồ sơ:

| Hồ sơ | Điều kiện | Ảnh hưởng mô phỏng |
|---|---|---|
| Good | Không thuộc nhóm Medium hoặc Poor | Không áp dụng mức giảm chất lượng bổ sung |
| Medium | Cell thứ hai tại TP.HCM (`cell_code` kết thúc bằng `-2`) và không thuộc nhóm Poor | CSSR giảm 2; Service Drop tăng 2,5; Throughput giảm 36 |
| Poor | Cell thuộc các phường được cấu hình kém | CSSR giảm 6; Service Drop tăng 6; Throughput giảm 50 |

Các giá trị điều chỉnh trên là tham số của mô hình mô phỏng, không phải ngưỡng đo thực tế của nhà mạng.

Nhóm phường Poor được cấu hình gồm `25760` và một phường thứ hai được chương trình tự chọn theo thứ tự mã phường sau khi loại trừ các phường có kịch bản riêng. Với dữ liệu vùng hiện tại, phường được chọn là `25768`.

## 4. Mô hình tải theo giờ

Hệ số tải được lấy từ hàm `load_factor(hour)`:

| Khoảng giờ | Hệ số tải | Diễn giải |
|---|---:|---|
| 01:00–05:00 | 0,2 | Thấp điểm |
| 06:00–18:00 | 0,6 | Tải thông thường |
| 19:00–22:00 | 1,0 | Cao điểm |
| 23:00–00:00 | 0,6 | Tải thông thường |

Hệ số tải được sử dụng trong công thức sinh KPI nhằm tạo sự khác biệt giữa các thời điểm trong ngày.

**Lưu ý về thay đổi phiên bản:** Đường cong tải của `sim-4g-v1.1` khác với `sim-4g-v1.0`. Ở phiên bản `v1.0`, chương trình sử dụng đường cong tải riêng:

| Khoảng giờ của v1.0 | Hệ số tải |
|---|---:|
| 00:00–05:00 | 0,25 |
| 06:00–08:00 | 0,65 |
| 09:00–16:00 | 0,55 |
| 17:00–18:00 | 0,85 |
| 19:00–22:00 | 1,0 |
| 23:00 | 0,45 |

Từ `sim-4g-v1.1`, chương trình sử dụng hàm `load_factor(hour)` dùng chung với `load_sample.py`. Vì vậy, biểu đồ tải theo giờ và phân bố Traffic của hai phiên bản có thể khác nhau. Khi đối chiếu kết quả, cần căn cứ vào `method_version` được lưu trong metadata nguồn dữ liệu.
Hệ số đô thị:

- TP.HCM: `urban_factor = 1.0`.
- Các tỉnh/thành khác: `urban_factor = 0.75`.

## 5. Công thức sinh KPI

Chương trình sinh bốn KPI cho từng cell tại mỗi giờ.

Ký hiệu:

- `L`: hệ số tải theo giờ.
- `Q`: độ lệch chất lượng của cell.
- `N_cssr`: nhiễu ngẫu nhiên CSSR.
- `N_drop`: nhiễu ngẫu nhiên Service Drop.
- `N_speed`: nhiễu ngẫu nhiên Throughput.
- `N_traffic`: nhiễu ngẫu nhiên Traffic.
- `U`: hệ số đô thị.

Các nhiễu ngẫu nhiên được sinh trong những khoảng sau:

| Biến | Phân bố |
|---|---|
| `N_cssr` | Uniform(0; 0,5) |
| `N_drop` | Uniform(0; 0,3) |
| `N_speed` | Uniform(-2; 2) |
| `N_traffic` | Uniform(1; 3) |

### 5.1. CSSR

`CSSR = 99,5 - 1,2 × L - N_cssr + Q`

- Đơn vị: %.
- Giá trị được giới hạn trong `[70; 100]`.
- Giá trị càng cao thể hiện chất lượng càng tốt.

### 5.2. Service Drop All

`Service Drop = 0,5 + 0,8 × L + N_drop - 0,9 × Q`

- Đơn vị: %.
- Giá trị được giới hạn trong `[0; 30]`.
- Giá trị càng thấp thể hiện chất lượng càng tốt.

Đây là công thức mô phỏng theo quy ước nhóm lựa chọn, không được xem là công thức chuẩn 3GPP.

### 5.3. User Throughput

`Throughput = 55 - 12 × L + N_speed + 7 × Q`

- Đơn vị: Mbps.
- Giá trị tối thiểu: 0,5 Mbps.
- Giá trị càng cao thể hiện chất lượng càng tốt.

### 5.4. Traffic

`Traffic = U × L × N_traffic`

- Đơn vị: GB.
- Giá trị tối thiểu: 0.
- Traffic được cộng tổng khi tổng hợp lên cấp phường và tỉnh.

### 5.5. Điều chỉnh theo hồ sơ chất lượng

Sau khi tính giá trị cơ sở, chương trình áp dụng điều chỉnh:

| Hồ sơ | CSSR | Service Drop | User Throughput |
|---|---:|---:|---:|
| Good | Không điều chỉnh | Không điều chỉnh | Không điều chỉnh |
| Medium | -2 | +2,5 | -36 |
| Poor | -6 | +6 | -50 |

Sau đó, chương trình giới hạn giá trị trong khoảng hợp lệ và làm tròn bốn chữ số thập phân.

## 6. Độ lệch chất lượng theo khu vực

Để tạo sự khác biệt giữa các khu vực, chương trình sử dụng độ lệch chất lượng `quality_offset`.

Độ lệch được sinh với seed cố định:

| Cấp | Khoảng sinh độ lệch |
|---|---|
| Tỉnh/thành ngoài TP.HCM | Uniform(-4,5; 2,5) |
| Phường/xã | Uniform(-4,5; 2,5) |
| Cell | Uniform(-0,4; 0,4) |

Độ lệch cuối cùng của cell được tính bằng tổng độ lệch tỉnh, phường và cell. TP.HCM có độ lệch tỉnh bằng 0.

Độ lệch này tác động đến CSSR, Service Drop và Throughput theo các công thức tại mục 5. Nó không trực tiếp thay đổi công thức Traffic.

## 7. Các kịch bản mô phỏng đặc biệt

Ngoài dữ liệu thông thường, chương trình tạo một số tình huống có chủ đích để kiểm thử.

### 7.1. Khu vực chất lượng kém

Hai phường `25760` và `25768` được cấu hình hồ sơ Poor.

Mục đích:

- Tạo vùng có chất lượng thấp hơn khu vực xung quanh.
- Kiểm tra khả năng phân loại Good/Medium/Poor.
- Kiểm tra việc hiển thị vùng chất lượng kém trên bản đồ.

### 7.2. Sự cố mạng giả lập

| Thuộc tính | Giá trị |
|---|---|
| Phường | `25750` |
| Ngày | 15/10/2026 |
| Các mốc giờ | 20:00, 21:00, 22:00 |
| Ghi chú | `SIMULATED_INCIDENT_2026-10-15` |

Trong thời gian sự cố:

- CSSR giảm 8 điểm phần trăm.
- Service Drop tăng 8 điểm phần trăm.
- User Throughput nhân với 0,25.

Kịch bản này giúp kiểm tra khả năng nhận biết biến động chất lượng tại một khu vực và khoảng thời gian xác định.

### 7.3. Thiếu dữ liệu theo tỉnh

Tại ngày 02/10/2026 lúc 20:00:

- Tỉnh có mã `01` được cấu hình thiếu dữ liệu.
- Các KPI của cell thuộc tỉnh này tại thời điểm đó được ghi nhận là thiếu.
- Giá trị KPI được lưu NULL và trạng thái `missing`.

Mục đích: kiểm tra hệ thống không nhầm dữ liệu thiếu với giá trị bằng 0.

### 7.4. Thiếu dữ liệu một phần tại phường

Tại ngày 02/10/2026 lúc 20:00:

- Phường `25747`.
- Cell `HCM-25747-1`.
- KPI bị thiếu: `cssr`.

Mục đích: kiểm tra trạng thái `partial` khi một phần cell không có dữ liệu.

### 7.5. Traffic bằng 0

Tại ngày 02/10/2026 lúc 20:00:

- Phường `25750`.
- KPI `traffic` được đặt bằng 0 với trạng thái `ok`.

Mục đích: phân biệt giá trị đo bằng 0 với dữ liệu thiếu.

Đối với KPI chất lượng, nếu tổng traffic dương bằng 0 thì không thể tính trung bình có trọng số. Kết quả vùng sẽ có `value = null` và lý do `no_positive_traffic`.

### 7.6. Dữ liệu không hợp lệ

Tại ngày 02/10/2026 lúc 20:00:

- Cell `HCM-25760-1`.
- KPI `user_throughput`.
- Trạng thái `invalid`.
- Giá trị NULL.
- Có ghi chú mô tả dữ liệu thử không hợp lệ.

Mục đích: kiểm tra hệ thống nhận biết dữ liệu không hợp lệ và không sử dụng giá trị đó để tổng hợp.

### 7.7. Thiếu dữ liệu ngẫu nhiên

Ngoài các tình huống cố định, chương trình còn có xác suất `0,0005` để sinh một bản ghi thiếu ngẫu nhiên.

Các tình huống ngẫu nhiên sử dụng seed cố định để có thể tái lập khi giữ nguyên cấu hình và đầu vào.

## 8. Quy tắc tổng hợp dữ liệu

Việc tổng hợp từ cell lên phường và tỉnh được thực hiện trong CSDL, không tính lại bằng Python hoặc Frontend.

### 8.1. Ba KPI chất lượng

Áp dụng trung bình có trọng số Traffic:

`KPI_vùng = Σ(KPI_cell × Traffic_cell) / Σ(Traffic_cell)`

Chỉ sử dụng cell có KPI hợp lệ và Traffic hợp lệ, dương tại cùng thời điểm và cùng nguồn dữ liệu.

### 8.2. Traffic

`Traffic_vùng = Σ Traffic_cell`

Chỉ cộng các bản ghi Traffic hợp lệ.

### 8.3. Trạng thái tổng hợp

| Trạng thái | Ý nghĩa |
|---|---|
| `ok` | Tất cả cell hoặc cell-giờ cần thiết đều báo cáo |
| `partial` | Chỉ một phần cell hoặc cell-giờ báo cáo |
| `missing` | Không có cell nào báo cáo |
| `no_positive_traffic` | Có dữ liệu nhưng không có tổng Traffic dương để tính trung bình có trọng số |

Giá trị thiếu hoặc không hợp lệ được lưu NULL, không thay thế bằng 0.

## 9. Giới hạn và giả định

- Dữ liệu được sinh bằng mô hình ngẫu nhiên có kiểm soát, không lấy từ hệ thống đo mạng thực tế.
- Các hệ số tải, độ lệch chất lượng và kịch bản sự cố là giả định phục vụ demo.
- Phân bổ 996 cell là mô hình dữ liệu của dự án, không phản ánh số lượng trạm thực tế.
- Không có tọa độ trạm hoặc vị trí cell trong bộ dữ liệu.
- Các ngưỡng Good/Medium/Poor của ba KPI chất lượng là `team_proposed`, không phải ngưỡng chính thức của VNPT.
- `service_drop_all` sử dụng công thức nhóm lựa chọn, không khẳng định là công thức 3GPP.
- Đối với KPI `user_throughput`, phân bố Poor ở cấp phường và cấp tỉnh có thể ít hơn các KPI chất lượng khác; ở bộ dữ liệu hiện tại chỉ khoảng 2–3 phường và không có tỉnh được phân loại Poor. Vì vậy, bản đồ cấp tỉnh của KPI này chủ yếu thể hiện hai mức Good và Medium.
- Kết quả mô phỏng không dùng để dự báo, đánh giá hoặc cam kết chất lượng mạng thực tế.

## 10. Cách chạy và kiểm tra

Thực hiện trong thư mục `backend/`:

```powershell
uv run python scripts/generate_simulation.py
uv run python scripts/qa_simulation.py
```

Chương trình sinh dữ liệu sẽ:

1. Kiểm tra cấu hình vùng và các phường dùng trong kịch bản.
2. Tạo danh sách cell.
3. Ghi metadata nguồn mô phỏng.
4. Sinh dữ liệu theo từng giờ, từng cell và từng KPI.
5. Nạp dữ liệu vào CSDL bằng cơ chế COPY và UPSERT.
6. Kiểm tra số lượng bản ghi.
7. Làm mới các materialized view phục vụ API.

### 10.1. Tiêu chí QA chính

| Hạng mục | Kết quả mong đợi |
|---|---|
| Số cell | 996 |
| Số mốc giờ | 720 |
| Số KPI | 4 |
| Tổng bản ghi | 2.868.480 |
| Khoảng thời gian | 01/10/2026 đến hết 30/10/2026 |
| Dữ liệu thiếu | Có bản ghi `missing` |
| Dữ liệu không hợp lệ | Có bản ghi `invalid` và ghi chú |
| Giá trị thiếu/invalid | NULL |
| Phường Poor | Hai phường cấu hình có giá trị kém theo ba KPI chất lượng |
| Sự cố | Có bản ghi ghi chú sự cố tại phường 25750 |
| Traffic bằng 0 | Có tình huống kiểm thử |
| Metadata | Đúng nguồn, seed, phiên bản, múi giờ và thời gian |

Kết quả QA và kiểm thử tự động được ghi nhận theo từng lần chạy tại `backend/docs/test-results.md`. Số lượng test có thể thay đổi khi nhóm bổ sung hoặc điều chỉnh bộ kiểm thử; không sử dụng số lượng test cố định trong tài liệu phương pháp này.

## 11. Tài liệu liên quan

- `docs/SCHEMA.md`: cấu trúc dữ liệu và quy tắc tổng hợp.
- `backend/docs/api-contract.md`: hợp đồng API.
- `backend/docs/backend-design.md`: thiết kế Backend và vận hành.
- `backend/scripts/generate_simulation.py`: chương trình sinh dữ liệu.
- `backend/scripts/qa_simulation.py`: chương trình QA.
- `backend/scripts/load_sample.py`: dữ liệu thử Backend và hàm tải theo giờ.
- `db/N4.6_KPI_Thresholds.sql`: ngưỡng chất lượng do nhóm đề xuất.