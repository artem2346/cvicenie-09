const express = require("express");
const mysql = require("mysql2");
const bcrypt = require("bcryptjs");
const cookieParser = require("cookie-parser");

const app = express();
app.use(express.json());
// Tajny kluc na podpisanie cookie (pouzivatel si nemoze sam prepisat user_id)
app.use(cookieParser(process.env.COOKIE_SECRET || "kniznica-tajny-kluc"));
app.use(express.static("public"));

// Pripojenie k databaze (XAMPP: user root, bez hesla)
// Pool = viac spojeni; ked sa jedno pokazi, pool otvori nove (server nepadne)
const db = mysql.createPool({
  host: "localhost",
  user: "root",
  password: "",
  database: "kniznica_db",
  dateStrings: true // datumy vracia ako text "2026-12-01 11:00:00"
});

db.getConnection((err, spojenie) => {
  if (err) return console.log("Chyba databazy:", err.message);
  console.log("Databaza pripojena");
  spojenie.release();
});


// ==================== POMOCNE FUNKCIE ====================

// ID prihlaseneho pouzivatela z cookie (alebo null)
function prihlasenyId(req) {
  const id = Number(req.signedCookies.user_id);
  return Number.isInteger(id) && id > 0 ? id : null;
}

// Kazdy parameter :id v URL musi byt kladne cele cislo (inak 400)
app.param("id", (req, res, next, id) => {
  if (!/^\d+$/.test(id) || Number(id) < 1) return res.status(400).send("Neplatne ID");
  next();
});

// Middleware: pusti dalej iba prihlaseneho pouzivatela
function vyzadujPrihlasenie(req, res, next) {
  if (!prihlasenyId(req)) return res.status(401).send("Musite sa prihlasit");
  next();
}


// ==================== KNIHY ====================

// Kontrola udajov knihy (vrati text chyby alebo null)
function skontrolujKnihu({ nazov, autor, rok, cena, pocet_kusov }) {
  if (!nazov || !autor) return "Vyplnte nazov aj autora";
  if (!Number.isInteger(Number(rok))) return "Rok musi byt cele cislo";
  if (cena === undefined || cena === "" || isNaN(cena) || Number(cena) < 0) {
    return "Cena musi byt nezaporne cislo";
  }
  if (pocet_kusov !== undefined && (!Number.isInteger(Number(pocet_kusov)) || Number(pocet_kusov) < 0)) {
    return "Pocet kusov musi byt nezaporne cele cislo";
  }
  return null;
}

// Vsetky knihy - s filtrom (?hladat=) a zoradenim (?zoradit=&smer=)
// Stlpec "dostupne" = pocet_kusov minus aktualne pozicane kusy
app.get("/api/knihy", (req, res) => {
  const hladat = (req.query.hladat || "").trim();
  const zoradit = req.query.zoradit || "id";
  const smer = req.query.smer === "DESC" ? "DESC" : "ASC";

  // Whitelist povolenych stlpcov pre ORDER BY (ochrana pred SQL Injection).
  // Nazov stlpca sa neda poslat cez "?", preto ho vkladame iba z tohto zoznamu.
  const povoleneStlpce = ["id", "nazov", "autor", "rok", "cena", "pocet_kusov", "kategoria", "dostupne"];
  const stlpec = povoleneStlpce.includes(zoradit) ? zoradit : "id";

  let sql = `SELECT k.*,
      k.pocet_kusov - (SELECT COUNT(*) FROM vypozicky v WHERE v.kniha_id = k.id AND v.vratene = 0) AS dostupne
    FROM knihy k`;
  const parametre = [];

  if (hladat !== "") {
    sql += " WHERE k.nazov LIKE ? OR k.autor LIKE ? OR k.kategoria LIKE ?";
    parametre.push(`%${hladat}%`, `%${hladat}%`, `%${hladat}%`);
  }

  sql += ` ORDER BY ${stlpec} ${smer}`;

  db.query(sql, parametre, (error, knihy) => {
    if (error) return res.status(500).send("Chyba SQL");
    res.json(knihy);
  });
});

