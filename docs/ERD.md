# Entity-Relationship Diagram & Data Dictionary (`docs/ERD.md`)

- **Tài liệu `docs/ERD.md` (`CR-09`):** Đã cập nhật lên **23 bảng miền** (**24 bảng `public`** tính cả `schema_migrations`).

Tài liệu thiết kế cơ sở dữ liệu PostgreSQL 16 cho hệ thống quản lý thành viên & giao task CLB BEAM, chốt ở giai đoạn **0B (`E0-02`)** dựa trên:
- `docs/HANDOFF-club-management-website.md` v1.4 (mục 8.1, 8.2, 8.6, 8.8, 11.4)
- `docs/DECISIONS.md` (`sessions` table, `WQ-02`, `WQ-05`, `WQ-10`, `WQ-12`, `WQ-19`, `WQ-21`, `WQ-33`, `Q36–Q39`)
- `AGENTS.md` (Phụ lục A — 18 quyền chuẩn, mục 7 — quy tắc bảo mật & nghiệp vụ)

---

## 1. Quy ước thiết kế CSDL

1. **Hệ quản trị & kiểu dữ liệu:** PostgreSQL 16; khóa chính UUID (`gen_random_uuid()`, trừ các bảng danh mục/khóa tự nhiên như `permissions.code`, `app_settings.key`, `schema_migrations.version` và bảng liên kết dùng khóa chính kép); tên bảng `snake_case` số nhiều.
2. **Thời gian:** Lưu UTC `timestamptz`; hiển thị múi giờ `Asia/Ho_Chi_Minh`. Ngày hạn task (`tasks.due_at`) lưu mốc `00:00:00+07` của ngày được chọn (`WQ-12`).
3. **Dấu vết thời gian:** Mọi bảng đều có `created_at`; các bảng có thay đổi dữ liệu (mutable) có thêm `updated_at` tự cập nhật qua trigger `set_updated_at`.
4. **Bảo vệ lịch sử & danh tính (`CR-04` mở rộng `WQ-21`, `Q39`):**
   - Mọi khóa ngoại trỏ về `profiles(id)` dùng `ON DELETE RESTRICT` (không bao giờ xóa cascade lịch sử thành viên; thành viên rời CLB dùng `is_active = false`, `left_at`).
   - `profiles.student_id` bất biến sau khi tạo (trigger `prevent_student_id_change`, `WQ-21`), chỉ mở ngoại lệ một chiều duy nhất khi Admin/Cron thực hiện purge tài khoản đã phát sinh lịch sử (`OLD.purged_at IS NULL AND NEW.purged_at IS NOT NULL AND NEW.is_active = false`) để ẩn danh thành `'PURGED-' || id::text`; đồng thời chặn mọi thao tác bỏ `purged_at` (`ALREADY_PURGED`) trên `profiles`, `boards` và `tasks` (trigger `prevent_entity_unpurge`).
   - Tài khoản đã khóa nhưng **chưa có** bản ghi lịch sử/liên kết (`audit_logs`, `task_events`, `tasks`, `task_assignees`, `comments`, `boards`, `reminders`, `app_settings`, `club_assets`, `user_permissions(granted_by)`, `notifications(actor_id)`) có thể bị xóa vật lý (`DELETE FROM profiles`) bởi Admin/Cron sau khi dọn `sessions`, `member_departments`, `user_permissions(user_id)`, `notifications(user_id)`.
   - Luôn có ít nhất 1 admin hoạt động (hai trigger `AFTER STATEMENT` với transition tables `prevent_last_active_admin_update` và `prevent_last_active_admin_delete`, khóa đồng thời bằng `pg_advisory_xact_lock`).
   - `task_events` và `audit_logs` là bảng **chỉ ghi thêm** (`append-only`), chặn `UPDATE`/`DELETE`/`TRUNCATE` bằng trigger `prevent_append_only_mutation`.
   - `task_events.changes` chỉ lưu ID (kể cả `department_ids`) và giá trị trường miền, **không lưu** họ tên, MSSV hay email.
   - `notifications.payload` tuân thủ bảo mật `WQ-27`: khi `is_hidden_task = true`, `payload.taskTitle` phải là `null` và không bao giờ lưu MSSV/email.
   - Không hardcode `@eiu.edu.vn` trong ràng buộc SQL; kiểm tra domain email nằm ở cấu hình máy chủ (`ALLOWED_EMAIL_DOMAIN`).
5. **Xóa mềm, Kho lưu trữ Archive & Purge an toàn (`CR-04`, `CR-03`, `WQ-05`, `WQ-33`):**
   - `profiles.purged_at`, `boards.purged_at`, `tasks.purged_at`: đánh dấu đối tượng đã bị xóa vĩnh viễn khỏi Kho lưu trữ (`/archive`) bởi Admin hoặc Cron (`app_settings('archive_retention')`: `null`/`7`/`30`/`90` ngày) nhưng vẫn bảo toàn khóa ngoại & lịch sử bất biến. Khi purge task/board, service đồng thời dọn `task_departments` và `notifications` của task bị purge (giải phóng ban nếu không còn tham chiếu).
   - `columns -> tasks` dùng `ON DELETE RESTRICT` để chặn xóa cột còn task (`409`). Riêng `tasks.column_id` cho phép `NULL` khi `deleted_at IS NOT NULL` (`CHECK (deleted_at IS NOT NULL OR column_id IS NOT NULL)`), giúp service xóa cột có thể dọn `column_id = NULL` cho các task đã nằm sẵn trong Thùng rác và khi khôi phục (`WQ-33`) sẽ đưa về cột đầu tiên của board.

---

## 2. Sơ đồ ERD (23 bảng miền)

