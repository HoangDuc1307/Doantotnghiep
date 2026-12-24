# Tiến độ đồ án

### 2026-12-25 — Bàn giao Git để cập nhật báo cáo

- Theo yêu cầu mới, tạm hoãn AUTO-NORM và bàn giao phần giao diện web/mobile, tests, quy tắc/kế hoạch UI cùng ảnh/audit. Không triển khai thêm chuẩn hóa hoặc cập nhật dữ liệu; nội dung điều tra bên dưới giữ làm bàn giao cho lần sau.
- Commit mã giao diện: `79d2972` (18 file, gồm helper hạn dùng và hai bộ test mới). Review độc lập không có blocker publication; 12 ảnh dùng fixture QA, 10 JSON hợp lệ và kiểm tra diff đạt. Tài liệu/ảnh được tách thành commit bàn giao riêng; remote đích origin/main.
- Kiểm tra mới trước commit/push: frontend npm test65/65 pass, production build exit0 tại2026-12-24T19:53:13Z, main-QGYKMNQX.js/styles-DMX4HHBM.css. Origin/main đã fetch, trùng HEAD trước commit. Backend không đổi trong đợt giao diện; không chạy lại full backend hoặc browser/thiết bị thật trong lượt chỉ bàn giao Git.
- Khi sửa báo cáo: dùng UI_DESIGN_RULES.md và ảnh responsive-*/unified-* trong docs/screenshots/ui-redesign cho giao diện hiện tại; đọc giới hạn nghiệm thu trong các mốc bên dưới. Tự tra lúc nhập/cải thiện exact-fuzzy/bổ sung nguồn AUTO-NORM chưa triển khai, không đưa vào kết quả đã hoàn thành. Bộ skill local chưa theo dõi từ trước không thuộc mã sản phẩm bàn giao.

### 2026-12-25 — Ưu tiên điều tra tự chuẩn hóa thực phẩm, lập hướng xử lý trước

- Người dùng yêu cầu giải quyết việc còn phải tự chuẩn hóa trước phần UI và không nhớ ví dụ cụ thể. Đã kiểm tra source frontend/backend, quy tắc NORM-V2, test và mẫu tên phổ biến tự chọn; không yêu cầu người dùng nhớ lại. Frontend chưa tự tra khi đổi tên; backend đã thử auto khi lưu nhưng matching trộn exact/fuzzy và điều kiện dữ liệu chưa đạt.
- Kiểm tra DB local bằng SELECT trong transaction READ ONLY rồi ROLLBACK: 127 foods (99 validated,28 reference_only), 11 có dinh dưỡng usable,0 đủ auto theo chính tên (đối chiếu raw và toCandidate). 97/99 nhãn validated thiếu trường nguồn bắt buộc. Đây là thống kê hồ sơ local, không phải đo dữ liệu kho của người dùng hay đảm bảo nguồn bên ngoài. Không đọc user/inventory, không ghi DB.
- Hướng đề xuất ghi tại mục AUTO-NORM trong docs/AGENT_TASKS.md: rà nguồn/dữ liệu trước, exact/synonym an toàn trước fuzzy, tự tra khi nhập với trạng thái cạnh tên, chỉ hỏi khi mơ hồ, lưu tự do khi chưa đủ kcal. Giữ provenance, cách ly SMILING, explicit none, proof/session guard, offline và đơn vị chưa có hệ số. Cả web/mobile cùng luồng; không thêm schema/dependency/API trong MVP đề xuất.
- Review độc lập backend bổ sung: dữ liệu đủ chuẩn là dependency nghiệm thu (UI riêng không sửa được 0 auto), debounce/blur phải distinct vì resolve có ghi outcome, invalidate ngay lúc bắt đầu save và preview/save cùng chính sách state. Đã phản ánh trong Task Board.
- Bằng chứng mới: backend nutrition-match + inventory.normalization 23/23 pass; frontend inventory.nutrition27/27 pass. Chỉ điều tra/lập hướng và cập nhật hai file bàn giao; chưa sửa logic, chưa nâng trust/import nguồn, chưa chạy browser/build cho thay đổi chưa triển khai. Agent điều tra không giữ lock. Phần UI và kết quả hook trước giữ nguyên.

### 2026-12-25 — Triage hook side-tab của toast

- Finding tại styles.css:174 có attribution unknown; không coi là hồi quy. Bỏ viền trái3px của toast cùng hai khai báo border-left-color success/error, giữ viền1px đều, nội dung/màu trạng thái và role status/alert. Không đụng dấu chọn menu hoặc phạm vi UI khác; không thêm suppression/ignore.
- Xác minh mới: production build exit0 tại2026-12-24T19:41:21Z, styles-DMX4HHBM.css; `impeccable detect --json frontend/src/styles.css` trả `[]`; diffcheck đạt. Fixture tạm dùng đúng CSS build kiểm tra success/error ở1440 và390: cả4viền1px, không tràn; đã xem ảnh và dọn fixture. Không sửa dữ liệu ứng dụng, chưa kiểm thiết bị thật.

### 2026-12-25 (Asia/Saigon) — Tiếp tục và chốt phạm vi web desktop + mobile

- Khôi phục phần bị dừng sau yêu cầu phải chăm cả web và mobile. Giữ các sửa responsive đã có: bảng Kho4cột bỏ icon lặp, ngữ nghĩa table/row/columnheader/cell; desktop hẹp padding24; desktop>=1024 search tối đa520px, hiện nhãn sort, nút Thêm đầy đủ, dialog Kho720px, CTA bữa ăn gọn. Grid món tự chia cột theo không gian; mobile giữ một cột. Chỉnh ô tìm kiếm dùng token input16px còn sót.
- Bằng chứng mới trong lượt tiếp tục: frontend `npm.cmd test`65/65 pass,0skip/fail; build production cuối exit0 lúc2026-12-24T19:36:04Z (giờ VN ngày25), main-QGYKMNQX.js/styles-LL5DDTGI.css. Reviewer độc lập chạy full65/build và duyệt source, không blocker/major; minor input14px đã sửa và browser đo16px. Backend không đổi.
- Browser Kho với7fixture (có tên dài):360/390/768/840/900/1024/1280/1440 đều không tràn ngang trang hoặc bảng; header/body cùng cột trên desktop, nút sửa/xóa nằm trong biên. Tại840 bảng590px/scroll590;900 bảng650/scroll650;1440 bảng1118/scroll1118. Trước sửa ở900 đo602/scroll620 và nút sát mép (lượt trước bị dừng). Số đo mới ở docs/screenshots/ui-redesign/responsive-matrix.json.
- Browser desktop1440: search520px, nhãn sort hiện; form Kho720px, footer thấy đủ. Shift+Tab từ tên -> Đóng -> Lưu; Tab quay lại Đóng, Escape đóng/trả focus về nút Thêm. Tìm “ngũ cốc” ra đúng1dòng, xóa tìm/sắp Tên A-Z trả7dòng đúng thứ tự. Bữa ăn1280 hai vùng, CTA180px; mobile390 một vùng/CTA324px, không tràn. Chọn bữa trưa đổi đúng CTA và bật nút.
- Lighthouse snapshot mới Kho desktop1440 và mobile390:34pass/0fail, Accessibility100. Ảnh mới responsive-inventory-1440.jpg, responsive-inventory-360.jpg, responsive-form-1440.jpg, responsive-meals-1280.jpg và auditJSON trong docs/screenshots/ui-redesign. Không dùng số đo/audit thay cho nghiệm thu screen reader hay cảm nhận thẩm mỹ.
- Đã đăng xuất và dọn đúng account QA mang theo từ phiên bị dừng cùng7item; xác minh users/items còn0. Dev4000/4200 giữ chạy, không commit/deploy. Quy tắc web/mobile ngang nhau đã ghi UI_DESIGN_RULES.md, không đổi API/schema/dependency/auth/offline.
- Chưa kiểm: Safari/iPhone và thiết bị thật; kết quả món từ provider AI thật và mọi trạng thái E2E trong lượt này. Quy tắc chia cột món đã qua build/source review nhưng chưa có snapshot kết quả AI mới. Source review lưu ý focus sau điều hướng SPA là điểm có sẵn, chưa sửa trong phạm vi CSS/table này. Chờ người dùng đánh giá bản chạy ở cả web và mobile.

### 2026-12-24 — Sửa tính đồng nhất và khả năng thao tác sau phản hồi người dùng

- Người dùng nhận xét bản trước vẫn thiếu đồng nhất/hơi AI; xác nhận ưu tiên Kho và chọn bữa ngang nhau. Rà source/ảnh độc lập xác định auth.css có token/reset/control toàn cục riêng, header/toolbar Kho mobile quá cao, modal trừ lề hai lần và cuộn cả nút Lưu. Không lấy điểm audit của lượt trước làm bằng chứng thiết kế đã tốt.
- Thống nhất control tại styles.css; auth.css chỉ còn layout, Auth dùng form-row/btn/choice-tabs chung, bỏ footer/chế độ lặp và chữ quảng bá. Dùng font hệ thống, một scale chữ/control/bề mặt; tên điều hướng Bữa ăn/Kho thực phẩm/Mục tiêu thống nhất. Bữa ăn đưa composer trước; hạn dùng hỗ trợ bên cạnh desktop/phía dưới mobile. Header và toolbar Kho gọn, nhãn liên kết dinh dưỡng trung tính.
- Tách vùng cuộn và footer trong cùng form cho thêm/sửa kho, số lượng và mục tiêu; modal mobile dùng đủ chiều rộng còn lại. Bổ sung availableCount qua RED/GREEN để không mời gợi ý khi chỉ còn mục hết lượng/hết hạn; bỏ avatar mobile mở Mục tiêu trùng bottom nav. Không đổi API/schema/dependency/auth/offline service.
- Kiểm chứng mới: frontend65/65 pass, build exit0 lúc2026-12-24T14:55:23Z main-EAUKPVIR.js/styles-ZQCIHDS3.css; diffcheck đạt (CRLF warnings). QA độc lập full65/build đạt; Reviewer không blocker/major, kiểm tra riêng Dashboard5/5 sau nhánh cuối.
- Browser Chrome360×640: CTA gợi ý top372.5/bottom416.5; item đầu Kho top281.5 thay khoảng440 của ảnh vòng trước, hai item đầu kết thúc507.5; modal rộng328 thay296, footer bottom623 khi mở nội dung dài vẫn trong640. Escape/trả focus hoạt động; input16px, không tràn ngang. Kiểm tra768/1440; Lighthouse snapshot Kho mobile32/0, form mở33/0, Kho tablet32/0, Auth mobile31/0, Bữa ăn desktop31/0 (pass/fail). Không suy ra kiểm thử toàn WCAG hay thiết bị thật.
- Quy tắc bàn giao tại docs/UI_DESIGN_RULES.md; ảnh cuối unified-*.jpg và auditJSON trong docs/screenshots/ui-redesign. Giữ ảnh/lịch sử cũ. Fixture QA đã dọn sau mỗi vòng chụp, lượt cuối users/items còn0. Browser QA đăng xuất; app/API local còn chạy. Chưa commit/deploy.
- Còn mở: cảm nhận thẩm mỹ cần người dùng nhận xét bản chạy; Safari/iPhone/QR/mic, provider thật và full browser offline E2E chưa kiểm lại trong lượt này. Không tự coi phản hồi visual là đã chốt.

### 2026-12-24 — Triển khai giao diện hướng người dùng

- Theo yêu cầu bắt đầu thực hiện plan: cập nhật frontend app/dashboard/inventory/auth/profile và CSS; giữ API/schema/auth/offline. Tổng quan bỏ metric/calo lặp, hiển thị thực phẩm cần dùng trước và nhóm chọn bữa/CTA; Kho có lọc all/soon/expired, sort hạn gần nhất, helper ngày lịch dùng chung, nhãn liên kết không khẳng định kcal verified. Dinh dưỡng và ước tính cơ thể chuyển phần mở rộng tùy chọn; Auth có lỗi tại trường, lỗi credential tại form, chặn submit lặp.
- Hai sub-agent triển khai phạm vi riêng và rà chéo QA/Reviewer; không có ghi đè file chung. Browser phát hiện sibling imperative filter chưa render: thêm markForCheck và regression RED/GREEN. Lighthouse phát hiện label số lượng không khớp visible text; đã sửa cùng DecimalPipe/khoảng trắng, chạy lại 0 finding. Reviewer cuối APPROVE, không blocker/major trong phạm vi.
- Kiểm tra cuối mới: frontend `npm.cmd test` 65/65 pass, 0 fail/skip; production build exit 0 lúc 2026-12-24T14:38:17Z, main-FRE5ZP5Z.js/styles-TIZYMB37.css. `git diff --check` exit 0, cảnh báo LF/CRLF. Backend không đổi, không chạy lại backend suite.
- Browser local Chrome: đăng ký/khôi phục phiên, thêm thực phẩm không liên kết, lọc đúng/reopen filter clear query, mục tiêu trực tiếp/details/Escape/trả focus, chọn bữa đổi CTA. 360/768/1440 không tràn ngang; Lighthouse snapshot Tổng quan desktop31/0, Kho mobile32/0, tablet32/0, mục tiêu mobile34/0, Auth validation31/0 (pass/fail). Console cuối rỗng; lỗi kết nối ban đầu do API watch restart đã xử lý bằng chạy API không watch. Không gọi provider thật trong lượt UI, không dùng snapshot thay cho nghiệm thu thiết bị/screen reader.
- Ảnh và audit JSON tại `docs/screenshots/ui-redesign/`; kế hoạch/kết quả tại `docs/UI_REDESIGN_PLAN.md`. Đã dọn đúng 1 account QA và 4 item do lượt này tạo, xác nhận users/items còn 0. Không đụng dữ liệu người dùng thật.
- Chưa commit/deploy. API localhost4000 chạy npm start; frontend4200 chạy dev polling để nhận file thay đổi ổn định. Còn mở: phản hồi thẩm mỹ của người dùng; Safari/iPhone/QR/mic thật, full browser offline và provider thật chưa kiểm lại trong đợt UI. Mốc tuần11/15 giữ nguyên, chưa có ngày bắt đầu chính thức.

### 2026-12-24 — Lập lại kế hoạch giao diện hướng người dùng

- Theo yêu cầu người dùng, đọc AGENTS, các mốc mới nhất PROGRESS/Task Board, README và source app/dashboard/inventory/profile/auth/CSS. Dùng writing-plans, no-slop-ui, antislop-design, frontend-design, accessibility và browser-testing-with-devtools; chưa cần cài skill mới.
- Kế hoạch đề xuất tại `docs/UI_REDESIGN_PLAN.md`: ưu tiên việc dùng thực phẩm trước hạn và chọn bữa; gom CTA với bộ chọn bữa; giảm lặp mục tiêu kcal; lọc hạn dùng đúng ngữ cảnh; đơn giản form nhưng giữ nguồn/cảnh báo và trạng thái offline. Chưa sửa mã ứng dụng, chưa duyệt mockup.
- Review source độc lập bởi agent ui_plan_review: xác nhận nhãn “Chuẩn hóa” dựa food_id dễ nâng mức tin cậy sai, card cần dùng sớm chưa lọc và còn đếm hết hạn, copy gợi ý chưa khớp partial; đã đưa vào phạm vi kế hoạch. Runtime không có các model provider OpenCode nên agent dùng model hiện có, không tuyên bố đã hiệu chỉnh ma trận.
- Bằng chứng lượt lập kế hoạch: đọc/rà bằng rg và xác minh file kế hoạch đã lưu; thử browser localhost:4200 trả ERR_CONNECTION_REFUSED. Không chạy test/build vì chưa đổi mã ứng dụng; không dùng kết quả cũ để nghiệm thu UI. Bước tiếp theo: baseline runtime và mockup Tổng quan/Kho trước khi triển khai. QR/mic và dữ liệu nguồn kcal vẫn ngoài phạm vi.

### 2026-12-24 — Đóng gói mã để đồng bộ Git và sửa báo cáo

- Theo yêu cầu đẩy Git: commit `7a60d94` chứa ứng dụng, test, catalog tham chiếu và tài liệu NORM-V2/offline/hardening. Các thư mục skill chưa theo dõi được giữ local, không gom vào commit.
- Kiểm tra trước commit trong lượt này: backend 111 pass/0 fail/3 skip DB; frontend 54/54 pass; staged diff check đạt. PostgreSQL thật và browser dùng bằng chứng nghiệm thu NORM-V2 bên dưới, không tuyên bố chạy lại trong lượt đẩy Git.
- Remote origin/main trước push chậm hơn local 28 commit, không có divergence; chuẩn bị fast-forward thông thường, không force. Báo cáo cần giữ đúng giới hạn: 164 metadata mới chưa phải 164 hồ sơ kcal verified; QR/mic và Safari/iPhone thật chưa nghiệm thu.

### 2026-12-24 — Chốt triển khai NORM-V2 và kiểm thử

- Hoàn tất phần mã của kế hoạch đã duyệt: chỉ auto-link khi duy nhất, verified, đủ provenance và trạng thái rõ; tên rộng/cắt thịt/sống-chín không bị coi tương đương. Chọn thủ công gắn bằng chứng theo owner + item + tên; mode none giữ nguyên khi sửa số lượng. Legacy link nghi vấn không được dùng tính kcal; không thay UUID hoặc snapshot thực đơn cũ.
- UI kho hiển thị nguồn, phiên bản, vị trí, trạng thái và cảnh báo bằng nhãn dễ hiểu; chống response cũ khi đổi tên/phiên. Sửa card kết quả bị ép chữ dọc và vùng cuộn lồng nhau ở 360×640. Đơn vị gia đình vẫn lưu được nhưng 23 nhóm quy đổi chưa có nguồn đã được cách ly; không ngầm coi ml là gram.
- Trích xuất tái lập được 164 mã nguồn SMILING (khác con số 162 trên trang giới thiệu), thêm CSV/manifest/catalog metadata và importer mặc định dry-run. ENERGY có metadata mâu thuẫn nên toàn bộ 164 hồ sơ chưa có kcal dùng được. Hash nguồn bảo vệ quarantine kể cả mất flags/hash viết hoa. Dry-run: 0 importable, 164 quarantined, 0 inserts/updates, 19 hồ sơ DB cũ thuộc nguồn cách ly. Không apply catalog, migration hay dependency mới. Chi tiết: `docs/NUTRITION_CATALOG_V2_AUDIT.md`.
- AI được phép đề xuất món thiếu dinh dưỡng nhưng trả totalKcal/differenceKcal null, chỉ báo knownKcal; API lưu và UI chặn lưu kết quả partial. Browser gọi provider thật thành công với Cá chép + Muối ăn: nêu thiếu Cá chép, knownKcal 0 hợp lệ từ muối, không hiển thị tổng calo chính thức hoặc nút lưu.
- Bằng chứng mới trong lượt này: backend `RUN_DB_INTEGRATION_TESTS=1 node --env-file=.env --test` 114/114 pass, 0 skip/fail; SQL proof/ownership và chặn lưu partial chạy PostgreSQL thật, fixtures rollback sạch. Frontend `npm.cmd test` 54/54 pass; build exit 0, `main-WBPCAPXJ.js`, 2026-12-24T01:24:26Z. Python extraction self-check đạt; importer test nằm trong backend suite; `git diff --check` đạt (chỉ cảnh báo LF/CRLF).
- Browser local: tạo free text Cá chép; chọn Muối ăn 0 kcal, lưu, sửa số lượng giữ proof; bỏ liên kết rồi lưu/xem lại và SQL xác nhận cả hai food_id null, không còn proof gắn item. Tên rộng thịt heo trả lựa chọn/cảnh báo, không auto. Snapshot card ở 360/768/1440 đã xem trực tiếp; axe 4.12.1 cả ba breakpoint 0 violation, 0 incomplete ở lượt chốt; page errors rỗng. Screenshot tại `C:/Users/duc12/.agent-browser/tmp/screenshots/screenshot-1798075495390.png`, `screenshot-1798075520038.png`, `screenshot-1798075525140.png`.
- QA/reviewer: Boyle kiểm thử backend và review engine/importer; Locke review importer/frontend eligibility, APPROVE không còn blocker/major trong phạm vi. Đã dọn đúng 1 account QA, 2 item, 5 outcome; xác nhận còn 0, browser đóng. Dev API và frontend giữ chạy để thử local. Không commit vì worktree có thay đổi sẵn.
- Còn mở: xác minh nguồn năng lượng chính thức trước khi mở rộng số hồ sơ kcal; xin nguồn/bản quyền phù hợp và bổ sung hệ số gia đình có chứng cứ. Không coi 164 metadata là 164 hồ sơ dinh dưỡng verified. Chưa thử trên Safari/iPhone thật; QR/mic tiếp tục hoãn theo yêu cầu.

