# Bảng tác vụ điều phối AI — Bếp Nhà

Tệp này là **nguồn trạng thái** cho chế độ “chạy tiếp”. `PROGRESS.md` chỉ là nhật ký cột mốc; không ghi trạng thái tác vụ ở đây.

## Trạng thái chung

### GIT-HANDOFF — 2026-12-25

- Người dùng yêu cầu đẩy các phần mới lên Git để bắt đầu sửa báo cáo; tạm hoãn AUTO-NORM. Không triển khai thêm chuẩn hóa hoặc thay đổi dữ liệu.
- Mã giao diện đã commit `79d2972`; tài liệu/ảnh tách commit riêng, đích origin/main. Reviewer độc lập không có blocker; không còn lock. Đối chiếu push/remote cuối cùng được báo trực tiếp sau khi Git trả kết quả.
- Phạm vi bàn giao: frontend giao diện web/mobile, regression tests, UI_DESIGN_RULES/UI_REDESIGN_PLAN, ảnh và audit tại screenshots/ui-redesign, PROGRESS và Task Board. Bộ skill local chưa theo dõi từ trước không thuộc bản bàn giao sản phẩm này.
- Kiểm tra mới trước commit: frontend npm test65/65 pass, npm run build đạt lúc2026-12-24T19:53:13Z (main-QGYKMNQX.js/styles-DMX4HHBM.css). Nhánh main đã fetch origin và đồng bộ0ahead/0behind trước commit. Không đổi backend/schema/dependency.
- Phần nhận diện khi nhập, cải thiện matching và bổ sung nguồn dưới AUTO-NORM đều là đề xuất tạm hoãn; không mô tả như chức năng đã hoàn thành trong báo cáo. Browser/responsive dùng bằng chứng đã ghi ở mốc UI trước; không chạy lại thiết bị thật/provider trong lượt bàn giao Git.

### AUTO-NORM — Hướng xử lý tự chuẩn hóa thực phẩm, 2026-12-25

> **Execution note (Bếp Nhà):** Team Lead điều phối theo AGENTS/RUNBOOK; tối đa 2 sub-agent, QA + Reviewer trước khi nghiệm thu. Đây là đề xuất sau điều tra, chưa triển khai logic hoặc ghi dữ liệu.

**Goal:** Người dùng nhập tên và lưu kho thuận tiện trên cả web/mobile; tự liên kết khi đủ căn cứ, chỉ hỏi khi cần phân biệt thực phẩm.

**Architecture:** Dùng lại resolve/confirm và bộ quyết định local hiện có. Tách rõ tên người dùng nhập, hồ sơ được liên kết, kcal đủ nguồn và quy đổi đơn vị; không coi bốn việc này là một trạng thái “đã chuẩn hóa”.

**Tech Stack:** Angular 22, Express/PostgreSQL hiện có; không thêm dependency/API/schema trong hướng MVP này.

**Spec/Context:** AGENTS.md, README.md, PROGRESS.md, quy tắc NORM-V2 và bộ nutrition hiện tại.

**Bằng chứng hiện tại:**
- Frontend `onFoodNameChange()` chỉ xóa kết quả cũ, chưa tự tra cứu; phải bấm Tra cứu theo tên. Backend đã thử auto khi tạo/lưu nhưng cần outcome auto_match.
- READ ONLY DB: 127 foods, 99 nhãn validated và 28 reference_only; 97/99 validated thiếu ít nhất một trường nguồn bắt buộc. 11/127 đạt hasUsableNutrition, nhưng 0/127 đạt canAutoLinkNutrition theo chính tên hồ sơ (kiểm cả raw row và toCandidate). Nhãn validated cũ không đồng nghĩa dữ liệu đã đủ tin cậy.
- Bộ lookup trộn exact và fuzzy vào cùng danh sách rồi yêu cầu chỉ một ứng viên toàn tập. Một exact hợp lệ cộng fuzzy cũng bị yêu cầu xác nhận; chưa đo tần suất tình huống này trên dữ liệu người dùng.
- Probe mẫu: Cà rốt/Cá chép/Rau cải no_match; Trứng gà có 2 ứng viên nhưng cả hai chưa dùng được dinh dưỡng; Muối ăn cần xác nhận. Đây là mẫu tự chọn để điều tra, không phải ví dụ người dùng xác nhận.

**Global Constraints:** Không tự sửa nhãn validated/flags để vượt điều kiện; không dùng lại năng lượng SMILING đang cách ly; không gán thịt heo thành thịt nạc hoặc trứng thành trứng gà. Giữ tên nhập, explicit none, phân quyền outcome và lưu offline. Chỉ quy đổi quả/bó/ml sang gram khi có hệ số đủ nguồn; chưa đủ vẫn được lưu kho.

**Review Focus:** race khi đổi tên/state/session; chậm/mất mạng khi lưu; tên exact còn nhiều biến thể; debounce/blur tạo outcome trùng; preview và save quyết định khác nhau.