```mermaid
erDiagram
    PROFILES {
        uuid id PK
        text student_id UK
        text email UK
        text full_name
        text password_hash "NULL"
        boolean must_change_password
        bytea avatar_data "NULL <= 256KB"
        text avatar_mime "NULL"
        timestamptz avatar_updated_at "NULL"
        boolean is_admin
        boolean is_active
        timestamptz left_at
        timestamptz purged_at "NULL"
        text locale
        timestamptz created_at
        timestamptz updated_at
    }

    SESSIONS {
        uuid id PK
        uuid user_id FK
        text token_hash UK
        boolean remember_me
        timestamptz expires_at
        timestamptz last_seen_at
        timestamptz revoked_at
        timestamptz created_at
        timestamptz updated_at
    }

    LOGIN_ATTEMPTS {
        uuid id PK
        text student_id
        text ip
        boolean success
        timestamptz created_at
    }

    APP_SETTINGS {
        text key PK
        jsonb value
        uuid updated_by FK
        timestamptz created_at
        timestamptz updated_at
    }

    CLUB_ASSETS {
        text key PK
        text mime_type
        bytea data "<= 256KB"
        uuid updated_by FK
        timestamptz created_at
        timestamptz updated_at
    }

    LOGIN_GALLERY_ITEMS {
        uuid id PK
        text title "1..80 chars"
        text caption "NULL <= 2000 chars"
        text post_url "http/https 8..2048, NULL"
        text mime_type
        bytea data "<= 512KB"
        integer order_index ">= 0"
        uuid updated_by FK "NULL"
        timestamptz created_at
        timestamptz updated_at
    }

    DEPARTMENTS {
        uuid id PK
        text name UK
        uuid lead_user_id FK "NULL"
        timestamptz created_at
        timestamptz updated_at
    }

    MEMBER_DEPARTMENTS {
        uuid user_id PK,FK
        uuid department_id PK,FK
        timestamptz created_at
    }

    PERMISSIONS {
        text code PK
        text group_name
        text description
        boolean scopable
        timestamptz created_at
        timestamptz updated_at
    }

    USER_PERMISSIONS {
        uuid user_id PK,FK
        text permission_code PK,FK
        uuid granted_by FK
        timestamptz granted_at
        timestamptz created_at
    }

    PERMISSION_PRESETS {
        uuid id PK
        text code UK
        text name
        text description
        timestamptz created_at
        timestamptz updated_at
    }

    PRESET_PERMISSIONS {
        uuid preset_id PK,FK
        text permission_code PK,FK
        timestamptz created_at
    }

    AUDIT_LOGS {
        uuid id PK
        uuid actor_id FK
        text action
        uuid target_user_id FK
        jsonb detail
        timestamptz created_at
    }

    BOARDS {
        uuid id PK
        text name
        uuid department_id FK
        uuid created_by FK
        timestamptz archived_at
        timestamptz purged_at "NULL"
        timestamptz created_at
        timestamptz updated_at
    }

    COLUMNS {
        uuid id PK
        uuid board_id FK
        text name
        integer order_index
        timestamptz created_at
        timestamptz updated_at
    }

    TASKS {
        uuid id PK
        uuid board_id FK
        uuid column_id FK
        text title
        text description
        timestamptz start_at
        timestamptz due_at
        boolean is_completed
        timestamptz completed_at "NULL"
        smallint priority
        numeric position
        boolean is_hidden
        integer version
        timestamptz deleted_at
        timestamptz purged_at "NULL"
        uuid created_by FK
        timestamptz created_at
        timestamptz updated_at
    }

    TASK_ASSIGNEES {
        uuid task_id PK,FK
        uuid user_id PK,FK
        timestamptz accepted_at "NULL"
        timestamptz created_at
    }

    TASK_DELIVERABLES {
        uuid id PK
        uuid task_id FK
        text title "1..160"
        text url "http/https 8..2048"
        uuid submitted_by FK
        timestamptz created_at
    }

    TASK_DEPARTMENTS {
        uuid task_id PK,FK
        uuid department_id PK,FK
        timestamptz created_at
    }

    NOTIFICATIONS {
        uuid id PK
        uuid user_id FK
        text type
        uuid task_id FK
        uuid board_id FK
        uuid department_id FK "NULL"
        uuid actor_id FK
        boolean is_hidden_task
        jsonb payload
        timestamptz read_at "NULL"
        timestamptz created_at
    }

    COMMENTS {
        uuid id PK
        uuid task_id FK
        uuid user_id FK
        text body
        timestamptz created_at
    }

    TASK_EVENTS {
        uuid id PK
        uuid task_id FK
        uuid board_id FK
        uuid actor_id FK
        text type
        jsonb changes
        uuid reverts_event_id FK
        boolean forced
        timestamptz created_at
    }

    REMINDERS {
        uuid id PK
        uuid task_id FK
        uuid user_id FK
        text kind
        timestamptz sent_at
        timestamptz created_at
    }

    PROFILES ||--o{ SESSIONS : "owns"
    PROFILES ||--o{ APP_SETTINGS : "updates"
    PROFILES ||--o{ MEMBER_DEPARTMENTS : "belongs_to"
    DEPARTMENTS ||--o{ MEMBER_DEPARTMENTS : "contains"
    PROFILES ||--o{ DEPARTMENTS : "leads"
    PROFILES ||--o{ USER_PERMISSIONS : "receives"
    PROFILES ||--o{ USER_PERMISSIONS : "grants"
    PERMISSIONS ||--o{ USER_PERMISSIONS : "defines"
    PERMISSION_PRESETS ||--o{ PRESET_PERMISSIONS : "includes"
    PERMISSIONS ||--o{ PRESET_PERMISSIONS : "referenced_by"
    PROFILES ||--o{ AUDIT_LOGS : "acts_in"
    PROFILES ||--o{ AUDIT_LOGS : "targeted_in"
    DEPARTMENTS ||--o{ BOARDS : "groups"
    PROFILES ||--o{ BOARDS : "creates"
    BOARDS ||--o{ COLUMNS : "contains"
    BOARDS ||--o{ TASKS : "contains"
    COLUMNS ||--o{ TASKS : "holds"
    PROFILES ||--o{ TASKS : "creates"
    TASKS ||--o{ TASK_ASSIGNEES : "assigned_to"
    PROFILES ||--o{ TASK_ASSIGNEES : "assigned_user"
    TASKS ||--o{ TASK_DELIVERABLES : "collects"
    PROFILES ||--o{ TASK_DELIVERABLES : "submits"
    TASKS ||--o{ TASK_DEPARTMENTS : "assigned_to_dept"
    DEPARTMENTS ||--o{ TASK_DEPARTMENTS : "assigned_task"
    PROFILES ||--o{ NOTIFICATIONS : "receives_notification"
    PROFILES ||--o{ NOTIFICATIONS : "triggers_notification"
    TASKS ||--o{ NOTIFICATIONS : "notifies_for"
    BOARDS ||--o{ NOTIFICATIONS : "scoped_notification"
    DEPARTMENTS ||--o{ NOTIFICATIONS : "dept_notification"
    TASKS ||--o{ COMMENTS : "has"
    PROFILES ||--o{ COMMENTS : "authors"
    TASKS ||--o{ TASK_EVENTS : "records"
    BOARDS ||--o{ TASK_EVENTS : "scoped_to"
    PROFILES ||--o{ TASK_EVENTS : "performs"
    TASK_EVENTS ||--o{ TASK_EVENTS : "reverts"
    TASKS ||--o{ REMINDERS : "triggers"
    PROFILES ||--o{ REMINDERS : "notified_by"
    PROFILES ||--o{ CLUB_ASSETS : "updates_asset"
    PROFILES ||--o{ LOGIN_GALLERY_ITEMS : "updates_gallery"
```

