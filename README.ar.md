# المستند الشامل لمشروع Damascus Airport AS Program (النسخة العربية)

**اسم المشروع:** Damascus Airport AS Program (`Damascus Airport AS`)  
**المستودع (GitHub):** `spario89-tech/damascus-airport-as` (الفرع الرئيسي: `main`)  
**الرابط التشغيلي (GitHub Pages):** https://spario89-tech.github.io/damascus-airport-as/  
**قاعدة البيانات والسحابة (Supabase):** مشروع `damascus-airport-as` (`bfelzfsvfdqyxhawprkm`)  
**إصدار الويب وتطبيق الويب التقدمي (PWA):** `v26` (كاش `damascus-airport-as-v26` — كوميت `07ecf5a`)  
**إصدار تطبيق الأندرويد (APK):** `v1.0.1` (`versionCode: 2` — المعرّف `com.damascusairport.as`)  
**تاريخ التوثيق:** 31 كانون الأول 2026


> **اللغات والتنزيلات:** [English (README.md)](./README.md) · [نسخة عربية PDF](./docs/Damascus-Airport-AS-Documentation-AR.pdf) · [نسخة عربية Word (.docx)](./docs/Damascus-Airport-AS-Documentation-AR.docx) · [نسخة إنكليزية PDF](./docs/Damascus-Airport-AS-Documentation-EN.pdf) · [نسخة إنكليزية Word (.docx)](./docs/Damascus-Airport-AS-Documentation-EN.docx)

---

## 1. الملخص التنفيذي

**Damascus Airport AS Program** هو نظام تشغيلي وميداني متكامل باللغة العربية (`RTL`) مخصص لإدارة عمليات التفتيش وأمن الطيران، وتوزيع الموظفين على البوابات والمواقع الثابتة، وحساب ساعات العمل اليومية والتقارير الميدانية في **مطار دمشق الدولي (DAM)**.

يعمل النظام عبر ثلاثة أدوار متزامنة لحظياً:
1. **لوحة الماستر (`master.html`)** — إدارة كاملة لقائمة الموظفين، استيراد جماعي من ملفات Excel وWord، إدارة الفئات والنوبات الديناميكية، توليد وطباعة بطاقات QR الدائمة للمواقع الثابتة، استعراض وطباعة التقارير اليومية والتاريخية وتقرير سير العمل للفئة، وتصدير النسخ الاحتياطية بصيغتي JSON وExcel (خالية من كلمات المرور).
2. **شاشة رئيس الفئة (`staff.html` — وضع رئيس الفئة)** — جدولة المواقع والمهام مسبقاً أو آنياً عبر روزنامة تاريخ المناوبة، تثبيت عدة مهام للموظف الواحد طوال دورة الـ 24 ساعة، البحث الذكي بالاسم أو الرمز (مع تطبيع الحروف العربية)، تسجيل حالات الغياب والإجازة والمهام، ضمن واجهة مرتبة بقوائم منسدلة قابلة للطي لإبقاء جدول الفئة ظاهراً مباشرة.
3. **بوابة الموظف (`staff.html` — وضع الموظف)** — دخول دائم برمز واحد عبر لوحة الأرقام (`localStorage` + توكن JWT موقّع)، مسح رموز QR بالكاميرا لمباشرة وإنهاء مهام المواقع الثابتة القابلة للتكرار طوال 24 ساعة مع احتساب مجموع الساعات، ومباشرة وإنهاء البوابات مع تسجيل شركة الطيران والوجهة.

بُني النظام كـ **تطبيق ويب تقدمي (PWA) يعمل أوفلاين بدون أي أطر عمل معقدة** على GitHub Pages، ومدعوم بقاعدة بيانات **Supabase (PostgreSQL + 31 سياسة أمان RLS + مصادقة JWT عبر Edge Function)**، ومغلّف كـ **تطبيق أندرويد (APK) باستخدام Capacitor 7** يستقبل التحديثات تلقائياً من الويب دون الحاجة لإعادة التثبيت.

---

## 2. المعمارية الهندسية للنظام

