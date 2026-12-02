# Nhật ký quyết định kỹ thuật & nghiệp vụ (DECISIONS)

## 2026-11-23 · Mô hình multi sub-agents và đồng bộ AGENTS.md v1.4 (Q40, Q41)
Bối cảnh: `docs/HANDOFF-club-management-website.md` v1.4 chuyển sang mô hình multi sub-agents nhưng `AGENTS.md` cũ (v1.3) vẫn viết cho 1 agent đơn lẻ và không có cấu hình vai trò trong repo.
Đề xuất / quyết định: Chốt cơ cấu **1 Coordinator + 3 sub-agent chuyên trách** (`backend-db`, `frontend`, `qa-reviewer` ngữ cảnh sạch). Cập nhật `AGENTS.md` lên v1.4 (giữ gọn < 22,5 KB để nạp đầy đủ không bị cắt), bổ sung `.agents/skills/` cho 4 vai trò và quy tắc chạy song song (chỉ khi không chồng lấn vùng file và `docs/openapi.yaml` đã khóa).
Ảnh hưởng (openapi, schema, tài liệu): `AGENTS.md`, `.agents/skills/*`, `docs/BACKLOG.md`, `docs/STATUS.md`.
Trạng thái: Đã duyệt bởi chủ dự án

## 2026-11-23 · Chốt tech stack cốt lõi cho ứng dụng và kiểm tra kiến trúc
Bối cảnh: `AGENTS.md` mục 1 để ngỏ ORM, cơ chế session, framework test, server-state phía UI, thư viện kéo thả và công cụ kiểm tra kiến trúc.
Đề xuất / quyết định:
- Package manager: `npm`
- ORM & PostgreSQL (Neon / local dev): **Drizzle ORM**
- Session: **Bảng `sessions` trong PostgreSQL + opaque token hash + cookie `HttpOnly`/`Secure`/`SameSite`** (hỗ trợ chuẩn `SESSION_TTL_DEFAULT` 24h và `SESSION_TTL_REMEMBER` 30 ngày trượt, kiểm tra `is_active` & quyền từ DB mỗi request, dễ mở rộng đăng xuất mọi thiết bị giai đoạn 2)
- i18n: **`next-intl`** (`messages/vi.json`, `messages/en.json`)
- Kiểm thử: **Vitest** (unit, integration) + **Playwright** (E2E)
- Giao diện: **TanStack Query** (server state, optimistic update) + **React Hook Form** + **Zod** (dùng chung schema client/server) + **`@dnd-kit`** (kéo thả Kanban thân thiện mobile) + **`sonner`** (toast Hoàn tác 10 giây)
- Kiểm tra kiến trúc (6A.10): **`dependency-cruiser`** + **ESLint** (độ phức tạp, kích thước hàm/tệp, `no-explicit-any`) + TypeScript `strict`
Ảnh hưởng (openapi, schema, tài liệu): Thêm bảng `sessions` vào ERD/DDL (0B); cập nhật `AGENTS.md` v1.4; dùng cho Epic E1+.
Trạng thái: Đã duyệt bởi chủ dự án

## 2026-11-23 · Chốt nghiệp vụ Lịch sử hoạt động, Hoàn tác & Thùng rác (Q36–Q39, WQ-32, WQ-33)
Bối cảnh: HANDOFF v1.4 có Q36–Q39 chờ chốt và ghi nhận xung đột giữa Q39 (giữ mãi trong Thùng rác ở MVP) với giả định tạm trên wireframe S15 (`WQ-32`: tự dọn sau 30 ngày).
Đề xuất / quyết định:
- **Q36:** Chọn **Phương án A** — bảng `task_events` chỉ ghi thêm (`append-only` chặn ở cả tầng ứng dụng và trigger CSDL) được service ghi trong cùng transaction; hoàn tác bằng Command (`apply`/`invert`) + Registry.
- **Q37:** Phạm vi hoàn tác gồm sửa trường, đổi cột/vị trí, đổi assignee, bật/tắt ẩn, xóa mềm/khôi phục (không gồm comment và `audit_logs`); cửa sổ toast Hoàn tác nhanh **10 giây**.
- **Q38:** Mọi tài khoản có quyền xem task đó đều xem được lịch sử của task (vẫn áp dụng policy task ẩn 404 và ẩn MSSV/email).
- **Q39 (thay thế `WQ-32`):** Task đã xóa mềm **giữ mãi trong Thùng rác ở MVP** (chưa xóa vĩnh viễn, không tự dọn sau 30 ngày); đã cập nhật lại wireframe `s15-trash.html` và `wireframes/_build/screens/system.mjs`.
- **WQ-33:** Khôi phục task mà cột cũ đã bị xóa thì đưa về cột đầu tiên của board và ghi `task_events`.
Ảnh hưởng (openapi, schema, tài liệu): `wireframes/s15-trash.html`, `wireframes/_build/screens/system.mjs`, schema `task_events` & `tasks.deleted_at`, endpoints `/tasks/{id}/events*`, `/boards/{id}/trash`, `/tasks/{id}/restore`.
Trạng thái: Đã duyệt bởi chủ dự án

## 2026-11-23 · Chốt các câu hỏi mở giai đoạn 0A từ wireframe (`WQ-01`..`WQ-35`)
Bối cảnh: Cần đóng toàn bộ câu hỏi mở tại `wireframes/OPEN-QUESTIONS.md` để hoàn tất giai đoạn 0A trước khi chốt ERD (0B) và OpenAPI (0C).
Đề xuất / quyết định:
- **Nhóm Cao:**
  - `WQ-02`: 1 board thuộc **tối đa 1 ban** (`boards.department_id` nullable FK; board không gắn ban là board chung CLB).
  - `WQ-05`: Xóa cột còn task → chặn (`409`), yêu cầu chuyển task sang cột khác trước.
  - `WQ-06`: Áp mẫu quyền → **thay thế toàn bộ** quyền hiện tại của tài khoản (giao diện xác nhận rõ số quyền thêm/bỏ).
  - `WQ-10`: Xóa ban còn thành viên hoặc board → chặn (`409`), cho phép chuyển dữ liệu trước.
  - `WQ-09`, `WQ-15`: Sau đăng nhập chuyển về `returnTo` nếu là **path nội bộ hợp lệ**; chặn tuyệt đối URL ngoài (chống open-redirect), mặc định về danh sách board (S03).
  - `WQ-21`: Không cho đổi MSSV (`profiles.student_id`) sau khi đã tạo thành viên (khóa cả ở UI và DB trigger).
  - `WQ-27`: Email nhắc task ẩn chỉ gửi cho người được xem task đó và **không hiển thị tiêu đề task ẩn** trong nội dung email (khớp nguyên tắc wireframe).
- **Nhóm Vừa & Thấp:**
  - `WQ-12`: Hạn task (`due_at`) nhập **ngày** (lưu `timestamptz` ứng với `00:00 UTC+7` của ngày đó), không có bộ chọn giờ ở MVP.
  - `WQ-19`: Đổi công tắc ngôn ngữ trên giao diện **tự lưu vào `profiles.locale`** (đồng bộ ngôn ngữ email nhắc).
  - Các câu `WQ-01`, `WQ-03`, `WQ-04`, `WQ-11`, `WQ-13`, `WQ-16`, `WQ-18`, `WQ-23`, `WQ-25`, `WQ-28`, `WQ-30`, `WQ-31`, `WQ-34`, `WQ-35` (và nhóm đã khớp HANDOFF `WQ-07`, `WQ-08`, `WQ-14`, `WQ-17`, `WQ-20`, `WQ-22`, `WQ-24`, `WQ-26`, `WQ-29`): giữ đúng theo giả định đã chốt trong `wireframes/OPEN-QUESTIONS.md`.
Ảnh hưởng (openapi, schema, tài liệu): Đóng cổng 0A; khóa mô hình dữ liệu 0B và hợp đồng API 0C.
Trạng thái: Đã duyệt bởi chủ dự án

---

## Quyết định `CR-01` — Đăng nhập bằng mật khẩu cho toàn bộ tài khoản (`A4`, `A5`) — 2026-11-24

- **Ngữ cảnh:** Nâng cấp `FR-04` theo yêu cầu bảo mật từ chủ dự án (`A4`, `A5`): áp dụng mật khẩu đồng nhất cho toàn bộ tài khoản (`admin` và `member`), giữ giới hạn thử theo IP và session TTL (`24h`/`30 ngày`).
- **Quyết định kỹ thuật:**
  1. **Lưu trữ & băm mật khẩu (`0002_passwords.sql`):** Thêm cột cộng thêm `password_hash text NULL` và `must_change_password boolean NOT NULL DEFAULT false` vào `profiles`. Băm mật khẩu bằng `Node crypto.scrypt` (`N=16384, r=8, p=1, keylen=64`, salt 16 byte ngẫu nhiên) và so sánh thời gian hằng số (`timingSafeEqual`). Khi MSSV không tồn tại, đã khóa hoặc chưa có hash vẫn thực thi kiểm tra với `DUMMY_PASSWORD_HASH` trước khi trả `401 INVALID_CREDENTIALS`.
  2. **Chính sách mật khẩu dùng chung (`src/lib/auth.ts`):** Mật khẩu mới tối thiểu `8`, tối đa `128` ký tự và không chấp nhận toàn khoảng trắng. Không ghi mật khẩu thô hay `password_hash` vào API DTO, URL, `audit_logs`, `task_events`, email nhắc hoặc `Logger` (`passwordhash` thêm vào `SENSITIVE_KEYS`).
  3. **Mật khẩu ban đầu khi tạo thành viên (`POST /api/v1/members`, `S09`):** Cho phép truyền `initialPassword` (`8..128`); nếu API bỏ trống sẽ dùng `Config.defaultInitialPassword` (`DEFAULT_INITIAL_PASSWORD` từ env; ở môi trường non-production mặc định `'BeamDev@2026'`, ở `production` bắt buộc cấu hình hoặc nhập tay), đồng thời đặt `must_change_password = true`. Seed dev (`db/seed.sql`) gán sẵn hash cho `'BeamDev@2026'`.
  4. **Tự đổi mật khẩu (`POST /api/v1/me/password`, `S08`):** Yêu cầu `currentPassword` và `newPassword`. Trả **`400 INVALID_CURRENT_PASSWORD`** nếu sai mật khẩu hiện tại (không dùng `401` để tránh cưỡng chế đăng xuất), thu hồi mọi `sessions` khác nhưng giữ nguyên session hiện tại, và tắt `must_change_password = false`. Khi đăng nhập lần đầu (`mustChangePassword = true`) mà không có `returnTo` tường minh, giao diện điều hướng tới `/profile?changePassword=1`.
  5. **Đặt lại mật khẩu (`POST /api/v1/members/{id}/reset-password`, `S09`):** **Chỉ Admin (`is_admin = true`) mới được đặt lại mật khẩu** cho tài khoản khác theo xác nhận bổ sung của chủ dự án (`2026-11-24`); mọi tài khoản không phải Admin (kể cả có `member.update`) bị chặn `403 FORBIDDEN`. Đặt lại `password_hash`, bật `must_change_password = true`, thu hồi toàn bộ `sessions` đang mở của mục tiêu và ghi `audit_logs` (`action = 'member.password_reset'`) không kèm mật khẩu/hash.