> **Ghi chú:** Bảng kỹ thuật `schema_migrations (version PK, applied_at)` quản lý trạng thái chạy lại migration và không nằm trong **23 bảng miền nghiệp vụ** (`24` bảng `public`). `login_attempts` cố ý không gắn FK tới `profiles` vì phải ghi cả các lần thử với MSSV không tồn tại.

---

## 3. Từ điển dữ liệu chi tiết

### 3.1 `profiles` (Mutable)
Lưu danh tính nội bộ, trạng thái hoạt động, cờ admin và tùy chọn ngôn ngữ email nhắc.

| Cột | Kiểu | Null | Mặc định | Ràng buộc / Ghi chú |
|---|---|---|---|---|
| `id` | `uuid` | NO | `gen_random_uuid()` | `PRIMARY KEY` |
| `student_id` | `text` | NO | — | `UNIQUE` (`profiles_student_id_uq`), bất biến sau khi tạo |
| `email` | `text` | NO | — | Unique không phân biệt hoa thường qua `profiles_email_lower_uq` |
| `full_name` | `text` | NO | — | Hiển thị ở board/task/comment |
| `password_hash` | `text` | YES | `NULL` | Hash `scrypt$N$r$p$salt$hash`; không bao giờ xuất ra API/log |
| `must_change_password` | `boolean` | NO | `false` | Bật `true` khi mới tạo hoặc được Admin đặt lại mật khẩu |
| `avatar_data` | `bytea` | YES | `NULL` | Ảnh đại diện nhị phân PNG/JPEG/WEBP (`<= 262.144 byte`) |
| `avatar_mime` | `text` | YES | `NULL` | `'image/png' \| 'image/jpeg' \| 'image/webp'` (khớp cặp với `avatar_data`) |
| `avatar_updated_at` | `timestamptz` | YES | `NULL` | Mốc cập nhật ảnh để sinh cache-bust `avatarUrl` |
| `is_admin` | `boolean` | NO | `false` | Toàn quyền + quản trị quyền/admin |
| `is_active` | `boolean` | NO | `true` | `false` = đã rời CLB (`"(đã rời)"`) |
| `left_at` | `timestamptz` | YES | `NULL` | Mốc đánh dấu rời CLB |
| `purged_at` | `timestamptz` | YES | `NULL` | Mốc xóa vĩnh viễn/ẩn danh PII khỏi Archive (`CHECK (purged_at IS NULL OR is_active = false)`) |
| `locale` | `text` | NO | `'vi'` | `CHECK (locale IN ('vi', 'en'))` |
| `created_at` | `timestamptz` | NO | `now()` | UTC |
| `updated_at` | `timestamptz` | NO | `now()` | Tự cập nhật bởi `set_updated_at` |

### 3.2 `sessions` (Mutable)
Phiên đăng nhập phía máy chủ dùng opaque token hash; kiểm tra `profiles.is_active` và quyền từ DB mỗi request.

| Cột | Kiểu | Null | Mặc định | Ràng buộc / Ghi chú |
|---|---|---|---|---|
| `id` | `uuid` | NO | `gen_random_uuid()` | `PRIMARY KEY` |
| `user_id` | `uuid` | NO | — | `FK -> profiles(id) ON DELETE RESTRICT` |
| `token_hash` | `text` | NO | — | `UNIQUE` (`sessions_token_hash_uq`), hash của opaque session token |
| `remember_me` | `boolean` | NO | `false` | `false` = TTL 24h; `true` = TTL trượt 30 ngày |
| `expires_at` | `timestamptz` | NO | — | Hạn tối đa của phiên trên server |
| `last_seen_at` | `timestamptz` | NO | `now()` | Cập nhật khi dùng phiên (hỗ trợ gia hạn trượt) |
| `revoked_at` | `timestamptz` | YES | `NULL` | Mốc đăng xuất / thu hồi phiên |
| `created_at` | `timestamptz` | NO | `now()` | UTC |
| `updated_at` | `timestamptz` | NO | `now()` | Tự cập nhật bởi `set_updated_at` |

### 3.3 `login_attempts` (Append log)
Ghi nhật ký đăng nhập phục vụ giới hạn tốc độ theo IP và rà soát bất thường.

| Cột | Kiểu | Null | Mặc định | Ràng buộc / Ghi chú |
|---|---|---|---|---|
| `id` | `uuid` | NO | `gen_random_uuid()` | `PRIMARY KEY` |
| `student_id` | `text` | NO | — | MSSV được nhập (kể cả không tồn tại; không tạo FK) |
| `ip` | `text` | NO | — | Địa chỉ IP nguồn |
| `success` | `boolean` | NO | — | Kết quả xác thực |
| `created_at` | `timestamptz` | NO | `now()` | UTC |

### 3.4 `app_settings` (Mutable)
Cấu hình toàn hệ thống (ví dụ mốc nhắc deadline `'reminders'`).

| Cột | Kiểu | Null | Mặc định | Ràng buộc / Ghi chú |
|---|---|---|---|---|
| `key` | `text` | NO | — | `PRIMARY KEY` |
| `value` | `jsonb` | NO | — | Payload cấu hình JSON |
| `updated_by` | `uuid` | YES | `NULL` | `FK -> profiles(id) ON DELETE RESTRICT` |
| `created_at` | `timestamptz` | NO | `now()` | UTC |
| `updated_at` | `timestamptz` | NO | `now()` | Tự cập nhật bởi `set_updated_at` |

### 3.4a `club_assets` (Mutable)
Lưu tài sản nhận diện CLB dạng nhị phân an toàn (ví dụ key `'club_logo'`), tối đa `256 KB`.