```mermaid
flowchart TD
    subgraph Clients["واجهات المستخدم"]
        M["master.html (لوحة الماستر)"]
        S["staff.html (بوابة الموظفين ورؤساء الفئات)"]
        APK["تطبيق الأندرويد APK (Capacitor 7 -> GitHub Pages)"]
    end

    subgraph Edge["طبقة الاستضافة والعمل أوفلاين"]
        GHP["GitHub Pages (استضافة HTTPS ثابتة)"]
        SW["sw.js (كاش Service Worker v26)"]
        LS["التخزين المحلي localStorage (البيانات + طابور الأوفلاين + JWT + بصمة SHA-256)"]
    end

    subgraph Backend["سحابة Supabase (bfelzfsvfdqyxhawprkm)"]
        EF["دالة Edge Function: as-login (إصدار JWT)"]
        REST["واجهة PostgREST (استعلامات بأعمدة صريحة فقط)"]
        RLS["محرك RLS في PostgreSQL (31 سياسة + 3 مشغلات أمان)"]
        PUB["مخطط public (8 جداول تشغيلية)"]
        PRV["مخطط private (خزنة كلمات المرور المشفرة بـ bcrypt)"]
    end

    APK -->|"يجلب النسخة الحية عبر HTTPS"| GHP
    GHP --> M
    GHP --> S
    M <--> SW
    S <--> SW
    M <--> LS
    S <--> LS
    M -->|"1. تسجيل دخول عبر as-login"| EF
    S -->|"1. تسجيل دخول عبر as-login"| EF
    EF -->|"التحقق من تشفير bcrypt"| PRV
    EF -->|"إرجاع توكن JWT مقيّد بالدور"| M
    EF -->|"إرجاع توكن JWT مقيّد بالدور"| S
    M -->|"2. مزامنة REST وتفريغ طابور الأوفلاين"| REST
    S -->|"2. مزامنة REST وتفريغ طابور الأوفلاين"| REST
    REST --> RLS
    RLS --> PUB
```

### المبادئ المعمارية الأساسية
- **اعتمادية عالية بلا تعقيد (Zero-Framework):** ملفات HTML/CSS/JS نقية بدون أدوات بناء معقدة؛ يكفي رفع 5 ملفات فقط لتحديث النظام بالكامل.
- **العمل أوفلاين أولاً (Offline-First):** كل عملية تعديل تُحفظ فورياً في `localStorage` وتُضاف إلى طابور مزامنة محمي (`airport_inspection_v2_offline_queue`) يُرفع تلقائياً عند توفر الاتصال دون فقدان بيانات.
- **أمان صفري الثقة (Zero-Trust RLS):** صلاحيات المستخدم المجهول `anon` ملغاة بالكامل (`0` صلاحيات)، وجميع استعلامات البيانات تستخدم أسماء أعمدة صريحة (**صفر استعلامات `select=*`** في كامل المشروع).
- **تحديثات تلقائية للهواتف:** يرتبط تطبيق الأندرويد بصفحة GitHub Pages مباشرة، فتصل كل التحسينات الجديدة للموظفين تلقائياً فور الرفع.

---

## 3. هيكل الملفات والمستودع

