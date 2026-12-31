# Damascus Airport AS Program — Complete System Documentation (English)

**Project Name:** Damascus Airport AS Program (`Damascus Airport AS`)  
**Repository:** `spario89-tech/damascus-airport-as` (Branch: `main`)  
**Live Deployment (GitHub Pages):** https://spario89-tech.github.io/damascus-airport-as/  
**Backend Platform (Supabase):** Project `damascus-airport-as` (`bfelzfsvfdqyxhawprkm`)  
**Current Web / PWA Release:** `v26` (Service Worker cache `damascus-airport-as-v26`, commit `07ecf5a`)  
**Current Android APK Release:** `v1.0.1` (`versionCode: 2`, App ID `com.damascusairport.as`)  
**Document Date:** December 31, 2026


> **Languages & Downloads:** [العربية (README.ar.md)](./README.ar.md) · [English PDF](./docs/Damascus-Airport-AS-Documentation-EN.pdf) · [English Word (.docx)](./docs/Damascus-Airport-AS-Documentation-EN.docx) · [Arabic PDF](./docs/Damascus-Airport-AS-Documentation-AR.pdf) · [Arabic Word (.docx)](./docs/Damascus-Airport-AS-Documentation-AR.docx)

---

## 1. Executive Summary

**Damascus Airport AS Program** is a field operations, flight gate staffing, fixed-zone attendance, and shift-reporting platform designed for Aviation Security / Inspection operations at **Damascus International Airport (DAM)** with full Arabic RTL support.

The platform serves three synchronized operational roles:
1. **Master Administrator (`master.html`)** — Full roster management, bulk Excel/Word import, category and dynamic shift configuration, permanent QR code generation for fixed zones, daily and on-demand historical reports, consolidated category workflow printouts, Excel/JSON backups (sanitized of all credentials), and system maintenance.
2. **Category Supervisor (`staff.html` — Supervisor Mode / رئيس الفئة)** — Calendar-based pre-shift and live-shift zone scheduling, multi-task 24-hour pinning per employee, Arabic-normalized search, attendance/absence/leave/mission tracking, and collapsible tool drawers that keep the live category roster immediately visible.
3. **Field Employee (`staff.html` — Employee Mode / الموظف)** — Persistent single-code login (`localStorage` + signed JWT), built-in camera QR scanning to start/end repeatable 24-hour fixed-zone tasks with cumulative hour tracking, and flight gate check-in/check-out (recording airline and destination).

The application is engineered as a **zero-framework, offline-first Progressive Web App (PWA)** hosted on GitHub Pages, powered by **Supabase (PostgreSQL + 31 Row Level Security policies + Deno Edge Function JWT authentication)**, and wrapped in **Capacitor 7** as a native Android APK that receives live web updates automatically without requiring reinstallation.

---

## 2. System Architecture

```mermaid
flowchart TD
    subgraph Clients["Client Interfaces"]
        M["master.html (Master Admin Dashboard)"]
        S["staff.html (Staff & Supervisor PWA)"]
        APK["Android APK (Capacitor 7 WebView -> GitHub Pages)"]
    end

    subgraph Edge["Hosting & Offline Layer"]
        GHP["GitHub Pages (Static HTTPS Origin)"]
        SW["sw.js (Service Worker Cache v26)"]
        LS["Browser localStorage (State + Offline Queue + JWT + SHA-256 Offline Hash)"]
    end

    subgraph Backend["Supabase Cloud (bfelzfsvfdqyxhawprkm)"]
        EF["Edge Function: as-login (JWT Issuer)"]
        REST["PostgREST API (Explicit Column Projections Only)"]
        RLS["PostgreSQL RLS Engine (31 Scoped Policies + 3 Security Triggers)"]
        PUB["public Schema (8 Operational Tables)"]
        PRV["private Schema (bcrypt Password Vault)"]
    end

    APK -->|"Loads live HTTPS URL"| GHP
    GHP --> M
    GHP --> S
    M <--> SW
    S <--> SW
    M <--> LS
    S <--> LS
    M -->|"1. POST /functions/v1/as-login"| EF
    S -->|"1. POST /functions/v1/as-login"| EF
    EF -->|"Verifies bcrypt hash"| PRV
    EF -->|"Returns HS256 JWT + Role Claims"| M
    EF -->|"Returns HS256 JWT + Role Claims"| S
    M -->|"2. Authenticated REST + Offline Queue Flush"| REST
    S -->|"2. Authenticated REST + Offline Queue Flush"| REST
    REST --> RLS
    RLS --> PUB
```

