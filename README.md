# Bếp Nhà — nền tảng quản lý kho thực phẩm

Đây là bước khởi tạo MVP cho đồ án: giao diện Angular responsive, API Node.js/Express và PostgreSQL. Phạm vi hiện có gồm xác thực, hồ sơ mục tiêu năng lượng và BMR/TDEE tham khảo, CRUD kho thực phẩm, đối chiếu dữ liệu dinh dưỡng, gợi ý AI theo slot bữa, lưu/xem thực đơn, nhập giọng nói và tra cứu/quét mã vạch. Khi nhập mới, backend chỉ tự liên kết hồ sơ dinh dưỡng nếu tìm được đúng một tên thực phẩm; lỗi hay không có kết quả tra cứu không chặn việc lưu kho. AI chỉ đề xuất lượng theo đúng đơn vị đang có trong kho; backend cộng lượng qua toàn bộ món, chặn phương án vượt kho và chỉ tính kcal khi thực phẩm đã đối chiếu dữ liệu cùng đơn vị g hoặc kg. Nếu còn nguyên liệu thiếu dữ liệu, hệ thống hiển thị riêng phần kcal đã tính và không đối chiếu gợi ý đó với mục tiêu. Kết quả vẫn là ước tính cần người dùng xác nhận, không phải số đo hay tư vấn y tế.

Service worker lưu vỏ giao diện đã tải để có thể mở lại giao diện cơ bản khi mất mạng. Kho thực phẩm dùng cache theo tài khoản cùng hàng đợi thêm/sửa/xóa localStorage và đồng bộ lại khi có mạng; yêu cầu thực đơn và tra cứu dinh dưỡng vẫn cần backend/PostgreSQL hoạt động. QR/camera, giọng nói và thao tác trên thiết bị thật cần trình duyệt hỗ trợ quyền camera/micro và vẫn đang cần xác minh thiết bị thêm.

## Yêu cầu môi trường

- Node.js 24.15 trở lên và npm (yêu cầu của Angular 22).
- PostgreSQL đang chạy và có database, ví dụ `pantry_pwa` (cấu hình phát triển hiện tại dùng PostgreSQL 18 ở cổng `5433`).

## Khởi tạo cơ sở dữ liệu

Chạy `backend/schema.sql`, sau đó chạy các migration theo thứ tự `20261123_001_nutrition_catalog_schema.sql`, `20261123_002_nutrition_catalog_backfill.sql` và `20261222_003_activity_factor_precision.sql` trong database. Với database mới, schema tạo bảng cơ bản rồi migration bổ sung catalog dinh dưỡng và độ chính xác hệ số vận động. Với database đã áp dụng migration trước đó, chạy lại migration vẫn cần dùng kiểm tra `ON_ERROR_STOP=1`. Nếu database đã có dữ liệu cũ, thực phẩm chưa thuộc tài khoản không xuất hiện trong kho người dùng và dữ liệu cũ vẫn được giữ.