| Task | Trạng thái / lock_owner | Phạm vi và tiêu chí |
| --- | --- | --- |
| AUTO-NORM-DATA | Đề xuất; không lock | Rà provenance của danh mục phổ biến và nguồn đang có trước; tạo đề xuất dữ liệu/alias an toàn kèm nguồn và case mong đợi. Không import, sửa foods/food_aliases hoặc migration trong bước này. Dữ liệu đủ chuẩn là điều kiện bắt buộc để nghiệm thu auto thực tế; sửa UI/matching riêng không khắc phục được con số 0 hiện tại. Mọi ghi dữ liệu thật phải có bước duyệt riêng. |
| AUTO-NORM-MATCH | Đề xuất; không lock | `backend/src/services/nutrition/nutrition-lookup.service.js`, `nutrition-match.service.js` và test tương ứng; đối chiếu `food.controller.js`/`inventory.controller.js`. Xét exact/synonym an toàn trước fuzzy, giữ toàn bộ điều kiện nguồn/state/tên mơ hồ; nhiều exact xung đột vẫn hỏi. Preview và save phải cùng chính sách; không thêm foodState contract chỉ để lách khác biệt (save hiện resolve theo name). Giữ proof cho selected và preserve none khi sửa lượng. |
| AUTO-NORM-FORM | Đề xuất; không lock | `frontend/src/app/features/inventory/inventory.component.ts/.html`, `inventory.nutrition.test.cjs`; dùng style hiện có. Tự tra sau ngừng gõ khoảng 500ms hoặc rời ô, distinct/reuse theo query+state trong phiên form để blur không gọi trùng; chỉ một lượt hoạt động, giữ generation/name/token guard. Trạng thái cạnh tên, không giấu trong chi tiết: đang tìm/đã liên kết/cần chọn/chưa có dữ liệu. Không hứa đã nhận diện từ catalog-only; không gán food_id hay kcal cho mục chưa đủ điều kiện. |
| AUTO-NORM-SAVE | Đề xuất; cùng owner FORM để tránh ghi trùng file | Tách đang tra cứu khỏi đang xác nhận: tra cứu chậm/lỗi không chặn lưu tự do. Vô hiệu hóa lượt đang tra ngay khi bắt đầu lưu, đóng/đổi form; không chờ lưu thành công mới invalidate. Confirmation đang chạy phải giải quyết rõ trước khi gửi selected proof; không attach kết quả muộn. API lỗi giữ form; offline dùng queue hiện có, không làm mất lựa chọn none hoặc proof/session guard. |
| AUTO-NORM-QA | Cổng nghiệm thu; không lock | RED/GREEN cho exact+fuzzy, exact xung đột, synonym an toàn, state, thiếu nguồn; frontend debounce/blur không trùng, rename/close/save/session race, chậm/lỗi/offline, none và sửa lượng. Chạy test phù hợp + build; browser 360×640/768/1440 với cùng luồng nhập/lưu. Fixture tin cậy chỉ nằm trong test, không seed thành nguồn thật. Reviewer độc lập và dữ liệu có nguồn trước khi tuyên bố auto đã giải quyết trên môi trường thật. |

**Kiểm tra mới của lượt điều tra:** backend `node --test src/services/nutrition/nutrition-match.service.test.js src/controllers/inventory.normalization.test.js` 23/23 pass; frontend `node --test src/app/features/inventory/inventory.nutrition.test.cjs` 27/27 pass. DB chỉ SELECT trong BEGIN READ ONLY/ROLLBACK, không đọc inventory/user hoặc ghi dữ liệu. Review độc lập đã chỉ ra dependency dữ liệu, distinct lookup, invalidate lúc bắt đầu save và đồng nhất preview/save; đã đưa vào hướng trên.

**Bàn giao:** Ưu tiên AUTO-NORM theo yêu cầu mới; phần UI trước giữ nguyên. Chưa sửa code, chưa import/cập nhật DB, chưa chạy browser/build cho hướng mới vì chưa triển khai. Không còn lock của agent điều tra; không tự chạy task dữ liệu vàng.

### HOOK-TOAST — 2026-12-25

- Done trong phạm vi3khai báo CSS toast: bỏ side-tab, không suppression, không đổi menu hoặc logic thông báo. Attribution unknown giữ đúng nghĩa, không gắn là regression.
- Build đạt styles-DMX4HHBM.css; detector file trả0finding; preview fixture1440/390 viền đều1px đã xem/kiểm, fixture dọn sạch. Không có lock, chưa commit/deploy.

### Hoàn tất phần responsive bị dừng — 2026-12-25 (Asia/Saigon)

- `RESPONSIVE-WEB-MOBILE`: hoàn tất sửa trong phạm vi UI đã yêu cầu; desktop là cổng ngang mobile. Source styles.css + inventory template, không backend/schema/dependency mới. Minor input tìm kiếm14px đã thống nhất16px.
- QA runtime root đo Kho8viewport360/390/768/840/900/1024/1280/1440, bảng/header căn cột và không cắt thao tác; kiểm tra search/sort, dialog720px/keyboard desktop, Bữa ăn1280 + mobile390. Reviewer independent full65/build/source review đạt; không lock agent còn giữ.
- Bằng chứng mới:65/65 test; build2026-12-24T19:36:04Z main-QGYKMNQX.js/styles-LL5DDTGI.css; ảnh responsive-*.jpg, responsive-matrix.json và audit Kho34/0 ở docs/screenshots/ui-redesign. Kết quả gợi ý AI thật/Safari/iPhone/full E2E chưa kiểm lại.
- Dọn account QA của phần bị dừng và7item, còn0; browser đã logout. API4000 và Angular4200 polling giữ chạy; chưa commit/deploy. `UI-VISUAL-FEEDBACK` vẫn chờ người dùng nhận xét ở cả desktop/mobile, không tự coi test xanh là đã duyệt thẩm mỹ.

### Bàn giao UX-UNIFIED — 2026-12-24, sau phản hồi thiếu đồng nhất

- Người dùng chọn Kho và Bữa ăn thuận tiện ngang nhau. Đã sửa nguồn style/control trùng ở auth.css, tổ chức lại hai luồng, làm toolbar Kho gọn và tách footer modal khỏi vùng cuộn. Quy tắc thực tế tại UI_DESIGN_RULES.md; không tạo framework/dependency mới.
- UX-AUTH-UNIFY hoàn tất; consistency_audit/QA độc lập không blocker/major. Tất cả lock đã nhả. Test cuối65/65 + build main-EAUKPVIR.js lúc14:55:23Z; regression availableCount RED/GREEN; browser đo CTA/item/footer như PROGRESS.
- Ảnh đúng bản cuối: screenshots/ui-redesign/unified-*.jpg. Các ảnh cũ giữ làm lịch sử. Đã đăng xuất/dọn tài khoản QA và3item; lượt cuối xác minh user/item còn0. Local4000/4200 giữ chạy; chưa commit/deploy.
- UI-VISUAL-FEEDBACK vẫn chờ nhận xét của người dùng; không đánh dấu trải nghiệm đã được người dùng duyệt chỉ vì test/audit xanh. Kiểm thử thiết bị/provider/full browser offline vẫn ngoài phạm vi đã xác minh.

### Bàn giao giao diện mới — 2026-12-24

- Người dùng đã yêu cầu triển khai. `UI-INVENTORY`, `UI-FORMS` và phần shell/dashboard tích hợp xong trong phạm vi frontend; QA/Reviewer độc lập chấp thuận, các lock đã nhả. Không có agent đang giữ file.
- Test mới cuối: frontend65/65, production build exit0 main-FRE5ZP5Z.js/styles-TIZYMB37.css lúc14:38:17Z, diff check đạt. Browser smoke và Lighthouse snapshot 360/768/1440 có bằng chứng tại `docs/screenshots/ui-redesign/`, chi tiết giới hạn trong plan/PROGRESS. Không coi test unit là full browser offline hoặc provider thật.
- Đã sửa filter render bằng markForCheck sau repro browser, và accessible name nút số lượng sau audit. Đã dọn 1 account/4 item QA, còn0; không commit/deploy. API4000 và Angular4200 polling giữ chạy để người dùng thử.
- `UI-VISUAL-FEEDBACK`: chờ phản hồi của người dùng về bản chạy; các trạng thái “chưa triển khai/chờ baseline” ngay bên dưới là lịch sử lượt lập kế hoạch. Safari/iPhone/QR/mic, provider AI thật và full browser offline E2E chưa nghiệm thu lại trong đợt này. Không tự mở task vàng về backend/schema/dependency.

