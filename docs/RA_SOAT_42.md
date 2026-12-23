# Rà soát KPI và dữ liệu công bố · 23/12/2026

Phạm vi [#42](https://github.com/KatoPan625/n4-6-network-quality-map/issues/42) gồm mã nguồn tại [e6157bb](https://github.com/KatoPan625/n4-6-network-quality-map/commit/e6157bbd685bc404710e404d23de6353ca96b39b), PostgreSQL trong Docker, API local cổng 8000 và giao diện Vite cổng 5173. Hai nguồn kiểm tra là `BE-SAMPLE` và `SIM-4G-2026-10`. Mốc thời gian theo giờ Việt Nam.

## Đối chiếu

| Hạng mục | Vị trí kiểm tra | Kết quả |
|---|---|---|
| Tổng hợp giờ và ngày | [DDL](../db/N4.6_Database_Schema.sql) dòng 489–569 và 664–748, [DESIGN](DESIGN.md) §6, [script độc lập](../backend/scripts/verify_aggregation.py) | 15/15 ca khớp. Ba KPI chất lượng lấy tổng tích KPI × Traffic chia tổng Traffic của cùng các cặp cell và giờ hợp lệ có Traffic dương. Traffic cộng độc lập. |
| Ngưỡng | [SQL nạp ngưỡng](../db/N4.6_KPI_Thresholds.sql), bảng thực tế và DESIGN §6.4 | Đủ 9 dòng `team_proposed`. CSSR có biên 95 và 98%, tốc độ tải xuống có biên 5 và 16 Mbps, Service Drop All có biên 2 và 5% theo chiều ngược. Traffic không có ngưỡng. |
| API và GeoJSON | [main.py](../backend/app/main.py), [routes_kpi.py](../backend/app/routes_kpi.py), phản hồi danh mục, ranh giới hai cấp, KPI vùng, chi tiết 79, so sánh và xếp hạng | Không thấy mã cell, tọa độ trạm hay định danh thuê bao trong mẫu. GeoJSON chứa ranh giới hành chính. Thuộc tính vùng chỉ gồm `region_code`, `region_name`, `region_level`, `parent_code`. Hai nguồn đều có `data_nature=simulated`. |
| CSV | `/exports` so với `/kpi-values` cho ngày 02/10/2026 | 16 file UTF-8 BOM, 17 cột, 38.784 dòng dữ liệu. Các trường đối chiếu khớp, mọi dòng ghi `simulated`. Không thấy mã cell, tọa độ trạm hay thông tin thuê bao. |
| Giao diện | [Legend](../frontend/src/components/Legend.jsx), [MapView](../frontend/src/components/MapView.jsx), [RegionModal](../frontend/src/components/RegionModal.jsx) | Edge headless, 1400 × 900, chỉ tải tài nguyên local. Chú giải có nhãn mô phỏng ở cả hai nguồn. Kiểm tra tooltip và màn chi tiết phường 25750, không thấy trường nhạy cảm trong phần chữ hiển thị. Không kiểm tra tải nền bản đồ ngoài mạng. |

## Các trường hợp phân biệt 0 với thiếu dữ liệu

Nguồn `BE-SAMPLE`, lúc 20 giờ ngày 02/10/2026. Các mã dưới đây là mã hành chính.

| Vùng | KPI | Giá trị API | status | reason | Mức | Ô value trong CSV |
|---|---|---:|---|---|---|---|
| 25747 | CSSR | 97.9275 | partial | null | medium | 97.9275 |
| 01 | CSSR | null | missing | null | null | trống |
| 25750 | CSSR | null | ok | no_positive_traffic | null | trống |
| 25750 | Traffic | 0 | ok | null | null | 0.0 |

Ở phường 25750, tooltip bản đồ hiện “Không có lưu lượng”. Trong màn chi tiết, mã xử lý tooltip biểu đồ vẫn dùng thông báo chung cho giá trị null và nhãn mô phỏng được viết cố định. [#41](https://github.com/KatoPan625/n4-6-network-quality-map/issues/41) đã bao gồm hai việc này. Cần kiểm tra lại khi thay đổi được tích hợp.

## Cách tái lập

1. Từ thư mục `backend`, với cả hai nguồn đã nạp và hai MV đã làm mới, chạy `uv run --no-sync python scripts/verify_aggregation.py`. Script tính từ dữ liệu gốc và dùng TestClient cho 6 ca KPI vùng, 3 so sánh, 3 chuỗi thời gian và 3 xếp hạng.
2. Kiểm ngưỡng trong PostgreSQL bằng truy vấn dưới đây rồi so với [SCHEMA §4.5](SCHEMA.md).

   ```sql
   SELECT k.kpi_code, t.quality_level, t.min_value, t.max_value, t.threshold_type
   FROM n46.kpi_thresholds t JOIN n46.kpis k USING (kpi_id)
   ORDER BY 1, 2;
   ```

3. Với mỗi nguồn, mỗi cấp `province` và `ward`, lần lượt chọn `cssr`, `service_drop_all`, `user_throughput`, `traffic`. Ví dụ cho một tổ hợp và một giờ tương ứng trên API đang chạy:

   ```text
   GET /api/v1/exports?source=BE-SAMPLE&level=ward&kpi=cssr&period_type=hour&from=2026-10-02&to=2026-10-02
   GET /api/v1/kpi-values?source=BE-SAMPLE&level=ward&kpi=cssr&period_type=hour&at=2026-10-02T20:00
   ```

4. Ghép theo mã vùng và mốc giờ cho 00–23 giờ. Mỗi tổ hợp nguồn và KPI có 816 dòng tỉnh và 4.032 dòng phường. Đối chiếu tên vùng, KPI, đơn vị, chu kỳ, giá trị, trạng thái, lý do, phân loại, loại ngưỡng, hai số đếm cell, thời điểm cập nhật, mã và loại nguồn. Quy đổi null thành ô trống. `exported_at` chỉ có trong CSV nên không so với API. Phạm vi này không bao gồm mọi ngày hoặc mọi tổ hợp lọc của #40.
5. Trên giao diện chọn BE-SAMPLE, CSSR, cấp phường, mốc trên. Xem chú giải, trỏ vào Phú Lợi (25750), mở biểu đồ theo giờ. Đối chiếu nhãn, giá trị và trạng thái với bảng trên.

## Quy ước FR/NFR đã chốt

[Theo kết quả review của An](https://github.com/KatoPan625/n4-6-network-quality-map/pull/59#issuecomment-7977442847), [bảng liên kết yêu cầu](../backend/docs/test-plan.md) §11 dùng mã gốc làm quy ước chung. FR-04 là chú giải và dữ liệu thiếu, FR-05 là chi tiết, FR-06 là so sánh. Chỉ giữ NFR-01 đến NFR-05. Xếp hạng là phần bổ sung theo #19. Đức sẽ đồng bộ thiết kế Frontend trong #41 hoặc #46. Phạm vi rà soát này chưa kết luận nghiệm thu toàn hệ thống.
