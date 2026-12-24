# Bếp Nhà — Kế hoạch thay đổi giao diện hướng người dùng

> **Execution note (Bếp Nhà):** Team Lead điều phối theo `AGENTS.md` + `docs/AGENT_TASKS.md` (chưa tìm thấy RUNBOOK trong cây file hiện tại). Tối đa 2 sub-agent; QA+Reviewer bắt buộc; model theo ma trận 4.4 khi runtime có hỗ trợ. Không dùng handoff Superpowers mặc định.

**Goal:** Giúp người dùng biết nhà còn gì, thứ gì cần dùng trước và chọn được bữa ăn phù hợp qua giao diện rõ ràng, có bản sắc Bếp Nhà.

**Architecture:** Tái tổ chức template và CSS trên component Angular hiện có. Chỉ sửa TypeScript cho lọc hạn dùng, truyền trạng thái điều hướng và nhãn dữ liệu; giữ API, xác thực, tính kcal và lưu trữ offline hiện tại.

**Tech Stack:** Angular 22, TypeScript, CSS, Express/PostgreSQL hiện có; không thêm dependency.

**Spec/Context:** `AGENTS.md`, mốc 2026-12-24 đầu `PROGRESS.md`, `README.md`, `docs/AGENT_TASKS.md`, các template app/dashboard/inventory/profile/auth và `frontend/src/styles.css`.

**Trạng thái 2026-12-24:** Người dùng đã yêu cầu bắt đầu triển khai. Đã tích hợp frontend, QA/review độc lập và browser smoke; bản chạy thật cùng ảnh dưới đây là kết quả để người dùng nhận xét visual. Không tạo vòng duyệt mockup riêng sau khi người dùng đã yêu cầu thực hiện. Ghi nhận localhost không chạy ở lượt lập kế hoạch là lịch sử, không còn mô tả trạng thái hiện tại.

**Phản hồi và vòng thống nhất tiếp theo:** Người dùng chưa hài lòng tính đồng nhất/khả năng dùng, chọn ưu tiên Kho và Bữa ăn ngang nhau. Đã sửa lại nguồn control chung, hierarchy và hình học form; quy tắc đang áp dụng tại `docs/UI_DESIGN_RULES.md`, bằng chứng mới trong PROGRESS và `unified-*.jpg`. Các mô tả font/bố cục vòng đầu bên dưới là lịch sử kế hoạch; không áp lại khi trái quy tắc mới. Đánh giá thẩm mỹ vẫn chờ người dùng.

**Yêu cầu web và mobile ngang nhau, hoàn tất lượt tiếp tục 2026-12-25:** Đã sửa bảng/toolbar/dialog desktop riêng và kiểm tra lại mobile. Bằng chứng responsive-*.jpg và responsive-matrix.json thay cho việc chỉ dùng ảnh360; chi tiết giới hạn/test trong PROGRESS đầu file. Không đổi công nghệ hoặc contract nghiệp vụ.

## Kết quả triển khai — 2026-12-24

- Khung sáng trung tính, sidebar nhẹ; Tổng quan ưu tiên hạn dùng và gom chọn bữa/CTA; Kho có bộ lọc và ngày lịch dùng chung, sắp hạn gần nhất, nhãn nguồn trung thực; form dinh dưỡng và BMR/TDEE mở theo nhu cầu. Auth có lỗi trường và lỗi form, giữ input khi lỗi; lịch sử hiển thị nhiều slot và lỗi chi tiết.
- Test cuối: frontend `npm.cmd test` 65/65 pass, 0 fail/skip; `npm.cmd run build` exit 0, bundle `main-FRE5ZP5Z.js`, `styles-TIZYMB37.css`, 2026-12-24T14:38:17Z. `git diff --check` đạt, chỉ cảnh báo LF/CRLF. Backend không đổi nên không chạy lại suite backend trong đợt UI.
- Browser tìm thấy lỗi render khi parent gọi bộ lọc qua ViewChild: thêm `markForCheck`, regression RED → GREEN; mở lại cùng bộ lọc sau tìm kiếm đã được kiểm tra. Audit phát hiện tên đọc nút số lượng không khớp text: dùng cùng DecimalPipe và khoảng trắng rõ; audit chạy lại không còn finding.
- Browser local: đăng ký/khôi phục phiên; thêm thực phẩm không mở dinh dưỡng; mục tiêu nhập tay trước, details ước tính mở được; Escape đóng và trả focus; radio bữa tối đổi đúng CTA. Kiểm tra viewport 360/768/1440 không tràn ngang. Lighthouse snapshot Tổng quan desktop 31 pass/0 fail, Kho mobile 32/0, Kho tablet 32/0, mục tiêu mobile 34/0, Auth lỗi desktop 31/0; điểm Accessibility 100 trong các lượt này. Không gọi kết quả snapshot là nghiệm thu toàn bộ WCAG/screen reader.
- Bằng chứng: `docs/screenshots/ui-redesign/dashboard-1440.jpg`, `inventory-360.jpg`, `inventory-768.jpg` và ba JSON audit tương ứng. Ảnh dùng dữ liệu QA, không phải thực phẩm thật của người dùng.
- QA/Reviewer độc lập chấp thuận phạm vi, không còn blocker/major đã phát hiện. Đã đăng xuất và dọn đúng 1 account QA/4 item, kiểm tra còn 0. Không commit/deploy; API4000 và frontend4200 đang chạy local.
- Chưa xác minh: Safari/iPhone/camera/mic thật, provider AI thật trong lượt UI, full browser offline E2E, tất cả màn/result state ở cả ba breakpoint. Regression offline và partial/zero kcal nằm trong suite 65 test; không dùng chúng thay cho kiểm tra thiết bị thật. Bước tiếp theo: người dùng thử bản chạy và phản hồi thẩm mỹ; nếu đổi API/schema/dependency, tách phạm vi riêng.