### Kế hoạch thay đổi giao diện — 2026-12-24

- `UI-PLAN`: đã lập bản đề xuất `docs/UI_REDESIGN_PLAN.md`, có rà source độc lập; chưa triển khai hoặc nghiệm thu UI. Team Lead giữ docs; agent ui_plan_review chỉ đọc, không giữ lock ghi.
- `UI-DESIGN-BASELINE`: chờ review hướng thiết kế. Bước kế tiếp là mở lại local, chụp baseline và làm mockup Tổng quan/Kho mobile + desktop. Localhost:4200 hiện trả ERR_CONNECTION_REFUSED; không coi screenshot/test cũ là bằng chứng lượt này.
- Các task triển khai dự kiến và file scope/tiêu chí QA nằm trong plan. Chỉ kích hoạt và cấp lock sau khi chốt hướng; tối đa 2 agent, CSS/app/dashboard chỉ một owner ghi cùng lúc. Không có task UI production đang chạy.
- Giữ nguyên API/schema/auth/offline, không dependency mới, QR/mic tiếp tục hoãn. Không có commit/deploy trong lượt lập kế hoạch.

### Đồng bộ Git phục vụ báo cáo — 2026-12-24

- Người dùng yêu cầu đẩy Git. Mã ứng dụng/test/tài liệu đã commit `7a60d94`; các skill chưa theo dõi giữ local. Bàn giao NORM-V2 bên dưới vẫn là nguồn kết quả nghiệp vụ; dòng “chưa commit” ở lịch sử đã được thay thế bởi mốc này.
- Lượt đóng gói: backend 111 pass + 3 skip DB; frontend 54 pass; staged diff check đạt. Chuẩn bị push origin/main thông thường sau fetch xác nhận remote không có commit mới cần hợp nhất; kết quả push được xác minh bằng remote HEAD.
- Khi sửa báo cáo: phân biệt 164 metadata với hồ sơ có kcal đủ căn cứ; không nâng QR/mic/iPhone thật thành đã kiểm thử. Không còn lock agent.

### Bàn giao NORM-V2 — 2026-12-24, sau QA/review

- NORM-BACKEND-RESUME, NORM-FRONTEND-RESUME và phần engine/catalog/importer: hoàn tất triển khai trong phạm vi đã duyệt. Lock Boyle/Locke đã giải phóng; không còn agent giữ file. Các mục bên dưới là lịch sử.
- QA + review độc lập đạt. Team Lead chạy lại full backend có PostgreSQL thật: 114 pass/0 fail/0 skip; frontend 54/54, build `main-WBPCAPXJ.js`; extraction self-check và dry-run đạt. Không import dữ liệu catalog vào DB.
- Browser 360/768/1440 đã kiểm tra card nguồn và axe (0 violation/0 incomplete lượt cuối). Provider AI thật trả partial đúng cảnh báo và không cho lưu. Selected → sửa số lượng → none có UI/SQL proof; đã dọn 1 account/2 item/5 outcome QA, xác minh còn 0, browser đóng. Dev servers localhost:4000/4200 còn chạy.
- **NORM-SOURCE-ENERGY còn mở**: 164 metadata tìm kiếm được nhưng 0 hồ sơ kcal mới đủ điều kiện; 19 hồ sơ SMILING cũ bị loại khỏi tính kcal theo snapshot nguồn mâu thuẫn. Cần tài liệu chính thức rõ đơn vị, không tự suy ENERGY thành kcal. Xem `NUTRITION_CATALOG_V2_AUDIT.md`; importer chỉ dry-run cho đến khi có dữ liệu đủ căn cứ và duyệt ghi thật.
- **NORM-HOUSEHOLD-SOURCE còn mở**: 23 nhóm hệ số cũ chưa có provenance bị cách ly; cần nguồn theo từng thực phẩm trước khi dùng quả/bát/bó/ml tính kcal. Không thêm schema/dependency. Safari/iPhone thật chưa kiểm tra; QR/mic vẫn hoãn.
- Chưa commit do worktree chứa thay đổi từ trước; không gom toàn bộ bằng `git add .`. Chi tiết lệnh, snapshot và giới hạn ở đầu `PROGRESS.md`.

### Tiếp tục NORM-V2 — 2026-12-24

- Bộ duyệt lệnh phiên trước bị lỗi hạn mức; lượt này đã đọc lại trạng thái và tiếp tục kiểm thử. Hai agent cũ không còn tồn tại, lock cũ được thu hồi.
- NORM-BACKEND-RESUME: Boyle giữ backend runtime normalization + tests; NORM-FRONTEND-RESUME: Locke giữ inventory/service types + tests, dashboard nếu cần cho kcal một phần. Team Lead giữ engine/catalog/importer/docs và browser QA. Không ghi đè catalog DB đang dùng, không migration/dependency mới.
- Nguồn thực tế 164 mã khác nhau (trang FAO giới thiệu 162); ENERGY chưa rõ đơn vị nên 164 metadata đang cách ly năng lượng, không tuyên bố có 164 hồ sơ kcal đã xác minh. Cần hoàn tất tích hợp/QA/reviewer trước đánh dấu xong.

### Đang triển khai — NORM-V2, 2026-12-23

- Người dùng duyệt kế hoạch mở rộng nguyên liệu Việt Nam; auto-link chỉ khi khớp duy nhất hồ sơ verified, còn lại cho chọn. QR/mic hoãn.
- NORM-BACKEND: agent Wegener giữ lock controllers food/inventory/meal-plan/nutrition, nutrition lookup/match và tests; NORM-FRONTEND: James giữ lock component inventory, service types/payload và tests frontend; Team Lead giữ engine, từ điển, nguồn/catalog/importer/tests và docs. Tối đa 2 sub-agent; QA/reviewer rà chéo trước nghiệm thu.
- Không ghi đè DB đang dùng, không migration/dependency mới. Import chỉ dry-run và fixture transaction rollback cho đến khi có báo cáo chênh lệch và duyệt ghi catalog. Bảo toàn UUID kho và snapshot thực đơn lịch sử.

