/* =========================================================
   Josip OS – Četiri u nizu (Connect Four)
   Autor: Josip Vibovec · MMOS seminar 1
   Službena pravila:
   - ploča 7 stupaca × 6 redaka, postavljena okomito
   - igrači naizmjence ubacuju žeton u stupac; žeton pada na
     najniže slobodno mjesto
   - pobjeđuje tko prvi složi 4 svoja žetona u nizu:
     vodoravno, okomito ili dijagonalno
   - ako se ploča popuni bez niza od 4, igra je neriješena
   - prvi igra crveni
   Protivnik: računalo (minimax s alfa-beta rezanjem) ili 2 igrača.
   ========================================================= */
"use strict";

const CetiriUNizu = (() => {
  const S = 7, R = 6;
  let p, ploca, naPotezu, kraj, protivRacunala = true, tezina = 5, pobjednickaPolja = [], razmisljam = false;

  function nova() {
    ploca = Array.from({ length: R }, () => Array(S).fill(0));   // 0 prazno, 1 crveni (ti), 2 žuti
    naPotezu = 1; kraj = false; pobjednickaPolja = []; razmisljam = false;
    p.poruka(protivRacunala ? "Ti si 🔴 i igraš prvi. Klikni stupac ili pritisni 1–7." : "Igra za dvoje: 🔴 počinje.");
    crtaj();
  }

  const slobodniRed = (b, s) => { for (let r = R - 1; r >= 0; r--) if (!b[r][s]) return r; return -1; };

  function niz(b, igrac) {
    const smjerovi = [[0, 1], [1, 0], [1, 1], [1, -1]];
    for (let r = 0; r < R; r++) for (let s = 0; s < S; s++) {
      if (b[r][s] !== igrac) continue;
      for (const [dr, ds] of smjerovi) {
        const polja = [[r, s]];
        for (let k = 1; k < 4; k++) {
          const rr = r + dr * k, ss = s + ds * k;
          if (rr < 0 || rr >= R || ss < 0 || ss >= S || b[rr][ss] !== igrac) break;
          polja.push([rr, ss]);
        }
        if (polja.length === 4) return polja;
      }
    }
    return null;
  }
  const puna = (b) => b[0].every(Boolean);

  function odigraj(s) {
    if (kraj || razmisljam) return;
    const r = slobodniRed(ploca, s);
    if (r < 0) return p.poruka("Taj stupac je pun. Odaberi drugi.");
    ploca[r][s] = naPotezu;
    Okvir.zvuk(naPotezu === 1 ? 330 : 440, 0.07, "triangle", 0.05);
    const pobjeda = niz(ploca, naPotezu);
    if (pobjeda) return zavrsi(naPotezu, pobjeda);
    if (puna(ploca)) return zavrsi(0);
    naPotezu = 3 - naPotezu;
    crtaj();
    if (protivRacunala && naPotezu === 2) {
      razmisljam = true; p.poruka("Računalo razmišlja… 🤔");
      setTimeout(() => { razmisljam = false; odigraj(najboljiPotez()); }, 350);
    } else p.poruka(`Na potezu: ${naPotezu === 1 ? "🔴" : "🟡"}`);
  }

  function zavrsi(tko, polja) {
    kraj = true; pobjednickaPolja = polja || [];
    if (tko === 0) p.poruka("Neriješeno – ploča je puna. 🤝");
    else if (protivRacunala) {
      p.poruka(tko === 1 ? "🏆 Pobijedio si računalo!" : "Računalo je složilo četiri u nizu. Probaj ponovno!");
      if (tko === 1) Okvir.rekord.pisi("cetiri", Okvir.rekord.citaj("cetiri") + 1);
    } else p.poruka(`🏆 Pobjeda: ${tko === 1 ? "🔴 crveni" : "🟡 žuti"}!`);
    Okvir.zvuk(tko === 2 && protivRacunala ? 150 : 880, 0.3, "triangle", 0.06);
    crtaj();
  }

  /* --- računalo: minimax s alfa-beta rezanjem, središnji stupci prvi --- */
  const REDOSLIJED = [3, 2, 4, 1, 5, 0, 6];
  function ocjena(b) {
    let o = 0;
    for (let r = 0; r < R; r++) o += (b[r][3] === 2 ? 3 : b[r][3] === 1 ? -3 : 0);
    const prozori = [];
    for (let r = 0; r < R; r++) for (let s = 0; s < S; s++) {
      if (s + 3 < S) prozori.push([0, 1, 2, 3].map((k) => b[r][s + k]));
      if (r + 3 < R) prozori.push([0, 1, 2, 3].map((k) => b[r + k][s]));
      if (r + 3 < R && s + 3 < S) prozori.push([0, 1, 2, 3].map((k) => b[r + k][s + k]));
      if (r + 3 < R && s - 3 >= 0) prozori.push([0, 1, 2, 3].map((k) => b[r + k][s - k]));
    }
    for (const w of prozori) {
      const ja = w.filter((x) => x === 2).length, ti = w.filter((x) => x === 1).length, prazno = 4 - ja - ti;
      if (ja === 3 && prazno === 1) o += 5; else if (ja === 2 && prazno === 2) o += 2;
      if (ti === 3 && prazno === 1) o -= 4;
    }
    return o;
  }
  function minimax(b, dubina, a, beta, max) {
    if (niz(b, 2)) return 100000 + dubina;
    if (niz(b, 1)) return -100000 - dubina;
    if (dubina === 0 || puna(b)) return ocjena(b);
    let naj = max ? -Infinity : Infinity;
    for (const s of REDOSLIJED) {
      const r = slobodniRed(b, s); if (r < 0) continue;
      b[r][s] = max ? 2 : 1;
      const v = minimax(b, dubina - 1, a, beta, !max);
      b[r][s] = 0;
      if (max) { naj = Math.max(naj, v); a = Math.max(a, v); } else { naj = Math.min(naj, v); beta = Math.min(beta, v); }
      if (a >= beta) break;
    }
    return naj;
  }
  function najboljiPotez() {
    let naj = -Infinity, potez = REDOSLIJED.find((s) => slobodniRed(ploca, s) >= 0);
    for (const s of REDOSLIJED) {
      const r = slobodniRed(ploca, s); if (r < 0) continue;
      ploca[r][s] = 2;
      const v = minimax(ploca, tezina, -Infinity, Infinity, false);
      ploca[r][s] = 0;
      if (v > naj) { naj = v; potez = s; }
    }
    return potez;
  }

  function crtaj() {
    const mreza = p.tijelo.querySelector(".c4-ploca");
    mreza.innerHTML = "";
    for (let r = 0; r < R; r++) for (let s = 0; s < S; s++) {
      const b = document.createElement("button");
      b.type = "button";
      b.className = "c4-polje" + (ploca[r][s] === 1 ? " crveni" : ploca[r][s] === 2 ? " zuti" : "") +
        (pobjednickaPolja.some(([a, c]) => a === r && c === s) ? " pobjeda" : "");
      b.setAttribute("aria-label", `stupac ${s + 1}`);
      b.onclick = () => { if (!(protivRacunala && naPotezu === 2)) odigraj(s); };
      mreza.appendChild(b);
    }
    p.info(`${protivRacunala ? "protiv računala" : "2 igrača"} · pobjede protiv računala: ${Okvir.rekord.citaj("cetiri")}`);
  }

  function otvori() {
    if (!p) {
      p = Okvir.prozor({
        id: "cetiri", naslov: "🔴 Četiri u nizu",
        pravila: `<ul>
          <li>Ploča ima 7 stupaca i 6 redaka. Žeton ubačen u stupac pada na najniže slobodno mjesto.</li>
          <li>Igrači igraju naizmjence; prvi igra 🔴 crveni.</li>
          <li>Pobjeđuje tko prvi složi <b>4 žetona u nizu</b>: vodoravno, okomito ili dijagonalno.</li>
          <li>Ako se ploča popuni bez niza od četiri, igra je neriješena.</li>
          <li>Upravljanje: klik na stupac ili tipke <b>1–7</b>.</li></ul>`,
        naNovu: nova,
        naTipku: (e) => { const n = Number(e.key); if (n >= 1 && n <= 7) { if (!(protivRacunala && naPotezu === 2)) odigraj(n - 1); return true; } }
      });
      p.tijelo.innerHTML = `<div class="mina-tezine c4-nacin">
          <button type="button" data-n="r" class="odabran">protiv računala</button>
          <button type="button" data-n="2">2 igrača</button></div>
        <div class="c4-ploca"></div>`;
      p.tijelo.querySelectorAll(".c4-nacin button").forEach((b) => (b.onclick = () => {
        protivRacunala = b.dataset.n === "r";
        p.tijelo.querySelectorAll(".c4-nacin button").forEach((x) => x.classList.toggle("odabran", x === b));
        nova();
      }));
    }
    p.otvori();
    nova();
  }

  return { otvori, _test: { niz, slobodniRed } };
})();
