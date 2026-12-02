# Bảng tác vụ điều phối AI — Bếp Nhà

Tệp này là **nguồn trạng thái** cho chế độ “chạy tiếp”. `PROGRESS.md` chỉ là nhật ký cột mốc; không ghi trạng thái tác vụ ở đây.

## Trạng thái chung

- Cập nhật: 2026-12-01.
- Tuần hiện tại: **8 / 15** (do người dùng xác nhận). Ngày bắt đầu trong `docs/Dự kiến kế hoạch CNTT Hoàng Minh Đức_Checked (1).docx` còn để trống.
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
| T11 | Quyết định đưa vào repo 30 skill nền (~27 MB) và báo cáo `.docx` đang thay đổi (2,6 → 4,9 MB) | `.agents/skills/*`, `docs/Báo cáo đồ án PWA...docx` | Team Lead (hỏi người dùng) | `opencode/big-pickle` | `git-workflow-and-versioning` | Người dùng phê duyệt | Có quyết định rõ track hay giữ máy; nếu commit thì tách riêng, không `git add .` | blocked (vàng) | `git status` vẫn thấy `?? .agents/skills/<30 thư mục>` và `M` file docx; chưa kiểm tra nội dung docx, chưa commit | — | 2026-12-01 |

## Việc vàng/đỏ đã biết

- **Vàng**: T01b (migration), T11 (skill nền/docx), thêm dependency, đổi endpoint ngoài/Open Food Facts, đổi CORS/xác thực, dữ liệu thật.
- **Đỏ**: xóa dữ liệu người dùng thật, force push, ghi secret vào repo, sửa test để che lỗi.

## Kết quả hiệu chỉnh model (vòng đầu, 2026-12-01)

- `opencode/seaglass-alpha-free#max`: **giữ lại**. Reviewer tìm đúng 4 lỗi đã biết và phát hiện thêm hồi quy `activityFactor`/a11y; Backend T01 làm RED→GREEN 27/27, diff đúng phạm vi. Không đổi sang `tidepool#max`.
- `opencode/flint-40b-free#medium`: **giữ lại**. G5-A11Y trả đúng file, build lần 1 fail `TS2345` tự sửa bằng handler `openInventory()`, build lần 2 đạt 08:35:59; Team Lead build lại 08:37:20 đạt. Không đổi sang `beam#medium`.
- `opencode/hy4-flash-free#high`: QA đạt (test, syntax, build thật). Giữ lại.
- `agent-browser` chạy được Chrome 157 (cảnh báo lỗi thời, không chặn). Tuy nhiên không có tài khoản QA để vào modal kho → T05 chưa có snapshot; đã đóng phiên browser, không ghi nhận sai sự thật.

## Bàn giao hiện tại

- Đã xong: T02 — backend `bb2da8a`/`a5c6688`/`57732ac`/`517b81d`, frontend `f46b90c`, docs/skill `d3be008`; QA 27/27, dev build 08:37:20 đạt. T10 — 34 skill, lock đúng, tổng hợp `PROGRESS.md` sửa xong.
- Đang mở: T05 — code đã commit nhưng thiếu snapshot browser; bạn đã chọn cung cấp tài khoản QA, chờ thông tin đăng nhập/URL.
- Bị chặn: T11 (30 skill nền + docx), T09 (ngày bắt đầu). Sẵn sàng tiếp: T04 (QR, tuần 9–10) hoặc T03 (BMR/TDEE); T06 sau T02 đã xong nhưng cần ưu tiên theo lịch.
- Lock cần thu hồi: không còn. `flint#medium` đã trả G5-A11Y; Team Lead giữ T05 đến khi có QA gate.
- Rủi ro: commit `f46b90c` gộp đợt đổi thiết kế CSS/index.html có sẵn, build đạt nhưng chưa review runtime; báo cáo `.docx` tăng gấp đôi dung lượng, chưa rõ nội dung. Không `git add .`, không force push.
- Tuần hiện tại: **8/15**, mốc do người dùng xác nhận (ngày bắt đầu trong DOCX vẫn trống).
- Bước tiếp theo khi “chạy tiếp”: nhận input người dùng cho T01b/T09/T11, rồi mở T04 (QR) hoặc T03 (BMR/TDEE) theo lịch; vẫn tối đa 2 sub-agent và QA/Reviewer bắt buộc.
