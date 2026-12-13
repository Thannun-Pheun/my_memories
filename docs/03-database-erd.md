# Our Little World ❤️ — Phase 3: Database Design (ERD)

> **Historical.** These MySQL tables belonged to the retired Spring Boot backend. The current data model
> is six Firestore collections — see *Data model (Firestore)* in `README.md`.

**8 tables, MySQL 8, InnoDB, `utf8mb4`.** Reference DDL: `sql/schema.sql`.
Hibernate creates these tables in development (`ddl-auto=update`); the SQL file is the canonical
design and the thing you run in production.

---

## 1. ERD

```
┌──────────────┐
│    roles     │
│ id (PK)      │
│ name UNIQUE  │
└──────┬───────┘
       │ 1
       │
       │ N
┌──────┴────────┐          ┌──────────────────┐
│    users      │          │   categories     │
│ id (PK)       │          │ id (PK)          │
│ email UNIQUE  │          │ name UNIQUE      │
│ password      │          │ slug UNIQUE      │
│ role_id (FK)  │          └────────┬─────────┘
└───────────────┘                   │ 1
                                    │
                                    │ N   (category_id NULLABLE)
                          ┌─────────┴─────────┐
                          │      photos       │
                          │ id (PK)           │
                          │ image_url         │
                          │ public_id         │
                          │ date_taken        │
                          │ is_featured       │
                          │ category_id (FK)  │
                          └───┬───────────┬───┘
                              │ 1         │ 1
                    ┌─────────┘           └──────────┐
                    │ N                              │ N
          ┌─────────┴─────────┐          ┌───────────┴────────┐
          │     memories      │          │  timeline_events   │
          │ id (PK)           │          │ id (PK)            │
          │ photo_id (FK NULL)│          │ photo_id (FK NULL) │
          │ date_taken        │          │ event_date         │
          └───────────────────┘          └────────────────────┘

          ┌───────────────────┐          ┌────────────────────┐
          │  special_dates    │          │      messages      │
          │ id (PK)           │          │ id (PK)            │
          │ event_date        │          │ author             │
          │ type, recurring   │          │ content            │
          │ (no foreign keys) │          │ (no foreign keys)  │
          └───────────────────┘          └────────────────────┘
```

---

## 2. Columns

### `roles`
| Column | Type | Constraints |
|---|---|---|
| `id` | BIGINT | PK, AUTO_INCREMENT |
| `name` | VARCHAR(20) | NOT NULL, UNIQUE — `ROLE_ADMIN`, `ROLE_USER` |

### `users`
| Column | Type | Constraints |
|---|---|---|
| `id` | BIGINT | PK, AUTO_INCREMENT |
| `email` | VARCHAR(120) | NOT NULL, UNIQUE |
| `password` | VARCHAR(100) | NOT NULL — BCrypt hash (60 chars) |
| `display_name` | VARCHAR(80) | NULL |
| `role_id` | BIGINT | NOT NULL, FK → `roles.id`, `ON DELETE RESTRICT` |
| `enabled` | BOOLEAN | NOT NULL, DEFAULT TRUE |
| `created_at`, `updated_at` | DATETIME(6) | NOT NULL |

### `categories`
| Column | Type | Constraints |
|---|---|---|
| `id` | BIGINT | PK, AUTO_INCREMENT |
| `name` | VARCHAR(60) | NOT NULL, UNIQUE |
| `slug` | VARCHAR(80) | NOT NULL, UNIQUE (used in URLs/filters) |
| `description` | VARCHAR(255) | NULL |
| `created_at`, `updated_at` | DATETIME(6) | NOT NULL |

### `photos`
| Column | Type | Constraints |
|---|---|---|
| `id` | BIGINT | PK, AUTO_INCREMENT |
| `title` | VARCHAR(120) | NOT NULL |
| `description` | TEXT | NULL |
| `image_url` | VARCHAR(500) | NOT NULL — Cloudinary `secure_url` |
| `public_id` | VARCHAR(255) | NOT NULL — Cloudinary `public_id`, needed for delete/transform |
| `width`, `height` | INT | NULL — lets the frontend reserve space (no layout shift) |
| `format` | VARCHAR(10) | NULL |
| `date_taken` | DATE | NOT NULL — the **memory** date shown publicly |
| `location` | VARCHAR(120) | NULL |
| `is_featured` | BOOLEAN | NOT NULL, DEFAULT FALSE |
| `category_id` | BIGINT | NULL, FK → `categories.id`, `ON DELETE SET NULL` |
| `created_at`, `updated_at` | DATETIME(6) | NOT NULL — `created_at` = upload time |