| Cột | Kiểu | Null | Mặc định | Ràng buộc / Ghi chú |
|---|---|---|---|---|
| `key` | `text` | NO | — | `PRIMARY KEY` (vd. `'club_logo'`) |
| `mime_type` | `text` | NO | — | `CHECK (mime_type IN ('image/png', 'image/jpeg', 'image/webp'))` |
| `data` | `bytea` | NO | — | `CHECK (octet_length(data) BETWEEN 1 AND 262144)` |
| `updated_by` | `uuid` | YES | `NULL` | `FK -> profiles(id) ON DELETE RESTRICT` |
| `created_at` | `timestamptz` | NO | `now()` | UTC |
| `updated_at` | `timestamptz` | NO | `now()` | Tự cập nhật bởi `set_updated_at` |

### 3.4b `login_gallery_items` (Mutable)
Lưu các khung ảnh Polaroid hiển thị trên Desktop trang `/login` (`CR-07`), tối đa `512 KB`/ảnh và tối đa `12` khung (kiểm soát ở tầng ứng dụng với transaction lock).

| Cột | Kiểu | Null | Mặc định | Ràng buộc / Ghi chú |
|---|---|---|---|---|
| `id` | `uuid` | NO | `gen_random_uuid()` | `PRIMARY KEY` |
| `title` | `text` | NO | — | `CHECK (char_length(btrim(title)) BETWEEN 1 AND 80)` |
| `caption` | `text` | YES | `NULL` | `CHECK (caption IS NULL OR char_length(caption) <= 2000)` (`CR-15`) |
| `post_url` | `text` | YES | `NULL` | `CHECK (post_url IS NULL OR (char_length(post_url) BETWEEN 8 AND 2048 AND post_url ~ '^https?://[^[:space:][:cntrl:]]+$'))` (`CR-15`) |
| `mime_type` | `text` | NO | — | `CHECK (mime_type IN ('image/png', 'image/jpeg', 'image/webp'))` |
| `data` | `bytea` | NO | — | `CHECK (octet_length(data) BETWEEN 1 AND 524288)` |
| `order_index` | `integer` | NO | — | `CHECK (order_index >= 0)` |
| `updated_by` | `uuid` | YES | `NULL` | `FK -> profiles(id) ON DELETE SET NULL` |
| `created_at` | `timestamptz` | NO | `now()` | UTC |
| `updated_at` | `timestamptz` | NO | `now()` | Tự cập nhật bởi `set_updated_at` |

### 3.5 `departments` (Mutable)
Danh sách ban trong CLB kèm tùy chọn **Trưởng ban** (`lead_user_id`, `CR-09`; chỉ dùng tổ chức thành viên, nhóm board và nhận thông báo nhận việc/sản phẩm, không tự động cấp quyền hệ thống).

| Cột | Kiểu | Null | Mặc định | Ràng buộc / Ghi chú |
|---|---|---|---|---|
| `id` | `uuid` | NO | `gen_random_uuid()` | `PRIMARY KEY` |
| `name` | `text` | NO | — | `UNIQUE` (`departments_name_uq`) |
| `lead_user_id` | `uuid` | YES | `NULL` | `FK -> profiles(id) ON DELETE SET NULL` (`CR-09`) |
| `created_at` | `timestamptz` | NO | `now()` | UTC |
| `updated_at` | `timestamptz` | NO | `now()` | Tự cập nhật bởi `set_updated_at` |

### 3.6 `member_departments` (Junction)
Liên kết nhiều-nhiều giữa thành viên và ban.

| Cột | Kiểu | Null | Mặc định | Ràng buộc / Ghi chú |
|---|---|---|---|---|
| `user_id` | `uuid` | NO | — | `PK`, `FK -> profiles(id) ON DELETE RESTRICT` |
| `department_id` | `uuid` | NO | — | `PK`, `FK -> departments(id) ON DELETE RESTRICT` |
| `created_at` | `timestamptz` | NO | `now()` | UTC |

### 3.7 `permissions` (Catalog, Mutable via seed/migrations)
Danh mục 18 quyền chuẩn làm một nguồn sự thật ở tầng dữ liệu.

| Cột | Kiểu | Null | Mặc định | Ràng buộc / Ghi chú |
|---|---|---|---|---|
| `code` | `text` | NO | — | `PRIMARY KEY` |
| `group_name` | `text` | NO | — | Nhóm quyền (`members`, `departments`, `boards`, `tasks`, `comments`, `system`) |
| `description` | `text` | NO | — | Mô tả nghiệp vụ |
| `scopable` | `boolean` | NO | `false` | Giữ cho mở rộng giai đoạn 2 |
| `created_at` | `timestamptz` | NO | `now()` | UTC |
| `updated_at` | `timestamptz` | NO | `now()` | Tự cập nhật bởi `set_updated_at` |

### 3.8 `user_permissions` (Grant junction)
Quyền đang cấp cho từng tài khoản (toàn CLB, không hết hạn cho tới khi admin thu hồi).

| Cột | Kiểu | Null | Mặc định | Ràng buộc / Ghi chú |
|---|---|---|---|---|
| `user_id` | `uuid` | NO | — | `PK`, `FK -> profiles(id) ON DELETE RESTRICT` |
| `permission_code` | `text` | NO | — | `PK`, `FK -> permissions(code) ON DELETE RESTRICT` |
| `granted_by` | `uuid` | YES | `NULL` | `FK -> profiles(id) ON DELETE RESTRICT` |
| `granted_at` | `timestamptz` | NO | `now()` | Thời điểm cấp quyền |
| `created_at` | `timestamptz` | NO | `now()` | UTC |

### 3.9 `permission_presets` (Mutable)
Các mẫu quyền gợi ý (`basic_member`, `department_lead`, `hr_manager`).

| Cột | Kiểu | Null | Mặc định | Ràng buộc / Ghi chú |
|---|---|---|---|---|
| `id` | `uuid` | NO | `gen_random_uuid()` | `PRIMARY KEY` |
| `code` | `text` | NO | — | `UNIQUE` (`permission_presets_code_uq`) |
| `name` | `text` | NO | — | Tên hiển thị mẫu quyền |
| `description` | `text` | YES | `NULL` | Mô tả tùy chọn |
| `created_at` | `timestamptz` | NO | `now()` | UTC |
| `updated_at` | `timestamptz` | NO | `now()` | Tự cập nhật bởi `set_updated_at` |

