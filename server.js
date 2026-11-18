const express = require("express");
const mysql = require("mysql2");

const app = express();
app.use(express.json());
app.use(express.static("public"));

// Pripojenie k databaze (XAMPP: user root, bez hesla)
const db = mysql.createConnection({
  host: "localhost",
  user: "root",
  password: "",
  database: "kniznica_db"
});

db.connect(err => {
  if (err) console.log("Chyba databazy:", err.message);
  else console.log("Databaza pripojena");
});

// Vsetky knihy
app.get("/api/knihy", (req, res) => {
  db.query("SELECT * FROM knihy", (err, rows) => {
    if (err) return res.status(500).send("Chyba SQL");
    res.json(rows);
  });
});

// Pridanie knihy
app.post("/api/knihy", (req, res) => {
  const { nazov, autor, rok } = req.body;
  db.query(
    "INSERT INTO knihy (nazov, autor, rok) VALUES (?, ?, ?)",
    [nazov, autor, rok],
    err => {
      if (err) return res.status(500).send("Chyba SQL");
      res.send("Kniha pridana");
    }
  );
});

// Uprava knihy
app.put("/api/knihy/:id", (req, res) => {
  const { nazov, autor, rok } = req.body;
  db.query(
    "UPDATE knihy SET nazov = ?, autor = ?, rok = ? WHERE id = ?",
    [nazov, autor, rok, req.params.id],
    err => {
      if (err) return res.status(500).send("Chyba SQL");
      res.send("Kniha upravena");
    }
  );
});

// Vymazanie knihy
app.delete("/api/knihy/:id", (req, res) => {
  db.query("DELETE FROM knihy WHERE id = ?", [req.params.id], err => {
    if (err) return res.status(500).send("Chyba SQL");
    res.send("Kniha vymazana");
  });
});

app.listen(3000, () => console.log("Server bezi na http://localhost:3000"));