### Core Architectural Principles
- **Zero-Framework Reliability:** Pure HTML5, modern CSS (`:root` variables), and vanilla JavaScript single-file portals (`master.html`, `staff.html`). No build pipeline is required to deploy web updates.
- **Offline-First & Race-Safe Sync:** Every write updates `localStorage` immediately, increments a monotonic write epoch (`localWriteEpoch`), and enqueues idempotent cloud operations in `airport_inspection_v2_offline_queue`.
- **Zero-Trust Database Access:** `anon` has **0 privileges** on all tables. Every query uses explicit column projections (**zero `select=*`** across the entire codebase) and executes under role-scoped PostgreSQL RLS policies.
- **Live Over-the-Air Updates for Android:** `capacitor.config.json` points `server.url` to GitHub Pages (`staff.html`), delivering every web release (`v26`+) automatically to installed Android devices.

---

## 3. Repository & File Structure

| Path | Role | Details |
| :--- | :--- | :--- |
| [master.html](./master.html) | Master Control Panel | 5 tabs, collapsible tool drawers, Excel/Word import, permanent QR cards, dynamic shifts, daily/workflow reports, sanitized JSON & 7-sheet RTL Excel backups |
| [staff.html](./staff.html) | Staff & Supervisor Portal | Persistent employee login, numeric keypad login, collapsible supervisor drawers, calendar date picker, QR camera scanner, gates, discreet bottom maintenance footer |
| [sw.js](./sw.js) | Service Worker (`v26`) | Network-first caching for core files, trusted CDNs, and `Cairo` Google Fonts; bypasses live Supabase API traffic |
| [manifest.json](./manifest.json) | PWA Manifest | Arabic RTL metadata, `#054239` institutional theme color, `start_url: ./staff.html`, maskable icons |
| [logo.png](./logo.png) | Institutional Logo | Header emblem, login cards, PWA icon, Android launcher icon, and splash logo |
| [capacitor.config.json](./capacitor.config.json) | Capacitor 7 Config | App ID `com.damascusairport.as`, HTTPS scheme, live GitHub Pages `server.url`, splash screen config |
| [package.json](./package.json) | Build Scripts | `sync:web`, `cap:sync`, `android:build:debug`, `android:build:release` |
| `scripts/sync-web.mjs` | Web Asset Copier | Copies static web files into `www/` before `npx cap sync android` |
| `android/` | Native Android Project | `MainActivity.java` (WebView camera permissions + compact RTL exit dialog), `styles.xml`, Gradle (`minSdk 23`, `targetSdk 35`) |
| `release-apk/Damascus-Airport-AS.apk` | Installable Android APK | Compiled APK (`v1.0.1`, `versionCode 2`) |
| [.github/workflows/build-apk.yml](./.github/workflows/build-apk.yml) | GitHub Actions CI | Automatically builds and uploads `Damascus-Airport-AS-APK` artifact on `ubuntu-latest` (Java 21, Node 22) |

---

## 4. Database Schema (Supabase PostgreSQL)

All 8 operational tables live in the `public` schema with **Row Level Security (`RLS`) enabled**, backed by a segregated `private` schema storing bcrypt credential hashes.

