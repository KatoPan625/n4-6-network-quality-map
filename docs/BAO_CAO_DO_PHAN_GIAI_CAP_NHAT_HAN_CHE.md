# Báo cáo độ phân giải, tính cập nhật và hạn chế của bản đồ

**Nhóm 07 – Đề tài N4.6**  
**Người thực hiện:** Trần Như Đạt  
**Trạng thái:** Bản dự thảo gửi review cho issue #55  
**Phiên bản đối chiếu:** main tại commit [6235d54](https://github.com/KatoPan625/n4-6-network-quality-map/commit/6235d54fbbad5d634c08cb6c9dc450066e4ea367).

## 1. Phạm vi báo cáo

Hệ thống hỗ trợ nhân viên kỹ thuật xem và đối chiếu chất lượng mạng 4G theo vùng hành chính. Báo cáo này trình bày mức chi tiết của bản đồ, cách cập nhật số liệu, các hạn chế khi sử dụng và hướng phát triển. Nội dung được đối chiếu với tài liệu và mã nguồn của dự án; các số lượng dưới đây mô tả bộ dữ liệu đã thiết kế, không phải kết quả đo mạng thực tế hoặc lần kiểm thử mới.

Bộ dữ liệu chính là SIM-4G-2026-10, phiên bản sim-4g-v1.1, gồm 996 cell mô phỏng, 4 KPI và 720 mốc giờ. Quy mô dự kiến là 2.868.480 bản ghi. BE-SAMPLE là nguồn kiểm thử riêng, không gộp vào quy mô này. [Nguồn: phương pháp mô phỏng, mục 1–2](https://github.com/KatoPan625/n4-6-network-quality-map/blob/6235d54fbbad5d634c08cb6c9dc450066e4ea367/backend/docs/data-simulation.md#1-mục-đích-và-phạm-vi).

## 2. Độ phân giải không gian và thời gian

### 2.1. Độ phân giải không gian

Bản đồ hiển thị 34 tỉnh/thành và 168 phường/xã TP.HCM. Đối với các tỉnh/thành khác, hệ thống hiện chỉ có dữ liệu hiển thị ở cấp tỉnh. Đây là phạm vi dữ liệu của dự án; không có nghĩa tất cả phường/xã trên toàn quốc đều đã được mô hình hóa. Script nạp ranh giới kiểm tra số lượng kỳ vọng là 34 tỉnh và 168 phường. [Nguồn: load_regions.py](https://github.com/KatoPan625/n4-6-network-quality-map/blob/6235d54fbbad5d634c08cb6c9dc450066e4ea367/backend/scripts/load_regions.py#L1-L62).

Các KPI được tổng hợp theo tập cell gán cho từng vùng. Vì vậy, màu của một phường hoặc tỉnh cho biết giá trị tổng hợp của vùng đó, chưa đủ để đánh giá tại một căn nhà, tuyến đường hoặc địa điểm cụ thể. Giá trị tổng hợp cũng có thể làm mờ khác biệt giữa các cell trong cùng vùng. Bộ mô phỏng không chứa tọa độ trạm/cell để kiểm chứng chi tiết tại từng vị trí. [Nguồn: phương pháp mô phỏng, mục 3 và 9](https://github.com/KatoPan625/n4-6-network-quality-map/blob/6235d54fbbad5d634c08cb6c9dc450066e4ea367/backend/docs/data-simulation.md#3-phân-bổ-cell-và-hồ-sơ-chất-lượng).

### 2.2. Độ phân giải thời gian

Dữ liệu đầu vào được sinh theo giờ; hệ thống cho phép xem theo giờ hoặc theo ngày. Bộ SIM-4G-2026-10 có khoảng dữ liệu từ 00:00 ngày 01/10/2026 đến trước 00:00 ngày 31/10/2026 theo giờ Việt Nam, tương ứng 30 ngày và 720 giờ. Ngày cuối có dữ liệu là 30/10/2026. Mốc kết thúc nguồn không được tính vào khoảng dữ liệu. [Nguồn: phương pháp mô phỏng, mục 1.1](https://github.com/KatoPan625/n4-6-network-quality-map/blob/6235d54fbbad5d634c08cb6c9dc450066e4ea367/backend/docs/data-simulation.md#11-quy-mô).

Ở chế độ ngày, ba KPI chất lượng được tính lại từ dữ liệu cell-giờ theo trọng số Traffic hợp lệ; Traffic được cộng tổng. Giá trị ngày không phải trung bình cộng đơn giản của 24 giá trị KPI vùng theo giờ. Trạng thái đầy đủ hay một phần dựa trên số cell-giờ báo cáo so với số cell-giờ kỳ vọng. Việc xem theo giờ giúp nhận biết diễn biến trong ngày, nhưng không thể hiện được biến động dưới một giờ. [Nguồn: quy tắc tổng hợp, mục 5](https://github.com/KatoPan625/n4-6-network-quality-map/blob/6235d54fbbad5d634c08cb6c9dc450066e4ea367/docs/SCHEMA.md#L274-L314).

### 2.3. Ảnh hưởng của đơn giản hóa ranh giới

API ranh giới dùng ST_SimplifyPreserveTopology với tham số simplify mặc định 0.001 độ; API cho phép giá trị từ 0 đến 0.01 độ. GeoJSON được xuất với độ chính xác tọa độ 5 chữ số thập phân. Cách làm này giảm độ chi tiết hình học để phục vụ hiển thị. Sai số thực tế của đường biên chưa được đo trong báo cáo này; tham số 0.001 độ không phải cam kết sai số cố định theo mét. [Nguồn: API ranh giới](https://github.com/KatoPan625/n4-6-network-quality-map/blob/6235d54fbbad5d634c08cb6c9dc450066e4ea367/backend/app/main.py#L85-L122).

Đường biên hiển thị vì thế có thể khác dữ liệu gốc ở các đoạn nhỏ hoặc nhiều khúc uốn. Không dùng lớp bản đồ này cho đo đạc địa chính hay xác định chính xác một điểm nằm ở phía nào của ranh giới. Trong luồng KPI hiện tại, việc gán cell vào vùng dựa trên quan hệ mã vùng trong CSDL; đơn giản hóa hình học ở API không tự thay đổi tập cell được dùng để tổng hợp. [Nguồn: schema, phần tổng hợp vùng](https://github.com/KatoPan625/n4-6-network-quality-map/blob/6235d54fbbad5d634c08cb6c9dc450066e4ea367/db/N4.6_Database_Schema.sql#L417-L462).

## 3. Tính cập nhật của bản đồ

### 3.1. Phân biệt thời gian dữ liệu với thời gian cập nhật

Mốc giờ/ngày đang xem là thời gian mà giá trị KPI mô tả. Trường updated_at phản ánh mốc cập nhật mới nhất của các bản ghi KPI và Traffic liên quan trong phép tổng hợp. SQL lấy MAX/GREATEST từ updated_at của dữ liệu đầu vào, sau đó đưa mốc này vào kết quả vùng. [Nguồn: SQL theo giờ](https://github.com/KatoPan625/n4-6-network-quality-map/blob/6235d54fbbad5d634c08cb6c9dc450066e4ea367/db/N4.6_Database_Schema.sql#L464-L551) và [SQL theo ngày](https://github.com/KatoPan625/n4-6-network-quality-map/blob/6235d54fbbad5d634c08cb6c9dc450066e4ea367/db/N4.6_Database_Schema.sql#L631-L730).

Do đó, dữ liệu mô tả ngày 15/10 có thể có updated_at ở ngày nạp hoặc chỉnh sửa sau đó. updated_at không thể hiện thời điểm người dùng mở bản đồ, thời điểm xuất file CSV hay thời điểm hoàn thành lần refresh gần nhất. Chỉ refresh hoặc thay ngưỡng không nhất thiết làm updated_at đổi. Cần đọc mốc này cùng nguồn dữ liệu, mốc quan sát và trạng thái thiếu dữ liệu. [Nguồn: SCHEMA, mục 6](https://github.com/KatoPan625/n4-6-network-quality-map/blob/6235d54fbbad5d634c08cb6c9dc450066e4ea367/docs/SCHEMA.md#6-view-và-materialized-view).

### 3.2. Quy trình nạp và làm mới số liệu

Quy trình dựng demo thực hiện theo các bước sau.

1. Khởi động CSDL, nạp ngưỡng team_proposed và ranh giới hành chính.
2. Nạp BE-SAMPLE nếu cần các ca kiểm thử, sau đó nạp bộ mô phỏng chính.
3. Chương trình sinh dữ liệu ghi metadata nguồn, tạo dữ liệu theo cell-giờ, nạp bằng COPY/UPSERT và kiểm tra số bản ghi.
4. Sau khi giao dịch nạp dữ liệu đã commit, làm mới hai bảng tổng hợp lưu sẵn (materialized view) theo giờ và ngày, rồi chạy ANALYZE.
5. Khởi động lại API khi ranh giới thay đổi để xóa cache ranh giới; khởi chạy bản đồ và kiểm tra dữ liệu.

Các bước dựng được thể hiện trong [setup_demo.ps1](https://github.com/KatoPan625/n4-6-network-quality-map/blob/6235d54fbbad5d634c08cb6c9dc450066e4ea367/backend/scripts/setup_demo.ps1#L17-L32). Thứ tự commit rồi refresh nằm trong [generate_simulation.py](https://github.com/KatoPan625/n4-6-network-quality-map/blob/6235d54fbbad5d634c08cb6c9dc450066e4ea367/backend/scripts/generate_simulation.py#L463-L604). Hai lệnh REFRESH và ANALYZE được tập trung trong [script SQL làm mới](https://github.com/KatoPan625/n4-6-network-quality-map/blob/6235d54fbbad5d634c08cb6c9dc450066e4ea367/db/N4.6_Refresh_Materialized_Views.sql).

### 3.3. Giới hạn về tính cập nhật

Materialized view không tự cập nhật khi bảng gốc thay đổi. Nếu đã sửa dữ liệu nhưng chưa refresh, API có thể vẫn trả kết quả tổng hợp cũ. Ranh giới còn được cache trong bộ nhớ API, nên làm mới bảng tổng hợp không thay cho việc xóa cache ranh giới. [Nguồn: SCHEMA, mục 6](https://github.com/KatoPan625/n4-6-network-quality-map/blob/6235d54fbbad5d634c08cb6c9dc450066e4ea367/docs/SCHEMA.md#6-view-và-materialized-view) và [cache ranh giới](https://github.com/KatoPan625/n4-6-network-quality-map/blob/6235d54fbbad5d634c08cb6c9dc450066e4ea367/backend/app/main.py#L81-L99).

Bản demo hiện dùng dữ liệu nạp theo lô. Có mốc dữ liệu theo giờ không đồng nghĩa hệ thống thu thập hoặc tự làm mới mỗi giờ. Quy trình hiện chưa cung cấp chỉ tiêu đo độ trễ từ khi có số đo ngoài thực tế đến khi số liệu xuất hiện trên bản đồ. Script refresh đang dùng chế độ thông thường, không dùng CONCURRENTLY; cần sắp xếp thời điểm nạp và refresh trước khi demo. [Nguồn: script refresh, ghi chú vận hành](https://github.com/KatoPan625/n4-6-network-quality-map/blob/6235d54fbbad5d634c08cb6c9dc450066e4ea367/db/N4.6_Refresh_Materialized_Views.sql#L1-L11).

## 4. Hạn chế và cách diễn giải kết quả

| Nội dung | Hạn chế và ảnh hưởng |
|---|---|
| Nguồn dữ liệu | Dữ liệu do chương trình sinh để kiểm thử và trình diễn. Không dùng kết quả để xếp hạng nhà mạng thật hoặc cam kết chất lượng tại một địa điểm. |
| Ngưỡng chất lượng | Các mức tốt/trung bình/kém mang nhãn team_proposed, do nhóm đề xuất; không xem là ngưỡng chính thức của VNPT. |
| Phạm vi không gian | Cấp phường/xã mới có TP.HCM. Dữ liệu tổng hợp theo vùng chưa cho biết chất lượng tại từng vị trí; ranh giới hiển thị đã được đơn giản hóa. |
| Bộ KPI | user_throughput hiện là tốc độ tải xuống, đơn vị Mbps. Chưa có tốc độ tải lên và độ trễ để đánh giá đầy đủ livestream, họp trực tuyến hoặc chơi game. |
| Dữ liệu thiếu và lưu lượng bằng 0 | missing, partial và no_positive_traffic có ý nghĩa khác nhau. Giá trị thiếu không được coi là 0; mất số liệu chưa đủ để kết luận mất sóng hoặc mất điện trạm. |
| Xác định nguyên nhân | Bốn KPI chưa đủ để phân biệt nghẽn do sự kiện, lỗi thu thập, lỗi thiết bị hay sự cố mạng. Cần thêm dữ liệu vận hành và kiểm chứng. |
| Giấy phép ranh giới | Repo ghi nguồn ranh giới sử dụng CC BY-NC 4.0 và yêu cầu attribution, giới hạn phi thương mại. Khi tái sử dụng phải đối chiếu giấy phép tại nguồn và phạm vi được phép; báo cáo này chưa thẩm định độc lập quyền sử dụng dữ liệu. |

Các hạn chế về mô phỏng và ngưỡng được ghi ở [phương pháp dữ liệu, mục 9](https://github.com/KatoPan625/n4-6-network-quality-map/blob/6235d54fbbad5d634c08cb6c9dc450066e4ea367/backend/docs/data-simulation.md#9-giới-hạn-và-giả-định). Tên KPI Downlink và nguồn ranh giới được ghi tại [SCHEMA, mục 4](https://github.com/KatoPan625/n4-6-network-quality-map/blob/6235d54fbbad5d634c08cb6c9dc450066e4ea367/docs/SCHEMA.md#L71-L182). Quy tắc trạng thái nằm ở [SCHEMA, mục 5.3](https://github.com/KatoPan625/n4-6-network-quality-map/blob/6235d54fbbad5d634c08cb6c9dc450066e4ea367/docs/SCHEMA.md#53-độ-phủ-và-trạng-thái-vùng). Giới hạn diễn giải mất số liệu được nhóm nêu tại [#54](https://github.com/KatoPan625/n4-6-network-quality-map/issues/54).

## 5. Hướng phát triển

Các nội dung dưới đây là hướng nghiên cứu hoặc phần đề xuất, chưa được tính là chức năng đã bàn giao trong tài liệu này. Phần này kế thừa [kịch bản và hướng phát triển đã merge ở PR #63](https://github.com/KatoPan625/n4-6-network-quality-map/blob/6235d54fbbad5d634c08cb6c9dc450066e4ea367/docs/KICH_BAN_GIAM_SAT.md) và [thảo luận #54](https://github.com/KatoPan625/n4-6-network-quality-map/issues/54).

### 5.1. Dữ liệu đo thực tế và so sánh nhà mạng

Khi có dữ liệu đo đủ chất lượng, nhóm có thể bổ sung mô hình nhà mạng, bộ lọc và lớp so sánh theo cùng khu vực, chỉ số và thời điểm. Trước đó cần thống nhất cách đo, quy mô mẫu và điều kiện so sánh. Một vài số đo thử của thành viên chỉ có giá trị khảo sát ban đầu, chưa đủ để kết luận nhà mạng nào tốt hơn.

### 5.2. Phương án dữ liệu cộng đồng

Phương án của An đề xuất lưu số đo cộng đồng ở bảng và lớp hiển thị riêng, không trộn với KPI theo cell. Các số đo trải nghiệm chịu ảnh hưởng của thiết bị, vị trí và thời điểm, trong khi KPI hiện tại được tổng hợp theo trọng số lưu lượng. Phần triển khai cần API ghi, máy chủ có HTTPS, kiểm tra dữ liệu bất thường, hạn chế gửi lặp và hiển thị số mẫu. Ngưỡng 30 giá trị theo máy và ngày trong 30 ngày là đề xuất ban đầu, cần đánh giá lại bằng dữ liệu thử. [Nguồn: phương án An ở #55](https://github.com/KatoPan625/n4-6-network-quality-map/issues/55#issuecomment-7977125838).

Trước khi thu thập ngoài nhóm, cần chốt người quản lý dữ liệu, mục đích sử dụng, thông báo xin đồng ý, thời gian lưu và cách rút lại đồng ý hoặc yêu cầu xóa. Cơ chế xử lý vị trí trên điện thoại, mã ngẫu nhiên theo ngày và IP tạm thời còn cần đánh giá. Chưa đủ cơ sở để khẳng định dữ liệu đã được khử nhận dạng hoàn toàn. Phần rà soát pháp lý của An mới là đầu vào cần đối chiếu với nguồn chính thức; báo cáo này chưa dùng các số điều hoặc kết luận pháp lý đó làm căn cứ đã xác minh. [Nguồn: phần bổ sung của An](https://github.com/KatoPan625/n4-6-network-quality-map/issues/55#issuecomment-8108078591).

Chức năng gửi phản ánh chất lượng cho nhà mạng cũng thuộc hướng phát triển. Ngoài API ghi, cần xác định nơi tiếp nhận, cách xử lý phản ánh và phạm vi dữ liệu được chuyển đi; hiện chưa được coi là chức năng đã triển khai.

### 5.3. Bổ sung chỉ số và thông tin vận hành

Tốc độ tải lên và độ trễ giúp xem xét thêm nhu cầu sử dụng thực tế, nhưng cần dữ liệu, phương pháp tổng hợp và ngưỡng phù hợp. Để giải thích nguyên nhân suy giảm, cần kết hợp các KPI với thông tin sự kiện, cảnh báo và tình trạng vận hành. Mở rộng ứng dụng di động riêng hoặc xếp hạng vùng tốt nhất cần được chốt thành đầu việc riêng theo nguồn lực của nhóm. [Nguồn: hướng phát triển đã thống nhất để xem xét](https://github.com/KatoPan625/n4-6-network-quality-map/blob/6235d54fbbad5d634c08cb6c9dc450066e4ea367/docs/KICH_BAN_GIAM_SAT.md#nội-dung-chuyển-vào-phần-hướng-phát-triển-của-55).

## 6. Phạm vi đã đối chiếu và phần cần bổ sung

Bản thảo đã trình bày đủ bốn nội dung của #55 gồm độ phân giải, tính cập nhật, hạn chế và hướng phát triển. Dẫn chứng kỹ thuật trỏ tới commit đã nêu đầu báo cáo để người review kiểm tra lại.

Lần soạn này chỉ đối chiếu tài liệu và code, chưa chạy lại CSDL, chưa đo sai lệch hình học và chưa đo độ trễ cập nhật. Những nội dung đó không được trình bày thành kết quả kiểm thử đã đạt. Phương án dữ liệu cộng đồng và phần pháp lý tiếp tục cần nhóm rà soát trước khi triển khai. Issue #55 giữ mở đến khi An review và xác nhận nội dung.