// Pridanie knihy (cena, pocet kusov, kategoria)
app.post("/api/knihy", (req, res) => {
  const chyba = skontrolujKnihu(req.body);
  if (chyba) return res.status(400).send(chyba);

  const { nazov, autor, rok, cena, pocet_kusov = 1, kategoria = null } = req.body;
  db.query(
    "INSERT INTO knihy (nazov, autor, rok, cena, pocet_kusov, kategoria) VALUES (?, ?, ?, ?, ?, ?)",
    [nazov, autor, rok, cena, pocet_kusov, kategoria || null],
    error => {
      if (error) return res.status(500).send("Chyba SQL");
      res.status(201).send("Kniha pridana");
    }
  );
});

// Uprava celej knihy
app.put("/api/knihy/:id", (req, res) => {
  const chyba = skontrolujKnihu(req.body);
  if (chyba) return res.status(400).send(chyba);

  const { nazov, autor, rok, cena, pocet_kusov = 1, kategoria = null } = req.body;
  db.query(
    "UPDATE knihy SET nazov = ?, autor = ?, rok = ?, cena = ?, pocet_kusov = ?, kategoria = ? WHERE id = ?",
    [nazov, autor, rok, cena, pocet_kusov, kategoria || null, req.params.id],
    (error, vysledok) => {
      if (error) return res.status(500).send("Chyba SQL");
      if (!vysledok.affectedRows) return res.status(404).send("Kniha neexistuje");
      res.send("Kniha upravena");
    }
  );
});

// Zmena iba ceny knihy
app.patch("/api/knihy/:id/cena", (req, res) => {
  const { cena } = req.body;
  if (cena === undefined || cena === "" || isNaN(cena) || Number(cena) < 0) {
    return res.status(400).send("Cena musi byt nezaporne cislo");
  }

  db.query(
    "UPDATE knihy SET cena = ? WHERE id = ?",
    [cena, req.params.id],
    (error, vysledok) => {
      if (error) return res.status(500).send("Chyba SQL");
      if (!vysledok.affectedRows) return res.status(404).send("Kniha neexistuje");
      res.send("Cena upravena");
    }
  );
});

// Vymazanie knihy (jej vypozicky zmaze databaza cez ON DELETE CASCADE)
app.delete("/api/knihy/:id", (req, res) => {
  db.query("DELETE FROM knihy WHERE id = ?", [req.params.id], (error, vysledok) => {
    if (error) return res.status(500).send("Chyba SQL");
    if (!vysledok.affectedRows) return res.status(404).send("Kniha neexistuje");
    res.send("Kniha vymazana");
  });
});


// ==================== POUZIVATELIA ====================

// Zoznam pouzivatelov (bez stlpca heslo_hash!)
app.get("/api/pouzivatelia", (req, res) => {
  const sql = "SELECT id, meno, email FROM pouzivatelia ORDER BY id ASC";
  db.query(sql, (error, pouzivatelia) => {
    if (error) return res.status(500).send("Chyba SQL");
    res.json(pouzivatelia);
  });
});

// Registracia noveho pouzivatela s hashovanim hesla
app.post("/api/pouzivatelia", async (req, res) => {
  const { meno, email, heslo } = req.body;

  if (!meno || !email || !heslo) {
    return res.status(400).send("Vyplnte meno, e-mail aj heslo");
  }
  if (heslo.length < 6) {
    return res.status(400).send("Heslo musi mat aspon 6 znakov");
  }

  try {
    const hesloHash = await bcrypt.hash(heslo, 10);
    const sql = "INSERT INTO pouzivatelia (meno, email, heslo_hash) VALUES (?, ?, ?)";
    db.query(sql, [meno.trim(), email.trim(), hesloHash], error => {
      if (error) {
        if (error.code === "ER_DUP_ENTRY") {
          return res.status(409).send("Pouzivatel s tymto e-mailom uz existuje");
        }
        return res.status(500).send("Chyba SQL");
      }
      res.status(201).send("Pouzivatel bol uspesne zaregistrovany");
    });
  } catch (err) {
    res.status(500).send("Chyba pri spracovani hesla");
  }
});

// Vymazanie pouzivatela podla ID
app.delete("/api/pouzivatelia/:id", (req, res) => {
  const sql = "DELETE FROM pouzivatelia WHERE id = ?";
  db.query(sql, [req.params.id], (error, vysledok) => {
    if (error) return res.status(500).send("Chyba SQL");
    if (!vysledok.affectedRows) return res.status(404).send("Pouzivatel neexistuje");
    res.send("Pouzivatel vymazany");
  });
});