```mermaid
erDiagram
    app_settings {
        text id PK
        text master_password
        int4 next_code
        timestamptz updated_at
    }
    categories {
        uuid id PK
        text name UK
        timestamptz created_at
    }
    shifts {
        uuid id PK
        text name UK
        int4 sort_order
        timestamptz created_at
    }
    zones {
        text id PK
        text name UK
        text qr_code UK
        bool show_in_portal
        timestamptz created_at
    }
    employees {
        text id PK
        text name
        text code UK
        text category
        bool is_supervisor
        text supervisor_category
        text username
        text password
        int4 current_gate
        int8 shift_start
        text current_airline
        text current_destination
        text absence_status
        text absence_date
        text assigned_zone
        text assigned_shift
        text assigned_date
        int8 zone_active_start
        jsonb zone_tasks
        timestamptz updated_at
    }
    gate_logs {
        text id PK
        text emp_id FK
        int4 gate
        text airline
        text destination
        int8 start_time
        int8 end_time
        text log_date
        timestamptz created_at
    }
    zone_logs {
        text id PK
        text emp_id FK
        text zone
        text shift
        int8 start_time
        int8 end_time
        text log_date
        timestamptz created_at
    }
    absence_logs {
        uuid id PK
        text emp_id FK
        text log_date
        text status
        timestamptz created_at
    }

    employees ||--o{ gate_logs : "records"
    employees ||--o{ zone_logs : "records"
    employees ||--o{ absence_logs : "records"
```

### Tables & Indexing Summary

| Table | Purpose | Key Columns & Defaults | Indexes |
| :--- | :--- | :--- | :--- |
| `public.app_settings` | Singleton configuration | `id` (`'main'`), `master_password` (scrubbed `'••••••••'`), `next_code` (`105`) | `app_settings_pkey` |
| `public.categories` | Shift categories | `id` (UUID), `name` (unique) | `categories_pkey`, `categories_name_key` |
| `public.shifts` | Dynamic shift labels | `id` (UUID), `name` (unique — 4 defaults), `sort_order` (`0`) | `shifts_pkey`, `shifts_name_key` |
| `public.zones` | Fixed inspection locations | `id`, `name` (unique), `qr_code` (immutable unique), `show_in_portal` (`false`) | `zones_pkey`, `zones_name_key`, `zones_qr_code_key` |
| `public.employees` | Roster & live status (`267` live rows) | Identity, supervisor scope, active gate/flight, active zone, `zone_tasks` (`jsonb`, default `'[]'`) | `employees_pkey`, `employees_code_key`, `idx_employees_category` |
| `public.gate_logs` | Completed gate shifts | `id`, `emp_id` (FK), `gate`, `airline`, `destination`, `start_time`, `end_time`, `log_date` | `gate_logs_pkey`, `idx_gate_logs_log_date`, `idx_gate_logs_emp_id_log_date` |
| `public.zone_logs` | Completed zone intervals | `id`, `emp_id` (FK), `zone`, `shift`, `start_time`, `end_time`, `log_date` | `zone_logs_pkey`, `idx_zone_logs_log_date`, `idx_zone_logs_emp_id_log_date` |
| `public.absence_logs` | Attendance exceptions | `id` (UUID), `emp_id` (FK), `log_date`, `status` (`غياب`/`إجازة`/`مهمة`) | `absence_logs_pkey`, `absence_logs_emp_id_log_date_key` (unique), `idx_absence_logs_log_date` |

---

## 5. Security Architecture & Compliance (`v26` Hardened)

```mermaid
sequenceDiagram
    participant Client as Web / Android Client
    participant EF as Supabase Edge Function (as-login)
    participant Vault as PostgreSQL (private.* bcrypt vault)
    participant DB as PostgREST + 31 RLS Policies

    Client->>EF: POST /functions/v1/as-login { mode, credentials }
    EF->>Vault: Verify bcrypt hash
    alt Valid
        EF-->>Client: 200 OK { access_token (HS256 JWT), role, emp_id, supervisor_category }
        Client->>DB: Explicit-column REST call with Bearer JWT
        DB-->>Client: Role-scoped rows only (never password columns)
    else Invalid
        EF-->>Client: 401 Unauthorized
    end
```