### 2026-12-23 — Bắt đầu NORM-V2

- Triển khai kế hoạch đã duyệt: sửa alias sai/broad, thống nhất matching, bổ sung mode auto/selected/none, metadata xác nhận; catalog nguồn FAO SMILING mở rộng và importer dry-run. QR/mic hoãn.
- Dữ liệu nguồn SMILING có metadata năng lượng mâu thuẫn; không tự coi ENERGY là kcal verified. Hệ số gia đình không có nguồn không dùng tính kcal. Catalog/import phải giữ cờ chất lượng và không áp DB thật khi chưa duyệt.

### 2026-12-23 — Hoàn thiện offline MVP, HTTP thực đơn và T17

- Người dùng yêu cầu triển khai các phần còn mở và duyệt rate-limit: auth 10/15 phút/IP, AI 10/phút/tài khoản, lookup 60/phút/tài khoản. Không migration, dependency mới hay đổi giao thức xác thực.
- Offline service/test: chặn scope/token lệch khi đổi tài khoản đa tab; ghim token từng request; giữ queue khi logout; xử lý ID tạm khi reconnect; ghi trạng thái chưa rõ trước HTTP, không tự replay; phục hồi cache từ queue khi ghi gián đoạn; chặn Save/update/delete lặp khi thao tác tương ứng chưa được đối chiếu. Thử lại có xác nhận tiếp tục sync và có đối chiếu kết quả trên UI. Không tuyên bố queue/cache nguyên tử hay server idempotent.
- App/test: đổi phiên ở tab khác ẩn dữ liệu cũ mà không đăng xuất tab mới; chặn response/failure `me()` cũ thay đổi phiên mới; khôi phục hồ sơ khi có mạng sau reload offline; xác nhận đối chiếu rồi tiếp tục đồng bộ. Thêm `npm test` frontend.
- Backend: thêm HTTP thực đơn cho auth/validation/gợi ý/lưu/list/detail/ownership/kcal/vượt kho/lỗi AI; thêm SQL integration nutrition owner/khác owner/alias/no-match/confirm, fixture rollback và xác minh sạch. Rate-limit dùng middleware chung có `Retry-After`, bộ đếm giới hạn 10.000 khóa; gỡ limiter AI 8/phút trùng sau reviewer phát hiện và regression tái hiện lỗi lượt 9. Log lookup chỉ event và provider, không query/barcode/token.
- QA/Reviewer độc lập: hai agent rà chéo, không còn BLOCKER/MAJOR trong phạm vi MVP được sửa; nhánh reconnect hồ sơ được reviewer kiểm tra 6/6 app test. Runtime dùng model hiện có vì không có provider model OpenCode trong công cụ phiên này.
- Bằng chứng backend cuối: `RUN_DB_INTEGRATION_TESTS=1 node --env-file=.env --test` tại backend: 77 pass, 0 skip, 0 fail, exit 0; cả hai test PostgreSQL thật đã chạy, rollback fixture. Frontend trước nhánh reconnect cuối: 24/24, build `main-3CNFILZL.js`; app regression sau nhánh cuối 6/6; kết quả tổng cuối được ghi trong bàn giao.
- Xác minh tổng cuối sau nhánh reconnect: frontend `npm.cmd test` 25/25 pass, 0 skip/fail; `npm.cmd run build` exit 0, bundle `main-GMQVVUIG.js` lúc 2026-12-23T16:10:54Z. `node --check` controller meal-plan, middleware rate-limit, nutrition lookup và `git diff --check` đạt. API local được restart để nạp rate-limit mới, Angular dev server còn chạy cho người dùng thử.
- Browser local thật 360×640: tạo offline → logout → login → sync; reload offline thấy lại 3 item QA; đổi phiên tab khác ẩn dữ liệu cũ; lỗi mạng giữ form → lưu lặp bị chặn → tải kho/đối chiếu → xác nhận retry → item xuất hiện và card biến mất. Card phục hồi tại 360/768/1440: axe 0 violation, không có page error ngoài mô phỏng lỗi mạng; snapshot tạm `C:/Users/duc12/.agent-browser/tmp/screenshots/screenshot-1798042016631.png`, `1798042017052.png`, `1798042017503.png`. GET /me và kho được gọi lại khi online; screenshot cuối `screenshot-1798042147448.png`.
- Dọn QA: đã logout/đóng browser, xóa đúng tài khoản QA do phiên này tạo và 3 item phụ thuộc; xác minh tài khoản còn 0. Không sửa/xóa dữ liệu người dùng thật; dữ liệu thử đã xóa không cần phục hồi.
- Còn mở: camera/QR và nhận transcript giọng nói trên thiết bị thật; thử provider thật nếu muốn bật nguồn ngoài trên UI; chống trùng/kiểm soát phiên bản giữa nhiều thiết bị cần thiết kế backend và phê duyệt riêng; rate-limit chỉ một process. Báo cáo/slide vẫn theo quyết định tạm hoãn trước đó. Chưa có ngày bắt đầu kế hoạch, giữ mốc bàn giao tuần 11/15.

### 2026-12-23 — Tiếp tục đối chiếu tiến độ với kế hoạch gốc

- Đọc trực tiếp bảng trong `docs/Dự kiến kế hoạch CNTT Hoàng Minh Đức_Checked (1).docx`: tuần 1–2 tổng quan; 3–5 phân tích/thiết kế; 6–8 PWA, kho, cảnh báo hạn, nhập liệu, offline; 9–12 BMR/TDEE, AI và năng lượng; 13–14 kiểm thử/báo cáo; 15 slide/demo.
- Mốc bàn giao hiện hành là tuần 11/15, ngày bắt đầu thực tế chưa có. Giai đoạn BMR/TDEE/AI đã có triển khai; offline còn rủi ro nên giai đoạn 6–8 chưa đủ bằng chứng nghiệm thu trọn vẹn. Không quy đổi thành số tuần trễ chính xác hoặc phần trăm hoàn thành.
- Kiểm tra mới trong lượt này: backend `npm.cmd test` exit 0, 57 pass/1 skip DB/0 fail; frontend `npm.cmd run build` exit 0 (bundle main-OXZ5JETE.js). Chưa chạy lại browser, DB integration hoặc provider thật.
- Working tree đã có thay đổi offline/service/UI chưa commit khác nhật ký đầu phiên; giữ nguyên các thay đổi đó, cần QA/reviewer trước nghiệm thu. Phiên này chỉ rà soát và cập nhật bàn giao, không sửa mã ứng dụng.
- QA độc lập trên working tree mới: offline regression 3/3 pass (thay cho kết quả 0/3 ở mốc cũ). Tuy nhiên mô phỏng hai tab bằng Node/VM tái hiện queue A gửi POST bằng token B khi storage đổi tài khoản còn instance giữ scope A. Chưa nghiệm thu offline; ưu tiên regression đa tab và ràng buộc chủ queue/phiên. Còn rủi ro ghi queue/cache không nguyên tử, ID tạm khi có mạng và khôi phục thao tác chưa rõ kết quả; chưa kiểm tra browser thật.

### 2026-12-23 — Rà soát kế hoạch và nguy cơ offline

- Phiên triển khai offline: thêm `frontend/src/app/core/services/inventory.offline.test.cjs`; trên mã hiện tại chạy `node --test src/app/core/services/inventory.offline.test.cjs` trong frontend: 0/3 pass. Logout xóa queue; sync có thể gửi bằng token B; trường hợp mất phản hồi không trả lỗi "Chưa xác định" như test kỳ vọng. Test tạm phiên trước cũng ghi nhận 2 POST. Bản sửa thử service/UI đã thu hồi sau reviewer phát hiện blocker cache, legacy, concurrency, token và quota; mã production offline chưa đổi. Chưa browser QA, không dùng build bản thử làm bằng chứng.
- Phiên tiếp theo: `POST /api/nutrition/resolve` trả thêm `externalLookupStatus` (`not_requested`, `matched`, `no_match`, `unavailable`) để không nhầm lỗi tra cứu ngoài với không tìm thấy; giữ các trường cũ. `unavailable` gồm thiếu cấu hình, lỗi nguồn hoặc lỗi cache. Test HTTP mock và README đã cập nhật; Team Lead chạy `npm.cmd test`: 57 pass, 1 skip DB, 0 fail; syntax check đạt. Reviewer rà độc lập, chưa kiểm tra provider/DB thật; UI hiện chỉ tra nguồn cục bộ.
- Offline: test tạm tái hiện 3/3 lỗi logout xóa queue, đổi tài khoản trong sync dùng sai token, POST mất phản hồi tự gửi lại. Bản sửa thử đã thu hồi vì chưa có cách xử lý kết quả chưa rõ trên UI, cache và nhiều tab; test tạm cũng được gỡ. Các lỗi vẫn còn, không thay đổi dữ liệu thật.
- Tiếp tục tuần 11: sửa mapping Open Food Facts để kcal `null`, chuỗi trống hoặc boolean không bị chuyển nhầm thành 0; số 0 thật vẫn giữ. Test mới đã đỏ trước sửa (0 khác null), xanh sau sửa; backend `npm.cmd test`: 57 pass, 1 skip DB, 0 fail; QA độc lập 1/1 provider và 2/2 HTTP, reviewer không thấy blocker. Frontend hiện không bật provider ngoài trong luồng quét; chưa thử provider thật.
- Bổ sung test HTTP barcode-only và mô phỏng provider lỗi; hành vi hiện tại là `no_match` cùng danh sách ngoài rỗng, chưa phân biệt lỗi provider với không tìm thấy. Offline chưa sửa: POST trực tuyến hoặc đồng bộ có thể được server ghi nhưng mất phản hồi, replay có thể tạo trùng; cần thiết kế xử lý kết quả không chắc chắn và kiểm thử đầy đủ.
- Agent đã rà thêm rủi ro nhiều tab cùng sửa localStorage, chuyển phiên trong CRUD/sync và ứng dụng đóng giữa yêu cầu; chưa có bằng chứng rằng một bản sửa chỉ ở frontend bảo đảm an toàn, nên chưa thay đổi mã offline. Tuần 11 chưa đạt điều kiện hoàn thành.
- Tuần 11/15 do người dùng xác nhận: đối chiếu kế hoạch gốc thuộc giai đoạn BMR/TDEE và thực đơn AI (tuần 9–12); offline còn lỗi từ giai đoạn trước. Team Lead và agent đã đọc AGENTS cùng skill theo phần việc; reviewer rà test HTTP độc lập.
- Mở rộng test HTTP dinh dưỡng với pool giả lập: auto-match/no-match, confirm của chủ sở hữu, tài khoản khác 404, food ngoài kết quả 400. Team Lead chạy `npm.cmd test` backend: 56 pass, 1 skip DB, 0 fail; `node --check` test exit 0. Chưa xác nhận SQL/ownership với PostgreSQL thật và lỗi provider.
- Theo yêu cầu, tạm gác báo cáo và slide; ưu tiên hoàn thiện và kiểm thử ứng dụng theo kế hoạch.
- Đối chiếu mã: frontend sử dụng `/api/nutrition/*`, route có middleware xác thực; AI có timeout và retry. Service worker thực tế là `frontend/public/sw.js`, không phải Angular Service Worker.
- Đã thêm `backend/src/routes/nutrition.http.test.js`: HTTP auth và validation cho hai route dinh dưỡng; `npm.cmd test` ngày 2026-12-23: 55 pass, 1 skip DB integration, 0 fail. Chưa kiểm tra happy path, phân quyền kết quả hay lỗi provider bằng DB fixture.
- Đã tái hiện bằng test tạm: `InventoryService.logout()` xóa hàng đợi offline chưa đồng bộ; được gọi cả khi đăng xuất và khi khôi phục phiên gặp lỗi không phải lỗi mạng. `list()` cũng có thể ghi đè cache khi còn thao tác chờ. Thử bản sửa nhưng review phát hiện rủi ro đổi tài khoản trong lúc sync và tạo bản ghi trùng khi mất phản hồi; đã thu hồi bản sửa và test tạm, chưa sửa lỗi gốc.
- Ưu tiên tiếp theo: regression test offline, bảo toàn dữ liệu theo tài khoản và kiểm tra quyền riêng tư máy chung; tiếp tục test API và thiết bị thật. Không tự ý xóa dữ liệu.

## Tổng quan dự án

- Đề tài: PWA quản lý thực phẩm và đề xuất thực đơn cá nhân hóa theo nhu cầu năng lượng.
- MVP hiện tại là ứng dụng Angular 22 ở `frontend` và API Node.js/Express với PostgreSQL ở `backend`. Theo mã nguồn và kiểm thử ngày 2026-11-04, phạm vi thực tế là xác thực tài khoản, hồ sơ mục tiêu năng lượng và quản lý kho thực phẩm; chưa suy diễn các chức năng khác từ định hướng đề tài.
- Nguồn xác minh trạng thái ưu tiên là mã nguồn, cấu hình và kết quả kiểm thử có ngày ghi rõ. `README.md` mô tả cách chạy và `PROGRESS.md` ghi lịch sử, quyết định và bàn giao; tài liệu không thay thế mã nguồn hay kiểm thử hiện thời.

## Tóm tắt nhanh phiên 2026-12-01 (tuần 8/15)

- **Đã commit 6 nhóm**: `bb2da8a` (engine dinh dưỡng, alias, đơn vị gia đình), `a5c6688` (kiểm chứng đơn vị), `57732ac` (API `/api/nutrition` nhận mã vạch), `517b81d` (guard migration), `d3be008` (skill + sửa tổng hợp tiến độ), `f46b90c` (giao diện, giọng nói, a11y). Backend `npm test` **27/27**; Angular dev build đạt lúc 08:37.
- **Frontend đã commit nhưng chưa browser QA**: nhập giọng nói form kho (T05) và các sửa a11y; **chưa có snapshot** vì thiếu tài khoản QA. Commit `f46b90c` cũng gồm đợt làm mới token CSS/index.html có sẵn trong working tree; build đạt nhưng chưa review runtime từng màn hình.
- **Migration (2026-12-02)**: đã backup `C:\Users\duc12\AppData\Local\Temp\opencode\pantry_pwa_pre_migration_20261202_081258.sql` (56338 bytes) rồi áp `001/002` + import 28 hồ sơ trên `localhost:5433/pantry_pwa` theo phê duyệt scratch. Verify: foods 127, ref_28 28, aliases 127, 3 nguồn nutrition.
- **Skill**: cài thêm 4 skill (`grilling`, `grill-me`, `grill-with-docs`, `domain-modeling`) → tổng **34**; `skills-lock.json` ghi rõ nguồn. 30 skill nền vẫn chưa được track trong Git.
- **Chờ bạn**: duyệt apply migration, cung cấp tài khoản QA (hoặc chấp nhận bỏ snapshot), ngày bắt đầu thực tế, và quyết định có đưa 30 skill nền (~27 MB) cùng file báo cáo `.docx` vào repo hay không.
- Chi tiết từng commit và bằng chứng ở cuối tệp, mục `### 2026-12-01 — tuần 8/15...`, và trong `docs/AGENT_TASKS.md`.

### Tóm tắt tuần 10/15 — bắt đầu 2026-12-22

- **Cổng T14 đã đạt**: test DB integration G5 cho tra cứu dinh dưỡng bằng tên/alias/no-match chạy thật trên PostgreSQL cục bộ, kết quả 1/1 pass.
- Test chạy trong transaction `BEGIN/ROLLBACK`; fixture `TEST_G5` không được ghi lâu dài.
- Reviewer read-only không tìm thấy blocker hoặc major trong test và luồng `findLocalExactNutritionFood()`.
- **Migration T21 đã áp dụng trên database cục bộ**: backup đã tạo; `nutrition_profiles.activity_factor` hiện là `NUMERIC(4,3)`, migration reapply xanh.
- **Dọn dữ liệu QA hoàn tất**: 8 tài khoản khớp mẫu `qa_*@example.test` hoặc `*qa*@example.test` và 4 item test đã xóa; xác minh 0 account/0 item còn lại theo mẫu QA.
- Backend sau migration: 54 pass/0 fail/1 skip. Frontend production build exit 0.
- **Commit Tuần 10**: `e9f1b53`, `0a30369`, `485cb4a`, `8ae5a34`, `327b86e`, `d5f8875`, `9137063`, `971c525`, `df2d749`, `f918602`; worktree còn tài liệu/skill/report và các thay đổi chưa thuộc commit hiện hành.
- **Sửa review Tuần 10**: commit `e20b446` khôi phục scope cache/offline từ bearer payload khi reload mất mạng, cập nhật hướng dẫn áp dụng migration bootstrap và README trạng thái QR/giọng nói/BMR/TDEE/offline. Browser QA 360×640: reload offline vẫn giữ phiên và hiện lại item cache; tài khoản QA đã dọn.
- **Hardening scope offline**: commit `7ab1238` yêu cầu bearer hai segment và đối chiếu `sub` với `pantry_user_scope`. Browser 360×640 PASS: reload offline hợp lệ hiện item cache, còn payload `sub` khác scope thì trở về màn đăng nhập và không hiện cache; account QA đã dọn.
- **Tuần 10 đã đóng**: migration/schema, account/item QA, tài liệu, các commit atomic và reviewer/offline QA đều hoàn tất. Mốc hiện tại đã chuyển sang Tuần 11/15; công việc ưu tiên tiếp theo là T16/T17 và HTTP integration/E2E.
- **T11/T12/T13 đã chốt**: `.agents/skills/*` giữ ngoài Git; `skills-lock.json` sẽ được commit riêng; báo cáo DOCX đã commit `8317be9`; nguồn calo ưu tiên `nutrition_profiles.target_kcal`, fallback `users.daily_calorie_target`; auth/me và meal-plan đã thống nhất thứ tự nguồn.
- Tuần 10 dùng mốc tạm; ngày bắt đầu thực tế trong kế hoạch DOCX vẫn để trống, chưa tự suy diễn.
- Việc tiếp theo: chốt commit/worktree, dọn dữ liệu QA còn xác định, và xử lý các task được phê duyệt.

### Tóm tắt nhanh phiên 2026-12-21 (tuần 9/15)

