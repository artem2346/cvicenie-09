require("dotenv").config();

const express = require("express");
const cors = require("cors");
const mysql = require("mysql2");
const bcrypt = require("bcryptjs");
const cookieParser = require("cookie-parser");

const PORT = Number(process.env.PORT) || 3000;
const NODE_ENV = process.env.NODE_ENV || "development";
const jeProdukcia = NODE_ENV === "production";
const CORS_ORIGIN = (process.env.CORS_ORIGIN || `http://localhost:${PORT}`).replace(/\/+$/, "");

const app = express();
app.use(cors({ origin: CORS_ORIGIN, credentials: true }));
app.use(express.json());
app.use(cookieParser());
app.use(express.static("public"));

const db = mysql.createPool({
  host: process.env.DB_HOST || "localhost",
  port: Number(process.env.DB_PORT) || 3306,
  user: process.env.DB_USER || "root",
  password: process.env.DB_PASSWORD || "",
  database: process.env.DB_NAME || "kniznica_db",
  dateStrings: true
});

// Detaily chyby len do konzoly; v produkcii klient dostane iba vseobecnu spravu
function chybaServera(res, error, sprava = "Chyba SQL") {
  console.error(error);
  const detail = !jeProdukcia && error && error.message ? ": " + error.message : "";
  res.status(500).send(sprava + detail);
}

db.getConnection((err, spojenie) => {
  if (err) return console.log("Chyba databazy:", err.message);
  console.log("Databaza pripojena");
  spojenie.release();
});

app.param("id", (req, res, next, id) => {
  if (!/^\d+$/.test(id) || Number(id) < 1) return res.status(400).send("Neplatne ID");
  next();
});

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

app.get("/api/knihy", (req, res) => {
  const hladat = (req.query.hladat || "").trim();
  const zoradit = req.query.zoradit || "id";
  const smer = req.query.smer === "DESC" ? "DESC" : "ASC";

  const povoleneStlpce = ["id", "nazov", "autor", "rok", "cena", "pocet_kusov", "kategoria"];
  const stlpec = povoleneStlpce.includes(zoradit) ? zoradit : "id";

  let sql = "SELECT * FROM knihy";
  const parametre = [];

  if (hladat !== "") {
    sql += " WHERE nazov LIKE ? OR autor LIKE ? OR kategoria LIKE ?";
    parametre.push(`%${hladat}%`, `%${hladat}%`, `%${hladat}%`);
  }

  sql += ` ORDER BY ${stlpec} ${smer}`;

  db.query(sql, parametre, (error, knihy) => {
    if (error) return chybaServera(res, error);
    res.json(knihy);
  });
});

app.post("/api/knihy", (req, res) => {
  const chyba = skontrolujKnihu(req.body);
  if (chyba) return res.status(400).send(chyba);

  const { nazov, autor, rok, cena, pocet_kusov = 3, kategoria } = req.body;
  db.query(
    "INSERT INTO knihy (nazov, autor, rok, cena, pocet_kusov, kategoria) VALUES (?, ?, ?, ?, ?, ?)",
    [nazov, autor, rok, cena, pocet_kusov, kategoria || "Beletria"],
    error => {
      if (error) return chybaServera(res, error);
      res.status(201).send("Kniha pridana");
    }
  );
});

app.put("/api/knihy/:id", (req, res) => {
  const chyba = skontrolujKnihu(req.body);
  if (chyba) return res.status(400).send(chyba);

  const { nazov, autor, rok, cena, pocet_kusov = 3, kategoria } = req.body;
  db.query(
    "UPDATE knihy SET nazov = ?, autor = ?, rok = ?, cena = ?, pocet_kusov = ?, kategoria = ? WHERE id = ?",
    [nazov, autor, rok, cena, pocet_kusov, kategoria || "Beletria", req.params.id],
    (error, vysledok) => {
      if (error) return chybaServera(res, error);
      if (!vysledok.affectedRows) return res.status(404).send("Kniha neexistuje");
      res.send("Kniha upravena");
    }
  );
});

app.patch("/api/knihy/:id/cena", (req, res) => {
  const { cena } = req.body;
  if (cena === undefined || cena === "" || isNaN(cena) || Number(cena) < 0) {
    return res.status(400).send("Cena musi byt nezaporne cislo");
  }

  db.query(
    "UPDATE knihy SET cena = ? WHERE id = ?",
    [cena, req.params.id],
    (error, vysledok) => {
      if (error) return chybaServera(res, error);
      if (!vysledok.affectedRows) return res.status(404).send("Kniha neexistuje");
      res.send("Cena upravena");
    }
  );
});

