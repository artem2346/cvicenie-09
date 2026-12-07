const formular = document.getElementById("formular");
const zoznam = document.getElementById("zoznam");
const sprava = document.getElementById("sprava");

function ukazSpravu(text, ok) {
  sprava.textContent = text;
  sprava.style.color = ok ? "green" : "red";
}

function vytvorRiadok(hodnoty) {
  const riadok = document.createElement("tr");
  hodnoty.forEach(hodnota => {
    const bunka = document.createElement("td");
    bunka.textContent = hodnota;
    riadok.appendChild(bunka);
  });
  return riadok;
}

function vytvorTlacidlo(text, akcia) {
  const tlacidlo = document.createElement("button");
  tlacidlo.textContent = text;
  tlacidlo.onclick = akcia;
  return tlacidlo;
}

function nacitajKnihy() {
  const hladat = document.getElementById("hladatInput").value;
  const zoradit = document.getElementById("zoraditSelect").value;
  const smer = document.getElementById("smerSelect").value;

  const params = new URLSearchParams({ hladat, zoradit, smer });

  fetch("/api/knihy?" + params.toString())
    .then(odpoved => odpoved.json())
    .then(knihy => {
      zoznam.innerHTML = "";

      knihy.forEach(kniha => {
        const riadok = vytvorRiadok([
          kniha.id,
          kniha.nazov,
          kniha.autor,
          kniha.rok,
          Number(kniha.cena).toFixed(2) + " €",
          kniha.kategoria || "-",
          kniha.pocet_kusov
        ]);

        const bunka = document.createElement("td");

        const pozicatBtn = document.createElement("button");
        pozicatBtn.textContent = "Pozicat";
        pozicatBtn.disabled = kniha.pocet_kusov <= 0;
        pozicatBtn.onclick = () => {
          fetch("/api/vypozicky", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ kniha_id: kniha.id })
          })
          .then(async res => {
            const msg = await res.text();
            alert(msg);
            if (res.ok) {
              nacitajKnihy();
              nacitajVypozicky();
            }
          });
        };
        bunka.appendChild(pozicatBtn);

        bunka.append(
          vytvorTlacidlo("Zmenit cenu", () => zmenCenu(kniha)),
          vytvorTlacidlo("Upravit", () => upravKnihu(kniha)),
          vytvorTlacidlo("Vymazat", () => vymazKnihu(kniha.id))
        );
        riadok.appendChild(bunka);
        zoznam.appendChild(riadok);
      });
    });
}

formular.addEventListener("submit", async event => {
  event.preventDefault();

  const kniha = {
    nazov: document.getElementById("nazov").value,
    autor: document.getElementById("autor").value,
    rok: Number(document.getElementById("rok").value),
    cena: Number(document.getElementById("cena").value),
    pocet_kusov: Number(document.getElementById("pocet_kusov").value),
    kategoria: document.getElementById("kategoria").value
  };

  const odpoved = await fetch("/api/knihy", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(kniha)
  });

  ukazSpravu(await odpoved.text(), odpoved.ok);
  if (odpoved.ok) {
    formular.reset();
    nacitajKnihy();
  }
});

async function zmenCenu(kniha) {
  const cena = prompt("Nova cena (€):", kniha.cena);
  if (cena === null) return;

  const odpoved = await fetch(`/api/knihy/${kniha.id}/cena`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ cena: Number(cena.replace(",", ".")) })
  });

  ukazSpravu(await odpoved.text(), odpoved.ok);
  nacitajKnihy();
}

async function upravKnihu(kniha) {
  const nazov = prompt("Novy nazov:", kniha.nazov);
  if (nazov === null) return;
  const autor = prompt("Novy autor:", kniha.autor);
  if (autor === null) return;
  const rok = prompt("Novy rok:", kniha.rok);
  if (rok === null) return;
  const cena = prompt("Nova cena (€):", kniha.cena);
  if (cena === null) return;
  const pocet_kusov = prompt("Pocet kusov:", kniha.pocet_kusov);
  if (pocet_kusov === null) return;
  const kategoria = prompt("Kategoria:", kniha.kategoria || "");
  if (kategoria === null) return;

  const odpoved = await fetch(`/api/knihy/${kniha.id}`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      nazov,
      autor,
      rok: Number(rok),
      cena: Number(cena.replace(",", ".")),
      pocet_kusov: Number(pocet_kusov),
      kategoria
    })
  });

  ukazSpravu(await odpoved.text(), odpoved.ok);
  nacitajKnihy();
}

async function vymazKnihu(id) {
  if (!confirm("Naozaj vymazat?")) return;

  const odpoved = await fetch(`/api/knihy/${id}`, { method: "DELETE" });
  ukazSpravu(await odpoved.text(), odpoved.ok);
  nacitajKnihy();
  nacitajVypozicky();
}

const mojeId = fetch("/api/me")
  .then(res => res.ok ? res.json() : null)
  .then(data => (data && data.prihlaseny ? data.pouzivatel.id : null));

function nacitajVypozicky() {
  Promise.all([fetch("/api/vypozicky").then(odpoved => odpoved.json()), mojeId])
    .then(([vypozicky, ja]) => {
      const tabulka = document.getElementById("zoznamVypoziciek");
      tabulka.innerHTML = "";

      vypozicky.forEach(v => {
        const riadok = vytvorRiadok([
          v.id,
          v.nazov,
          v.meno,
          v.datum_vypozicky,
          v.vratena ? "ano" : "nie",
          v.poznamka || "-"
        ]);

        const akcia = document.createElement("td");
        if (!v.vratena && v.pouzivatel_id === ja) akcia.appendChild(vytvorTlacidlo("Vratit", () => vratKnihu(v.id)));
        riadok.appendChild(akcia);
        tabulka.appendChild(riadok);
      });
    });
}

async function vratKnihu(id) {
  const odpoved = await fetch(`/api/vypozicky/${id}/vratit`, { method: "PATCH" });
  ukazSpravu(await odpoved.text(), odpoved.ok);
  nacitajKnihy();
  nacitajVypozicky();
}

document.getElementById("vymazVrateneBtn").addEventListener("click", async () => {
  if (!confirm("Vymazat vase vratene vypozicky?")) return;

  const odpoved = await fetch("/api/vypozicky/vratene", { method: "DELETE" });
  ukazSpravu(await odpoved.text(), odpoved.ok);
  nacitajVypozicky();
});

document.getElementById("hladatInput").addEventListener("input", nacitajKnihy);
document.getElementById("zoraditSelect").addEventListener("change", nacitajKnihy);
document.getElementById("smerSelect").addEventListener("change", nacitajKnihy);

document.getElementById("resetFilterBtn").addEventListener("click", () => {
  document.getElementById("hladatInput").value = "";
  document.getElementById("zoraditSelect").value = "id";
  document.getElementById("smerSelect").value = "ASC";
  nacitajKnihy();
});

nacitajKnihy();
nacitajVypozicky();
