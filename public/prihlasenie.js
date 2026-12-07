const prihlasenieForm = document.getElementById("prihlasenieForm");
const vysledokEl = document.getElementById("vysledok");

fetch("/api/me")
  .then(res => res.ok ? res.json() : null)
  .then(data => {
    if (!data || !data.prihlaseny) return;
    prihlasenieForm.hidden = true;
    vysledokEl.textContent = `Ste prihlaseny ako ${data.pouzivatel.meno} (${data.pouzivatel.email}).`;
  });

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
    vysledokEl.textContent = data.sprava;
    vysledokEl.style.color = "red";
    return;
  }

  window.location.href = "knihy.html";
});