- **Ảnh hưởng (`openapi`, `schema`, tài liệu):** Cộng thêm trên `docs/ERD.md`, `db/migrations/0002_passwords.sql`, `docs/openapi.yaml` (`MemberDetail.mustChangePassword`, `LoginRequest.password`, `CreateMemberRequest.initialPassword`, `POST /me/password`, `POST /members/{id}/reset-password`).
- **Trạng thái:** Đã duyệt bởi chủ dự án (`1. Duyệt / 2. Duyệt`, 2026-11-24).

---

## Quyết định `CR-04` — Kho lưu trữ tập trung (Archive) cho Task, User & Board (`A1`–`A5`) — 2026-11-24

- **Ngữ cảnh:** Nâng cấp quyết định `Q39` và màn hình Thùng rác `S15` (`E7A`) theo phản hồi trải nghiệm thực tế của chủ dự án: bổ sung Kho lưu trữ (Archive) tập trung với tùy chọn khôi phục, tự động dọn theo hạn (1 tuần / 1 tháng / 3 tháng) hoặc xóa vĩnh viễn ngay.
- **Quyết định nghiệp vụ & kiến trúc (`A1`–`A5` đã chốt với chủ dự án):**
  1. **Phạm vi đối tượng (`A1`):** Gộp chung 3 nhóm vào một Kho lưu trữ (`/archive`) kèm tab lọc: **Task đã xóa mềm** (`tasks.deleted_at IS NOT NULL`), **Thành viên đã khóa/xóa** (`profiles.is_active = false`), và **Board đã lưu trữ** (`boards.archived_at IS NOT NULL`).
  2. **Thời hạn tự dọn & thao tác (`A2`):** Admin cấu hình hạn tự dọn mặc định (`null` = không tự xóa | `7` | `30` | `90` ngày) trong `app_settings` (`key = 'archive_retention'`, payload `{ retentionDays }`), chạy định kỳ mỗi ngày qua Cron (`POST /api/v1/internal/cron/archive-purge` bảo vệ bằng `CRON_SECRET`, ghi tóm tắt cấu trúc qua `Logger` vì `audit_logs.actor_id` bắt buộc khác null); trong Kho lưu trữ có sẵn nút **Khôi phục (Restore)** và **Xóa vĩnh viễn ngay (Purge)**.
  3. **Purge an toàn & bảo toàn lịch sử (`A3`, `0004_archive_purged_and_retention.sql`):**
     - Với Task / Board đã xóa mềm hoặc lưu trữ: đánh dấu `purged_at = now()` để xóa vĩnh viễn khỏi Kho lưu trữ và mọi màn hình nghiệp vụ (`404`, khóa khôi phục ngược lại qua trigger `prevent_entity_unpurge`), đồng thời khi purge Board sẽ dọn `department_id = NULL` (giải phóng ban) và đánh dấu `deleted_at`/`purged_at` cho các task còn nằm trên board đó mà vẫn giữ nguyên `task_events`/`audit_logs` `ON DELETE RESTRICT` + `append-only`.
     - Với User đã khóa (`is_active = false`): xóa các bản ghi sở hữu phụ thuộc trực tiếp (`sessions`, `member_departments`, `user_permissions` nơi `user_id = targetId`) rồi kiểm tra tham chiếu lịch sử trên `audit_logs`, `task_events`, `tasks`, `task_assignees`, `comments`, `boards`, `reminders`, `app_settings`, `club_assets`, `user_permissions(granted_by)`. Nếu có tham chiếu lịch sử: **ẩn danh toàn bộ PII & gắn `purged_at = now()`** (`full_name = 'Thành viên đã xóa'`, `student_id = 'PURGED-' || id::text`, `email = 'purged+' || id::text || '@redacted.local'`, `password_hash = NULL`, `must_change_password = false`, xóa avatar & `is_admin = false`), cập nhật hàm trigger `prevent_student_id_change()` để chỉ mở ngoại lệ duy nhất cho chuyển đổi một chiều này và chặn mọi thao tác bỏ purge (`ALREADY_PURGED`). Nếu **không có** tham chiếu lịch sử nào: thực hiện **xóa vật lý (`DELETE FROM profiles`)** và ghi `audit_logs` với `target_user_id = NULL`.
  4. **Phân quyền (`A4`):** Người có quyền xóa/khóa loại đối tượng nào (`task.delete`, `member.deactivate`, `board.delete`, hoặc `is_admin = true`) được xem và khôi phục loại đối tượng đó (task ẩn `is_hidden=true` vẫn tiếp tục lọc chặt `404` đối với người không phải assignee / creator / admin, kể cả trước thông báo lỗi quyền/trạng thái; khôi phục task kiểm tra board còn hoạt động và áp dụng fallback cột đầu tiên `WQ-33`); **riêng thao tác Xóa vĩnh viễn (Purge) và Cấu hình hạn tự dọn chỉ dành cho Admin (`is_admin = true`)**.
  5. **Thứ tự ưu tiên (`A5`):** Hoàn tất `CR-02B` (đã merge `main`) -> **`CR-04`** (Kho lưu trữ Archive, gộp/nâng cấp phần Thùng rác `S15` từ `E7A`) -> **`CR-03`** (Giao task theo Ban & Thông báo).
- **Ảnh hưởng (`openapi`, `schema`, tài liệu):** Cộng thêm `db/migrations/0004_archive_purged_and_retention.sql` (`purged_at` trên `profiles`/`boards`/`tasks`, `app_settings('archive_retention')`), `docs/ERD.md`, `src/lib/archive.ts`, `docs/openapi.yaml` (`/archive`, `/archive/{type}/{id}/restore`, `/archive/{entityType}/{id}`, `/settings/archive-retention`, `/internal/cron/archive-purge`); nâng cấp `HANDOFF Q39`.
- **Trạng thái:** Đã duyệt phương án bởi chủ dự án (`A1`–`A5`, 2026-11-24); đang triển khai trên nhánh `feat/CR04-archive-center`.

---

## Quyết định `CR-02` — Logo CLB & Ảnh đại diện thành viên (`A1`, `A5`) — 2026-11-24

- **Ngữ cảnh:** Bổ sung khả năng nhận diện thương hiệu (Admin đổi Logo CLB) và cá nhân hóa thành viên (ảnh đại diện ở `S08`, `S09`, danh bạ, thẻ task), tự động hiển thị chữ cái đầu với bảng màu đa sắc đồng nhất khi thành viên chưa tải ảnh.
- **Quyết định kỹ thuật:**
  1. **Lưu trữ trong PostgreSQL `bytea` (`0003_branding_and_avatars.sql`):**
     - Tạo bảng `club_assets (key PK, mime_type, data bytea, updated_by, created_at, updated_at)` lưu tài nguyên `'club_logo'`.
     - Thêm 3 cột cộng thêm trên `profiles`: `avatar_data bytea NULL`, `avatar_mime text NULL`, `avatar_updated_at timestamptz NULL`.
     - Ràng buộc `CHECK` tại CSDL: kích thước mỗi ảnh `<= 262.144 byte` (`256 KB`), chỉ cho phép `image/png`, `image/jpeg`, `image/webp`.
  2. **Chống XSS & kiểm tra định dạng phía máy chủ (`src/server/shared/media.ts`):** Cấm tuyệt đối SVG/XML/HTML; giải mã base64 từ JSON `{ dataUrl }` (`ImageUploadRequest`), kiểm tra kích thước `<= 256 KB` và đối chiếu **magic bytes** thực tế (PNG/JPEG/WEBP) khớp với MIME khai báo. Khi trả ảnh nhị phân (`GET /branding/logo`, `GET /members/{id}/avatar`), luôn gắn header `X-Content-Type-Options: nosniff` và `Content-Security-Policy: default-src 'none'; sandbox`.
  3. **Hiệu năng danh sách (`avatarUrl`):** Các truy vấn danh sách thành viên/task/board/audit chỉ đọc `avatar_updated_at` (không đọc `avatar_data bytea`) để sinh `avatarUrl` có tham số phiên bản (`?v=<epoch_ms>`) hoặc `null`. Khi không có ảnh, UI dựng chữ cái đầu tên + màu nền trích xuất từ bảng `AVATAR_PALETTE` (`src/lib/media.ts`) theo hash ổn định.
  4. **Phân quyền & dấu vết:** Đọc Logo công khai (để hiện ở `S01` trước đăng nhập), chỉ **Admin** được sửa/xóa Logo (`PUT/DELETE /branding/logo`); mọi tài khoản active tự đổi/xóa ảnh cá nhân (`PUT/DELETE /me/avatar`); `member.update` hoặc Admin đổi/xóa ảnh cho thành viên (`PUT/DELETE /members/{id}/avatar`). Mọi cập nhật/xóa ghi `audit_logs` (`branding.logo_updated`, `branding.logo_removed`, `member.avatar_updated`, `member.avatar_removed`) chỉ kèm `mimeType`/`byteLength`, tuyệt đối không ghi dữ liệu ảnh hoặc PII.
- **Ảnh hưởng (`openapi`, `schema`, tài liệu):** Cộng thêm `docs/ERD.md` (19 bảng miền), `db/migrations/0003_branding_and_avatars.sql`, `docs/openapi.yaml`.
- **Trạng thái:** Đã duyệt bởi chủ dự án (`2026-11-24`).

---