## Global Constraints

- Mobile-first, bắt buộc kiểm tra 360×640; thêm tablet 768px và desktop 1440px.
- Không thay stack, API/auth/CORS/schema; không tích hợp nguồn ngoài hay mở rộng QR/mic trong đợt này.
- Không tạo sản phẩm/dinh dưỡng/ảnh món ăn sai lệch để lấp nội dung trống.
- Kho có thể lưu khi chưa có dữ liệu dinh dưỡng; giữ tên, đơn vị và lựa chọn auto/selected/none.
- Thiếu kcal không đổi thành 0; knownKcal bằng 0 có thể hợp lệ. Gợi ý partial không hiển thị tổng kcal hoàn chỉnh, so với mục tiêu hoặc cho lưu như đã đủ dữ liệu.
- Lưu thực đơn không có nghĩa đã ăn hoặc đã trừ kho; không dùng vòng tiến độ “calo đã ăn” khi chưa có dữ liệu tiêu thụ.
- Giữ queue theo tài khoản, chờ đồng bộ, đối chiếu kết quả chưa rõ, chặn gửi lặp và phục hồi form.
- Nguồn, phiên bản, vị trí và cảnh báo chất lượng vẫn truy cập được; nhãn ngắn không được nâng mức tin cậy dữ liệu.
- Dùng skill hiện có: writing-plans, no-slop-ui, antislop-design, frontend-design, accessibility; browser-testing-with-devtools cho khảo sát runtime. Chưa cần cài skill mới.
- Khi quy tắc thẩm mỹ của frontend-design xung đột no-slop-ui/antislop-design, ưu tiên tiện dụng, chữ dễ đọc và yêu cầu người dùng; không áp gradient, hero hoặc animation trang trí vào màn thao tác.

## Review Focus

1. `food_id` tồn tại nhưng metadata legacy/unusable/needs_confirmation: không gắn nhãn hàm ý kcal đã kiểm chứng.
2. Kết quả partial và 0 kcal hợp lệ: không nhầm thiếu dữ liệu với số 0; không mở nút lưu partial.
3. Offline/mất phản hồi/đổi tài khoản: không mất form hoặc queue, không tự gửi lại và không lộ kho tài khoản trước.
4. Hạn dùng: phân biệt hết hạn, hôm nay, trong 3 ngày, xa hơn và chưa có hạn; không gộp hết hạn vào “cần dùng sớm” mà không giải thích.
5. Màn nhỏ, tên dài, lỗi dài và dialog: không tràn ngang, không cuộn lồng gây kẹt, focus và nút lưu luôn tiếp cận được.

## Những điểm đã xác nhận từ source

