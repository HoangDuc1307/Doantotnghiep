# Runbook — chế độ “chạy tiếp”

Mục đích: biến Team Lead thành trợ lý ảo có trạng thái. Người dùng chỉ cần gõ **“chạy tiếp”**; Team Lead tự chạy một đợt, dừng đúng chỗ khi gặp rủi ro và ghi bàn giao để tiếp tục ở lần sau.

## 1. Tiền kiểm tra (mỗi lần “chạy tiếp”)

1. Đọc `AGENTS.md`, `README.md`, `PROGRESS.md`, `docs/AGENT_TASKS.md`.
2. Chạy `git status --short`, `git log -5 --oneline`; đối chiếu task đang `in_progress` và `lock_owner`.
3. Xác định tuần hiện tại từ Task Board; nếu chưa có ngày bắt đầu, dùng tuần do người dùng xác nhận và ghi “mốc tạm”.
4. Nạp skill theo vai trò trước khi giao việc; ghi tên skill vào báo cáo của sub-agent.
5. Kiểm tra: tối đa 2 sub-agent chạy cùng lúc; các việc khác xếp hàng.

## 2. Vòng lặp

```text
chọn task xanh, sẵn sàng, không bị lock
  → ghi lock_owner = agent, trạng thái = in_progress
  → spawn Sub-Agent: task_id + mục tiêu + file được sửa + skill + model + tiêu chí xong
  → nhận báo cáo: skill đã đọc, file đã sửa, lệnh test + kết quả, rủi ro, việc mở
  → QA/Reviewer kiểm tra (bắt buộc)
  → nếu đạt: commit atomic, cập nhật bằng chứng trong Task Board, trạng thái = done
  → nếu không đạt: tối đa 2 lần sửa; sau đó chuyển blocked và báo người dùng
  → cập nhật PROGRESS.md theo cột mốc (không phải từng thao tác nhỏ)
  → lặp
```

Sub-Agent chạy bằng `general` (có công cụ) hoặc `explore` (chỉ đọc) tùy task. Với task chỉ đánh giá rủi ro, dùng `explore` để tránh ghi file ngoài ý muốn. Team Lead là người duy nhất merge và commit.

## 3. Hợp đồng Sub-Agent

Mỗi prompt giao việc phải có đủ các mục:

- `task_id`, mục tiêu, phạm vi file được phép sửa, file **không** được đụng.
- Skill phải đọc từ `.agents/skills/<name>/SKILL.md`; ghi tên skill vào báo cáo.
- Model theo ma trận `AGENTS.md` mục 4.4; không tự đổi.
- Tiêu chí xong và lệnh kiểm tra cụ thể (`node --check`, `npm test`, `npm run build -- --configuration development`, snapshot browser...).
- Định dạng báo cáo: `đã làm | file | lệnh + kết quả | rủi ro | còn mở`.

Không chấp nhận báo cáo chỉ nói “xong” hoặc “build thành công” mà thiếu kết quả thực tế.

## 4. Ma trận model (đã chốt)

| Vai trò | Model | Ghi chú |
|---|---|---|
| Team Lead | `opencode/big-pickle` | Giữ nguyên xuyên suốt dự án |
| Backend / Reviewer | `opencode/seaglass-alpha-free#max` | Dự phòng `tidepool-alpha-free#max` |
| Frontend | `opencode/flint-40b-free#medium` | Dự phòng `beam-free#medium` |
| QA / test nhẹ | `opencode/hy4-flash-free#high` | Parse log, unit test |
| Browser / VL | `opencode/nemotron-3.5-super-vl-free` | Screenshot, accessibility snapshot |
| Docs / slide | `opencode/mimo-v2.6-flash-free` | Hoặc `nemotron-3.5-lightning-free` |

Tất cả là model free (`cost = 0` theo công cụ `models`). Vòng đầu phải hiệu chỉnh: giao một việc backend cho `seaglass#max` và một việc UI cho `flint#medium`, so sánh chất lượng bằng test/snapshots; đổi sang dự phòng nếu model mạnh không tốt hơn rõ rệt.

## 5. Dừng và an toàn

- Dừng ngay khi gặp việc **vàng** (migration, dependency, endpoint ngoài, CORS/auth, dữ liệu thật) hoặc **đỏ** (xóa dữ liệu thật, force push, secret, sửa test che lỗi). Ghi `blocked` kèm câu hỏi cụ thể cho người dùng.
- Dừng khi test/build fail sau 2 lần sửa, khi xung đột file, khi hết task xanh, hết ngân sách vòng, hoặc người dùng gõ **“dừng”**.
- Không dùng dữ liệu thật để kiểm thử; dọn dẹp tài khoản/sản phẩm QA sau mỗi luồng.
- Không ghi token/mật khẩu vào `PROGRESS.md`, Task Board hay báo cáo.

## 6. Bàn giao cuối vòng

Cập nhật Task Board với các dòng:

```text
- Đã xong: <task_id> — <bằng chứng ngắn>
- Đang mở: <task_id> — <lý do>
- Lock cần thu hồi: <agent/task>
- Rủi ro: <mô tả + mức xanh/vàng/đỏ>
- Tuần hiện tại: <n>/15 — <mốc lấy từ đâu>
- Bước tiếp theo khi “chạy tiếp”: <task_id>
```

Sau đó cập nhật `PROGRESS.md` nếu đạt cột mốc, rồi báo cáo người dùng trong một đoạn ngắn bằng tiếng Việt.