## Quyết định `CR-02B` — Điều hướng gốc `/login`, Chặn Admin tự gỡ quyền Admin & Tinh gọn bố cục (`A1`–`A3`) — 2026-11-24

- **Ngữ cảnh:** Khắc phục phản hồi trải nghiệm trực tiếp từ chủ dự án & chủ CLB:
  1. Truy cập `/` chưa đăng nhập phải đi thẳng tới `/login` thay vì hiển thị trang chào mẫu.
  2. Admin không được phép tự gỡ cờ `is_admin` của chính mình (ngay cả khi hệ thống đang có từ 2 Admin trở lên).
  3. Căn chỉnh bố cục toàn hệ thống khoa học, giảm rối mắt tại `S03`–`S10`.
- **Quyết định kỹ thuật:**
  1. **Điều hướng gốc `/` (`src/app/page.tsx`):** Server Component đọc cookie `beam_session` và xác thực phiên thực tế qua `authService.authenticateSession(token)`; chưa đăng nhập hoặc phiên hết hạn chuyển hướng ngay sang `/login`, đã đăng nhập chuyển sang `/boards` (hoặc `/profile?changePassword=1` nếu `mustChangePassword = true`).
  2. **Chặn Admin tự gỡ quyền Admin (`PUT /api/v1/members/{id}/admin`):** Bổ sung quy tắc miền trong `permissions/policy.ts` + `service.ts`: nếu `actor.id === targetUserId && !nextIsAdmin`, từ chối ngay **`409 CANNOT_REVOKE_OWN_ADMIN`** (ưu tiên trước `LAST_ACTIVE_ADMIN`, không ghi `audit_logs`, không sửa DB). Quy tắc `LAST_ACTIVE_ADMIN` (`AC-09`) vẫn giữ nguyên cho trường hợp khóa thành viên, hạ quyền Admin khác và trigger PostgreSQL. Trên `S10` (`AdminFlagPanel`), khóa nút gỡ Admin khi `isSelf && isAdmin` kèm ghi chú rõ ràng.
  3. **Tinh gọn bố cục toàn hệ thống (`S03`–`S10`):** Chuyển `ActionMenu` (`⋯`) thành component dùng chung cho bảng quản trị thành viên `S09`; bỏ banner thừa và bố trí ma trận quyền `S10` thành lưới 2 cột cân đối kèm thanh lưu cô đọng; cân tỷ lệ cột và khoảng đệm đồng nhất trên `S08`, `S03`–`S06`; bổ sung invalidate query cache (`boardDetail`, `taskDetail`, `myTasks`) khi đổi ảnh đại diện và hiển thị metadata `branding`/`avatar` ở `AuditDetailPane`.
- **Ảnh hưởng (`openapi`, `schema`, tài liệu):** Cập nhật mô tả `PUT /members/{id}/admin` trong `docs/openapi.yaml` (cộng thêm `409 CANNOT_REVOKE_OWN_ADMIN`), không đổi schema CSDL.
- **Trạng thái:** Đã duyệt bởi chủ dự án (`A1`–`A3`, 2026-11-24).

---

## Quyết định `CR-03` — Giao task cho Ban (`task_departments`) & Email/Thông báo chuông (`A2`, `A3`, `A5`) — 2026-11-24

- **Ngữ cảnh:** Theo trải nghiệm thực tế của chủ CLB, giao việc theo **Ban** là luồng chính thường dùng, trong khi giao cho từng thành viên là tùy chọn phụ trợ; khi giao việc cho Ban cần có tùy chọn gửi thông báo và email tới từng thành viên thuộc ban đó.
- **Quyết định kỹ thuật:**
  1. **Cơ sở dữ liệu (`0005_task_departments_and_notifications.sql`):**
     - Bảng `task_departments (task_id FK tasks CASCADE, department_id FK departments RESTRICT, created_at)` với khóa chính kép `(task_id, department_id)` và index `task_departments_department_id_idx`.
     - Bảng `notifications (id PK, user_id FK profiles RESTRICT, type CHECK ('task.department_assigned', 'task.assigned'), task_id FK tasks CASCADE, board_id FK boards CASCADE, department_id FK departments SET NULL, actor_id FK profiles RESTRICT, is_hidden_task, payload jsonb, read_at, created_at)`.
  2. **Chính sách quyền & hiển thị dùng chung:**
     - `AuthActor` đọc tươi `departmentIds` của thành viên từ DB mỗi request (`authService.authenticateSession`).
     - Thành viên đang hoạt động thuộc bất kỳ ban nào trong `task_departments` được coi là thành viên được giao task ở mọi lớp: `taskVisibilityPolicy` (xem được task `is_hidden = true` giao cho ban mình; rời ban mất quyền xem ngay -> `404`), `canEditTask` (sửa/kéo thả với `task.update_assigned`), `/me/tasks`, và lọc `departmentId` trên `/tasks` và `/me/tasks`.
     - Ghi `department_ids` (chỉ UUID, không tên ban/PII) vào `task_events.changes` (`task.created` & `task.assignees_changed`), giữ append-only.
     - Khi Archive purge task/board hoặc purge user (`CR-04`), dọn `task_departments` của task bị purge và `notifications` sở hữu bởi user bị purge; vẫn kiểm tra tham chiếu `notifications.actor_id` trong `hasProfileHistoryReferences`.
  3. **Gửi Email SMTP & Thông báo in-app (`SmtpMailer` + `Mailer` port):**
     - Bổ sung `SmtpMailer` thuần Node (`node:net` / `node:tls`, hỗ trợ SMTPS 465 / STARTTLS 587, `AUTH PLAIN`/`LOGIN`, tiêu đề RFC 2047 UTF-8 Base64, timeout `10s`) thực thi port `Mailer` sẵn có, không thêm thư viện ngoài; tự động fallback về `NoopMailer` khi chưa cấu hình `SMTP_HOST`.
     - Khi `notifyDepartmentMembers` (mặc định `true`) bật và có ban mới được thêm vào task, gửi 1 thông báo `notifications` + 1 email song ngữ theo `profiles.locale` tới từng thành viên hoạt động của các ban vừa gán (khử trùng lặp nếu thuộc nhiều ban). Lỗi SMTP được ghi log cấu trúc qua `Logger` (không PII) và không rollback mutation task.
     - Bảo mật `WQ-27`: Với task ẩn (`is_hidden = true`), **không đưa tiêu đề task** vào email lẫn `notifications.payload.taskTitle = null` (UI hiển thị thông báo chung về task ẩn; không bao giờ kèm MSSV/email người khác).
- **Ảnh hưởng (`openapi`, `schema`, tài liệu):** Cộng thêm `docs/ERD.md` (21 bảng miền), `db/migrations/0005_task_departments_and_notifications.sql`, `src/lib/notifications.ts`, `docs/openapi.yaml`.
- **Trạng thái:** Đã duyệt bởi chủ dự án (`A2`, `A3`, `A5`, 2026-11-24); đã hoàn tất & merge vào `main`.

---

## Quyết định `CR-06` (`[RỦI RO CAO]`) — Mở rộng trình chỉnh sửa Task 2 cột & Tách riêng tùy chọn Thông báo / Email (`A1`–`A3`) — 2026-11-25

- **Ngữ cảnh:** Giao diện chỉnh sửa task `TaskDetailDrawer` hẹp (`580px`) và checkbox gửi thông báo nằm chung trong khung `Giao cho Ban` khiến người dùng khó hiểu; chủ CLB yêu cầu mở rộng không gian chỉnh sửa task và tách thành khu vực **Tùy chọn gửi thông báo** riêng gồm hai kênh độc lập (**Thông báo trên web** và **Gửi email**) áp dụng cho cả Ban lẫn thành viên lẻ mới được gán.
- **Quyết định kỹ thuật (đã hợp nhất với chuẩn `CR-03` trên `main`):**
  1. **Hợp đồng API & Schema Zod dùng chung (`docs/openapi.yaml`, `src/lib/tasks.ts`):**
     - Bổ sung cộng thêm hai cờ tùy chọn `notifyInApp?: boolean` và `notifyEmail?: boolean` trên `CreateTaskRequest` (`POST /api/v1/tasks`) và `ReplaceTaskAssigneesRequest` (`PUT /api/v1/tasks/{id}/assignees`), giữ nguyên hỗ trợ cập nhật từng phần `assigneeIds` / `departmentIds` và giữ nguyên cấu trúc phẳng của `NotificationDto` + `NotificationReadAllResponse.updatedCount`.
     - Giữ `notifyDepartmentMembers` (mặc định `true`) để bảo toàn tương thích ngược qua `resolveTaskNotificationChannels`: nếu không truyền `notifyInApp`/`notifyEmail`, kế thừa giá trị từ `notifyDepartmentMembers ?? true`.
  2. **Phạm vi phát thông báo & khử trùng lặp (`tasks` + `notifications`):**
     - Mở rộng `runTaskAssigneesInTx` trả về đồng thời `addedDepartmentIds` và `addedAssigneeIds`; cả `createTask` lẫn `replaceAssignees` gửi tới thành viên hoạt động của các Ban mới gán (`type: 'task.department_assigned'`) lẫn thành viên lẻ mới gán (`type: 'task.assigned'`, `departmentId = null`, `departmentName = null`).
     - Loại trừ `actorId` khỏi tự nhận thông báo của chính thao tác mình vừa thực hiện, đồng thời khử trùng lặp mỗi người nhận tối đa `1` bản ghi thông báo chuông (khi `notifyInApp = true`) và tối đa `1` email SMTP (khi `notifyEmail = true`), ưu tiên `task.department_assigned` nếu vừa thuộc Ban vừa được gán trực tiếp.
     - Giữ nguyên toàn bộ bảo mật `WQ-27` (không đưa tiêu đề task ẩn vào email hay `NotificationDto.taskTitle = null` kể cả khi gán trực tiếp thành viên) và lọc PII (`scrubPiiText`) khi ghi log lỗi SMTP (`Error`/`AggregateError`). Không cần thêm migration CSDL mới vì `0005_task_departments_and_notifications.sql` đã hỗ trợ sẵn `'task.assigned'` và `department_id NULL`.
  3. **Bố cục UI `S04`/`S05`:**
     - Mở rộng `TaskDetailDrawer` thành 2 cột thoáng trên desktop (`~900px`: cột trái chi tiết & form chỉnh sửa, cột phải tóm tắt giao việc + khối phân công + thẻ độc lập `TaskNotificationOptions` + nút `Cập nhật giao việc`), và nới rộng `CreateTaskModal` (`720px` desktop).