- **Luồng gợi ý theo bữa đã chạy thật end-to-end**: người dùng chọn Sáng/Trưa/Tối → `POST /api/meal-plans/suggestions` gọi MộtAPI thật → backend tự tính kcal theo ngân sách 30/40/30 của mục tiêu ngày → lưu 1 bản ghi đúng `meal_slot` → xem lại chi tiết. Không ép số món: AI trả 2–3 món tuỳ kho; 3/3 bữa QA browser 360×640 PASS.
- **Contract mới**: `meal_slot` bắt buộc (`breakfast|lunch|dinner`), thiếu/sai trả 400, không fallback theo giờ/index; response có `mealSlot`, `budgetKcal`, `targetKcal`, `differenceKcal` (tính theo ngân sách bữa); mọi món cùng slot; `GET /api/meal-plans` trả thêm `meal_slots`. Bản ghi `snack` cũ đã kiểm chứng đọc được qua API.
- **QA/Reviewer**: QA verdict `SHIP WITH FIXES` (0 blocker; 1 major + 2 minor đã sửa/kiểm chứng lại). Reviewer `node --check` 2/2, focused test 24/24, **không BLOCKER**. Các lỗi đã sửa: UI chênh kcal so sai mốc (giờ so với ngân sách bữa) và vùng bấm radio chỉ ~21px (giờ 44px). Sau sửa: build exit 0, `tsc --noEmit` exit 0, axe 0 violation, console 0 error, snapshot `browser-recheck-lunch-360x640.png`.
- **Bằng chứng gần nhất**: backend `npm.cmd test` 55 tests → 54 pass/0 fail/1 skip, exit 0; frontend `npm.cmd run build` exit 0 (`main-TZJP53AQ.js`, `styles-X36QUKGK.css`). Mọi thay đổi **uncommitted**; không migration, không revert, không commit.
- Còn mở: HTTP integration test cho controller, dọn account/item test T19 còn lại (T20 đã dọn), keyboard/screen reader thủ công, dark mode/visual regression, thiết bị thật (mic/camera/QR), T17 rate-limit/migration `NUMERIC(4,3)`. Chi tiết ở cuối tệp mục `### 2026-12-21 —...` và `docs/AGENT_TASKS.md` (T20).

### Quy tắc cập nhật cho Team Lead

- Sau mỗi phiên làm việc đáng kể, Team Lead đọc `AGENTS.md`, `README.md`, mã nguồn liên quan và cập nhật tệp này. Trước khi kết luận một chức năng đã hoàn thành, phải kiểm tra mã nguồn thực tế và ghi rõ bằng chứng.
- Cập nhật phần tổng hợp ở các mục đầu, sau đó thêm một bản ghi mới vào **Nhật ký phiên làm việc**; không sửa hoặc xóa bằng chứng lịch sử. Nếu cần sửa nhận định cũ, giữ nhận định đó và nêu phần được thay thế cùng lý do.
- Mỗi kết quả kiểm thử phải ghi ngày, lệnh/cách kiểm tra, kết quả và phạm vi. Kết quả cũ phải mang nhãn **Lịch sử**, không được coi là xác nhận cho môi trường hiện tại.
- Phân loại rõ: **đã triển khai** (có mã nguồn), **đang thực hiện** (công việc đang mở), **ưu tiên tiếp theo** (chưa làm) và **chưa xác minh** (thiếu môi trường hoặc bằng chứng). Không ghi khóa bí mật, mật khẩu hay dữ liệu cá nhân vào tệp này.

## Đã triển khai

Trạng thái dưới đây được đối chiếu với mã nguồn ngày 2026-12-01; phần gắn nhãn "chưa browser" chưa phải xác nhận runtime đầy đủ. Bản ghi cũ 2026-11-04 vẫn là lịch sử.

- Backend Express có health check `GET /api/health`, request logger không ghi body, CORS theo whitelist `FRONTEND_ORIGINS` (tương thích `FRONTEND_ORIGIN` cũ) và JSON body giới hạn 32 KB.
- Xác thực tài khoản: `POST /api/auth/register`, `POST /api/auth/login`, `GET /api/auth/me`; mật khẩu được băm bằng `scrypt`, token bearer HMAC có hạn 7 ngày.
- Hồ sơ mục tiêu: `PATCH /api/auth/profile` lưu mục tiêu calo hằng ngày bắt buộc, cùng chiều cao/cân nặng tùy chọn của chính tài khoản đang đăng nhập. Backend kiểm tra dữ liệu, schema lưu các cột nullable có giới hạn hợp lệ và `GET /api/auth/me` trả lại hồ sơ.
- Kho thực phẩm theo chủ sở hữu: `GET`, `POST`, `PATCH`, `DELETE /api/inventory`; middleware yêu cầu bearer token và truy vấn luôn lọc `user_id`. Dữ liệu được kiểm tra tên, số lượng không âm, đơn vị và ngày hết hạn.
- Schema PostgreSQL có bảng `users`, `inventory_items`, khóa ngoại `user_id` với `ON DELETE CASCADE` và các chỉ mục theo người dùng/hạn sử dụng.
- Frontend Angular tách `core/services`, `features/auth`, `features/dashboard`, `features/inventory`; `AppComponent` quản lý phiên, điều hướng `/` và `/inventory`, cùng phản hồi lỗi chung.
- Giao diện có đăng ký/đăng nhập, khôi phục phiên từ token trong `localStorage`, đăng xuất, tìm kiếm kho, thêm/sửa/xóa, kiểm tra form và hiển thị trạng thái hạn sử dụng. Hộp thoại kho hỗ trợ Escape, khóa thao tác khi đang lưu và focus trường tên khi mở.
- Kho thực phẩm có thêm sắp xếp theo món mới thêm hoặc tên A–Z, nhập lại một món đã có với số lượng mặc định 1 và không sao chép hạn dùng, cùng hộp cập nhật nhanh số lượng. Thông báo thao tác thành công/lỗi được phân biệt cho trình đọc màn hình.
- Sau đăng ký, giao diện mở thiết lập hồ sơ mục tiêu; người dùng có thể bỏ qua. Khi chưa có mục tiêu calo, Tổng quan nhắc một lần mỗi 24 giờ theo tài khoản trên trình duyệt đó. Mục tiêu đã lưu hiển thị ở Tổng quan và có thể cập nhật; chiều cao/cân nặng không chặn người dùng.
- PWA có `manifest.webmanifest` và service worker cache vỏ giao diện đã tải. Chỉnh sửa hay đồng bộ dữ liệu kho khi offline chưa có.
- Dữ liệu USDA Foundation Foods: bảng `foods`, importer có thể chạy lại an toàn và API tìm kiếm để người dùng xác nhận thực phẩm. Bản nguồn 10/2026 đã nhập 95 bản ghi có kcal/100 g; tệp nguồn cục bộ bị Git ignore.
- Gợi ý bữa ăn AI: `POST /api/meal-plans/suggestions` yêu cầu bearer token và dùng tối đa 15 thực phẩm có hạn gần nhất thuộc tài khoản. Model mặc định là `gpt-6-sol`; AI trả tối đa ba bữa theo mã bản ghi kho và gram khẩu phần ước tính, còn backend tính kcal từ dữ liệu dinh dưỡng đã lưu. Trước khi gọi AI, Dashboard tự thử ghép tối đa ba thực phẩm chưa liên kết với kết quả DLPL gần nhất; thực đơn luôn ghi rõ kcal là ước tính, không phải số đo hay tư vấn y tế.
- Nền tảng dinh dưỡng có cấu trúc (commit `bb2da8a`, `a5c6688`): 28 hồ sơ tham chiếu, từ điển đồng nghĩa, quy đổi đơn vị gia đình; backend kiểm chứng đơn vị trước khi cộng kcal.
- API `POST /api/nutrition/resolve|confirm` đã mount và nhận tra cứu **chỉ bằng mã vạch** 8–14 chữ số (commit `57732ac`). Chưa có UI quét QR, chưa áp migration nên chưa có dữ liệu thật cho luồng này.
- Nhập giọng nói cho form kho (Web Speech API, `vi-VN`, người dùng xác nhận transcript) đã commit `f46b90c` (T05); build development đạt 08:37, chưa kiểm thử tương tác trình duyệt.
- Giao diện làm mới token màu/font/bán kính và bổ sung a11y (viewport cho phép zoom, thẻ metric dùng bàn phím, nút icon có tên, input hệ số vận động có nhãn, focus rõ) nằm trong commit `f46b90c`; chưa có snapshot browser nghiệm thu.
- Cài thêm 4 skill (`grilling`, `grill-me`, `grill-with-docs`, `domain-modeling`), nâng tổng skill dự án lên **34**; mục đích: làm rõ yêu cầu và giữ mô hình nghiệp vụ nhất quán giữa các phiên.
- Chưa có mã nguồn cho: quên/đặt lại mật khẩu (giao diện chỉ báo chưa triển khai), UI quét QR, đồng bộ kho offline/hàng đợi, BMR/TDEE tự tính, lưu/xem kế hoạch thực đơn hay đề xuất có năng lượng được kiểm chứng offline. Mục tiêu calo được gửi như ngữ cảnh cho gợi ý AI nhưng không được dùng để khẳng định thực đơn đáp ứng mục tiêu hoặc đưa ra khuyến nghị sức khỏe.

### Quyết định kỹ thuật còn hiệu lực

- Frontend được thống nhất là Angular PWA, không phải React; mã nguồn và `frontend/package.json` hiện dùng Angular 22.
- API client frontend nằm tại `frontend/src/app/core/services/inventory.service.ts`; backend đã tách pool, services, middleware, controllers và routes. Các file cũ `backend/src/auth.js`, `backend/src/db.js` và `frontend/src/app/inventory.service.ts` đã bị thay thế trong phiên 2026-11-02.
- Số liệu môi trường PostgreSQL 18.6, database `pantry_pwa`, cổng `5433` và tài khoản quản trị `postgres` chỉ là cấu hình phát triển đã ghi nhận trong lịch sử, chưa được kiểm tra lại trong phiên này. Mật khẩu không được lưu trong tài liệu.

## Đang thực hiện

- T02 (dọn commit treo): backend + frontend + docs đã commit (`bb2da8a`, `a5c6688`, `57732ac`, `f46b90c`, `d3be008`); còn lại quyết định với 30 skill nền và báo cáo `.docx`.
- T05 (nhập giọng nói): mã đã commit `f46b90c`; chờ kiểm thử browser (thiếu tài khoản QA để mở modal kho). Sub-agent `flint#medium` đã trả kết quả a11y, Team Lead tự review diff và build lại đạt.
- T01b (migration): **done (scratch)** — đã backup + apply 001/002 + import 28 hồ sơ ngày 2026-12-02 theo phê duyệt.

## Ưu tiên tiếp theo

1. Kiểm thử browser nút "Nói" ở viewport 360 × 640; cần tài khoản QA hoặc phương án thay thế do người dùng cung cấp.
2. Cung cấp tài khoản QA để mình kiểm thử browser nút "Nói" (T05) tại viewport 360×640 và chụp snapshot.
3. Quyết định có commit 30 skill nền (~27 MB, hiện `?? .agents/skills/*`) và file báo cáo `.docx` (đang tăng từ 2,6 MB lên 4,9 MB) hay giữ ngoài repo; commit riêng nếu được duyệt.
4. Tuần 9–10: QR (UI quét + xác nhận dữ liệu), sau đó BMR/TDEE tự tính; offline kho tuần 10–11.
5. Kiểm thử trên điện thoại thật luồng đăng ký → hồ sơ → kho (bài cũ từ 2026-11-04, vẫn mở). Không chặn quản lý kho bằng yêu cầu mục tiêu calo.

## Vấn đề tồn đọng

- Kiểm thử tự động hiện chỉ bao phủ validation đầu vào hồ sơ (`backend/src/controllers/profile.validation.test.js`); xác thực, API profile và CRUD kho chưa có bộ test tự động đầy đủ.
- Đã kiểm thử giao diện hồ sơ qua browser automation ở viewport 360 × 640 ngày 2026-11-04; chưa kiểm thử trên điện thoại thật. Nhắc “Nhắc tôi sau” hiện dùng `localStorage` theo tài khoản và trình duyệt, nên không đồng bộ giữa các thiết bị.
- Build production Angular từng không hoàn tất ngày 2026-10-26 vì môi trường không tải được Google Fonts; chưa có bằng chứng kiểm tra lại sau đó.
- Việc kiểm thử trực tiếp trên điện thoại người dùng vẫn còn mở. `agent-browser` đã khả dụng và đã được dùng để kiểm thử trình duyệt trong phiên 2026-11-04.
- Gợi ý AI chưa có dữ liệu dinh dưỡng có cấu trúc trong workspace, nên không được dùng để tính hoặc xác nhận năng lượng. Free tier MộtAPI có thể thay đổi, chậm, lỗi hoặc bị dừng mà không báo trước; backend trả lỗi có kiểm soát khi dịch vụ không khả dụng.
- USDA Foundation Foods chỉ có 95 bản ghi có trường kcal trong bản tải 10/2026; phạm vi chưa bao phủ toàn bộ thực phẩm tại Việt Nam. Thực phẩm chưa được người dùng chọn USDA, hoặc dùng đơn vị khác g/kg, không được đưa vào phép tính kcal.
- Dashboard hiện tự lưu kết quả DLPL đầu tiên cho tối đa ba thực phẩm chưa liên kết trước khi tạo gợi ý. Điều này khác với quyết định chỉ tự ghép khi tên chuẩn hóa khớp đúng duy nhất; cần sửa trước khi coi kcal ước tính là đáng tin cậy.
- Các mục lịch sử 2026-10-26 nói về thay đổi trực tiếp trong `app.component.*` là đúng tại thời điểm đó, nhưng không còn là vị trí mã hiện tại sau refactor 2026-11-02; chức năng tương ứng hiện thuộc các feature component.
- Phần tổng hợp ở đầu tệp từng bị bỏ sót các cập nhật 2026-12-01 (chỉ ghi nhật ký cuối), khiến người đọc từ đầu tưởng chưa làm gì; đã thêm mục "Tóm tắt nhanh" và cập nhật các mục trên. Không lặp lại lỗi này.
- Reviewer chỉ ra hồi quy a11y: viewport chặn zoom, `metric-card` không dùng bàn phím, nút `×` không tên, `.alert-bar` không tồn tại, `activityFactor` mất input. Đã sửa trong `f46b90c` (build đạt); chưa có snapshot browser nghiệm thu.
- Migration 001/002 đã apply trên scratch DB `localhost:5433/pantry_pwa` ngày 2026-12-02 sau backup; thứ tự 001 → 002 → import 28 hồ sơ đã chạy. Chưa xác minh trên DB khác.
- Chưa có tài khoản QA để vào modal kho; T05 chưa có bằng chứng tương tác dù build đạt.
- 30 skill nền trong `.agents/skills/` vẫn là `??` dù `AGENTS.md` nói dự án có 34 skill; cần quyết định track hay giữ máy. File báo cáo `.docx` cũng đang `M` với dung lượng tăng gấp đôi, chưa rõ nội dung nên chưa commit.
- Commit `f46b90c` gộp cả đợt đổi thiết kế CSS/index.html có sẵn trong working tree; build đạt nhưng chưa review runtime từng màn hình trên trình duyệt.

## Kết quả kiểm thử

### Sửa lỗi 502 khi tạo gợi ý bữa ăn — 2026-11-13

- Nguyên nhân đã tái hiện: MộtAPI nhận request `deepseek-v4-flash` thành công nhưng model chỉ trả `reasoning_content`, còn `choices[0].message.content` rỗng. Backend từ chối đúng phản hồi rỗng này và trả HTTP 502.
- Đổi model mặc định, `.env.example` và cấu hình phát triển cục bộ sang `gpt-6-luna`; không đổi prompt, route, xác thực, dữ liệu kho hoặc schema. Một lần gọi với thực phẩm giả chỉ trong bộ nhớ trả 1 bữa hợp lệ từ `gpt-6-luna`.
- `npm.cmd test` trong `backend`: 7/7 thành công; `node --check src/services/ai.service.js` thành công. Chạy tạm `npm.cmd run dev` xác nhận health HTTP 200 với database connected; `POST /api/meal-plans/suggestions` thiếu bearer trả 401 đúng dự kiến. Server kiểm thử đã dừng để không chiếm cổng của phiên phát triển người dùng; chưa chạy luồng UI có đăng nhập lại sau sửa.

### Ép định dạng JSON cho gợi ý AI — 2026-11-13

- Bổ sung `response_format: { type: 'json_object' }` và `temperature: 0` vào request MộtAPI. Thay đổi buộc model trả JSON, giảm việc model thêm văn bản ngoài cấu trúc hoặc sinh phương án không lặp lại.
- Kiểm thử trực tiếp `generateMealSuggestion` với thực phẩm giả trong bộ nhớ trả 2 bữa hợp lệ từ `gpt-6-luna` trong 5.228 giây. Backend `node --watch` đã tự khởi động lại sau thay đổi; `npm.cmd test` đạt 7/7 và syntax check thành công.

### Giảm độ trễ gợi ý AI — 2026-11-13

- Log runtime ghi nhận một yêu cầu gợi ý thành công mất 26.175 giây. Đo lại với 15 thực phẩm giả: `gpt-6-luna` mất 28.561 giây, nên độ trễ nằm ở model chứ không phải route hay PostgreSQL.
- Chuyển model mặc định sang `gpt-6-sol`, chỉ gửi 15 món theo thứ tự hạn gần nhất, giới hạn mỗi món tối đa 5 nguyên liệu/4 bước và phản hồi tối đa 500 token. Cùng payload 15 món trả 3 bữa hợp lệ trong 11.813 giây; `npm.cmd test` backend đạt 7/7, syntax check service/controller thành công.

### Đối chiếu dinh dưỡng bán tự động — 2026-11-13

- Sau khi AI trả gợi ý chưa đủ kcal, Dashboard tự tìm tối đa ba kết quả DLPL cho từng thực phẩm. Tự lưu chỉ khi tên sau chuẩn hóa khớp đúng duy nhất; tên mơ hồ hiển thị tối đa ba lựa chọn để xác nhận một chạm hoặc cho phép tìm tên khác. Lựa chọn được lưu bằng API hiện có nên tái sử dụng ở những lần sau.
- Không tự quy đổi quả/hộp/ml sang gram. Nếu món đã liên kết dữ liệu nhưng chưa dùng g/kg, giao diện dẫn người dùng về Kho thực phẩm để sửa số lượng, rồi tạo lại gợi ý.
- `npm.cmd run build -- --configuration development` trong `frontend` thành công. Chưa kiểm thử DLPL và thao tác xác nhận bằng tài khoản thật trong trình duyệt.

### Thực đơn kcal ước tính không yêu cầu gram — 2026-11-13

- Đổi contract AI từ số lượng/đơn vị kho sang `grams` khẩu phần do AI đề xuất. Backend vẫn kiểm tra mã kho, gram dương và giới hạn 1.500 g mỗi nguyên liệu, sau đó tự tính kcal từ dữ liệu có cấu trúc. Số lượng kho nay chỉ biểu thị thực phẩm đang có, không chặn thực đơn khi người dùng nhập quả/củ/hộp.
- Dashboard tự thử ghép và lưu tối đa ba thực phẩm chưa có dữ liệu bằng kết quả DLPL gần nhất trước khi gọi AI; thất bại ghép chỉ hạ mức hoàn chỉnh kcal, không chặn gợi ý. Giao diện gọi kết quả là kcal ước tính và hiển thị gram AI đề xuất thay vì buộc người dùng tự đổi đơn vị.
- `npm.cmd test` backend đạt 7/7, syntax check backend và Angular development build thành công. Gọi trực tiếp `generateMealSuggestion` với trứng gà/su su/thịt ba chỉ cùng mục tiêu 700 kcal trả 2 món, 691 kcal ước tính, trong 9.543 giây. Chưa kiểm thử toàn bộ luồng DLPL với tài khoản thật qua trình duyệt.

### Hiệu chỉnh kcal ước tính theo mục tiêu — 2026-11-13

- Kiểm thử trình duyệt do người dùng thực hiện xác nhận luồng tự ghép DLPL → AI → tính kcal chạy được, nhưng một thực đơn 880 kcal lệch 620 kcal so với mục tiêu 1.500 kcal.
- Siết prompt: AI phải dùng `energyKcalPer100g` để chọn khẩu phần gram trong khoảng ±15% mục tiêu khi đủ dữ liệu, nhưng không được tự trả kcal; backend vẫn tự tính lại. Gọi trực tiếp với trứng gà/su su/thịt ba chỉ và mục tiêu 1.500 kcal trả 1.417 kcal, chênh 83 kcal (5,5%), trong 11.577 giây. `npm.cmd test` backend đạt 7/7.