| المسار | الوظيفة | التفاصيل |
| :--- | :--- | :--- |
| [master.html](./master.html) | لوحة التحكم الرئيسية (الماستر) | 5 تبويبات، قوائم أدوات منسدلة، استيراد Excel/Word، بطاقات QR الدائمة، إدارة النوبات، التقارير والطباعة، النسخ الاحتياطي JSON وExcel (7 أوراق) |
| [staff.html](./staff.html) | بوابة الموظف ورئيس الفئة | دخول دائم للموظف (لوحة أرقام)، شاشة رئيس فئة منظمة بقوائم منسدلة وروزنامة نظيفة، ماسح QR بالكاميرا، البوابات، وتذييل صيانة هادئ |
| [sw.js](./sw.js) | عامل الخدمة (`v26`) | تخزين مؤقت ذكي للملفات الأساسية والمكتبات وخط `Cairo` للعمل أوفلاين، مع استثناء استعلامات `supabase.co` |
| [manifest.json](./manifest.json) | ملف تعريف PWA | إعدادات الاتجاه العربي `RTL` واللون المؤسسي `#054239` والأيقونات وصفحة البدء `./staff.html` |
| [logo.png](./logo.png) | الشعار الرسمي | يُستخدم في الشريط العلوي، شاشات الدخول، أيقونة PWA، وأيقونة وشاشة بداية تطبيق الأندرويد |
| [capacitor.config.json](./capacitor.config.json) | إعدادات Capacitor 7 | المعرّف `com.damascusairport.as`، بروتوكول `https`، رابط `server.url` الحي، وشاشة البداية |
| [package.json](./package.json) | أوامر البناء والمزامنة | `sync:web`, `cap:sync`, `android:build:debug`, `android:build:release` |
| `scripts/sync-web.mjs` | سكريبت مزامنة ملفات الويب | ينسخ ملفات الويب إلى `www/` قبل تنفيذ `npx cap sync android` |
| `android/` | مشروع الأندرويد الأصلي | يحتوي `MainActivity.java` (صلاحية الكاميرا للـ WebView وبطاقة تأكيد الخروج العربية المدمجة)، `styles.xml`، وإعدادات Gradle (`minSdk 23`, `targetSdk 35`) |
| `release-apk/Damascus-Airport-AS.apk` | ملف APK جاهز للتثبيت | آخر نسخة مبنية من تطبيق الأندرويد (`v1.0.1` — `versionCode 2`) |
| [.github/workflows/build-apk.yml](./.github/workflows/build-apk.yml) | خط بناء آلي (GitHub Actions) | يبني ملف الـ APK تلقائياً على سيرفرات GitHub (`ubuntu-latest`، Java 21، Node 22) ويرفعه كـ Artifact |

---

## 4. بنية قاعدة البيانات (Supabase PostgreSQL)

