# Our Little World ❤️ — Phase 1: System Architecture

> **Historical.** This document describes the retired Spring Boot architecture. The app that runs today
> is React + Vite on the front and Firestore + Cloud Storage + Auth behind it — see `README.md`.

> Companion to `01-requirements.md`. This is the map; Phases 3–13 fill it in.
> If code ever disagrees with this document, one of them is a bug.

---

## 1. System topology

```
                    ┌───────────────────────────────────────────┐
  Visitor / Admin   │  Browser                                  │
                    │  React 19 SPA — Vite dev server :5173     │
                    └────────────────┬──────────────────────────┘
                                     │ /api/**  JSON + Bearer JWT
                                     │ dev: Vite proxy → :8080 (single origin, no CORS pain)
                                     ▼
                    ┌───────────────────────────────────────────┐
                    │  Spring Boot 3 / Java 17 — Tomcat :8080   │
                    │                                           │
                    │   SecurityFilterChain (JWT)               │
                    │            ↓                              │
                    │   Controller → Service → Repository       │
                    │                    ↓          ↓           │
                    │        ImageStorageService   Hibernate    │
                    └───────────┬──────────────────┬────────────┘
                                │ HTTPS            │ JDBC (HikariCP)
                                ▼                  ▼
                     ┌──────────────────┐  ┌────────────────────┐
                     │ Cloudinary CDN   │  │ MySQL 8 :3306      │
                     │ image binaries   │  │ ourlittleworld     │
                     └──────────────────┘  └────────────────────┘
```

**Why the Vite proxy:** the browser only ever talks to `localhost:5173`. Vite forwards `/api/*` to
`:8080` internally, so during development the frontend and backend appear to be one origin and CORS
never becomes a debugging trap. In production we set `VITE_API_URL` and configure the backend's CORS
allow-list explicitly.

---

## 2. Backend architecture

### 2.1 One direction of flow

```
HTTP request
   ↓
CorsFilter → JwtAuthenticationFilter → AuthorizationFilter    (security/)
   ↓
DispatcherServlet
   ↓
@RestController  (controller/)   ← request DTO + @Valid, returns response DTO + status
   ↓
@Service         (service/impl)  ← business rules, @Transactional, Cloudinary cleanup
   ↓
@Repository      (repository/)   ← Spring Data JPA interfaces
   ↓
MySQL
   ↑
@RestControllerAdvice (exception/) ← converts every exception into one JSON error shape
```

### 2.2 Package responsibilities

