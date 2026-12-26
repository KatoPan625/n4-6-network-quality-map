# N4.6 — Bản đồ số hiển thị chất lượng mạng theo khu vực

Dự án học kỳ doanh nghiệp UTH – VNPT NET. Nhóm xây dựng bản đồ web hiển thị KPI chất lượng **mạng di động 4G**, tính ở cấp cell rồi tổng hợp lên tỉnh/thành và phường/xã, theo giờ và theo ngày. Người dùng là nhân viên kỹ thuật giám sát hệ thống. Bản đồ hỗ trợ lọc, xem chi tiết, xếp hạng vùng chất lượng kém, so sánh hai mốc thời gian và xuất CSV.

## Phạm vi đã chốt

| Mục | Nội dung |
| --- | --- |
| Loại mạng | Di động 4G (theo hướng dẫn của mentor VNPT NET); cột `rat` cho phép mở rộng 5G |
| KPI (4) | `cssr`, `service_drop_all`, `user_throughput` (Mbps, tải xuống), `traffic` (GB). Định nghĩa và căn cứ 3GPP TS 32.450 ở [docs/SCHEMA.md](docs/SCHEMA.md) |
| Tổng hợp | Cell → vùng: `Σ(KPI × traffic) / Σtraffic`; riêng `traffic` cộng tổng. Vùng thiếu một phần cell có trạng thái `partial` |
| Không gian | 34 tỉnh/thành sau sắp xếp 01/07/2025; chi tiết phường/xã cho TP.HCM (168 đơn vị). Không lưu, không hiển thị tọa độ trạm/cell |
| Thời gian | Theo giờ, 30 ngày (01–30/10/2026), giờ Việt Nam; cấp ngày tính từ giờ |
| Dữ liệu | Mô phỏng, luôn gắn nhãn `simulated` |
| Mức chất lượng | Tốt / trung bình / kém theo ngưỡng nhóm tự đề xuất (`team_proposed`, không phải ngưỡng chuẩn): `cssr` ≥98 / 95–98 / <95 %; `service_drop_all` ≤2 / >2–≤5 / >5 %; `user_throughput` ≥16 / 5–16 / <5 Mbps |
| Ranh giới | sapnhap.bando.com.vn (Bộ NN&MT), bản trích xuất `myleo198/sapnhap-bando-vn`, CC BY-NC 4.0 |

## Chạy toàn hệ thống trên máy

