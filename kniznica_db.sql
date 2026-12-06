-- Databaza kniznice: knihy, pouzivatelia, vypozicky
-- Import: mysql -u root < kniznica_db.sql
-- Testovaci pouzivatelia maju heslo: heslo123

CREATE DATABASE IF NOT EXISTS kniznica_db CHARACTER SET utf8mb4 COLLATE utf8mb4_general_ci;
USE kniznica_db;

DROP TABLE IF EXISTS vypozicky;
DROP TABLE IF EXISTS pouzivatelia;
DROP TABLE IF EXISTS knihy;

-- ==================== KNIHY ====================
CREATE TABLE knihy (
  id INT NOT NULL AUTO_INCREMENT,
  nazov VARCHAR(180) NOT NULL,
  autor VARCHAR(120) NOT NULL,
  rok INT NOT NULL,
  cena DECIMAL(10,2) NOT NULL DEFAULT 0.00,
  pocet_kusov INT NOT NULL DEFAULT 1,
  kategoria VARCHAR(80) DEFAULT NULL,
  PRIMARY KEY (id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

INSERT INTO knihy (id, nazov, autor, rok, cena, pocet_kusov, kategoria) VALUES
(1, 'Duna', 'Frank Herbert', 1965, 18.90, 3, 'Sci-fi'),
(2, '1984', 'George Orwell', 1949, 12.50, 4, 'Roman'),
(3, 'Hobit', 'J. R. R. Tolkien', 1937, 14.90, 2, 'Fantasy'),
(4, 'Maly princ', 'Antoine de Saint-Exupery', 1943, 9.90, 5, 'Rozpravka'),
(5, 'Zlociny a trest', 'Fiodor Michajlovic Dostojevskij', 1866, 15.50, 1, 'Roman'),
(6, 'Nadacia', 'Isaac Asimov', 1951, 13.90, 2, 'Sci-fi'),
(7, 'Harry Potter a Kamen mudrcov', 'J. K. Rowlingova', 1997, 16.90, 3, 'Fantasy'),
(8, 'Sapiens', 'Yuval Noah Harari', 2011, 21.90, 1, 'Nauka');

-- ==================== POUZIVATELIA ====================
-- heslo sa uklada iba ako bcrypt hash (stlpec heslo_hash)
CREATE TABLE pouzivatelia (
  id INT NOT NULL AUTO_INCREMENT,
  meno VARCHAR(100) NOT NULL,
  email VARCHAR(150) NOT NULL,
  heslo_hash VARCHAR(255) NOT NULL,
  vytvoreny TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY email (email)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

INSERT INTO pouzivatelia (id, meno, email, heslo_hash) VALUES
(1, 'Admin Kniznice', 'admin@kniznica.sk', '$2b$10$qpl4fURlgkLWjoMa.FIfrOJ5CvY0.fnA09HRph6YuO1bcftnYQw5W'),
(2, 'Jana Novakova', 'jana@kniznica.sk', '$2b$10$XkoeduWuddNZgLGhiYbMDuY/wmNHfL5UFmPFSN3dyAB3xSMsnmMX6'),
(3, 'Peter Horvath', 'peter@kniznica.sk', '$2b$10$mH/d3UAcqQ4scvyxDFkU0enZpyTDDPvK02t6MppcT2ggr.na/MJI.');

-- ==================== VYPOZICKY ====================
-- vratene = 0 -> kniha je stale pozicana, vratene = 1 -> vratena (datum_vratenia vyplneny)
CREATE TABLE vypozicky (
  id INT NOT NULL AUTO_INCREMENT,
  kniha_id INT NOT NULL,
  pouzivatel_id INT NOT NULL,
  datum_pozicania DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  datum_vratenia DATETIME DEFAULT NULL,
  vratene TINYINT(1) NOT NULL DEFAULT 0,
  PRIMARY KEY (id),
  KEY kniha_id (kniha_id),
  KEY pouzivatel_id (pouzivatel_id),
  CONSTRAINT fk_vypozicky_kniha FOREIGN KEY (kniha_id) REFERENCES knihy (id) ON DELETE CASCADE,
  CONSTRAINT fk_vypozicky_pouzivatel FOREIGN KEY (pouzivatel_id) REFERENCES pouzivatelia (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

INSERT INTO vypozicky (id, kniha_id, pouzivatel_id, datum_pozicania, datum_vratenia, vratene) VALUES
(1, 1, 2, '2026-11-10 10:00:00', '2026-11-24 09:30:00', 1),
(2, 3, 2, '2026-11-28 14:15:00', NULL, 0),
(3, 2, 3, '2026-12-01 11:00:00', NULL, 0),
(4, 5, 3, '2026-12-02 16:45:00', NULL, 0),
(5, 1, 1, '2026-12-03 08:20:00', NULL, 0);