- **Ảnh hưởng (`openapi`, `schema`, tài liệu):** Cập nhật cộng thêm `docs/openapi.yaml` (`src/features/shared/api/schema.d.ts`) và `src/lib/tasks.ts`; không đổi schema PostgreSQL.
- **Trạng thái:** Đã duyệt bởi chủ dự án (`A1`–`A3`, 2026-11-25); đã hoàn tất, đạt QA độc lập (`PASS`) & merge vào `main`.

---

## Quyết định `E6` — Bổ sung cộng thêm OpenAPI lọc/đếm Board & chuẩn hóa quá hạn Task — 2026-11-25

- **Ngữ cảnh:** Chuẩn bị triển khai Epic `E6` (`FR-22`, `FR-25`, `FR-27`, `AC-15`, `S03`, `S04`): cần tìm kiếm board phía server thay vì lọc client trên các trang đã tải, hiển thị số task/số task quá hạn trên từng thẻ board `S03` theo đúng quyền người xem (không lộ task ẩn), và thống nhất quy tắc cột cuối `Done` không tính quá hạn cả ở bộ lọc API lẫn huy hiệu UI.
- **Quyết định kỹ thuật:**
  1. **Tìm kiếm & đếm Board theo quyền xem (`GET /api/v1/boards`):**
     - Thêm tham số query tùy chọn `q` (`maxLength: 200`, `ilike` sau `escapeLikePattern` trên `boards.name`).
     - Thêm hai trường bắt buộc trên `BoardSummaryDto` (và kế thừa trên `BoardDetailDto`): `visibleTaskCount` & `overdueTaskCount` (`integer >= 0`), tính theo `visibleTaskSqlCondition` (`deleted_at IS NULL AND purged_at IS NULL` + `taskAccessSqlCondition` theo `AuthActor`), trong đó `overdueTaskCount` loại bỏ các task nằm ở cột cuối (`Done` — tên `'done'` không phân biệt hoa thường/khoảng trắng hoặc `orderIndex = max(order_index)` của board). Ở ngữ cảnh Kho lưu trữ (`archive`), mapper giữ mặc định `0` để không rò rỉ dữ liệu ẩn.
  2. **Chuẩn hóa `GET /api/v1/tasks?dueStatus=overdue`:** Tái sử dụng chung biểu thức `notDoneColumnSqlCondition` để loại bỏ các task ở cột cuối `Done` khỏi kết quả `dueStatus=overdue`, đồng nhất với `S04` wireframe và `/me/tasks`.
  3. **Nguồn sự thật SQL cho quyền xem task (`taskAccessSqlCondition`):** Tách hàm dùng chung `taskAccessSqlCondition` tại `src/server/modules/tasks/repository.ts` (export qua `src/server/modules/tasks/index.ts`) để cả `tasks/repository.ts` và `archive/repository.ts` dùng chung một biểu thức (xử lý ghi chú Minor từ QA `CR-03`).
- **Ảnh hưởng (`openapi`, `schema`, tài liệu):** Cập nhật cộng thêm `docs/openapi.yaml` (`GET /boards?q`, `BoardSummaryDto`, `BoardDetailDto`, mô tả `GET /tasks`), sinh lại `src/features/shared/api/schema.d.ts`; không thay đổi schema CSDL PostgreSQL.
- **Trạng thái:** Đã duyệt bởi chủ dự án (2026-11-25).

---

## Quyết định `CR-07` (`[RỦI RO CAO]`) — Trang Quản trị Giao diện CLB (`/admin/branding`) & Khung treo ảnh động trang Login (`A1`–`A4`) — 2026-11-26

- **Ngữ cảnh:** Nút chỉnh sửa Logo CLB đang đặt lẻ trong `/admin/members` nên Admin dễ bỏ sót, và chủ CLB muốn thay bảng Kanban minh họa ở cột trái trang `/login` (riêng trên **Desktop**, ẩn trên Mobile) thành khu **khung treo ảnh Polaroid động** có thể rê/kéo chuột ngang và bấm mũi tên xem thêm, cho phép Admin chỉnh sửa ảnh và nội dung đi kèm.
- **Quyết định kỹ thuật (`A1`–`A4` đã chốt cùng chủ dự án):**
  1. **CSDL cộng thêm (`db/migrations/0006_login_gallery.sql`):**
     - Thêm bảng `login_gallery_items` (`id uuid PK`, `title` `1..80` ký tự, `caption` tùy chọn `<= 240` ký tự, `mime_type` `image/png|jpeg|webp`, `data bytea` `<= 512 KB`, `order_index >= 0`, `updated_by` `ON DELETE SET NULL`, `created_at`, `updated_at` kèm trigger).
     - Giới hạn tối đa **12 khung ảnh** (kiểm tra với lock trong transaction, vượt giới hạn trả `409 GALLERY_LIMIT_REACHED`). Giữ nguyên kiểm tra magic bytes, chặn SVG, gắn header `X-Content-Type-Options: nosniff` + `CSP: default-src 'none'; sandbox`.
  2. **OpenAPI cộng thêm (`docs/openapi.yaml` + `schema.d.ts`):**
     - `GET /api/v1/branding` *(công khai)* giữ nguyên `logoUrl`/`updatedAt` và bổ sung `galleryItems` (chỉ metadata, không SELECT `bytea` ở danh sách).
     - `GET /api/v1/branding/gallery/{id}/image` *(công khai)* trả nhị phân ảnh theo ID (`404` nếu không tồn tại).
     - Chỉ Admin (`authorizeAdmin`, ghi `audit_logs` `branding.gallery_*` không nhị phân/PII): `POST /api/v1/branding/gallery`, `PATCH /api/v1/branding/gallery/{id}`, `DELETE /api/v1/branding/gallery/{id}`, `PUT /api/v1/branding/gallery/order`.
  3. **Giao diện `/admin/branding` & Khung treo ảnh Polaroid Desktop (`A1`, `A3`, `A4`):**
     - Bổ sung mục **Giao diện CLB** (`/admin/branding`, chỉ Admin) trong `ADMIN_NAV` để quản lý chung Logo CLB (`<= 256 KB`) và bộ sưu tập ảnh Login (`<= 512 KB`, tối đa 12 khung, sắp xếp/sửa/xóa), đồng thời gỡ nút `Logo CLB` lẻ khỏi `/admin/members`.
     - Bên trái trang `/login` (ẩn dưới `900px`, chỉ hiện trên Desktop) hiển thị dãy **khung Polaroid treo nghiêng nhẹ** (tone Hồng–Trắng–Đen BEAM), tự trôi chậm mượt (tạm dừng khi rê chuột, focus, đang kéo, hoặc `prefers-reduced-motion`) + kéo chuột ngang + nút mũi tên `<`/`>`. Mặc định hiển thị **4 khung minh họa mẫu BEAM** song ngữ khi Admin chưa tải ảnh thật nào, và chuyển ngay sang ảnh thật khi có ảnh đầu tiên.
- **Bổ sung theo phản hồi chủ dự án (2026-11-26 — Chữ ảnh `club_wordmark`, Tường gạch trưng bày & Footer `BEAM CLUB × Sang`):**
  1. **Ảnh chữ thương hiệu tùy chỉnh (`club_wordmark` — không thêm migration CSDL):** Dùng lại bảng `club_assets` với khóa `'club_wordmark'` (`<= 256 KB`, PNG/JPEG/WEBP). Cộng thêm `wordmarkUrl` (nullable) trên `BrandingResponse` (`GET /api/v1/branding`) và thêm `/api/v1/branding/wordmark` (`GET` công khai với `nosniff` + `CSP sandbox`, `PUT`/`DELETE` chỉ Admin kèm `audit_logs` `branding.wordmark_*`). Phía client hỗ trợ chọn cả file `.svg` (như `5.svg`) và rasterize thành PNG/WEBP trong suốt trước khi gửi lên server, giúp Admin tự chỉnh chữ ảnh toàn hệ thống (`AppShell` sidebar & `/login` Desktop/Mobile) tương tự Logo CLB.
  2. **Nền tường triển lãm & chữ ký collab (`/login`):** Tường gạch/thạch cao sáng có ánh đèn rọi & bóng khung Polaroid nổi bật trên Desktop (`>= 900px`), và chân trang `/login` hiển thị chữ ký `BEAM CLUB × Sang` gắn link Facebook chính thức (`target="_blank"`, `rel="noopener noreferrer"`).
- **Ảnh hưởng (`openapi`, `schema`, tài liệu):** Migration `0006_login_gallery.sql`, `db/schema/identity.ts`, `docs/ERD.md` (22 bảng), `docs/openapi.yaml` (`src/features/shared/api/schema.d.ts`).
- **Trạng thái:** Đã duyệt bởi chủ dự án (`A1`–`A4` + bổ sung 2026-11-26); đã hoàn tất, đạt QA độc lập (`VERDICT: PASS`) & merge vào `main`.

---

## 2026-11-26 · Dọn phụ thuộc dev không sử dụng (`@vitejs/plugin-react`, `tsx`) và tệp rác `.DS_Store` (`chore/repo-cleanup`)
Bối cảnh: Chủ dự án yêu cầu rà soát toàn bộ dự án và loại bỏ các phần dư thừa có thể xóa bỏ an toàn sau khi merge `Epic E8`.
Đề xuất / quyết định:
- Gỡ `@vitejs/plugin-react` và `tsx` khỏi `devDependencies` (`package.json`, `package-lock.json`) vì kiểm tra toàn repo (`vitest.config.ts`, `scripts/`, `src/`, `tests/`) cho thấy `0` nơi sử dụng (`tsx` và `@vitejs/plugin-react` không còn cần thiết; toàn bộ `scripts/*.mjs` chạy trực tiếp bằng Node và `tests/` chạy qua Vitest/esbuild).
- Gỡ `.DS_Store` khỏi git index (`git rm -f .DS_Store`), giữ nguyên `wireframes/` & `docs/WIREFRAME-BRIEF.md` đến khi chủ dự án xác nhận có muốn xóa tài liệu thiết kế 0A hay không.
Ảnh hưởng (`openapi`, `schema`, tài liệu): `package.json`, `package-lock.json`, xóa `.DS_Store` (0 đổi schema CSDL, 0 đổi `openapi.yaml`).
Trạng thái: Đã duyệt bởi chủ dự án Sang & merge vào `main` (`2026-11-26`).

