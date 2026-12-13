/* =========================================================
   Josip OS – 2048 (originalna pravila Gabriele Cirullija)
   Autor: Josip Vibovec · MMOS seminar 1
   - ploča 4 × 4, na početku 2 pločice
   - nakon svakog poteza nova pločica: 2 (90 %) ili 4 (10 %)
   - iste pločice se spajaju; svaka pločica najviše jednom po potezu
   - bodovi = zbroj vrijednosti spojenih pločica
   - pobjeda: pločica 2048 (može se nastaviti); poraz: nema poteza
   ========================================================= */
"use strict";

const Igra2048 = (() => {
  let p, mreza, ploca, bodovi, pobijedio, kraj, novaPoz, spojenePoz;

  function prazna() { return Array.from({ length: 4 }, () => Array(4).fill(0)); }

  function dodajPlocicu() {
    const slobodna = [];
    ploca.forEach((r, y) => r.forEach((v, x) => !v && slobodna.push([x, y])));
    if (!slobodna.length) return;
    const [x, y] = slobodna[Math.floor(Math.random() * slobodna.length)];
    ploca[y][x] = Math.random() < 0.9 ? 2 : 4;
    novaPoz = `${x},${y}`;
  }

  // pomak jednog reda ulijevo; vraća novi red, dobivene bodove i spojene indekse
  function pomakniRed(red) {
    const brojevi = red.filter((v) => v);
    const novi = [], spojeni = [];
    let dobiveno = 0;
    for (let i = 0; i < brojevi.length; i++) {
      if (brojevi[i] === brojevi[i + 1]) {
        novi.push(brojevi[i] * 2);
        dobiveno += brojevi[i] * 2;
        spojeni.push(novi.length - 1);
        i++;                                   // spojena pločica se ne spaja ponovno
      } else novi.push(brojevi[i]);
    }
    while (novi.length < 4) novi.push(0);
    return { novi, dobiveno, spojeni };
  }

  // smjer: 0 lijevo, 1 gore, 2 desno, 3 dolje
  function potez(smjer) {
    if (kraj) return;
    let promjena = false, dobiveno = 0;
    spojenePoz = new Set();
    const citaj = (i, j) => [ [i, j], [j, i], [i, 3 - j], [3 - j, i] ][smjer];   // [y, x]
    for (let i = 0; i < 4; i++) {
      const red = [0, 1, 2, 3].map((j) => { const [y, x] = citaj(i, j); return ploca[y][x]; });
      const r = pomakniRed(red);
      dobiveno += r.dobiveno;
      r.novi.forEach((v, j) => {
        const [y, x] = citaj(i, j);
        if (ploca[y][x] !== v) promjena = true;
        ploca[y][x] = v;
      });
      r.spojeni.forEach((j) => { const [y, x] = citaj(i, j); spojenePoz.add(`${x},${y}`); });
    }
    if (!promjena) return;                     // potez koji ništa ne mijenja ne dodaje pločicu
    bodovi += dobiveno;
    if (dobiveno) Okvir.zvuk(300 + Math.log2(dobiveno) * 40, 0.06, "triangle", 0.06);
    dodajPlocicu();
    if (!pobijedio && ploca.some((r) => r.includes(2048))) {
      pobijedio = true;
      p.poruka("🏆 2048! Pobijedio si. Možeš nastaviti igrati za veći rezultat.");
    }
    if (!imaPoteza()) {
      kraj = true;
      p.poruka(`Nema više poteza. Kraj igre s ${bodovi} bodova. Klikni "nova igra".`);
    }
    Okvir.rekord.pisi("2048", Math.max(bodovi, Okvir.rekord.citaj("2048")));
    crtaj();
  }

  function imaPoteza() {
    for (let y = 0; y < 4; y++)
      for (let x = 0; x < 4; x++) {
        if (!ploca[y][x]) return true;
        if (x < 3 && ploca[y][x] === ploca[y][x + 1]) return true;
        if (y < 3 && ploca[y][x] === ploca[y + 1][x]) return true;
      }
    return false;
  }

  function crtaj() {
    mreza.innerHTML = "";
    ploca.forEach((r, y) => r.forEach((v, x) => {
      const d = document.createElement("div");
      d.className = "p2048" + (v ? ` v${Math.min(v, 4096)}` : "");
      if (`${x},${y}` === novaPoz) d.classList.add("nova");
      if (spojenePoz && spojenePoz.has(`${x},${y}`)) d.classList.add("spojena");
      d.textContent = v || "";
      mreza.appendChild(d);
    }));
    p.info(`Bodovi: ${bodovi} · Rekord: ${Math.max(bodovi, Okvir.rekord.citaj("2048"))}`);
    novaPoz = null;
  }

  function nova() {
    ploca = prazna(); bodovi = 0; pobijedio = false; kraj = false; spojenePoz = null;
    dodajPlocicu(); dodajPlocicu();
    p.poruka("Strelice ili WASD (na mobitelu povuci prstom). Spoji pločice do 2048!");
    crtaj();
  }

  function tipka(e) {
    const m = { ArrowLeft: 0, a: 0, ArrowUp: 1, w: 1, ArrowRight: 2, d: 2, ArrowDown: 3, s: 3 };
    const s = m[e.key] ?? m[e.key.toLowerCase()];
    if (s === undefined) return false;
    potez(s);
    return true;
  }

  function otvori() {
    if (!p) {
      p = Okvir.prozor({
        id: "2048", naslov: "🔢 josip-os/2048",
        pravila: `<ol>
          <li>Strelicama pomičeš <b>sve</b> pločice do kraja u tom smjeru.</li>
          <li>Dvije pločice iste vrijednosti koje se sudare spajaju se u jednu (2+2=4, 4+4=8…).</li>
          <li>Pločica nastala spajanjem ne može se u istom potezu spojiti ponovno.</li>
          <li>Nakon svakog poteza pojavi se nova pločica: <b>2</b> (90 %) ili <b>4</b> (10 %).</li>
          <li>Potez koji ništa ne pomakne ne vrijedi.</li>
          <li>Bodovi su zbroj svih spojenih pločica. Cilj je pločica <b>2048</b>; nakon toga možeš nastaviti.</li>
          <li>Kraj: ploča je puna i nijedan potez više nije moguć.</li>
        </ol>`,
        naNovu: nova, naTipku: tipka
      });
      mreza = document.createElement("div");
      mreza.className = "mreza2048";
      p.tijelo.appendChild(mreza);
      // povlačenje prstom na mobitelu
      let start = null;
      mreza.addEventListener("touchstart", (e) => { start = e.touches[0]; }, { passive: true });
      mreza.addEventListener("touchend", (e) => {
        if (!start) return;
        const t = e.changedTouches[0], dx = t.clientX - start.clientX, dy = t.clientY - start.clientY;
        if (Math.max(Math.abs(dx), Math.abs(dy)) > 30) potez(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 2 : 0) : (dy > 0 ? 3 : 1));
        start = null;
      });
    }
    p.otvori();
    nova();
  }

  return { otvori, _test: { pomakniRed } };
})();