### 3.10 `preset_permissions` (Junction)
Ánh xạ quyền thuộc từng mẫu quyền.

| Cột | Kiểu | Null | Mặc định | Ràng buộc / Ghi chú |
|---|---|---|---|---|
| `preset_id` | `uuid` | NO | — | `PK`, `FK -> permission_presets(id) ON DELETE CASCADE` |
| `permission_code` | `text` | NO | — | `PK`, `FK -> permissions(code) ON DELETE RESTRICT` |
| `created_at` | `timestamptz` | NO | `now()` | UTC |

### 3.11 `audit_logs` (Append-only)
Nhật ký thao tác quản trị (cấp/thu hồi quyền, áp mẫu, bật/tắt admin, quản lý thành viên/ban, cấu hình nhắc). Bị khóa `UPDATE`/`DELETE` bởi trigger.

| Cột | Kiểu | Null | Mặc định | Ràng buộc / Ghi chú |
|---|---|---|---|---|
| `id` | `uuid` | NO | `gen_random_uuid()` | `PRIMARY KEY` |
| `actor_id` | `uuid` | NO | — | `FK -> profiles(id) ON DELETE RESTRICT` |
| `action` | `text` | NO | — | Mã hành động quản trị |
| `target_user_id` | `uuid` | YES | `NULL` | `FK -> profiles(id) ON DELETE RESTRICT` |
| `detail` | `jsonb` | NO | `'{}'::jsonb` | Chi tiết thay đổi (không lưu MSSV/email raw) |
| `created_at` | `timestamptz` | NO | `now()` | UTC |

### 3.12 `boards` (Mutable)
Bảng công việc kiểu Trello; thuộc tối đa 1 ban hoặc chung CLB (`department_id IS NULL`).

| Cột | Kiểu | Null | Mặc định | Ràng buộc / Ghi chú |
|---|---|---|---|---|
| `id` | `uuid` | NO | `gen_random_uuid()` | `PRIMARY KEY` |
| `name` | `text` | NO | — | Tên board |
| `department_id` | `uuid` | YES | `NULL` | `FK -> departments(id) ON DELETE RESTRICT` (`WQ-02`) |
| `created_by` | `uuid` | NO | — | `FK -> profiles(id) ON DELETE RESTRICT` |
| `archived_at` | `timestamptz` | YES | `NULL` | Lưu trữ board thay vì xóa cứng |
| `purged_at` | `timestamptz` | YES | `NULL` | Mốc xóa vĩnh viễn khỏi Archive (`CHECK (purged_at IS NULL OR archived_at IS NOT NULL)`) |
| `created_at` | `timestamptz` | NO | `now()` | UTC |
| `updated_at` | `timestamptz` | NO | `now()` | Tự cập nhật bởi `set_updated_at` |

### 3.13 `columns` (Mutable)
Các cột trên một board (ví dụ `Todo`, `Doing`, `Review`, `Done`).

| Cột | Kiểu | Null | Mặc định | Ràng buộc / Ghi chú |
|---|---|---|---|---|
| `id` | `uuid` | NO | `gen_random_uuid()` | `PRIMARY KEY` |
| `board_id` | `uuid` | NO | — | `FK -> boards(id) ON DELETE CASCADE` |
| `name` | `text` | NO | — | Tên cột |
| `order_index` | `integer` | NO | — | Thứ tự cột trên board (cột cuối là Done) |
| `created_at` | `timestamptz` | NO | `now()` | UTC |
| `updated_at` | `timestamptz` | NO | `now()` | Tự cập nhật bởi `set_updated_at` |

### 3.14 `tasks` (Mutable, Soft-delete)
Thẻ công việc trong board; hỗ trợ priority 1..4, vị trí `numeric`, task ẩn, optimistic locking `version`, xóa mềm `deleted_at`.

| Cột | Kiểu | Null | Mặc định | Ràng buộc / Ghi chú |
|---|---|---|---|---|
| `id` | `uuid` | NO | `gen_random_uuid()` | `PRIMARY KEY` |
| `board_id` | `uuid` | NO | — | `FK -> boards(id) ON DELETE RESTRICT` |
| `column_id` | `uuid` | YES | — | `FK -> columns(id) ON DELETE RESTRICT`; `CHECK (deleted_at IS NOT NULL OR column_id IS NOT NULL)` |
| `title` | `text` | NO | — | Tiêu đề task (không đưa vào email nhắc nếu `is_hidden = true`) |
| `description` | `text` | YES | `NULL` | Mô tả chi tiết |
| `start_at` | `timestamptz` | NO | `now()` | Ngày bắt đầu trên Tiến độ & Lịch (`CR-09`, bắt buộc từ `CR-14`, `CHECK (start_at <= due_at)`) |
| `due_at` | `timestamptz` | NO | `now()` | Mốc hạn công việc (`WQ-12`, bắt buộc từ `CR-14`) |
| `is_completed` | `boolean` | NO | `false` | Đánh dấu hoàn thành độc lập với cột Kanban (`CR-09`) |
| `completed_at` | `timestamptz` | YES | `NULL` | Thời điểm đánh dấu hoàn thành (`CR-09`) |
| `priority` | `smallint` | NO | `2` | `CHECK (priority BETWEEN 1 AND 4)` (giữ tương thích ngược) |
| `position` | `numeric` | NO | — | Vị trí sắp xếp liên tục trong cột |
| `is_hidden` | `boolean` | NO | `false` | Chỉ người tạo, người được giao và admin được xem |
| `version` | `integer` | NO | `1` | `CHECK (version >= 1)`, chống ghi đè đồng thời |
| `deleted_at` | `timestamptz` | YES | `NULL` | Xóa mềm đưa vào Kho lưu trữ Archive |
| `purged_at` | `timestamptz` | YES | `NULL` | Mốc xóa vĩnh viễn khỏi Archive (`CHECK (purged_at IS NULL OR deleted_at IS NOT NULL)`) |
| `created_by` | `uuid` | NO | — | `FK -> profiles(id) ON DELETE RESTRICT` |
| `created_at` | `timestamptz` | NO | `now()` | UTC |
| `updated_at` | `timestamptz` | NO | `now()` | Tự cập nhật bởi `set_updated_at` |

### 3.15 `task_assignees` (Junction)
Danh sách thành viên được giao cho một task và trạng thái xác nhận **Đã nhận task** (`accepted_at`, `CR-09`).