app.delete("/api/knihy/:id", (req, res) => {
  db.query("DELETE FROM knihy WHERE id = ?", [req.params.id], (error, vysledok) => {
    if (error) return chybaServera(res, error);
    if (!vysledok.affectedRows) return res.status(404).send("Kniha neexistuje");
    res.send("Kniha vymazana");
  });
});

app.get("/api/pouzivatelia", (req, res) => {
  const sql = "SELECT id, meno, email FROM pouzivatelia ORDER BY id ASC";
  db.query(sql, (error, pouzivatelia) => {
    if (error) return chybaServera(res, error);
    res.json(pouzivatelia);
  });
});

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
        return chybaServera(res, error);
      }
      res.status(201).send("Pouzivatel bol uspesne zaregistrovany");
    });
  } catch (err) {
    chybaServera(res, err, "Chyba pri spracovani hesla");
  }
});

app.delete("/api/pouzivatelia/:id", (req, res) => {
  const sql = "DELETE FROM pouzivatelia WHERE id = ?";
  db.query(sql, [req.params.id], (error, vysledok) => {
    if (error) return chybaServera(res, error);
    if (!vysledok.affectedRows) return res.status(404).send("Pouzivatel neexistuje");
    res.send("Pouzivatel vymazany");
  });
});

app.post("/api/prihlasenie", (req, res) => {
  const { email, heslo } = req.body;
  if (!email || !heslo) {
    return res.status(400).json({ sprava: "Zadajte e-mail aj heslo" });
  }

  const sql = "SELECT * FROM pouzivatelia WHERE email = ?";
  db.query(sql, [email.trim()], async (error, vysledok) => {
    if (error) {
      console.error(error);
      return res.status(500).json({ sprava: "Chyba SQL" });
    }
    if (vysledok.length === 0) {
      return res.status(401).json({ sprava: "Nespravny e-mail alebo heslo" });
    }

    const pouzivatel = vysledok[0];
    const zhoda = await bcrypt.compare(heslo, pouzivatel.heslo_hash);
    if (!zhoda) {
      return res.status(401).json({ sprava: "Nespravny e-mail alebo heslo" });
    }

    res.cookie("user_id", pouzivatel.id, {
      httpOnly: true,
      sameSite: "lax",
      maxAge: 3600000,
      path: "/"
    });

    res.json({
      sprava: "Prihlasenie uspesne",
      pouzivatel: { id: pouzivatel.id, meno: pouzivatel.meno, email: pouzivatel.email }
    });
  });
});

app.get("/api/me", (req, res) => {
  const userId = req.cookies.user_id;
  if (!userId) return res.status(401).json({ prihlaseny: false });

  const sql = "SELECT id, meno, email FROM pouzivatelia WHERE id = ?";
  db.query(sql, [userId], (error, vysledok) => {
    if (error || vysledok.length === 0) {
      return res.status(401).json({ prihlaseny: false });
    }
    res.json({ prihlaseny: true, pouzivatel: vysledok[0] });
  });
});

app.post("/api/odhlasenie", (req, res) => {
  res.clearCookie("user_id", { path: "/" });
  res.json({ sprava: "Odhlasenie uspesne" });
});

app.get("/api/vypozicky", (req, res) => {
  const sql = `SELECT v.id, v.kniha_id, k.nazov, v.pouzivatel_id, p.meno,
      v.datum_vypozicky, v.vratena, v.poznamka
    FROM vypozicky v
    JOIN knihy k ON k.id = v.kniha_id
    JOIN pouzivatelia p ON p.id = v.pouzivatel_id
    ORDER BY v.vratena ASC, v.datum_vypozicky DESC`;
  db.query(sql, (error, vypozicky) => {
    if (error) return chybaServera(res, error);
    res.json(vypozicky);
  });
});

app.post("/api/vypozicky", (req, res) => {
  const userId = req.cookies.user_id;
  if (!userId) return res.status(401).send("Pre vypozicku sa musite prihlasit");

  const knihaId = Number(req.body.kniha_id);
  if (!Number.isInteger(knihaId)) return res.status(400).send("Neplatne ID knihy");

  const sqlUpdate = "UPDATE knihy SET pocet_kusov = pocet_kusov - 1 WHERE id = ? AND pocet_kusov > 0";
  db.query(sqlUpdate, [knihaId], (err, vysledok) => {
    if (err) return chybaServera(res, err);
    if (vysledok.affectedRows === 0) {
      return res.status(400).send("Kniha nie je na sklade");
    }

    const sqlInsert = "INSERT INTO vypozicky (pouzivatel_id, kniha_id, datum_vypozicky) VALUES (?, ?, CURDATE())";
    db.query(sqlInsert, [userId, knihaId], error => {
      if (error) return chybaServera(res, error, "Chyba pri zapise vypozicky");
      res.status(201).send("Kniha bola uspesne pozicana");
    });
  });
});