| Điểm hiện tại | Nguồn | Hệ quả và thay đổi đề xuất |
|---|---|---|
| Mục tiêu kcal xuất hiện cả metric-card và energy-status | dashboard.component.html | Gộp thành một dòng mục tiêu trong vùng chọn bữa |
| Nút tạo gợi ý ở header, radio chọn bữa ở section sau | dashboard.component.html | Gom chọn bữa, ngân sách và nút tạo vào cùng một vùng |
| Card Cần dùng sớm gọi openInventory giống card toàn kho | dashboard.component.ts, app.component.html | Truyền bộ lọc sang kho để mở đúng danh sách |
| urgentCount dùng days <= 3, gồm cả ngày âm | dashboard.component.ts | Đặt quy tắc ngày rõ ràng; hết hạn thành nhóm riêng |
| Kho chỉ có tìm tên và sort newest/name | inventory.component.ts/html | Thêm lọc hạn dùng và sort hạn gần nhất để thực hiện đúng nhu cầu |
| Nhãn Chuẩn hóa dựa trên item.food_id | inventory.component.html | Dùng trạng thái dinh dưỡng thực tế, không suy verified từ liên kết |
| Copy nói gợi ý chỉ dùng nguyên liệu có dữ liệu chuẩn dù đã hỗ trợ partial | dashboard.component.html, PROGRESS mốc 2026-12-24 | Sửa copy phù hợp cả kết quả đủ và thiếu dinh dưỡng |
| Sidebar desktop, bottom nav mobile và token xanh đã có | app.component.html, styles.css | Tái sử dụng; bản sắc cần đến từ cách tổ chức công việc, không chỉ đổi màu |

## Hướng thiết kế đề xuất

**“Căn bếp hằng ngày”**: một công cụ gia đình nhẹ nhàng, rõ việc. Dùng nền sáng trung tính hơi ấm, bề mặt trắng và một màu xanh đậm cho hành động chính; màu cảnh báo dành cho hạn dùng và lỗi. Giữ font hiện có ở vòng đầu, xác minh dấu tiếng Việt và font fallback khi offline trước khi quyết định đổi.

- Tiêu đề trang khoảng 22–24px, nội dung 15–16px trên điện thoại, thông tin phụ 13–14px; vùng chạm mục tiêu tối thiểu 44×44px.
- Nhịp khoảng cách 4/8/12/16/24/32px, bo góc 6–8px và dialog tối đa 10px; giảm thẻ lồng nhau, ưu tiên nhóm nội dung và đường phân cách.
- Không hero chào hỏi dài, slogan, emoji trang trí, gradient/blur, số liệu giả, biểu đồ không giúp quyết định hoặc hiệu ứng nảy khi hover.
- Ảnh món ăn không phải điều kiện triển khai: danh sách nguyên liệu và cách nấu thật là nội dung chính. Chỉ thêm ảnh có căn cứ khi có nhu cầu và nguồn phù hợp.
- Câu chữ ngắn, cụ thể: “Gợi ý bữa tối”, “Cần dùng sớm”, “Chờ đồng bộ”, “Chưa đủ dữ liệu tính calo”. Chi tiết kỹ thuật nằm sau mục “Xem nguồn dữ liệu”; cảnh báo ảnh hưởng quyết định vẫn hiện ngay.

## Task 1 — Khảo sát runtime và duyệt bản mẫu

**Owner:** Team Lead + Frontend; QA/Reviewer đọc độc lập. **Files:** đọc các template/CSS hiện có; chưa sửa mã sản phẩm.

1. Khởi động lại môi trường local theo README; dùng tài khoản test riêng, không khai thác credential cũ trong nhật ký.
2. Chụp baseline Tổng quan, Kho, thêm/sửa thực phẩm, gợi ý đủ/thiếu kcal, Hồ sơ và Auth ở 360×640; bổ sung 768/1440.
3. Lập bản mẫu mobile và desktop của Tổng quan + Kho với các trạng thái trống/có dữ liệu/cảnh báo. Dữ liệu minh họa phải ghi rõ và không lưu DB thật.
4. Đối chiếu bản mẫu bằng ba việc: thêm thực phẩm không cần liên kết; tìm thực phẩm cần dùng trước; chọn bữa và hiểu kcal. Bản mẫu phải cho thấy vị trí thao tác, không chỉ bảng màu.
5. Chốt hướng visual với người dùng trước khi triển khai rộng. Đây là điểm duyệt thiết kế, không phải xin lại quyền đọc/rà soát.

**Đầu ra:** baseline, bản mẫu để review và danh sách thay đổi từng màn. Chưa gọi SHIP nếu mới có mockup.

## Task 2 — Khung ứng dụng và Tổng quan

**Files:** `frontend/src/styles.css`, `frontend/src/app/app.component.html`, `frontend/src/app/app.component.ts`, `frontend/src/app/features/dashboard/dashboard.component.html`, `frontend/src/app/features/dashboard/dashboard.component.ts`.

**Consumes:** items và daily_calorie_target hiện có. **Produces:** giao diện dùng cùng dữ liệu; điều hướng kho nhận lọc hạn dùng từ Task 3, không thêm endpoint.

