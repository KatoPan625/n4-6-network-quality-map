# Phần việc của Đạt theo phân công tại #54

Tài liệu chuẩn bị cho [#54](https://github.com/KatoPan625/n4-6-network-quality-map/issues/54) và [#55](https://github.com/KatoPan625/n4-6-network-quality-map/issues/55).

Kịch bản dưới đây mô tả luồng sử dụng cần hoàn thiện. Trạng thái thực hiện và tích hợp của từng màn được theo dõi trong các issue liên quan.

**Kịch bản một ca giám sát chất lượng mạng 4G**

Người sử dụng là nhân viên kỹ thuật giám sát. Đầu ca, họ cần xác định vùng có chất lượng kém, xem diễn biến, đối chiếu trước và sau thời điểm nghi vấn rồi xuất số liệu để bàn giao.

Demo sử dụng nguồn SIM-4G-2026-10, cấp phường/xã TP.HCM và KPI CSSR. Toàn bộ số liệu là mô phỏng, không đại diện cho nhà mạng nào. Có thể dùng ngày 15/10/2026 làm ngày quan sát, sau đó chọn vùng từ kết quả thực tế của API.

| Bước | Thao tác của nhân viên | Thông tin cần đọc và kết quả mong đợi |
|---|---|---|
| 1. Xem vùng kém nhất | Chọn nguồn, CSSR, cấp phường và ngày 15/10. Mở bảng xếp hạng, chọn dòng đầu tiên để kiểm tra. | Xem thứ tự, giá trị, đơn vị, mức chất lượng, số giờ kém và cảnh báo thiếu dữ liệu. Nếu không có vùng mức Kém thì ghi đúng kết quả. Vùng thiếu dữ liệu không tự được coi là vùng có chất lượng kém nhất. |
| 2. Mở chi tiết | Bấm vào dòng để bản đồ phóng tới vùng, sau đó mở màn chi tiết. | Đọc diễn biến theo giờ, đơn vị, cách tính, ngưỡng, trạng thái và updated_at. Nhận biết trường hợp thiếu dữ liệu, dữ liệu một phần và không có lưu lượng. Xác định khung giờ cần theo dõi thêm. |
| 3. So sánh | Mở màn so sánh, giữ nguyên vùng, nguồn, KPI và chu kỳ. Ví dụ chọn A là ngày 14/10, B là ngày 15/10. | Đọc giá trị và trạng thái từng bên. Chênh lệch lấy từ delta = B − A. Với CSSR, chênh lệch âm thể hiện suy giảm về giá trị KPI. Nếu một bên thiếu giá trị, hiển thị lý do và để chênh lệch là “—”. |
| 4. Xuất CSV | Chọn cùng nguồn, vùng và KPI, chu kỳ ngày, khoảng 14–15/10. Tải CSV. | Kiểm tra tham số trong file, giá trị và trạng thái khớp dữ liệu đã xem. Giá trị thiếu để trống. Lưu file cùng ghi chú bàn giao về vùng và khung thời gian cần tiếp tục theo dõi. |

Các bước tương ứng [#51](https://github.com/KatoPan625/n4-6-network-quality-map/issues/51), [#41](https://github.com/KatoPan625/n4-6-network-quality-map/issues/41), [#50](https://github.com/KatoPan625/n4-6-network-quality-map/issues/50) và [#46](https://github.com/KatoPan625/n4-6-network-quality-map/issues/46). Cần thử toàn bộ luồng khi các màn đã tích hợp, lưu commit và bộ lọc thực tế làm minh chứng.

Kết thúc ca, nhân viên có danh sách vùng cần chú ý, diễn biến KPI, kết quả so sánh và file số liệu bàn giao. Ở ca tiếp theo, họ xem lại cùng vùng khi có dữ liệu mới để kiểm tra tình trạng có kéo dài hoặc cải thiện không. Với bản demo, thao tác này được minh họa bằng các mốc có sẵn trong nguồn mô phỏng.

KPI tổng hợp cấp phường chỉ hỗ trợ phát hiện vùng cần kiểm tra thêm. Mất số liệu có thể do thu thập hoặc truyền dữ liệu, chưa đủ để kết luận mất sóng. Khi kịch bản mô phỏng bão được nhóm chốt, có thể bổ sung bước xem danh sách mất số liệu và thời gian kéo dài.

**Nội dung chuyển vào phần hướng phát triển của #55**

Hệ thống hiện phục vụ giám sát KPI 4G tổng hợp theo vùng bằng dữ liệu mô phỏng. Chỉ số user_throughput hiện là **tốc độ tải xuống**, đơn vị Mbps. Bộ KPI chưa bao gồm tốc độ tải lên và độ trễ.

| Hướng phát triển | Giá trị sử dụng | Lý do để sau và điều kiện triển khai |
|---|---|---|
| So sánh chất lượng giữa các nhà mạng | Hỗ trợ đối chiếu chất lượng tại cùng khu vực, KPI và thời điểm. | Cần bổ sung mô hình nhà mạng, dữ liệu, tổng hợp, bộ lọc API và giao diện. Dữ liệu mô phỏng hiện tại chưa cho phép kết luận nhà mạng thực tế nào tốt hơn. Ưu tiên nghiên cứu khi có dữ liệu đo đủ để so sánh. |
| Vận hành dữ liệu cộng đồng và gửi phản ánh chất lượng | Bổ sung thông tin trải nghiệm người dùng, giúp nhận biết nơi có nhiều phản ánh. | Cần API ghi, máy chủ trên Internet, kiểm soát chất lượng và cơ chế bảo vệ dữ liệu người gửi. Phương án thiết kế đã được An trình bày tại #55, còn cần Vũ bổ sung phần chất lượng dữ liệu. |
| Bổ sung tốc độ tải lên và độ trễ | Có cơ sở xem xét các nhu cầu như livestream, họp trực tuyến và chơi game. | Phải có dữ liệu, cách đo, cách tổng hợp và tiêu chí đánh giá phù hợp. Tốc độ tải xuống hiện có chưa đủ để đánh giá toàn bộ các nhu cầu này. Dữ liệu cấp phường cũng chưa đủ chi tiết để cam kết chất lượng tại một địa điểm cụ thể. |
| Phân biệt nghẽn dịp lễ, Tết với sự cố | Hỗ trợ ưu tiên kiểm tra và giải thích diễn biến bất thường. | Bốn KPI hiện tại chưa đủ để xác định nguyên nhân. Cần thêm thông tin sự kiện, cảnh báo, trạng thái trạm hoặc bằng chứng vận hành và phương pháp đối chiếu. |
| Ứng dụng di động riêng | Thuận tiện cho người sử dụng điện thoại và các hoạt động đo tại hiện trường. | Khối lượng phát triển, kiểm thử và vận hành vượt phạm vi hiện tại. Nhóm cần chốt yêu cầu và nguồn lực trước khi triển khai. |

Theo [phương án An đã đăng](https://github.com/KatoPan625/n4-6-network-quality-map/issues/55#issuecomment-7977125838), dữ liệu cộng đồng sẽ có lớp hiển thị riêng. Đo thử khoảng 10 lần mỗi thành viên, nếu nhóm chốt, là bước khảo sát ban đầu. Cỡ mẫu này chưa đủ để xếp hạng nhà mạng.

Hai ý chỉ cân nhắc khi còn thời gian sau #41, #46 và #50 gồm giao diện web thích ứng màn hình điện thoại và thêm chiều xếp hạng “tốt nhất”. Cần mở issue riêng cho ý được nhóm chọn.

**Bình luận dự thảo cho #54**

Mình đã chuẩn bị kịch bản một ca giám sát cho nhân viên kỹ thuật, theo luồng xem vùng kém nhất → mở chi tiết → so sánh hai mốc → xuất CSV.

Kịch bản dùng SIM-4G-2026-10 để minh họa, giữ cùng nguồn, vùng, KPI và chu kỳ khi đối chiếu. Kết quả cần có vùng và khung giờ cần theo dõi, chênh lệch B − A, trạng thái thiếu dữ liệu và file bàn giao. Mất số liệu chưa đủ để kết luận mất sóng.

Mình cũng đã soạn phần hướng phát triển cho #55 theo mục 3, gồm so sánh nhà mạng, dữ liệu cộng đồng và phản ánh chất lượng, tải lên và độ trễ, phân biệt nguyên nhân sự cố và ứng dụng di động. Báo cáo sẽ ghi rõ tốc độ hiện tại là tốc độ tải xuống. Phần dữ liệu cộng đồng dẫn lại phương án An đã đăng.

Khi các màn #41, #46, #50 và #51 được tích hợp, nhóm chạy thử toàn bộ kịch bản và lưu minh chứng. Phần chọn hướng mở rộng và tham gia đo thử cần từng thành viên xác nhận.