### Bàn giao mới nhất — triển khai ngày 2026-12-23

| Task | Trạng thái hiện hành | Bằng chứng / phần còn lại |
|---|---|---|
| T06 — offline | MVP đã sửa và qua review; còn giới hạn | Scope/token đa tab, queue logout, ID tạm, cache recovery, uncertain/manual retry và chặn lưu lặp có regression; browser mobile thực tế đạt. Chưa transaction nguyên tử, server idempotency hoặc xử lý xung đột giữa thiết bị. |
| T16 — nutrition API | Đạt phạm vi local đã triển khai | HTTP mock auth/validation/provider lỗi + PostgreSQL SQL ownership/alias/confirm/no-match và rollback sạch; provider ngoài thật chưa nghiệm thu, UI vẫn dùng local. |
| T17 — hardening | Đã triển khai theo duyệt | Middleware auth10/15 phút/IP, suggest10/phút/user, lookup60/phút/user, 429+Retry-After; gỡ limiter AI cũ trùng; log provider không dữ liệu tra cứu; timeout/retry AI đã có test. Giới hạn một process. |
| HTTP meal-plan | Đạt kiểm thử bổ sung | Auth, slot, gợi ý/lưu/list/detail/ownership/kcal/vượt kho/lỗi provider bằng HTTP với pool/provider mock; không xem mock là rollback DB thật. |
| T05/T07 — thiết bị | Còn mở | Camera/QR và transcript mic thật cần điện thoại/quyền thiết bị; không đánh dấu đạt bằng mock. |
| T08 — báo cáo/slide | Tạm hoãn theo chỉ đạo trước | Không tự coi là hoàn thành. |
| T09 — ngày bắt đầu | Chưa có | Giữ mốc bàn giao tuần 11/15, không tự suy ra lịch. |

- QA + reviewer độc lập đã rà chéo; finding limiter kép đã tái hiện RED và sửa GREEN. App reconnect hồ sơ được review bổ sung.
- Backend full suite bật DB thật: 77 pass/0 fail/0 skip; fixture rollback. Browser 360/768/1440 có snapshot card phục hồi, axe 0; đã dọn đúng 1 account/3 item QA do phiên này tạo, browser đã đóng.
- Frontend cuối sau sửa reconnect: `npm.cmd test` 25/25 pass, build exit 0 (`main-GMQVVUIG.js`, 2026-12-23T16:10:54Z); syntax backend và diff check đạt. API đã restart nạp mã mới, frontend local còn chạy.
- Lock: không còn agent giữ file; Team Lead tích hợp trực tiếp, chưa commit vì worktree có thay đổi sẵn của người dùng. Không `git add .`.
- Phần dưới là lịch sử, không dùng các dòng 0/3, blocked hoặc “chưa sửa offline” cũ thay cho mốc này. Bước kế tiếp: nghiệm thu thiết bị thật và lựa chọn phạm vi chống trùng/xung đột đa thiết bị trước khi mở rộng backend.

- QA mới trong lượt đối chiếu: offline regression 3/3 pass trên working tree đang sửa, nhưng mô phỏng Node/VM hai tab vẫn tái hiện queue A dùng token B sau khi localStorage đổi phiên. Offline chưa đạt nghiệm thu. Bước kế tiếp: regression đa tab, ràng buộc queue với chủ phiên, rồi kiểm tra cache/quota/ID tạm và browser. Không có lock sub-agent còn giữ; agent chỉ đọc và đã bàn giao. Kết quả 0/3 dưới đây thuộc mốc mã cũ.

- Đối chiếu kế hoạch gốc ngày 2026-12-23: mốc hiện hành tuần 11/15; offline thuộc tuần 6–8 còn cần nghiệm thu, BMR/TDEE/AI thuộc tuần 9–12 đã có triển khai. Kiểm tra mới: backend 57 pass/1 skip DB/0 fail; frontend production build exit 0. Chưa browser/DB/provider thật trong lượt rà soát. Giữ nguyên thay đổi ứng dụng chưa commit; không tự đánh dấu offline hoàn thành theo nhật ký cũ.

### Tuần 11/15 — đối chiếu ngày 2026-12-23

- Offline regression được giữ tại `frontend/src/app/core/services/inventory.offline.test.cjs`: chạy riêng hiện 0/3 pass, cần sửa root cause và chuyển GREEN; chưa có bản sửa an toàn. Tiếp tục thiết kế journal, khóa nhiều tab, trạng thái chưa rõ và đối chiếu, test quota/cache/legacy/scope/khôi phục.
- API nutrition: đã thêm `externalLookupStatus` tách nguồn ngoài chưa tra/có kết quả/không có kết quả/không khả dụng; test HTTP mock cả lỗi nguồn, thiếu key, lỗi cache, local match. Backend 57 pass/1 skip/0 fail; chưa kiểm tra DB/provider thật, UI chưa dùng trạng thái mới.
- Offline: regression tạm tái hiện logout mất queue, đổi tài khoản khi sync và POST trùng khi mất phản hồi; bản sửa và test tạm thu hồi vì còn thiếu UI phục hồi, đồng bộ cache và bảo vệ nhiều tab. Tiếp tục là ưu tiên mở, chưa đánh dấu xong.
- Cập nhật triển khai: sửa Open Food Facts không biến năng lượng thiếu thành 0 kcal; test RED/GREEN, backend 57 pass/1 skip/0 fail, QA và reviewer độc lập đã kiểm tra. Test barcode và lỗi provider có mock; provider lỗi hiện vẫn giống no-match, cần xử lý phân biệt theo contract phù hợp.
- Offline chưa sửa: nguy cơ duplicate xảy ra cả khi tạo online mất phản hồi lẫn khi sync. Cần thiết kế trạng thái kết quả chưa rõ/đối chiếu hoặc idempotency bền vững; kiểm thử tối thiểu hai tab, chuyển tài khoản, request treo/mất phản hồi sau commit, crash/reload và thao tác cùng item đang chờ. Không áp schema hay ghi dữ liệu thật trong phiên này.
- Tuần 11 theo người dùng xác nhận thuộc giai đoạn 4 của kế hoạch: BMR/TDEE, gợi ý AI và kiểm tra năng lượng (tuần 9–12). Chưa có ngày bắt đầu thực tế; không suy ra ngày lịch.
- Ưu tiên: an toàn dữ liệu offline còn tồn từ giai đoạn trước; hoàn thiện test API dinh dưỡng và phân quyền; rà giới hạn provider, test luồng AI và thiết bị thật. Báo cáo/slide tạm hoãn.
- Các dòng T03–T07, T16–T17 và bàn giao cũ bên dưới có trạng thái lịch sử; không xem dòng `blocked`/`chưa làm` là mô tả hiện tại nếu trái với bằng chứng mới ở đây và trong PROGRESS.
- T16: route đang dùng và có xác thực; test HTTP auth/validation, auto-match/no-match và owner/khác owner đã chạy với pool giả lập (backend 56 pass, 1 skip, 0 fail ngày 2026-12-23). Cần kiểm tra SQL/ownership trên DB test thật và lỗi provider trước khi nghiệm thu.
- T17: AI timeout/retry đã có test; rate limit và xử lý lỗi provider còn cần đánh giá. Không tự áp migration hoặc thay đổi xác thực.
- Offline: tái hiện logout xóa queue; phân tích code cho thấy có race khi đổi tài khoản trong sync, có thể lặp POST nếu phản hồi mất, và có thể mất hiển thị thay đổi chờ khi list. Chưa sửa; xử lý cần test thứ tự, phiên, máy chung và kết quả không chắc chắn trước khi tuyên bố an toàn.

