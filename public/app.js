// Spolocny skript pre vsetky stranky: tema, topbar, kontrola prihlasenia

// ---------- Tema (ulozena v localStorage pod klucom "tema") ----------
function nastavTemu(tema) {
  document.body.classList.toggle("dark-mode", tema === "dark");
  localStorage.setItem("tema", tema);

  const temaBtn = document.getElementById("temaBtn");
  if (temaBtn) temaBtn.textContent = tema === "dark" ? "Svetly rezim" : "Tmavy rezim";
}

// Temu nastavime hned, este pred nacitanim topbaru
nastavTemu(localStorage.getItem("tema") || "light");


// ---------- Prihlaseny pouzivatel ----------
// Ostatne skripty mozu pouzit: prihlasenyPouzivatel.then(p => ...)
// p = { id, meno, email } alebo null, ak nikto nie je prihlaseny
const prihlasenyPouzivatel = fetch("/api/me")
  .then(odpoved => (odpoved.ok ? odpoved.json() : null))
  .catch(() => null);


// ---------- Topbar ----------
fetch("topbar.html")
  .then(odpoved => odpoved.text())
  .then(async html => {
    document.body.insertAdjacentHTML("afterbegin", html);

    // Prepinac temy
    nastavTemu(localStorage.getItem("tema") || "light"); // aktualizuje text tlacidla
    document.getElementById("temaBtn").addEventListener("click", () => {
      const nova = document.body.classList.contains("dark-mode") ? "light" : "dark";
      nastavTemu(nova);
    });

    // Meno prihlaseneho + tlacidlo odhlasenia
    const pouzivatel = await prihlasenyPouzivatel;
    if (pouzivatel) {
      document.getElementById("prihlasenyMeno").textContent = "Prihlaseny: " + pouzivatel.meno;
      document.getElementById("prihlasenieLink").hidden = true;
      document.getElementById("odhlasitBtn").hidden = false;
    }

    document.getElementById("odhlasitBtn").addEventListener("click", async () => {
      await fetch("/api/odhlasenie", { method: "POST" });
      window.location.href = "prihlasenie.html";
    });
  });
