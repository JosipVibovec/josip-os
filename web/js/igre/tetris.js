/* =========================================================
   Josip OS – Tetris (prema Tetris Guideline pravilima)
   Autor: Josip Vibovec · MMOS seminar 1
   - polje 10 × 20 (+ 2 skrivena reda iznad)
   - 7-bag generator (svaka od 7 kockica jednom u svakoj "vreći")
   - SRS rotacija sa službenim tablicama "wall kickova"
   - hold (jednom po kockici), 3 iduće kockice, duh kockica
   - lock delay 0,5 s s najviše 15 resetiranja
   - bodovanje: 100/300/500/800 × level, T-spin 400/800/1200/1600 × level,
     back-to-back ×1,5, combo 50 × combo × level,
     soft drop 1 bod/red, hard drop 2 boda/red
   - level raste svakih 10 linija; brzina = (0,8 − (L−1)·0,007)^(L−1) s/red
   ========================================================= */
"use strict";

const Tetris = (() => {
  const S = 10, V = 22, SKRIVENO = 2, C = 24;   // stupci, redovi, skriveni redovi, veličina ćelije
  const SIRINA = S * C + 170, VISINA = (V - SKRIVENO) * C;

  const OBLICI = {
    I: [[0, 0, 0, 0], [1, 1, 1, 1], [0, 0, 0, 0], [0, 0, 0, 0]],
    J: [[1, 0, 0], [1, 1, 1], [0, 0, 0]],
    L: [[0, 0, 1], [1, 1, 1], [0, 0, 0]],
    O: [[1, 1], [1, 1]],
    S: [[0, 1, 1], [1, 1, 0], [0, 0, 0]],
    T: [[0, 1, 0], [1, 1, 1], [0, 0, 0]],
    Z: [[1, 1, 0], [0, 1, 1], [0, 0, 0]]
  };
  const BOJE = { I: "#22d3ee", J: "#3b82f6", L: "#f59e0b", O: "#facc15", S: "#22c55e", T: "#a855f7", Z: "#ef4444" };

  // SRS wall kick tablice (x desno, y GORE – pri primjeni y se okreće)
  const KICK_JLSTZ = {
    "0>1": [[0, 0], [-1, 0], [-1, 1], [0, -2], [-1, -2]],
    "1>0": [[0, 0], [1, 0], [1, -1], [0, 2], [1, 2]],
    "1>2": [[0, 0], [1, 0], [1, -1], [0, 2], [1, 2]],
    "2>1": [[0, 0], [-1, 0], [-1, 1], [0, -2], [-1, -2]],
    "2>3": [[0, 0], [1, 0], [1, 1], [0, -2], [1, -2]],
    "3>2": [[0, 0], [-1, 0], [-1, -1], [0, 2], [-1, 2]],
    "3>0": [[0, 0], [-1, 0], [-1, -1], [0, 2], [-1, 2]],
    "0>3": [[0, 0], [1, 0], [1, 1], [0, -2], [1, -2]]
  };
  const KICK_I = {
    "0>1": [[0, 0], [-2, 0], [1, 0], [-2, -1], [1, 2]],
    "1>0": [[0, 0], [2, 0], [-1, 0], [2, 1], [-1, -2]],
    "1>2": [[0, 0], [-1, 0], [2, 0], [-1, 2], [2, -1]],
    "2>1": [[0, 0], [1, 0], [-2, 0], [1, -2], [-2, 1]],
    "2>3": [[0, 0], [2, 0], [-1, 0], [2, 1], [-1, -2]],
    "3>2": [[0, 0], [-2, 0], [1, 0], [-2, -1], [1, 2]],
    "3>0": [[0, 0], [1, 0], [-2, 0], [1, -2], [-2, 1]],
    "0>3": [[0, 0], [-1, 0], [2, 0], [-1, 2], [2, -1]]
  };

  let p, cv, ctx;
  let polje, vreca, red, trenutna, hold, holdKoristen;
  let bodovi, linije, level, combo, b2b, kraj, pauza;
  let zadnjiPotezRotacija, lockTimer, lockResetova, padTimer, zadnjeVrijeme, petlja;

  const rotiraj = (m) => m[0].map((_, i) => m.map((r) => r[i]).reverse());

  function stanjaOblika(tip) {
    const st = [OBLICI[tip]];
    for (let i = 1; i < 4; i++) st.push(rotiraj(st[i - 1]));
    return st;
  }

  function izVrece() {
    if (vreca.length === 0) {
      vreca = Object.keys(OBLICI);
      for (let i = vreca.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [vreca[i], vreca[j]] = [vreca[j], vreca[i]];
      }
    }
    return vreca.pop();
  }

  function stvori(tip) {
    const t = { tip, rot: 0, stanja: stanjaOblika(tip), x: tip === "O" ? 4 : 3, y: SKRIVENO - 2 + (tip === "I" ? 0 : 0) };
    t.m = t.stanja[0];
    return t;
  }

  function sudar(m, x, y) {
    for (let r = 0; r < m.length; r++)
      for (let c = 0; c < m[r].length; c++) {
        if (!m[r][c]) continue;
        const px = x + c, py = y + r;
        if (px < 0 || px >= S || py >= V) return true;
        if (py >= 0 && polje[py][px]) return true;
      }
    return false;
  }

  function sljedeca() {
    while (red.length < 4) red.push(izVrece());
    trenutna = stvori(red.shift());
    holdKoristen = false;
    zapocniKockicu();
  }

  function zapocniKockicu() {
    lockTimer = null; lockResetova = 0; zadnjiPotezRotacija = false;
    if (sudar(trenutna.m, trenutna.x, trenutna.y)) return gotovo("Nema mjesta za novu kockicu (block out).");
    // prema pravilima kockica odmah pada jedan red ako može
    if (!sudar(trenutna.m, trenutna.x, trenutna.y + 1)) trenutna.y++;
  }

  function naTlu() { return sudar(trenutna.m, trenutna.x, trenutna.y + 1); }

  function resetLocka() {
    if (lockTimer !== null && lockResetova < 15) { lockTimer = 0; lockResetova++; }
  }

  function pomakni(dx) {
    if (!sudar(trenutna.m, trenutna.x + dx, trenutna.y)) {
      trenutna.x += dx; zadnjiPotezRotacija = false; resetLocka(); return true;
    }
    return false;
  }

  function okreni(smjer) {
    if (trenutna.tip === "O") return;
    const od = trenutna.rot, doo = (od + smjer + 4) % 4;
    const tablica = trenutna.tip === "I" ? KICK_I : KICK_JLSTZ;
    for (const [kx, ky] of tablica[`${od}>${doo}`]) {
      const m = trenutna.stanja[doo];
      if (!sudar(m, trenutna.x + kx, trenutna.y - ky)) {
        trenutna.x += kx; trenutna.y -= ky; trenutna.rot = doo; trenutna.m = m;
        zadnjiPotezRotacija = true; resetLocka();
        Okvir.zvuk(520, 0.03);
        return;
      }
    }
  }

  function softDrop() {
    if (!naTlu()) { trenutna.y++; bodovi += 1; zadnjiPotezRotacija = false; padTimer = 0; }
  }

  function hardDrop() {
    let redova = 0;
    while (!naTlu()) { trenutna.y++; redova++; }
    if (redova > 0) zadnjiPotezRotacija = false;
    bodovi += 2 * redova;
    zakljucaj();
  }

  function zadrzi() {
    if (holdKoristen) return;
    const tip = trenutna.tip;
    if (hold) { trenutna = stvori(hold); zapocniKockicu(); }
    else { sljedeca(); }
    hold = tip;
    holdKoristen = true;
  }

  // T-spin: zadnji potez rotacija + barem 3 od 4 kuta oko središta T zauzeta
  function jeTSpin() {
    if (trenutna.tip !== "T" || !zadnjiPotezRotacija) return false;
    const cx = trenutna.x + 1, cy = trenutna.y + 1;
    let zauzeto = 0;
    for (const [dx, dy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
      const x = cx + dx, y = cy + dy;
      if (x < 0 || x >= S || y >= V || (y >= 0 && polje[y][x])) zauzeto++;
    }
    return zauzeto >= 3;
  }

  function zakljucaj() {
    const tspin = jeTSpin();
    let iznad = true;
    trenutna.m.forEach((r, ri) => r.forEach((v, ci) => {
      if (!v) return;
      const y = trenutna.y + ri;
      if (y >= 0) polje[y][trenutna.x + ci] = trenutna.tip;
      if (y >= SKRIVENO) iznad = false;
    }));
    if (iznad) return gotovo("Kockica se zaključala iznad polja (lock out).");

    // brisanje punih redova
    let obrisano = 0;
    for (let y = V - 1; y >= 0; y--) {
      if (polje[y].every((c) => c)) { polje.splice(y, 1); polje.unshift(Array(S).fill(null)); obrisano++; y++; }
    }

    let nagrada = 0, opis = "";
    if (tspin) {
      nagrada = [400, 800, 1200, 1600][obrisano];
      opis = ["T-spin!", "T-spin single!", "T-spin double!", "T-spin triple!"][obrisano];
    } else if (obrisano) {
      nagrada = [0, 100, 300, 500, 800][obrisano];
      opis = ["", "Single", "Double", "Triple", "TETRIS!"][obrisano];
    }
    const tesko = obrisano === 4 || (tspin && obrisano > 0);
    if (obrisano > 0) {
      if (tesko && b2b) { nagrada *= 1.5; opis = "Back-to-back " + opis; }
      b2b = tesko ? true : false;
      combo++;
      if (combo > 0) { bodovi += 50 * combo * level; if (combo > 0) opis += ` · combo ${combo}`; }
      Okvir.zvuk(obrisano === 4 ? 880 : 660, 0.12, "triangle", 0.08);
    } else {
      combo = -1;
      Okvir.zvuk(180, 0.03);
    }
    bodovi += Math.round(nagrada * level);
    linije += obrisano;
    level = Math.floor(linije / 10) + 1;
    if (opis) p.poruka(opis);
    sljedeca();
  }

  function gravitacija() { return Math.pow(0.8 - (level - 1) * 0.007, level - 1) * 1000; }

  function tik(vrijeme) {
    const dt = vrijeme - (zadnjeVrijeme || vrijeme);
    zadnjeVrijeme = vrijeme;
    if (!kraj && !pauza) {
      if (naTlu()) {
        lockTimer = (lockTimer ?? 0) + dt;
        if (lockTimer >= 500) zakljucaj();
      } else {
        lockTimer = null;
        padTimer += dt;
        while (padTimer >= gravitacija() && !naTlu()) { trenutna.y++; padTimer -= gravitacija(); zadnjiPotezRotacija = false; }
      }
    }
    crtaj();
    petlja = requestAnimationFrame(tik);
  }

  function gotovo(razlog) {
    kraj = true;
    const naj = Math.max(bodovi, Okvir.rekord.citaj("tetris"));
    Okvir.rekord.pisi("tetris", naj);
    p.poruka(`Kraj igre: ${razlog} Bodovi: ${bodovi}. Klikni "nova igra".`);
  }

  /* ---------- crtanje ---------- */
  function celija(x, y, boja, alfa = 1, vel = C, ox = 0, oy = 0) {
    ctx.globalAlpha = alfa;
    ctx.fillStyle = boja;
    ctx.fillRect(ox + x * vel + 1, oy + y * vel + 1, vel - 2, vel - 2);
    ctx.fillStyle = "rgba(255,255,255,0.25)";
    ctx.fillRect(ox + x * vel + 1, oy + y * vel + 1, vel - 2, 3);
    ctx.globalAlpha = 1;
  }

  function mini(tip, ox, oy) {
    const m = OBLICI[tip], v = 14;
    const pomak = (4 - m[0].length) * v / 2;
    m.forEach((r, ri) => r.forEach((c, ci) => c && celija(ci, ri, BOJE[tip], 1, v, ox + pomak, oy)));
  }

  function crtaj() {
    ctx.fillStyle = "#070b16"; ctx.fillRect(0, 0, SIRINA, VISINA);
    // mreža
    ctx.strokeStyle = "rgba(255,255,255,0.04)";
    for (let x = 0; x <= S; x++) { ctx.beginPath(); ctx.moveTo(x * C, 0); ctx.lineTo(x * C, VISINA); ctx.stroke(); }
    for (let y = 0; y <= V - SKRIVENO; y++) { ctx.beginPath(); ctx.moveTo(0, y * C); ctx.lineTo(S * C, y * C); ctx.stroke(); }

    for (let y = SKRIVENO; y < V; y++)
      for (let x = 0; x < S; x++) if (polje[y][x]) celija(x, y - SKRIVENO, BOJE[polje[y][x]]);

    if (trenutna && !kraj) {
      // duh kockica: gdje će pasti
      let gy = trenutna.y;
      while (!sudar(trenutna.m, trenutna.x, gy + 1)) gy++;
      trenutna.m.forEach((r, ri) => r.forEach((v, ci) => {
        if (!v) return;
        if (gy + ri >= SKRIVENO) celija(trenutna.x + ci, gy + ri - SKRIVENO, BOJE[trenutna.tip], 0.22);
        if (trenutna.y + ri >= SKRIVENO) celija(trenutna.x + ci, trenutna.y + ri - SKRIVENO, BOJE[trenutna.tip]);
      }));
    }

    // bočna ploča
    const bx = S * C + 16;
    ctx.fillStyle = "#8a97c2"; ctx.font = "12px monospace"; ctx.textAlign = "left";
    ctx.fillText("HOLD (C)", bx, 18);
    if (hold) { ctx.globalAlpha = holdKoristen ? 0.4 : 1; mini(hold, bx, 26); ctx.globalAlpha = 1; }
    ctx.fillStyle = "#8a97c2"; ctx.fillText("IDUĆE", bx, 100);
    red.slice(0, 3).forEach((t, i) => mini(t, bx, 108 + i * 46));
    ctx.fillStyle = "#dfe6ff"; ctx.font = "13px monospace";
    const naj = Math.max(bodovi, Okvir.rekord.citaj("tetris"));
    [["BODOVI", bodovi], ["LINIJE", linije], ["LEVEL", level], ["REKORD", naj]].forEach(([k, v], i) => {
      ctx.fillStyle = "#8a97c2"; ctx.fillText(k, bx, 270 + i * 40);
      ctx.fillStyle = "#5ee6c4"; ctx.fillText(String(v), bx, 288 + i * 40);
    });
    if (pauza && !kraj) {
      ctx.fillStyle = "rgba(0,0,0,0.6)"; ctx.fillRect(0, 0, S * C, VISINA);
      ctx.fillStyle = "#fff"; ctx.textAlign = "center"; ctx.font = "bold 22px monospace";
      ctx.fillText("PAUZA", S * C / 2, VISINA / 2);
    }
    p.info(`Level ${level} · ${linije} linija`);
  }

  /* ---------- tipke ---------- */
  function tipka(e) {
    if (kraj) return false;
    const k = e.key.toLowerCase();
    if (k === "p") { pauza = !pauza; return true; }
    if (pauza) return false;
    if (e.key === "ArrowLeft") pomakni(-1);
    else if (e.key === "ArrowRight") pomakni(1);
    else if (e.key === "ArrowDown") softDrop();
    else if (e.key === " ") hardDrop();
    else if (e.key === "ArrowUp" || k === "x") okreni(1);
    else if (k === "z" || k === "y") okreni(-1);
    else if (k === "c" || e.key === "Shift") zadrzi();
    else return false;
    return true;
  }

  function nova() {
    polje = Array.from({ length: V }, () => Array(S).fill(null));
    vreca = []; red = []; hold = null;
    bodovi = 0; linije = 0; level = 1; combo = -1; b2b = false; kraj = false; pauza = false;
    padTimer = 0; zadnjeVrijeme = 0;
    sljedeca();
    p.poruka("← → pomak · ↑/X okret · Z okret ulijevo · ↓ meki pad · Space tvrdi pad · C hold · P pauza");
  }

  function otvori() {
    if (!p) {
      p = Okvir.prozor({
        id: "tetris", naslov: "🧱 josip-os/tetris",
        pravila: `<ol>
          <li>Kockice (tetromini) padaju u polje 10 × 20. Popuni cijeli red da ga obrišeš.</li>
          <li>Redoslijed kockica određuje <b>7-bag</b>: svakih 7 kockica sadrži svaku vrstu točno jednom.</li>
          <li>Rotacija je po <b>SRS</b> sustavu: ako je okret blokiran, igra pokušava službene pomake ("wall kick").</li>
          <li><b>Hold (C):</b> spremi kockicu za kasnije, jednom po kockici.</li>
          <li>Kad kockica sjedne, imaš <b>0,5 s</b> za pomak (najviše 15 resetiranja).</li>
          <li><b>Bodovi:</b> 1 red 100, 2 reda 300, 3 reda 500, 4 reda (Tetris) 800 × level. T-spin 400/800/1200/1600 × level. Uzastopni Tetris/T-spin (back-to-back) ×1,5. Combo +50 × combo × level. Meki pad +1, tvrdi pad +2 po redu.</li>
          <li>Level raste svakih 10 linija, a kockice padaju sve brže.</li>
          <li>Kraj: nova kockica nema mjesta ili se kockica zaključa iznad polja.</li>
        </ol>`,
        naNovu: nova,
        naZatvori: () => { cancelAnimationFrame(petlja); petlja = null; },
        naTipku: tipka
      });
      cv = document.createElement("canvas");
      cv.width = SIRINA; cv.height = VISINA;
      cv.className = "igra-canvas";
      p.tijelo.appendChild(cv);
      ctx = cv.getContext("2d");
    }
    p.otvori();
    nova();
    cancelAnimationFrame(petlja);
    petlja = requestAnimationFrame(tik);
  }

  return { otvori };
})();