### Bàn giao rà soát 2026-12-23

- Ưu tiên ứng dụng; báo cáo và slide tạm hoãn theo yêu cầu.
- T16: giữ `/api/nutrition/*` vì frontend đang sử dụng. Bổ sung test HTTP auth/validation; còn thiếu happy path, phân quyền kết quả và lỗi provider với fixture DB.
- Offline: đã tái hiện test tạm logout xóa queue chưa đồng bộ; bản sửa thử đã thu hồi sau review vì race khi chuyển tài khoản giữa lúc sync và nguy cơ tạo trùng khi mất phản hồi. Cần thiết kế/kiểm thử lại bảo toàn queue, thứ tự, cache và cách ly tài khoản, kể cả dữ liệu cũ vô chủ và quyền riêng tư máy chung. Mã offline chưa sửa.
- T17: timeout AI đã có; rà tiếp rate limit và lỗi provider theo mã thực tế. Kiểm thử camera, giọng nói, QR và PWA trên điện thoại thật còn mở.

- Cập nhật: 2026-12-22.
- Tuần hiện tại: **11 / 15** (Tuần 10 đã đóng và đạt DoD; ngày bắt đầu trong `docs/Dự kiến kế hoạch CNTT Hoàng Minh Đức_Checked (1).docx` vẫn để trống, không tự suy diễn từ ngày).
- Chế độ: **xanh tự làm, vàng hỏi, đỏ cấm** (xem `AGENTS.md` mục 11).
- Ma trận model: xem `AGENTS.md` mục 4.4. Không tự đổi model ngoài ma trận đã chốt.
- Quy ước trạng thái: `ready` (sẵn sàng), `in_progress` (có lock), `blocked` (chờ phụ thuộc hoặc phê duyệt), `done` (có bằng chứng).
- Không được ghi secret, mật khẩu hay token vào tệp này.

## Tác vụ

