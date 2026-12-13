/* =========================================================
   Josip OS – Pong
   Autor: Josip Vibovec · MMOS seminar 1
   Pravila (prema izvornom Pongu iz 1972.):
   - dva reketa, lijevi si ti, desni je računalo
   - lopticu odbijaš reketom; ako je protivnik promaši, dobivaš bod
   - kut odbijanja ovisi o tome gdje loptica udari u reket
     (sredina = ravno, rub = oštar kut); brzina raste s udarcima
   - nakon boda loptica kreće iz sredine prema igraču koji je
     izgubio poen
   - pobjeđuje tko prvi osvoji 11 bodova
   Upravljanje: W/S ili ↑/↓, miš ili prst; razmaknica = pauza.
   ========================================================= */
"use strict";

const Pong = (() => {
  const W = 640, H = 400, RV = 70, RS = 10, L = 10, CILJ = 11;
  let p, cv, ctx, ja, cpu, lopta, bodovi, kraj, pauza, tipke = {}, anim, servis;

  function nova() {
    ja = H / 2 - RV / 2; cpu = H / 2 - RV / 2;
    bodovi = [0, 0]; kraj = false; pauza = false;
    servirati(Math.random() < 0.5 ? -1 : 1);
    p.poruka("Prvi do 11 bodova. W/S, strelice, miš ili prst. Razmaknica = pauza.");
    cancelAnimationFrame(anim); petlja();
  }

  function servirati(smjer) {
    const kut = (Math.random() * 0.6 - 0.3);
    lopta = { x: W / 2, y: H / 2, vx: 4.2 * smjer * Math.cos(kut), vy: 4.2 * Math.sin(kut), udarci: 0 };
    servis = 45;   // kratka pauza prije posluživanja
  }

  function odbij(reketY, strana) {
    const rel = (lopta.y - (reketY + RV / 2)) / (RV / 2);      // -1 … 1
    const kut = rel * (Math.PI / 3.2);
    lopta.udarci++;
    const brzina = Math.min(11, 4.2 + lopta.udarci * 0.35);
    lopta.vx = brzina * Math.cos(kut) * strana;
    lopta.vy = brzina * Math.sin(kut);
    Okvir.zvuk(strana === 1 ? 480 : 380, 0.04, "square", 0.05);
  }

  function korak() {
    if (tipke.gore) ja -= 7;
    if (tipke.dolje) ja += 7;
    ja = Math.max(0, Math.min(H - RV, ja));
    // računalo prati lopticu, ali ograničenom brzinom (da se može pobijediti)
    const cilj = lopta.vx > 0 ? lopta.y - RV / 2 : H / 2 - RV / 2;
    cpu += Math.max(-4.6, Math.min(4.6, (cilj - cpu) * 0.12));
    cpu = Math.max(0, Math.min(H - RV, cpu));
    if (servis > 0) { servis--; return; }

    lopta.x += lopta.vx; lopta.y += lopta.vy;
    if (lopta.y < L / 2) { lopta.y = L / 2; lopta.vy *= -1; Okvir.zvuk(300, 0.02, "square", 0.03); }
    if (lopta.y > H - L / 2) { lopta.y = H - L / 2; lopta.vy *= -1; Okvir.zvuk(300, 0.02, "square", 0.03); }
    if (lopta.vx < 0 && lopta.x - L / 2 <= 20 + RS && lopta.x > 10 && lopta.y >= ja - L / 2 && lopta.y <= ja + RV + L / 2) { lopta.x = 20 + RS + L / 2; odbij(ja, 1); }
    if (lopta.vx > 0 && lopta.x + L / 2 >= W - 20 - RS && lopta.x < W - 10 && lopta.y >= cpu - L / 2 && lopta.y <= cpu + RV + L / 2) { lopta.x = W - 20 - RS - L / 2; odbij(cpu, -1); }
    if (lopta.x < -L) bod(1);
    if (lopta.x > W + L) bod(0);
  }

  function bod(tko) {
    bodovi[tko]++;
    Okvir.zvuk(tko === 0 ? 880 : 140, 0.2, "triangle", 0.06);
    if (bodovi[tko] >= CILJ) {
      kraj = true;
      if (tko === 0) Okvir.rekord.pisi("pong", Okvir.rekord.citaj("pong") + 1);
      p.poruka(tko === 0 ? `🏆 Pobijedio si ${bodovi[0]}:${bodovi[1]}!` : `Računalo je pobijedilo ${bodovi[1]}:${bodovi[0]}. Probaj ponovno!`);
      return;
    }
    servirati(tko === 0 ? 1 : -1);   // servis prema igraču koji je izgubio poen
  }

  function crtaj() {
    ctx.fillStyle = "#070b16"; ctx.fillRect(0, 0, W, H);
    ctx.strokeStyle = "rgba(255,255,255,0.18)"; ctx.setLineDash([8, 10]);
    ctx.beginPath(); ctx.moveTo(W / 2, 0); ctx.lineTo(W / 2, H); ctx.stroke(); ctx.setLineDash([]);
    ctx.fillStyle = "rgba(255,255,255,0.85)"; ctx.font = "48px monospace"; ctx.textAlign = "center";
    ctx.fillText(bodovi[0], W / 2 - 60, 60); ctx.fillText(bodovi[1], W / 2 + 60, 60);
    ctx.fillStyle = "#5ee6c4"; ctx.fillRect(20, ja, RS, RV);
    ctx.fillStyle = "#ffb86b"; ctx.fillRect(W - 20 - RS, cpu, RS, RV);
    if (!kraj) { ctx.fillStyle = "#fff"; ctx.fillRect(lopta.x - L / 2, lopta.y - L / 2, L, L); }
    if (pauza) { ctx.fillStyle = "rgba(0,0,0,.5)"; ctx.fillRect(0, 0, W, H); ctx.fillStyle = "#fff"; ctx.font = "28px monospace"; ctx.fillText("PAUZA", W / 2, H / 2); }
    p.info(`ti ${bodovi[0]} : ${bodovi[1]} računalo · do ${CILJ} · pobjede: ${Okvir.rekord.citaj("pong")}`);
  }

  function petlja() {
    if (!p.otvorena()) return;
    if (!kraj && !pauza) korak();
    crtaj();
    anim = requestAnimationFrame(petlja);
  }

  function pomakPokazivaca(e) {
    const r = cv.getBoundingClientRect();
    ja = Math.max(0, Math.min(H - RV, (e.clientY - r.top) * (H / r.height) - RV / 2));
  }

  function otvori() {
    if (!p) {
      p = Okvir.prozor({
        id: "pong", naslov: "🏓 Pong",
        pravila: `<ul>
          <li>Ti upravljaš lijevim (zelenim) reketom, računalo desnim.</li>
          <li>Odbijaj lopticu; ako je protivnik promaši, dobivaš bod. Loptica se odbija od gornjeg i donjeg ruba.</li>
          <li>Kut odbijanja ovisi o mjestu udarca: sredina reketa šalje ravno, rub pod oštrim kutom. Svakim udarcem loptica ubrzava.</li>
          <li>Nakon boda loptica kreće iz sredine prema igraču koji je izgubio poen.</li>
          <li>Pobjeđuje tko prvi osvoji <b>11 bodova</b> (kao u originalnom Pongu iz 1972.).</li>
          <li>Upravljanje: W/S ili ↑/↓, miš ili prst; razmaknica = pauza.</li></ul>`,
        naNovu: nova,
        naZatvori: () => { cancelAnimationFrame(anim); tipke = {}; },
        naTipku: (e) => {
          if (["w", "W", "ArrowUp"].includes(e.key)) { tipke.gore = true; return true; }
          if (["s", "S", "ArrowDown"].includes(e.key)) { tipke.dolje = true; return true; }
          if (e.key === " ") { pauza = !pauza; return true; }
        }
      });
      p.tijelo.innerHTML = `<canvas class="igra-canvas" width="${W}" height="${H}" style="touch-action:none"></canvas>`;
      cv = p.tijelo.querySelector("canvas"); ctx = cv.getContext("2d");
      addEventListener("keyup", (e) => {
        if (["w", "W", "ArrowUp"].includes(e.key)) tipke.gore = false;
        if (["s", "S", "ArrowDown"].includes(e.key)) tipke.dolje = false;
      });
      cv.addEventListener("pointermove", pomakPokazivaca);
      cv.addEventListener("pointerdown", pomakPokazivaca);
    }
    p.otvori();
    nova();
  }

  return { otvori };
})();