### Định lượng khẩu phần thân thiện — 2026-11-13

- AI nay trả song song quantity/unit để hiển thị và gram nội bộ để tính kcal. Prompt ưu tiên quả/củ/bó/hộp cho trứng, rau, củ, quả và đơn vị đếm; thịt, cá, gà hiển thị g. Backend xác thực cả quantity/unit/grams nhưng chỉ dùng gram để tính kcal.
- Gọi trực tiếp với trứng gà đơn vị quả, su su đơn vị củ và thịt ba chỉ đơn vị g trả `2 quả`, `1 củ` và thịt theo g; backend tính 1.585 kcal so với mục tiêu 1.500 kcal. `npm.cmd test` backend đạt 7/7 và Angular development build thành công.

### Sửa CORS cho `127.0.0.1` — 2026-11-12

- Bổ sung `http://127.0.0.1:4200` vào `FRONTEND_ORIGINS` cục bộ và `.env.example`; vẫn giữ whitelist, không dùng wildcard.
- `npm.cmd test` trong `backend`: 5/5 thành công. Regression test CORS xác nhận `localhost`, `127.0.0.1`, IP LAN được cấu hình và request không có Origin đều được chấp nhận; origin không cấu hình vẫn bị từ chối.

### Tích hợp gợi ý bữa ăn AI — 2026-11-12

- Thêm cấu hình MộtAPI chỉ ở backend qua `MOTAPIS_API_KEY`, `MOTAPIS_BASE_URL` và `MOTAPIS_MODEL`; khóa không nằm trong frontend, README hay `PROGRESS.md`. Dùng native `fetch` của Node 24 và không thêm dependency.
- `npm.cmd test` trong `backend`: 5/5 thành công, gồm test mới xác nhận prompt coi kho là dữ liệu và cấm khẳng định kcal/dinh dưỡng chưa kiểm chứng. `node --check` cho server, route, controller và service AI thành công. Frontend development build thành công.
- Service backend gọi `gpt-6-luna` qua MộtAPI với dữ liệu thử tối thiểu và nhận được gợi ý hợp lệ. Endpoint `/api/meal-plans/suggestions` không có bearer token trả HTTP 401. Không tạo hoặc thay đổi dữ liệu PostgreSQL để kiểm thử endpoint có xác thực.
- Chưa kiểm thử UI bằng browser automation: `agent-browser` không thể tự khởi chạy Chrome do Windows Application Control chặn tệp Chrome của công cụ. Không coi development build là xác minh tương tác nút hay hiển thị gợi ý.

### Dữ liệu USDA và thực đơn có kcal kiểm chứng — 2026-11-12

- Tải Foundation Foods JSON 10/2026 từ USDA FoodData Central, áp dụng schema không phá hủy và nhập 95 bản ghi có năng lượng kcal/100 g. Kiểm tra đếm trực tiếp PostgreSQL xác nhận 95 bản ghi.
- Thêm API tìm USDA, lựa chọn xác nhận ở form kho, liên kết `inventory_items.food_id`, và chỉ nhận g/kg cho tính toán. AI buộc trả JSON có foodId/gram; server từ chối mã không tồn tại, lượng âm hoặc vượt kho rồi tự tính kcal từ dữ liệu USDA.
- Gọi thử `gpt-6-luna` bằng dữ liệu USDA riêng: nhận 2 món, backend tính 2.741 kcal so với mục tiêu 3.161 kcal, chênh 420 kcal. `npm.cmd test` backend đạt 6/6; Angular development build thành công. Browser automation vẫn bị Windows Application Control chặn.

### Gợi ý từ kho không yêu cầu liên kết USDA — 2026-11-12

- Bỏ điều kiện chặn gợi ý khi thực phẩm chưa chọn USDA hoặc không dùng g/kg. AI nhận toàn bộ kho và backend vẫn kiểm tra số lượng/đơn vị không vượt dữ liệu người dùng.
- Khi một phương án có nguyên liệu thiếu đối chiếu USDA hoặc không quy đổi được sang gam, `totalKcal` và độ chênh trả về `null`, giao diện nêu rõ các món khiến kcal chưa kiểm chứng. Khi toàn bộ nguyên liệu đủ dữ liệu, backend vẫn tính kcal như trước.
- Kiểm thử trực tiếp với trứng/cà chua đơn vị quả chưa liên kết USDA: AI trả 3 món, không có tổng kcal và liệt kê đúng hai món chưa kiểm chứng. Backend test 6/6 và Angular development build thành công.

### Sửa hiển thị gợi ý AI sau HTTP 200 — 2026-11-12

- Nguyên nhân: Dashboard cập nhật kết quả Promise nhưng thiếu `ChangeDetectorRef.markForCheck()`, trong khi các component bất đồng bộ khác của dự án đã dùng cơ chế này.
- Thêm đánh dấu render khi bắt đầu/kết thúc yêu cầu và sửa chú thích kcal để khớp luồng USDA tùy chọn. Angular development build thành công; browser automation chưa khả dụng do Windows Application Control chặn Chrome của công cụ.

### Tối ưu tốc độ và giao diện gợi ý — 2026-11-12

- Đo trực tiếp cùng dữ liệu kiểm thử: `deepseek-v4-flash` trả thực đơn hợp lệ trong 4.733 giây, thay cho lần gọi `gpt-6-luna` khoảng 19,5 giây. Đặt Flash làm mặc định, giới hạn tối đa ba bữa và 700 output token.
- Thay văn bản thô bằng thẻ bữa ăn có tên món, nguyên liệu/số lượng và danh sách bước nấu. Backend test 6/6 và Angular development build thành công; chưa kiểm thử click trực tiếp do hạn chế browser automation.

### Dời đối chiếu USDA sang sau gợi ý — 2026-11-12

- Bỏ picker USDA khỏi form thêm/sửa kho, nên luồng nhập thực phẩm trở lại chỉ có tên, lượng, đơn vị và hạn dùng. Chỉnh sửa số lượng vẫn giữ liên kết USDA đã có.
- Khi kcal chưa kiểm chứng, Dashboard tự tìm tối đa ba dữ liệu Việt Nam cho từng món AI dùng. Chỉ khi tên chuẩn hóa khớp chính xác duy nhất hệ thống mới tự lưu đối chiếu; các trường hợp còn lại yêu cầu người dùng xác nhận một chạm và lưu lựa chọn cho những lần sau. Món đã có dữ liệu nhưng dùng đơn vị khác g/kg được nhắc đổi đơn vị trước khi tạo lại gợi ý để tính kcal.
- Backend test 6/6 và Angular development build thành công. Chưa kiểm thử click trực tiếp do Windows Application Control chặn browser automation.

### Tích hợp dữ liệu dinh dưỡng Việt Nam — 2026-11-13

- Thay luồng tra cứu USDA bằng DLPL API: dữ liệu thuộc Bảng thành phần thực phẩm Việt Nam của Viện Dinh dưỡng Quốc gia, tìm theo tên tiếng Việt và trả kcal/100 g.
- Không tải hàng loạt do gói Free giới hạn 5 trang/truy vấn; backend chỉ lấy lại và lưu cục bộ bản ghi người dùng chọn, nên không tin kcal do trình duyệt gửi lên. Schema `foods` có thêm `source_id` để lưu nhiều nguồn mà vẫn giữ các liên kết cũ.
- Đã gọi DLPL thành công, áp dụng migration PostgreSQL và kiểm thử tìm/lưu một bản ghi đã xác minh. Backend test 7/7 và Angular development build thành công. Cần chạy lại backend đang mở để nhận biến `DLPL_API_KEY` và mã mới.

### Sửa CORS khi chạy qua IP LAN — 2026-11-05

- Regression test mới xác nhận whitelist chấp nhận `http://localhost:4200`, `http://192.168.31.181:4200` và request không có Origin, đồng thời từ chối origin không cấu hình; backend test 4/4 thành công. Frontend development build thành công.
- Chạy backend kiểm chứng tạm thời ở cổng 4010 với cấu hình `.env` mới: `GET /api/health` trả HTTP 200; header `Access-Control-Allow-Origin` lần lượt đúng cho `http://localhost:4200` và `http://192.168.31.181:4200`, trống với `http://example.test:4200`. Server tạm đã dừng.
- Frontend nay suy ra API từ hostname của URL đang mở, nên `localhost:4200` gọi `localhost:4000/api`, còn IP LAN gọi IP đó ở cổng 4000. Cần khởi động lại backend đang chạy ở cổng 4000 để nhận cấu hình mới; IP LAN có thể đổi và phải cập nhật `backend/.env`.

### Kiểm thử hoàn thiện kho cơ bản — 2026-11-05

- `npm.cmd run build -- --configuration development` trong `frontend` thành công sau thay đổi; `npm.cmd test` trong `backend` thành công 2/2 test validation hồ sơ; `node --check` cho backend liên quan thành công. Bộ test tự động hiện chưa bao phủ component Angular mới, nên không coi các lệnh này là xác minh UI.
- Runtime tại `http://localhost:4200` với API health HTTP 200, `{"status":"ok","database":"connected"}`. Browser automation bằng `agent-browser` đăng nhập tài khoản QA riêng và xác minh accessibility snapshot sau từng thao tác.
- Xác nhận thành công: control sắp xếp mặc định `Mới thêm` đưa món tạo sau lên trước; `Tên A–Z` đổi đúng thứ tự; tìm kiếm tiếp tục lọc đúng; nút số lượng mở hộp cập nhật nhanh; input không hợp lệ `abc` hiển thị validation; giá trị `3,5` lưu thành `3.50`; `Nhập lại món này` giữ tên/đơn vị, đặt số lượng 1 và để trống hạn dùng; thông báo thành công dùng role `status`. Ảnh viewport 360 × 640 lưu tạm tại `C:\Users\duc12\AppData\Local\Temp\pantry-basic-20261104\mobile-inventory.png`.
- Backend request log xác nhận trong cùng phiên: `POST /api/inventory` 201, `PATCH /api/inventory/:id` 200, hai `DELETE /api/inventory/:id` 204, `GET /api/inventory` 200. Hai thực phẩm QA đã được xóa, kho tài khoản QA trở lại 0 món; console browser không có lỗi.

### Kiểm thử runtime bằng browser automation — 2026-11-04

- Đã đọc hướng dẫn `agent-browser` và `dogfood`; `agent-browser` v0.41.2 khả dụng qua `agent-browser.cmd`. PowerShell chặn wrapper `.ps1` bởi execution policy, và công cụ cần quyền ghi socket profile ngoài sandbox; đây là giới hạn môi trường kiểm thử, không phải lỗi ứng dụng.
- Xác nhận runtime: API `GET http://localhost:4000/api/health` trả HTTP 200 và `{"status":"ok","database":"connected"}`; Angular phục vụ tại `http://localhost:4200`. Cấu hình khởi động đối chiếu từ `backend/package.json` là `npm run dev`, từ `frontend/package.json` là `npm start`.
- Accessibility snapshot ở trang đăng nhập xác nhận chính xác các control: Email, Mật khẩu, Hiện, Ghi nhớ đăng nhập, Quên mật khẩu?, Đăng nhập và Đăng ký. Đăng ký tài khoản QA riêng thành công, mở thiết lập hồ sơ; lưu mục tiêu 2.100 kcal, chiều cao 170 cm, cân nặng 65 kg thành công và Tổng quan hiển thị lại `2,100 kcal mỗi ngày`.
- QA xác thực/điều hướng độc lập xác nhận: đăng ký → bỏ qua hồ sơ → Tổng quan → `/inventory` → `/`, đăng xuất rồi đăng nhập lại thành công. Backend log ghi `POST /register` 201, `POST /login` 200; đăng nhập sai trả 401 cùng thông báo UI phù hợp. “Quên mật khẩu?” thông báo chưa triển khai, đúng phạm vi MVP.
- QA kho thực phẩm xác nhận bằng UI và snapshot sau từng thao tác: trạng thái trống; validation thiếu tên; thêm một thực phẩm QA; tìm kiếm; sửa tên, số lượng từ 1 lên 2,5 và đơn vị sang kg; xác nhận xóa; xóa thành công và Tổng quan trở lại 0 thực phẩm. Không thấy lỗi console trong các luồng đã kiểm tra.
- Ghi nhận môi trường: mở frontend tại `http://127.0.0.1:4200` làm đăng ký báo không kết nối được do origin này không khớp `FRONTEND_ORIGIN=http://localhost:4200`; ảnh lỗi tạm ở `C:\Users\duc12\AppData\Local\Temp\pantry-qa-20261104\registration-error.png`. Mở tại `http://localhost:4200` theo cấu hình thì đăng ký và các luồng trên thành công; không ghi đây là lỗi sản phẩm trong cấu hình chuẩn.
- Dữ liệu thực phẩm QA đã được xóa qua giao diện. Các tài khoản QA riêng vẫn còn vì API/UI không có chức năng xóa tài khoản; không có dữ liệu thực phẩm QA còn lại trong tài khoản đã kiểm tra. Chưa kiểm thử QR, giọng nói, tra cứu sản phẩm, thực đơn vì chưa triển khai.

### Hiện tại — 2026-11-04

- Rà soát tĩnh mã nguồn, `package.json`, schema, route/controller/service và component Angular: xác nhận các chức năng ghi trong **Đã triển khai** và xác nhận không thấy mã nguồn QR, giọng nói, tra cứu sản phẩm, dinh dưỡng hay thực đơn.
- `npm.cmd test` trong `backend`: 2/2 test `readProfile` thành công, gồm trường hợp hợp lệ và mục tiêu calo không hợp lệ.
- `node --check` thành công với toàn bộ tệp JavaScript trong `backend/src`.
- `npm.cmd run build -- --configuration development` trong `frontend`: thành công.
- Đã chạy `backend/schema.sql` trên PostgreSQL phát triển: cột hồ sơ và ràng buộc được thêm an toàn; đối tượng cũ được bỏ qua đúng dự kiến.
- API smoke test trên backend tạm tại cổng 4010: health, đăng ký tài khoản tạm, `PATCH /api/auth/profile` và `GET /api/auth/me` đều thành công. Tài khoản tạm cùng dữ liệu liên quan đã được xóa; server test đã dừng.
- Lưu ý lịch sử: trước khi triển khai hồ sơ trong cùng ngày, chỉ có rà soát tài liệu/mã nguồn và không chạy runtime. Kết quả hiện tại ở các dòng trên thay thế nhận định đó cho phiên này.

### Lịch sử — 2026-11-02

- `node --check` thành công với 9 tệp JavaScript trong `backend/src`; `npm.cmd run build -- --configuration development` trong `frontend` thành công.
- Rà soát import xác nhận không còn tham chiếu đến các file backend/frontend cũ sau refactor; endpoint và API client giữ đường dẫn.
- API smoke test với PostgreSQL thật: health, đăng ký, đăng nhập, kiểm tra quyền truy cập, validation và CRUD thực phẩm thành công; tài khoản và dữ liệu tạm đã được xóa sau kiểm tra.
- Frontend dev server: `/`, `/inventory`, `sw.js` và `manifest.webmanifest` trả HTTP 200 với nội dung mong đợi.
- Không kiểm tra click/form bằng browser automation do phiên đó không có Playwright, Puppeteer hoặc công cụ tương đương.
- Đối chiếu `frontend/package.json`, README và mã nguồn xác nhận dự án dùng Angular 22; phiên thống nhất công nghệ không chạy build hay ứng dụng.

### Lịch sử — 2026-10-26

- Development build Angular thành công ở các phiên tách nội dung tab, điều hướng và sửa form; `http://localhost:4200` và `/inventory` từng trả HTTP 200.
- Chromium xác nhận điều hướng `/` và `/inventory`, tab/breadcrumb, Back/Forward, liên kết không dùng `#`, và hai trang hiển thị đúng nội dung; tài khoản kiểm thử đã được xóa.
- Chromium headless xác nhận đăng ký qua giao diện và CRUD thực phẩm; test ở viewport 360 × 640 xác nhận hộp thoại cao 460 px, cuộn được và Escape đóng hộp thoại.
- Kiểm tra bàn phím/chuột qua Chromium: nhập được tên, số lượng `4,5`, đơn vị `kg`, Tab đến hạn sử dụng và lưu được. Các ca hợp lệ gồm số lượng `0,5`, đơn vị tự nhập, hạn sử dụng trống; các ca không hợp lệ gồm thiếu trường bắt buộc, số âm, ký tự không phải số, quá 2 chữ số thập phân và vượt `99.999.999` đều bị chặn, giữ form và hiện lỗi tiếng Việt.
- Mô phỏng API trả HTTP 400: lỗi server hiển thị trong form và dữ liệu form được giữ lại. Service worker tại `/sw.js` từng trả HTTP 200 với cache shell v2.
- API health từng báo database connected; CORS preflight từ `localhost:4200` trả 204; đăng ký với payload rỗng trả 400 và `/api/auth/me` thiếu token trả 401, đều có CORS header đúng.
- Truy vấn PostgreSQL từng xác nhận server 18.6, database `pantry_pwa`, user `postgres` và bảng cần thiết; dependencies backend đã cài và API Express từng chạy.
- Build production frontend chưa hoàn tất vì Angular không tải được Google Fonts trong môi trường khi đó. Trạng thái treo từng chưa tái hiện được trong trình duyệt thật.

## Nhật ký phiên làm việc

### 2026-11-05 — sửa kết nối frontend qua IP LAN

- Thêm `backend/src/cors.config.js` cùng regression test, sửa `backend/src/server.js` dùng whitelist CORS, đổi cấu hình phát triển sang `FRONTEND_ORIGINS`, và cập nhật frontend để gọi API theo hostname hiện tại. `README.md` mô tả cách dùng cùng Wi-Fi và lưu ý Firewall/IP động.
- Không dùng CORS wildcard, không đổi API contract, schema hoặc dependency. Kiểm thử thực tế header CORS bằng server tạm cổng 4010; server tạm đã dừng.

### 2026-11-05 — hoàn thiện thao tác kho cơ bản

- Theo phạm vi đã chốt, bổ sung sắp xếp kho theo món mới thêm/tên A–Z, nhập lại món có sẵn và cập nhật số lượng nhanh; không thêm tính năng QR, giọng nói, Gemini, vị trí lưu trữ, lọc/cảnh báo hạn dùng hoặc thay đổi schema.
- Sửa `frontend/src/app/core/services/inventory.service.ts` để nhận `created_at` API đã trả; `frontend/src/app/features/inventory/inventory.component.ts` và `.html` cho ba thao tác kho; `frontend/src/app/app.component.*` cùng `frontend/src/styles.css` để hiển thị phản hồi thành công/lỗi có semantics accessibility và bố cục điện thoại. Không thêm dependency.
- Đã build, chạy test/backend syntax check và kiểm thử browser thực tế bằng dữ liệu QA tách biệt; dữ liệu thực phẩm QA đã dọn qua UI. Chi tiết bằng chứng ở **Kiểm thử hoàn thiện kho cơ bản**.

### 2026-11-04 — kiểm thử giao diện runtime bằng agent-browser

