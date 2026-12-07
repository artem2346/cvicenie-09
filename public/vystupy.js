const infoEl = document.getElementById("vystupInfo");
const theadEl = document.getElementById("vystupHead");
const tbodyEl = document.getElementById("vystupBody");

async function nacitajVystup(typ, nazovZostavy) {
  localStorage.setItem("poslednyVystup", JSON.stringify({ typ, nazovZostavy }));

  const odpoved = await fetch("/api/vystupy/" + typ);
  if (!odpoved.ok) {
    const chyba = await odpoved.text();
    infoEl.textContent = chyba;
    theadEl.innerHTML = "";
    tbodyEl.innerHTML = "";
    return;
  }

  const data = await odpoved.json();
  infoEl.textContent = `Zostava: ${nazovZostavy} | Pocet zaznamov: ${data.length}`;

  theadEl.innerHTML = "";
  tbodyEl.innerHTML = "";

  if (data.length === 0) return;

  const stlpce = Object.keys(data[0]);
  const trHead = document.createElement("tr");
  stlpce.forEach(stlpec => {
    const th = document.createElement("th");
    th.textContent = stlpec;
    trHead.appendChild(th);
  });
  theadEl.appendChild(trHead);

  data.forEach(riadok => {
    const tr = document.createElement("tr");
    stlpce.forEach(stlpec => {
      const td = document.createElement("td");
      td.textContent = riadok[stlpec] === null ? "NULL" : riadok[stlpec];
      tr.appendChild(td);
    });
    tbodyEl.appendChild(tr);
  });
}

document.querySelectorAll("#vystupyTlacidla button").forEach(btn => {
  btn.addEventListener("click", () => {
    nacitajVystup(btn.dataset.typ, btn.textContent);
  });
});

const ulozenyVystup = localStorage.getItem("poslednyVystup");
if (ulozenyVystup) {
  const { typ, nazovZostavy } = JSON.parse(ulozenyVystup);
  nacitajVystup(typ, nazovZostavy);
}
