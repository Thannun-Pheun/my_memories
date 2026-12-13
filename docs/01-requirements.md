# Our Little World ❤️ — Phase 1: Requirements & Scope

> **Historical.** This document describes the retired Spring Boot + MySQL build. The app that runs today
> is React + Firebase only — see `README.md` at the repository root.

**Deliverable of Phase 1.** Read this before Phase 2 (UI/UX) begins.
Companion document: `02-architecture.md` (system design, folder structure, database relationships).

---

## 1. Product summary

A romantic digital scrapbook for one couple. Strangers can browse photos, the story, special dates,
and notes. Only the couple — logged in as **ADMIN** — can add or change content through a separate
dashboard. All content lives in MySQL and is served by Spring Boot over JSON. Images live on
Cloudinary; MySQL stores only the URLs and metadata.

**The product promise:** every byte of visible content comes from the database. There is no
hardcoded sample data in the final build. Seed rows exist only to develop against, and are
replaceable by real content from the dashboard.

---

## 2. Decisions locked in Phase 1

| # | Decision | Value / rationale |
|---|---|---|
| D1 | Name | **Our Little World ❤️** — wordmark "Our Little World", heart as a decorative accent, not inside the text |
| D2 | Image storage | Behind one `ImageStorageService` interface: **Cloudinary** when credentials exist, **local disk** (`backend/uploads/`, served at `/media/**`) otherwise, so uploads work before any account is created |
| D3 | Database | MySQL 8 via Homebrew, schema `ourlittleworld`, local user `root` |
| D4 | Admin account | Created by a startup seeder. Email `thannunph@gmail.com`, password stored as a BCrypt hash. Both are configurable via `app.admin.email` / `app.admin.password` (`ADMIN_EMAIL` / `ADMIN_PASSWORD`) |
| D5 | UI language | English |
| D6 | Workflow | One phase per turn. I stop after each phase and wait for your confirmation |
| D7 | Icons | **lucide-react** for all UI icons. One custom SVG heart for ambient decoration (Lucide hearts are flat and read as "app icon", not "romance") |
| D8 | Category model | A photo belongs to **exactly one** category (nullable → "Uncategorised"). No many-to-many in v1 — see `02-architecture.md` §5.4 for the reasoning and the exact upgrade path |
| D9 | Gallery layout | **Grid is the default; a Masonry toggle** is available. Masonry uses CSS columns (`break-inside-avoid`), so no JS layout library |
| D10 | Admin tables | Server-side paging/sort/search via Spring `Pageable`; the API returns a stable page envelope, not Spring's raw `Page` JSON |
| D11 | Dashboard KPIs | 6 cards: photos, categories, memories, timeline events, special dates, messages |
| D12 | Frontend folders | `services/` for Axios modules, `components/{common,public,admin}`, `pages/{public,admin}`. Admin is a route subtree, not a second Vite app |
| D13 | Two dates per photo | `dateTaken` (the memory date, editable, shown publicly) **and** `createdAt` (upload timestamp, system). The gallery shows `dateTaken`; the admin table sorts by either |

---

## 3. Actors and permissions

| Actor | Public pages | Write APIs | Admin UI |
|---|---|---|---|
| **Visitor** | ✅ full access | ❌ 401 | ❌ redirect to `/login` |
| **ADMIN** | ✅ | ✅ | ✅ |
| **USER** (second account, future use) | ✅ | ❌ 403 | ❌ redirect to `/login` |

The backend is the gatekeeper. Hiding the admin link in React is cosmetic and is never the only defence.

---

## 4. Public website requirements

Five pages, one shared layout (navbar + footer), one shared visual language (defined in Phase 2).

### 4.1 Home `/`

| Block | Requirement |
|---|---|
| Hero | Site title `Our Little World`, one-line welcome, *Explore Memories* (→ `/gallery`) and *Our Story* (→ `/story`) buttons, soft gradient background, subtle floating hearts |
| Couple intro | Two overlapping polaroid photos, a short paragraph, and 3 stat chips (years together · photos · special dates) |
| Featured photos | 3–6 photos flagged `featured`, in photo cards, with *View all* |
| Next special date | Live countdown to the nearest upcoming special date |
| Quick navigation | Three large tiles: Our Story · Our Gallery · Little Notes |

**Done when:** renders correctly at 375 / 768 / 1440 px; every section has a graceful empty state; the countdown is computed from dates, not hardcoded text.

### 4.2 Our Gallery `/gallery`

- Responsive **grid** (1 / 2 / 3 columns) with a **masonry toggle**.
- Polaroid-style cards: image, title, description, `dateTaken`, category badge. Hover: lift + image zoom 1.03.
- **Category filter chips** with counts. Filtering is instant and client-side (photos are fetched once).
- **Preview modal**: large image, full title/description, date, category, prev/next, `←`/`→` keys, `Esc`, backdrop click, focus trapped and restored.
- **Done when:** modal has exactly one instance mounted; edge arrows are disabled (no wrap); skeletons while loading; friendly retry card on error.