Cần: Docker Desktop (đang chạy), [uv](https://docs.astral.sh/uv/). Lệnh dưới đây cho PowerShell.

**1. Dựng toàn hệ thống** (lần đầu khoảng 5 phút; tải ranh giới khoảng 180 MB):

```powershell
cd backend
copy .env.example .env          # đổi DB_PASSWORD
powershell -ExecutionPolicy RemoteSigned -File scripts\setup_demo.ps1
```

Script dựng CSDL, nạp ngưỡng, ranh giới và dữ liệu mô phỏng `SIM-4G-2026-10`, rồi chạy API (cổng 8000) và bản đồ (cổng 8080) trong Docker. Chạy lại nhiều lần được. Muốn chạy từng bước, chạy API ngoài Docker hoặc nạp dữ liệu cho pytest: xem [backend/README.md](backend/README.md).

Mở bản đồ: http://localhost:8080. Kiểm tra API: http://localhost:8000/health/db trả `"status": "ok"`; tài liệu API ở http://localhost:8000/docs.

**2. Khi sửa mã Frontend** (cần Node.js 20.19+ hoặc 22.12+), chạy bản phát triển:

```powershell
cd ..\frontend
npm ci
npm run dev
```

Mở http://localhost:5173. Bản đồ lấy dữ liệu qua proxy `/api` sang cổng 8000.

**Thử nhanh:** chọn nguồn `SIM-4G-2026-10`, thời điểm 15/10/2026 20:00, cấp Phường/Xã: phường kém (đỏ) và vùng sự cố hiện trên bản đồ; bấm vào một phường để xem chuỗi KPI theo thời gian.

**Lỗi thường gặp**
- `docker compose` báo lỗi kết nối: Docker Desktop chưa chạy.
- Cổng 8000 bị chiếm: còn uvicorn hoặc container `n46-api` đang chạy. Dừng container bằng `docker compose --profile demo stop api` trong `backend/`.
- Cổng 8080 bị chiếm: tắt chương trình đang dùng cổng này rồi chạy lại script.
- Chạy lại `load_regions.py` thì khởi động lại Backend (ranh giới được giữ trong bộ nhớ).

**Dựng thêm một bản sao trên máy đã chạy dự án**

Hai bản sao dùng chung tên container, cổng và CSDL, nên mỗi lúc chỉ chạy được một bản. Nếu dựng thẳng, bản mới dùng lại CSDL cũ và mật khẩu mới trong `.env` không đăng nhập được. Trong `backend/` của bản sao mới, chạy các lệnh sau trong cùng một cửa sổ PowerShell:

```powershell
docker rm -f n46-frontend n46-api n46-postgis   # chỉ gỡ container, dữ liệu cũ vẫn còn trong volume
$env:COMPOSE_PROJECT_NAME = "n46moi"            # tạo CSDL riêng cho bản sao này
powershell -ExecutionPolicy RemoteSigned -File scripts\setup_demo.ps1
```

Mở cửa sổ PowerShell mới thì đặt lại biến này trước khi chạy `docker compose`. Quay về bản cũ: chạy lại lệnh `docker rm` ở trên, mở cửa sổ mới không đặt biến, rồi chạy `docker compose --profile demo up -d --build --wait` trong `backend/` của bản cũ.

Kiểm thử Backend (pytest, Bruno, đo thời gian phản hồi): [backend/README.md](backend/README.md).

## Nhóm

| Thành viên | Vai trò |
| --- | --- |
| Đạt | Trưởng nhóm; yêu cầu, schema CSDL, liên lạc mentor |
| An (`KatoPan625`) | Backend & API |
| Đức | Frontend bản đồ |
| Vũ | Dữ liệu mô phỏng, kiểm thử (Data/QA) |

## Cấu trúc repo

| Thư mục | Nội dung |
| --- | --- |
| `backend/` | FastAPI + PostgreSQL 17/PostGIS 3.5.2. Hướng dẫn chạy: [backend/README.md](backend/README.md); hợp đồng API: [backend/docs/api-contract.md](backend/docs/api-contract.md) |
| `db/` | SQL schema chính thức, ngưỡng chất lượng và script refresh materialized view |
| `docs/` | [Thiết kế giải pháp](docs/DESIGN.md), [thiết kế CSDL](docs/SCHEMA.md), [kịch bản ca giám sát](docs/KICH_BAN_GIAM_SAT.md), mẫu báo cáo dùng chung |
| `frontend/` | Bản đồ web tương tác: hiển thị KPI theo tỉnh/phường, bộ lọc, chú giải, màn hình chi tiết, bảng xếp hạng, so sánh hai mốc, xuất CSV. Hướng dẫn: [frontend/README.md](frontend/README.md) |
| `backend/scripts/` | Nạp ranh giới, sinh dữ liệu mô phỏng `SIM-4G-2026-10` (`generate_simulation.py`) và kiểm tra dữ liệu (`qa_simulation.py`) |

Quy trình nhận việc, mở PR và kiểm tra: [CONTRIBUTING.md](CONTRIBUTING.md).

## Bảo mật dữ liệu

Repo công khai để mentor theo dõi tiến độ. Không commit `.env`, mật khẩu, token, tọa độ trạm hay dữ liệu thuê bao. API và bản đồ chỉ dùng số liệu tổng hợp theo tỉnh/phường. Ranh giới hành chính dùng giấy phép CC BY-NC 4.0: chỉ dùng phi thương mại, bản đồ có ghi nguồn.
