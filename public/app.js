const formular = document.querySelector("#formular");
const zoznam = document.querySelector("#zoznam");


async function nacitajKnihy() {
  const odpoved = await fetch("/api/knihy");
  const knihy = await odpoved.json();

  zoznam.innerHTML = "";
  for (const kniha of knihy) {
    const riadok = document.createElement("tr");
    riadok.innerHTML = `
      <td>${kniha.id}</td>
      <td>${kniha.nazov}</td>
      <td>${kniha.autor}</td>
      <td>${kniha.rok}</td>
      <td>
        <button class="upravit">Upravit</button>
        <button class="vymazat">Vymazat</button>
      </td>`;

    riadok.querySelector(".vymazat").onclick = () => vymazKnihu(kniha.id);
    riadok.querySelector(".upravit").onclick = () => upravKnihu(kniha);
    zoznam.append(riadok);
  }
}


formular.addEventListener("submit", async e => {
  e.preventDefault();
  const kniha = {
    nazov: document.querySelector("#nazov").value,
    autor: document.querySelector("#autor").value,
    rok: Number(document.querySelector("#rok").value)
  };

  await fetch("/api/knihy", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(kniha)
  });

  formular.reset();
  nacitajKnihy();
});


async function vymazKnihu(id) {
  if (!confirm("Naozaj vymazat?")) return;
  await fetch(`/api/knihy/${id}`, { method: "DELETE" });
  nacitajKnihy();
}


async function upravKnihu(kniha) {
  const nazov = prompt("Novy nazov:", kniha.nazov);
  if (nazov === null) return;
  const autor = prompt("Novy autor:", kniha.autor);
  if (autor === null) return;
  const rok = prompt("Novy rok:", kniha.rok);
  if (rok === null) return;

  await fetch(`/api/knihy/${kniha.id}`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ nazov, autor, rok: Number(rok) })
  });
  nacitajKnihy();
}

nacitajKnihy();