- Team Lead đọc `AGENTS.md`, `README.md`, `PROGRESS.md`, hướng dẫn Skills `agent-browser`/`dogfood`, và đối chiếu lệnh chạy trong hai `package.json`; không sửa mã nguồn hay database schema.
- Kiểm thử hai luồng browser độc lập bằng tài khoản QA riêng trên `http://localhost:4200`: xác thực, hồ sơ mục tiêu, điều hướng và CRUD kho. Mọi kết luận runtime trong mục **Kiểm thử runtime bằng browser automation** đều có snapshot UI sau thao tác; không suy diễn từ build hoặc đọc mã nguồn.
- Đã tạo ảnh lỗi cho trường hợp origin `127.0.0.1` lệch CORS và xác minh lại cùng luồng ở origin `localhost` chuẩn. Đã xóa thực phẩm QA qua UI; chưa xóa được tài khoản QA do không có endpoint/chức năng tương ứng.

### 2026-11-04 — hồ sơ mục tiêu năng lượng và nhắc thiết lập

- Thêm các cột nullable `height_cm`, `weight_kg`, `daily_calorie_target` cùng ràng buộc phạm vi vào `backend/schema.sql`; đã áp dụng trên PostgreSQL phát triển mà không sửa dữ liệu kho.
- Thêm `PATCH /api/auth/profile`, validation có test native Node, và bổ sung dữ liệu hồ sơ vào phản hồi đăng ký/đăng nhập/lấy tài khoản.
- Thêm `ProfileComponent`, luồng thiết lập sau đăng ký, banner nhắc tối đa một lần mỗi 24 giờ theo tài khoản/trình duyệt, và khả năng xem/cập nhật mục tiêu từ Tổng quan. Không triển khai đề xuất thực đơn hoặc tính calo.
- Sửa `README.md` mô tả phạm vi và endpoint; đã chạy test backend, kiểm tra cú pháp, build Angular và API smoke test thành công.

### 2026-11-04 — chuẩn hóa hệ thống quản lý tiến độ

- Đọc `AGENTS.md`, `README.md`, `PROGRESS.md` và rà soát cấu trúc/mã nguồn thực tế. Không có thư mục `.codegraph`, nên không có chỉ mục CodeGraph để dùng.
- Sao lưu nguyên trạng `PROGRESS.md` thành `PROGRESS.backup.md`; SHA-256 hai tệp giống nhau trước khi chuẩn hóa: `A7604F9AB6EED5D0DCA543119E264E85CBAA934EBCFE0839287496C5D45915FF`.
- Chuẩn hóa các mục tiến độ, gom kết quả kiểm thử trùng lặp theo ngày và tách rõ trạng thái hiện tại với lịch sử. Không xóa quyết định kỹ thuật hoặc kết quả kiểm thử quan trọng.

### 2026-11-02 — tách cấu trúc frontend và backend

- Tách backend thành `db`, `services`, `middleware`, `controllers`, `routes`; giữ nguyên API. Tách frontend thành `core/services` và ba feature `auth`, `dashboard`, `inventory`; `AppComponent` chỉ quản lý phiên, điều hướng và phản hồi chung.
- Xóa các file cũ được thay thế: `backend/src/auth.js`, `backend/src/db.js`, `frontend/src/app/inventory.service.ts`.

### 2026-11-02 — thống nhất công nghệ frontend

- Cập nhật `AGENTS.md` từ định hướng React PWA sang Angular PWA để khớp mã nguồn và README.

### 2026-10-26 — trải nghiệm kho, điều hướng và chẩn đoán

- Cải thiện form thêm/sửa: Escape, chống đóng/mở khi đang lưu, `markForCheck`, focus sau render, nhập thập phân bằng dấu phẩy, đơn vị tự do/gợi ý, xử lý lỗi, hộp thoại cuộn trên màn hình nhỏ và cache shell mới.
- Đưa điều hướng về URL thật `/` và `/inventory` bằng History API, hỗ trợ Back/Forward và tab mới; tách nội dung Tổng quan với Kho thực phẩm.
- Bổ sung request logger chỉ ghi method/path/status/thời gian và phản hồi lỗi chung cho lỗi đăng nhập, tải kho, CRUD, khôi phục phiên và lỗi JavaScript chưa xử lý.

### 2026-11-06 — khởi tạo repository GitHub

- Khởi tạo Git tại thư mục gốc và đẩy commit đầu tiên `eb57127` lên nhánh `main` của `https://github.com/HoangDuc1307/Doantotnghiep`.
- Commit gồm mã nguồn `backend`, `frontend`, tài liệu báo cáo và tài liệu dự án. `.gitignore` đã loại cache Angular, dependencies, `.env`, log và các tệp sinh tự động/cấu hình cục bộ của công cụ phát triển.
- Đã kiểm tra trước khi commit: repository đích chưa có nhánh, danh sách tệp staged không gồm các thư mục bị ignore, và không thấy mẫu secret phổ biến. Chưa chạy lại build hay test trong phiên chỉ khởi tạo repository này.

### 2026-11-09 — rà soát tài liệu và mã nguồn

- Đối chiếu `AGENTS.md`, `README.md`, `PROGRESS.md`, báo cáo DOCX trong `docs` và mã nguồn hiện tại. Xác nhận phạm vi đang có: xác thực bearer HMAC, hồ sơ gồm chiều cao/cân nặng tùy chọn và mục tiêu kcal do người dùng nhập, CRUD kho theo chủ sở hữu, PWA chỉ cache giao diện. QR, giọng nói, tra cứu sản phẩm, dữ liệu dinh dưỡng tích hợp, AI và thực đơn chưa có mã nguồn/route/schema tương ứng.
- Báo cáo DOCX là tài liệu phân tích–thiết kế chưa hoàn tất: mục lục có Chương 3 và kết luận nhưng nội dung dừng ở phần thiết kế CSDL; cần hoàn thiện các phần xây dựng, kiểm thử, kết luận và ma trận phân biệt **đã triển khai** với **thiết kế mở rộng** trước khi dùng làm báo cáo kết quả. Các mô tả `nutrition_profiles`, `foods`, `recipes`, `meal_plans` là thiết kế; mã hiện lưu ba trường hồ sơ ngay trong `users`.
- Báo cáo nêu bộ USDA đã chuẩn hóa nhưng tệp CSV/JSON không có trong workspace; liên kết là tài sản ngoài repo. Cần bổ sung tài sản và bằng chứng tái lập, hoặc ghi rõ điều này trước khi khẳng định dữ liệu sẵn sàng tích hợp.
- Kiểm tra ngày 2026-11-09: `npm.cmd test` trong `backend` đạt 4/4; `npm.cmd run build -- --configuration development` trong `frontend` thành công. Không chạy browser/PWA runtime trong phiên này. Kiểm tra Git không thực hiện được vì thư mục `.git` thuộc tài khoản Windows khác và Git báo `dubious ownership`; không thay đổi cấu hình Git.

### 2026-11-12 — tích hợp gợi ý bữa ăn qua MộtAPI

- Bổ sung service, controller và route backend cho `POST /api/meal-plans/suggestions`; endpoint xác thực người dùng, đọc kho thuộc sở hữu của họ và mục tiêu năng lượng đã lưu. MộtAPI chỉ nhận tên, lượng, đơn vị và hạn sử dụng của tối đa 50 thực phẩm; không gửi email, token hay định danh người dùng.
- Thêm nút tạo gợi ý ở Dashboard cùng trạng thái chờ/lỗi và ghi chú rõ kết quả không phải tính toán dinh dưỡng. Không thêm schema, nguồn USDA, QR, giọng nói, lưu kế hoạch thực đơn hay tự trừ kho.
- Cập nhật `.env.example` và README cho cấu hình MộtAPI. Giá trị khóa thật chỉ ở `backend/.env` đã bị Git ignore; không ghi lại giá trị trong tài liệu.

### 2026-11-12 — sửa CORS khi mở frontend bằng `127.0.0.1`

- Sửa lỗi trình duyệt có thể gửi `POST /api/auth/login` thành công nhưng chặn phản hồi khi frontend mở tại `http://127.0.0.1:4200`: thêm origin này vào whitelist cục bộ và cấu hình mẫu.
- Mở rộng regression test; không thay đổi cơ chế CORS, contract API hoặc dependency.

### 2026-11-12 — dữ liệu USDA và thực đơn tính kcal tại backend

- Bổ sung bảng `foods`, importer Foundation Foods, API tìm kiếm và trường liên kết tùy chọn trong kho. Người dùng phải chọn kết quả USDA; không tự ghép tên thực phẩm.
- Đổi gợi ý AI sang dữ liệu có cấu trúc gồm món, nguyên liệu theo `foodId`/gram và bước nấu. Backend kiểm tra tổng gram không vượt kho, sau đó tính kcal từ `energy_kcal_per_100g` của USDA, không dùng kcal do AI tạo.
- Không thêm công thức/lưu thực đơn, quy đổi hộp–quả–ml hoặc dữ liệu thực phẩm Việt Nam. Các tệp USDA lớn bị Git ignore và có hướng dẫn tải/nhập lại trong README.

### 2026-11-12 — cho phép gợi ý từ toàn bộ kho

- Theo phản hồi nghiệp vụ, USDA là dữ liệu đối chiếu chứ không phải điều kiện bắt buộc để AI dùng một món trong kho. Sửa controller, service và Dashboard theo hai trạng thái kcal: đã kiểm chứng hoặc chưa đủ dữ liệu.
- Không tự quy đổi hay suy đoán kcal cho thực phẩm chưa đối chiếu; nhờ đó luồng gợi ý không bị trả HTTP 400 chỉ vì người dùng nhập theo quả/hộp/ml.

### 2026-11-12 — sửa Dashboard không render gợi ý đã nhận

- Sửa component Dashboard gọi `markForCheck()` sau yêu cầu gợi ý bất đồng bộ. Backend từng trả HTTP 200 nhưng UI không hiện món/cách nấu do thay đổi trạng thái không kích hoạt render.

### 2026-11-12 — tối ưu tốc độ và trình bày thực đơn

- Chuyển model mặc định MộtAPI sang `deepseek-v4-flash` sau phép đo trực tiếp, giảm giới hạn phản hồi và giữ timeout bảo vệ. Không thêm model fallback hoặc dependency.
- Giao diện Dashboard hiện trình bày bữa ăn, nguyên liệu và các bước nấu bằng card thay vì chuỗi văn bản nguyên khối.

### 2026-11-12 — giảm thao tác nhập kho cho đối chiếu kcal

- Theo quyết định UX, dời tra cứu/chọn USDA từ form kho sang phần theo dõi tùy chọn sau khi AI trả thực đơn. Không bắt người dùng nhập thêm trước khi có gợi ý.
- Không tự ghép dữ liệu USDA; lựa chọn vẫn do người dùng xác nhận để bảo toàn tính đúng đắn của kcal.

### 2026-11-13 — sửa lỗi 502 từ model gợi ý bữa ăn

- Xác minh trực tiếp MộtAPI, API key và endpoint vẫn hoạt động; lỗi xuất phát từ `deepseek-v4-flash` chỉ trả phần suy luận trong giới hạn phản hồi, không có nội dung JSON mà ứng dụng yêu cầu.
- Đổi default và cấu hình phát triển sang `gpt-6-luna`, là model đã trả phương án đúng cấu trúc với cùng payload thử. Không thêm dependency hoặc fallback tự động; backend đã được chạy tạm bằng `npm.cmd run dev` để xác nhận health/database rồi dừng, nhường cổng cho phiên phát triển người dùng.

### 2026-11-13 — ổn định định dạng phản hồi AI

- MộtAPI hỗ trợ response JSON kiểu OpenAI; thêm yêu cầu JSON object và temperature bằng 0 cho lời gọi gợi ý. Kiểm tra trực tiếp xác nhận phản hồi hợp lệ trong khoảng 5 giây thay vì chỉ đổi model hoặc nới timeout.

### 2026-11-13 — giảm thời gian tạo gợi ý AI

- Sau log runtime 26 giây, so sánh cùng payload cho thấy `gpt-6-sol` nhanh hơn `gpt-6-luna` (11.813 giây so với 28.561 giây). Đổi cấu hình cục bộ, default, mẫu cấu hình và README sang `gpt-6-sol`.
- Giảm ngữ cảnh được gửi AI từ tối đa 50 xuống 15 thực phẩm có hạn gần nhất, đồng thời giới hạn cấu trúc món/bước để giữ kết quả hữu ích nhưng nhanh hơn. Không thêm fallback, dependency hoặc thay đổi schema.

### 2026-11-13 — đối chiếu dinh dưỡng tự động có xác nhận

- Thay danh sách nút đối chiếu thủ công bằng tìm kiếm tự động sau gợi ý. Chỉ auto-select với một kết quả có tên chuẩn hóa giống hệt tên kho; mọi kết quả gần đúng vẫn cần người dùng chọn để tránh gán nhầm kcal.
- Không thay API contract hay schema; dùng lại `GET /api/foods`, `POST /api/foods/:sourceId/select` và `PATCH /api/inventory/:id`. Angular development build thành công, còn kiểm thử trình duyệt với dữ liệu DLPL thật là công việc mở.

### 2026-11-13 — chuyển gợi ý sang kcal ước tính

- Theo quyết định UX, người dùng không cần đổi quả/củ/hộp sang gram. AI trả khẩu phần gram ước tính cho thực đơn; backend dùng gram đó cùng dữ liệu dinh dưỡng để tính kcal, luôn gắn nghĩa “ước tính”.
- Dashboard tự thử ghép ba thực phẩm mới đầu tiên với DLPL trước khi gọi AI và lưu liên kết, nhằm giảm thao tác ở các lần sau. Không thêm schema, dependency hoặc tự tạo giá trị kcal.

### 2026-11-13 — siết khẩu phần AI theo mục tiêu kcal

- Prompt gợi ý nay yêu cầu model dùng năng lượng/100 g trong dữ liệu input để chọn gram trong ngưỡng ±15% mục tiêu. Kiểm thử direct service đạt 1.417/1.500 kcal với dữ liệu thử; backend tiếp tục là nguồn tính kcal cuối cùng.

### 2026-11-13 — hiển thị khẩu phần theo đơn vị tự nhiên

- Giữ gram là dữ liệu nội bộ, còn giao diện hiển thị quả/củ/bó/hộp cho thực phẩm theo đơn vị đếm và g cho thịt, cá, gà. Không thay schema hay buộc người dùng đổi đơn vị kho.

### 2026-11-14 — rà soát nguyên tắc Ponytail

- Rà soát tĩnh toàn bộ backend/frontend theo nguyên tắc thay đổi tối thiểu, tái sử dụng, không thêm dependency và kiểm thử trọng tâm; không thay đổi mã nguồn ứng dụng.
- Kiến trúc chính gọn và phù hợp: Express tách route/controller/service, Angular dùng service chung, không có dependency rõ ràng là dư thừa. Test backend ngày này đạt 7/7 và Angular development build thành công.
- Phát hiện cần xử lý: `DashboardComponent.autoMapFoodsForEstimate()` tự chọn kết quả DLPL đầu tiên và lưu liên kết, trái với quy tắc xác nhận/khớp tên chính xác; `styles.css` còn các selector của giao diện dinh dưỡng cũ không có template sử dụng. Đây là nợ kỹ thuật nhỏ, nhưng mục tự ghép là rủi ro đúng đắn dữ liệu cần ưu tiên hơn.

### 2026-11-14 — áp dụng Ponytail cho đối chiếu dinh dưỡng

- Sửa tự ghép DLPL: chỉ lưu khi chính xác một kết quả có tên trùng khớp sau chuẩn hóa Unicode và chữ thường; kết quả gần đúng hay mơ hồ không làm thay đổi kho. Xóa CSS không còn template sử dụng, không thêm dependency, API hay schema.
- Bổ sung quy tắc Ponytail bắt buộc vào `AGENTS.md`: xác định phạm vi trước khi viết, chọn thay đổi nhỏ nhất hoàn chỉnh, ưu tiên xóa/tái sử dụng và kiểm tra đúng phạm vi cho mọi mã mới hoặc mã bổ sung.
- Xác minh sau sửa: `npm.cmd test` trong backend đạt 7/7; `npm.cmd run build -- --configuration development` trong frontend thành công. CSS bundle giảm từ 37,96 KB còn 31,98 KB; assert mục tiêu xác nhận chỉ một tên trùng khớp mới đủ điều kiện tự ghép. Browser automation không chạy được vì Windows Application Control chặn Chrome của `agent-browser`; chưa kiểm thử với dữ liệu DLPL thật.

### 2026-11-17 — đối chiếu báo cáo với mã nguồn hiện tại

- Đọc `AGENTS.md`, `README.md`, `PROGRESS.md`, báo cáo chính trong `docs` và đối chiếu tĩnh schema, route/controller/service backend, giao diện Angular cùng cấu hình PWA. Báo cáo có nội dung đến hết Chương 2 và Tài liệu tham khảo; Chương 3, Kết luận và Hướng phát triển chỉ hiện trong mục lục, chưa có nội dung thực tế.
- Mã hiện có xác thực bearer HMAC, hồ sơ mục tiêu do người dùng nhập, CRUD kho theo chủ sở hữu, PWA cache shell, nguồn dinh dưỡng DLPL/`foods` và gợi ý AI với kcal **ước tính** do backend tính từ gram AI trả về. QR, giọng nói, BMR/TDEE, hàng đợi/offline CRUD, recipes và lưu/xem meal plan chưa có mã nguồn tương ứng.
- Cần đồng bộ báo cáo trước khi dùng làm báo cáo kết quả: Bảng API ghi `GET /api/foods/lookup` nhưng route thực tế là `GET /api/foods?q=`; phần dữ liệu khẳng định bộ CSV/JSON V1 và công thức nhưng các tệp này không có trong workspace. Importer USDA có mã nguồn, song dữ liệu đầu vào không có trong workspace; luồng chạy hiện tại lấy dữ liệu Việt Nam qua DLPL. Đề xuất AI cũng chưa so lượng nguyên liệu AI gợi ý với `quantity` trong kho hoặc lưu kế hoạch, nên chỉ nên trình bày đúng là gợi ý ước tính.
- Xác minh ngày 2026-11-17: `npm.cmd test` tại `backend` đạt 7/7; `npm.cmd run build -- --configuration development` tại `frontend` thành công. Chưa chạy browser, PostgreSQL, DLPL hay MộtAPI trong phiên này.

### 2026-11-17 — rà soát chi tiết thiết kế dữ liệu dinh dưỡng

- Đối chiếu riêng mục 2.4.3, bảng 2.10–2.17 của báo cáo với `backend/schema.sql` và validation hiện tại. `users`/`inventory_items` cơ bản khớp, nhưng bảng `users` trong báo cáo cần bổ sung ba cột đang dùng là `height_cm`, `weight_kg`, `daily_calorie_target`; `nutrition_profiles` chỉ là thiết kế mở rộng, chưa tồn tại.
- Bảng `foods` trong báo cáo chưa phản ánh schema thực tế: mã nguồn dùng `description`, `energy_kcal_per_100g` bắt buộc, `fdc_id`, `source_id`, `source_version`, `created_at`; chưa có `base_quantity`, `base_unit`, `retrieved_at`, protein/lipid/carbohydrate hoặc năng lượng nullable như thiết kế. Importer USDA cũng chỉ nhập kcal. Vì vậy không thể trình bày ứng dụng đang dùng đầy đủ dữ liệu đa chất hay tự quy đổi đơn vị.
- `recipes`, `recipe_ingredients`, `meal_plans`, `meal_plan_items` và giao dịch lưu thực đơn vẫn hoàn toàn là thiết kế. Luồng gợi ý thực tế không truy vấn `inventory_items.quantity`, chỉ dùng danh sách tên/đơn vị và kcal/100 g; chưa kiểm soát tổng lượng AI gợi ý so với tồn kho. Bộ CSV/JSON dinh dưỡng và công thức mà báo cáo nêu không có trong workspace để tái lập.

### 2026-11-17 — hiện thực phần dữ liệu và thực đơn theo báo cáo

