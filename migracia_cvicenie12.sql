USE kniznica_db;

ALTER TABLE vypozicky
  CHANGE datum_pozicania datum_vypozicky DATE NOT NULL,
  CHANGE vratene vratena BOOLEAN NOT NULL DEFAULT FALSE,
  DROP COLUMN datum_vratenia,
  MODIFY pouzivatel_id INT NOT NULL AFTER id,
  ADD COLUMN poznamka VARCHAR(200);

ALTER TABLE knihy
  MODIFY pocet_kusov INT NOT NULL DEFAULT 3,
  MODIFY kategoria VARCHAR(50) NOT NULL DEFAULT 'Beletria';

UPDATE knihy SET kategoria = 'Sci-Fi' WHERE kategoria = 'Sci-fi';

INSERT INTO vypozicky (pouzivatel_id, kniha_id, datum_vypozicky, vratena, poznamka) VALUES
(1, 1, '2026-11-10', FALSE, 'Predlzena vypozicka'),
(1, 2, '2026-11-15', TRUE, NULL),
(1, 3, '2026-11-22', FALSE, 'Poskodeny obal');

UPDATE knihy k
SET k.pocet_kusov = GREATEST(0, k.pocet_kusov -
  (SELECT COUNT(*) FROM vypozicky v WHERE v.kniha_id = k.id AND v.vratena = FALSE));