| Cột | Kiểu | Null | Mặc định | Ràng buộc / Ghi chú |
|---|---|---|---|---|
| `task_id` | `uuid` | NO | — | `PK`, `FK -> tasks(id) ON DELETE CASCADE` |
| `user_id` | `uuid` | NO | — | `PK`, `FK -> profiles(id) ON DELETE RESTRICT` |
| `accepted_at` | `timestamptz` | YES | `NULL` | Thời điểm thành viên tick "Đã nhận task" (`CR-09`) |
| `created_at` | `timestamptz` | NO | `now()` | UTC |

### 3.15a `task_departments` (Junction, `CR-03`)
Danh sách ban được giao cho một task. Thành viên đang hoạt động thuộc bất kỳ ban nào trong bảng này được xem và thao tác task tương đương thành viên được giao trực tiếp (`taskVisibilityPolicy`, `canEditTask`, `/me/tasks`).

| Cột | Kiểu | Null | Mặc định | Ràng buộc / Ghi chú |
|---|---|---|---|---|
| `task_id` | `uuid` | NO | — | `PK`, `FK -> tasks(id) ON DELETE CASCADE` |
| `department_id` | `uuid` | NO | — | `PK`, `FK -> departments(id) ON DELETE RESTRICT` |
| `created_at` | `timestamptz` | NO | `now()` | UTC |

### 3.15b `notifications` (Mutable read tracking, `CR-03`, `CR-09`)
Thông báo in-app cho thành viên khi được giao việc theo Ban (`task.department_assigned`) hoặc trực tiếp (`task.assigned`), và cho Trưởng ban + người tạo khi thành viên nhận việc (`task.accepted`) hoặc nộp link sản phẩm (`task.deliverable_submitted`). Tuân thủ `WQ-27`: khi `is_hidden_task = true`, `payload.taskTitle` luôn là `null`, không bao giờ kèm URL/tên sản phẩm ẩn, và chỉ trả về cho người còn quyền xem `taskVisibilityPolicy`.

| Cột | Kiểu | Null | Mặc định | Ràng buộc / Ghi chú |
|---|---|---|---|---|
| `id` | `uuid` | NO | `gen_random_uuid()` | `PRIMARY KEY` |
| `user_id` | `uuid` | NO | — | `FK -> profiles(id) ON DELETE RESTRICT` (người nhận) |
| `type` | `text` | NO | — | `CHECK (type IN ('task.department_assigned', 'task.assigned', 'task.accepted', 'task.deliverable_submitted'))` |
| `task_id` | `uuid` | NO | — | `FK -> tasks(id) ON DELETE CASCADE` |
| `board_id` | `uuid` | NO | — | `FK -> boards(id) ON DELETE CASCADE` |
| `department_id` | `uuid` | YES | `NULL` | `FK -> departments(id) ON DELETE SET NULL` |
| `actor_id` | `uuid` | NO | — | `FK -> profiles(id) ON DELETE RESTRICT` (người thực hiện) |
| `is_hidden_task` | `boolean` | NO | `false` | Cờ task ẩn phục vụ che tiêu đề theo `WQ-27` |
| `payload` | `jsonb` | NO | `'{}'::jsonb` | `{ taskTitle: string \| null, boardName: string, departmentName: string \| null }` (`taskTitle = null` khi ẩn, không PII) |
| `read_at` | `timestamptz` | YES | `NULL` | Mốc đánh dấu đã đọc (`NULL` = chưa đọc) |
| `created_at` | `timestamptz` | NO | `now()` | UTC |

### 3.15c `task_deliverables` (Create/Delete, `CR-09`)
Danh sách đường link sản phẩm bàn giao gắn với công việc (tối đa `30` link/task ở tầng ứng dụng).

| Cột | Kiểu | Null | Mặc định | Ràng buộc / Ghi chú |
|---|---|---|---|---|
| `id` | `uuid` | NO | `gen_random_uuid()` | `PRIMARY KEY` |
| `task_id` | `uuid` | NO | — | `FK -> tasks(id) ON DELETE CASCADE` |
| `title` | `text` | NO | — | `CHECK (char_length(btrim(title)) BETWEEN 1 AND 160)` |
| `url` | `text` | NO | — | `CHECK (char_length(url) BETWEEN 8 AND 2048 AND url ~* '^https?://')` |
| `submitted_by` | `uuid` | NO | — | `FK -> profiles(id) ON DELETE RESTRICT` |
| `created_at` | `timestamptz` | NO | `now()` | UTC |

### 3.16 `comments` (Create/Delete)
Bình luận trong task (không chỉnh sửa, không hoàn tác trong MVP).

| Cột | Kiểu | Null | Mặc định | Ràng buộc / Ghi chú |
|---|---|---|---|---|
| `id` | `uuid` | NO | `gen_random_uuid()` | `PRIMARY KEY` |
| `task_id` | `uuid` | NO | — | `FK -> tasks(id) ON DELETE CASCADE` |
| `user_id` | `uuid` | NO | — | `FK -> profiles(id) ON DELETE RESTRICT` |
| `body` | `text` | NO | — | Nội dung bình luận |
| `created_at` | `timestamptz` | NO | `now()` | UTC |

### 3.17 `task_events` (Append-only)
Nhật ký sự kiện cấp task (`task.created`, `task.updated`, `task.moved`, `task.assignees_changed`, `task.hidden_changed`, `task.deleted`, `task.restored`, `task.accepted`, `task.deliverable_added`, `task.deliverable_removed`, `comment.added`, `comment.deleted`). Bị khóa `UPDATE`/`DELETE` bởi trigger.

| Cột | Kiểu | Null | Mặc định | Ràng buộc / Ghi chú |
|---|---|---|---|---|
| `id` | `uuid` | NO | `gen_random_uuid()` | `PRIMARY KEY` |
| `task_id` | `uuid` | NO | — | `FK -> tasks(id) ON DELETE RESTRICT` |
| `board_id` | `uuid` | NO | — | `FK -> boards(id) ON DELETE RESTRICT` |
| `actor_id` | `uuid` | NO | — | `FK -> profiles(id) ON DELETE RESTRICT` |
| `type` | `text` | NO | — | Loại sự kiện mở rộng được theo Command Registry |
| `changes` | `jsonb` | NO | `'{}'::jsonb` | Trạng thái trước/sau bằng ID/giá trị miền (không chứa tên/MSSV/email) |
| `reverts_event_id` | `uuid` | YES | `NULL` | `FK -> task_events(id) ON DELETE RESTRICT` |
| `forced` | `boolean` | NO | `false` | `true` khi ghi đè xung đột hoàn tác |
| `created_at` | `timestamptz` | NO | `now()` | UTC |