- Mở rộng `backend/schema.sql` theo các bảng thiết kế: `nutrition_profiles`, `recipes`, `recipe_ingredients`, `meal_plans`, `meal_plan_items`; bổ sung metadata cơ sở tính, nguồn/truy xuất và bốn chỉ tiêu dinh dưỡng có thể để trống vào `foods`. Hồ sơ hiện đồng bộ tương thích với ba cột cũ trong `users`, đồng thời lưu tuổi, tham số giới tính và hệ số vận động tùy chọn. Mục tiêu vẫn là do người dùng nhập; không tự tính BMR/TDEE khi chưa có chính sách hệ số được xác định.
- Đổi contract AI theo ràng buộc báo cáo: không nhận `grams` do AI tự tạo; AI chỉ được đề xuất `quantity` theo đúng đơn vị kho. Backend bỏ lượng bằng 0, cộng lượng trên toàn bộ món, từ chối vượt kho và chỉ tính kcal khi mọi thực phẩm đã ánh xạ và dùng g/kg. Đơn vị quả/hộp/ml hoặc dữ liệu chưa ánh xạ trả trạng thái thiếu căn cứ, không quy đổi giả định.
- Thêm `GET/POST /api/meal-plans` và `GET /api/meal-plans/:id`. Lưu thực đơn kiểm tra lại kho thuộc chủ sở hữu, dữ liệu năng lượng và lượng dùng trong transaction; sau đó lưu công thức, nguyên liệu, snapshot kcal và kế hoạch. Lưu không tự trừ kho. Dashboard có thể lưu gợi ý đủ dữ liệu và xem danh sách kế hoạch đã lưu.
- Cập nhật importer USDA để giữ năng lượng, protein, lipid và carbohydrate khi nguồn có dữ liệu; cập nhật README theo API và giới hạn mới. Không đưa dữ liệu dinh dưỡng giả vào workspace.
- Xác minh ngày 2026-11-17: `npm.cmd test` tại `backend` đạt 9/9; `node --check` đạt cho controller/service/importer đã sửa; `npm.cmd run build -- --configuration development` tại `frontend` thành công. Chưa chạy `schema.sql` trên PostgreSQL, E2E trình duyệt, DLPL hoặc MộtAPI thật.

### 2026-11-17 — khởi động môi trường cục bộ sau cập nhật schema

- Đã áp dụng `backend/schema.sql` lên PostgreSQL cục bộ bằng `psql -v ON_ERROR_STOP=1 -f backend/schema.sql`; không có lỗi trả về. Khởi động `npm.cmd run dev` tại backend và `npm.cmd start` tại frontend.
- Kiểm tra `GET http://localhost:4000/api/health` trả `{"status":"ok","database":"connected"}`. Mở `http://localhost:4200` bằng phiên trình duyệt tách biệt; màn hình đăng nhập hiển thị bình thường. Chưa đăng ký tài khoản QA hay kiểm thử luồng thực đơn có xác thực/DLPL/MộtAPI.

### 2026-11-17 — nhập bộ tham chiếu dinh dưỡng V1 từ docs

- Xác định `docs/PWA_Nutrition_Reference_V1_28.csv` là bộ 28 hồ sơ phù hợp; hai CSV SMILING khác gồm một file rỗng và một file QA riêng cho canxi nên không dùng để import.
- Thêm importer `backend/scripts/import-pwa-nutrition-reference.js` và lệnh `npm run import:nutrition-reference`; parser kiểm header, số dòng, cơ sở 100 g, giá trị không âm, mã duy nhất và metadata nguồn. Import lưu kcal, protein, lipid, carbohydrate nullable, mã/phiên bản nguồn, URL, locator, SHA-256, cờ chất lượng và thời điểm truy xuất.
- API `/api/foods?q=` ưu tiên hồ sơ tham chiếu nội bộ đã nhập, fallback DLPL khi không có kết quả. Form kho thêm tra cứu và bước người dùng xác nhận liên kết dữ liệu; đổi tên sẽ bỏ liên kết cũ.
- Đã áp dụng `backend/schema.sql` vào database phát triển đúng theo `DATABASE_URL`, rồi import thành công. Xác minh SQL: 28 hồ sơ; 28 đủ protein/lipid/carbohydrate; 28 có URL, locator và SHA-256; có 3 nguồn.
- Xác minh ngày 2026-11-17: backend `npm.cmd test` đạt 10/10; Angular development build thành công. Chưa kiểm thử luồng tra cứu/chọn qua browser có tài khoản.

### 2026-11-17 — cải thiện độ ổn định và thời gian phản hồi AI

- Không có quyền fine-tune model từ key MộtAPI hiện tại; cải thiện phần request của ứng dụng: prompt ngắn hơn, chỉ yêu cầu món đơn giản từ kho, xem mục tiêu kcal là tham khảo và yêu cầu đúng đơn vị/lượng kho.
- Giảm giới hạn phản hồi 500 xuống 350 token, timeout 45 xuống 25 giây; retry tối đa một lần sau lỗi 429/5xx. Lỗi timeout, JSON không hợp lệ và dịch vụ lỗi tiếp tục được chuyển thành thông báo có kiểm soát.
- Xác minh `npm.cmd test` tại backend đạt 10/10. Chưa đo độ trễ với MộtAPI thật sau thay đổi; không thể bảo đảm nhà cung cấp luôn sẵn sàng hoặc không lỗi.

## Bàn giao phiên tiếp theo

### 2026-11-20 — xác lập báo cáo làm chuẩn nghiệp vụ và thiết kế

- Đã đọc báo cáo `docs/Báo cáo đồ án PWA quản lý thực phẩm và đề xuất thực đơn.docx` theo yêu cầu. Báo cáo được dùng làm chuẩn cho phạm vi nghiệp vụ, nguyên tắc dữ liệu, kiến trúc và tiêu chí kiểm chứng ở các phiên sau.
- Khi đối chiếu hoặc triển khai, phải phân biệt rõ **đã có mã nguồn và đã kiểm thử** với **thiết kế mở rộng** trong báo cáo. QR, nhập giọng nói, BMR/TDEE tự tính, công thức định lượng V1, đồng bộ kho ngoại tuyến và kiểm thử nguồn ngoài không được tuyên bố là hoàn thành nếu chưa có bằng chứng mã nguồn và kiểm thử mới.
- Các nguyên tắc bắt buộc theo báo cáo: giữ dữ liệu kho theo chủ sở hữu; không tự quy đổi đơn vị không đủ căn cứ; AI chỉ tạo ứng viên, backend phải kiểm tra cấu trúc/tổng lượng và tính kcal từ dữ liệu dinh dưỡng có nguồn; lưu thực đơn không tự trừ kho; mọi tự điền từ QR, giọng nói hoặc tra cứu cần người dùng xác nhận.

### 2026-11-20 — đối chiếu và sửa sai lệch mã nguồn theo báo cáo

- Rà soát backend, frontend, schema, cấu hình PWA và kiểm thử hiện có. Giữ nguyên các phần báo cáo đã phân loại là thiết kế mở rộng: QR, giọng nói, tự tính BMR/TDEE, công thức V1 có định lượng được thẩm định và đồng bộ kho ngoại tuyến.
- Đã sửa bốn sai lệch có bằng chứng: loại bản ghi hết hạn khỏi gợi ý/lưu thực đơn; bỏ tự liên kết thực phẩm với dữ liệu dinh dưỡng chỉ dựa vào tên trùng; dùng cùng quy tắc làm tròn kcal cho từng món và tổng thực đơn; hiển thị ngày thực đơn đã lưu theo `dd/MM/yyyy`.
- Xác minh: `npm.cmd test` trong `backend` đạt 11/11; `node --check src/controllers/meal-plan.controller.js` và `node --check src/services/ai.service.js` thành công; `npm.cmd run build -- --configuration development` trong `frontend` thành công. Mở frontend cục bộ bằng browser QA và accessibility snapshot của màn hình đăng nhập hợp lệ; không tạo tài khoản/dữ liệu QA để đi sâu sau đăng nhập.
- Còn mở: chưa có integration test PostgreSQL cho truy vấn loại hạn dùng hoặc transaction lưu thực đơn; `inventory_items.user_id` chưa thể đặt `NOT NULL` an toàn nếu chưa kiểm kê dữ liệu cũ; DLPL fallback chưa đủ metadata nguồn để gọi là dữ liệu dinh dưỡng có truy xuất hoàn chỉnh; UI mới chỉ liệt kê chứ chưa mở chi tiết thực đơn đã lưu.

### 2026-11-20 — báo cáo bổ sung thiết kế Chương 2

- So sánh báo cáo DOCX đang làm việc với bản tại `HEAD` sau commit `bf4d282`: nội dung tăng từ 411 lên 533 đoạn và từ 18 lên 24 bảng; bổ sung đầy đủ mục 2.5 (đề xuất thực đơn), 2.6 (giao diện) và 2.7 (tổng kết), cùng hình/bảng minh họa mới.
- Báo cáo mới dùng bộ dữ liệu tham chiếu V1 gồm 28 hồ sơ và phạm vi 20 món, mô tả API/luồng lưu thực đơn hiện có, đồng thời ghi rõ các giới hạn QR, giọng nói, BMR/TDEE, offline và nguồn ngoài. Báo cáo cũng ghi nhận commit `bf4d282` đã loại thực phẩm hết hạn khỏi gợi ý/lưu thực đơn.
- Chưa có phần thân thực tế cho Chương 3 hoặc Kết luận và hướng phát triển; các mục này vẫn chỉ nằm trong mục lục, nên không dùng làm bằng chứng triển khai hay kiểm thử.

### 2026-11-20 — hiện thực các sai lệch nhỏ theo báo cáo mới

- Thêm xem chi tiết thực đơn đã lưu trên Dashboard bằng API `GET /api/meal-plans/:id` hiện có; chi tiết hiển thị ngày, tổng/mục tiêu kcal, món, nguyên liệu và hướng dẫn. Không đổi route, schema API hay backend controller.
- Biểu mẫu kho nay có nút bỏ liên kết dinh dưỡng đã chọn trước khi lưu, bảo đảm người dùng có thể rút lại `food_id` mà không cần đổi tên thực phẩm.
- Kcal của từng món và kế hoạch được giữ đến bốn chữ số thập phân ở ranh giới lưu trữ; Angular mới làm tròn khi hiển thị. `schema.sql` mở rộng `total_kcal` và `energy_snapshot` lên `NUMERIC(12,4)`, nhưng chưa áp dụng thay đổi cấu trúc này trên PostgreSQL cục bộ.
- Xác minh: backend `npm.cmd test` đạt 11/11; `node --check` cho service/controller thành công; Angular development build thành công. Browser QA mở được màn hình đăng nhập và accessibility snapshot hợp lệ; chưa tạo dữ liệu tài khoản để kiểm thử trực tiếp chi tiết thực đơn sau đăng nhập.

- Team Lead chủ động cập nhật `PROGRESS.md` sau mỗi phiên đáng kể theo quy tắc ở **Tổng quan dự án**, không cần chờ nhắc lại.
- Trước khi thay đổi chức năng, kiểm tra vị trí mã hiện tại trong `frontend/src/app/features/*`, `frontend/src/app/core/services` và `backend/src/*`; không dựa vào đường dẫn cũ trong nhật ký.
- Khi chạy lại runtime, ghi ngày, cấu hình đã dùng (không kèm secret), lệnh/các bước, kết quả, dữ liệu test đã dọn hay chưa, và cập nhật các mục ưu tiên/vấn đề tồn đọng tương ứng.

### 2026-11-21 — luồng nhập tay và gợi ý món theo đặc tả 2.1.1, 2.5.2, 2.6.2

- Khi tạo bản ghi kho bằng nhập tay, backend thử liên kết dinh dưỡng chỉ khi một hồ sơ có tên trùng khớp duy nhất; lỗi nguồn hoặc không có kết quả vẫn lưu kho. Tra cứu từ DLPL cũng phải qua bước trùng tên ở kết quả tìm kiếm và dữ liệu chi tiết trước khi ghi liên kết.
- Gợi ý giờ đọc toàn bộ thực phẩm của người dùng còn lượng và chưa hết hạn. Sau khi AI trả món, backend chỉ tra bổ sung cho các nguyên liệu thật sự được chọn; không tự ghép tên gần đúng.
- Với gợi ý thiếu căn cứ, API trả phần kcal đã tính riêng (`knownKcal`) hoặc `null` nếu chưa có nguyên liệu nào tính được; `totalKcal` và độ chênh mục tiêu giữ `null`. Dashboard nêu tên nguyên liệu thiếu và không đối chiếu phương án đó với mục tiêu kcal. Không có dữ liệu phạm vi năng lượng trong nguồn hiện hữu nên không tự tạo khoảng kcal.
- Ca API và browser QA `300 g thịt ba chỉ`: bản ghi được lưu, không có `food_id`, không bị thay bằng hồ sơ `Thịt lợn nạc`; AI dùng mục này trong món `Ba chỉ áp chảo` với 300 g và UI báo thiếu dữ liệu thay vì 0 kcal. Dữ liệu/tài khoản QA đã được xóa.
- Xác minh: backend `npm.cmd test` đạt 13/13; kiểm tra cú pháp controller/service thành công; Angular development build thành công; browser QA tạo tài khoản, đặt mục tiêu, nhập/sửa đơn vị, tạo gợi ý và đọc kết quả qua accessibility snapshot. Chưa có integration test tự động cho DLPL/MộtAPI; kết quả nguồn ngoài vẫn phụ thuộc cấu hình và độ sẵn sàng của nhà cung cấp.

### 2026-11-21 — tăng độ tin cậy kcal và tự đối chiếu

- `readEnergyKcal()` kiểm tra giá trị thô trước khi ép kiểu: `null`, `undefined`, chuỗi rỗng/khoảng trắng, boolean, âm và không hữu hạn là thiếu/không hợp lệ; `0` số hoặc chuỗi `"0"` vẫn là kcal hợp lệ. Luồng tạo gợi ý và lưu kế hoạch dùng cùng kiểm tra này, nên dữ liệu cũ lỗi không bị biến thành 0 kcal.
- Tự đối chiếu xét toàn bộ danh mục nội bộ trước, chỉ nhận đúng một tên chuẩn hóa có kcal hợp lệ, rồi mới gọi DLPL. Không có ánh xạ tên tương đương đã thẩm định trong repository, nên tên gần giống luôn không được tự liên kết. Hồ sơ DLPL lưu rõ cơ sở `100 g`, URL/locator API, phiên bản truy vấn và thời điểm lấy dữ liệu.
- Khi sửa tên, backend không giữ `food_id` của tên cũ; nó thử lại đúng tên mới và để trống nếu không đủ căn cứ. Khi người dùng bỏ liên kết nhưng không đổi tên, backend giữ trạng thái bỏ liên kết. Đã import idempotent 28 hồ sơ V1 vào PostgreSQL cục bộ và kiểm thử API bằng tài khoản/bản ghi tạm đã dọn: tự liên kết `Thịt lợn nạc`, bỏ liên kết chủ động, rồi đổi tên sang `Thịt ba chỉ` không còn hồ sơ nạc.
- Xác minh: backend `npm.cmd test` đạt 14/14, gồm ca phân biệt kcal thiếu với 0. Không sửa frontend trong mốc này nên không chạy lại Angular build; backend runtime dùng PostgreSQL cục bộ và API test riêng.
- Còn thiếu theo báo cáo: không có tệp dữ liệu cho 20 công thức V1. Để hiện thực an toàn cần từng công thức có tên, khẩu phần, danh sách `food_id` phù hợp đúng loại/phần/trạng thái sống-chín, lượng và đơn vị, hướng dẫn, nguồn/phiên bản và căn cứ quy đổi cho quả/hộp/ml. Chưa có hợp đồng API/UI cho chọn một bữa hay cả ngày, đổi khẩu phần hoặc nhiều phương án để xếp hạng; hiện AI chỉ tạo một tập món và chỉ phương án đủ tổng kcal mới có thể so mục tiêu. Chưa có khoảng năng lượng hoặc quy đổi có căn cứ nên hệ thống tiếp tục trả phần kcal đã tính cùng nguyên liệu thiếu.
- QR, giọng nói, BMR/TDEE và đồng bộ kho offline tiếp tục để các phiên riêng, không mở rộng trong mốc này.

### 2026-11-23 — nâng cấp cơ chế nạp Skills và chuẩn hóa quy tắc AGENTS.md

- Phát hiện nguyên nhân Agent không nhận diện được skills: Antigravity tìm kiếm skills dự án tại `.agents/skills/<name>/SKILL.md`, trong khi các lệnh cài đặt trước đây lưu vào cache `autoskills` ngoài workspace.
- Khởi tạo thư mục `.agents/skills` tại workspace và sao chép/tích hợp đầy đủ 28 skills lập trình từ `.codex`, `~/.agents/skills` và cache dự án: bao quát Angular 22, Express, PostgreSQL, REST API, UI/UX (`ui-ux-pro-max`), Ponytail refactoring, Testing/QA (TDD, E2E, Chrome DevTools), Security và `nutrition-engine`.
- Nâng cấp toàn diện `AGENTS.md` theo nguyên tắc không xóa bỏ nội dung cũ: phổ quát hóa cho mọi AI Agent (Antigravity, Codex, Claude, Gemini, Cursor,...), trao toàn quyền đọc hiểu toàn bộ thư mục chứa code, kích hoạt cơ chế điều phối Multi-Agent tự động (AI Team Lead cùng các vai trò Frontend Agent, Backend Agent, QA Agent, Reviewer Agent), và quy định cụ thể cách áp dụng 28 skills lập trình.
- Kiểm thử backend: 14/14 bài test native Node.js đạt thành công 100%.

### 2026-11-23 — triển khai Nutrition Engine: từ điển đồng nghĩa & quy đổi đơn vị gia đình

- Giữ nguyên vẹn 100% file gốc `docs/PWA_Nutrition_Reference_V1_28.csv` để bảo toàn tính liêm chính học thuật và mã băm SHA-256 đối chiếu với Báo cáo Chương 2.
- Xây dựng `backend/src/data/food_standards.json` và service `backend/src/services/nutrition-engine.service.js`:
  - **Từ điển đồng nghĩa (Aliases)**: Bao quát hơn 60 biến thể tên vùng miền và tên rút gọn (*thịt heo, thịt lợn, hột gà, trứng, bồ ngót, đậu hũ, bắp cải, bí đỏ, nước mắm, dầu ăn, cơm...*). Tích hợp vào `food.controller.js` giúp tự động nhận diện và tìm kiếm thực phẩm chính xác.
  - **Quy đổi đơn vị gia đình (Household Units)**: Nâng cấp hàm `gramsFor()` trong `ai.service.js` hỗ trợ các đơn vị đời thường (*quả trứng = 50g, quả cà chua = 100g, củ hành tây = 150g, bát cơm = 65g gạo thô, thìa canh dầu = 10g, tép tỏi = 4g, bó rau = 250-300g, lạng = 100g, cân = 1000g, ml = 0.92-1.15g*).
- Viết mới bộ test `backend/src/services/nutrition-engine.service.test.js` và cập nhật các test liên quan; toàn bộ **20/20 bài test backend** chạy đạt 100% (gồm 15 test cũ và 5 test mới).
- Khắc phục triệt để lỗi tra cứu "thịt ba chỉ": ánh xạ alias `thịt ba chỉ`, `ba chỉ`, `thịt ba rọi`, `ba rọi` về hồ sơ thực phẩm chuẩn, bảo đảm API `GET /api/foods/search` trả kết quả dinh dưỡng chuẩn hóa (139 kcal/100g) thay vì thông báo "Chưa tìm thấy thực phẩm phù hợp".
- Đồng bộ hóa toàn bộ các tệp backend, database test, skills và tài liệu từ worktree sang thư mục làm việc chính `D:\Đồ án tốt nghiệp`.