| ID | Việc | Phạm vi file | Agent | Model | Skills | Phụ thuộc | Tiêu chí xong | Trạng thái | Bằng chứng | Lock | Cập nhật |
|---|---|---|---|---|---|---|---|---|---|---|---|
| T01 | Gắn route `/api/nutrition` vào server; sửa `resolve` cho phép tra cứu chỉ bằng `barcode` | `backend/src/server.js`, `backend/src/controllers/nutrition.controller.js`, `nutrition.controller.test.js` | Backend | `opencode/seaglass-alpha-free#max` | `backend-patterns`, `api-design`, `security-and-hardening`, `test-driven-development` | QA + Reviewer | `node --check` đạt; `npm test` đạt; request chỉ có barcode không bị 400; không đụng auth/CORS | done | RED 21 test/1 fail → GREEN 27/27; Team Lead chạy lại `npm test` 27/27; commit `57732ac` | — | 2026-12-01 |
| T01b | Áp dụng migration `20261123_001/002` lên PostgreSQL cục bộ | `backend/migrations/` | Team Lead (hỏi người dùng) | `opencode/big-pickle` | `postgres-patterns` | T01 + phê duyệt | Có lệnh chạy và kết quả; dữ liệu cũ không bị xóa | done | User duyệt scratch. Backup `C:\Users\duc12\AppData\Local\Temp\opencode\pantry_pwa_pre_migration_20261202_081258.sql` (56338 bytes). `psql` PG18 áp 001/002 thành công: thêm 4 bảng nutrition, 2 constraint guard, backfill 127 foods/28 ref flags/127 aliases. `npm.cmd run import:nutrition-reference` → “Đã nhập 28 hồ sơ dinh dưỡng tham chiếu”. Verify: foods 127, ref_28 28, aliases 127, 3 nguồn. | — | 2026-12-02 |
| T02 | Dọn các thay đổi chưa commit từ 23/11 thành các commit nhỏ, có test | Các file đang `M`/`??` liệt kê bởi `git status` | Team Lead | `opencode/big-pickle` | `git-workflow-and-versioning`, `ponytail`, `test-driven-development` | QA + Reviewer (đều đã có kết quả) | `npm test` đạt; Angular dev build đạt; `git diff --staged` không có secret; commit tách theo backend/frontend/docs | done | QA: 27/27 test, 7/7 `node --check`; Reviewer: không secret, đã chỉ a11y rồi `flint#medium` sửa. Commit `bb2da8a`, `a5c6688`, `57732ac`, `517b81d` (backend), `f46b90c` (frontend), `d3be008` (docs/skill). Team Lead build lại lúc 08:37:20 đạt, `git diff --cached --check` sạch | — | 2026-12-01 |
| T03 | Tính BMR/TDEE có trích dẫn, hiển thị cho người dùng xác nhận | `backend/src/controllers/auth.controller.js`, `frontend/src/app/features/profile/*` | Backend + Frontend | `seaglass#max`, `flint#medium` | `nutrition-engine`, `api-design`, `angular-developer` | T02 | Có unit test công thức/hệ số; UI hiện kết quả và cho xác nhận; không kết luận y khoa | blocked (T02) | chưa có | — | 2026-12-01 |
| T04 | Quét mã vạch + tra cứu/đối chiếu + người dùng xác nhận | `frontend/src/app/features/inventory/*`, `backend/src/routes/nutrition.js` | Frontend + Backend | `flint#medium`, `seaglass#max` | `angular-developer`, `accessibility`, `security-and-hardening`, `api-design` | T01 | Có nút quét và nhập tay dự phòng; kết quả luôn cần xác nhận; snapshot 360×640 | blocked (T01) | chưa có | — | 2026-12-01 |
| T05 | Nhập giọng nói cho form kho, kết quả cần xác nhận | `frontend/src/app/features/inventory/inventory.component.ts`, `.html`, `frontend/src/styles.css` | Team Lead (tạm, chờ QA gate) | `opencode/big-pickle` | `angular-developer`, `accessibility` | T02 (đã commit) | Web Speech API có fallback thủ công; transcript hiển thị để sửa; snapshot | in_progress | Build dev 08:17 và 08:37:20 đều đạt; code nằm trong commit `f46b90c`; **chưa có snapshot browser** (thiếu tài khoản QA) | Team Lead | 2026-12-01 |
| T06 | Offline kho tối thiểu: IndexedDB + hàng đợi thêm/sửa/xóa + đồng bộ | `frontend/src/app/core/services/*`, `frontend/src/app/features/inventory/*` | Frontend | `opencode/flint-40b-free#medium` | `angular-developer`, `ponytail`, `test-driven-development` | T02 | Test mất mạng → có mạng; xử lý xung đột; không mở rộng sang AI offline | blocked (T02) | chưa có | — | 2026-12-01 |
| T07 | E2E và browser QA các luồng bắt buộc | `tests/` (nếu thêm), QA artifacts | QA | `opencode/hy4-flash-free#high`, `opencode/nemotron-3.5-super-vl-free` | `test-driven-development`, `e2e-testing`, `agent-browser`, `accessibility` | T03–T06 | Luồng đăng ký → kho → QR/giọng nói → gợi ý → lưu thực đơn có bằng chứng; dọn dữ liệu QA | blocked | chưa có | — | 2026-12-01 |
| T08 | Cập nhật báo cáo theo trạng thái mã thật; chuẩn bị slide/demo | `docs/Báo cáo đồ án PWA...docx` | Docs | `opencode/mimo-v2.6-flash-free` | `git-workflow-and-versioning` | T07 | Chương 3/Kết luận khớp mã; slide và demo có tệp; không tuyên bố tính năng chưa có | blocked | chưa có | — | 2026-12-01 |
| T09 | Điền ngày bắt đầu thực tế vào kế hoạch/tệp này | `docs/AGENT_TASKS.md`, file kế hoạch DOCX | Team Lead | `opencode/big-pickle` | `git-workflow-and-versioning` | Người dùng cung cấp ngày | Có ngày cụ thể để tự tính tuần; không tự suy diễn | blocked (cần input) | chưa có | — | 2026-12-01 |
| T10 | Cài skill làm rõ yêu cầu/mô hình nghiệp vụ và sửa phần tổng hợp `PROGRESS.md` | `.agents/skills/`, `skills-lock.json`, `AGENTS.md`, `PROGRESS.md`, tệp này | Team Lead | `opencode/big-pickle` | `find-skills`, `git-workflow-and-versioning` | Người dùng duyệt phương án A | 4 skill cài xong, 34 skill hiện diện, lock đúng; phần đầu PROGRESS khớp mã; commit riêng | done | `skills list` 34; `skills-lock.json` 4 entry (`grilling`, `grill-me`, `grill-with-docs`, `domain-modeling`); audit Gen/Socket/Snyk an toàn. `AGENTS.md` mục 5.7 cập nhật. `PROGRESS.md` có "Tóm tắt nhanh" + 5 mục đầu khớp mã. `git diff --cached --check` sạch; commit `d3be008` | — | 2026-12-01 |
| T11 | Quyết định đưa vào repo 30 skill nền (~27 MB) và báo cáo `.docx` đang thay đổi (2,6 → 4,9 MB) | `.agents/skills/*`, `docs/Báo cáo đồ án PWA...docx`, `skills-lock.json` | Team Lead (hỏi người dùng) | `opencode/big-pickle` | `git-workflow-and-versioning` | Người dùng phê duyệt | Có quyết định rõ track hay giữ máy; nếu commit thì tách riêng, không `git add .` | done (có quyết định) | Người dùng chốt giữ `.agents/skills/*` ngoài Git; `skills-lock.json` được commit riêng; báo cáo `.docx` commit riêng `8317be9` | — | 2026-12-22 |
| T12 | Chốt quyết định kiến trúc trước Phase 1: Y1 `/api/nutrition/*` + nguồn sự thật mục tiêu calo | `docs/AGENT_TASKS.md`, `PROGRESS.md`, (sau khi chốt mới sửa code liên quan) | Team Lead (hỏi người dùng) | `opencode/big-pickle` | `api-design`, `domain-modeling` | Người dùng chốt nguồn calo | Có quyết định rõ nguồn calo; Y1 `/api/nutrition/*` xử lý độc lập theo T16 | done (nguồn calo) | Người dùng chốt `nutrition_profiles.target_kcal` là nguồn ưu tiên, `users.daily_calorie_target` là fallback; auth/me và meal-plan dùng cùng thứ tự ưu tiên; test `readDailyCalorieTarget` pass | — | 2026-12-22 |
| T13 | Thống nhất nguồn mục tiêu năng lượng cho luồng gợi ý/lưu meal plan | `backend/src/controllers/meal-plan.controller.js`, `backend/src/controllers/auth.controller.js`, test liên quan | Backend | `opencode/seaglass-alpha-free#max` | `backend-patterns`, `postgres-patterns`, `api-design`, `test-driven-development` | T12 + QA/Reviewer | Meal-plan đọc cùng nguồn calo với `/auth/me/profile`; có test case lệch dữ liệu giữa `users` và `nutrition_profiles`; `node --check` + `npm test` pass | done | `publicUserColumns` ưu tiên `p.target_kcal`; `readDailyCalorieTarget()` dùng `COALESCE(p.target_kcal, u.daily_calorie_target)`; test đồng bộ nguồn pass trong backend suite 54/54 | — | 2026-12-22 |
| T14 | Bổ sung DB integration test cho G5 `findExactNutritionFood()`/alias lookup | `backend/src/controllers/food.controller.test.js` hoặc test integration mới, fixture DB test | Backend/QA | `opencode/seaglass-alpha-free#max` | `test-driven-development`, `postgres-patterns`, `systematic-debugging` | T12 (không bắt buộc) + DB test riêng | Có test query thật PostgreSQL cho alias/case/no-match; chạy pass; dữ liệu test được dọn | done | `backend/src/controllers/food.lookup.integration.test.js` chạy trên PostgreSQL cục bộ: 1/1 pass, fixture chạy trong transaction và ROLLBACK. Reviewer không tìm thấy blocker/major. Lệnh: nạp `backend/.env` trong process, `RUN_DB_INTEGRATION_TESTS=1`, `npm.cmd test -- src/controllers/food.lookup.integration.test.js` | — | 2026-12-22 |
| T15 | Browser smoke/E2E luồng auth → profile → kho → dashboard → gợi ý/lưu meal plan | frontend runtime, test/evidence notes | QA/Browser | `opencode/nemotron-3.5-super-vl-free` | `browser-qa`, `e2e-testing`, `agent-browser` | server local chạy được | Có bằng chứng mới (log/snapshot) cho viewport 360x640; không có lỗi console blocker; xác nhận refactor inventory/dashboard không hồi quy | done | 2026-12-20 session `week9qa2-562acab61e5f`: login UI, profile BMR/TDEE 2774 + `target_method=estimated`, kho CRUD/offline queue/sync, barcode `no_match` 200, axe 0 violation, snapshot `w9-*-360x640.png`. 2026-12-21 bổ sung phần còn lại: AI thật 3 slot → lưu/xem lại meal plan (xem T20), snapshot `w9-meal-qa/browser-*-360x640.png` | — | 2026-12-21 |
| T16 | Xử lý Y1 `/api/nutrition/*` theo quyết định (gỡ tạm hoặc hoàn thiện + test) | `backend/src/server.js`, `backend/src/routes/nutrition.js`, `backend/src/controllers/nutrition.controller.js`, tests/docs | Backend | `opencode/seaglass-alpha-free#max` | `api-design`, `security-and-hardening`, `api-test-suite-builder`, `test-driven-development` | T12 | Nếu gỡ: không còn mount/public surface thừa; docs khớp. Nếu giữ: có test auth/validation/barcode/no-match/provider-fail và docs rõ | blocked (T12) | Chưa làm | — | 2026-12-07 |
| T17 | Hardening vận hành: timeout MotAPIs + rate limit auth/suggest/lookup + log cảnh báo lookup | `backend/src/server.js`, `backend/src/services/ai.service.js`, route/middleware liên quan | Backend | `opencode/seaglass-alpha-free#max` | `security-and-hardening`, `backend-patterns`, `api-design` | T16/T13 ưu tiên xong trước | Có timeout cho AI call; rate limit cơ bản; log không lộ secret; test/smoke pass | blocked (T12, cần cân dependency/policy) | Chưa làm | — | 2026-12-07 |
| T18 | UI-01: hoàn thiện luồng giao diện, CSS responsive 360×640, a11y/PWA shell; sửa lỗi Reviewer + QA | `frontend/src/app/app.component.*`, `features/{auth,dashboard,inventory,profile}/*`, `core/services/inventory.service.ts`, `src/styles.css`, `src/auth.css`, `index.html`, `public/manifest.webmanifest` | FE Agent → Team Lead → QA/Reviewer | `flint-40b-free#medium` / `seaglass-alpha-free#max` / `hy4-flash-free#high` | `angular-developer`, `accessibility`, `ui-ux-pro-max`, `frontend-design`, `ui-styling`, `no-slop-ui`, `antislop-design`, `impeccable`, `ponytail`, `verification-before-completion`, `agent-browser` | — | Build `BUILD_EXIT=0`; QA browser 360/768/1440 có snapshot + console + axe; Reviewer không còn BLOCKER/MAJOR | done (SHIP WITH FIXES) | Build 14:14:22 & 14:31:17 exit 0; QA re-verify 3/3 fixed (`RE_01_layout_360.json`, `RE_02/03/04_*_axe.json` 0 violation, `RE_05/06_*` offline giữ token), `RE_REPORT.md`; Reviewer B1/M1 đã sửa | — | 2026-12-14 |
| T19 | MVP tuần 9: verify M2/M3/M4 + sửa scope user sau reload và mojibake thông báo | `frontend/src/app/app.component.ts`, `backend/src/services/nutrition/nutrition-match.service.test.js` | Team Lead (QA phát hiện) | `opencode/big-pickle` | `systematic-debugging`, `ponytail`, `verification-before-completion`, `agent-browser` | — | Reload có token ghi cache đúng key user; logout xóa mọi key; op bị reject không mất; barcode-only không 400; test/build xanh | done (uncommitted) | Repro `anonymous` cache → thêm `setUserScope(account.id)` trong `restoreSession()`; reload cache đúng `<userId>`. M2 reject op giữ lại + toast; M3 2 account không trộn + logout clear; M4 resolve barcode 200 `no_match`. `node --test` 8/8; `npm.cmd run build` exit 0 | — | 2026-12-20 |
| T20 | Gợi ý một bữa theo slot (Sáng/Trưa/Tối) + AI thật + lưu đúng `meal_slot` | `backend/src/services/ai.service.js`, `ai.service.test.js`, `backend/src/controllers/meal-plan.controller.js`, `meal-plan.controller.test.js`, `frontend/src/app/core/services/inventory.service.ts`, `frontend/src/app/features/dashboard/dashboard.component.{ts,html}`, `frontend/src/styles.css` | Backend + Frontend + QA + Reviewer → Team Lead | Backend/Reviewer `opencode/deepseek-v4.1-flash-free#max`; Frontend `opencode/flint-v1.1-free`; QA `opencode/hy4-flash-free#high` | `backend-patterns`, `api-design`, `angular-developer`, `accessibility`, `browser-qa`, `agent-browser`, `code-review-and-quality`, `ponytail`, `verification-before-completion` | T19 (dữ liệu test scope đúng) | `meal_slot` bắt buộc; budget 30/40/30 do backend tính; 1 bản ghi/slot; snack cũ đọc được; AI thật + browser 360×640 + axe 0 | done (uncommitted, SHIP WITH FIXES) | API thật 3 slot: 600/800/600 cho target 2000, 2–3 món, slot thống nhất; thiếu/sai slot 400, mixed/snack khi lưu 400; browser 3/3 lưu/mở lại đúng bữa, console 0, axe 0. Reviewer không BLOCKER; QA major "chênh so với mục tiêu ngày" và radio 21px đã sửa, recheck PASS (`browser-recheck-lunch-360x640.png`, label 44px, `chênh 237,45 so với ngân sách bữa 800`). Focused test 24/24; `npm test` 54 pass/0 fail/1 skip exit 0; build/tsc exit 0 (`main-TZJP53AQ.js`). Legacy snack plan test id `1111…1111` đọc qua GET detail/list 200 | — | 2026-12-21 |
| T21 | Giữ hệ số vận động với độ chính xác ba chữ số thập phân | `backend/migrations/20261222_003_activity_factor_precision.sql`, `backend/schema.sql`, test hồ sơ liên quan | Team Lead + Backend/Reviewer | `opencode/seaglass-alpha-free#max` | `postgres-patterns`, `test-driven-development`, `verification-before-completion` | Phê duyệt migration; backup scratch | Backup trước migration; cột `nutrition_profiles.activity_factor` là `NUMERIC(4,3)`; reapply migration không lỗi; dữ liệu hiện tại không mất; test backend xanh | done (scratch) | Backup `C:\Users\duc12\AppData\Local\Temp\opencode\pantry_pwa_pre_activity_factor_20261222_141519.sql`; migration áp thành công, reapply thành công, verify `numeric_precision=4|numeric_scale=3`, 4 profile có hệ số vẫn còn; backend 54 pass/0 fail/1 skip, frontend build exit 0 | — | 2026-12-22 |