1. Áp token/typography đã duyệt bằng CSS hiện có; thống nhất nhãn điều hướng giữa desktop/mobile. Giữ hai trang chính hiện có và hộp thoại mục tiêu, không tạo tab trống.
2. Thay ba ô thống kê ngang bằng phân cấp theo việc: danh sách ngắn thực phẩm cần dùng trước → vùng chọn bữa → thực đơn đã lưu. Mục hết hạn được ghi rõ, không đề xuất dùng để nấu.
3. Gom radio Sáng/Trưa/Tối, mục tiêu/ngân sách bữa và nút “Gợi ý bữa …” cạnh nhau. Khi nút chưa dùng được, nêu lý do và hành động tiếp theo ngay trong vùng đó.
4. Chỉ trình bày mục tiêu năng lượng một lần; giữ nhắc thiết lập và “Để sau” đúng chính sách hiện có.
5. Lịch sử vẫn mở đủ chi tiết, kể cả bản ghi nhiều slot hoặc snack cũ; không đổi dữ liệu đã lưu.

**Check:** kiểm tra radio bằng bàn phím, chọn bữa → tạo → loading/error/result; không tạo request provider thật lặp trong smoke test. Chạy lại regression frontend và build sau tích hợp.

## Task 3 — Kho thực phẩm và nhập liệu

**Files:** `frontend/src/app/features/inventory/inventory.component.html`, `frontend/src/app/features/inventory/inventory.component.ts`; Team Lead tích hợp contract điều hướng vào app/dashboard của Task 2, chỉ một người ghi các file đó. CSS chung do một owner giữ.

**Interfaces:** mở rộng event `inventoryRequested` hiện có thành payload `{ event: MouseEvent; filter: 'all' | 'soon' | 'expired' }`; app.navigate tiếp tục nhận event và path như hiện tại. App gọi `InventoryComponent.applyExpiryFilter(filter: 'all' | 'soon' | 'expired'): void` qua ViewChild cho mỗi yêu cầu từ Tổng quan; method đặt filter và xóa query cũ. Inventory đang giữ mounted bằng hidden nên không phụ thuộc việc Input string có thay đổi hay không. Mọi caller mở toàn kho gửi `all`, liên kết “Cần dùng sớm” gửi `soon`; cập nhật đồng bộ EventEmitter, template dashboard, binding app, handler app và component kho.

1. Viết regression fail trước cho lọc hạn dùng; dùng ngày hiện tại cố định, không dựa giờ máy. `soon`: hôm nay đến 3 ngày, còn lượng; `expired`: trước hôm nay, còn lượng; `all`: không loại mục thiếu hạn hoặc hết lượng. Kiểm tra mở `soon` → nhập query → về Tổng quan → mở `soon` lần nữa phải xóa query cũ dù filter không đổi; thao tác tìm kiếm trong Kho vẫn hoạt động bình thường. Kiểm tra count và danh sách cùng quy tắc tại biên ngày, không đổi ngầm cách tính hạn dùng.
2. Bổ sung filter “Tất cả / Cần dùng sớm / Hết hạn” và sắp xếp “Hạn gần nhất”. Ngày chưa có hạn xếp cuối, tên/số lượng/hạn dùng đọc được trên mobile.
3. Danh sách desktop căn cột; mobile thành dòng thông tin gọn có sửa số lượng rõ ràng. Bỏ mô tả lặp “Thực phẩm gia đình” nếu không cung cấp thông tin hữu ích.
4. Form chia thành phần thông tin kho (tên, lượng, đơn vị, hạn) và phần dữ liệu dinh dưỡng tùy chọn. Nút lưu kho vẫn dùng được khi tra cứu lỗi hoặc chưa tìm thấy dữ liệu.
5. Thay nhãn dựa food_id bằng metadata thực tế; nhãn liên kết không được hàm ý lượng nhập hiện tại đã quy đổi được để tính kcal. Nguồn/phiên bản/vị trí/cảnh báo đầy đủ ở chi tiết mở rộng.
6. Giữ các lựa chọn auto/selected/none và dữ liệu form khi lưu lỗi; không tự bật lại liên kết đã bỏ, không biến quả/bó/ml thành gram.

**Tests:** bổ sung `frontend/src/app/features/inventory/inventory.expiry.test.cjs`; mở rộng `inventory.nutrition.test.cjs` cho legacy/unusable/needs_confirmation và metadata verified nhưng đơn vị chưa quy đổi được. Dùng harness test hiện có sau khi đọc cấu trúc. Green cho case mới rồi chạy cả suite frontend.