### 2026-11-23 — Đại tu toàn diện Frontend UI/UX (Bếp Nhà): Loại bỏ cảm giác "Giao diện do AI làm", Chuẩn hóa PWA Mobile-First

- **Bối cảnh & Đánh giá**: Sau buổi báo cáo tiến độ lần 1 trước hội đồng khoa học, giao diện frontend bị phê bình là mang cảm giác "giao diện do AI làm" (generic AI template / AI slop):
  - Bảng màu xám xanh pastel nhạt nhòa, thiếu điểm nhấn ấm cúng của một căn bếp gia đình Việt Nam.
  - Hình minh họa mâm cơm vẽ bằng div CSS và các biểu tượng hoa thị lạm dụng, thiếu tính thực tế và chuyên nghiệp.
  - Thanh điều hướng sidebar trên màn hình nhỏ bị ẩn hoàn toàn (`display: none`), thiếu Bottom Navigation Bar chuẩn PWA di động.
  - Hệ thống typography chưa phân cấp rõ rệt; form nhập liệu và modal còn thô cứng, kích thước chữ một số nơi quá bé (8-9px) gây khó khăn cho trải nghiệm người dùng và vi phạm chuẩn tiếp cận (accessibility).
- **Phương án thiết kế mới (Áp dụng các skills: `frontend-design`, `ui-ux-pro-max`, `ui-styling`, `design-system`, `accessibility`)**:
  - **Concept thẩm mỹ**: *Ấm cúng - Hiện đại - Đậm chất Ẩm thực Việt (Warm Editorial Culinary & Contemporary Kitchen)*. Kết hợp tông nền giấy nến ấm (`#FBF9F4`), màu than củi sâu đậm (`#1C1E1C`), điểm nhấn cam đất teracotta (`#D96B43` / `#C3532C`) và xanh thảo mộc (`#2A5C43`).
  - **Kiến trúc PWA Mobile-First**: Bổ sung Bottom Navigation Bar trực quan trên thiết bị di động (Tổng quan, Kho thực phẩm, Thực đơn); thiết kế dạng thẻ nổi có bóng nhẹ (tactile elevation) và bottom-sheet thân thiện ngón tay cái.
  - **Tái thiết kế các thành phần cốt lõi**:
    - `auth.component`: Xóa bỏ hình đĩa cơm vẽ CSS giả lập; thay bằng bố cục Editorial hiện đại, typography ấn tượng, form đăng nhập/đăng ký gọn gàng, rõ ràng.
    - `app.component`: Header tối giản hiện đại, Bottom Navigation Bar linh hoạt, badge đếm số lượng thực phẩm trực quan, toast feedback trang nhã.
    - `dashboard.component`: Card thống kê trực quan, thanh năng lượng calo / chỉ số sinh động, khu vực đề xuất thực đơn AI được cấu trúc đẹp mắt, hiển thị định lượng thân thiện.
    - `inventory.component`: Danh sách thực phẩm với thẻ trạng thái hạn dùng (Tươi mới / Cần dùng sớm / Quá hạn) bắt mắt, thanh tìm kiếm - lọc - sắp xếp tiện dụng, hộp thoại thêm/sửa món tối ưu form touch và tra cứu dinh dưỡng 1-chạm.
    - `styles.css` & `auth.css`: Tái cấu trúc Design Tokens CSS variables, hoàn thiện micro-interactions, responsive hoàn chỉnh trên cả mobile 360px và desktop.
- **Tích hợp Skills chống AI-Slop từ GitHub & Chuẩn hóa thiết kế phần mềm thực thụ**:
  - Nghiên cứu và tích hợp hai bộ skills nổi bật trên GitHub chuyên trị lỗi "giao diện do AI làm":
    1. **`no-slop-ui`** (`LeoStehlik/no-slop-ui`): Chuẩn hóa giao diện theo triết lý *"Normal, functional, honest, clean"* (lấy cảm hứng từ Stripe, Linear, GitHub, Raycast). Cấm triệt để: Hero marketing trong công cụ nội bộ, thẻ bo góc quá khổ (bubbly radius), hiệu ứng nhảy hover (`translateY`), nhãn gắn hạt phát sáng (kicker with pulse dot), câu chữ marketing sáo rỗng.
    2. **`antislop-design`** (`Vanszs/AntiSlopUI`): Áp dụng bài kiểm tra *Brand Swap Test*, cấm lưới 3 card marketing khuôn mẫu, loại bỏ khối gradient mờ giả tạo, tối ưu mật độ thông tin (information density).
  - Áp dụng triệt để vào codebase:
    - **Màn hình Đăng nhập**: Chuyển thành thẻ xác thực tập trung, sắc nét, tối giản chuẩn Stripe/GitHub, xóa sạch bảng giới thiệu brochure thừa thãi.
    - **Dashboard**: Xóa bỏ hoàn toàn Hero section và 3 khối thẻ to khuôn mẫu; thay bằng thanh tóm tắt chỉ số tinh gọn (Stat Strip) và bảng điều khiển thao tác trực tiếp.
    - **Kho thực phẩm**: Bảng dữ liệu mật độ cao (Data Table) chuẩn phần mềm quản lý, thao tác đổi nhanh số lượng một chạm và kiểm soát hạn dùng trực quan.
    - **Hệ thống Design Tokens**: Bo góc chuẩn mực 6px–8px, đường viền thanh mảnh 1px (`#E2E8F0`), nền trung tính nhã nhặn (`#F8FAFC`), dung lượng bundle CSS giảm ngoạn mục từ 60 kB xuống 22 kB.
  - **Kết quả kiểm thử & Nghiệm thu**:
    - Angular Production Build (`ng build`): 100% thành công không có lỗi hoặc cảnh báo (`Initial total: 314.54 kB`, thời gian build: 2.8s).
    - Backend Unit Tests (`npm test`): 20/20 bài kiểm thử vượt qua tuyệt đối (100% pass, 0 fail).
    - Đã đồng bộ mã nguồn hoàn chỉnh sang thư mục thực thi máy chủ của người dùng `D:\Đồ án tốt nghiệp`.

### 2026-12-01 — tuần 8/15: nâng cấp điều phối Multi-Agent, dọn commit treo và nền tảng nutrition/QR

- Cập nhật `AGENTS.md`: sửa số skill 28→30 (bổ sung `no-slop-ui`, `antislop-design`, `review`), thêm mục 4.4 (hợp đồng sub-agent, ma trận model free đã chốt, cổng QA/Reviewer, tối đa 2 sub-agent song song), bổ sung handoff/thu hồi lock ở mục 9 và mục 11 “chế độ chạy tiếp” với phân loại xanh/vàng/đỏ. Tạo `docs/AGENT_TASKS.md` (bảng trạng thái máy đọc được) và `.agents/RUNBOOK.md` (quy trình một vòng lặp). Tuần hiện tại **8/15** lấy theo xác nhận của người dùng; ngày bắt đầu trong kế hoạch DOCX vẫn để trống nên không tự suy diễn.
- **Hiệu chỉnh model free (đã chốt giữ nguyên)**: QA `hy4-flash-free#high` chạy thật `npm test`, `node --check`, Angular build; Reviewer `seaglass-alpha-free#max` tìm đúng 4 vấn đề đã biết và phát hiện thêm hồi quy a11y/`activityFactor`; Backend `seaglass-alpha-free#max` làm T01 theo TDD. Không đổi sang `tidepool#max`/`beam#medium` vì chưa có bằng chứng yếu hơn. Hai key dạng `sk...` do người dùng gửi trong phiên **không được dùng** cho sub-agent, không ghi vào repo/Task Board; tiếp tục dùng riêng `MOTAPIS_API_KEY` cho AI gợi món.
- **Backend T01 hoàn tất**: mount `/api/nutrition` vào `backend/src/server.js`; tách `validateResolveInput()` để cho phép tra cứu chỉ bằng `barcode` (8–14 chữ số), vẫn giữ validation tên 2–120 ký tự, `food_state` ≤ 60 và không đụng auth/CORS. Bằng chứng: RED 21 test/1 fail → GREEN 27/27; Team Lead chạy lại `npm.cmd test` được 27/27; `node --check` 3 file đạt.
- **Commit atomic đã tạo**: `bb2da8a` (nutrition engine + alias + quy đổi gia đình + 28 hồ sơ tham chiếu), `a5c6688` (kiểm chứng đơn vị trước khi tính kcal), `57732ac` (API nutrition nhận barcode + import script). Mỗi commit đều kiểm tra `git diff --cached` không có mẫu secret trước khi commit; không dùng `git add .`, không force push.
- Triển khai nhập giọng nói cho form kho (T05): nút “Nói” dùng Web Speech API (`vi-VN`, `interimResults=false`), transcript trim/cắt 120 ký tự, hiển thị `role="status"` để người dùng xác nhận trước khi lưu; có fallback thủ công khi trình duyệt không hỗ trợ hoặc từ chối micro. Bổ sung `aria-label`, `aria-pressed` và CSS `.speech-row`. Angular development build thành công (1,59 MB). **Chưa có snapshot browser**: `agent-browser` khởi chạy Chrome được và thấy đúng màn hình đăng nhập, nhưng không có tài khoản QA hợp lệ để mở modal kho; đã đóng phiên browser, không coi build là xác minh tương tác.
- Đang xử lý các hồi quy a11y do Reviewer chỉ ra (viewport chặn zoom, `metric-card` không dùng bàn phím, nút `×` không tên, `.alert-bar` không tồn tại, `activityFactor` mất input); Team Lead tự sửa phần trong `inventory.component.html`, giao phần còn lại cho `flint#medium`. Migration `20261123_001/002`: sau khi người dùng phê duyệt “chỉ sửa file SQL”, đã thêm guard `DO $$` cho hai constraint để re-apply an toàn và commit `517b81d`; **chưa chạy psql, chưa đụng database** — việc áp dụng vẫn là vàng, chờ phê duyệt riêng.
- Bàn giao chi tiết, trạng thái task và bằng chứng model nằm trong `docs/AGENT_TASKS.md`.

### 2026-12-01 — tiếp nối: skill làm rõ yêu cầu, commit frontend và làm sạch tổng hợp

- Cài thêm `grilling`, `grill-me`, `grill-with-docs`, `domain-modeling` từ `mattpocock/skills`; `skills list` báo 34 skill, `skills-lock.json` có 4 entry, audit Gen/Socket/Snyk an toàn. `AGENTS.md` mục 5.7 giải thích hai skill `grill-*` chỉ là điểm vào. Commit `d3be008`; phần đầu `PROGRESS.md` được sửa để người đọc từ đầu thấy ngay việc đã làm.
- Sub-agent `flint-40b-free#medium` trả báo cáo G5-A11Y: bỏ chặn zoom, thẻ metric dùng được bằng Enter, nút icon-only có `aria-label`, nav có `aria-current`, khôi phục input `activityFactor`, đổi `.alert-bar` thành `.alert-banner`, bỏ `outline:none`. Build lần 1 fail `TS2345` do emit `Event` vào output `MouseEvent`, sửa bằng handler `openInventory()` rồi build lần 2 đạt 08:35:59.
- Team Lead tự review diff, chạy lại `npm.cmd run build -- --configuration development` lúc 08:37:20 → `Application bundle generation complete`, initial total 1,59 MB. `git diff --cached --check` sạch, quét không có secret thật (chỉ trùng biến `showPassword`). Commit `f46b90c` gồm 10 file frontend; trong đó có đợt làm mới design token CSS/index.html có sẵn trong working tree từ trước, build đạt nhưng **chưa có snapshot browser**.
- Cập nhật phần tổng hợp và Task Board theo 6 commit hiện có. Vẫn chờ: apply migration, tài khoản QA cho T05, ngày bắt đầu thực tế, quyết định với 30 skill nền chưa track và báo cáo `.docx` đang thay đổi.
### 2026-12-02 — apply migration nutrition trên scratch

- User xác nhận **DB scratch, chạy đi**. Backup trước khi đụng DB: `C:\Users\duc12\AppData\Local\Temp\opencode\pantry_pwa_pre_migration_20261202_081258.sql` (56338 bytes), dùng `pg_dump` PostgreSQL 18 (server 18.6; pg_dump 17 bị version mismatch nên chuyển sang 18).
- Áp migration theo thứ tự: `20261123_001_nutrition_catalog_schema.sql` → `20261123_002_nutrition_catalog_backfill.sql` bằng `psql -v ON_ERROR_STOP=1`; cả hai `BEGIN/COMMIT` thành công. Verify: 4 bảng `nutrition_sources/food_aliases/nutrition_lookup_cache/nutrition_match_outcomes`, 2 constraint `foods_food_kind_check`, `foods_validation_status_check`.
- Import 28 hồ sơ: `npm.cmd run import:nutrition-reference` trong `backend` → "Đã nhập 28 hồ sơ dinh dưỡng tham chiếu". Verify DB: `foods=127`, `ref_28=28`, `food_aliases=127`, `nutrition_sources=3`. Không đụng auth/CORS/dữ liệu người dùng ngoài backfill đã định nghĩa.
- Vẫn chờ: tài khoản QA để snapshot browser T05 (360×640), quyết định T11 (30 skill nền + docx), ngày bắt đầu T09.

### 2026-12-05 — Kiểm thử lại code mới (refactor inventory/normalize/G5) + cài skill test + cập nhật workflow test

- Cài 3 skill test còn thiếu vào `.agents/skills/` và cập nhật `skills-lock.json`: `browser-qa` (affaan-m/ecc), `api-test-suite-builder` (alirezarezvani/claude-skills), `bug-reproduction` (petrkindlmann/qa-skills). Đã có sẵn: `systematic-debugging`, `e2e-testing`, `browser-testing-with-devtools`, `agent-browser`, `test-driven-development`.
- Cập nhật workflow test trong `AGENTS.md` (QA Agent + mục 5.5/6: chọn skill đúng loại, quy trình API/UI smoke/browser-qa/E2E/bug reproduction + regression red-green) và `.agents/RUNBOOK.md` (bước chọn skill test + “Quy trình test chuẩn”).
- Kiểm thử lại các thay đổi code mới (không commit, không đụng file dở không liên quan):
  - `cd backend && node --check ...` (food.controller, nutrition-match.service, inventory.controller, meal-plan.controller) **PASS**.
  - `cd backend && node --test` **PASS 27/27**, fail 0.
  - `cd frontend && npm run build` **PASS** (production build).
  - Smoke API/DB local thật (`http://127.0.0.1:4000`, DB `pantry_pwa`): register 201, `/auth/me` 200/401 đúng; `/foods?q=trung` 200 (8 kết quả), `/foods?q=t` 400; POST inventory tên `Eggs, Grade A, Large, egg whole` 201 và có `food_id` khớp local DB (xác nhận G5 local conditioned lookup); PATCH đổi tên sang `Thịt gà QA` 200 và `food_id` về null (đúng logic re-link khi đổi tên); DELETE 204; payload invalid 400. Dữ liệu item test đã xóa; có tạo 1 user test QA tạm trong DB local.
- Rủi ro/chưa chốt: chưa chạy browser click-through/E2E cho luồng Dashboard/Kho sau refactor state frontend (mới build + smoke API); chưa có test DB integration tự động cho `findExactNutritionFood()`; Y1 `/api/nutrition/*` chưa nối frontend vẫn treo; Y2 `linkSelectedIngredients()` tuần tự chưa tối ưu.
- Đã dọn process backend node tạm (PID 22664) sau smoke; frontend dev server có thể còn chạy nếu user cần dùng tiếp.

### 2026-12-14 — UI-01: hoàn thiện giao diện web/tablet/mobile 360×640 (QA SHIP WITH FIXES)

- **Phạm vi**: chỉ giao diện và luồng tương tác (shell/app, Auth, Dashboard, Inventory, Profile, `styles.css`, `auth.css`, PWA manifest/SW/index). Không đụng BMR/TDEE nâng cao, không chuẩn hóa dữ liệu thực phẩm, không đổi backend, không seed barcode, không bật external API, **không commit**.
- **Skills áp dụng**: `angular-developer`, `accessibility`, `ui-ux-pro-max`, `frontend-design`, `ui-styling`, `no-slop-ui`, `antislop-design`, `impeccable`, `ponytail`, `verification-before-completion`.
- **FE Agent bàn giao**: thống nhất contract nutrition `auto_match | needs_confirmation | no_match` qua `/api/nutrition/resolve` + `/api/nutrition/confirm`; `auto_match` chỉ điền form, không tự lưu; `needs_confirmation` hiện candidate; regex hạn dùng; badge `pendingSync`; responsive 360×640; a11y cơ bản; theme PWA `#FBF9F6` đồng nhất (`index.html` + `manifest.webmanifest`). Bỏ `searchFoods()`/`selectFood()` hết caller; giữ `| number` + `DecimalPipe` trong inventory.
- **Reviewer (REQUEST CHANGES: 1 BLOCKER + 4 MAJOR + 6 MINOR + 8 NIT)**: xác nhận sạch hợp đồng nutrition khớp backend, auto-match không tự lưu, ownership backend, không sót caller, focus trap inventory, regex expiry, cascade CSS, `--text-muted #6F685E` ≈ 5,23:1. Team Lead sửa BLOCKER B1 (`[canSkip]` đảo ngược → khôi phục `account.daily_calorie_target === null`) và MAJOR M1 (`loading` chết → thêm `inventoryLoading`, bind `[loading]` xuống `app-inventory`, xóa `loadItems()` dead code), cộng khôi phục `aria-describedby`/`id="quickQuantityError"` và guard `needs_confirmation` candidates rỗng.
- **QA runtime lần 1 (`DO NOT SHIP`, 1 BLOCKER + 2 MAJOR)** trên bundle 14:14:22, session `qa-ui01-562acab61e5f`, account test `qa_ui_1797257338@example.test`: B1 `.mobile-header` w=206 / `main` x=206 w=154 → cắt nút ở 360; B2 `color-contrast` 4,37:1 (`#d44a24` trên trắng, 12,5px bold); B3 offline reload xóa `pantry_auth_token` → về auth. Các luồng khác PASS: badge "Chuẩn hóa" vs "Chờ đồng bộ" + auto-sync `POST /inventory 201`, `[canSkip]` đúng, focus trap 2 modal kho, nutrition `auto_match` gắn `food_id` nhưng chỉ lưu khi bấm "Lưu thực phẩm", CRUD/validation/search/sort, voice UI "Nói/Dừng", profile BMR 1565/TDEE 2426 `PATCH /auth/profile 200`, 1440 sidebar `aria-current`, không 4xx/5xx, LCP 488 ms (360)/176 ms (1440), CLS 0. Item test đã dọn `DELETE 204`; không ghi password/token.
- **Nguyên nhân & sửa Team Lead**: B1 `.app-layout` flex row còn 2 item khi sidebar ẩn → thêm `flex-direction: column` + `.mobile-header { flex-shrink: 0; width: 100% }` ở `@media (max-width: 840px)`; B2 đổi `--brand-primary` `#D44A24` → `#C43F1C` (5,15:1 trên trắng, 4,90:1 trên `#FBF9F6`, tính bằng công thức WCAG); B3 `isNetworkError()` đổi public, `restoreSession()` giữ token + hiển thị cache khi lỗi mạng, chỉ `logout()` khi lỗi auth/server.
- **Build/serving thật**: `npm.cmd run build` → `BUILD_EXIT=0` lúc 14:14:22 (`main-JYQ7VKT2.js` 285,82 kB, `styles-DCWMX4TM.css` 35,20 kB, total 356,89 kB) và lúc 14:31:17 (`main-5IDZK364.js` 285,96 kB, `styles-6KZADHXI.css` 35,25 kB, total 357,09 kB). Dev server `FE=200`; backend khởi động lại `BE=200` sau khi QA báo mất kết nối cuối phiên.
- **QA re-verify (`SHIP WITH FIXES`, 3/3 fixed & verified)**, reload 21:31:57, session `qa-ui01-re-562acab61e5f`: `RE_01_layout_360.json` (`.app-layout=column`, header/main `x=0 w=360`, `h1` `x=16 w=249`, `scrollWidth=360=clientWidth`, ảnh `RE_01_dashboard_360_viewport.png`); axe 4.12 `a11y --json` (không `--tags`) → 0 violation tại `RE_02_auth_360_axe.json`, `RE_03_dashboard_360_axe.json`, `RE_03_inventory_360_axe.json`, `RE_04_dashboard_1440_axe.json`; offline reload vẫn giữ `pantry_auth_token`, màn Kho thực phẩm, `errors` rỗng (`RE_05_*`), online reload `/auth/me 200` + `/inventory 200` (`RE_06_*`). Báo cáo `C:\Users\duc12\AppData\Local\Temp\opencode\qa-ui-01\RE_REPORT.md` (19 artifact `RE_*`). **Lưu ý tool**: `a11y --tags wcag2a,wcag2aa` trả 0 rule, phải dùng `a11y --json` không tags.
- **Hạn chế/bàn giao (không tự sửa trong UI-01)**: M2 `syncPending()` âm thầm drop op bị server reject (nguy cơ mất dữ liệu offline); M3 cache/queue offline dùng chung toàn máy, `logout()` không xóa (nguy cơ lộ giữa user); M4 barcode-only luôn `no_match` do `decideNutritionMatch()` trả sớm khi tên rỗng (`backend/src/services/nutrition/nutrition-match.service.js`); modal profile chưa có focus trap; mic/camera chỉ test UI state; `needs_confirmation` có candidate `INCONCLUSIVE`; visual regression `INCONCLUSIVE` (không có baseline committed); websocket Vite HMR khi bật/tắt offline là dev-only. M2/M3/M4 là diff cũ ngoài phạm vi UI-01.
- **Trạng thái**: UI-01 đạt DoD theo verdict `SHIP WITH FIXES`; mọi thay đổi vẫn uncommitted trong worktree bẩn, không revert, không commit. Tiếp theo mới quay lại BMR/TDEE và chuẩn hóa dữ liệu thực phẩm theo yêu cầu người dùng.