Để đối chiếu kcal cho gợi ý thực đơn, đăng ký key miễn phí tại [DLPL API](https://api.dulieuphapluat.vn/tai-lieu/bo-du-lieu/nutrition-foods) và đặt `DLPL_API_KEY` trong `backend/.env`. Khi người dùng chọn một thực phẩm Việt Nam, backend tự xác minh kcal/100 g từ Bảng thành phần thực phẩm Việt Nam của Viện Dinh dưỡng Quốc gia qua DLPL API, rồi lưu bản ghi đã chọn trong database cục bộ.

## Chạy API

```powershell
cd backend
npm install
Copy-Item .env.example .env
```

Sửa `DATABASE_URL` và `AUTH_SECRET` trong `backend/.env` (đặt secret ngẫu nhiên dài ít nhất 32 ký tự; không chia sẻ hoặc đưa vào Git). Để bật gợi ý bữa ăn, cấu hình thêm `MOTAPIS_API_KEY`, giữ `MOTAPIS_BASE_URL=https://motapis.com/v1` và chọn `MOTAPIS_MODEL=gpt-6-sol`; để đối chiếu kcal Việt Nam, thêm `DLPL_API_KEY`. Các khóa chỉ được đặt ở backend, không đưa vào frontend hoặc Git. Sau đó chạy:

```powershell
npm run dev
```

API mặc định ở `http://localhost:4000`. Kiểm tra kết nối tại `http://localhost:4000/api/health`.

## Chạy giao diện

Mở terminal thứ hai:

```powershell
cd frontend
npm install
npm start
```

Angular CLI phục vụ giao diện tại `http://localhost:4200`. API mặc định dùng cùng hostname với giao diện trên cổng `4000`: mở `http://localhost:4200` sẽ gọi `http://localhost:4000/api`, còn mở qua IP LAN sẽ gọi IP đó ở cổng `4000`.

Để thử trên điện thoại cùng Wi-Fi, thêm origin frontend vào `FRONTEND_ORIGINS` trong `backend/.env`, phân tách bằng dấu phẩy, ví dụ `http://localhost:4200,http://127.0.0.1:4200,http://192.168.31.181:4200`. Địa chỉ IP LAN có thể đổi sau khi kết nối lại mạng; cần cập nhật biến này và bảo đảm Windows Firewall cho phép cổng `4000`.

Đăng ký và đăng nhập dùng tài khoản PostgreSQL; mật khẩu được băm ở backend. Phiên đăng nhập dùng bearer token có hạn 7 ngày, được lưu trong localStorage. Mỗi tài khoản chỉ truy cập được thực phẩm và thực đơn của mình. Sau khi đăng ký, người dùng có thể thiết lập mục tiêu calo hằng ngày; chiều cao, cân nặng, tuổi, tham số giới tính và hệ số vận động đều tùy chọn. Ứng dụng có công thức BMR/TDEE tham khảo để người dùng xác nhận mục tiêu, không khẳng định tư vấn y khoa. Chức năng quên mật khẩu chưa triển khai; quét mã, nhập giọng nói và tra cứu bao bì có trong ứng dụng nhưng cần xác minh thiết bị thật.

## API hiện có

- `POST /api/auth/register`: tạo tài khoản.
- `POST /api/auth/login`: đăng nhập và nhận bearer token.
- `GET /api/auth/me`: lấy thông tin tài khoản đang đăng nhập.
- `PATCH /api/auth/profile`: lưu mục tiêu calo, chiều cao/cân nặng và các trường công thức tùy chọn của tài khoản đang đăng nhập.
- `GET /api/inventory`: lấy thực phẩm của tài khoản, xếp theo hạn sử dụng gần nhất.
- `POST /api/inventory`: thêm thực phẩm của tài khoản.
- `PATCH /api/inventory/:id`: cập nhật thực phẩm thuộc tài khoản.
- `DELETE /api/inventory/:id`: xóa thực phẩm thuộc tài khoản.

Các API `/api/inventory` yêu cầu header `Authorization: Bearer <token>`. Các trường thực phẩm bắt buộc là `name`, `quantity` (không âm), `unit`; `expiry_date` có thể để trống.

`GET /api/foods?q=` yêu cầu đăng nhập và tìm thực phẩm Việt Nam từ DLPL. `POST /api/foods/:sourceId/select` xác minh bản ghi ở backend rồi lưu vào database. `POST /api/meal-plans/suggestions` gửi toàn bộ thực phẩm còn lượng và chưa hết hạn cho AI để tạo món/cách nấu; sau khi AI chọn nguyên liệu, backend chỉ tra bổ sung đúng tên cho các nguyên liệu đó. Backend chỉ nhận lượng theo đúng đơn vị kho, cộng lượng nguyên liệu trùng và chỉ tính kcal khi đơn vị là g hoặc kg cùng dữ liệu nguồn đã liên kết. `GET /api/meal-plans`, `POST /api/meal-plans` và `GET /api/meal-plans/:id` lần lượt xem danh sách, lưu và xem chi tiết thực đơn thuộc tài khoản; lưu thực đơn không tự trừ kho.