### 4.3 Our Story `/story`

- Vertical timeline of milestones, newest first, alternating sides on desktop, single rail on mobile.
- Each event: date, title, description, optional attached photo.
- Scroll-reveal animation runs **once** per item.
- **Done when:** dot markers stay aligned with the rail at every breakpoint; empty state reads "Our story is still being written."

### 4.4 Special Dates `/dates`

- Hero countdown for the next upcoming date (days / hours / minutes).
- Cards grouped: **Upcoming** ascending, **Past** descending, separated by a divider.
- Fields: title, date, `type` (`ANNIVERSARY | BIRTHDAY | MEMORY | OTHER`), `description`, `recurring`.
- Recurring dates roll to next year automatically; past non-recurring dates show "N days ago".
- **Done when:** countdown is timezone-stable (`LocalDate` on the backend), and no date appears twice across the upcoming/past groups.

### 4.5 Memory Messages `/messages`

- Grid of note cards: handwritten accent text, author name, optional date, decorative quote mark, slight deterministic tilt.
- Long notes clamp to 6 lines with an expand action.
- **Done when:** cards never split across masonry columns; empty state exists.

### 4.6 Shared public behaviour

Loading skeletons, error cards with retry, empty states, `prefers-reduced-motion` respected, focus rings everywhere, images lazy-loaded with fixed aspect ratios.

---

## 5. Admin dashboard requirements

### 5.1 Access

- `/login` public; every `/admin/*` route wrapped in `ProtectedRoute` requiring `ROLE_ADMIN`.
- Expired/invalid token → interceptor clears auth → `/login` with a "session expired" notice.

### 5.2 Pages

| Route | Page | Key contents |
|---|---|---|
| `/login` | Login | email, password with show/hide, inline error, back-to-site link |
| `/admin` | Dashboard | 6 KPI cards, recent uploads strip (last 5), quick actions |
| `/admin/photos` | Photo Management | table (thumb, title, category, memory date, featured, actions) + *New photo* |
| `/admin/photos/new`, `/:id/edit` | Photo form | image upload with live preview, title, description, category, `dateTaken`, location, featured toggle |
| `/admin/categories` | Category Management | list with photo counts, create/edit modal, delete guarded by photo count |
| `/admin/memories` | Memory Management | table + form (title, description, `dateTaken`, attach existing photo) |
| `/admin/timeline` | Timeline Management | table sorted by event date + form (title, description, date, attach photo) |
| `/admin/dates` | Special Dates Management | table + form (title, date, type, recurring, description) |
| `/admin/messages` | Messages Management | table + form (author, text, date) |

### 5.3 Every list page must support

Search (debounced 300 ms) · category/type filter where relevant · sort by date/title · pagination (10 per page) with "Showing 1–10 of 42" · loading skeleton · empty state · success/error toast after mutations · stacked card layout instead of a sideways-scrolling table on phones.

### 5.4 Guarded behaviours (these are the details that make it professional)

| Action | Behaviour |
|---|---|
| Delete anything | `ConfirmationModal` first; never `window.confirm` |
| Delete a category with photos | **409 Conflict**, clear message, no orphaned photos |
| Delete a photo | DB row removed, then Cloudinary `destroy(publicId)`; failure is logged, never blocks the admin |
| Create a duplicate category name | **409** with the field highlighted |
| Submit an invalid form | Inline field errors from the server's `fieldErrors`, not a generic banner |
| Any successful mutation | The affected list refetches — no stale rows on screen |

---

## 6. Functional requirements (traceability)

| ID | Requirement | Phase |
|---|---|---|
| FR-01 | Visitor can read all 5 public pages | 9 |
| FR-02 | Visitor can filter photos by category instantly | 9 |
| FR-03 | Visitor can open and keyboard-navigate a photo preview modal | 9 |
| FR-04 | Home and `/dates` show a live countdown to the next special date | 9 |
| FR-05 | Admin logs in with email + password, receives a JWT | 7 |
| FR-06 | JWT required for admin routes; expiry → re-login | 7, 10 |
| FR-07 | Non-ADMIN token rejected with 403 on writes; no token → 401 | 7 |
| FR-08 | Photos: create (with Cloudinary upload), read, update, delete | 6, 10 |
| FR-09 | Categories: create, read, update, delete (guarded) | 6, 10 |
| FR-10 | Memories: create, read, update, delete | 6, 10 |
| FR-11 | Timeline events: create, read, update, delete | 6, 10 |
| FR-12 | Special dates: create, read, update, delete | 6, 10 |
| FR-13 | Messages: create, read, update, delete | 6, 10 |
| FR-14 | Dashboard returns 6 counts + 5 recent photos | 6, 10 |
| FR-15 | All list endpoints paginate, sort, and search server-side | 6 |
| FR-16 | Validation errors return one consistent JSON shape with `fieldErrors` | 6 |
| FR-17 | Every list view renders loading / error / empty / data states | 11 |
| FR-18 | Image upload validated: ≤ 300 MB, jpeg/png/webp only | 6 |

