# بوابة جامعة كرري — الواجهة الأمامية والسيرفر الخلفي

نظام بوابة طلاب وأساتذة وإدارة جامعة كرري:
- **الواجهة الأمامية (`Frontend/`)**: مبنية بـ React + Vite + MUI، مع دعم كامل للعربية (RTL) والإنجليزية، وتصميم متجاوب للهاتف والتابلت والحاسوب، وحركات AOS.
- **السيرفر الخلفي (`Backend/`)**: API مكتوب بلغة Go، مدعوم بقاعدة بيانات PostgreSQL (GORM) وتخزين كائنات Garage S3 (مع fallback تلقائي للتخزين المحلي `./uploads`).

---

## المتطلبات (Prerequisites)

- **Go 1.22+** — لتشغيل وبناء السيرفر الخلفي وأداة تهيئة البيانات (`cmd/seed`).
- **Node.js + npm** — لتشغيل وبناء الواجهة الأمامية.
- **Podman أو Docker** — لتشغيل حاويات PostgreSQL و Garage من `Backend/assets/docker-compose.yml`.
- **GNU Make** *(اختياري)* — لتشغيل المشروع كاملاً بأمر واحد عبر `Makefile` الجذري (يدعم Linux و Windows).

---

## النشر على Render (Deployment on Render)

المشروع جاهز 100% للنشر التلقائي على منصة **Render** عبر ملف الإعداد التلقائي (`render.yaml` Blueprint).

### النشر مع وجود قاعدة بيانات سابقة (حل مشكلة حد الحساب المجاني):
منصة Render تسمح بـ **قاعدة بيانات مجانية واحدة فقط لكل حساب**. إذا كان لديك قاعدة بيانات مجانية سابقة:
1. **الخيار الأول (الأسهل): استخدام نفس قاعدة البيانات الحالية على Render**:
   - ادخل على قاعدة بياناتك الحالية في Render وانسخ **Internal Database URL** (أو External).
   - الصقه في حقل `DATABASE_URL` عند النشر. السيرفر سينشئ جداوله الخاصة به تلقائياً دون تداخل مع بياناتك السابقة.
