/* =========================================================
   Josip OS – Zmija (klasični Snake)
   Autor: Josip Vibovec · MMOS seminar 1
   - polje 20 × 20, zmija kreće duljine 3
   - hrana: +1 bod i zmija naraste za 1
   - zmija se ne može okrenuti izravno unatrag
   - udarac u zid ili u vlastito tijelo = kraj
   - brzina raste sa svakom pojedenom hranom
   - pobjeda: zmija ispuni cijelo polje
   ========================================================= */
"use strict";

const Zmija = (() => {
  const N = 20, C = 22, VEL = N * C;
  let p, cv, ctx, zmija, smjer, red, hrana, bodovi, kraj, pauza, interval, korakMs;

  const jednako = (a, b) => a.x === b.x && a.y === b.y;

  function novaHrana() {
    const slobodna = [];
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) if (!zmija.some((d) => d.x === x && d.y === y)) slobodna.push({ x, y });
    hrana = slobodna.length ? slobodna[Math.floor(Math.random() * slobodna.length)] : null;
  }

  function korak() {
    if (kraj || pauza) return crtaj();
    if (red.length) {
      const s = red.shift();
      if (!(s.x === -smjer.x && s.y === -smjer.y)) smjer = s;   // zabrana okreta unatrag
    }
    const glava = { x: zmija[0].x + smjer.x, y: zmija[0].y + smjer.y };
    const jede = hrana && jednako(glava, hrana);
    // rep se miče u istom koraku, pa smije ući na mjesto repa (osim kad jede)
    const tijelo = jede ? zmija : zmija.slice(0, -1);
    if (glava.x < 0 || glava.y < 0 || glava.x >= N || glava.y >= N) return gotovo("Udarac u zid!");
    if (tijelo.some((d) => jednako(d, glava))) return gotovo("Zmija se ugrizla za rep!");
    zmija.unshift(glava);
    if (jede) {
      bodovi++;
      Okvir.zvuk(660, 0.05, "square", 0.05);
      novaHrana();
      if (!hrana) return gotovo("🏆 Savršeno! Zmija je ispunila cijelo polje.", true);
      korakMs = Math.max(60, korakMs - 3);
      clearInterval(interval); interval = setInterval(korak, korakMs);
    } else zmija.pop();
    crtaj();
  }

  function gotovo(razlog, pobjeda) {
    kraj = true; clearInterval(interval);
    if (!pobjeda) Okvir.zvuk(110, 0.3, "sawtooth", 0.07);
    Okvir.rekord.pisi("zmija", Math.max(bodovi, Okvir.rekord.citaj("zmija")));
    p.poruka(`${razlog} Bodovi: ${bodovi}. Klikni "nova igra".`);
    crtaj();
  }

  function crtaj() {
    ctx.fillStyle = "#070b16"; ctx.fillRect(0, 0, VEL, VEL);
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++)
      if ((x + y) % 2) { ctx.fillStyle = "rgba(255,255,255,0.025)"; ctx.fillRect(x * C, y * C, C, C); }
    if (hrana) {
      ctx.fillStyle = "#ff6b8b";
      ctx.beginPath(); ctx.arc(hrana.x * C + C / 2, hrana.y * C + C / 2, C / 2 - 3, 0, Math.PI * 2); ctx.fill();
    }
    zmija.forEach((d, i) => {
      ctx.fillStyle = i === 0 ? "#5ee6c4" : `hsl(${165 - i * 2}, 70%, ${55 - Math.min(i, 25)}%)`;
      ctx.fillRect(d.x * C + 2, d.y * C + 2, C - 4, C - 4);
    });
    if (pauza && !kraj) {
      ctx.fillStyle = "rgba(0,0,0,0.6)"; ctx.fillRect(0, 0, VEL, VEL);
      ctx.fillStyle = "#fff"; ctx.font = "bold 22px monospace"; ctx.textAlign = "center";
      ctx.fillText("PAUZA", VEL / 2, VEL / 2);
    }
    p.info(`Bodovi: ${bodovi} · Rekord: ${Math.max(bodovi, Okvir.rekord.citaj("zmija"))}`);
  }

  function tipka(e) {
    const m = {
      ArrowUp: { x: 0, y: -1 }, w: { x: 0, y: -1 }, ArrowDown: { x: 0, y: 1 }, s: { x: 0, y: 1 },
      ArrowLeft: { x: -1, y: 0 }, a: { x: -1, y: 0 }, ArrowRight: { x: 1, y: 0 }, d: { x: 1, y: 0 }
    };
    if (e.key === "p" || e.key === " ") { pauza = !pauza; crtaj(); return true; }
    const s = m[e.key] || m[e.key.toLowerCase()];
    if (!s || kraj) return !!s;
    const zadnji = red.length ? red[red.length - 1] : smjer;
    if (red.length < 3 && !(s.x === zadnji.x && s.y === zadnji.y)) red.push(s);   // međuspremnik za brze okrete
    return true;
  }

  function nova() {
    clearInterval(interval);
    zmija = [{ x: 9, y: 10 }, { x: 8, y: 10 }, { x: 7, y: 10 }];
    smjer = { x: 1, y: 0 }; red = []; bodovi = 0; kraj = false; pauza = false; korakMs = 140;
    novaHrana();
    p.poruka("Strelice ili WASD za smjer · P ili Space za pauzu. Ne udaraj u zid ni u sebe!");
    crtaj();
    interval = setInterval(korak, korakMs);
  }

  function otvori() {
    if (!p) {
      p = Okvir.prozor({
        id: "zmija", naslov: "🐍 josip-os/zmija",
        pravila: `<ol>
          <li>Upravljaš zmijom strelicama ili tipkama WASD.</li>
          <li>Pojedi crvenu hranu: +1 bod i zmija naraste za jedno polje.</li>
          <li>Zmija se ne može okrenuti izravno unatrag.</li>
          <li>Kraj je kad udariš u zid ili u vlastito tijelo.</li>
          <li>Sa svakom hranom zmija je brža.</li>
          <li>Savršena igra: zmija ispuni cijelo polje 20 × 20.</li>
        </ol>`,
        naNovu: nova,
        naZatvori: () => clearInterval(interval),
        naTipku: tipka
      });
      cv = document.createElement("canvas");
      cv.width = VEL; cv.height = VEL; cv.className = "igra-canvas";
      p.tijelo.appendChild(cv);
      ctx = cv.getContext("2d");
      // mobitel: povlačenje prstom mijenja smjer
      let start = null;
      cv.addEventListener("touchstart", (e) => { start = e.touches[0]; }, { passive: true });
      cv.addEventListener("touchend", (e) => {
        if (!start) return;
        const t = e.changedTouches[0], dx = t.clientX - start.clientX, dy = t.clientY - start.clientY;
        const key = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? "ArrowRight" : "ArrowLeft") : (dy > 0 ? "ArrowDown" : "ArrowUp");
        tipka({ key });
        start = null;
      });
    }
    p.otvori();
    nova();
  }

  return { otvori };
})();
