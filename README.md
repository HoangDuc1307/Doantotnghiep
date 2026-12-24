# Bếp Nhà — nền tảng quản lý kho thực phẩm

Đây là MVP cho đồ án: giao diện Angular responsive, API Node.js/Express và PostgreSQL. Phạm vi hiện có gồm xác thực, hồ sơ mục tiêu năng lượng và BMR/TDEE tham khảo, CRUD kho thực phẩm, đối chiếu dữ liệu dinh dưỡng, gợi ý AI theo slot bữa, lưu/xem thực đơn, nhập giọng nói và tra cứu/quét mã vạch. Backend chỉ tự liên kết khi tên hoặc alias an toàn khớp duy nhất hồ sơ đủ metadata, đã kiểm chứng và không cần xác nhận; tên mơ hồ và hồ sơ tham chiếu cần người dùng chọn. Lỗi hay không có kết quả tra cứu không chặn lưu kho. AI đề xuất lượng theo đúng đơn vị kho; backend cộng lượng qua các món và chặn vượt kho. Kcal chỉ tính từ hồ sơ phù hợp đã liên kết và lượng đổi được sang gram có căn cứ; thiếu dữ liệu thì không so sánh với mục tiêu hoặc lưu thành thực đơn đã xác minh đầy đủ. Kết quả là ước tính cần người dùng xác nhận, không phải số đo hay tư vấn y tế.

Service worker lưu vỏ giao diện đã tải để có thể mở lại giao diện cơ bản khi mất mạng. Kho thực phẩm dùng cache theo tài khoản cùng hàng đợi thêm/sửa/xóa localStorage và đồng bộ lại khi có mạng; yêu cầu thực đơn và tra cứu dinh dưỡng vẫn cần backend/PostgreSQL hoạt động. QR/camera, giọng nói và thao tác trên thiết bị thật cần trình duyệt hỗ trợ quyền camera/micro và vẫn đang cần xác minh thiết bị thêm.

Hàng đợi offline được giữ khi đăng xuất để chủ tài khoản đăng nhập lại xử lý; dữ liệu chưa đồng bộ vẫn còn trên thiết bị, cần lưu ý trên máy chung. Thao tác kho yêu cầu trình duyệt hỗ trợ Web Locks. Khi mất phản hồi sau yêu cầu ghi, ứng dụng giữ trạng thái cần đối chiếu và không tự gửi lại: tải kho máy chủ, xác nhận thao tác đã áp dụng hoặc chủ động thử lại. Ứng dụng chặn lưu lặp khi thao tác tương ứng chưa được đối chiếu. Hàng đợi hỗ trợ phục hồi cache bị ghi gián đoạn nhưng chưa bảo đảm transaction nguyên tử, chống trùng phía server hoặc xử lý xung đột giữa nhiều thiết bị. Dữ liệu hàng đợi cũ không có chủ sở hữu không được tự nhập vào tài khoản.

API giới hạn đăng nhập/đăng ký chung 10 yêu cầu/15 phút/IP; gợi ý AI 10 yêu cầu/phút/tài khoản; tra cứu nutrition và foods chung 60 yêu cầu/phút/tài khoản. Vượt ngưỡng trả 429 kèm `Retry-After`. Bộ đếm nằm trong RAM, được đặt lại khi restart và chỉ phù hợp backend một tiến trình. Trước khi chạy nhiều instance hoặc đặt sau reverse proxy cần thiết kế bộ đếm dùng chung và cấu hình proxy đáng tin cậy; hiện không tin `X-Forwarded-For` do client tự gửi.

## Chuẩn hóa nguyên liệu