---

## Quyết định `E9` (`[RỦI RO CAO]`) — Gỡ wireframe 0A, giữ `/forbidden` dự phòng, đồng bộ `GET` cron & tinh gọn `S12` Nhắc deadline — 2026-11-26

- **Ngữ cảnh:** Trước khi đóng gói phát hành `v1.0` (`Epic E9`), chủ dự án Sang chốt 4 chỉ đạo sau khi rà soát dự án và kết quả kiểm định `E8`: (1) gộp nhánh dọn repo và triển khai `E9`; (2) xóa bỏ bộ wireframe 0A nhưng **giữ `/forbidden` làm trang dự phòng** cho Giai đoạn 2; (3) sửa dứt điểm `MINOR-1` (`GET` cron trong OpenAPI) và `MINOR-2` (logic mô tả nhắc quá hạn); (4) tinh gọn frontend trang nhắc deadline `/admin/reminders` vì nhiều thông tin thừa gây rối.
- **Quyết định kỹ thuật:**
  1. **Gỡ `wireframes/` & `docs/WIREFRAME-BRIEF.md`, giữ `/forbidden` (`S14`) làm dự phòng:**
     - Xóa khỏi git toàn bộ thư mục `wireframes/` và `docs/WIREFRAME-BRIEF.md`, đồng thời gỡ `'wireframes/**'` khỏi `eslint.config.mjs`.
     - Giữ nguyên [`src/app/forbidden/page.tsx`](../src/app/forbidden/page.tsx) (`/forbidden`, `S14`) làm route dự phòng trong repo và ghi nhận rõ trong `docs/OPERATIONS.md` (mục 7) & `docs/TRACEABILITY.md` (mục 3) để tái sử dụng nếu Giai đoạn 2 cần middleware redirect lỗi tập trung.
  2. **Đồng bộ OpenAPI cho Vercel Cron (`MINOR-1`):**
     - Bổ sung operation `get:` bên cạnh `post:` trên `/internal/cron/reminders` và `/internal/cron/archive-purge` trong `docs/openapi.yaml` (dùng chung schema response `200`/`401` và `cronSecret`), tái sinh `src/features/shared/api/schema.d.ts` để phản ánh đúng handler thực tế (`GET` + `POST`).
  3. **Sửa logic mô tả & tinh gọn trang `/admin/reminders` (`E9-02`, `MINOR-2`):**
     - Sửa `reminders.milestoneOverdueDesc` trong `messages/{vi,en}.json` thành `"Nhắc 1 lần khi công việc vừa quá hạn."` / `"Sent once when a task becomes overdue."` khớp hành vi unique `(task_id, user_id, 'overdue')`.
     - Loại bỏ các thẻ/banner trùng lặp thông tin kỹ thuật ở `S12` (`ReminderScheduleCard`, `ReminderRecipientsCard`, `.page-subtitle`, `.rem-preview-note`, `.rem-email-kicker`), thay lịch gửi thành badge `07:00 · GMT+7`, chỉ hiện chip gỡ cho ngày tùy chỉnh khác `2` & `1`, thay `.rem-sample-banner` thành chip `.rem-sample-chip`, và thêm `src/app/icon.svg` triệt tiêu `404 /favicon.ico`.
  4. **Sao lưu & kiểm chứng khôi phục `NFR-06` (`scripts/db-backup.mjs`, `scripts/db-restore-verify.mjs`):**
     - Cung cấp `npm run db:backup` và `npm run db:restore:verify` (rào chắn từ chối `NODE_ENV=production` và URL ngoài máy nếu thiếu `--allow-remote-dev`, tự fallback sang `docker exec -i beam-postgres` khi máy không cài `pg_dump`/`psql` trực tiếp; đồng bộ MVCC qua `REPEATABLE READ` + `pg_export_snapshot()` + `pg_dump --snapshot` để đối chiếu số dòng 100% ở cả 23 bảng `public`, kiểm đủ 18 quyền, >=3 preset, 7 catalog trigger & probe runtime `SAVEPOINT` cho `APPEND_ONLY_TABLE`, `STUDENT_ID_IMMUTABLE`, `LAST_ACTIVE_ADMIN`, `ALREADY_PURGED` trên DB tạm rồi tự dọn sạch).
  5. **Chuẩn hóa thứ tự quyền trả về (`src/server/modules/auth/repository.ts`):**
     - Bọc kết quả `findUserPermissions(userId)` qua `dedupeCanonicalPermissions` từ `src/lib/permissions.ts` để danh sách quyền ở `/api/v1/auth/session` & `/api/v1/me` luôn giữ thứ tự chuẩn danh mục `PERMISSIONS`, loại bỏ triệt để phụ thuộc vào thứ tự index-scan PostgreSQL.
- **Ảnh hưởng (`openapi`, `schema`, tài liệu):** Xóa `wireframes/` & `docs/WIREFRAME-BRIEF.md`; cập nhật `docs/openapi.yaml`, `src/features/shared/api/schema.d.ts`, `eslint.config.mjs`, `tsconfig.json`, `.gitignore`, `package.json`, `scripts/db-*.mjs`, `src/server/modules/auth/repository.ts`, `tests/integration/db/backup-restore.test.ts`, `tests/integration/auth/auth-repository.test.ts`, `docs/OPERATIONS.md`, `docs/UAT-CHECKLIST.md`, `docs/TRACEABILITY.md`, `docs/BACKLOG.md`, `docs/STATUS.md`, `README.md`; `0` migration CSDL.
- **Trạng thái:** Đã duyệt bởi chủ dự án Sang, merge vào `main` & đồng bộ `origin/main` (`2026-11-26`).

---

## Quyết định `CR-08`..`CR-10` — Nâng cấp sau họp CLB: Phiên 1 thiết bị 30p, Trưởng ban / Nhận task / Link sản phẩm & Lịch công việc (`A1`–`A6`) — 2026-11-27

- **Ngữ cảnh:** Sau buổi họp CLB BEAM, chủ dự án Sang chốt 6 thay đổi nghiệp vụ (`A1`–`A6`) và đã duyệt bản mẫu wireframe tương tác (`beam-calendar-task-wireframe.html`, full màn hình `100dvh`, lịch trượt ngang `Năm ⇄ Tháng ⇄ Tuần` bằng slider range, luồng thông báo 3 bước `Giao việc → Tick Đã nhận → Báo Trưởng ban`, viền & bộ lọc theo Deadline, cửa sổ chi tiết task gần full màn). Toàn bộ nâng cấp được tách thành **3 Epic tuần tự**: **`CR-08`** → **`CR-09`** → **`CR-10`**.
- **Quyết định kỹ thuật tổng thể (`A1`–`A6`):**
  1. **`CR-08` (`[RỦI RO CAO]`) — Đăng nhập 1 thiết bị & Session trượt `30` phút (`A3`):**
     - **Single Active Session:** Khi đăng nhập thành công (`POST /api/v1/auth/login`), hệ thống khóa dòng `profiles` và thu hồi toàn bộ phiên cũ còn hiệu lực (`revoked_at = now()`) của chính tài khoản đó rồi mới tạo phiên mới trong cùng PostgreSQL transaction. Thiết bị cũ tự động nhận `401 SESSION_EXPIRED` khi reload, chuyển tab (focus `useSessionQuery`) hoặc khi polling nhận `401` (`QueryCache`/`MutationCache` invalidate `['auth', 'session']`) và quay về `/login?expired=1`.
     - **Session trượt `30` phút & bỏ "Ghi nhớ đăng nhập":** Thêm biến `SESSION_TTL_MINUTES` (mặc định `30`, hợp lệ `1..1440`; giữ parser `SESSION_TTL_DEFAULT_HOURS`/`SESSION_TTL_REMEMBER_DAYS` cho tương thích ngược env). Mọi phiên hợp lệ dùng cookie phiên trình duyệt (`HttpOnly`/`Secure`/`SameSite=Lax`, không `Max-Age`), hết hạn sau `30` phút không thao tác và tự gia hạn trượt `+30` phút theo mọi thao tác người dùng chủ động.
     - **Loại trừ background polling khỏi trượt phiên:** Yêu cầu polling chuông thông báo gửi header `x-beam-background: 1` (`GET /api/v1/notifications` truyền `{ touch: false }` cho `authenticateSession`) để vẫn phát hiện ngay `401` khi bị đăng nhập đè hoặc hết hạn, nhưng **không** tự giữ phiên sống mãi khi người dùng bỏ máy.
     - **Bỏ UI `Ghi nhớ đăng nhập`:** Bỏ checkbox trên `/login` (`LoginForm`), giữ `LoginRequest.remember` (`deprecated`, mặc định `false`) trên OpenAPI để không phá client cũ, server luôn ép `rememberMe = false`.
  2. **`CR-09` (`[RỦI RO CAO]`) — Trưởng ban, Tick "Đã nhận task", Link sản phẩm & Chuẩn hóa Schema/OpenAPI (`A2`, `A4`):**
     - `departments.lead_user_id`, `tasks.start_at`, `tasks.is_completed` (bỏ `tasks.priority` trên UI/mới), `task_assignees.accepted_at`, bảng `task_deliverables` (nhiều đường link sản phẩm mở tab mới); luồng thông báo 3 bước (`Giao task → Người được giao tick switch "Đã nhận task" → Tự gửi Chuông + Email báo Trưởng ban & người tạo`, và khi nộp link sản phẩm báo Trưởng ban & người tạo). Sẽ khóa `openapi.yaml` & migration ở đầu Epic `CR-09`.
  3. **`CR-10` — Lịch Task trượt ngang, Cảnh báo/Lọc Deadline & Cửa sổ Chi tiết Task gần full màn (`A1`, `A5`, `A6`):**
     - Thay thế trải nghiệm Board/Kanban trên UI chính bằng **Lịch công việc trượt ngang cả năm (`full-width`, `100dvh`)**, `◀ Tháng 1..12 ▶` + `Hôm nay`, thanh kéo `range` phóng to/thu nhỏ `Năm ⇄ Tháng ⇄ Tuần`, viền thẻ cảnh báo hạn (`> 3 ngày` xanh lá, `2–3 ngày` vàng, `<= 1 ngày` đỏ nhấp nháy, `Quá hạn` đỏ đậm nhấp nháy, `Hoàn thành` dịu), bộ lọc theo hạn Deadline + Ban, và cửa sổ Chi tiết Task gần full màn hình (toggle `Đã nhận task`, danh sách link sản phẩm mở tab mới, bình luận, lịch sử).