### Verified Security Posture (0 Critical / 0 High / 0 Medium)
1. **Database Access Control:**
   - `anon` role has **0 table grants** on all 8 `public` tables.
   - **100% RLS coverage** (`tables_without_rls = 0`) with **31 role-scoped policies** for `authenticated` only.
   - **3 Database Triggers:**
     - `trg_sync_app_settings_secret` & `trg_sync_supervisor_secret`: hash passwords into `private.*` via bcrypt and scrub public password columns to `'••••••••'` (`plaintext_master_rows = 0`, `plaintext_emp_rows = 0`).
     - `trg_protect_employee_sensitive_columns`: blocks privilege escalation by preventing non-Master users from altering `is_supervisor`, `supervisor_category`, `code`, or `category`.
2. **Zero `select=*` Exposure:** Every PostgREST query across both `master.html` and `staff.html` uses explicit column lists — neither `master_password` nor `employees.password` is ever requested over the network.
3. **Client-Side Credential & Backup Hygiene (`v26`):**
   - Zero hardcoded demo passwords (`1234` / `123` completely eliminated).
   - Offline Master unlock uses salted **Web Crypto SHA-256** (`airport_master_offline_hash_v1`) set only after an authenticated online session; fresh offline browsers strictly require an online connection.
   - `scrubLocalStorageSecrets()` automatically masks any transient password in `STORAGE_KEY` and `BACKUP_KEY` immediately after `flushOfflineQueue()` finishes.
   - `exportBackupJson()` sanitizes credentials via `scrubSecretsClone()`, and `exportBackupExcel()` omits password columns entirely while neutralizing spreadsheet formula injection (`^[=+@]`).
4. **Frontend XSS & Session Protection:**
   - All dynamic text injected into `innerHTML`, `document.write`, or inline event attributes is escaped with `escapeHtml()`, `escapeAttr()`, or `safeQrJson`.
   - Deleted employees are automatically logged out on their phones on the next sync cycle.
   - Zero `service_role`, private keys, or secret tokens exist anywhere in the repository.

### Role Permission Matrix

| Table | Employee (`emp`) | Supervisor (`sup`) | Master (`master`) |
| :--- | :--- | :--- | :--- |
| `app_settings` | Denied | Denied | `SELECT`, `INSERT`, `UPDATE` |
| `categories`, `shifts`, `zones` | `SELECT` | `SELECT` | Full CRUD |
| `employees` | Own row `SELECT`/`UPDATE` (status fields only) | Category rows `SELECT`/`UPDATE` | Full CRUD |
| `gate_logs`, `zone_logs` | Own rows `SELECT`/`INSERT` | Category rows `SELECT`/`INSERT` | Full CRUD |
| `absence_logs` | Own rows `SELECT` | Category rows Full CRUD | Full CRUD |

---

## 6. Operational Logic & Business Rules