// ==================== PRIHLASENIE / SESIA ====================

// Overenie udajov, pri uspechu nastavi cookie user_id
app.post("/api/prihlasenie", (req, res) => {
  const { email, heslo } = req.body;

  if (!email || !heslo) {
    return res.status(400).json({ sprava: "Zadajte e-mail aj heslo" });
  }

  const sql = "SELECT * FROM pouzivatelia WHERE email = ?";
  db.query(sql, [email.trim()], async (error, vysledok) => {
    if (error) return res.status(500).json({ sprava: "Chyba SQL" });

    // Rovnaka sprava pre zly e-mail aj zle heslo (utocnik nezisti, ktory e-mail existuje)
    if (vysledok.length === 0) {
      return res.status(401).json({ sprava: "Nespravny e-mail alebo heslo" });
    }

    const pouzivatel = vysledok[0];
    const zhoda = await bcrypt.compare(heslo, pouzivatel.heslo_hash);

    if (!zhoda) {
      return res.status(401).json({ sprava: "Nespravny e-mail alebo heslo" });
    }

    // httpOnly = JavaScript v prehliadaci cookie neprecita, signed = neda sa sfalsovat
    res.cookie("user_id", pouzivatel.id, {
      httpOnly: true,
      signed: true,
      sameSite: "lax",
      maxAge: 24 * 60 * 60 * 1000 // 1 den
    });

    res.json({
      sprava: "Prihlasenie uspesne",
      pouzivatel: { id: pouzivatel.id, meno: pouzivatel.meno, email: pouzivatel.email }
    });
  });
});

// Aktualne prihlaseny pouzivatel (podla cookie)
app.get("/api/me", (req, res) => {
  const id = prihlasenyId(req);
  if (!id) return res.status(401).json({ sprava: "Nie ste prihlaseny" });

  db.query("SELECT id, meno, email FROM pouzivatelia WHERE id = ?", [id], (error, vysledok) => {
    if (error) return res.status(500).json({ sprava: "Chyba SQL" });
    if (vysledok.length === 0) {
      // pouzivatel medzitym zmazany -> zmazeme aj neplatnu cookie
      res.clearCookie("user_id");
      return res.status(401).json({ sprava: "Nie ste prihlaseny" });
    }
    res.json(vysledok[0]);
  });
});

// Odhlasenie = zmazanie cookie
app.post("/api/odhlasenie", (req, res) => {
  res.clearCookie("user_id");
  res.json({ sprava: "Boli ste odhlaseny" });
});


// ==================== VYPOZICKY ====================

// Zoznam vypoziciek (s nazvom knihy a menom pouzivatela)
app.get("/api/vypozicky", (req, res) => {
  const sql = `SELECT v.id, v.kniha_id, k.nazov, v.pouzivatel_id, p.meno,
      v.datum_pozicania, v.datum_vratenia, v.vratene
    FROM vypozicky v
    JOIN knihy k ON k.id = v.kniha_id
    JOIN pouzivatelia p ON p.id = v.pouzivatel_id
    ORDER BY v.vratene ASC, v.datum_pozicania DESC`;
  db.query(sql, (error, vypozicky) => {
    if (error) return res.status(500).send("Chyba SQL");
    res.json(vypozicky);
  });
});

// Pozicanie knihy prihlasenym pouzivatelom (iba ak je volny kus)
app.post("/api/vypozicky", vyzadujPrihlasenie, (req, res) => {
  const kniha_id = Number(req.body.kniha_id);
  if (!Number.isInteger(kniha_id)) return res.status(400).send("Chyba kniha_id");

  const sqlDostupne = `SELECT k.pocet_kusov - (SELECT COUNT(*) FROM vypozicky v
      WHERE v.kniha_id = k.id AND v.vratene = 0) AS dostupne
    FROM knihy k WHERE k.id = ?`;

  db.query(sqlDostupne, [kniha_id], (error, vysledok) => {
    if (error) return res.status(500).send("Chyba SQL");
    if (vysledok.length === 0) return res.status(404).send("Kniha neexistuje");
    if (vysledok[0].dostupne <= 0) return res.status(409).send("Ziadny volny kus");

    db.query(
      "INSERT INTO vypozicky (kniha_id, pouzivatel_id) VALUES (?, ?)",
      [kniha_id, prihlasenyId(req)],
      error2 => {
        if (error2) return res.status(500).send("Chyba SQL");
        res.status(201).send("Kniha pozicana");
      }
    );
  });
});