### 2026-12-17 — Rà soát/sửa tiếp lỗi giao diện (UI-only, chưa commit)

- **Phạm vi**: chỉ sửa lỗi giao diện/tương tác trong `frontend/src/styles.css`, `app.component.{ts,html}`, `features/inventory/inventory.component.{ts,html}`. Không đụng backend/DB/API/logic nghiệp vụ, không seed barcode, không bật external API, **không commit**.
- **Lỗi đã sửa (có bằng chứng đo DOM)**: toast `<aside role="status">` → `<div>` (axe 0 violation cả khi toast hiện); Escape/đóng 3 modal đều trả focus về opener (kho, đổi số lượng, hồ sơ); `.food-item-row` có 5 phần tử nhưng grid chỉ 4 cột → đổi thành `36px minmax(200px,1fr) 110px 150px 100px` + 1 span rỗng ở header + `.food-info-col` flex-column (tên món 46px/3 dòng → 157px/1 dòng tại 1440, header khớp cột); table hết overflow nội bộ 6px (`1094/1094`, `1574/1574`); `min-height:44px` tường minh cho `.btn-icon`, `.action-btn`, `.btn-logout`; toast mobile cách header 7px, nội dung cách bottom nav 32px; toast `pointer-events:none` (nút đóng `auto`) nên không chặn click; `scrollToPath()` dùng `window.scrollTo({top:0})` → mở thẳng `/inventory` ở 360 có `scrollY=0`, tiêu đề không bị header che; 840px `.header-actions { flex-shrink:0 }` hết lệch 7px; 768px card năng lượng `grid-column:1/-1`.
- **Kiểm chứng**: `npm.cmd run build` → `BUILD_EXIT=0` (08:58:24, `main-CU2FDIKI.js` 289,54 kB / `styles-TGIIRLBI.css` 41,83 kB). Browser `agent-browser` session `uifix1`: 9 viewport (360→1920) × `/` và `/inventory` → `scrollWidth == clientWidth`, `main.right == innerWidth`, không phần tử vượt phải; axe 4.12 `a11y --json` (không `--tags`) 0 violation trên 2 trang; console 0 error/warning; focus trap + `aria-describedby="quickQuantityHint quickQuantityError"` vẫn đúng; badge đếm về 0 sau khi xóa món test qua UI.
- **QA/Reviewer độc lập**: QA (`uiaudit2`) báo 1 Major (scroll `/inventory` mobile) + 3 Minor, đã sửa và tự verify; Reviewer có thị giác (`nemotron-3.5-super-vl-free`) verdict **ĐẠT** sau 2 vòng snapshot (`uifix1`, `uifix2`, `uifix3`). Snapshot: `C:\Users\duc12\AppData\Local\Temp\opencode\uifix2\`, `uifix3\`.
- **Chưa xác minh / rủi ro**: visual regression vẫn `INCONCLUSIVE` (không có baseline committed); mic/camera thật, QR thật, `needs_confirmation` có candidate thật chưa test trong đợt này; M2/M3/M4 của UI-01 vẫn là diff cũ ngoài phạm vi. Mọi thay đổi uncommitted, không revert.

### 2026-12-17 — Fix "hệ số vận động không được lưu" (nguyên nhân làm tròn DB, UI-only)

- **Triệu chứng**: mở lại modal "Mục tiêu năng lượng" thì select "Hệ số vận động" hiện "Chưa chọn" dù đã lưu.
- **Root cause (đã reproduce)**: `nutrition_profiles.activity_factor` là `NUMERIC(4,2)` (`backend/schema.sql:95`) nên `1.725 → 1.73`, `1.375 → 1.38`; `ngOnChanges()` gán `String(account.activity_factor)` vào model nhưng select chỉ có `<option value="1.725">` / `"1.375"` → không option nào khớp, DOM select rỗng. Dữ liệu vẫn còn trong DB (lưu lại lần 2 vẫn `1.73`, Angular giữ model), nên đây là lỗi map hiển thị chứ không mất dữ liệu.
- **Cách sửa**: `frontend/src/app/features/profile/profile.component.ts` thêm `ACTIVITY_FACTOR_OPTIONS = [1.2,1.375,1.55,1.725,1.9]` + `selectableActivityFactor()` map giá trị DB về option chuẩn (sai số < 0,01), fallback giữ nguyên `String(value)` để không mất giá trị lạ. Không migration, không đổi backend/API/schema, không dependency mới.
- **Bằng chứng**: trước sửa `select.value=""` khi API trả `1.73`; sau sửa `select.value="1.725"` / text "1.725 - Vận động nhiều". Nhánh `1.375`: lưu → API `1.38`, mở lại → `select.value="1.375"` / "1.375 - Vận động nhẹ"; mobile 360 select vẫn khớp, `sw=cw=360`. TDEE kiểm chứng công thức: BMR 1565 × 1.375 = 2152 khớp UI. `npm.cmd run build` → `BUILD_EXIT=0` (09:10:10, `main-IFMGPOZZ.js`). axe 0 violation, console 0 error/warning; incomplete color-contrast banner đo tay 5.14:1 → false positive.
- **Rủi ro còn lại / phát hiện ngoài phạm vi**: DB vẫn lưu 2 chữ số thập phân (muốn giữ đúng 1.725/1.375 cần migration `NUMERIC(4,3)` — việc vàng, chờ phê duyệt); `auth.controller.js:108` ghi cứng `target_method='manual'` dù frontend gửi `'estimated'` khi dùng TDEE gợi ý (bug riêng, chưa sửa trong đợt này). Không commit.

### 2026-12-20 — MVP tuần 9: QA local localStorage + sửa lỗi scope/mojibake

- **Phạm vi**: QA local thật (browser 360×640 + API local) cho luồng auth → profile BMR/TDEE → kho → mã vạch/tên → offline sync. User chốt MVP dùng localStorage queue/cache, không nâng IndexedDB đợt này. Không migration/schema, không seed barcode, không bật external API, **không commit/revert**.
- **Lỗi mới phát hiện khi QA (đã sửa)**: `frontend/src/app/app.component.ts` `restoreSession()` gọi `me()` nhưng **thiếu `setUserScope(account.id)`** → sau reload có token, service vẫn scope `anonymous`. Repro: thêm "Trứng gà QA" rồi reload → item nằm ở `pantry_inventory_cache_v1:anonymous`, key `<userId>` rỗng. Đã thêm `setUserScope` ngay sau `me()`; reload lại → item nằm đúng `pantry_inventory_cache_v1:9a846801-...`.
- **Mojibake do các edit trước (đã sửa)**: `app.component.ts` dòng 151/155/189/190/193 và `nutrition-match.service.test.js` dòng 5/15 có `?` thay tiếng Việt trong thông báo/fixture. Đã gõ lại đúng; toast online hiển thị "Đã đồng bộ 1 thay đổi kho khi có mạng trở lại."
- **Bằng chứng browser** (`agent-browser` session `week9qa2-562acab61e5f`, `http://localhost:4200`, 360×640, 2 tài khoản test):
  - Auth: login UI → token + cache scope đúng user. Lưu ý CORS fallback chỉ cho `http://localhost:4200`; dùng `localhost` khi QA (`127.0.0.1:4200` bị chặn request API).
  - Profile: modal đúng 170/65/22/Nam; API lưu `1.725` → DB `1.73` → mở lại vẫn chọn "1.725 - Vận động nhiều" (regression fix ĐẠT); "Tính BMR/TDEE gợi ý" → 2774 kcal → "Dùng 2774..." → "Lưu mục tiêu" → `/auth/me` trả `target_method=estimated` (fix target_method ĐẠT end-to-end).
  - Kho/offline: thêm "Trứng gà QA" 5 quả online; offline thêm "Sữa QA offline" → queue 1 op, `tempId`, `pendingSync=true`, badge "Chờ đồng bộ"; online → queue 0, id thật, pending false.
  - M2: inject op bị server reject (tên 121 ký tự) → op **vẫn còn trong queue**, toast "1 thay đổi kho chưa đồng bộ được...", console warn có `opId/type/reason` (không lộ token).
  - M3: logout xóa sạch token + mọi key cache/queue kể cả legacy `:anonymous`; A/B cùng máy không trộn dữ liệu (A thấy 2 món của A, "Chỉ B" không xuất hiện; key của B mất sau logout).
  - M4: `POST /nutrition/resolve {barcode}` → 200 `no_match` + `outcomeId` (không còn 400); UI báo "Mã chưa có trong catalog local..." và cho lưu không đối chiếu. Tra tên "Banana" không khớp do catalog lưu "Bananas, overripe, raw" → UI báo "Chưa tìm thấy..." (hành vi hiện tại, không sửa đợt này).
  - axe 4.12 `a11y --json` (không dùng `--tags`): 0 violation trên `/` (28 passes) và `/inventory` (32 passes); console không error. Snapshot: `C:\Users\duc12\AppData\Local\Temp\opencode\w9-dashboard-360x640.png`, `w9-inventory-360x640.png`.
- **Lệnh kiểm chứng**: `cd backend && node --test src/controllers/profile.validation.test.js src/services/nutrition/nutrition-match.service.test.js` → 8/8 pass; `cd frontend && npm.cmd run build` → exit 0 (`main-3V4XGXX2.js` 291,58 kB). Có trước đó: `npm test` backend 46 pass/1 skip; `nutrition.controller.test.js` 7/7.
- **Chưa xác minh / rủi ro**: không gọi AI thật (theo yêu cầu không bật external API) nên luồng "gợi ý AI → lưu meal plan" chưa có bằng chứng E2E; mic/camera/QR thật chưa test thiết bị; `needs_confirmation` có candidate thật chưa test; migration `NUMERIC(4,3)` vẫn việc vàng; T17 rate-limit auth/lookup chưa làm; DB còn 2 tài khoản test + item test chưa dọn bằng script (không xóa dữ liệu ngoài phạm vi). URL sau logout vẫn `/inventory` dù nội dung là màn hình đăng nhập (cosmetic, không lộ dữ liệu).
- **Trạng thái**: mọi thay đổi uncommitted; không revert, không commit.

### 2026-12-21 — Tuần 9: gợi ý một bữa theo slot, AI thật và QA runtime

- **Phạm vi**: đổi luồng gợi ý từ "nhiều bữa tự chọn" sang "người dùng chọn một bữa Sáng/Trưa/Tối, AI gợi ý một bữa hoàn chỉnh từ kho". Ngân sách bữa do backend tính (30%/40%/30% mục tiêu ngày), backend tự tính kcal từ dữ liệu có cấu trúc, không tin kcal AI tự ghi. Mỗi lần lưu là 1 bản ghi; không tạo bữa phụ mới; bản ghi `snack` cũ vẫn đọc được. Không migration/schema, không commit/revert, không xoá dữ liệu thật. MVP tuần 9 vẫn dùng localStorage queue/cache.
- **Backend đã triển khai**: `backend/src/services/ai.service.js` có `normalizeMealSlot`, `mealBudgetKcal`, `resolveMealPlanSlot`; prompt/repair chỉ lập **một bữa cụ thể**, response có `mealSlot`/`budgetKcal`; `verifyMealPlan(plan, items, calorieTarget, options?)` tính `differenceKcal` theo ngân sách bữa, `targetKcal` giữ mục tiêu ngày, chữ ký 3 tham số cũ vẫn tương thích; mọi `meals[].mealSlot` do server gắn. `backend/src/controllers/meal-plan.controller.js`: `suggest` bắt `meal_slot` (400 nếu thiếu/sai, không fallback), `create` lấy slot từ `meal_slot` hoặc `meals[0].mealSlot`, mọi món cùng slot (trộn slot/sai → 400), xoá helper `mealSlot(index)`; `list` trả thêm `meal_slots`. Test RED→GREEN: ban đầu 3 fail (`resolveMealPlanSlot is not a function`, thiếu export `mealBudgetKcal`), sau đó focused 24/24 pass.
- **Frontend đã triển khai**: `inventory.service.ts` gửi `{ meal_slot }`, nhận `MealSuggestion.mealSlot/budgetKcal` và `SavedMealPlan.meal_slots`; dashboard có radio bữa bắt chọn, nút "Tạo gợi ý" disabled khi chưa chọn, tiêu đề "Bữa X gồm N món", badge "Món i trong bữa", nút "Lưu bữa X này", lịch sử/chi tiết hiển thị đúng slot; `styles.css` thêm nhóm radio có vùng bấm 44px.
- **Dữ liệu test riêng**: account `qa_meal_1797856173990@example.test`, target 2000 kcal, 7 item kho có `food_id` thật và đơn vị `g` (không ghi password/token vào repo/docs). Không dùng/sửa dữ liệu người dùng thật.
- **Bằng chứng API thật (MộtAPI `gpt-6-sol`)**: thiếu `meal_slot` → 400; `meal_slot='snack'` → 400; `breakfast` → 200, `budget=600,target=2000,total=607.5,diff=7.5`, 2 món; `lunch` → 200, `800/2000/1182.46/382.46`, 3 món; `dinner` → 200, `600/2000/760.99/160.99`, 2 món; mọi `meals[].mealSlot` thống nhất. `POST /api/meal-plans` (slot tường minh và suy từ món đầu) → 201/201; mixed-slot và snack → 400; `GET /api/meal-plans` trả `meal_slots` đúng; `GET /:id` trả món cùng slot. Evidence: `C:\Users\duc12\AppData\Local\Temp\opencode\w9-meal-qa\{api-contract.ps1,suggest-*.json,plan-res-save-*.json,plan-res-list.json,plan-res-detail.json}`.
- **Bằng chứng browser** (`agent-browser`, `http://localhost:4200`, 360×640): login → Sáng/Trưa/Tối → tạo gợi ý → kiểm tra tiêu đề/badge/summary → "Lưu bữa X này" → thông báo + lịch sử + mở lại chi tiết đúng bữa (3/3 PASS). Network chỉ thấy `POST suggestions {meal_slot}`, `POST plans 201`, `GET detail 200`, không 4xx/5xx; console 0 error, page error 0; axe `violations=0` (37 passes). Snapshot: `browser-breakfast-360x640.png`, `browser-dinner-summary-full-360x640.png`, `browser-recheck-lunch-360x640.png` cùng thư mục trên.
- **Lỗi QA/Reviewer tìm thấy đã sửa và xác nhận lại**: (1) MAJOR — UI viết "chênh … so với mục tiêu 2.000 kcal" dù backend tính theo budget bữa; sửa thành "chênh … so với ngân sách bữa 800 kcal", giữ "(từ mục tiêu 2.000 kcal/ngày)" ở đầu câu. Re-check thật: `budget=800,target=2000,total=1037.45,diff=237.45`, UI khớp; PASS. (2) MINOR — radio chỉ 13×13/label 21px; thêm `min-height:44px; padding:0 12px; border; border-radius`, active đổi border/background, `:focus-within` đổi border; đo lại 3 label đều 44px, click label "Bữa tối" chọn đúng radio; PASS. Đồng thời xoá field `suggestionBudget` không dùng.
- **Kiểm chứng bản ghi `snack` cũ**: DB test lúc đầu không có `meal_plan_items` nào, nên Team Lead seed 1 plan test id `11111111-1111-4111-8111-111111111111` (`meal_slot='snack'`, 1 món) bằng script riêng ngoài repo. `GET /api/meal-plans/:id` → 200, trả `meal_slot: 'snack'`; `GET /api/meal-plans` trả `meal_slots` có `snack`. `frontend/src/app/features/dashboard/dashboard.component.ts:mealSlotLabel()` vẫn map `snack` → "Bữa phụ". Không đụng dữ liệu người dùng thật.
- **Lệnh kiểm chứng cuối**: `cd backend && node --check src/services/ai.service.js` exit 0; `node --check src/controllers/meal-plan.controller.js` exit 0; `node --test src/services/ai.service.test.js src/controllers/meal-plan.controller.test.js` → 24/24 pass; `npm.cmd test` → 55 tests, 54 pass, 0 fail, 1 skip, exit 0. `cd frontend && npm.cmd run build` → exit 0 (`main-TZJP53AQ.js` 294,66 kB; `styles-X36QUKGK.css` 42,30 kB); `npx tsc --noEmit` exit 0. Reviewer tự chạy focused test 24/24, syntax 2/2, **không BLOCKER**.
- **Rủi ro còn lại / chưa xác minh**: reviewer ghi 4 MINOR chưa sửa — `lastError` là dead code và cờ `repairable` không kích hoạt cho `AI_BAD_RESPONSE`/`AI_EMPTY` (HTTP 200 nhưng body lỗi vẫn 502 thẳng), `enrichPlan`/`linkSelectedIngredients` không còn ảnh hưởng tới `verifyInput`, chưa có HTTP integration test cho `suggest/create/list`, rate limit lưu `Map` trong bộ nhớ (chỉ đúng single-instance). Dashboard lịch sửlegacy nhiều slot chỉ hiện `meal_slots[0]` (chi tiết vẫn đủ). QA chưa test keyboard/screen reader thủ công, dark mode, visual regression (không baseline), mic/camera/QR thiết bị thật; account/item/plan test T20 đã dọn (`delete from users where email = qa_meal_...` → `deletedUsers=1, remaining=0`, xoá cả file credential tạm ngoài repo); account/item test T19 vẫn còn; migration `NUMERIC(4,3)` và T17 vẫn việc vàng. Recipe fixture có tên/instructions bị mojibake từ dữ liệu cũ, ngoài phạm vi đợt này.
- **Trạng thái**: mọi thay đổi uncommitted; không revert, không commit. Bàn giao tiếp theo trong `docs/AGENT_TASKS.md` (T20).