app.patch("/api/vypozicky/:id/vratit", (req, res) => {
  const userId = req.cookies.user_id;
  if (!userId) return res.status(401).send("Nie ste prihlaseny");

  const sqlSelect = "SELECT kniha_id FROM vypozicky WHERE id = ? AND pouzivatel_id = ? AND vratena = FALSE";
  db.query(sqlSelect, [req.params.id, userId], (err, riadky) => {
    if (err) return chybaServera(res, err);
    if (riadky.length === 0) return res.status(404).send("Aktivna vypozicka neexistuje");

    const knihaId = riadky[0].kniha_id;
    db.query("UPDATE vypozicky SET vratena = TRUE WHERE id = ?", [req.params.id], error => {
      if (error) return chybaServera(res, error);
      db.query("UPDATE knihy SET pocet_kusov = pocet_kusov + 1 WHERE id = ?", [knihaId], e => {
        if (e) console.error(e);
      });
      res.send("Kniha vratena");
    });
  });
});

app.delete("/api/vypozicky/vratene", (req, res) => {
  const userId = req.cookies.user_id;
  if (!userId) return res.status(401).send("Nie ste prihlaseny");

  const sql = "DELETE FROM vypozicky WHERE pouzivatel_id = ? AND vratena = TRUE";
  db.query(sql, [userId], (error, vysledok) => {
    if (error) return chybaServera(res, error);
    res.send(`Pocet vymazanych zaznamov: ${vysledok.affectedRows}`);
  });
});

app.get("/api/vystupy/:typ", (req, res) => {
  const typ = req.params.typ;
  let sql = "";
  let parametre = [];

  switch (typ) {
    case "lacne-dostupne":
      sql = `SELECT id, nazov, autor, cena, pocet_kusov
        FROM knihy
        WHERE pocet_kusov > 0 AND cena <= 15.00
        ORDER BY cena ASC`;
      break;

    case "tolkien-herbert":
      sql = `SELECT id, nazov, autor, rok, cena
        FROM knihy
        WHERE (autor LIKE '%Tolkien%' OR autor LIKE '%Herbert%') AND rok > 1950
        ORDER BY rok ASC`;
      break;

    case "scifi-fantasy-obdobie":
      sql = `SELECT nazov, autor, kategoria, rok, cena
        FROM knihy
        WHERE kategoria IN ('Sci-Fi', 'Fantasy') AND rok BETWEEN 1935 AND 1985
        ORDER BY kategoria ASC, cena DESC`;
      break;

    case "rizikove-vypozicky":
      sql = `SELECT id, pouzivatel_id, kniha_id, datum_vypozicky, poznamka
        FROM vypozicky
        WHERE vratena = FALSE AND (poznamka IS NOT NULL OR datum_vypozicky < '2026-11-20')
        ORDER BY datum_vypozicky ASC`;
      break;

    case "moje-vypozicky":
      if (!req.cookies.user_id) {
        return res.status(401).send("Pre zobrazenie vasich vypoziciek sa prihlaste");
      }
      sql = `SELECT v.id AS vypozicka_id, k.nazov, k.autor, v.datum_vypozicky, v.vratena
        FROM vypozicky v
        JOIN knihy k ON v.kniha_id = k.id
        WHERE v.pouzivatel_id = ?
        ORDER BY v.vratena ASC, v.datum_vypozicky DESC`;
      parametre = [req.cookies.user_id];
      break;

    default:
      return res.status(400).send("Neznamy typ vystupu");
  }

  db.query(sql, parametre, (error, riadky) => {
    if (error) return chybaServera(res, error);
    res.json(riadky);
  });
});

app.get("/health", (req, res) => {
  db.query("SELECT 1", error => {
    if (error) {
      console.error("Health check - databaza nedostupna:", error.message);
      return res.status(503).json({ status: "error", databaza: "nedostupna", prostredie: NODE_ENV });
    }
    res.json({ status: "ok", databaza: "ok", prostredie: NODE_ENV });
  });
});

// Globalny error handler (napr. nevalidny JSON v tele poziadavky)
app.use((err, req, res, next) => {
  console.error(err);
  const status = err.status || err.statusCode || 500;
  if (jeProdukcia) {
    return res.status(status).send(status < 500 ? "Neplatna poziadavka" : "Interna chyba servera");
  }
  res.status(status).send(err.message || "Interna chyba servera");
});

app.listen(PORT, () => console.log(`Server bezi na http://localhost:${PORT} (${NODE_ENV})`));