// Vratenie knihy (iba ak este nebola vratena)
app.patch("/api/vypozicky/:id/vratit", (req, res) => {
  db.query(
    "UPDATE vypozicky SET vratene = 1, datum_vratenia = NOW() WHERE id = ? AND vratene = 0",
    [req.params.id],
    (error, vysledok) => {
      if (error) return res.status(500).send("Chyba SQL");
      if (!vysledok.affectedRows) return res.status(404).send("Vypozicka neexistuje alebo uz je vratena");
      res.send("Kniha vratena");
    }
  );
});

// Vymazanie vsetkych vratenych vypoziciek
app.delete("/api/vypozicky/vratene", (req, res) => {
  db.query("DELETE FROM vypozicky WHERE vratene = 1", (error, vysledok) => {
    if (error) return res.status(500).send("Chyba SQL");
    res.send(`Vymazane vratene vypozicky: ${vysledok.affectedRows}`);
  });
});


// ==================== VYSTUPY ====================

// Kazdy typ vystupu = jeden pevny SQL dotaz (uzivatel nemoze poslat vlastne SQL)
const vystupy = {
  // pocet knih, kusov a priemerna cena podla kategorie
  kategorie: `SELECT COALESCE(kategoria, 'Bez kategorie') AS kategoria,
      COUNT(*) AS pocet_titulov, SUM(pocet_kusov) AS pocet_kusov, ROUND(AVG(cena), 2) AS priemerna_cena
    FROM knihy GROUP BY kategoria ORDER BY pocet_titulov DESC`,

  // 5 najdrahsich knih
  najdrahsie: `SELECT nazov, autor, cena FROM knihy ORDER BY cena DESC LIMIT 5`,

  // knihy, ktore su prave pozicane
  pozicane: `SELECT k.nazov, p.meno, v.datum_pozicania
    FROM vypozicky v
    JOIN knihy k ON k.id = v.kniha_id
    JOIN pouzivatelia p ON p.id = v.pouzivatel_id
    WHERE v.vratene = 0 ORDER BY v.datum_pozicania`,

  // pouzivatelia podla poctu vypoziciek
  citatelia: `SELECT p.meno, COUNT(v.id) AS pocet_vypoziciek,
      SUM(v.vratene = 0) AS aktualne_pozicane
    FROM pouzivatelia p
    LEFT JOIN vypozicky v ON v.pouzivatel_id = p.id
    GROUP BY p.id, p.meno ORDER BY pocet_vypoziciek DESC`,

  // celkove cisla kniznice
  statistiky: `SELECT
      (SELECT COUNT(*) FROM knihy) AS pocet_titulov,
      (SELECT SUM(pocet_kusov) FROM knihy) AS pocet_kusov,
      (SELECT SUM(cena * pocet_kusov) FROM knihy) AS hodnota_fondu,
      (SELECT COUNT(*) FROM pouzivatelia) AS pocet_pouzivatelov,
      (SELECT COUNT(*) FROM vypozicky WHERE vratene = 0) AS aktivne_vypozicky,
      (SELECT COUNT(*) FROM vypozicky WHERE vratene = 1) AS vratene_vypozicky`
};

app.get("/api/vystupy/:typ", (req, res) => {
  // Object.hasOwn: iba vlastne kluce objektu, nie "constructor", "toString" a pod.
  const typ = req.params.typ;
  const sql = Object.hasOwn(vystupy, typ) ? vystupy[typ] : null;
  if (!sql) {
    return res.status(404).json({
      sprava: "Neznamy typ vystupu",
      povolene: Object.keys(vystupy)
    });
  }

  db.query(sql, (error, riadky) => {
    if (error) return res.status(500).json({ sprava: "Chyba SQL" });
    res.json(riadky);
  });
});


app.listen(3000, () => console.log("Server bezi na http://localhost:3000"));
