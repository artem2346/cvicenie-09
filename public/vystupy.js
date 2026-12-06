const typSelect = document.getElementById("typSelect");
const hlavicka = document.getElementById("hlavicka");
const riadky = document.getElementById("riadky");
const sprava = document.getElementById("sprava");


// Nacita vystup zvoleneho typu a vykresli ho ako tabulku.
// Stlpce tabulky beru nazvy z klucov prveho riadku (kazdy vystup ma ine stlpce).
async function nacitajVystup() {
  const odpoved = await fetch("/api/vystupy/" + encodeURIComponent(typSelect.value));
  const data = await odpoved.json();

  hlavicka.innerHTML = "";
  riadky.innerHTML = "";
  sprava.textContent = "";

  if (!odpoved.ok) {
    sprava.textContent = data.sprava;
    return;
  }
  if (data.length === 0) {
    sprava.textContent = "Ziadne zaznamy";
    return;
  }

  // Hlavicka: nazvy stlpcov (napr. "pocet_titulov" -> "pocet titulov")
  const stlpce = Object.keys(data[0]);
  const hlavickaRiadok = document.createElement("tr");
  stlpce.forEach(stlpec => {
    const th = document.createElement("th");
    th.textContent = stlpec.replace(/_/g, " ");
    hlavickaRiadok.appendChild(th);
  });
  hlavicka.appendChild(hlavickaRiadok);

  // Riadky s datami (textContent = ochrana proti XSS)
  data.forEach(zaznam => {
    const riadok = document.createElement("tr");
    stlpce.forEach(stlpec => {
      const td = document.createElement("td");
      td.textContent = zaznam[stlpec] ?? "-";
      riadok.appendChild(td);
    });
    riadky.appendChild(riadok);
  });
}

typSelect.addEventListener("change", nacitajVystup);
nacitajVystup();
