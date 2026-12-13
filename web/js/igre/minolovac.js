/* =========================================================
   Josip OS – Minolovac (klasična Windows pravila)
   Autor: Josip Vibovec · MMOS seminar 1
   - težine: Početnik 9×9 / 10 mina, Srednji 16×16 / 40, Stručnjak 30×16 / 99
   - prvi klik nikad nije mina (mine se postavljaju nakon prvog klika,
     izvan kliknutog polja i njegovih susjeda, pa se uvijek otvori prostor)
   - lijevi klik otvara, desni klik (ili dugi dodir) stavlja zastavicu ili "?"
   - klik na otvoreni broj s točnim brojem zastavica oko njega otvara
     sve susjede (chording)
   - otvaranje praznog polja (0) automatski otvara susjede
   - pobjeda: otvorena sva polja bez mina
   ========================================================= */
"use strict";

const Minolovac = (() => {
  const TEZINE = {
    pocetnik: { s: 9, v: 9, mine: 10, naziv: "Početnik" },
    srednji: { s: 16, v: 16, mine: 40, naziv: "Srednji" },
    strucnjak: { s: 30, v: 16, mine: 99, naziv: "Stručnjak" }
  };
  const BOJE_BROJEVA = ["", "#3b82f6", "#22c55e", "#ef4444", "#6366f1", "#b91c1c", "#0891b2", "#111827", "#6b7280"];

  let p, mreza, odabir, tezina = "pocetnik";
  let polja, s, v, brojMina, postavljene, otvoreno, kraj, start, sat, zastavica;

  const susjedi = (x, y) => {
    const r = [];
    for (let dy = -1; dy <= 1; dy++)
      for (let dx = -1; dx <= 1; dx++) {
        if (!dx && !dy) continue;
        const nx = x + dx, ny = y + dy;
        if (nx >= 0 && ny >= 0 && nx < s && ny < v) r.push([nx, ny]);
      }
    return r;
  };
  const P = (x, y) => polja[y * s + x];

  function postaviMine(sx, sy) {
    const zabranjeno = new Set([`${sx},${sy}`, ...susjedi(sx, sy).map(([x, y]) => `${x},${y}`)]);
    const kandidati = [];
    for (let y = 0; y < v; y++) for (let x = 0; x < s; x++) if (!zabranjeno.has(`${x},${y}`)) kandidati.push([x, y]);
    for (let i = 0; i < brojMina; i++) {
      const j = i + Math.floor(Math.random() * (kandidati.length - i));
      [kandidati[i], kandidati[j]] = [kandidati[j], kandidati[i]];
      P(...kandidati[i]).mina = true;
    }
    for (let y = 0; y < v; y++)
      for (let x = 0; x < s; x++) P(x, y).broj = susjedi(x, y).filter(([a, b]) => P(a, b).mina).length;
    postavljene = true;
    start = Date.now();
    sat = setInterval(info, 1000);
  }

  function otvori1(x, y) {
    const f = P(x, y);
    if (f.otvoreno || f.oznaka === "zastava") return;
    f.otvoreno = true; otvoreno++;
    if (f.mina) return poraz(f);
    if (f.broj === 0) {
      // otvaranje praznog prostora (flood fill)
      const stog = [[x, y]];
      while (stog.length) {
        const [cx, cy] = stog.pop();
        for (const [nx, ny] of susjedi(cx, cy)) {
          const n = P(nx, ny);
          if (n.otvoreno || n.mina || n.oznaka === "zastava") continue;
          n.otvoreno = true; otvoreno++;
          if (n.broj === 0) stog.push([nx, ny]);
        }
      }
    }
  }

  function klik(x, y) {
    if (kraj) return;
    if (!postavljene) postaviMine(x, y);
    const f = P(x, y);
    if (f.otvoreno) {
      // chording: broj zastavica oko broja = broj → otvori ostale susjede
      const oko = susjedi(x, y);
      if (f.broj > 0 && oko.filter(([a, b]) => P(a, b).oznaka === "zastava").length === f.broj)
        oko.forEach(([a, b]) => !kraj && otvori1(a, b));
    } else otvori1(x, y);
    provjeriPobjedu();
    crtaj();
    if (!kraj) Okvir.zvuk(700, 0.02, "square", 0.03);
  }

  function oznaci(x, y) {
    if (kraj) return;
    const f = P(x, y);
    if (f.otvoreno) return;
    f.oznaka = f.oznaka === null ? "zastava" : f.oznaka === "zastava" ? "upitnik" : null;
    crtaj();
  }

  function poraz(f) {
    kraj = true; clearInterval(sat);
    f.eksplodirala = true;
    Okvir.zvuk(90, 0.4, "sawtooth", 0.08);
    p.poruka(`💥 Mina! Kraj igre. Klikni "nova igra" za novi pokušaj.`);
  }

  function provjeriPobjedu() {
    if (kraj || otvoreno !== s * v - brojMina) return;
    kraj = true; clearInterval(sat);
    polja.forEach((f) => f.mina && (f.oznaka = "zastava"));
    const vrijeme = Math.floor((Date.now() - start) / 1000);
    const kljuc = "minolovac-" + tezina, naj = Okvir.rekord.citaj(kljuc);
    if (!naj || vrijeme < naj) Okvir.rekord.pisi(kljuc, vrijeme);
    p.poruka(`😎 Pobjeda za ${vrijeme} s! Najbolje vrijeme (${TEZINE[tezina].naziv}): ${Math.min(vrijeme, naj || vrijeme)} s.`);
    Okvir.zvuk(784, 0.3, "triangle", 0.08);
  }

  function info() {
    const zast = polja.filter((f) => f.oznaka === "zastava").length;
    const t = postavljene ? Math.min(999, Math.floor(((kraj ? Date.now() : Date.now()) - start) / 1000)) : 0;
    p.info(`💣 ${brojMina - zast} · ⏱ ${t} s`);
  }

  function crtaj() {
    mreza.style.gridTemplateColumns = `repeat(${s}, var(--mina-vel))`;
    mreza.innerHTML = "";
    polja.forEach((f, i) => {
      const b = document.createElement("button");
      b.type = "button";
      b.className = "mina-polje";
      b.dataset.i = i;
      if (f.otvoreno || (kraj && f.mina)) {
        b.classList.add("otvoreno");
        if (f.mina) { b.textContent = "💣"; if (f.eksplodirala) b.classList.add("eksplozija"); }
        else if (f.broj) { b.textContent = f.broj; b.style.color = BOJE_BROJEVA[f.broj]; }
      } else if (f.oznaka === "zastava") {
        b.textContent = kraj && !f.mina ? "❌" : "🚩";
      } else if (f.oznaka === "upitnik") b.textContent = "?";
      mreza.appendChild(b);
    });
    info();
  }

  function nova() {
    clearInterval(sat);
    ({ s, v, mine: brojMina } = TEZINE[tezina]);
    polja = Array.from({ length: s * v }, () => ({ mina: false, broj: 0, otvoreno: false, oznaka: null }));
    postavljene = false; otvoreno = 0; kraj = false; start = 0;
    p.poruka(`${TEZINE[tezina].naziv}: ${s}×${v}, ${brojMina} mina. Lijevi klik otvara, desni (ili dugi dodir) stavlja 🚩.`);
    crtaj();
  }

  function otvori() {
    if (!p) {
      p = Okvir.prozor({
        id: "minolovac", naslov: "💣 josip-os/minolovac",
        pravila: `<ol>
          <li>Otvori sva polja koja <b>nisu</b> mine.</li>
          <li>Broj na polju govori koliko mina ima u 8 susjednih polja.</li>
          <li><b>Prvi klik nikad nije mina</b>, uvijek otvara prostor za početak.</li>
          <li><b>Desni klik</b> (na mobitelu dugi dodir): 🚩 zastavica → ? → prazno.</li>
          <li>Klik na otvoreni broj oko kojeg je točno toliko zastavica otvara sve ostale susjede. Ako je zastavica kriva, aktivirat ćeš minu!</li>
          <li>Prazno polje (0) automatski otvara susjede.</li>
          <li>Težine kao u klasičnom Windows Minesweeperu: 9×9/10, 16×16/40, 30×16/99.</li>
        </ol>`,
        naNovu: nova
      });
      odabir = document.createElement("div");
      odabir.className = "mina-tezine";
      odabir.innerHTML = Object.entries(TEZINE).map(([k, t]) =>
        `<button type="button" data-t="${k}">${t.naziv} <small>${t.s}×${t.v}/${t.mine}</small></button>`).join("");
      odabir.addEventListener("click", (e) => {
        const b = e.target.closest("button[data-t]");
        if (!b) return;
        tezina = b.dataset.t;
        odabir.querySelectorAll("button").forEach((x) => x.classList.toggle("odabran", x === b));
        nova();
      });
      mreza = document.createElement("div");
      mreza.className = "mina-mreza";
      p.tijelo.append(odabir, mreza);

      mreza.addEventListener("click", (e) => {
        const b = e.target.closest(".mina-polje"); if (!b) return;
        const i = +b.dataset.i; klik(i % s, Math.floor(i / s));
      });
      mreza.addEventListener("contextmenu", (e) => {
        e.preventDefault();
        const b = e.target.closest(".mina-polje"); if (!b) return;
        const i = +b.dataset.i; oznaci(i % s, Math.floor(i / s));
      });
      // dugi dodir na mobitelu = zastavica
      let dodir = null;
      mreza.addEventListener("touchstart", (e) => {
        const b = e.target.closest(".mina-polje"); if (!b) return;
        dodir = setTimeout(() => { const i = +b.dataset.i; oznaci(i % s, Math.floor(i / s)); dodir = "gotovo"; }, 450);
      }, { passive: true });
      mreza.addEventListener("touchend", (e) => {
        if (dodir === "gotovo") e.preventDefault();
        else clearTimeout(dodir);
        dodir = null;
      });
      odabir.querySelector('[data-t="pocetnik"]').classList.add("odabran");
    }
    p.otvori();
    nova();
  }

  return { otvori };
})();