## Task 4 — Kết quả bữa ăn, Hồ sơ và Auth

**Files:** dashboard.component.html/ts, profile.component.html, auth.component.html/ts và styles.css trong frontend; profile.component.ts chỉ sửa nếu bố cục mới cần sửa validation/focus và có regression phù hợp.

1. Mỗi món hiển thị tên → nguyên liệu và lượng → cách nấu. Thông tin calo có nguồn đủ căn cứ đứng cạnh ngân sách bữa; mục tiêu ngày được ghi rõ khác ngân sách bữa. Sửa câu “Gợi ý chỉ dùng nguyên liệu có dữ liệu dinh dưỡng chuẩn” để phản ánh đúng việc có thể đề xuất món nhưng chưa tính đủ kcal.
2. Partial hiện “Chưa đủ dữ liệu tính tổng calo”, danh sách nguyên liệu cần bổ sung và đường về Kho; không hiện tổng/độ chênh như số hoàn chỉnh, không mở nút lưu. Giữ knownKcal = 0 hợp lệ nếu API trả 0.
3. Hồ sơ ưu tiên nhập mục tiêu trực tiếp; “Ước tính từ thông tin cơ thể” là phần mở rộng tùy chọn. Giữ cảnh báo BMR/TDEE, bước xác nhận và khả năng bỏ qua hiện có.
4. Auth thống nhất kiểu chữ, input và trạng thái gửi; lỗi validation gắn đúng trường, lỗi đăng nhập/credential chung đặt tại form. Không đoán field từ chuỗi lỗi backend. Không quảng bá quên mật khẩu như tính năng đã hoạt động. Giữ autocomplete và nhãn trợ năng.

**Tests:** giữ/mở rộng `frontend/src/app/features/dashboard/dashboard.nutrition.test.cjs` cho partial, totalKcal null, zero hợp lệ và canSaveSuggestion. Thêm `frontend/src/app/features/auth/auth.validation.test.cjs` nếu cần logic validation mới: thiếu/sai email gắn đúng field, lỗi credential chung không gán sai field, giữ dữ liệu nhập sau lỗi. Browser xác minh form lỗi giữ dữ liệu, dialog focus/return-focus, ngân sách từng bữa và lịch sử cũ.

## Task 5 — QA, review và bàn giao

**Owners:** QA và Reviewer độc lập, tối đa 2 agent đồng thời. Team Lead tích hợp/cập nhật tài liệu. Không cùng sửa styles.css hoặc app/dashboard khi chưa nhả lock.

- Chạy `npm.cmd test` và `npm.cmd run build` trong frontend; điều kiện đạt: exit 0, không test fail. Không dùng test regex template đơn thuần làm bằng chứng tương tác.
- Giữ regression `app.offline.test.cjs`, `core/services/inventory.offline.test.cjs`, hai test nutrition hiện có; bổ sung kiểm tra đối chiếu/chờ đồng bộ khi thay layout.
- Browser kiểm tra 360×640, 768, 1440: snapshot/screenshot, console, không tràn ngang, chữ dài, trạng thái trống/lỗi/loading, keyboard và focus dialog.
- Accessibility: đo tương phản chữ thường ≥4.5:1, nhãn/control rõ, trạng thái không chỉ dựa màu; axe không có violation trong màn được kiểm tra. Không suy axe đạt thành đã nghiệm thu screen reader.
- Test riêng offline → thêm/sửa → online; mất phản hồi → đối chiếu → thử lại có xác nhận; đổi tài khoản không lộ dữ liệu phiên trước. Dùng dữ liệu QA và dọn đúng dữ liệu đã tạo.
- Nếu chỉ đổi frontend, không chạy migration hoặc provider load test. Nếu cần sửa API/schema/dependency, tách việc vàng để duyệt phạm vi riêng.
- Team Lead cập nhật PROGRESS và Task Board với bằng chứng mới; commit nhỏ theo task sau test/review khi được thực thi. Không tự deploy.

## Cổng chấp nhận và thứ tự triển khai

1. Duyệt baseline + mockup Tổng quan/Kho.
2. Triển khai lần lượt khung/Tổng quan → Kho → gợi ý/Hồ sơ/Auth để giảm va chạm CSS.
3. QA và Reviewer xác nhận không có blocker/major, có bằng chứng browser và regression trước đánh dấu hoàn tất.

Chưa ấn định ngày hoàn thành trước khi duyệt bản mẫu. Mốc đồ án đang bàn giao tuần 11/15; ngày bắt đầu thực tế chưa có nên không tự quy đổi lịch.