### 3.18 `reminders` (Idempotent ledger)
Sổ cái chống gửi trùng email nhắc deadline; `kind` là `text` tự do để admin thay đổi mốc trong `app_settings` mà không cần sửa enum CSDL.

| Cột | Kiểu | Null | Mặc định | Ràng buộc / Ghi chú |
|---|---|---|---|---|
| `id` | `uuid` | NO | `gen_random_uuid()` | `PRIMARY KEY` |
| `task_id` | `uuid` | NO | — | `FK -> tasks(id) ON DELETE CASCADE` |
| `user_id` | `uuid` | NO | — | `FK -> profiles(id) ON DELETE RESTRICT` |
| `kind` | `text` | NO | — | Ví dụ `'d2'`, `'d1'`, `'overdue'` |
| `sent_at` | `timestamptz` | NO | `now()` | Thời điểm gửi email thành công |
| `created_at` | `timestamptz` | NO | `now()` | UTC |

---

## 4. Ràng buộc duy nhất, khóa ngoại & chỉ mục

### 4.1 Ràng buộc duy nhất & kiểm tra giá trị
- `profiles_student_id_uq`: `UNIQUE (student_id)` trên `profiles`.
- `profiles_email_lower_uq`: `UNIQUE INDEX (lower(email))` trên `profiles`.
- `profiles_locale_chk`: `CHECK (locale IN ('vi', 'en'))` trên `profiles`.
- `sessions_token_hash_uq`: `UNIQUE (token_hash)` trên `sessions`.
- `departments_name_uq`: `UNIQUE (name)` trên `departments`.
- `departments_name_lower_uq`: `UNIQUE INDEX (lower(btrim(name)))` trên `departments` (chống trùng tên khác hoa/thường hoặc khoảng trắng đầu/cuối).
- `permission_presets_code_uq`: `UNIQUE (code)` trên `permission_presets`.
- `tasks_priority_chk`: `CHECK (priority BETWEEN 1 AND 4)` trên `tasks`.
- `tasks_start_before_due_chk`: `CHECK (start_at <= due_at)` trên `tasks` (`CR-09`, siết bắt buộc ở `CR-14`).
- `tasks_version_chk`: `CHECK (version >= 1)` trên `tasks`.
- `tasks_active_column_not_null_chk`: `CHECK (deleted_at IS NOT NULL OR column_id IS NOT NULL)` trên `tasks`.
- `task_deliverables_title_chk`: `CHECK (char_length(btrim(title)) BETWEEN 1 AND 160)` trên `task_deliverables`.
- `task_deliverables_url_chk`: `CHECK (char_length(url) BETWEEN 8 AND 2048 AND url ~* '^https?://')` trên `task_deliverables`.
- `profiles_purged_requires_inactive_chk`: `CHECK (purged_at IS NULL OR is_active = false)` trên `profiles`.
- `boards_purged_requires_archived_chk`: `CHECK (purged_at IS NULL OR archived_at IS NOT NULL)` trên `boards`.
- `tasks_purged_requires_deleted_chk`: `CHECK (purged_at IS NULL OR deleted_at IS NOT NULL)` trên `tasks`.
- `reminders_task_user_kind_uq`: `UNIQUE (task_id, user_id, kind)` trên `reminders`.
- `notifications_type_chk`: `CHECK (type IN ('task.department_assigned', 'task.assigned', 'task.accepted', 'task.deliverable_submitted'))` trên `notifications`.
- Khóa chính kép: `member_departments (user_id, department_id)`, `user_permissions (user_id, permission_code)`, `preset_permissions (preset_id, permission_code)`, `task_assignees (task_id, user_id)`, `task_departments (task_id, department_id)`.

### 4.2 Hành vi xóa khóa ngoại (`ON DELETE`)
| Cha -> Con | Cột FK | Hành vi | Lý do |
|---|---|---|---|
| `profiles -> *` | Mọi bảng | `RESTRICT` | Bảo toàn lịch sử thành viên cũ, không xóa cascade |
| `profiles -> departments` | `lead_user_id` | `SET NULL` | Cho phép gỡ/xóa vật lý hồ sơ chưa có lịch sử mà không chặn quản trị ban |
| `profiles -> login_gallery_items` | `updated_by` | `SET NULL` | Cho phép xóa vật lý tài khoản chưa phát sinh lịch sử mà không giữ khóa ngoại ở gallery |
| `departments -> member_departments, boards, task_departments` | `department_id` | `RESTRICT` | Hỗ trợ kiểm tra xung đột `409` khi xóa ban còn dữ liệu (`WQ-10`) |
| `departments -> notifications` | `department_id` | `SET NULL` | Giữ thông báo khi ban không còn tham chiếu và bị xóa |
| `permissions -> user_permissions, preset_permissions` | `permission_code` | `RESTRICT` | Không xóa quyền đang được tham chiếu |
| `permission_presets -> preset_permissions` | `preset_id` | `CASCADE` | Xóa mapping khi xóa mẫu quyền |
| `boards -> columns, notifications` | `board_id` | `CASCADE` | Cột và thông báo phụ thuộc vòng đời bản ghi board |
| `boards -> tasks, task_events` | `board_id` | `RESTRICT` | Bảo toàn lịch sử task |
| `columns -> tasks` | `column_id` | `RESTRICT` | Hỗ trợ chặn xóa cột còn task (`409`, `WQ-05`) |
| `tasks -> task_assignees, task_departments, task_deliverables, comments, reminders, notifications` | `task_id` | `CASCADE` | Dữ liệu phụ thuộc trực tiếp vào vòng đời bản ghi task |
| `tasks -> task_events` | `task_id` | `RESTRICT` | Giữ nguyên dấu vết lịch sử task |
| `task_events -> task_events` | `reverts_event_id` | `RESTRICT` | Bảo toàn chuỗi sự kiện hoàn tác |