## Việc vàng/đỏ đã biết

- **Vàng**: T01b (migration), T11 (skill nền/docx), thêm dependency, đổi endpoint ngoài/Open Food Facts, đổi CORS/xác thực, dữ liệu thật.
- **Đỏ**: xóa dữ liệu người dùng thật, force push, ghi secret vào repo, sửa test để che lỗi.

## Kết quả hiệu chỉnh model (vòng đầu, 2026-12-01)

- `opencode/seaglass-alpha-free#max`: **giữ lại**. Reviewer tìm đúng 4 lỗi đã biết và phát hiện thêm hồi quy `activityFactor`/a11y; Backend T01 làm RED→GREEN 27/27, diff đúng phạm vi. Không đổi sang `tidepool#max`.
- `opencode/flint-40b-free#medium`: **giữ lại**. G5-A11Y trả đúng file, build lần 1 fail `TS2345` tự sửa bằng handler `openInventory()`, build lần 2 đạt 08:35:59; Team Lead build lại 08:37:20 đạt. Không đổi sang `beam#medium`.
- `opencode/hy4-flash-free#high`: QA đạt (test, syntax, build thật). Giữ lại.
- `agent-browser` chạy được Chrome 157 (cảnh báo lỗi thời, không chặn). Tuy nhiên không có tài khoản QA để vào modal kho → T05 chưa có snapshot; đã đóng phiên browser, không ghi nhận sai sự thật.