### `memories`
| Column | Type | Constraints |
|---|---|---|
| `id` | BIGINT | PK, AUTO_INCREMENT |
| `title` | VARCHAR(120) | NOT NULL |
| `description` | TEXT | NOT NULL |
| `date_taken` | DATE | NOT NULL |
| `photo_id` | BIGINT | NULL, FK → `photos.id`, `ON DELETE SET NULL` |
| `created_at`, `updated_at` | DATETIME(6) | NOT NULL |

### `timeline_events`
| Column | Type | Constraints |
|---|---|---|
| `id` | BIGINT | PK, AUTO_INCREMENT |
| `title` | VARCHAR(120) | NOT NULL |
| `description` | TEXT | NULL |
| `event_date` | DATE | NOT NULL |
| `photo_id` | BIGINT | NULL, FK → `photos.id`, `ON DELETE SET NULL` |
| `created_at`, `updated_at` | DATETIME(6) | NOT NULL |

### `special_dates`
| Column | Type | Constraints |
|---|---|---|
| `id` | BIGINT | PK, AUTO_INCREMENT |
| `title` | VARCHAR(120) | NOT NULL |
| `event_date` | DATE | NOT NULL |
| `type` | VARCHAR(20) | NOT NULL — `ANNIVERSARY` / `BIRTHDAY` / `MEMORY` / `OTHER` |
| `recurring` | BOOLEAN | NOT NULL, DEFAULT FALSE — birthdays/anniversaries repeat yearly |
| `description` | TEXT | NULL |
| `created_at`, `updated_at` | DATETIME(6) | NOT NULL |

### `messages`
| Column | Type | Constraints |
|---|---|---|
| `id` | BIGINT | PK, AUTO_INCREMENT |
| `author` | VARCHAR(80) | NOT NULL — free text ("Alex", "Mum"), not a user FK |
| `content` | TEXT | NOT NULL |
| `display_date` | DATE | NULL — shown on the card; falls back to `created_at` |
| `created_at`, `updated_at` | DATETIME(6) | NOT NULL |

---

## 3. Relationship decisions (the part that matters)

| Relationship | Cardinality | Delete rule | Why |
|---|---|---|---|
| `roles` → `users` | 1 : N | `RESTRICT` | Deleting a role that still has users would lock people out. |
| `categories` → `photos` | 1 : N, nullable FK | `SET NULL` | Tidying labels must never delete photographs. A photo can also exist before it is categorised. |
| `photos` → `memories` | 1 : N, nullable FK | `SET NULL` | **Deleting a picture must not delete the story.** The memory falls back to text-only. |
| `photos` → `timeline_events` | 1 : N, nullable FK | `SET NULL` | Same safety rule for milestones. |
| `special_dates` | standalone | — | A date is a title + date + type. A FK would only add joins. |
| `messages` | standalone | — | Authors are people you quote, not accounts. |

**No many-to-many in v1** — one category per photo, matching the filter chips and the single
`<select>` in the admin form. Upgrade path (when you actually need multi-category photos): add a
`photo_categories` join table and change `PhotoResponse.category` to `categories`. One hour, and no
other part of the app notices.

**Two dates per photo** — `date_taken` (the memory date, editable, public) and `created_at` (upload
time, system). The gallery shows the former; the admin table can sort by either.

---

## 4. Indexes

| Table | Index | Reason |
|---|---|---|
| `users` | UNIQUE `email` | login lookup |
| `roles` | UNIQUE `name` | seeder lookup |
| `categories` | UNIQUE `name`, UNIQUE `slug` | guard duplicates, URL filtering |
| `photos` | `category_id` | filter by category |
| `photos` | `date_taken` | gallery + admin default sort |
| `photos` | `is_featured` | home page query |
| `photos` | `public_id` | orphan cleanup, delete path |
| `memories` | `date_taken` | sort |
| `timeline_events` | `event_date` | sort |
| `special_dates` | `event_date` | countdown lookup |
| all tables | `created_at` | recent-uploads strip |

---

## 5. Seed data (development only)

`schema.sql` inserts:
- 2 roles: `ROLE_ADMIN`, `ROLE_USER`
- 1 admin user — **password placeholder, replaced by the app seeder with a BCrypt hash**
- 4 categories: Trips, Everyday, Us, Special Days

No photos are seeded: real content comes from the dashboard through Cloudinary. The app creates its
own admin account on first startup if none exists (`DataSeeder`), so you never handle a raw hash by hand.
