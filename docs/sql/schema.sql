-- =====================================================================
--  Our Little World ❤️  —  MySQL 8 schema
--  Run:  mysql -u root -p < docs/sql/schema.sql
--  Dev note: Hibernate also creates these tables automatically
--            (spring.jpa.hibernate.ddl-auto=update). This file is the
--            canonical design and is what you run in production.
-- =====================================================================

DROP DATABASE IF EXISTS ourlittleworld;
CREATE DATABASE ourlittleworld
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;
USE ourlittleworld;

-- ---------------------------------------------------------------- roles
CREATE TABLE roles (
  id    BIGINT      NOT NULL AUTO_INCREMENT,
  name  VARCHAR(20) NOT NULL,
  PRIMARY KEY (id),
  UNIQUE KEY uk_roles_name (name)
) ENGINE=InnoDB;

-- ---------------------------------------------------------------- users
CREATE TABLE users (
  id            BIGINT       NOT NULL AUTO_INCREMENT,
  email         VARCHAR(120) NOT NULL,
  password      VARCHAR(100) NOT NULL COMMENT 'BCrypt hash, 60 chars',
  display_name  VARCHAR(80)  NULL,
  role_id       BIGINT       NOT NULL,
  enabled       BOOLEAN      NOT NULL DEFAULT TRUE,
  created_at    DATETIME(6)  NOT NULL,
  updated_at    DATETIME(6)  NOT NULL,
  PRIMARY KEY (id),
  UNIQUE KEY uk_users_email (email),
  KEY idx_users_role (role_id),
  CONSTRAINT fk_users_role FOREIGN KEY (role_id)
    REFERENCES roles (id) ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB;

-- ----------------------------------------------------------- categories
CREATE TABLE categories (
  id          BIGINT       NOT NULL AUTO_INCREMENT,
  name        VARCHAR(60)  NOT NULL,
  slug        VARCHAR(80)  NOT NULL,
  description VARCHAR(255) NULL,
  created_at  DATETIME(6)  NOT NULL,
  updated_at  DATETIME(6)  NOT NULL,
  PRIMARY KEY (id),
  UNIQUE KEY uk_categories_name (name),
  UNIQUE KEY uk_categories_slug (slug)
) ENGINE=InnoDB;

-- --------------------------------------------------------------- photos
CREATE TABLE photos (
  id          BIGINT       NOT NULL AUTO_INCREMENT,
  title       VARCHAR(120) NOT NULL,
  description TEXT         NULL,
  image_url   VARCHAR(500) NOT NULL COMMENT 'Cloudinary secure_url',
  public_id   VARCHAR(255) NOT NULL COMMENT 'Cloudinary public_id, needed to delete',
  width       INT          NULL,
  height      INT          NULL,
  format      VARCHAR(10)  NULL,
  date_taken  DATE         NOT NULL COMMENT 'the memory date, shown publicly',
  location    VARCHAR(120) NULL,
  is_featured BOOLEAN      NOT NULL DEFAULT FALSE,
  category_id BIGINT       NULL,
  created_at  DATETIME(6)  NOT NULL,
  updated_at  DATETIME(6)  NOT NULL,
  PRIMARY KEY (id),
  KEY idx_photos_category (category_id),
  KEY idx_photos_date_taken (date_taken),
  KEY idx_photos_featured (is_featured),
  KEY idx_photos_public_id (public_id),
  CONSTRAINT fk_photos_category FOREIGN KEY (category_id)
    REFERENCES categories (id) ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB;

-- ------------------------------------------------------------- memories
CREATE TABLE memories (
  id          BIGINT       NOT NULL AUTO_INCREMENT,
  title       VARCHAR(120) NOT NULL,
  description TEXT         NOT NULL,
  date_taken  DATE         NOT NULL,
  photo_id    BIGINT       NULL,
  created_at  DATETIME(6)  NOT NULL,
  updated_at  DATETIME(6)  NOT NULL,
  PRIMARY KEY (id),
  KEY idx_memories_date_taken (date_taken),
  KEY idx_memories_photo (photo_id),
  CONSTRAINT fk_memories_photo FOREIGN KEY (photo_id)
    REFERENCES photos (id) ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB;

-- ------------------------------------------------------ timeline_events
CREATE TABLE timeline_events (
  id          BIGINT       NOT NULL AUTO_INCREMENT,
  title       VARCHAR(120) NOT NULL,
  description TEXT         NULL,
  event_date  DATE         NOT NULL,
  photo_id    BIGINT       NULL,
  created_at  DATETIME(6)  NOT NULL,
  updated_at  DATETIME(6)  NOT NULL,
  PRIMARY KEY (id),
  KEY idx_timeline_event_date (event_date),
  KEY idx_timeline_photo (photo_id),
  CONSTRAINT fk_timeline_photo FOREIGN KEY (photo_id)
    REFERENCES photos (id) ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB;

-- -------------------------------------------------------- special_dates
CREATE TABLE special_dates (
  id          BIGINT       NOT NULL AUTO_INCREMENT,
  title       VARCHAR(120) NOT NULL,
  event_date  DATE         NOT NULL,
  type        VARCHAR(20)  NOT NULL COMMENT 'ANNIVERSARY | BIRTHDAY | MEMORY | OTHER',
  recurring   BOOLEAN      NOT NULL DEFAULT FALSE,
  description TEXT         NULL,
  created_at  DATETIME(6)  NOT NULL,
  updated_at  DATETIME(6)  NOT NULL,
  PRIMARY KEY (id),
  KEY idx_special_dates_event_date (event_date)
) ENGINE=InnoDB;

-- ------------------------------------------------------------- messages
CREATE TABLE messages (
  id           BIGINT      NOT NULL AUTO_INCREMENT,
  author       VARCHAR(80) NOT NULL,
  content      TEXT        NOT NULL,
  display_date DATE        NULL,
  created_at   DATETIME(6) NOT NULL,
  updated_at   DATETIME(6) NOT NULL,
  PRIMARY KEY (id),
  KEY idx_messages_display_date (display_date)
) ENGINE=InnoDB;

-- =====================================================================
--  Seed data
--  The real admin account is created by DataSeeder on first startup,
--  so the password is always a proper BCrypt hash.
-- =====================================================================
INSERT INTO roles (name) VALUES ('ROLE_ADMIN'), ('ROLE_USER');

INSERT INTO categories (name, slug, description, created_at, updated_at) VALUES
  ('Trips',        'trips',        'Places we went together',      NOW(6), NOW(6)),
  ('Everyday',     'everyday',     'Ordinary days worth keeping',  NOW(6), NOW(6)),
  ('Us',           'us',           'Just the two of us',           NOW(6), NOW(6)),
  ('Special Days', 'special-days', 'Birthdays and anniversaries',  NOW(6), NOW(6));