## Bàn giao hiện tại

- Đã xong: T02 — backend `bb2da8a`/`a5c6688`/`57732ac`/`517b81d`, frontend `f46b90c`, docs/skill `d3be008`; QA 27/27, dev build 08:37:20 đạt. T10 — 34 skill, lock đúng, tổng hợp `PROGRESS.md` sửa xong. T01b — migration scratch áp xong. **T18 (UI-01)** — QA `SHIP WITH FIXES`, 3/3 lỗi đã verify, build xanh 14:31:17. **T19 (MVP tuần 9)** — M2/M3/M4 verify browser/API xong, sửa scope reload + mojibake, `node --test` 8/8, build 08:06 exit 0; **chưa commit** theo yêu cầu. **T15 done** — smoke auth/profile/kho/offline/axe xong; 2026-12-21 bổ sung AI thật + lưu/xem lại meal plan (T20). **T20 done (uncommitted, SHIP WITH FIXES)** — gợi ý 1 bữa theo slot, QA API/browser thật 3/3, Reviewer không BLOCKER, 2 lỗi UI đã sửa và recheck PASS.
- Đang mở: T05 — code đã commit; UI-01 QA đã chụp đủ luồng voice UI "Nói/Dừng" (360/768) nhưng không assert transcript → có thể đóng ở phiên chốt nếu người dùng đồng ý.
- Bị chặn: T11 (30 skill nền + docx), T09 (ngày bắt đầu), T12/T16/T17 (quyết định Y1 + nguồn calo).
- Rủi ro đã ghi nhận: M2/M3/M4 **đã verify xong ở T19** (op reject vẫn giữ, cache/queue scope user + logout clear, barcode-only 200). Còn mở: modal profile chưa focus trap; mic/camera/QR thật chưa kiểm chứng; `needs_confirmation` có candidate thật + visual regression `INCONCLUSIVE`; AI thật → lưu meal plan **đã xác minh ở T20**; migration `NUMERIC(4,3)` là việc vàng; DB account/item/plan test T20 đã dọn bằng script (`deletedUsers=1, remaining=0`) + xoá credential tạm; account/item test T19 vẫn còn. Chi tiết `PROGRESS.md` mốc 2026-12-14, 2026-12-20 và 2026-12-21. Ngoài ra: commit `f46b90c` gộp đợt đổi CSS/index.html có sẵn, báo cáo `.docx` tăng gấp đôi dung lượng — chưa review nội dung. Không `git add .`, không force push.
- Lock cần thu hồi: không còn; FE/Reviewer/QA đều đã bàn giao, Team Lead giữ khâu hợp nhất.
- Tuần hiện tại: **11/15** — Tuần 10 đã đóng với migration, cleanup, atomic commits, browser QA và reviewer fix.
- **Commit Tuần 10 đã tạo**: `e9f1b53` migration; `0a30369` profile backend; `485cb4a` meal-plan; `8ae5a34` nutrition; `327b86e` offline/app shell; `d5f8875` profile UI; `9137063` dashboard; `971c525` inventory; `df2d749` auth; `f918602` styling/PWA; `e20b446` reviewer fix cache/bootstrap/docs; `7ab1238` hardening scope cache; `feec8f4` evidence docs.
- Bước tiếp theo khi “chạy tiếp”: Tuần 11 bắt đầu với T16 quyết định/hoàn thiện `/api/nutrition/*`, sau đó T17 hardening; bổ sung HTTP integration test cho `suggest/create/list`; E2E QR/giọng nói/thiết bị thật theo T05/T07. Tối đa 2 sub-agent và QA/Reviewer bắt buộc.