2. **الخيار الثاني: استخدام قاعدة مجانية دائمة من Neon.tech (موصى به)**:
   - افتح [Neon.tech](https://neon.tech) وسجل دخول مجاناً بنقرة واحدة بحساب GitHub.
   - أنشئ مشروعاً مجانياً وانسخ رابط الاتصال (`postgres://...`).
   - الصقه في `DATABASE_URL` على Render. (مجاني 100% ودائم دون قيود).

### الطريقة الأولى: النشر التلقائي عبر (Render Blueprint)

1. سجّل الدخول إلى [Render Dashboard](https://dashboard.render.com).
2. اضغط على **Blueprints** ثم **New Blueprint Instance**.
3. اربط مستودع GitHub: `https://github.com/ZuhairAhmed0/Karary-04.git`.
4. عند طلب قيمة `DATABASE_URL`، الصق رابط قاعدة بياناتك (من Render الحالية أو من Neon.tech).
5. اضغط **Apply** وسيقوم Render ببناء السيرفر والواجهة وبذر البيانات تلقائياً!

### الطريقة الثانية: النشر اليدوي (Manual Setup)

#### 1. إنشاء قاعدة بيانات PostgreSQL:
- من لوحة Render اضغط **New +** ثم **PostgreSQL**.
- الاسم: `karary-db`. انسخ رابط الاتصال الداخلي والخارجي (`Internal Database URL`).

#### 2. نشر السيرفر الخلفي (Backend Web Service):
- اضغط **New +** ثم **Web Service** واربط المستودع.
- **Root Directory**: `Backend`
- **Runtime**: `Go` (أو `Docker` مستخدماً `Dockerfile` الجاهز)
- **Build Command**: `go mod tidy && go build -o bin/server .`
- **Start Command**: `./bin/server`
- **Health Check Path**: `/api/health`
- **Environment Variables**:
  - `DATABASE_URL`: رابط قاعدة البيانات من الخطوة السابقة.
  - `JWT_SECRET_KEY`: مفتاح سري عشوائي للتوكنات.
  - `AUTO_SEED`: `true` (لبذر الحسابات والبيانات الأولية تلقائياً).
  - `CORS_ALLOWED_ORIGINS`: `*` (أو رابط الواجهة الأمامية).
  - `APP_ENV`: `production`

#### 3. نشر الواجهة الأمامية (Frontend Static Site):
- اضغط **New +** ثم **Static Site** واربط المستودع.
- **Root Directory**: `Frontend`
- **Build Command**: `npm install && npm run build`
- **Publish Directory**: `dist`
- **Rewrite Rules**: من `/*` إلى `/index.html` (موجودة تلقائياً في `public/_redirects`).
- **Environment Variables**:
  - `VITE_USE_MOCK`: `false`
  - `VITE_API_BASE_URL`: رابط السيرفر الخلفي الناتج من الخطوة السابقة (مثال: `https://karary-backend.onrender.com`).

---

## التشغيل السريع (Quick Start)

### الطريقة الموحّدة عبر `Makefile` (Linux و Windows)

```bash
make start          # أو simply: make / make up / make dev
```

يقوم هذا الأمر تلقائياً بالتحقق من الأدوات و`Backend/.env`، ثم تشغيل PostgreSQL و Garage والانتظار حتى تصبح الحاويات سليمة، وتهيئة الـ bucket في Garage، وبذر قاعدة البيانات، وبناء وتشغيل السيرفر الخلفي، ثم تشغيل الواجهة الأمامية.

| الهدف (Target) | الوصف |
|---|---|
| `make start` (`all`, `up`, `dev`) | تشغيل البنية التحتية + تهيئة Garage + بذر القاعدة + تشغيل الـ Backend والـ Frontend |
| `make infra-up` | تشغيل حاويات PostgreSQL و Garage و Garage WebUI والانتظار حتى تصبح سليمة |
| `make infra-down` (`stop`, `down`) | إيقاف وحذف حاويات المشروع |
| `make garage-init` (`storage-init`) | تهيئة عقدة Garage ومفتاح الوصول والـ bucket (`lectures`) |
| `make seed` | تنفيذ الـ migrations وبذر البيانات الأولية في PostgreSQL |
| `make backend` | تشغيل السيرفر الخلفي فقط (بعد البنية التحتية و Garage والـ seed) |
| `make frontend` | تثبيت الحزم عند الحاجة وتشغيل الواجهة الأمامية فقط |
| `make test` | تشغيل اختبارات التكامل للـ Backend (`go test -count=1 -v ./tests/...`) |
| `make status` | عرض حالة الحاويات وحالة Garage والـ buckets |
| `make help` | عرض قائمة أوامر الـ `Makefile` |

### المنافذ والخدمات

| الخدمة | العنوان / المنفذ |
|---|---|
| الواجهة الأمامية (Vite) | `http://localhost:5173` |
| السيرفر الخلفي (Go API) | `http://localhost:8080` (`GET /api/health`) |
| قاعدة البيانات (PostgreSQL) | `localhost:5588` (قاعدة البيانات `Karary`) |
| تخزين الكائنات (Garage S3) | `localhost:3900` (bucket: `lectures`) |
| واجهة إدارة Garage WebUI | `http://localhost:3909` |

### التشغيل اليدوي (بدون `make`)

#### 1. البنية التحتية والسيرفر الخلفي (`Backend/`)

```bash
# 1. تشغيل PostgreSQL و Garage
cd Backend/assets && podman compose up -d && cd ..

# 2. تهيئة وبذر قاعدة البيانات بالبيانات الأولية
go run ./cmd/seed

# 3. تشغيل السيرفر على المنفذ :8080 (بحسب Backend/.env)
go run .
```

#### 2. الواجهة الأمامية (`Frontend/`)

```bash
cd Frontend
npm install
npm run dev        # http://localhost:5173
npm run build      # إنتاج
```

### الوضع التجريبي مقابل السيرفر الحقيقي

- ملف `Frontend/.env` مضبوط حالياً على `VITE_USE_MOCK=false` للاتصال مباشرة بالسيرفر الحقيقي عبر Vite proxy (`/api` ← `http://localhost:8080`).
- تتوفر في شاشة تسجيل الدخول **3 حسابات تجريبية بدون خادم** (`1111` طالب، `2222` أستاذ، `3333` إدارة، كلمة المرور `0000`) تعمل مباشرة دون الحاجة لتشغيل السيرفر الخلفي حتى مع `VITE_USE_MOCK=false` (كما تعمل تلقائياً كبديل عند تعذر الوصول للسيرفر).
- للعمل بالبيانات التجريبية المحلية بالكامل دون سيرفر: غيّر `VITE_USE_MOCK=true` في `Frontend/.env` ثم أعد تشغيل `npm run dev`.

---

## حسابات الدخول

### حسابات السيرفر الحقيقي (كلمة المرور: `1234`)

استخدم هذه الحسابات عند اختبار الاتصال الفعلي بالسيرفر من الواجهة حتى لا تعترضها آلية التجاوز التجريبية `MOCK_CONFIG.isBypassCredentials` (`1111`/`2222`/`3333` + `0000`):

| الدور | الرقم الجامعي | كلمة المرور | النطاق |
|---|---|---|---|
| طالب | `1001` | `1234` | `CSIT` الدفعة `28` |
| طالب | `1002` | `1234` | `CSIT` الدفعة `26` |
| أستاذ | `2001` | `1234` | `CSIT` (يدرّس الدفعة `26`) |
| أدمن | `3001` | `1234` | إدارة الجامعة |

### حسابات الوضع التجريبي (كلمة المرور: `0000`)

| الدور | الرقم الجامعي | كلمة المرور | النطاق |
|---|---|---|---|
| طالب | `1111` | `0000` | `CSIT` الدفعة `28` |
| أستاذ | `2222` | `0000` | `CSIT` |
| أدمن | `3333` | `0000` | إدارة الجامعة |

---

## متغيرات البيئة

### الواجهة الأمامية (`Frontend/.env`)

| المتغير | الوصف |
|---|---|
| `VITE_API_BASE_URL` | عنوان السيرفر. اتركه فارغاً لاستخدام الـ proxy المضبوط في `vite.config.js` (`/api -> http://localhost:8080`) |
| `VITE_USE_MOCK` | `true` (الافتراضي) للبيانات التجريبية، و`false` للاتصال بالسيرفر |

### السيرفر الخلفي (`Backend/.env`)

يقرأ السيرفر إعداداته بصرامة من `Backend/.env` وتشمل: `PORT` (`8080`)، `APP_ENV`، `JWT_SECRET_KEY`، `JWT_EXPIRATION_HOURS`، `REFRESH_TOKEN_EXPIRATION_DAYS`، إعدادات PostgreSQL (`POSTGRES_HOST`, `POSTGRES_PORT`, `POSTGRES_USERNAME`, `POSTGRES_PASSWORD`, `POSTGRES_DATABASE`)، `LOG_PATH`، حدود الطلبات (`RATE_LIMIT_RPS`, `RATE_LIMIT_BURST`)، `CORS_ALLOWED_ORIGINS`، وإعدادات Garage S3 (`GARAGE_ENDPOINT`, `GARAGE_REGION`, `GARAGE_ACCESS_KEY`, `GARAGE_SECRET_KEY`, `GARAGE_BUCKET`, `GARAGE_USE_SSL`).

---

## هيكل المشروع

```text
Makefile                       # تشغيل وإدارة المشروع بالكامل (Linux & Windows)
README.md                      # التوثيق الرئيسي للمشروع

Frontend/
  src/
    App.jsx                    # المسارات (routes)
    context/                   # Auth + Settings (اللغة، الثيم)
    i18n/
      translations.js          # نصوص الشاشات الأساسية (ar / en)
      features.js              # نصوص المكتبة والإعلانات + hook: useFeatureT()
    services/
      http.js                  # axios (withCredentials) + تجديد الجلسة تلقائياً عبر HttpOnly cookies
      api.js                   # endpoints الأساسية (المقررات، الأساتذة، ...)
      featureApi.js            # endpoints المكتبة والإعلانات + fallback للبيانات التجريبية
      featureMockData.js       # بيانات تجريبية للميزات الجديدة
      mockData.js              # بيانات تجريبية للشاشات الأساسية
    pages/
      LoginPage.jsx
      student/                 # الرئيسية، المقرر، المهمة، LibraryPage، AnnouncementsPage
      professor/
      admin/
    components/                # التخطيط، المقررات، الجداول، AdminCrudPage

Backend/
  main.go                      # نقطة تشغيل السيرفر
  app/
    config/                    # تحميل والتحقق من متغيرات البيئة
    database/                  # نماذج GORM + PostgreSQL + Garage S3 / local fallback
    helpers/                   # استجابات JSON والأخطاء الموحدة
    security/                  # JWT + HttpOnly cookies، bcrypt، rate limiting، logging
    server/                    # HTTP mux، middleware (Auth + RBAC)، CORS
    packages/                  # auth, profile, courses, professor, library, announcements, admin
  cmd/seed/                    # أداة تهيئة وبذر قاعدة البيانات
  assets/                      # docker-compose.yml، dockerfile (distroless)، garage.toml، Makefile
  tests/                       # اختبارات التكامل
```

---

## مرجع الـ API endpoints

تعتمد المصادقة في المتصفح على **`HttpOnly` cookies** (`karary_access_token` على `Path=/api` و`karary_refresh_token` على `Path=/api/auth`، مع `SameSite=Lax` و`Secure` في الإنتاج/HTTPS)، ولا يتم تخزين أي توكنات في `localStorage` أو ذاكرة JavaScript. كما يدعم السيرفر هيدر `Authorization: Bearer <accessToken>` كبديل لعملاء الـ API غير المتصفحين.

ترسل الواجهة الطلبات عبر `withCredentials: true`، وعند رد `401` تُجدد الجلسة تلقائياً عبر `POST /api/auth/refresh`، فإن فشل التجديد يُعاد توجيه المستخدم لتسجيل الدخول.

- **فحص صحة السيرفر**: `GET /api/health` → `{ "status": "ok" }`

### 1. المصادقة

| Method | Endpoint | Body | الرد |
|---|---|---|---|
| POST | `/api/auth/login` | `{ "userId": "1001", "password": "1234" }` | يضبط `HttpOnly` cookies ويعيد `{ success, expiresIn, user }` |
| POST | `/api/auth/refresh` | — *(يقرأ `karary_refresh_token` من الكوكي)* | يضبط `karary_access_token` جديداً ويعيد `{ success, expiresIn, user }` |
| POST | `/api/auth/logout` | — *(يقرأ `karary_refresh_token` من الكوكي)* | يلغي الـ refresh token ويمسح الكوكيز ويعيد `{ success: true, message }` |
| GET | `/api/auth/me` | — *(محمي بـ `AuthMiddleware`)* | `{ success: true, user }` |

- الدخول يتم **فقط** بالرقم الجامعي (`userId`) وكلمة المرور.
- التوكنات لا تُرجع في جسم الـ JSON (`json:"-"`), وإنما تُرسل حصراً عبر كوكيز `HttpOnly`.
- السيرفر يحدد الجامعة والكلية والدفعة من قاعدة البيانات اعتماداً على الرقم الجامعي، ويعيدها داخل `user`:

```json
{
  "success": true,
  "expiresIn": 86400,
  "user": {
    "id": "1001",
    "role": "student",
    "fullName": "خالد عبد الله محمد",
    "fullNameEn": "Khalid Abdullah Mohamed",
    "universityId": "KU",
    "college": "CSIT",
    "batch": "28"
  }
}
```

- خطأ الدخول: `401` مع `{ "success": false, "error": "Invalid credentials" }`، والحساب الموقوف يعيد `403`.

### 2. الملف الشخصي والمقررات (الطالب)

| Method | Endpoint | الوصف |
|---|---|---|
| GET | `/api/profile` | ملف الطالب أو الأستاذ أو الأدمن حسب الدور في التوكن |
| GET | `/api/courses` (أو `/api/course`) | `{ "courses": [ ... ] }` قائمة المقررات المسجلة |
| GET | `/api/courses/:id` (أو `/api/course/:id`) | تفاصيل مقرر: المواد، التكليفات، المصادر |
| GET | `/api/courses/:id/materials/:materialId/download` (أو `/api/course/:id/...`) | تحميل مادة تعليمية للمقرر كملف مرفق (`attachment`) بعد التحقق من التسجيل |
| GET | `/api/course/schedule` (أو `/api/schedule`) | `{ "schedule": [ ... ] }` الجدول الأسبوعي |
| GET | `/api/assignment/:id` | تفاصيل تكليف (ويتضمن `mySubmission` للطالب إن وُجد) |
| POST | `/api/assignment/:id/submit` | تسليم أو إعادة تسليم واجب الطالب (`multipart/form-data`: `file` + `notes`) |
| GET | `/api/assignment/submission/file/:submissionId` | عرض أو تحميل (`?download=1`) ملف تسليم الواجب |

### 3. الأساتذة ورفع المواد

| Method | Endpoint | الوصف |
|---|---|---|
| GET | `/api/professor/classes` | `{ "classes": [ ... ] }` |
| GET | `/api/professor/classes/:code/materials` | `{ "materials": [ ... ] }` |
| POST | `/api/course/material/initiate` | بدء رفع ملف. الرد: `{ success, materialId, uploadUrl, fileKey, expiresIn }` |
| PUT | `/api/course/material/upload/:materialId` | رفع الملف عبر الرابط الموقّع (`expires` & `sig`) إلى Garage S3 أو `./uploads` |
| POST | `/api/course/material/confirm` | body `{ "materialId" }` بعد اكتمال الرفع لتفعيل النشر |
| GET | `/api/course/material/file/:materialId` | عرض الملف المنشور (أو تحميله كـ `attachment` عبر `?download=1`) |
| POST | `/api/course/assignment` | body `{ courseId, assignmentName, description, deadline, credits }` |
| GET | `/api/professor/submissions` | `{ "submissions": [ ... ] }` |
| GET | `/api/professor/submissions/:id` | تفاصيل تسليم |
| POST | `/api/professor/submissions/:id/grade` | body `{ "grade", "feedback" }` |

### 4. المكتبة العامة

متاحة لكل الطلاب دون قيود على الكلية أو الدفعة.

| Method | Endpoint | الوصف |
|---|---|---|
| GET | `/api/library?category=books&q=algorithms` | `{ "items": [ ... ] }`. التصنيفات: `all`, `books`, `exams`, `research`, `videos`, `references` |
| GET | `/api/library/:id` | عنصر واحد |
| POST | `/api/admin/library` | إضافة عنصر (للأدمن) |

عنصر المكتبة:

```json
{
  "id": "lib_001",
  "category": "books",
  "title": "Introduction to Algorithms",
  "titleAr": "مقدمة في الخوارزميات",
  "author": "Thomas H. Cormen et al.",
  "year": 2022,
  "language": "en",
  "format": "PDF",
  "url": "https://..."
}
```

### 5. لوحة الإعلانات

- الطالب يرى فقط الإعلانات المناسبة له: الإعلانات **العامة** + إعلانات **كليته** + إعلانات **دفعته** داخل كليته. يحدد السيرفر ذلك من الكلية والدفعة المخزنة في قاعدة البيانات للطالب (المرتبط بتوكنه)، ولا تُقبل الفلترة من الواجهة.

| Method | Endpoint | الوصف |
|---|---|---|
| GET | `/api/announcements` | `{ "announcements": [ ... ] }` مرتبة من الأحدث للأقدم |
| POST | `/api/admin/announcements` | إنشاء إعلان (للأدمن) |
| PUT | `/api/admin/announcements/:id` | تعديل إعلان |
| DELETE | `/api/admin/announcements/:id` | حذف إعلان |

قواعد الاستهداف عند الإنشاء:

| `scope` | المستلمون | الحقول المطلوبة |
|---|---|---|
| `all` | كل طلاب الجامعة | — |
| `college` | طلاب كلية معينة | `collegeId` |
| `batch` | دفعة معينة داخل كلية | `collegeId` و `batch` |

مثال إنشاء:

```json
{
  "title": "اجتماع الدفعة 28",
  "titleEn": "Batch 28 meeting",
  "body": "يُعقد الاجتماع السبت الساعة 11 صباحاً.",
  "bodyEn": "The meeting is on Saturday at 11 AM.",
  "scope": "batch",
  "collegeId": "CSIT",
  "batch": "28",
  "important": true
}
```

عنصر الإعلان في الرد:

```json
{
  "id": "ann_4",
  "scope": "batch",
  "collegeId": "CSIT",
  "collegeName": "كلية علوم الحاسوب وتقانة المعلومات",
  "collegeNameEn": "Faculty of Computer Science & IT",
  "batch": "28",
  "title": "...",
  "titleEn": "...",
  "body": "...",
  "bodyEn": "...",
  "important": true,
  "author": "Student Affairs",
  "createdAt": "2026-11-25T08:15:00Z"
}
```

### 6. أخطاء عامة

| HTTP | المعنى |
|---|---|
| 400 | بيانات ناقصة أو غير صحيحة |
| 401 | التوكن منتهي أو غير صالح (تُجدد الواجهة التوكن تلقائياً) |
| 403 | لا صلاحية |
| 404 | غير موجود |
| 500 | خطأ في السيرفر |

الواجهة تقرأ `error` أو `message` (و`code` عند توفره) من الرد لعرضها للمستخدم.

---

## لوحة الأدمن (إدارة الجامعة)

### الدخول
- في الوضع التجريبي: الرقم الجامعي `3333` وكلمة المرور `0000`.
- عند ربط السيرفر الحقيقي: الرقم الجامعي `3001` وكلمة المرور `1234`.
- بعد الدخول تُوجَّه إلى `/admin/announcements`. تنقّل الصفحات: الإعلانات، الطلاب، الأساتذة، المكتبة.
- الأدمن لا يصل لصفحات الطالب أو الأستاذ، والعكس.

### endpoints الأدمن

كلها تتطلب توكن بدور `admin` (الرد `403` لغيره). القوائم ترجع بمفاتيح: `announcements`, `students`, `professors`, `items`.

| Method | Endpoint | Body | الوصف |
|---|---|---|---|
| GET | `/api/admin/announcements` | — | كل الإعلانات (بدون فلترة) |
| POST | `/api/admin/announcements` | `{ title, titleEn, body, bodyEn, scope, collegeId, batch, important }` | إنشاء إعلان |
| PUT | `/api/admin/announcements/:id` | نفس الحقول | تعديل |
| DELETE | `/api/admin/announcements/:id` | — | حذف |
| GET | `/api/admin/students` | — | قائمة الطلاب |
| POST | `/api/admin/students` | `{ id, fullName, email, collegeId, batch, status }` | إضافة طالب (`id` = الرقم الجامعي، ويرجع `409 DUPLICATE_ID` إن تكرر) |
| PUT | `/api/admin/students/:id` | `{ fullName, email, collegeId, batch, status }` | تعديل (الرقم الجامعي لا يتغير) |
| DELETE | `/api/admin/students/:id` | — | حذف |
| GET | `/api/admin/professors` | — | قائمة الأساتذة |
| POST | `/api/admin/professors` | `{ id, fullName, jobTitle, email, collegeId, status }` | إضافة أستاذ |
| PUT | `/api/admin/professors/:id` | `{ fullName, jobTitle, email, collegeId, status }` | تعديل |
| DELETE | `/api/admin/professors/:id` | — | حذف |
| GET | `/api/admin/library` | — | كل عناصر المكتبة (`items`) |
| POST | `/api/admin/library` | `{ title, titleAr, author, year, language, format, category, url }` | إضافة عنصر |
| PUT | `/api/admin/library/:id` | نفس الحقول | تعديل |
| DELETE | `/api/admin/library/:id` | — | حذف |

أخطاء مشتركة: `404 NOT_FOUND` عند عنصر غير موجود، و`409 DUPLICATE_ID` عند تكرار رقم جامعي، و`400` عند بيانات ناقصة.

### الاختبار
1. ادخل بحساب الأدمن (`3333` / `0000` في الوضع التجريبي، أو `3001` / `1234` مع السيرفر).
2. من "الإعلانات" اضغط "إعلان جديد"، واختر الجهة "دفعة"، والكلية `كلية علوم الحاسوب`، والدفعة `27`.
3. اخرج وادخل بحساب طالب الدفعة 28 (`1111` / `0000` تجريبياً أو `1001` / `1234` مع السيرفر). لن يظهر الإعلان.
4. أنشئ إعلاناً آخر بجهة "دفعة 28"، وسيظهر لهذا الطالب.

ملاحظة: في الوضع التجريبي تُحفظ التغييرات في ذاكرة المتصفح فقط وتعود للأصل عند تحديث الصفحة؛ أما عند ربط السيرفر فتُحفظ في قاعدة بيانات PostgreSQL.

---

## التجاوب (Responsive) والحركات (AOS)

- الهاتف: شريط تنقل سفلي بأربعة عناصر، وقائمة جانبية لباقي الصفحات.
- التابلت والحاسوب: قائمة جانبية، وشبكة بطاقات من عمودين إلى ثلاثة.
- كل الجداول والأشرطة القابلة للتمرير أفقياً تبقى داخل حاوياتها دون كسر الصفحة.
- تُهيأ مكتبة AOS مرة واحدة في `App.jsx`، وكل بطاقة في الصفحات الجديدة تستخدم `data-aos="fade-up"` مع تأخير متدرج.

---

## الاختبارات (Tests)

لتشغيل اختبارات التكامل للسيرفر الخلفي مقابل PostgreSQL:

```bash
# عبر Makefile (يشمل تشغيل الحاويات وتهيئة Garage والـ seed)
make test

# أو مباشرة داخل Backend/
cd Backend && go test -v ./tests/...
```
