# Our Little World ❤️

A small, private website for keeping a couple's memories: photos, the story so far, the dates that
matter, and little notes to each other. Everything shown on the public pages comes from **Firebase** —
nothing is hard-coded — so whatever you change in the admin dashboard shows up on the site immediately.

**React + Vite + Tailwind** on the front, **Firebase Auth + Firestore + Cloud Storage** behind it. There
is no server to start: the browser talks to Firebase directly, and `firestore.rules` / `storage.rules`
decide who may write.

> The earlier **Spring Boot + JWT** version was removed — the frontend is the whole app now. Its source is
> archived in `archive/legacy-backend.tar.gz`, and the old uploaded photos in `archive/photos/`.

---

## What is inside

**Public site**

| Page | Path | What it does |
| --- | --- | --- |
| Home | `/` | Hero, featured photos, live countdown to the next special date |
| Gallery | `/gallery` | Grid **or** masonry polaroid view, category filters, search, lightbox |
| Our Story | `/story` | Vertical timeline of milestones |
| Special Dates | `/special-dates` | Recurring dates with a live day/hour countdown |
| Messages | `/messages` | Note cards to each other |

**Admin** (`/admin`, login required)

- Dashboard with six live counters (photos, categories, memories, timeline, special dates, messages)
- Data tables with search, filtering and pagination
- Full create / edit / delete for every content type
- Photo upload to Firebase Storage (with a local-validation pre-check)
- Firebase Auth email/password login; **every write is enforced by the security rules**, not just hidden in the UI

---

## Requirements

- **Node.js 18+** and npm
- A **Firebase project** (creating one is free; Storage needs the Blaze plan — see below)

---

## Quick start

### 1. Create the Firebase project

1. [console.firebase.google.com](https://console.firebase.google.com) → **Add project**.
2. In the project: **Project settings → Your apps → Add app → Web**, then copy the `firebaseConfig`
   object it prints.
3. **Authentication → Sign-in method → Email/Password → Enable**, then **Users → Add user** with your
   email and a password. That account is the admin login.
4. **Firestore Database → Create database**, then the **Rules** tab → paste `firestore.rules` from this
   repo and publish.
5. **Storage → Get started**. ⚠️ A new Firebase project needs the **Blaze (pay-as-you-go)** plan before
   a Storage bucket can be created. A couple's gallery stays inside the free quota (5 GB stored, 1 GB
   downloaded per day) but a card has to be on file. Then the **Rules** tab → paste `storage.rules`.

### 2. Point the app at it

```bash
cd frontend
cp .env.example .env.local      # paste the six values from step 2 above
npm install
npm run dev
```

- App: http://localhost:5173
- Admin: http://localhost:5173/admin — sign in with the user from Firebase → Authentication
- No backend, no port 8080: Firestore, Storage and Auth are called straight from the browser.

If the `VITE_FIREBASE_*` values are missing, the app renders a setup screen listing exactly which ones
are empty instead of failing silently. `.env.local` is git-ignored; `.env.example` documents the keys.

### 3. Publish the security rules (or paste them in the console)

```bash
npm i -g firebase-tools
firebase login
firebase deploy --only firestore:rules,storage --project <your-project-id>
```

`firebase.json` also configures Hosting: `npm run build` in `frontend/`, then `firebase deploy --only
hosting` publishes `frontend/dist` with SPA rewrites, so `/gallery` and `/admin/photos` survive a reload.

---

## Data model (Firestore)

| Collection | Fields |
| --- | --- |
| `photos` | `title`, `description`, `imageUrl`, `publicId` (Storage path), `width`, `height`, `format`, `dateTaken`, `location`, `featured`, `categoryId`, `createdAt` |
| `categories` | `name`, `slug`, `description`, `createdAt` — `photoCount` is computed on read |
| `memories` | `title`, `description`, `dateTaken`, `photoId` |
| `timeline` | `title`, `description`, `eventDate`, `photoId` |
| `specialDates` | `title`, `eventDate`, `type`, `recurring`, `description` |
| `messages` | `author`, `content`, `displayDate`, `createdAt` |

Photo upload is still two steps: the file goes to Storage (`photos/<uid>/<unique>.jpg`) and the document
stores the download URL plus the object path. Deleting a photo removes the Storage object, the Firestore
document, and nulls the `photoId` of any memory or milestone pointing at it — what `ON DELETE SET NULL`
used to do.

Permissions are deliberately simple: **read = anyone, write = any signed-in account**, which matches the
single-couple design. To lock writes to one person, set `VITE_FIREBASE_ADMIN_EMAILS=you@example.com` and
change both rules files to `request.auth.token.email == 'you@example.com'`.

---

## Archived Spring Boot version

`backend/` was the original **Spring Boot + JWT + H2/MySQL** API. It has been **deleted**: the axios layer
(`src/services/http.js`) and `VITE_API_URL` are gone, and the data layer is now `src/services/db.js` +
`src/services/content.js` over Firestore. Two things were kept before it went:

