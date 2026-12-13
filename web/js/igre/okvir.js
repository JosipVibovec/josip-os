/* =========================================================
   Josip OS – zajednički prozor za mini igre
   Autor: Josip Vibovec · MMOS seminar 1
   Svaka igra (tetris, 2048, minolovac, zmija) koristi isti
   prozor: naslovna traka, gumbi "pravila", "nova igra", "✕".
   ========================================================= */
"use strict";

const Okvir = (() => {
  let aktivna = null;

  function prozor({ id, naslov, pravila, naNovu, naZatvori, naTipku }) {
    const el = document.createElement("div");
    el.className = "igra-overlay";
    el.id = "igra-" + id;
    el.innerHTML = `
      <div class="igra-okvir" tabindex="-1">
        <div class="pool-traka">
          <span>${naslov}</span>
          <span class="igra-info"></span>
          <button type="button" class="igra-pravila-gumb">pravila</button>
          <button type="button" class="igra-nova">nova igra</button>
          <button type="button" class="igra-zatvori" aria-label="Zatvori igru">✕</button>
        </div>
        <div class="igra-tijelo"></div>
        <p class="pool-poruka igra-poruka" aria-live="polite"></p>
        <div class="igra-pravila" hidden><h3>Pravila</h3>${pravila}</div>
      </div>`;
    document.body.appendChild(el);

    const api = {
      el,
      tijelo: el.querySelector(".igra-tijelo"),
      info: (t) => (el.querySelector(".igra-info").textContent = t),
      poruka: (t) => (el.querySelector(".igra-poruka").textContent = t),
      otvori() {
        if (aktivna && aktivna !== api) aktivna.zatvori();
        aktivna = api;
        el.classList.add("otvoren");
        document.activeElement && document.activeElement.blur();
        el.querySelector(".igra-okvir").focus();
      },
      zatvori() {
        el.classList.remove("otvoren");
        if (aktivna === api) aktivna = null;
        naZatvori && naZatvori();
        const unos = document.querySelector("#unos");
        if (unos) unos.focus();
      },
      otvorena: () => el.classList.contains("otvoren")
    };

    el.querySelector(".igra-zatvori").addEventListener("click", api.zatvori);
    el.querySelector(".igra-nova").addEventListener("click", () => naNovu());
    el.querySelector(".igra-pravila-gumb").addEventListener("click", () => {
      const p = el.querySelector(".igra-pravila");
      p.hidden = !p.hidden;
    });
    addEventListener("keydown", (e) => {
      if (!api.otvorena()) return;
      if (e.key === "Escape") return api.zatvori();
      if (naTipku && naTipku(e) === true) e.preventDefault();
    });
    return api;
  }

  // zajednički zvuk (Web Audio, bez datoteka)
  let ac = null;
  function zvuk(f, trajanje = 0.06, tip = "square", glasnoca = 0.05) {
    try {
      ac = ac || new (window.AudioContext || window.webkitAudioContext)();
      const o = ac.createOscillator(), g = ac.createGain();
      o.type = tip; o.frequency.value = f;
      g.gain.setValueAtTime(glasnoca, ac.currentTime);
      g.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + trajanje);
      o.connect(g).connect(ac.destination);
      o.start(); o.stop(ac.currentTime + trajanje);
    } catch (e) { /* zvuk nije obavezan */ }
  }

  // rekordi u localStorage (sigurno, i kad storage nije dostupan)
  const rekord = {
    citaj: (k) => { try { return Number(localStorage.getItem("rekord-" + k)) || 0; } catch (e) { return 0; } },
    pisi: (k, v) => { try { localStorage.setItem("rekord-" + k, v); } catch (e) {} }
  };

  return { prozor, zvuk, rekord };
})();