### 6.1 Shift Day Cycle (`08:30 → 08:30 Asia/Damascus`)
- Implemented in [`shiftDayStr`](./master.html#L844-L857): shifts timestamps back by `8.5 hours` (`8.5 * 3600 * 1000` ms) before computing `YYYY-MM-DD` in `Asia/Damascus`.
- Work performed between `00:00` and `08:29` belongs accurately to the previous day's 24-hour shift without midnight splitting.

### 6.2 Three-Category Rotation
- Implemented in [`getScheduledCategoryForShiftDay`](./master.html#L874-L889): anchored on `2026-12-22` = `الفئة الأولى`, `2026-12-23` = `الفئة الثانية`, `2026-12-24` = `الفئة الثالثة` (repeating modulo 3).

### 6.3 Multi-Task 24h Zone Assignments & Dynamic Shifts
- Master admins create/delete custom shifts (`public.shifts`) in `#tab-zones`.
- Supervisors select any date on the calendar (`#supShiftDate`) to pre-schedule or manage tasks.
- Each employee can hold multiple pinned zone tasks per shift day (`employees.zone_tasks`). Tasks stay active/repeatable across the entire 24-hour shift, logging each interval to `zone_logs` and displaying cumulative hours only.
- Fixed-zone QR codes (`DAM_ZONE_*`) are generated once and remain permanently immutable so printed wall plaques never break.

### 6.4 Reporting, Crew Grouping & Backups
- **Daily Report & On-Demand History:** Live polling downloads only active shift dates (`shiftDayStr()` and `todayStr()`). Selecting any historical date fetches that day on demand via `fetchReportDayFromSupabase()` with in-memory caching (`remoteReportCache`).
- **Category Workflow Printout (`printCategoryWorkflowReport`):** Consolidates all employees who worked the **same gate** within a **15-minute window** (`GATE_CREW_WINDOW_MS`) onto one single flight row with combined crew names, earliest `T1`, latest `T2`, side exception boxes (Leaves, Absences, Missions), zone interval details, and total hours.
- **Dual Backup Export (`#tab-settings`):**
  - **JSON Backup (`exportBackupJson`):** Restorable machine-readable snapshot (passwords masked).
  - **Excel Backup (`exportBackupExcel`):** 7-sheet RTL `.xlsx` archive (`الموظفون`, `الفئات`, `النوبات`, `المواقع`, `سجل البوابات`, `سجل المناطق`, `سجل الغياب`) with formula-injection protection and zero passwords.
- **Smart Import (`importWorkbookSmart`):** Imports `.xlsx`, `.xls`, `.csv` (SheetJS) and `.docx` (Mammoth) with Arabic normalization (`أ/إ/آ -> ا`, `ة -> ه`, `ى -> ي`) and duplicate prevention.

---

## 7. Offline-First Sync Engine

1. **Monotonic Epoch Guard (`localWriteEpoch`):** Discards stale remote pulls if a local mutation happened while the network request was in flight.
2. **Idempotent Offline Queue (`airport_inspection_v2_offline_queue`):** Queues mutations offline and drains them sequentially (deletes/metadata → batched employee upserts with 2-phase HTTP 409 code-swap recovery → logs/settings) before pulling remote data.
3. **UI-Preserving Periodic Polling:** Polls every 10 seconds when the tab is visible and queue is empty; skips DOM redraws if an edit/gate modal is open, and never resets open `<details>` collapsible drawers.
4. **Visible Sync Feedback:** `#syncStatusToast` displays offline/pending/error states, while `showAppToast()` delivers non-blocking institutional confirmations.

---

## 8. Design System & UX Polish (`v24–v26`)

- **New Syrian Institutional Palette (`:root` CSS Variables):**
  - Primary Green: `#054239` / Dark Hover `#002623`
  - Institutional Gold Accent: `#B9A779` / Soft Cream `#F3EFE6`
  - Canvas `#F7F4F0` / Cards `#FFFFFF` / Text `#161616` & `#495760`
- **Typography:** Arabic **Cairo** (`display=swap`, cached offline by `sw.js`) with fallback to `Tahoma, Arial, sans-serif`.
- **Collapsible Tool Drawers (`v25`):** Native `<details class="card collapsible-card">` with rotating arrow badges (`▾`) keep tool panels tucked away until needed in Supervisor view (`توزيع المواقع والمهام`, `تسجيل حالة`) and Master tabs (`إضافة واستيراد`, `إضافة موقع جديد`, `إدارة النوبات`, `تغيير كلمة المرور`, `النسخ الاحتياطي`), surfacing tables immediately.
- **Role-Focused Chrome & Ergonomics:** Clean `staff.html` header (sync/maintenance tucked quietly in the bottom footer), `inputmode="numeric"` employee login, `28×28px` chip delete targets, sticky-header `.table-scroll` tables, `try/finally` button loading states, `Escape`/backdrop modal closing, and unified green/gold print templates.

---

## 9. PWA & Android APK (`Capacitor 7`)

- **PWA (`sw.js` `v26` + `manifest.json`):** Pre-caches `./master.html`, `./staff.html`, `./manifest.json`, `./logo.png`; caches trusted CDNs and `Cairo` fonts offline; never caches `supabase.co`.
- **Android APK (`com.damascusairport.as`, `v1.0.1`, `versionCode 2`):**
  - `minSdk 23`, `targetSdk 35`, `android:supportsRtl="true"`, permissions: `INTERNET`, `ACCESS_NETWORK_STATE`, `CAMERA`.
  - `MainActivity.java` grants WebView camera capture (`onPermissionRequest`) for seamless QR scanning and renders a compact RTL institutional exit confirmation card on Back button press (with Splash `windowBackground` fix in `styles.xml`).
  - Automated builds via `.github/workflows/build-apk.yml` produce `Damascus-Airport-AS-APK`.

---

## 10. Deployment & Maintenance Runbook

### Deploying Web Updates (Propagates Automatically to Android APK)
1. Upload the 5 web files from `damascus-airport-as-v26.zip` (`master.html`, `staff.html`, `sw.js`, `manifest.json`, `logo.png`) to the root of `spario89-tech/damascus-airport-as` (`main`).
2. Bump `CACHE_NAME` in `sw.js` on every future web update.
3. GitHub Pages publishes within 1–2 minutes; Android users receive updates automatically on next launch.

### Rebuilding the Android APK (Native Changes Only)
```bash
npm ci
npm run cap:sync
cd android && ./gradlew assembleDebug
cp android/app/build/outputs/apk/debug/app-debug.apk ../release-apk/Damascus-Airport-AS.apk
```

### Routine Operations
- **Cache Reset:** Click **إعادة تشغيل** in `master.html` (or **صيانة** in the quiet footer of `staff.html`) to flush pending offline operations, purge old caches, and reload cleanly.
- **Backups:** Export periodic Excel archives (`تصدير Excel`) for reporting/archival and JSON snapshots (`تصدير JSON`) for full point-in-time restoration.

---

## 11. Complete Version History

| Version / Commit | Key Changes |
| :--- | :--- |
| **`v26` (`07ecf5a`)** | Scrubbed passwords in JSON backup & post-sync `localStorage`; SHA-256 offline Master login; removed all hardcoded demo passwords (`1234`/`123`); eliminated every remaining `select=*` query across both portals. |
| **`v25` (`bc10dea`)** | Added collapsible arrow tool drawers (`<details>`) in Supervisor & Master screens; added 7-sheet RTL `exportBackupExcel()` in Master Settings with formula-injection protection. |
| **`v24` (`7e22df0`)** | Loaded `Cairo` font; added institutional Toast notifications & `try/finally` loading states; cleaned `staff.html` header (moved sync/maintenance to subtle footer) & date picker; fixed sticky table headers, `Escape`/backdrop modals, and unified green/gold print themes. |
| **`v23` (`2428cf2`)** | Added `public.shifts` table + Master dynamic shift CRUD; kept 24h tasks repeatable all shift showing cumulative hours only. |
| **APK `v1.0.1` (`0d4e8ee`)** | Fixed Android Splash theme leak into dialogs and built compact RTL institutional exit card (`MainActivity.java`). |
| **`v22` (`fef9525`)** | Added `employees.zone_tasks` JSONB column, pre-shift calendar scheduling, multi-task pinning, and Arabic-normalized search. |
| **APK `v1.0.0` (`4fa061b`)** | Initial Capacitor 7 Android wrapper, camera QR support, and GitHub Actions APK workflow. |
| **Workflow Fix (`67402a7`)** | Grouped same-gate crew within 15 minutes onto a single flight row in workflow reports. |
| **Design System (`3cba460`)** | Applied New Syrian Institutional pure-CSS design system (`#054239` / `#B9A779` / `#F7F4F0`). |
| **Security & Sync Hardening (`e9f0f33`–`cbec579`)** | `as-login` JWT Edge Function, revoked `anon` (`0` grants), 31 RLS policies, password scrubbing triggers, XSS sanitization, `08:30` shift cycle, on-demand historical reports, and Ghost-Data/race-condition fixes. |
