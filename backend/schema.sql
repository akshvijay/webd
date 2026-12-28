-- MediVault database. Run once as the MySQL/MariaDB admin user:
--   sudo mariadb < backend/schema.sql      (Linux)
--   or import this file in phpMyAdmin      (XAMPP)

CREATE DATABASE IF NOT EXISTS medivault CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- Login used by the backend. For local development only.
CREATE USER IF NOT EXISTS 'medivault'@'localhost' IDENTIFIED BY 'medivault';
CREATE USER IF NOT EXISTS 'medivault'@'127.0.0.1' IDENTIFIED BY 'medivault';
GRANT SELECT, INSERT, UPDATE, DELETE ON medivault.* TO 'medivault'@'localhost';
GRANT SELECT, INSERT, UPDATE, DELETE ON medivault.* TO 'medivault'@'127.0.0.1';

USE medivault;

CREATE TABLE IF NOT EXISTS users (
  id            INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  email         VARCHAR(190) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,
  created_at    TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

-- One profile per user
CREATE TABLE IF NOT EXISTS profiles (
  user_id                    INT UNSIGNED PRIMARY KEY,
  full_name                  VARCHAR(255) NOT NULL,
  date_of_birth              DATE NULL,
  blood_type                 VARCHAR(20)  NOT NULL,
  height                     VARCHAR(50)  NOT NULL,
  weight                     VARCHAR(50)  NOT NULL,
  primary_physician          VARCHAR(255) NOT NULL,
  insurance_provider         VARCHAR(255) NOT NULL,
  policy_number              VARCHAR(255) NOT NULL,
  emergency_contact_name     VARCHAR(255) NOT NULL,
  emergency_contact_relation VARCHAR(255) NOT NULL,
  emergency_contact_phone    VARCHAR(50)  NOT NULL,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB;

-- Record ids are created in the browser, so each key is (user_id, id).
-- sort_order keeps the order in which the app shows the records.
CREATE TABLE IF NOT EXISTS prescriptions (
  user_id           INT UNSIGNED NOT NULL,
  id                VARCHAR(64)  NOT NULL,
  medication_name   VARCHAR(255) NOT NULL,
  dosage            VARCHAR(255) NOT NULL,
  form              VARCHAR(50)  NOT NULL,
  frequency         TEXT         NOT NULL,
  prescribed_by     VARCHAR(255) NOT NULL,
  specialty         VARCHAR(255) NOT NULL,
  start_date        DATE NULL,
  end_date          DATE NULL,
  refills_remaining INT          NOT NULL DEFAULT 0,
  pharmacy          VARCHAR(255) NOT NULL,
  status            ENUM('active','paused','completed') NOT NULL,
  instructions      TEXT         NOT NULL,
  updated_at        VARCHAR(40)  NOT NULL,
  sort_order        INT          NOT NULL,
  PRIMARY KEY (user_id, id),
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS reports (
  user_id         INT UNSIGNED NOT NULL,
  id              VARCHAR(64)  NOT NULL,
  title           VARCHAR(255) NOT NULL,
  category        VARCHAR(50)  NOT NULL,
  report_date     DATE NULL,
  provider        VARCHAR(255) NOT NULL,
  facility        VARCHAR(255) NOT NULL,
  status          ENUM('normal','attention','reviewed') NOT NULL,
  summary         TEXT         NOT NULL,
  attachment_name VARCHAR(255) NULL,
  attachment_type VARCHAR(255) NULL,
  attachment_size INT          NULL,
  updated_at      VARCHAR(40)  NOT NULL,
  sort_order      INT          NOT NULL,
  PRIMARY KEY (user_id, id),
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB;

-- Many lab values per report
CREATE TABLE IF NOT EXISTS lab_metrics (
  user_id     INT UNSIGNED NOT NULL,
  report_id   VARCHAR(64)  NOT NULL,
  position    INT          NOT NULL,
  label       VARCHAR(255) NOT NULL,
  value       VARCHAR(255) NOT NULL,
  unit        VARCHAR(50)  NULL,
  flag        ENUM('normal','high','low') NULL,
  PRIMARY KEY (user_id, report_id, position),
  FOREIGN KEY (user_id, report_id) REFERENCES reports(user_id, id) ON DELETE CASCADE
) ENGINE=InnoDB;

-- An attached file, split into parts because XAMPP's MySQL accepts
-- at most 1 MB in a single query by default.
CREATE TABLE IF NOT EXISTS attachment_parts (
  user_id   INT UNSIGNED NOT NULL,
  report_id VARCHAR(64)  NOT NULL,
  part_no   INT          NOT NULL,
  data      MEDIUMTEXT   NOT NULL,
  PRIMARY KEY (user_id, report_id, part_no),
  FOREIGN KEY (user_id, report_id) REFERENCES reports(user_id, id) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS allergies (
  user_id          INT UNSIGNED NOT NULL,
  id               VARCHAR(64)  NOT NULL,
  allergen         VARCHAR(255) NOT NULL,
  category         VARCHAR(50)  NOT NULL,
  severity         ENUM('Mild','Moderate','Severe','Anaphylactic') NOT NULL,
  reaction         TEXT         NOT NULL,
  diagnosed_date   DATE NULL,
  verified_by      VARCHAR(255) NOT NULL,
  emergency_action TEXT         NOT NULL,
  active           TINYINT(1)   NOT NULL DEFAULT 1,
  updated_at       VARCHAR(40)  NOT NULL,
  sort_order       INT          NOT NULL,
  PRIMARY KEY (user_id, id),
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS appointments (
  user_id          INT UNSIGNED NOT NULL,
  id               VARCHAR(64)  NOT NULL,
  title            VARCHAR(255) NOT NULL,
  doctor_name      VARCHAR(255) NOT NULL,
  specialty        VARCHAR(255) NOT NULL,
  facility         VARCHAR(255) NOT NULL,
  visit_type       ENUM('In-Person','Telehealth') NOT NULL,
  visit_date       DATE NULL,
  visit_time       VARCHAR(20)  NOT NULL,
  status           ENUM('upcoming','completed','cancelled') NOT NULL,
  reason           TEXT         NOT NULL,
  notes            TEXT         NOT NULL,
  follow_up_action TEXT         NULL,
  updated_at       VARCHAR(40)  NOT NULL,
  sort_order       INT          NOT NULL,
  PRIMARY KEY (user_id, id),
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB;