- **Ảnh hưởng (`openapi`, `schema`, tài liệu):** Đợt `CR-08` chỉ cập nhật cộng thêm `docs/openapi.yaml` (`POST /auth/login`, `LoginRequest.remember` deprecated, `SessionInfoResponse.rememberMe`), `src/features/shared/api/schema.d.ts`, `0` migration CSDL. Các thay đổi schema/OpenAPI của `CR-09` & `CR-10` sẽ cập nhật trước khi mở từng Epic.
- **Trạng thái:** Đã duyệt lộ trình & wireframe bởi chủ dự án Sang (`2026-11-26`); **`CR-08` đã hoàn tất & merge vào `main` (`2026-11-27`)**.

---

## Quyết định `CR-09` (`[RỦI RO CAO]`) — Trưởng ban, Tick "Đã nhận task", Nhiều Link sản phẩm & Schema/OpenAPI Lịch công việc (`A2`, `A4`) — 2026-11-27

- **Ngữ cảnh:** Chuẩn hóa nền tảng CSDL, API hợp đồng và luồng giao nhận 3 bước (`Giao việc → Tick Đã nhận task → Tự báo Trưởng ban & người tạo`, nộp nhiều đường link sản phẩm mở tab mới & báo Trưởng ban & người tạo) để chuẩn bị cho giao diện Lịch công việc toàn CLB (`CR-10`).
- **Quyết định kỹ thuật:**
  1. **Migration cộng thêm, chạy lại được (`db/migrations/0008_calendar_tasks_leads_deliverables.sql`):**
     - `departments.lead_user_id uuid NULL REFERENCES profiles(id) ON DELETE SET NULL` kèm partial index `departments_lead_user_id_idx` (`WHERE lead_user_id IS NOT NULL`).
     - `tasks.start_at timestamptz NULL`, `tasks.is_completed boolean NOT NULL DEFAULT false`, `tasks.completed_at timestamptz NULL`, `CHECK (start_at IS NULL OR due_at IS NULL OR start_at <= due_at)` (`tasks_start_before_due_chk`) và partial index `tasks_start_due_active_idx`. Giữ cột `tasks.priority` ở CSDL để bảo toàn tương thích ngược.
     - `task_assignees.accepted_at timestamptz NULL` ghi thời điểm từng thành viên được giao tick đã nhận task.
     - Bảng mới `task_deliverables (id uuid PK, task_id FK tasks CASCADE, title text CHECK 1..160, url text CHECK 8..2048 & ^https?://, submitted_by FK profiles RESTRICT, created_at timestamptz)` kèm index `(task_id, created_at DESC, id DESC)` và `(submitted_by)`.
     - Nới `notifications_type_chk` cho phép `'task.department_assigned'`, `'task.assigned'`, `'task.accepted'`, `'task.deliverable_submitted'`.
  2. **Trưởng ban (`departments`):**
     - `DepartmentUpsertRequest` bổ sung tùy chọn `leadUserId` (`uuid | null`). Khi truyền UUID, server kiểm tra hồ sơ tồn tại, `is_active = true`, `purged_at IS NULL` trong transaction; nếu không hợp lệ trả `400 INVALID_DEPARTMENT_LEAD`. `DepartmentDto.lead` trả `MemberPublicSummary | null` (**0 PII**).
     - Khi khóa/purge thành viên (`archive/repository`), dọn `departments.lead_user_id = NULL` ở `deleteDisposableMemberRows`; giữ tham chiếu `task_deliverables.submitted_by` trong `hasProfileHistoryReferences` và dọn `task_deliverables` khi purge task/board.
  3. **Tự khởi tạo Workspace mặc định khi bỏ `boardId`/`columnId` & Trạng thái hoàn thành:**
     - `POST /api/v1/tasks` cho phép bỏ cả `boardId` và `columnId` (nếu chỉ truyền 1 trong 2 trả `400`). Khi bỏ cả hai, server tự tìm hoặc tạo trong transaction board `'BEAM Workspace'` gồm 2 cột (`0: 'Đang thực hiện'`, `1: 'Done'`) và gắn task vào cột `'Đang thực hiện'` (tránh bẫy 1 cột bị hiểu nhầm là `Done`).
     - `notDoneColumnSqlCondition` cập nhật thành `is_completed = false` **và** chưa ở cột cuối `Done`, giúp lọc `overdue` / Cron nhắc hạn / `/me/tasks?includeDone=false` chính xác khi đóng hoàn thành bằng cờ `isCompleted`.
  4. **Tick "Đã nhận task" (`PUT /api/v1/tasks/{id}/acceptance`) & Nhiều Link sản phẩm (`/tasks/{id}/deliverables*`):**
     - `PUT /tasks/{id}/acceptance`: kiểm tra `taskVisibilityPolicy` (`404` task ẩn) trước, sau đó kiểm tra **`isActorAssignedToTask`** (`403` nếu không được giao trực tiếp hoặc qua ban phụ trách — kể cả Admin không được giao). Upsert `(task_id, actor.id, accepted_at)` và ghi `task_events` `'task.accepted'` (`changes` chỉ có `user_id` & `accepted` boolean). Khi chuyển `false → true`, gửi Web Notification + Email `'task.accepted'` tới Trưởng ban các ban phụ trách (hoặc toàn bộ thành viên/creator nếu cần? Chỉ **Trưởng ban đang hoạt động của các ban được giao + người tạo task**, loại trừ `actor.id`, khử trùng lặp và tuân thủ `canViewTask` + che tiêu đề `WQ-27`).
     - `POST /tasks/{id}/deliverables`: kiểm tra `taskVisibilityPolicy` (`404`) -> cho phép người được giao hoặc người có quyền sửa (`isActorAssignedToTask || canEditTask`, ngược lại `403`); kiểm tra URL `http:`/`https:` hợp lệ (`deliverableUrlSchema`), khóa dòng task giới hạn tối đa `30` link/task (`409 DELIVERABLE_LIMIT_REACHED`), ghi `task_events` `'task.deliverable_added'` (chỉ `deliverable_id`), và gửi `'task.deliverable_submitted'` (Web + Email) cho Trưởng ban + người tạo (khử trùng lặp, loại trừ `actor.id`, kiểm tra `canViewTask`, **che cả tiêu đề task lẫn tên/URL sản phẩm khi `isHidden = true` theo `WQ-27`**).
     - `DELETE /tasks/{id}/deliverables/{deliverableId}`: cho phép chính người nộp (`submittedBy === actor.id`), người giữ `task.update_any` hoặc Admin (`403` ngược lại; `404` task ẩn) và ghi `task_events` `'task.deliverable_removed'`.
  5. **Bộ lọc Lịch & Deadline (`GET /tasks`):**
     - Hỗ trợ `deadlineStatus` (`overdue`, `urgent` `<= 1` ngày, `soon` `2–3` ngày, `safe` `> 3` ngày tính theo ngày lịch `Asia/Ho_Chi_Minh`, `done`), khoảng `[from, to]` (overlap `COALESCE(start_at, due_at) <= to AND COALESCE(due_at, start_at) >= from` hoặc không gắn ngày), và nâng giới hạn `limit` tối đa lên `200`. Mở rộng `PATCH /tasks/{id}` & `task-events` revert cho `start_at` và `is_completed`.
- **Ảnh hưởng (`openapi`, `schema`, tài liệu):** Migration `0008_calendar_tasks_leads_deliverables.sql`, `db/schema/*`, `docs/ERD.md` (`23` bảng miền / `24` bảng public), `docs/openapi.yaml` (`src/features/shared/api/schema.d.ts`), `scripts/db-restore-verify.mjs`.
- **Trạng thái:** Đã hoàn tất và merge `main` (`CR-09` & `CR-10`).

---

## CR-11 (`[RỦI RO CAO]`): CI/CD tự động deploy lên Neon và Vercel qua GitHub Actions (2026-11-27)
- **Người quyết định:** Chủ dự án (`Sang`) yêu cầu thiết lập CI/CD tự động deploy lên Neon và Vercel sau khi merge `CR-10`.
- **Bối cảnh:** Trước đây `.github/workflows/ci.yml` chỉ xác minh kiểm thử trên `postgres:16-alpine` (9 bước, thiếu `db:restore:verify`), còn việc chạy `db:migrate` lên Neon và deploy lên Vercel phải thao tác tay hoặc tách rời thứ tự khiến deploy Vercel có nguy cơ chạy trước khi migration Neon hoàn tất.
- **Quyết định:**
  1. Tái sử dụng `.github/workflows/ci.yml` qua `workflow_call` (cùng `pull_request` trên `main` và `workflow_dispatch`), bổ sung bước `npm run db:restore:verify -- --test` và `SESSION_TTL_MINUTES: "30"`.
  2. Thêm `.github/workflows/deploy.yml` kích hoạt khi `push` vào `main` (hoặc `workflow_dispatch` kèm tùy chọn `run_migrations`), thực thi tuần tự **`verify` → `migrate-neon` → `deploy-vercel`** với `concurrency: { group: deploy-production, cancel-in-progress: false }`, `permissions: contents: read`, `environment: production`:
     - **`migrate-neon`**: chỉ chạy `npm run db:migrate` với `NODE_ENV=production` qua `secrets.NEON_DIRECT_DATABASE_URL` (Direct URL không `-pooler`); nghiêm cấm `db:seed`, `db:backup`, `db:restore`; bỏ qua an toàn khi chưa cấu hình secret.
     - **`deploy-vercel`**: cài cố định `vercel@54`, truyền `VERCEL_TOKEN` qua env (cấm cờ `--token`), chạy `vercel pull --yes --environment=production`, `vercel build --prod`, `vercel deploy --prebuilt --prod --yes`, và smoke check `GET /api/v1/branding`; bỏ qua an toàn khi chưa cấu hình `VERCEL_TOKEN`/`VERCEL_ORG_ID`/`VERCEL_PROJECT_ID`.
