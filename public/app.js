function inicializujStav() {
  const ulozenaTema = localStorage.getItem("tema");
  if (ulozenaTema === "dark") {
    document.body.classList.add("dark-mode");
  }

  const temaBtn = document.getElementById("temaBtn");
  if (temaBtn) {
    temaBtn.onclick = () => {
      document.body.classList.toggle("dark-mode");
      const jeTmavy = document.body.classList.contains("dark-mode");
      localStorage.setItem("tema", jeTmavy ? "dark" : "light");
    };
  }

  const stavEl = document.getElementById("stavPrihlasenia");
  if (!stavEl) return;

  fetch("/api/me")
    .then(res => res.ok ? res.json() : null)
    .then(data => {
      if (data && data.prihlaseny) {
        stavEl.innerHTML = "Prihlaseny: <strong></strong> ";
        stavEl.querySelector("strong").textContent = data.pouzivatel.meno;
        const odhlasitBtn = document.createElement("button");
        odhlasitBtn.textContent = "Odhlasit";
        odhlasitBtn.onclick = () => {
          fetch("/api/odhlasenie", { method: "POST" })
            .then(() => location.reload());
        };
        stavEl.appendChild(odhlasitBtn);
      } else {
        stavEl.innerHTML = `<a href="prihlasenie.html">Neprihlaseny</a>`;
      }
    });
}

fetch("topbar.html")
  .then(odpoved => odpoved.text())
  .then(html => {
    document.body.insertAdjacentHTML("afterbegin", html);
    inicializujStav();
  });
