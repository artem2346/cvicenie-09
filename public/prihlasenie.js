const prihlasenieForm = document.getElementById("prihlasenieForm");
const vysledokEl = document.getElementById("vysledok");


// Ak je pouzivatel uz prihlaseny (cookie), ukazeme mu to namiesto formulara
prihlasenyPouzivatel.then(pouzivatel => {
  if (!pouzivatel) return;
  prihlasenieForm.hidden = true;
  vysledokEl.textContent = `Ste prihlaseny ako ${pouzivatel.meno} (${pouzivatel.email}).`;
});


// Odoslanie prihlasovacieho formulara
prihlasenieForm.addEventListener("submit", async event => {
  event.preventDefault();

  const udaje = {
    email: document.getElementById("email").value,
    heslo: document.getElementById("heslo").value
  };

  const odpoved = await fetch("/api/prihlasenie", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(udaje)
  });

  const data = await odpoved.json();

  if (!odpoved.ok) {
    vysledokEl.textContent = data.sprava; // textContent = ochrana proti XSS
    vysledokEl.style.color = "red";
    return;
  }

  // Server nastavil cookie user_id -> prejdeme na knihy
  window.location.href = "knihy.html";
});