- Tên kho người dùng nhập được giữ nguyên. Alias đồng nghĩa dùng để tìm hồ sơ, không biến ba chỉ thành nạc, cơm chín thành gạo sống hoặc cá rô thành rô phi. Các tên rộng như “thịt heo”, “trứng”, “dầu ăn” chỉ gợi ý lựa chọn.
- `POST/PATCH /api/inventory` nhận thêm `nutrition_link_mode`: `auto` (mặc định, chỉ khớp an toàn), `selected` (gửi `food_id` cùng `nutrition_outcome_id` đã xác nhận và thuộc tài khoản) hoặc `none` (không liên kết). Backend lưu bằng chứng xác nhận theo từng item trong metadata outcome hiện có; sửa số lượng giữ lựa chọn hợp lệ. Chọn hồ sơ không tự nâng độ tin cậy nguồn. Luồng gợi ý không âm thầm gắn lại item đã bỏ liên kết.
- Metadata trả về cho biết nguồn, trạng thái và `nutrition_link_status`. Liên kết cũ không phù hợp vẫn được giữ trong DB nhưng không dùng như kcal đã xác minh; người dùng có thể chọn lại hoặc bỏ liên kết. Snapshot thực đơn đã lưu không bị tính lại.
- Catalog V2 có **164 mã nguồn thực tế**, còn trang giới thiệu FAO ghi 162. Đây là metadata nhận diện, **không phải 164 hồ sơ kcal đã kiểm chứng**: ENERGY gốc có mô tả đơn vị mâu thuẫn nên giữ riêng và để kcal null. Kết quả `catalogCandidates` chỉ để tham khảo, không dùng source ID thay UUID hồ sơ để xác nhận/lưu.
- 23 bộ hệ số quả/củ/bát/bó/ml cũ thiếu dẫn nguồn từng quy tắc được cách ly. Đơn vị khối lượng chuẩn còn hoạt động; quy đổi gia đình chỉ bật khi có hệ số và nguồn phù hợp. Không mặc định chất lỏng là nước, không đổi sống/chín theo hệ số đoán.
- Xem [kiểm kê nguồn V2](docs/NUTRITION_CATALOG_V2_AUDIT.md). DLPL vẫn chỉ tra cứu theo nhu cầu qua endpoint hiện có, không crawl hàng loạt.

Importer mặc định chỉ dry-run. V1 vẫn giữ fixture đúng 28 dòng; báo cáo import cũng loại 19 dòng SMILING V1 có cờ năng lượng chưa rõ đơn vị. Chỉ ghi catalog sau khi đã xem chênh lệch, backup và được duyệt:

```powershell
cd backend
npm run import:nutrition-reference -- --catalog-v2 --dry-run
# --apply ghi các dòng đủ điều kiện; --rollback thử transaction rồi rollback.
# Không chạy --apply trên DB đang dùng khi chưa được duyệt.
```

## Kiểm thử

Trong `frontend`, chạy `npm test` cho regression offline/UI và `npm run build` để kiểm tra production build. Trong `backend`, chạy `npm test`; hai test PostgreSQL được bỏ qua mặc định. Để chạy cả fixture DB cục bộ trong transaction và rollback:

```powershell
cd backend
$env:RUN_DB_INTEGRATION_TESTS = '1'
node --env-file=.env --test
Remove-Item Env:RUN_DB_INTEGRATION_TESTS
```

Có thể đặt `TEST_DATABASE_URL` để chọn database thử nghiệm riêng. Test HTTP mock xác minh contract và phân quyền ở tầng API, không thay thế kiểm tra SQL trên DB thật hoặc thử camera/micro trên điện thoại.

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

`POST /api/nutrition/resolve` và `POST /api/nutrition/confirm` yêu cầu đăng nhập để đối chiếu và xác nhận thực phẩm. Khi resolve, `externalLookupStatus` cho biết nguồn ngoài chưa được tra cứu (`not_requested`), có kết quả (`matched`), không có kết quả (`no_match`) hoặc quá trình tra cứu không khả dụng (`unavailable`, gồm lỗi nguồn, thiếu cấu hình hoặc lỗi lưu cache). Trạng thái `status` vẫn mô tả kết quả đối chiếu cục bộ; giao diện quét hiện chỉ tra catalog cục bộ.