### 4.3 Chỉ mục hiệu năng
- `departments_lead_user_id_idx`: `ON departments (lead_user_id) WHERE lead_user_id IS NOT NULL`
- `tasks_board_column_position_active_idx`: `ON tasks (board_id, column_id, position) WHERE deleted_at IS NULL`
- `tasks_start_due_active_idx`: `ON tasks (start_at, due_at) WHERE deleted_at IS NULL AND purged_at IS NULL`
- `tasks_due_at_active_idx`: `ON tasks (due_at) WHERE deleted_at IS NULL`
- `task_deliverables_task_created_idx`: `ON task_deliverables (task_id, created_at DESC, id DESC)`
- `task_deliverables_submitted_by_idx`: `ON task_deliverables (submitted_by)`
- `tasks_board_deleted_at_idx`: `ON tasks (board_id, deleted_at DESC) WHERE deleted_at IS NOT NULL`
- `tasks_archive_deleted_at_idx`: `ON tasks (deleted_at DESC, id DESC) WHERE deleted_at IS NOT NULL AND purged_at IS NULL`
- `boards_archive_archived_at_idx`: `ON boards (archived_at DESC, id DESC) WHERE archived_at IS NOT NULL AND purged_at IS NULL`
- `profiles_archive_left_at_idx`: `ON profiles (left_at DESC NULLS LAST, id DESC) WHERE is_active = false AND purged_at IS NULL`
- `tasks_created_by_idx`: `ON tasks (created_by)`
- `task_assignees_user_id_idx`: `ON task_assignees (user_id)`
- `task_departments_department_id_idx`: `ON task_departments (department_id)`
- `notifications_user_created_idx`: `ON notifications (user_id, created_at DESC, id DESC)`
- `notifications_user_unread_idx`: `ON notifications (user_id, created_at DESC) WHERE read_at IS NULL`
- `notifications_task_id_idx`: `ON notifications (task_id)`
- `notifications_actor_id_idx`: `ON notifications (actor_id)`
- `comments_task_id_created_at_idx`: `ON comments (task_id, created_at)`
- `task_events_task_id_created_at_idx`: `ON task_events (task_id, created_at DESC)`
- `task_events_reverts_event_id_idx`: `ON task_events (reverts_event_id) WHERE reverts_event_id IS NOT NULL`
- `audit_logs_created_at_idx`: `ON audit_logs (created_at DESC)`
- `audit_logs_target_user_id_created_at_idx`: `ON audit_logs (target_user_id, created_at DESC) WHERE target_user_id IS NOT NULL`
- `login_attempts_ip_created_at_idx`: `ON login_attempts (ip, created_at DESC)`
- `sessions_user_id_idx`: `ON sessions (user_id)`
- `sessions_expires_at_idx`: `ON sessions (expires_at)`
- `member_departments_department_id_idx`: `ON member_departments (department_id)`
- `user_permissions_permission_code_idx`: `ON user_permissions (permission_code)`
- `boards_department_id_idx`: `ON boards (department_id) WHERE department_id IS NOT NULL`
- `columns_board_id_order_index_idx`: `ON columns (board_id, order_index)`
- `idx_login_gallery_items_order`: `ON login_gallery_items (order_index, id)`

---

## 5. Triggers CSDL

| Trigger | Bảng & Thời điểm | Hàm & Cơ chế | Hint / Mục đích |
|---|---|---|---|
| `prevent_last_active_admin_update` | `profiles` (`AFTER UPDATE REFERENCING OLD TABLE AS old_rows NEW TABLE AS new_rows FOR EACH STATEMENT`) | Nếu có admin hoạt động bị hạ quyền/khóa, khóa `pg_advisory_xact_lock(hashtext('beam_active_admin_guard'))` và kiểm tra `EXISTS (SELECT 1 FROM profiles WHERE is_admin AND is_active)` | `HINT = 'LAST_ACTIVE_ADMIN'` — chống gỡ/khóa admin cuối kể cả lệnh cập nhật nhiều dòng & cạnh tranh đồng thời |
| `prevent_last_active_admin_delete` | `profiles` (`AFTER DELETE REFERENCING OLD TABLE AS old_rows FOR EACH STATEMENT`) | Nếu có admin hoạt động bị xóa, khóa `pg_advisory_xact_lock(hashtext('beam_active_admin_guard'))` và kiểm tra `EXISTS (SELECT 1 FROM profiles WHERE is_admin AND is_active)` | `HINT = 'LAST_ACTIVE_ADMIN'` — chống xóa admin cuối kể cả lệnh xóa nhiều dòng & cạnh tranh đồng thời |
| `prevent_student_id_change` | `profiles` (`BEFORE UPDATE FOR EACH ROW`) | Chặn đổi `student_id` (trừ duy nhất chuyển đổi purge một chiều `OLD.purged_at IS NULL AND NEW.purged_at IS NOT NULL AND NEW.is_active = false`) và chặn xóa `purged_at` | `HINT = 'STUDENT_ID_IMMUTABLE'` / `'ALREADY_PURGED'` |
| `prevent_entity_unpurge` | `boards`, `tasks` (`BEFORE UPDATE FOR EACH ROW`) | Chặn đặt lại `purged_at = NULL` sau khi đối tượng đã bị purge | `HINT = 'ALREADY_PURGED'` — khóa xóa vĩnh viễn một chiều |
| `prevent_append_only_mutation` | `task_events`, `audit_logs` (`BEFORE UPDATE OR DELETE OR TRUNCATE FOR EACH STATEMENT`) | Từ chối mọi thao tác `UPDATE`, `DELETE` hoặc `TRUNCATE` | `HINT = 'APPEND_ONLY_TABLE'` — đảm bảo nhật ký chỉ ghi thêm (`Q36`, `D35`) |
| `set_updated_at` | `profiles`, `sessions`, `app_settings`, `club_assets`, `login_gallery_items`, `departments`, `permissions`, `permission_presets`, `boards`, `columns`, `tasks` (`BEFORE UPDATE FOR EACH ROW`) | Gán `NEW.updated_at := now()` | Đồng bộ thời điểm cập nhật UTC |
| `tasks_normalize_dates_bi_trg` | `tasks` (`BEFORE INSERT FOR EACH ROW`) | Hàm `normalize_task_dates_before_insert()` tự điền `start_at` / `due_at` từ `created_at` / `now()` khi bị truyền `NULL` lúc `INSERT` (không chạy khi `UPDATE`) | Giữ an toàn tương thích `INSERT` trong khi ép `NOT NULL` & `start_at <= due_at` |
