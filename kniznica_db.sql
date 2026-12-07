CREATE DATABASE IF NOT EXISTS kniznica_db CHARACTER SET utf8mb4 COLLATE utf8mb4_general_ci;
USE kniznica_db;

DROP TABLE IF EXISTS vypozicky;
DROP TABLE IF EXISTS pouzivatelia;
DROP TABLE IF EXISTS knihy;

CREATE TABLE knihy (
  id INT NOT NULL AUTO_INCREMENT,
  nazov VARCHAR(180) NOT NULL,
  autor VARCHAR(120) NOT NULL,
  rok INT NOT NULL,
  cena DECIMAL(10,2) NOT NULL DEFAULT 0.00,
  pocet_kusov INT NOT NULL DEFAULT 3,
  kategoria VARCHAR(50) NOT NULL DEFAULT 'Beletria',
  PRIMARY KEY (id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

INSERT INTO knihy (id, nazov, autor, rok, cena, pocet_kusov, kategoria) VALUES
(1, 'Duna', 'Frank Herbert', 1965, 18.90, 1, 'Sci-Fi'),
(2, '1984', 'George Orwell', 1949, 12.50, 3, 'Roman'),
(3, 'Hobit', 'J. R. R. Tolkien', 1937, 14.90, 0, 'Fantasy'),
(4, 'Maly princ', 'Antoine de Saint-Exupery', 1943, 9.90, 5, 'Rozpravka'),
(5, 'Zlociny a trest', 'Fiodor Michajlovic Dostojevskij', 1866, 15.50, 0, 'Roman'),
(6, 'Nadacia', 'Isaac Asimov', 1951, 13.90, 2, 'Sci-Fi'),
(7, 'Harry Potter a Kamen mudrcov', 'J. K. Rowlingova', 1997, 16.90, 3, 'Fantasy'),
(8, 'Sapiens', 'Yuval Noah Harari', 2011, 21.90, 1, 'Nauka');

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

CREATE TABLE vypozicky (
  id INT AUTO_INCREMENT PRIMARY KEY,
  pouzivatel_id INT NOT NULL,
  kniha_id INT NOT NULL,
  datum_vypozicky DATE NOT NULL,
  vratena BOOLEAN NOT NULL DEFAULT FALSE,
  poznamka VARCHAR(200),
  KEY kniha_id (kniha_id),
  KEY pouzivatel_id (pouzivatel_id),
  CONSTRAINT fk_vypozicky_kniha FOREIGN KEY (kniha_id) REFERENCES knihy (id) ON DELETE CASCADE,
  CONSTRAINT fk_vypozicky_pouzivatel FOREIGN KEY (pouzivatel_id) REFERENCES pouzivatelia (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

INSERT INTO vypozicky (id, pouzivatel_id, kniha_id, datum_vypozicky, vratena, poznamka) VALUES
(1, 2, 1, '2026-11-10', TRUE, NULL),
(2, 2, 3, '2026-11-28', FALSE, NULL),
(3, 3, 2, '2026-12-01', FALSE, NULL),
(4, 3, 5, '2026-12-02', FALSE, NULL),
(5, 1, 1, '2026-12-03', FALSE, NULL);

INSERT INTO vypozicky (id, pouzivatel_id, kniha_id, datum_vypozicky, vratena, poznamka) VALUES
(7, 1, 1, '2026-11-10', FALSE, 'Predlzena vypozicka'),
(8, 1, 2, '2026-11-15', TRUE, NULL),
(9, 1, 3, '2026-11-22', FALSE, 'Poskodeny obal');