تضم قاعدة البيانات **8 جداول تشغيلية** في مخطط `public` وجميعها مفعّل عليها **أمان مستوى الصفوف (`RLS`) بنسبة 100%**، إضافةً إلى مخطط معزول `private` لحفظ كلمات المرور المشفرة.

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

    employees ||--o{ gate_logs : "يسجل"
    employees ||--o{ zone_logs : "يسجل"
    employees ||--o{ absence_logs : "يسجل"
```

### تفاصيل الجداول والفهارس (Indexes)

| الجدول | الغرض | أبرز الأعمدة | الفهارس لتحسين الأداء |
| :--- | :--- | :--- | :--- |
| `public.app_settings` | الإعدادات العامة | `id` (`'main'`), `master_password` (معمّاة `'••••••••'`), `next_code` | `app_settings_pkey` |
| `public.categories` | فئات الدوام | `id` (UUID)، `name` (فريد) | `categories_pkey`, `categories_name_key` |
| `public.shifts` | النوبات الديناميكية | `id` (UUID)، `name` (فريد — 4 افتراضية)، `sort_order` | `shifts_pkey`, `shifts_name_key` |
| `public.zones` | المواقع الثابتة | `id`، `name` (فريد)، `qr_code` (دائم لا يتغير)، `show_in_portal` | `zones_pkey`, `zones_name_key`, `zones_qr_code_key` |
| `public.employees` | سجل الموظفين والحالة الحية (`267` سجل) | الهوية، صلاحية رئيس الفئة، البوابة والرحلة الجارية، الموقع النشط، `zone_tasks` (`jsonb`) | `employees_pkey`, `employees_code_key`, `idx_employees_category` |
| `public.gate_logs` | سجل البوابات المنجزة | `id`, `emp_id` (FK), `gate`, `airline`, `destination`, `start_time`, `end_time`, `log_date` | `gate_logs_pkey`, `idx_gate_logs_log_date`, `idx_gate_logs_emp_id_log_date` |
| `public.zone_logs` | سجل المناطق الثابتة | `id`, `emp_id` (FK), `zone`, `shift`, `start_time`, `end_time`, `log_date` | `zone_logs_pkey`, `idx_zone_logs_log_date`, `idx_zone_logs_emp_id_log_date` |
| `public.absence_logs` | سجل الغياب والإجازات والمهام | `id` (UUID), `emp_id` (FK), `log_date`, `status` | `absence_logs_pkey`, `absence_logs_emp_id_log_date_key` (فريد), `idx_absence_logs_log_date` |

---

## 5. المعمارية الأمنية وحماية البيانات (`v26`)

```mermaid
sequenceDiagram
    participant Client as المتصفح / تطبيق الأندرويد
    participant EF as دالة Edge Function (as-login)
    participant Vault as خزنة PostgreSQL (private.* bcrypt)
    participant DB as PostgREST + 31 سياسة RLS

    Client->>EF: POST /functions/v1/as-login (بيانات الدخول)
    EF->>Vault: التحقق من كلمة المرور المشفرة بـ bcrypt
    alt بيانات صحيحة
        EF-->>Client: 200 OK (توكن JWT مقيّد بالدور والفئة)
        Client->>DB: طلب REST بأعمدة صريحة مع Bearer JWT
        DB-->>Client: البيانات المسموح بها فقط (دون أي كلمات مرور)
    else بيانات خاطئة
        EF-->>Client: 401 Unauthorized
    end
```

### التقييم الأمني المعتمد (0 حرج | 0 عالٍ | 0 متوسط)
1. **حماية قاعدة البيانات وصلاحيات RLS:**
   - صلاحيات `anon` = **`0`** على كافة الجداول الثمانية.
   - تغطية RLS = **100%** مع **31 سياسة مقيّدة حسب الدور** لدور `authenticated` فقط.
   - **3 مشغلات أمان تلقائية (`Triggers`):**
     - `trg_sync_app_settings_secret` و`trg_sync_supervisor_secret`: تشفّر كلمات المرور بـ `bcrypt` داخل مخطط `private` وتعمّي الأعمدة العامة إلى `'••••••••'` (صفر كلمات مرور نصية في القاعدة).
     - `trg_protect_employee_sensitive_columns`: تمنع تصعيد الصلاحيات وتحظر تعديل `is_supervisor` أو `supervisor_category` أو `code` أو `category` من خارج صلاحية الماستر.
2. **صفر استعلامات `select=*`:** جميع استعلامات `master.html` و`staff.html` تطلب الأعمدة الضرورية صراحةً فقط دون سحب عمود `master_password` أو `password` عبر الشبكة نهائياً.
3. **أمان الواجهة والتخزين المحلي والنسخ الاحتياطي (`v26`):**
   - إزالة جميع كلمات المرور الافتراضية التجريبية (`1234` و`123`) من الكود.
   - الدخول أوفلاين للماستر يتم عبر بصمة مشفرة بـ **Web Crypto SHA-256** (`airport_master_offline_hash_v1`) تُحفظ فقط بعد دخول ناجح بالإنترنت، بينما يُلزم أي متصفح جديد بالاتصال بالإنترنت لأول دخول.
   - تنظيف تلقائي لـ `localStorage` (`scrubLocalStorageSecrets`) فور انتهاء المزامنة.
   - تعمية كلمات المرور في ملفات النسخ الاحتياطي JSON (`scrubSecretsClone`)، واستبعادها بالكامل من تصدير Excel مع تحييد حقن المعادلات (`^[=+@]`).
4. **الحماية من ثغرات XSS وإلغاء الجلسات:**
   - تمرير جميع النصوص المعروضة عبر `escapeHtml()` و`escapeAttr()` و`safeQrJson` في كامل الواجهات ونوافذ الطباعة.
   - إنهاء جلسة الموظف تلقائياً على هاتفه فور حذفه من لوحة الماستر.
   - خلوّ المستودع تماماً من أي مفتاح `service_role` أو مفاتيح سرية.

### مصفوفة الصلاحيات حسب الدور

| الجدول | الموظف (`emp`) | رئيس الفئة (`sup`) | الماستر (`master`) |
| :--- | :--- | :--- | :--- |
| `app_settings` | ممنوع | ممنوع | قراءة، إضافة، تعديل |
| `categories`, `shifts`, `zones` | قراءة فقط | قراءة فقط | صلاحيات كاملة |
| `employees` | قراءة/تحديث صفه فقط (حالة الدوام فقط) | قراءة/تحديث موظفي فئته فقط | صلاحيات كاملة |
| `gate_logs`, `zone_logs` | قراءة/إضافة سجلاته فقط | قراءة/إضافة سجلات فئته | صلاحيات كاملة |
| `absence_logs` | قراءة سجلاته فقط | صلاحيات كاملة لفئته | صلاحيات كاملة |

---

## 6. القواعد التشغيلية والمنطق البرمجي

### 6.1 دورة المناوبة اليومية (`08:30 ← 08:30` بتوقيت دمشق)
- تعتمد الدالة [`shiftDayStr`](./master.html#L844-L857) على إزاحة التوقيت بمقدار `8.5 ساعة` للخلف وفق المنطقة الزمنية `Asia/Damascus`.
- أي عمل يُسجّل بعد منتصف الليل حتى الساعة `08:29` صباحاً يُحتسب بدقة ضمن تقرير مناوبة اليوم السابق دون انقسام عند الساعة `00:00`.

### 6.2 نظام التناوب بين الفئات الثلاث
- تحسب الدالة [`getScheduledCategoryForShiftDay`](./master.html#L874-L889) الفئة المناوبة تلقائياً انطلاقاً من المرجع (`2026-12-22` = الفئة الأولى، `2026-12-23` = الفئة الثانية، `2026-12-24` = الفئة الثالثة، وتدور بانتظام كل 3 أيام).

### 6.3 المهام المتعددة الثابتة لمدة 24 ساعة والنوبات الديناميكية
- يضيف الماستر أو يحذف أي عدد من النوبات في `#tab-zones` (`public.shifts`).
- يختار رئيس الفئة تاريخ المناوبة مباشرة من الروزنامة (`#supShiftDate`) لتجهيز المواقع مسبقاً أو تعديلها آنياً.
- يمكن تثبيت أكثر من مهمة للموظف الواحد في اليوم نفسه (`employees.zone_tasks`)؛ وتبقى المهمة مفعّلة طوال دورة الـ 24 ساعة ليباشرها الموظف ويكررها مع احتساب مجموع الساعات المتراكمة فقط (دون كلمة «جولة»).
- رموز QR للمواقع (`DAM_ZONE_*`) دائمة ولا تتغير أبداً، ما يضمن عمل اللوحات المطبوعة باستمرار.

### 6.4 التقارير، دمج طاقم البوابة، والنسخ الاحتياطي
- **فصل البيانات الحية عن الأرشيف:** المزامنة الدورية تسحب سجلات المناوبة الحالية فقط لتحمل ضغط البيانات لسنوات، وعند اختيار أي تاريخ سابق في التقارير يتم استدعاء سجلاته عند الطلب من السحابة مع ذاكرة مؤقتة (`remoteReportCache`).
- **تقرير سير العمل للفئة (`printCategoryWorkflowReport`):** يدمج تلقائياً جميع الموظفين الذين عملوا على **نفس البوابة** ضمن **نافذة زمنية 15 دقيقة** في سطر واحد (`LUGGAGE / الموظفين`) مع أقدم بداية `T1` وأحدث نهاية `T2`، وصناديق جانبية للإجازات والغياب والتجميع/المهام، وتفاصيل المناطق وإجمالي الساعات.
- **النسخ الاحتياطي المزدوج (`#tab-settings`):**
  - **تصدير JSON (`exportBackupJson`):** نسخة تقنية كاملة قابلة للاستعادة (بكلمات مرور معمّاة).
  - **تصدير Excel (`exportBackupExcel`):** ملف `.xlsx` منظم باتجاه `RTL` يضم **7 أوراق** (`الموظفون`، `الفئات`، `النوبات`، `المواقع`، `سجل البوابات`، `سجل المناطق`، `سجل الغياب`) بدون أي كلمات مرور.
- **الاستيراد الذكي (`importWorkbookSmart`):** يدعم ملفات `.xlsx`, `.xls`, `.csv`, `.docx` مع تطبيع الحروف العربية (`أ/إ/آ ← ا`، `ة ← ه`، `ى ← ي`) ومنع التكرار.

---

## 7. محرك المزامنة والعمل بدون إنترنت

1. **عداد الكتابة المحلي (`localWriteEpoch`):** يمنع أي سحب سحابي متأخر من الكتابة فوق تعديل محلي أحدث.
2. **طابور الأوفلاين (`airport_inspection_v2_offline_queue`):** يحفظ التعديلات عند انقطاع الشبكة ويرفعها بترتيب آمن (عمليات الحذف ← رفع الموظفين على دفعات مع معالجة ذكية لتعارض الرموز 409 ← السجلات والإعدادات) قبل أي سحب جديد.
3. **تحديث دوري ذكي لا يزعج المستخدم:** يعمل كل 10 ثوانٍ فقط عندما تكون الصفحة نشطة والطابور فارغاً، ويتوقف تلقائياً أثناء فتح أي نافذة تعديل دون إغلاق القوائم المنسدلة المفتوحة.
4. **تنبيهات بصرية واضحة:** شارة `#syncStatusToast` لحالة الشبكة والمزامنة، وإشعارات `showAppToast()` العصرية غير المعطّلة للعمل.

---

## 8. الهوية البصرية وتجربة المستخدم (`v24–v26`)

- **الهوية البصرية السورية المؤسسية الحديثة (`:root` CSS):**
  - الأخضر المؤسسي الداكن `#054239` (والداكن `#002623` عند التمرير)
  - الذهبي الهادئ `#B9A779` والبيج الكريمي `#F3EFE6`
  - خلفية مريحة للعين `#F7F4F0` وبطاقات بيضاء `#FFFFFF` ونصوص عالية التباين `#161616` / `#495760`
- **الخطوط:** خط **Cairo** العربي (`display=swap` ومخزّن أوفلاين في `sw.js`).
- **القوائم المنسدلة (`v25`):** بطاقات الأدوات الثانوية في شاشة رئيس الفئة (`توزيع المواقع والمهام`، `تسجيل حالة`) ولوحة الماستر (`إضافة واستيراد`، `إضافة موقع جديد`، `إدارة النوبات`، `تغيير كلمة المرور`، `النسخ الاحتياطي`) تعمل كقوائم منسدلة بسهم (`▾`) تُفتح عند الحاجة وتُطوى فور الانتهاء لإبقاء الجداول الرئيسية واضحة في الواجهة.
- **راحة الاستخدام على الهاتف والكمبيوتر:** شريط علوي نظيف في `staff.html` (مع نقل «تحديث البيانات · صيانة» بتكتم لأسفل الصفحة)، لوحة أرقام تلقائية لدخول الموظف (`inputmode="numeric"`)، أزرار حذف مهام بحجم `28×28px`، ترويسات جداول ثابتة (`.table-scroll`)، حالات تحميل على الأزرار، إغلاق النوافذ بزر `Escape` أو النقر خارجها، وتوحيد قوالب الطباعة باللونين الأخضر والذهبي.

---

## 9. تطبيق الويب التقدمي (PWA) وتطبيق الأندرويد (APK)

- **PWA (`sw.js` `v26` + `manifest.json`):** تخزين تلقائي للملفات الأساسية وخط `Cairo`، وتنظيف فوري للكاش القديم عند كل إصدار.
- **تطبيق الأندرويد (`com.damascusairport.as` — `v1.0.1`):**
  - يدعم أندرويد 6.0 فما فوق (`minSdk 23`, `targetSdk 35`) مع `android:supportsRtl="true"` وصلاحيات `INTERNET`, `ACCESS_NETWORK_STATE`, `CAMERA`.
  - دعم كامل لكاميرا مسح QR داخل الـ WebView في `MainActivity.java`، وبطاقة تأكيد خروج عربية مدمجة وأنيقة عند الضغط على زر الرجوع.
  - بناء آلي جاهز عبر GitHub Actions (`.github/workflows/build-apk.yml`).

---

## 10. دليل النشر والتشغيل والصيانة

### تحديث نسخة الويب (يصل تلقائياً لتطبيق الأندرويد دون إعادة تثبيت)
1. ارفع الملفات الخمسة من حزمة `damascus-airport-as-v26.zip` (`master.html`, `staff.html`, `sw.js`, `manifest.json`, `logo.png`) إلى جذر المستودع `spario89-tech/damascus-airport-as` على فرع `main`.
2. تأكد عند أي تعديل مستقبلي من رفع رقم `CACHE_NAME` داخل `sw.js`.
3. خلال 1–2 دقيقة ينشر GitHub Pages التحديث وتستلمه جميع هواتف الموظفين تلقائياً.

### إعادة بناء ملف الـ APK (فقط عند تعديل كود الأندرويد الأصلي)
```bash
npm ci
npm run cap:sync
cd android && ./gradlew assembleDebug
cp android/app/build/outputs/apk/debug/app-debug.apk ../release-apk/Damascus-Airport-AS.apk
```

### إجراءات الصيانة الدورية
- **تحديث الكاش وإعادة التشغيل:** زر **«إعادة تشغيل»** في لوحة الماستر (أو **«صيانة»** أسفل بوابة الموظف) يرفع العمليات المعلقة، ينظّف الكاش القديم، ويعيد تحميل أحدث نسخة بأمان تام.
- **النسخ الاحتياطي:** يُنصح بتصدير نسخة **Excel** دورياً للأرشفة والمراجعة، ونسخة **JSON** للاحتفاظ بنسخة استعادة فورية.

---

## 11. سجل الإصدارات الرئيسية

| الإصدار / الكوميت | أبرز الإنجازات |
| :--- | :--- |
| **`v26` (`07ecf5a`)** | تعمية كلمات المرور في JSON وتنظيف `localStorage` بعد المزامنة؛ دخول أوفلاين مشفّر بـ SHA-256؛ إزالة كلمات المرور التجريبية (`1234`/`123`)؛ وإلغاء جميع استعلامات `select=*`. |
| **`v25` (`bc10dea`)** | تحويل أدوات رئيس الفئة والماستر إلى قوائم منسدلة بسهم (`<details>`)؛ إضافة تصدير النسخة الاحتياطية بصيغة Excel (`7` أوراق RTL) محمية من حقن المعادلات. |
| **`v24` (`7e22df0`)** | اعتماد خط `Cairo`؛ إشعارات Toast وحالات التحميل؛ تنظيف الشريط العلوي والروزنامة والشروحات في `staff.html`؛ تثبيت ترويسات الجداول وتوحيد ألوان الطباعة بالهوية الخضراء والذهبية. |
| **`v23` (`2428cf2`)** | إضافة جدول `public.shifts` وإدارة النوبات من الماستر؛ إبقاء مهام الـ 24 ساعة مفعّلة وقابلة للتكرار مع عد الساعات التراكمية فقط. |
| **APK `v1.0.1` (`0d4e8ee`)** | إصلاح تسرّب خلفية Splash إلى نافذة الخروج وتصميم بطاقة خروج عربية مدمجة في `MainActivity.java`. |
| **`v22` (`fef9525`)** | إضافة عمود `employees.zone_tasks`، جدولة تاريخ المناوبة، تثبيت مهام متعددة، والبحث العربي المطبّع لرئيس الفئة. |
| **APK `v1.0.0` (`4fa061b`)** | بناء تطبيق الأندرويد عبر Capacitor 7 مع دعم كاميرا QR وسير عمل GitHub Actions. |
| **إصلاح تقرير سير العمل (`67402a7`)** | دمج جميع موظفي نفس البوابة ضمن فارق 15 دقيقة على سطر واحد في التقرير. |
| **الهوية البصرية (`3cba460`)** | تطبيق الهوية المؤسسية السورية الجديدة بـ CSS الحديث النقي. |
| **التحصين الأمني والمزامنة (`e9f0f33`–`cbec579`)** | مصادقة JWT عبر `as-login`، إلغاء `anon`، 31 سياسة RLS، مشغّلات تعمية كلمات المرور، الحماية من XSS، دورة `08:30`، التقارير التاريخية عند الطلب، وإصلاح حالات السباق والبيانات الشبحية. |
