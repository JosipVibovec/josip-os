/* =========================================================
   Josip OS – Parovi (Memory / Concentration)
   Autor: Josip Vibovec · MMOS seminar 1
   Pravila:
   - 16 karata (8 parova) okrenuto je licem prema dolje
   - u jednom potezu okreneš dvije karte
   - ako su iste, par ostaje otvoren; ako nisu, karte se nakon
     kratke pauze ponovno okreću
   - igra završava kad su svi parovi pronađeni
   - cilj: što manje poteza (rekord se pamti) i što kraće vrijeme
   ========================================================= */
"use strict";

const Parovi = (() => {
  const SLIKE = ["🐳", "⚓", "🏛️", "🌊", "🫒", "⛵", "🐧", "🧱"];   // Docker, more, Dalmacija, Linux, slojevi
  let p, karte, otvorene, potezi, nadjeno, blokirano, pocetak, sat;

  function nova() {
    const spil = [...SLIKE, ...SLIKE];
    for (let i = spil.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [spil[i], spil[j]] = [spil[j], spil[i]]; }
    karte = spil.map((s) => ({ s, otvorena: false, nadjena: false }));
    otvorene = []; potezi = 0; nadjeno = 0; blokirano = false; pocetak = null;
    clearInterval(sat);
    p.poruka("Pronađi svih 8 parova. Klikni dvije karte.");
    crtaj();
  }

  function klik(i) {
    const k = karte[i];
    if (blokirano || k.otvorena || k.nadjena) return;
    if (!pocetak) { pocetak = Date.now(); sat = setInterval(info, 1000); }
    k.otvorena = true; otvorene.push(i);
    Okvir.zvuk(520, 0.04, "triangle", 0.04);
    if (otvorene.length === 2) {
      potezi++;
      const [a, b] = otvorene.map((x) => karte[x]);
      if (a.s === b.s) {
        a.nadjena = b.nadjena = true; nadjeno++; otvorene = [];
        Okvir.zvuk(880, 0.12, "triangle", 0.05);
        if (nadjeno === SLIKE.length) return pobjeda();
        p.poruka(`Par! ${a.s}`);
      } else {
        blokirano = true;
        setTimeout(() => { a.otvorena = b.otvorena = false; otvorene = []; blokirano = false; crtaj(); }, 800);
      }
    }
    crtaj();
  }

  function pobjeda() {
    clearInterval(sat);
    const sek = Math.round((Date.now() - pocetak) / 1000);
    const rekord = Okvir.rekord.citaj("parovi");
    const novi = !rekord || potezi < rekord;
    if (novi) Okvir.rekord.pisi("parovi", potezi);
    p.poruka(`🏆 Svi parovi pronađeni u ${potezi} poteza (${sek} s).${novi ? " Novi rekord!" : ""} (najmanje moguće: 8)`);
    crtaj();
  }

  function info() {
    const sek = pocetak ? Math.round((Date.now() - pocetak) / 1000) : 0;
    p.info(`potezi ${potezi} · parovi ${nadjeno}/8 · ${sek} s · rekord ${Okvir.rekord.citaj("parovi") || "–"} poteza`);
  }

  function crtaj() {
    const m = p.tijelo.querySelector(".parovi-mreza");
    m.innerHTML = "";
    karte.forEach((k, i) => {
      const b = document.createElement("button");
      b.type = "button";
      b.className = "parovi-karta" + (k.otvorena || k.nadjena ? " otvorena" : "") + (k.nadjena ? " nadjena" : "");
      b.textContent = k.otvorena || k.nadjena ? k.s : "◆";
      b.setAttribute("aria-label", k.otvorena || k.nadjena ? k.s : "zatvorena karta");
      b.onclick = () => klik(i);
      m.appendChild(b);
    });
    info();
  }

  function otvori() {
    if (!p) {
      p = Okvir.prozor({
        id: "parovi", naslov: "🃏 Parovi",
        pravila: `<ul>
          <li>16 karata (8 parova) leži licem prema dolje.</li>
          <li>U jednom potezu okreneš <b>dvije</b> karte. Ako su iste, par ostaje otvoren.</li>
          <li>Ako nisu iste, karte se nakon kratke pauze ponovno okreću; zapamti gdje su bile!</li>
          <li>Igra završava kad pronađeš svih 8 parova. Cilj je što manje poteza (najmanje moguće je 8).</li></ul>`,
        naNovu: nova,
        naZatvori: () => clearInterval(sat)
      });
      p.tijelo.innerHTML = '<div class="parovi-mreza"></div>';
    }
    p.otvori();
    nova();
  }

  return { otvori };
})();