| Package | Contains | Rule it enforces |
|---|---|---|
| `entity/` | `User`, `Role`, `Category`, `Photo`, `Memory`, `TimelineEvent`, `SpecialDate`, `Message` | Never serialized. No entity ever leaves the HTTP layer. |
| `dto/request/` | `LoginRequest`, `PhotoRequest`, `CategoryRequest`, … | Only client-writable fields → blocks mass assignment (`id`, `createdAt` can't be forged) |
| `dto/response/` | `AuthResponse`, `PhotoResponse`, `UserResponse`, `ApiError`, `PageResponse<T>` | Only client-visible fields → `UserResponse` has no password hash |
| `mapper/` | Static `toEntity` / `toResponse` / `applyTo` | One place for conversions; controllers stay 3–5 lines |
| `repository/` | 8 `JpaRepository` interfaces + custom `@Query` | The only package aware of SQL |
| `service/` + `service/impl/` | Interfaces and implementations | All rules: unique slugs, guarded deletes, ownership, storage calls |
| `controller/` | 9 REST classes | Parsing, validation, status codes. No business logic. |
| `security/` | `JwtService`, `JwtAuthenticationFilter`, `UserDetailsServiceImpl` | Token lifecycle and `SecurityContext` population |
| `config/` | `SecurityConfig`, `CorsConfig`, `StorageConfig`, `CloudinaryConfig`, `DataSeeder` | Wiring only |
| `exception/` | `NotFoundException`, `ConflictException`, `GlobalExceptionHandler` | One error contract |
| `storage/` | `ImageStorageService`, `ImageValidator`, `CloudinaryStorageService`, `LocalFileStorageService`, `StoredImage` | All vendor code isolated; swapping providers = one new class + one decision in `StorageConfig` |

### 2.3 The single error contract

```json
{
  "timestamp": "2026-12-13T14:48:12.004Z",
  "status": 400,
  "error": "Bad Request",
  "message": "Validation failed",
  "path": "/api/photos",
  "fieldErrors": { "title": "Title is required", "dateTaken": "must be a past date" }
}
```

`fieldErrors` appears only for `@Valid` failures — exactly what React forms consume to highlight the
right input. Everything else (`404`, `409`, `500`) returns the same keys with `fieldErrors` omitted.

### 2.4 Status codes

| Situation | Code |
|---|---|
| Read OK | 200 |
| Created | 201 + `Location` |
| Deleted | 204 |
| Validation failed | 400 |
| Missing / invalid / expired token | 401 |
| Valid token, wrong role | 403 |
| Not found | 404 |
| Business conflict (duplicate name, category in use) | 409 |
| Upload too large / unsupported type | 413 / 415 |
| Unexpected | 500 (generic message; details go to logs only) |

---

## 3. Security architecture (JWT)

### 3.1 Login

```
React                       Spring Boot                                 MySQL
  │ POST /api/auth/login {email, password}                                │
  ├────────────────────────────►│                                        │
  │                             ├─ findByEmail ────────────────────────► │
  │                             │◄──────────── user + BCrypt hash ────────┤
  │                             ├─ BCryptPasswordEncoder.matches(raw,hash)│
  │                             ├─ claims: sub=email, role=ADMIN, uid     │
  │                             ├─ sign HS256 with JWT_SECRET, exp=24h    │
  │◄── 200 { token, tokenType:"Bearer", expiresIn, user } ───────────────┤
  │ store token in localStorage
```

### 3.2 Every subsequent request

```
Axios interceptor adds  Authorization: Bearer <token>
        ↓
JwtAuthenticationFilter   extract → verify signature → check expiry → load UserDetails → set Authentication(ROLE_ADMIN)
        ↓
AuthorizationFilter       /api/auth/**            permitAll
                          GET  content endpoints  permitAll
                          POST/PUT/DELETE content hasRole('ADMIN')
                          /api/uploads/**, /api/admin/**  hasRole('ADMIN')
        ↓
Controller
```

**Filter ordering is the classic JWT bug:** our filter must be registered **before**
`UsernamePasswordAuthenticationFilter` (there is no form login, so it is disabled), and it must
**never throw** on a malformed token — it clears the context and lets `AuthorizationFilter` emit a
clean 401 or 403. A filter that throws produces confusing 500s.

### 3.3 Token storage trade-off, stated openly

Stored in `localStorage` and attached by an Axios request interceptor. Cost: an XSS bug could read it.
Mitigations: no `dangerouslySetInnerHTML`, 24 h expiry, `401` interceptor that wipes auth and
redirects to `/login`, strict CSP in production. A cookie-based flow resists XSS better but needs
CSRF protection and SameSite tuning — unjustified complexity for a two-person site.

### 3.4 Secrets

`JWT_SECRET` (≥ 32 chars), `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`,
`DB_PASSWORD`. Read from environment or `application-local.properties` (git-ignored). The committed
`application.properties` holds placeholders only. No secret appears in git, README, logs, or errors.

---

## 4. Image pipeline (Cloudinary)

### 4.1 Two-step upload — and why

```
STEP 1  Admin selects a file
  React ── POST /api/uploads/image (multipart + Bearer) ─► Spring
       validate: size ≤ 300 MB, MIME ∈ {jpeg,png,webp}, extension cross-checked
       Spring ── upload(bytes, folder="our-little-world") ─► Cloudinary
       Cloudinary ─► { secure_url, public_id, width, height, format }
  React ◄── 201 { url, publicId, width, height, format }
       → the form preview now shows the real CDN URL

STEP 2  Admin fills title / description / category / dateTaken → Save
  React ── POST /api/photos {..., imageUrl, publicId, width, height} ─► Spring
       one INSERT. Done.
```

Why not one multipart request that saves immediately: an abandoned form would leave a photo row with
no title, and a failed save would leave a paid-for asset nobody references. Upload-first means a bad
form writes nothing, and the preview is byte-identical to what visitors will see.

Known trade-off: uploading and then closing the browser leaves an unreferenced asset. Acceptable at
this scale; Phase 12 adds a cleanup utility that lists Cloudinary `publicId`s absent from `photos`.

### 4.2 Delete

`DELETE /api/photos/{id}` → delete row → Cloudinary `destroy(publicId)` → 204.
If Cloudinary fails: log a warning, still return 204. A stale remote asset must never block the admin.

### 4.3 Folder strategy

Everything under `our-little-world/` in Cloudinary, so dev assets can be wiped without touching other
projects on the same account.

---

## 5. Database relationships

### 5.1 Conceptual ERD

```
      roles                        categories
   role_id (PK)                   category_id (PK)
   name (UNIQUE)                  name, slug (UNIQUE), description
        │ 1                              │ 1
        │                                │
        │ N                              │ N   photo.category_id NULLABLE
      users                            photos ──────────┐
   user_id (PK)                  photo_id (PK)           │
   email (UNIQUE)                title, description      │
   password (BCrypt)             image_url, public_id    │
   role_id (FK)                  width, height, format   │
   created_at, updated_at        date_taken, location    │
                                 is_featured             │
                                 category_id (FK)        │
                                        │ 1              │ 1
                          ┌─────────────┴──────┐         │
                          │ N                  │ N       │
                      memories          timeline_events  │
                  memory_id (PK)       event_id (PK)      │
                  title, description   title, description │
                  date_taken           event_date         │
                  photo_id (FK NULL)◄────────────────────┘
                                                      
          special_dates                     messages
       special_date_id (PK)             message_id (PK)
       title, date, type                author, content
       recurring, description           display_date
       (no FK — standalone)             (no FK — standalone)
```

### 5.2 Every relationship, and why it is shaped that way

| Relationship | Cardinality | Why |
|---|---|---|
| `roles` → `users` | 1 : N | A role row is data, not an enum, so permissions can grow without a redeploy. One role per user keeps authorization a single lookup. |
| `categories` → `photos` | 1 : N, **nullable FK** | A photo can exist before it is categorised (fresh upload). When a category is deleted we set `photo.category_id = NULL` rather than deleting the photos — losing images because you tidied a label would be disastrous. |
| `photos` → `memories` | 1 : N, **nullable FK** | A memory is text first, photo second. `ON DELETE SET NULL` means deleting a photo never deletes the story attached to it. |
| `photos` → `timeline_events` | 1 : N, **nullable FK** | Same reasoning: the milestone survives without its picture. |
| `special_dates` | standalone | A date has no owner row and no dependencies. It is a title, a date, a type, a flag. Adding FKs here would only add joins. |
| `messages` | standalone, `author` is text | Notes are *content the couple writes* ("— Alex", "— Mum"), not accounts. Tying them to `users` would force you to create a user for everyone you quote. |
| `users` → content | **no link** | This is a two-admin site; content is not attributed or audited. Adding `created_by` later is one nullable column plus a mapper change — deliberately deferred, not forgotten. |

### 5.3 The many-to-many question, answered

You asked for "many-to-many where appropriate". In this domain it is **not appropriate in v1**, and
this is a design decision rather than an omission:

- The gallery filter is "pick one category" (chips). One badge per photo card. Single `category_id`
  is exactly the shape the UI needs.
- The admin photo form uses one `<select>`. An M2M would need a multi-select with chip removal —
  more UI, more validation, more bugs, for a feature nobody asked for.

**Exact upgrade path if you ever want it:** create `photo_categories (photo_id, category_id)` with a
composite PK, drop `photos.category_id`, and change `PhotoResponse` to `List<CategoryResponse>`. The
React change is limited to the badge row and the form's select. Nothing else in the app is aware of
the difference. Roughly a 1-hour change when you need it.

### 5.4 Timestamps and indexes

- All 8 tables: `created_at` (auto), `updated_at` (auto via `@UpdateTimestamp`).
- `photos` additionally keeps `date_taken` — the **memory date** the couple chooses — separate from
  `created_at` (upload time). The public gallery displays `date_taken`; the admin table can sort by either.
- Indexes: `users.email` (unique), `roles.name` (unique), `categories.slug` (unique),
  `photos.category_id`, `photos.date_taken`, `photos.is_featured`, `photos.public_id`,
  `timeline_events.event_date`, `special_dates.date`.
- Charset `utf8mb4` throughout so emoji survive in titles and notes.

*Full column-level DDL is Phase 3.*

---

## 6. REST API surface

| Method | Path | Auth | Purpose |
|---|---|---|---|
| POST | `/api/auth/login` | public | email + password → token |
| GET | `/api/auth/me` | any token | current admin profile |
| GET | `/api/photos` | public | paged list; `?page&size&sort&q&categoryId&featured` |
| GET | `/api/photos/{id}` | public | one photo |
| POST | `/api/photos` | ADMIN | create |
| PUT | `/api/photos/{id}` | ADMIN | update |
| DELETE | `/api/photos/{id}` | ADMIN | delete + Cloudinary destroy |
| POST | `/api/uploads/image` | ADMIN | multipart → `{ url, publicId, width, height, format }` |
| GET/POST/PUT/DELETE | `/api/categories[/{id}]` | GET public · writes ADMIN | category CRUD (+ `photoCount`) |
| GET/POST/PUT/DELETE | `/api/memories[/{id}]` | GET public · writes ADMIN | memory CRUD |
| GET/POST/PUT/DELETE | `/api/timeline[/{id}]` | GET public · writes ADMIN | timeline CRUD |
| GET/POST/PUT/DELETE | `/api/special-dates[/{id}]` | GET public · writes ADMIN | special date CRUD |
| GET/POST/PUT/DELETE | `/api/messages[/{id}]` | GET public · writes ADMIN | message CRUD |
| GET | `/api/admin/stats` | ADMIN | 6 counts + 5 recent photos |
| GET | `/api/health` | public | liveness check used in Phase 4 |

### 6.1 Page envelope (stable, not Spring's raw `Page`)

```json
{
  "content": [ /* items */ ],
  "page": 0,
  "size": 10,
  "totalElements": 42,
  "totalPages": 5,
  "first": true,
  "last": false
}
```

Spring's default `Page` serialization is verbose and changes shape between versions. Mapping to this
fixed envelope keeps the React `DataTable` simple and future-proof.

### 6.2 Who paginates

- **Admin lists** — server-side (`Pageable`): search, sort, page. Data grows, queries must stay cheap.
- **Public gallery** — one call, `size=200`, filtered in memory. Instant chips beat a round-trip per
  click, and this site will never hold 10 000 photos. If it ever does, the paginated endpoint is
  already there.

---

## 7. Frontend architecture

### 7.1 Route tree

```
/                    PublicLayout
 ├── /               HomePage
 ├── /gallery        GalleryPage
 ├── /story          StoryPage
 ├── /dates          DatesPage
 └── /messages       MessagesPage
/login               LoginPage                    (no site chrome)
/admin               ProtectedRoute(ADMIN) → AdminLayout
 ├── /admin          DashboardPage
 ├── /admin/photos   PhotoListPage  · /new · /:id/edit
 ├── /admin/categories  CategoryListPage
 ├── /admin/memories    MemoryListPage · /new · /:id/edit
 ├── /admin/timeline    TimelineListPage · /new · /:id/edit
 ├── /admin/dates       DateListPage · /new · /:id/edit
 └── /admin/messages    MessageListPage · /new · /:id/edit
*                    NotFoundPage
```

Public pages are lazy chunks; admin pages are lazy **and** protected.

### 7.2 Layers

| Layer | Folder | Responsibility |
|---|---|---|
| Transport | `src/services/` | One Axios instance (`client.js`): base URL, token interceptor, `401` handler, network-error toast. One module per resource (`photos.js`, `categories.js`, …) exporting plain functions that return `res.data`. |
| Auth state | `src/context/AuthContext.jsx` | `{ user, token, isAuthenticated, isAdmin, login, logout }`, hydrated from `localStorage`, exposed via `useAuth()` |
| Server state | `src/hooks/useFetch.js`, `useMutation.js` | `{ data, loading, error, refetch }` — no Redux, no React Query needed at this size |
| UI state | local `useState` | modals, form fields, active filter — deliberately not global |
| Presentation | `src/components/` | `common/` (Button, Card, Input, Modal, Toast, Skeleton…), `public/`, `admin/` |
| Pages | `src/pages/{public,admin}/` | Compose components and call services. No bespoke styling. |
| Utils | `src/utils/` | `date.js`, `constants.js`, `cn.js`, `validators.js` |

### 7.3 Two-level error handling

1. **Global** (interceptor): things a page cannot know — expired token → logout + redirect; network
   down → "Connection lost. Is the backend running?".
2. **Local** (form): a `400` carrying `fieldErrors` maps each message onto its input. Never a generic
   banner above a form.

### 7.4 The four render states

Every list: **loading skeleton → error with retry → empty state → data**. A page missing any of the
four is not finished. This is where tutorial projects look broken on slow connections.

### 7.5 Component ↔ API trace (what "connect frontend and backend" actually means)

```
GalleryPage
  └─ useFetch(() => getPhotos({ size: 200 }))        hooks/useFetch.js
        └─ getPhotos(params)                        services/photos.js
              └─ api.get('/photos', { params })     services/client.js  (adds Bearer token)
                    └─ GET http://localhost:5173/api/photos
                          └─ Vite proxy → http://localhost:8080/api/photos
                                └─ PhotoController.getAll(@RequestParam…)
                                      └─ PhotoService.findAll(pageable)
                                            └─ PhotoRepository.findAll(spec, pageable)
                                                  └─ SELECT * FROM photos …
                    ◄── 200 { content:[…], totalElements, … }
        └─ data → GalleryGrid → PhotoCard × n
```

The page never knows Axios exists; the component never knows the URL. That separation is what makes
Phase 11 (integration) short instead of a rewrite.

---

## 8. Folder structure

```
/Users/thannunph/website/
├── docs/
│   ├── 01-requirements.md
│   ├── 02-architecture.md          ← this file
│   ├── 03-design-system.md         ← Phase 2
│   ├── 04-database-erd.md          ← Phase 3
│   └── sql/schema.sql, seed.sql    ← Phase 3
├── .gitignore
├── README.md                       (Phase 13)
│
├── backend/
│   ├── mvnw, mvnw.cmd, .mvn/wrapper/
│   ├── pom.xml
│   └── src/
│       ├── main/java/com/ourlittleworld/
│       │   ├── OurLittleWorldApplication.java
│       │   ├── config/          SecurityConfig, CorsConfig, CloudinaryConfig, DataSeeder
│       │   ├── controller/      Auth, Photo, Category, Memory, Timeline,
│       │   │                    SpecialDate, Message, Upload, AdminStats, Health
│       │   ├── dto/
│       │   │   ├── request/     LoginRequest, PhotoRequest, CategoryRequest, …
│       │   │   └── response/    AuthResponse, PhotoResponse, ApiError, PageResponse
│       │   ├── entity/          Role, User, Category, Photo, Memory,
│       │   │                    TimelineEvent, SpecialDate, Message
│       │   │   └── enums/       RoleName, DateType
│       │   ├── exception/       GlobalExceptionHandler, NotFoundException, ConflictException
│       │   ├── mapper/          PhotoMapper, CategoryMapper, …
│       │   ├── repository/      *Repository (8)
│       │   ├── security/        JwtService, JwtAuthenticationFilter, UserDetailsServiceImpl
│       │   ├── service/         interfaces + impl/
│       │   └── storage/         ImageStorageService, ImageValidator, CloudinaryStorageService, LocalFileStorageService
│       ├── main/resources/
│       │   ├── application.properties
│       │   └── application-local.properties     (git-ignored: real secrets)
│       └── test/java/com/ourlittleworld/        service + controller tests
│
└── frontend/
    ├── index.html, package.json, vite.config.js
    ├── tailwind.config.js, postcss.config.js    (Tailwind v3 — pinned in Phase 8)
    ├── .env.local                               VITE_API_URL
    └── src/
        ├── main.jsx, App.jsx, index.css
        ├── services/          client.js, photos.js, categories.js, memories.js,
        │                      timeline.js, specialDates.js, messages.js, auth.js, uploads.js
        ├── context/           AuthContext.jsx, ToastContext.jsx
        ├── hooks/             useAuth.js, useFetch.js, useMutation.js,
        │                      useDisclosure.js, useMediaQuery.js, useDebounce.js
        ├── layouts/           PublicLayout.jsx, AdminLayout.jsx
        ├── routes/            AppRoutes.jsx, ProtectedRoute.jsx, ScrollToTop.jsx
        ├── components/
        │   ├── common/        Button, Card, Input, Textarea, Select, Modal,
        │   │                  ConfirmationModal, Toast, Chip, Skeleton, EmptyState,
        │   │                  SectionTitle, Spinner, Badge
        │   ├── public/        Navbar, Footer, Hero, PhotoCard, PolaroidCard,
        │   │                  GalleryGrid, PhotoModal, MemoryCard, Timeline,
        │   │                  DateCard, Countdown, FloatingHearts
        │   └── admin/         AdminSidebar, AdminNavbar, DashboardCard, DataTable,
        │                      ImageUpload, FormField, TableActions, Pagination
        ├── pages/
        │   ├── public/        HomePage, GalleryPage, StoryPage, DatesPage, MessagesPage
        │   ├── admin/         DashboardPage, PhotoListPage, PhotoFormPage,
        │   │                  CategoryListPage, MemoryListPage, MemoryFormPage,
        │   │                  TimelineListPage, TimelineFormPage, DateListPage,
        │   │                  DateFormPage, MessageListPage, MessageFormPage
        │   ├── LoginPage.jsx
        │   └── NotFoundPage.jsx
        ├── assets/            fonts, heart.svg, placeholder.png
        └── utils/             date.js, constants.js, cn.js, validators.js
```

**Naming:** Java `PascalCase` classes, `camelCase` methods; DB `snake_case` (Hibernate's physical
naming strategy does the mapping); React `PascalCase.jsx`, `camelCase.js`; pages end in `Page`;
admin UI lives in `components/admin` + `pages/admin` rather than a second top-level app, so both
sides share one router, one AuthContext, and one component library.

---

## 9. Configuration and ports

| Thing | Dev value | Override |
|---|---|---|
| Frontend | `http://localhost:5173` | `VITE_API_URL` |
| Backend | `http://localhost:8080` | `server.port` |
| MySQL | `localhost:3306/ourlittleworld` | env `DB_URL` / `DB_USER` / `DB_PASSWORD` |
| CORS | `http://localhost:5173` | `app.cors.allowed-origins` |
| JWT | secret ≥ 32 chars, 24 h | `JWT_SECRET`, `app.jwt.expiration-ms` |
| Upload | 300 MB max | `app.upload.max-mb` (multipart limits sit slightly above it) |

Activate local secrets with `--spring.profiles.active=local`.

---

## 10. Terminal commands for Phase 1

Only version control belongs to this phase — no code is generated yet.

```bash
cd /Users/thannunph/website

# 1. Verify the toolchain
node -v          # v24.x
java -version    # 17.x
brew --version

# 2. Start version control (do this before any code exists)
git init

# 3. Confirm nothing is tracked yet
git status
```

Phase 4 will add the Maven Wrapper (`./mvnw`), Phase 5 installs MySQL
(`brew install mysql && brew services start mysql`), Phase 8 scaffolds Vite. **No other commands are
needed right now** — generating a React app or a Spring project before the database is designed
creates work you would throw away.

---

## 11. Definition of done for Phase 1

- [x] Requirements, acceptance criteria, and 18 traceable FRs written
- [x] 13 locked decisions recorded
- [x] System topology, request flow, and package responsibilities documented
- [x] JWT flow, filter ordering, storage trade-off, secrets policy documented
- [x] Cloudinary upload/delete pipeline specified with its trade-off
- [x] All database relationships explained, including why there is no M2M and how to add one
- [x] API surface and page envelope fixed
- [x] Route tree, state strategy, error strategy, four render states specified
- [x] Complete folder structure with a purpose for every directory
- [ ] **You confirm this phase** → then Phase 2: design system, palette, typography, component specs and wireframes for all 12 screens