| Archived path | What it is |
| --- | --- |
| `archive/legacy-backend.tar.gz` | The whole `backend/` folder — Java sources, `pom.xml`, resources, H2 file database |
| `archive/photos/2026/12/*.jpg` | The five photos that were uploaded to the old local-disk storage |

```bash
mkdir -p /tmp/olw && tar -xzf archive/legacy-backend.tar.gz -C /tmp/olw   # only if you want it back
```

---

## Project layout

```
frontend/src/
  pages/public/   Home, Gallery, Story, SpecialDates, Messages, NotFound
  pages/admin/    Login, Dashboard, Manage{Photos,Categories,Memories,Timeline,SpecialDates,Messages}
  components/     public/, admin/, common/ (Layout, Modal, Feedback, ProtectedRoute, FirebaseSetupNotice)
  context/        AuthContext (mirrors Firebase Auth), ToastContext, ThemeContext
  lib/            firebase.js — the SDK singletons and the optional admin allowlist
  services/       db (Firestore helpers), content (photos + CRUD + Storage uploads), auth
  hooks/ utils/   useFetch, useTableState, date formatting

firestore.rules     read = anyone, write = signed-in account
storage.rules       photos/ read = anyone, write = signed-in account, ≤ 300 MB
firebase.json       rules + Hosting config (frontend/dist, SPA rewrites)
frontend/.env.example   the six VITE_FIREBASE_* keys to copy into .env.local

docs/
  01-requirements.md  02-architecture.md  03-database-erd.md  sql/  screenshots/
  (the three .md files describe the retired Spring Boot design — history, not the current app)
archive/
  legacy-backend.tar.gz   the deleted backend/ folder, if you ever need it
  photos/2026/12/         the five photos uploaded before Firebase
scripts/
  dev.sh         start the dev server (npm run dev, log piped to logs/frontend.log)
```

---

## Design notes

- **Warm, quiet palette.** Cream paper, dusty rose accent, Playfair Display headings, Inter body,
  Caveat for handwritten touches. All tokens live in `frontend/tailwind.config.js`.
- **Three themes, one palette.** Light (warm paper), Dark (plum charcoal) and Night (near-black with
  amber ink) are plain CSS variables in `frontend/src/index.css`. A single `data-theme` attribute on
  `<html>` re-skins every `bg-cream` / `text-ink` / `border-rose-200` class, so the app contains no
  `dark:` variants at all. The choice is saved in `localStorage` (`olw.theme`), follows
  `prefers-color-scheme` until you pick one, and an inline script in `index.html` applies it before
  the first paint so there is no light flash on reload.
- **Contrast is measured, not guessed.** Solid actions use their own `--brand` / `--on-brand` pair
  (white on a deep rose in light, dark ink on a light rose in dark and night) because plain
  white-on-rose-500 only reaches 3.3:1. Every text token is at least 4.5:1 in all three themes.
- **Four states, always.** Every data view has loading skeletons, an error state with a retry, an
  empty state, and the data state. No bare spinners on white.
- **Motion respects the user.** `prefers-reduced-motion` disables the float/fade animations.
- **Rules are the gatekeeper.** The UI hides admin controls, but Firestore and Storage rules are what
  actually stop a write. Deleting a photo removes the Storage object and nulls the `photoId` of any
  memory or milestone that pointed at it.
- **Same service contract, different backend.** `photos.list()` still returns
  `{ content, page, size, totalElements, totalPages, first, last}` and the other collections still
  return plain arrays, so the pages did not have to change when Spring Boot was replaced by Firestore.
- **Route-level code splitting.** Each page is `React.lazy`-loaded and Firebase sits in its own cached
  chunk (≈120 kB gzipped), so a page load pays for the shell plus that one chunk, not the admin code.

---

## Build & deploy

```bash
cd frontend && npm run build      # → frontend/dist
firebase deploy --only hosting    # optional: serves the SPA with rewrites
```

---

## Known limitations

- **Storage needs the Blaze plan.** Firebase will not create a bucket on the free Spark plan. The
  monthly free quota (5 GB stored, 1 GB downloaded per day) still covers a personal gallery, but a card
  has to be on file.
- **Any signed-in account may write.** That is deliberate for a single-couple site and mirrors the old
  `ROLE_ADMIN` behaviour with one user. Set `VITE_FIREBASE_ADMIN_EMAILS` and tighten both rules files if
  more people will have accounts.
- **Validation lives in the browser and the rules.** Required fields, the image type and the 300 MB
  ceiling are checked client-side plus Storage's own limits; there is no server layer to re-validate.
  Acceptable for two people, not a public multi-user app.
- **Existing local photos are not migrated.** The five originals now live in `archive/photos/2026/12/` —
  re-upload them through Admin → Photos so they end up in Cloud Storage.
- **Photo lists are read whole and paged in memory.** Fine for hundreds of photos, and it avoids
  Firestore composite indexes for every search/category combination.
- The site is built for **one couple**: there is no per-user content scoping — anyone with an admin
  login can edit everything, and the public pages are open to anyone with the URL.