---

## 7. Non-functional requirements

**Responsive** — mobile-first; `sm 640 / md 768 / lg 1024 / xl 1280`; no horizontal scroll at 320 px.

**Accessibility** — WCAG AA contrast; one `<h1>` per page; labelled inputs; `aria-invalid` + `aria-describedby` on errors; focus trapped in modals; visible focus rings; colour never the sole signal; `prefers-reduced-motion` honoured.

**Performance** — route-level code splitting; images `loading="lazy"` + `decoding="async"` with fixed aspect ratios; public gallery fetches once (≤ 200 photos) and filters in memory; admin lists are paged.

**Security** — BCrypt hashing; stateless HS256 JWT (24 h) in `Authorization: Bearer`; role checks on every write endpoint; Bean Validation on every request DTO; CORS allow-list; uploads validated by size + MIME + extension and stored under a generated UUID name; secrets only in environment or `application-local.properties` (git-ignored).

**Maintainability** — backend `controller → service → repository`, DTOs in and out, one `@RestControllerAdvice`; frontend `services/` for transport, `hooks/` for server state, presentational components with no fetch logic inside them.

---

## 8. Out of scope for v1

Visitor accounts, comments, likes, video, music, multi-admin invitation UI, full-text search beyond title/description, email notifications, i18n, Cloudinary transformation presets beyond automatic format/quality, a second language.

---

## 9. Phase roadmap (your 13 phases, with "done" definitions)

| Phase | Deliverable | Done when |
|---|---|---|
| **1 — Architecture & requirements** | This file + `02-architecture.md` | You confirm scope, decisions D1–D13, folder structure, and DB relationships |
| **2 — UI/UX & page layouts** | `03-design-system.md`: palette tokens, type scale, component specs, wireframes for 12 screens, motion rules | You approve the look and every wireframe |
| **3 — Database design & ERD** | `04-database-erd.md` + `sql/schema.sql` + `sql/seed.sql` | ERD matches this scope; DDL runs clean on MySQL; relationships documented |
| **4 — Spring Boot setup** | `backend/` skeleton, `./mvnw spring-boot:run`, `/api/health` → `{"status":"UP"}` | App starts on :8080 without warnings |
| **5 — MySQL integration** | JPA config, 8 entities, 8 repositories, tables created, seeder roles/admin | `SHOW TABLES` lists 8 tables; role + admin rows exist |
| **6 — REST API** | 9 controllers, services, DTOs, mappers, validation, global error handler | Every endpoint verified by `curl`; invalid input returns `fieldErrors` |
| **7 — Auth & security** | JWT service, filter, `SecurityConfig`, protected writes | Login returns a token; 401 without it; 403 without ADMIN; 200 with ADMIN |
| **8 — React setup** | Vite app, Tailwind tokens, router, layouts, Axios client, AuthContext | App runs on :5173 with the Phase 2 design tokens applied; `/api` proxy works |
| **9 — Public website** | Home, Gallery, Story, Dates, Messages (+ modals, countdown, animations) | All 5 pages reviewed at 3 breakpoints against real API data |
| **10 — Admin dashboard & CRUD** | Login, protected routes, dashboard, 6 CRUD modules | Every CRUD flow works end-to-end in the browser |
| **11 — Integration** | Skeletons, empty states, toasts, error mapping, refetch-after-mutate | No console errors; no stale rows; every FR-17 state observed |
| **12 — Testing & debugging** | Backend service/controller tests, manual smoke checklist | Tests pass; checklist signed off |
| **13 — Deployment** | Vercel (frontend) + Railway/Render (backend + MySQL) + Cloudinary, env var guide | Public URL works with real data; admin login works in production |

---

## 10. Assumptions and risks

| Risk | Mitigation |
|---|---|
| MySQL root has a password you don't know | Phase 5 supports both cases; the password goes only into `application-local.properties` |
| Cloudinary keys missing | App fails fast at startup with a readable message; keys are never committed |
| Free-tier Cloudinary quota | 300 MB accepted by the app, automatic compression, `destroy` on delete. Note Cloudinary enforces its own per-file ceiling, which may be lower |
| Photos look empty during review | `seed.sql` in Phase 3 provides realistic placeholder rows; replaced by real content later |
| Long phase reduces momentum | Each phase ends runnable — you can see something working after Phase 4, not Phase 9 |