- **Ảnh hưởng (`workflows`, tài liệu):** `.github/workflows/{ci,deploy}.yml`, `tests/unit/shared/cicd-workflows.test.ts`, `docs/{OPERATIONS,BACKLOG,STATUS,DECISIONS}.md`. (Không sửa schema CSDL hay `openapi.yaml`).
- **Trạng thái:** `Done` (đã duyệt & merge `main`).

---

## CR-12 (`[RỦI RO CAO]`): Thiết kế lại toàn bộ Email gửi đi (Auto Light / Soft Dark Card) & Bỏ chú thích thừa (2026-11-27)
- **Người quyết định:** Chủ dự án (`Sang`) trực tiếp xem và duyệt mẫu tương tác `beam-email-templates-preview.html`.
- **Quyết định:**
  1. Dựng helper dùng chung `src/server/shared/email-layout.ts` (`renderBeamEmailHtml`) cho toàn bộ 4 email hệ thống (`task.assigned`, `task.department_assigned`, `task.accepted`, `task.deliverable_submitted`, và digest nhắc hạn `reminders`):
     - Header gradient Hồng → Cam (`#be185d → #db2777 → #ea580c`, fallback `#db2777`).
     - Hỗ trợ tự động theo giao diện máy người nhận (`<meta name="color-scheme" content="light dark">` + `<meta name="supported-color-schemes" content="light dark">` + `@media (prefers-color-scheme: dark)`): Light Mode là **White Card** (`#ffffff`, viền `1.5px solid #d4d4d8`, chữ `#18181b`); Dark Mode là **Soft Dark Card dịu mắt giảm tương phản** (`#23252f` trên nền `#181920`, viền `#353846`, chữ `#e4e6eb`).
     - Bảng chi tiết 2 cột `<table role="presentation">` hiển thị thêm trích đoạn mô tả (`<= 240` ký tự), thời gian bắt đầu, tình trạng hạn pill và `Deadline` (`Asia/Ho_Chi_Minh`) bằng cách nạp `description`, `startAt`, `dueAt`, `isCompleted` trong `NotificationsRepository`.
     - **Xóa bỏ toàn bộ dòng giải thích dưới nút CTA** trong cả email gửi đi và khung xem trước `/admin/reminders` (`ReminderEmailPreviewParts.tsx`).
     - **Loại bỏ hoàn toàn cột/nhãn Priority (`[Thấp/Trung bình/Cao/Khẩn]`)** khỏi email nhắc hạn và xem trước `/admin/reminders` (đồng bộ `CR-10`).
     - Bảo toàn nguyên tắc bảo mật `WQ-27` (che tiêu đề, mô tả, deadline và tên/link sản phẩm khi `isHiddenTask = true`) và `0` PII (`studentId`/`email` của người giao/nhận).
- **Ảnh hưởng:** `src/server/shared/email-layout.ts`, `src/server/modules/{notifications,reminders}/*`, `src/features/reminders/components/ReminderEmailPreviewParts.tsx`, `src/app/globals.css`, `tests/*`. (`0` migration, `0` đổi `docs/openapi.yaml`).
- **Trạng thái:** `Done` (đã duyệt & merge `main`).

---

## CR-13 (`[RỦI RO CAO]`): Trang Tiến độ cá nhân `/progress` dạng Master–Detail (2026-11-27)
- **Người quyết định:** Chủ dự án (`Sang`) trực tiếp chốt nghiệp vụ và duyệt wireframe v4 `beam-member-progress-wireframe.html`.
- **Quyết định:**
  1. Tạo trang độc lập **`/progress`** ("Tiến độ cá nhân" / "Member Progress", mục điều hướng `WORKSPACE_NAV` ngay dưới `myTasks`); giữ nguyên hoàn toàn `/my-tasks` (`MyTasksView.tsx`) để tránh hồi quy luồng cũ.
  2. **Phạm vi công việc trên `/progress` (`A4`):** Chỉ hiển thị các công việc được **giao trực tiếp cho cá nhân đó** (`GET /api/v1/tasks?assigneeId=<memberId>&sortBy=dueAt&sortOrder=asc&limit=200` + kiểm tra lại `assignees.some(a => a.id === selectedMemberId)` ở frontend), **không** gộp task chỉ giao cho Ban mà cá nhân chưa được gắn trực tiếp.
  3. **Phân quyền & Bảo vệ PII (`AGENTS.md §0 #6, §7`):** Mọi tài khoản active đều dùng được tab `Của tôi`; tab `Thành viên CLB` (`GET /api/v1/members?isActive=true&limit=100` + Ban select + Combobox tìm kiếm + lọc `Có việc trễ hạn` + nút `◀ k/N ▶`) **chỉ hiển thị khi có quyền `member.view` hoặc Admin**; `MSSV` & `email` chỉ hiện khi đang xem chính chủ (`/me`) hoặc có quyền `member.view_detail`; công việc ẩn (`isHidden = true`) tự động bị lọc bởi `visibleTaskSqlCondition`.
  4. **Bố cục Master–Detail v4 đã duyệt:**
     - Cột trái (`7/12`): Banner thành viên + tab lọc (`Đang làm`, `Quá hạn`, `Chưa nhận`, `Đã xong`, `Tất cả`) + tìm nhanh + danh sách gọn 1 hàng kèm thanh deadline mini.
     - Cột phải (`5/12`) tách làm **2 card xếp dọc độc lập**: Card trên gồm chi tiết tóm tắt, **thanh Deadline đổi màu động theo thời hạn** (`Xanh lá` → `Vàng` → `Cam` → `Đỏ` → `Xanh ngọc` Hoàn thành), thao tác `Nhận việc` / `Hoàn thành` và nút mở **Modal Bình luận riêng** (`TaskCommentsSection`); Card dưới dành riêng cho **`Link nộp sản phẩm (N)`** (`+ Nộp link`, danh sách link mở tab mới, xóa link).
- **Ảnh hưởng:** `src/components/AppShellNav.tsx`, `src/app/progress/page.tsx`, `src/features/progress/*`, `src/app/globals.css`, `messages/{vi,en}.json`, `tests/*`. (`0` migration, `0` đổi `docs/openapi.yaml`).
- **Trạng thái:** `Done` (đã duyệt & merge `main`).

---

