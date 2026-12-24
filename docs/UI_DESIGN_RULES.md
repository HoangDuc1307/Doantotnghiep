# Quy tắc giao diện Bếp Nhà — bản thống nhất 2026-12-24

Rút ra từ bản frontend đang chạy sau phản hồi về thiếu đồng nhất. Đây là nguồn quy tắc cho các lượt sửa UI tiếp theo, không phải thư viện component mới.

- Hai việc chính có đường vào trực tiếp: **Bữa ăn** (`/`) và **Kho thực phẩm** (`/inventory`). **Mục tiêu** mở dialog. Dùng đúng các tên này ở mobile/desktop; không thêm tab chưa có chức năng.
- **Web desktop và mobile là hai cổng nghiệm thu ngang nhau.** Phải có ảnh/thao tác trên desktop1280/1440 và mobile360/390; kiểm tra thêm tablet768 và desktop hẹp840/900/1024. Không kết luận xong chỉ từ một nhóm màn hình.
- `frontend/src/styles.css` là nguồn duy nhất của token, reset và control dùng chung. `frontend/src/auth.css` chỉ chứa layout Auth và vị trí nút hiện mật khẩu; không khai báo lại `:root`, body/button/input/svg/focus toàn cục.
- Một font hệ thống theo thiết bị; body 15px, thông tin phụ 13px, label/button 14px, input 16px, tiêu đề trang 24px, tiêu đề vùng 18px. Dùng các biến `--font-*` đang có.
- Control tối thiểu 44px; nút dùng `.btn` + variant hiện có, trường dùng `.form-row`, nhóm chọn chế độ dùng `.choice-tabs`. Không tạo bộ nút/input riêng cho một màn.
- Nền trung tính, bề mặt trắng, viền mảnh, góc 6–8px. Xanh dành cho hành động/đang chọn; amber/đỏ dành cho trạng thái cần chú ý. Liên kết dinh dưỡng thông thường dùng chữ trung tính.
- Nhịp nội dung 8/16/24px; trên mobile không áp gap lớn đồng loạt cho search/filter/sort. Không thêm khẩu hiệu, lời chào, thẻ số liệu hoặc icon lặp khi chúng không giúp thao tác.
- Bữa ăn: chọn bữa và nút gợi ý trước; hạn dùng là thông tin hỗ trợ. Nếu kho chỉ còn mục hết hạn/hết lượng, đưa đường về Kho để xử lý, không bật nút rồi chờ API báo lỗi.
- Kho: header gọn với nút Thêm, tìm/sắp xếp và bộ lọc cùng một toolbar; danh sách mobile phải cho thấy ít nhất hai mục bình thường trong màn 360×640 khi có đủ dữ liệu.
- Kho desktop dùng bảng4cột (tên/lượng/hạn/thao tác), không có cột icon lặp; header và dòng dùng cùng grid. Tại840–1023 giảm padding ngang để không cắt nút; từ1024 giới hạn search520px và hiện nhãn sắp xếp. Trên mobile xếp dòng hai hàng, vẫn giữ header cho trợ năng qua CSS ẩn thị giác.
- Dialog dùng `.modal-window` → `form.modal-form` → `div.modal-body` cuộn riêng + `.modal-footer` không cuộn. Tất cả field và submit nằm trong cùng form. Backdrop đã padding16 nên modal không trừ thêm32px chiều rộng.
- Dialog Kho desktop từ1024 có chiều rộng tối đa720px; mobile dùng chiều rộng khả dụng, không áp chiều rộng desktop xuống điện thoại. Giữ kiểm tra chuột, Tab/Shift+Tab, Escape và trả focus trên web.
- Giữ tên nhập tự do, lựa chọn liên kết, nguồn/cảnh báo, partial/zero kcal và các trạng thái offline/đối chiếu. Không đơn giản hóa bằng cách giấu thông tin ảnh hưởng quyết định.
- Xác minh bằng thao tác/ảnh thật ở 360/768/1440, keyboard/focus, kiểm tra test/build. Điểm audit không thay thế phản hồi thẩm mỹ hoặc kiểm thử thiết bị thật.

Ảnh bản thống nhất ở `docs/screenshots/ui-redesign/unified-*.jpg`; các ảnh không có tiền tố này là lịch sử vòng trước. Ảnh dùng fixture QA, không phải dữ liệu người dùng.

Vòng kiểm tra web/mobile sau đó: ảnh `responsive-*.jpg`, số đo8viewport tại `responsive-matrix.json` trong cùng thư mục. Các ảnh unified giữ làm lịch sử, không thay bằng chứng responsive mới.