## CR-14 (`[RỦI RO CAO]`): Ràng buộc ngày bắt buộc trên Task, Nhật ký hoạt động Task, Tinh giản Preview Reminder, Gộp `/my-tasks` -> `/progress` & Dọn mã dư thừa (`A1`–`A4`) (2026-11-28)
- **Người quyết định:** Chủ dự án (`Sang`) trực tiếp chốt 4 quyết định (`A1`–`A4`) và yêu cầu rà soát/xóa mã dư thừa + tối ưu toàn bộ codebase sau khi chạy kiểm tra thực tế nhánh `CR-12`/`CR-13`.
- **Quyết định:**
  1. **Ràng buộc `startAt` & `dueAt` bắt buộc (`A1`, sửa lỗi tạo task bị mất trên Lịch):**
     - Migration cộng thêm `db/migrations/0009_require_task_dates.sql` (backfill các dòng thiếu `start_at`/`due_at` từ `created_at` & mốc còn lại, đặt `NOT NULL` + `DEFAULT now()`, siết `CHECK (start_at <= due_at)`, kèm trigger `BEFORE INSERT` tự chuẩn hóa fixture SQL thô thiếu cột ngày mà vẫn chặn `NULL` khi `UPDATE`).
     - Cập nhật cộng thêm `docs/openapi.yaml`: `TaskDto.startAt`/`dueAt`, `CreateTaskRequest` (`required: [title, startAt, dueAt]`), `UpdateTaskRequest.startAt`/`dueAt` đều là `type: string` (`format: date-time`, không còn `null`).
     - UI `CreateTaskModal` mặc định `Ngày bắt đầu = Hôm nay` (`Asia/Ho_Chi_Minh`), bắt buộc nhập cả `Ngày bắt đầu` & `Hạn chót` (`startAt <= dueAt`), gỡ nút `Xóa ngày` và xóa khay `Chưa đặt hạn` (`CalendarUnscheduledTray`).
  2. **Theo dõi hoạt động Công việc & Sản phẩm trong Nhật ký hệ thống `/admin/audit` (`A2`):**
     - `TasksService`, `TaskEventsService` và `ArchiveService.restoreTask` ghi thêm 12 mã `task.*` (`task.created`, `task.updated`, `task.completed`, `task.reopened`, `task.assignees_changed`, `task.accepted`, `task.deliverable_added`, `task.deliverable_removed`, `task.hidden_changed`, `task.deleted`, `task.restored`, `task.reverted`) vào `audit_logs` (không ghi `auth.login`/`logout` hay `comments` để giữ nhật ký gọn).
     - Bảo toàn `WQ-27`: khi `isHidden = true`, **không lưu tiêu đề task / tên / URL sản phẩm vào `audit_logs.detail`**, đồng thời `DrizzleAuditRepository.listAuditLogs` lọc bổ sung điều kiện `taskAccessSqlCondition` cho người xem không phải Admin. Giao diện `/admin/audit` đổi mặc định phạm vi ngày sang `'all'` và sửa hiển thị metadata còn thiếu.
  3. **Tinh giản Xem trước Email `/admin/reminders` (Bug #3):** Gỡ bỏ 2 nút thừa trên góc phải (`Xem mẫu minh họa` + `[VI | EN]`), bỏ badge `(VI)` trong card email, bỏ nút minh họa trùng ở empty state và không gọi `GET /me/tasks`; khung xem trước dùng ngôn ngữ hiện tại (`useLocale()`) và lọc động trực tiếp theo cấu hình mốc ngày đang chỉnh (`daysBefore`, `remindOverdue`). CTA trong email & preview trỏ về `/progress`.
  4. **Gộp `/my-tasks` vào `/progress` (`A3`):** Bỏ `myTasks` khỏi `WORKSPACE_NAV`, `/my-tasks` tự redirect sang `/progress`, xóa `MyTasksView.tsx`, và bổ sung tab lọc **`Việc của Ban`** cùng danh sách việc cá nhân trực tiếp trong `/progress` (`Của tôi` lấy từ `GET /me/tasks?includeDone=true&limit=100`).
  5. **Dọn dẹp toàn diện & Tối ưu (`A4` + Mục 4):**
     - Gỡ 4 gói npm không còn dùng (`@dnd-kit/core`, `@dnd-kit/sortable`, `@dnd-kit/utilities`, `drizzle-kit`) và xóa `drizzle.config.ts`, 18 file Kanban cũ trong `src/features/boards/*` (tách `WorkspaceTrashModal` sạch sang `src/features/tasks/components/`), `optimistic-move.ts`, `ArchiveBoardsTable.tsx`, `src/server/modules/auth/schemas.ts`, cùng CSS/i18n/export thừa.
     - Ẩn tab `Board lưu trữ` & cột `Độ ưu tiên` / `Bảng · Cột` ở `/archive`, bỏ chip `X board` ở `/admin/departments`, tối ưu `AuthGuard`, gộp cache TanStack Query, bỏ `Promise.all` đồng thời trên cùng client `tx` (`pg@8.23`), và cắt giảm số truy vấn lặp/N+1 trong `AuthService` & các repository.
- **Ảnh hưởng (`openapi`, `schema`, `package.json`, codebase):** `docs/openapi.yaml`, `src/features/shared/api/schema.d.ts`, `package.json`, `package-lock.json`, `db/migrations/0009_require_task_dates.sql`, `db/schema/tasks.ts`, `db/seed.sql`, `docs/ERD.md`, `src/lib/*`, `src/server/**`, `src/app/**`, `src/features/**`, `messages/{vi,en}.json`, `tests/**`.
- **Trạng thái:** `Done` (đã duyệt & merge `main`).

---

## CR-15 (`[RỦI RO CAO]`): Nâng cấp Tường ảnh Login 2 dây (`6+6`) + Modal Bài Post & Giao diện Chia đôi `/tasks` (Full Task toàn CLB + Lịch Deadline) — 2026-12-01

- **Người quyết định:** Chủ dự án (`Sang`) chốt yêu cầu nghiệp vụ qua `/grill-me` và duyệt bộ wireframe tương tác (`beam-cr15-wireframes.html`) vào `2026-12-01`.
- **Ngữ cảnh:**
  - Ở màn hình `/login`, CLB muốn bỏ cơ chế tự động trượt ngang và nút mũi tên cuộn ngang để chuyển sang **2 dây treo tĩnh (6 khung trên + 6 khung dưới)** giúp nhìn toàn cảnh các hoạt động CLB ngay lập tức, đồng thời khi bấm vào từng ảnh sẽ phóng to xem trọn ảnh gốc, nội dung đầy đủ và đường link tới bài post (tùy chọn).
  - Ở màn hình công việc chung `/tasks`, CLB muốn tách bạch vai trò: một bên hiển thị danh sách **Full Task toàn CLB** (mọi tài khoản active đều có quyền xem toàn bộ task CLB ngoại trừ các task bật cờ ẩn không thuộc phạm vi mình được xem — vẫn ẩn hoàn toàn và trả `404`), còn một bên dùng **Lịch thuần để theo dõi Deadline** theo dạng chia đôi Trái–Phải.
- **Quyết định kỹ thuật:**
  1. **Tường ảnh `/login` 2 dây (`6+6`), Modal Lightbox Bài Post & `/admin/branding`:**
     - **Bố cục `/login` Desktop (`>= 900px`):** Nới tỉ lệ cột tường triển lãm thành **`~62% : 38%`** để hiển thị trọn **2 dây treo tĩnh** (tối đa `6` khung trên + `6` khung dưới = `12` khung), bỏ hoàn toàn `usePhotoWallAutoDrift` và nút mũi tên cuộn ngang (`‹ / ›` ngoài tường). Khi số ảnh thật `N < 12`, hệ thống tự động chia cân đối lên 2 dây (`ceil(N / 2)` khung ở dây trên, `floor(N / 2)` khung ở dây dưới); khi `0` ảnh thật, hiển thị `6` khung mẫu BEAM (`3` trên + `3` dưới). Mobile (`< 900px`) vẫn ẩn cột tường ảnh, giữ gọn form đăng nhập.
     - **Modal Lightbox 2 cột kiểu Bài đăng:** Bấm vào bất kỳ khung ảnh nào trên tường sẽ mở cửa sổ phóng to 2 cột: cột trái hiển thị ảnh gốc giữ đúng tỉ lệ (`object-fit: contain`) kèm nút `‹ / ›` chuyển khung ảnh ngay trong modal (hỗ trợ phím `ArrowLeft` / `ArrowRight` / `Escape`); cột phải hiển thị thứ tự `Khung k / N`, nhãn dây treo, tiêu đề đầy đủ (`<= 80` ký tự), toàn bộ nội dung bài viết có giữ xuống dòng (`white-space: pre-line`, tối đa `2000` ký tự), và nút **`Xem bài post gốc ↗`** (`target="_blank" rel="noopener noreferrer"`) **chỉ hiển thị khi khung ảnh có gắn `postUrl` hợp lệ (`http://` / `https://`)**.
     - **Migration cộng thêm, idempotent (`db/migrations/0010_login_gallery_post_details.sql`):** Thêm cột `login_gallery_items.post_url text NULL` kèm `CHECK` (`post_url IS NULL OR (char_length(post_url) BETWEEN 8 AND 2048 AND post_url ~ '^https?://[^[:space:][:cntrl:]]+$')`), nới `login_gallery_items_caption_chk` từ `240` lên **`2000` ký tự**, và ghi nhận vào `schema_migrations`.
     - **Cập nhật cộng thêm `docs/openapi.yaml` & `src/features/shared/api/schema.d.ts`:** `LoginGalleryItemDto` bổ sung `postUrl: ["string", "null"]` (`maxLength: 2048`, `required: [..., postUrl]`) và nâng `caption.maxLength` từ `240` lên `2000`; `CreateLoginGalleryItemRequest` và `UpdateLoginGalleryItemRequest` bổ sung trường tùy chọn `postUrl` (`type: ["string", "null"]`, `maxLength: 2048`) và nâng `caption.maxLength` lên `2000`. Đầu vào `postUrl` được kiểm tra chặt ở cả Zod (`src/lib/media.ts`) lẫn PostgreSQL `CHECK` (chặn `javascript:`, `data:`, ký tự điều khiển/khoảng trắng).
     - **Quản trị `/admin/branding`:** Cập nhật `LoginGalleryItemModal` (textarea nội dung `<= 2000` ký tự kèm bộ đếm, input `postUrl` không bắt buộc + kiểm tra `http://`/`https://`) và thẻ xem danh sách `LoginGalleryAdminSection` (hiển thị dấu hiệu đã gắn link bài post / cho phép sửa xóa như cũ).
  2. **Trang Công việc chung `/tasks` — Chia đôi (`58%` Full Task toàn CLB : `42%` Lịch Ô Tháng coi Deadline):**
     - **Chế độ xem trên thanh công cụ:** Mặc định mở **`Chia đôi (Danh sách + Lịch)`** (`58%` cột trái : `42%` cột phải trên Desktop; xếp dọc trên Mobile/Tablet), kèm nút chuyển nhanh sang **`Timeline ngang`** (giữ nguyên `CalendarTimeline` trượt ngang `Năm ⇄ Tháng ⇄ Tuần` khi cần nhìn dải ngày dài hạn).
     - **Cột trái (`Danh sách Full Task toàn CLB`, `~58%`):** Nạp danh sách task toàn CLB qua `GET /api/v1/tasks` (mặc định không giới hạn theo tháng đang lật trên Lịch để luôn thấy toàn bộ công việc CLB, ưu tiên `Đang làm` sắp theo `dueAt ASC`; ở chế độ `Timeline ngang` vẫn lọc theo năm đang xem). Mọi tài khoản `is_active = true` đều thấy toàn bộ task công khai của CLB, trong khi task bật cờ ẩn (`is_hidden = true`) vẫn được `taskVisibilityPolicy` lọc triệt để (người không phải người tạo/được giao/Admin không bao giờ thấy và nhận `404`), không lộ MSSV/email (`0` PII). Có tab trạng thái (`Đang làm | Đã xong | Tất cả`), lọc theo Ban, lọc theo mức hạn Deadline và ô tìm kiếm `q`.
     - **Cột phải (`Lịch Ô Tháng thuần coi mật độ Deadline`, `~42%`):** Lưới Ô Tháng chuẩn (`T2–CN`) hiển thị mật độ số lượng task có `dueAt` rơi vào từng ngày kèm mã màu mức khẩn cấp (`Quá hạn`, `≤ 1 ngày`, `2–3 ngày`, `> 3 ngày`, `Đã xong`). Việc bấm `◀ / ▶` lật tháng trên Lịch không làm mất danh sách Full Task bên trái.
     - **Đồng bộ tương tác 2 chiều:** Bấm 1 ô ngày trên Lịch → lọc nhanh cột trái theo các task có `dueAt` đúng ngày đó (hiển thị chip lọc ngày kèm nút bỏ lọc 1 chạm); rê chuột (hover/focus) vào 1 dòng task bên trái → tô sáng khoảng ngày `startAt → dueAt` và đánh dấu ngày `dueAt` trên Lịch; bấm vào dòng task → mở cửa sổ `TaskDetailDrawer` hiện có.
- **Ảnh hưởng (`migrations`, `openapi`, `schema`, UI):** `db/migrations/0010_login_gallery_post_details.sql`, `db/schema/identity.ts`, `docs/ERD.md`, `docs/openapi.yaml`, `src/features/shared/api/schema.d.ts`, `src/lib/media.ts`, `src/server/modules/branding/*`, `src/app/api/v1/branding/gallery/**`, `src/features/auth/components/LoginPhotoWall.tsx`, `src/features/auth/components/LoginPhotoLightbox.tsx`, `src/features/branding/**`, `src/features/calendar/**`, `src/app/globals.css`, `messages/{vi,en}.json`, `tests/**`.
- **Trạng thái:** Wireframe tương tác (`beam-cr15-wireframes.html`) đã được chủ dự án Sang duyệt (`2026-12-01`); danh sách item `CR-15-01`..`CR-15-03` đã hoàn tất trên nhánh `feat/CR15-login-gallery-and-split-tasks` (`qa-reviewer` ngữ cảnh sạch `VERDICT: PASS`, **chờ chủ dự án duyệt PR trước khi merge `main`**).
