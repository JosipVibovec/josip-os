/* =========================================================
   Josip OS – 8 ball pool (2 igrača, isti uređaj)
   Autor: Josip Vibovec · MMOS seminar 1
   Pokreće se naredbom "pool" u terminalu stranice.

   Pravila (prema WPA pravilima za 8-ball):
   - razbijanje iza linije; pravilno ako padne kugla ili 4+ kugle udare u rub
   - nakon razbijanja stol je "otvoren"; grupe (pune 1–7 / šarene 9–15)
     dodjeljuju se prvom pravilno potopljenom kuglom
   - prvo se mora dotaknuti kugla vlastite grupe (na otvorenom stolu bilo koja osim 8)
   - nakon dodira neka kugla mora pasti u džep ili udariti u rub
   - faul = protivnik dobiva bijelu "u ruku" (postavlja je bilo gdje)
   - crna 8 tek kad je grupa očišćena, uz najavu džepa;
     8 prerano, u krivi džep ili uz faul = poraz
   ========================================================= */
"use strict";

const Pool = (() => {
  // ---- dimenzije stola (logičke jedinice, canvas se skalira) ----
  const W = 800, H = 420, RUB = 34, R = 11, DZEP = 21;
  const TRENJE = 0.991, MIN_BRZINA = 0.07, MAX_SNAGA = 22;
  const LINIJA = W * 0.25;                  // linija razbijanja ("kuhinja")
  const NOGA = { x: W * 0.68, y: H / 2 };   // točka na koju se vraća crna 8

  const BOJE = {
    1: "#f4c430", 2: "#1f4fd6", 3: "#d62828", 4: "#6a2c91", 5: "#f77f00",
    6: "#1b7f3b", 7: "#7b2d26", 8: "#111111",
    9: "#f4c430", 10: "#1f4fd6", 11: "#d62828", 12: "#6a2c91", 13: "#f77f00",
    14: "#1b7f3b", 15: "#7b2d26"
  };
  const NAZIV_DZEPA = ["gornji lijevi", "gornji srednji", "gornji desni", "donji lijevi", "donji srednji", "donji desni"];
  const dzepovi = [
    [RUB, RUB], [W / 2, RUB - 4], [W - RUB, RUB],
    [RUB, H - RUB], [W / 2, H - RUB + 4], [W - RUB, H - RUB]
  ];

  let el, cv, ctx, poruka;
  let kugle, igrac, grupe, stanje, razbijanje, rukaSamoIzaLinije, pozvaniDzep, naOsmici;
  let pale, prvaDotaknuta, rubNakonDodira, kugleNaRubu;
  let povlacenje = null, mis = null, animacija = null;

  /* ---------- sučelje (prozor preko stranice) ---------- */
  function izgradi() {
    el = document.createElement("div");
    el.id = "pool";
    el.innerHTML = `
      <div class="pool-okvir">
        <div class="pool-traka">
          <span>🎱 josip-os/pool</span>
          <span id="pool-info"></span>
          <button type="button" id="pool-pravila-gumb">pravila</button>
          <button type="button" id="pool-novo">nova igra</button>
          <button type="button" id="pool-zatvori" aria-label="Zatvori igru">✕</button>
        </div>
        <div class="pool-igraci">
          <div id="pool-i1" class="pool-igrac"></div>
          <div id="pool-i2" class="pool-igrac"></div>
        </div>
        <canvas width="${W}" height="${H}" aria-label="Stol za biljar"></canvas>
        <p class="pool-poruka" aria-live="polite"></p>
        <div id="pool-pravila" hidden>
          <h3>Pravila 8 ball poola</h3>
          <ol>
            <li><b>Razbijanje:</b> postavi bijelu iza linije. Razbijanje je pravilno ako padne kugla ili barem 4 kugle udare u rub; inače protivnik razbija ponovno. Crna 8 u rupi na razbijanju vraća se na stol.</li>
            <li><b>Otvoren stol:</b> nakon razbijanja grupe nisu podijeljene. Prva pravilno potopljena kugla određuje tvoju grupu: <b>pune (1–7)</b> ili <b>šarene (9–15)</b>.</li>
            <li><b>Prvi dodir:</b> bijela mora prvo dotaknuti kuglu tvoje grupe (na otvorenom stolu bilo koju osim crne 8).</li>
            <li><b>Rub:</b> nakon dodira mora neka kugla pasti u džep ili udariti u rub.</li>
            <li><b>Nastavak:</b> ako pravilno potopiš svoju kuglu, igraš ponovno. Inače je red na protivniku.</li>
            <li><b>Faul</b> (bijela u rupi, krivi prvi dodir, bez dodira, bez ruba): protivnik dobiva <b>bijelu u ruku</b> i postavlja je bilo gdje.</li>
            <li><b>Crna 8:</b> kad očistiš svoju grupu, ciljaš crnu 8 i prije udarca <b>klikneš džep</b> u koji je šalješ.</li>
            <li><b>Pobjeda:</b> crna 8 u najavljeni džep, bez faula. <b>Poraz:</b> crna 8 prerano, u krivi džep ili uz faul.</li>
          </ol>
        </div>
        <p class="pool-pomoc">Ciljanje: pritisni na stol, povuci unazad od bijele kugle i pusti · Esc za izlaz</p>
      </div>`;
    document.body.appendChild(el);
    cv = el.querySelector("canvas");
    ctx = cv.getContext("2d");
    poruka = el.querySelector(".pool-poruka");

    el.querySelector("#pool-zatvori").addEventListener("click", zatvori);
    el.querySelector("#pool-novo").addEventListener("click", novaIgra);
    el.querySelector("#pool-pravila-gumb").addEventListener("click", () => {
      const p = el.querySelector("#pool-pravila");
      p.hidden = !p.hidden;
    });
    cv.addEventListener("pointerdown", pritisak);
    cv.addEventListener("pointermove", (e) => {
      mis = tocka(e);
      if (povlacenje) povlacenje.trenutno = mis;
      if (stanje !== "kotrlja") crtaj();
    });
    cv.addEventListener("pointerleave", () => { mis = null; if (stanje !== "kotrlja") crtaj(); });
    cv.addEventListener("pointerup", udari);
    addEventListener("keydown", (e) => { if (e.key === "Escape" && el.classList.contains("otvoren")) zatvori(); });
  }

  function tocka(e) {
    const r = cv.getBoundingClientRect();
    return { x: (e.clientX - r.left) * (W / r.width), y: (e.clientY - r.top) * (H / r.height) };
  }

  /* ---------- nova igra ---------- */
  function postaviTrokut() {
    kugle = [{ n: 0, x: LINIJA - 60, y: H / 2, vx: 0, vy: 0, u: false }];
    // 8 u sredini trokuta, u stražnjim kutovima jedna puna i jedna šarena
    const red = [1, 9, 2, 10, 8, 3, 11, 7, 14, 4, 5, 13, 15, 6, 12];
    let i = 0;
    // kugle u trokutu se dodiruju, uz sitna odstupanja kao na pravom stolu
    const d = R * 2 + 0.05;
    const sum = () => (Math.random() - 0.5) * 1.2;
    for (let stup = 0; stup < 5; stup++) {
      for (let k = 0; k <= stup; k++) {
        kugle.push({
          n: red[i++],
          x: NOGA.x + stup * d * Math.cos(Math.PI / 6) + sum(),
          y: NOGA.y + (k - stup / 2) * d + sum(),
          vx: 0, vy: 0, u: false
        });
      }
    }
    razbijanje = true;
    rukaSamoIzaLinije = true;
    stanje = "ruka";
    pozvaniDzep = null;
  }

  function novaIgra() {
    igrac = 1;
    grupe = { 1: null, 2: null };
    postaviTrokut();
    javi("Igrač 1 razbija. Klikni iza bijele linije da postaviš bijelu kuglu.");
    crtaj();
  }

  const protivnik = () => (igrac === 1 ? 2 : 1);
  const bijela = () => kugle[0];
  const grupaKugle = (n) => (n >= 1 && n <= 7 ? "pune" : n >= 9 ? "šarene" : null);
  const preostale = (grupa) => kugle.filter((k) => !k.u && grupaKugle(k.n) === grupa).length;
  const jeNaOsmici = (p) => grupe[p] !== null && preostale(grupe[p]) === 0;

  function javi(t) {
    poruka.textContent = t;
    el.querySelector("#pool-info").textContent = `Na redu: Igrač ${igrac}`;
    for (const p of [1, 2]) {
      const div = el.querySelector(`#pool-i${p}`);
      const g = grupe[p];
      let cilj = "otvoren stol";
      if (g) cilj = jeNaOsmici(p) ? "cilja crnu 8 🎱" : `${g} · još ${preostale(g)}`;
      div.innerHTML = `<b>Igrač ${p}</b> <span>${cilj}</span>`;
      div.classList.toggle("aktivan", p === igrac && stanje !== "kraj");
    }
  }

  /* ---------- unos: postavljanje bijele, najava džepa, ciljanje ---------- */
  function pritisak(e) {
    if (stanje === "kraj" || stanje === "kotrlja") return;
    const t = tocka(e);

    // bijela u ruci: klik je postavlja
    if (stanje === "ruka") {
      if (!slobodnoMjesto(t)) return javi(rukaSamoIzaLinije
        ? "Bijelu postavi iza bijele linije, na slobodno mjesto."
        : "Tu ne može: mjesto je zauzeto ili preblizu rubu.");
      const b = bijela();
      b.x = t.x; b.y = t.y; b.u = false;
      stanje = "cilja";
      javi(uputaZaCiljanje());
      return crtaj();
    }

    // na crnoj 8: klik blizu džepa najavljuje džep
    if (naCrnojSada()) {
      const i = dzepovi.findIndex(([px, py]) => Math.hypot(px - t.x, py - t.y) < 45);
      if (i !== -1) {
        pozvaniDzep = i;
        javi(`Najavljen džep: ${NAZIV_DZEPA[i]}. Sad povuci od bijele i udari crnu 8.`);
        return crtaj();
      }
      if (pozvaniDzep === null) return javi("Prvo klikni džep u koji šalješ crnu 8.");
    }

    cv.setPointerCapture(e.pointerId);
    povlacenje = { trenutno: t };
  }

  function naCrnojSada() { return jeNaOsmici(igrac); }

  function uputaZaCiljanje() {
    if (razbijanje) return `Igrač ${igrac}: povuci od bijele unazad i pusti za razbijanje.`;
    if (naCrnojSada()) return `Igrač ${igrac} je na crnoj 8! Klikni džep u koji je šalješ.`;
    if (!grupe[igrac]) return `Igrač ${igrac}: stol je otvoren, ciljaj bilo koju kuglu osim crne 8.`;
    return `Igrač ${igrac}: ciljaj ${grupe[igrac]}.`;
  }

  function slobodnoMjesto(t) {
    if (t.x < RUB + R || t.x > W - RUB - R || t.y < RUB + R || t.y > H - RUB - R) return false;
    if (rukaSamoIzaLinije && t.x > LINIJA) return false;
    if (dzepovi.some(([px, py]) => Math.hypot(px - t.x, py - t.y) < DZEP + R)) return false;
    return !kugle.some((k) => k.n !== 0 && !k.u && Math.hypot(k.x - t.x, k.y - t.y) < R * 2 + 1);
  }

  function vektorUdarca() {
    const b = bijela();
    const dx = b.x - povlacenje.trenutno.x, dy = b.y - povlacenje.trenutno.y;
    const duljina = Math.hypot(dx, dy) || 1;
    const snaga = Math.min(duljina / 9, MAX_SNAGA);
    return { vx: (dx / duljina) * snaga, vy: (dy / duljina) * snaga, snaga, smjer: { x: dx / duljina, y: dy / duljina } };
  }

  function udari() {
    if (!povlacenje) return;
    const v = vektorUdarca();
    povlacenje = null;
    if (v.snaga < 0.8) return crtaj();
    naOsmici = naCrnojSada();
    bijela().vx = v.vx; bijela().vy = v.vy;
    stanje = "kotrlja";
    pale = [];
    prvaDotaknuta = null;
    rubNakonDodira = false;
    kugleNaRubu = new Set();
    zvuk(220 + v.snaga * 20, 0.05);
    animacija = requestAnimationFrame(korak);
  }

  /* ---------- fizika ---------- */
  function korak() {
    for (let s = 0; s < 4; s++) fizika(1 / 4);
    crtaj();
    const miruju = kugle.every((k) => k.u || (Math.abs(k.vx) < MIN_BRZINA && Math.abs(k.vy) < MIN_BRZINA));
    if (miruju) {
      kugle.forEach((k) => { k.vx = 0; k.vy = 0; });
      zavrsiPotez();
    } else {
      animacija = requestAnimationFrame(korak);
    }
  }

  function udaracURub(k) {
    if (k.n !== 0) kugleNaRubu.add(k.n);
    if (prvaDotaknuta !== null) rubNakonDodira = true;
  }

  function fizika(dt) {
    for (const k of kugle) {
      if (k.u) continue;
      k.x += k.vx * dt; k.y += k.vy * dt;
      const tr = Math.pow(TRENJE, dt);
      k.vx *= tr; k.vy *= tr;
      // otpor kotrljanja: male brzine brže padaju na nulu
      const v = Math.hypot(k.vx, k.vy);
      if (v > 0) { const nova = Math.max(0, v - 0.01 * dt); k.vx *= nova / v; k.vy *= nova / v; }

      // džepovi
      for (let i = 0; i < dzepovi.length; i++) {
        const [px, py] = dzepovi[i];
        if (Math.hypot(k.x - px, k.y - py) < DZEP) {
          k.u = true; k.vx = k.vy = 0;
          pale.push({ n: k.n, dzep: i });
          zvuk(140, 0.12);
          break;
        }
      }
      if (k.u) continue;

      // rubovi stola
      if (k.x < RUB + R) { k.x = RUB + R; k.vx = Math.abs(k.vx) * 0.8; udaracURub(k); }
      if (k.x > W - RUB - R) { k.x = W - RUB - R; k.vx = -Math.abs(k.vx) * 0.8; udaracURub(k); }
      if (k.y < RUB + R) { k.y = RUB + R; k.vy = Math.abs(k.vy) * 0.8; udaracURub(k); }
      if (k.y > H - RUB - R) { k.y = H - RUB - R; k.vy = -Math.abs(k.vy) * 0.8; udaracURub(k); }
    }

    // sudari kugli (elastični, jednake mase)
    for (let i = 0; i < kugle.length; i++) {
      const a = kugle[i];
      if (a.u) continue;
      for (let j = i + 1; j < kugle.length; j++) {
        const b = kugle[j];
        if (b.u) continue;
        const dx = b.x - a.x, dy = b.y - a.y;
        const d = Math.hypot(dx, dy);
        if (d === 0 || d >= R * 2) continue;
        const nx = dx / d, ny = dy / d;
        const preklop = R * 2 - d;
        a.x -= nx * preklop / 2; a.y -= ny * preklop / 2;
        b.x += nx * preklop / 2; b.y += ny * preklop / 2;
        const rel = (a.vx - b.vx) * nx + (a.vy - b.vy) * ny;
        if (rel <= 0) continue;
        a.vx -= rel * nx; a.vy -= rel * ny;
        b.vx += rel * nx; b.vy += rel * ny;
        if (a.n === 0 && prvaDotaknuta === null) prvaDotaknuta = b.n;
        if (rel > 1.5) zvuk(600 + Math.random() * 200, 0.02);
      }
    }
  }

  /* ---------- pravila: procjena poteza ---------- */
  function zavrsiPotez() {
    const bijelaPala = pale.some((p) => p.n === 0);
    const objektne = pale.filter((p) => p.n !== 0);
    const osmica = pale.find((p) => p.n === 8);

    // ----- razbijanje -----
    if (razbijanje) {
      razbijanje = false;
      rukaSamoIzaLinije = false;
      if (osmica) {
        vratiNaStol(8);
        objektne.splice(objektne.indexOf(osmica), 1);
      }
      const pravilno = objektne.length > 0 || kugleNaRubu.size >= 4;
      if (!pravilno && !bijelaPala) {
        igrac = protivnik();
        postaviTrokut();
        return javi(`Nepravilno razbijanje (manje od 4 kugle u rub). Igrač ${igrac} razbija ponovno: postavi bijelu iza linije.`);
      }
      if (bijelaPala) return faul("bijela je pala u rupu na razbijanju" + (osmica ? " (crna 8 vraćena na stol)" : ""));
      if (objektne.length > 0) {
        stanje = "cilja";
        return javi(`Dobro razbijanje!${osmica ? " Crna 8 je vraćena na stol." : ""} Stol je još otvoren, Igrač ${igrac} igra ponovno.`);
      }
      igrac = protivnik();
      stanje = "cilja";
      return javi(`${osmica ? "Crna 8 vraćena na stol. " : ""}Ništa nije palo. Stol je otvoren, na redu je Igrač ${igrac}.`);
    }

    // ----- faulovi -----
    const moja = grupe[igrac];
    let razlogFaula = null;
    if (bijelaPala) razlogFaula = "bijela je pala u rupu";
    else if (prvaDotaknuta === null) razlogFaula = "bijela nije dotaknula nijednu kuglu";
    else if (naOsmici && prvaDotaknuta !== 8) razlogFaula = "na crnoj 8 moraš prvo dotaknuti crnu 8";
    else if (!naOsmici && !moja && prvaDotaknuta === 8) razlogFaula = "na otvorenom stolu ne smiješ prvo dotaknuti crnu 8";
    else if (!naOsmici && moja && grupaKugle(prvaDotaknuta) !== moja) razlogFaula = `prvo si dotaknuo kuglu ${prvaDotaknuta}, a igraš ${moja}`;
    else if (objektne.length === 0 && !rubNakonDodira) razlogFaula = "nakon dodira nijedna kugla nije udarila u rub";

    // ----- crna 8 -----
    if (osmica) {
      if (!naOsmici) return pobjeda(protivnik(), `Igrač ${igrac} je potopio crnu 8 prerano.`);
      if (razlogFaula) return pobjeda(protivnik(), `Igrač ${igrac} je potopio crnu 8 uz faul (${razlogFaula}).`);
      if (osmica.dzep !== pozvaniDzep) return pobjeda(protivnik(), `Crna 8 je pala u ${NAZIV_DZEPA[osmica.dzep]} džep, a najavljen je bio ${NAZIV_DZEPA[pozvaniDzep]}.`);
      return pobjeda(igrac, `Crna 8 u najavljeni ${NAZIV_DZEPA[osmica.dzep]} džep!`);
    }

    if (razlogFaula) return faul(razlogFaula);

    // ----- dodjela grupa na otvorenom stolu -----
    if (!moja && objektne.length > 0) {
      grupe[igrac] = grupaKugle(objektne[0].n);
      grupe[protivnik()] = grupe[igrac] === "pune" ? "šarene" : "pune";
      stanje = "cilja";
      return javi(`Igrač ${igrac} igra ${grupe[igrac]}, Igrač ${protivnik()} ${grupe[protivnik()]}. Igrač ${igrac} nastavlja.`);
    }

    // ----- nastavak ili izmjena -----
    const mojePale = objektne.filter((p) => grupaKugle(p.n) === grupe[igrac]).length;
    stanje = "cilja";
    pozvaniDzep = null;
    if (mojePale > 0) return javi(`Pogodak! 🎯 ${uputaZaCiljanje()}`);
    igrac = protivnik();
    javi(`Na redu je Igrač ${igrac}. ${uputaZaCiljanje()}`);
  }

  function faul(razlog) {
    igrac = protivnik();
    bijela().u = true;           // bijela ide "u ruku"
    stanje = "ruka";
    pozvaniDzep = null;
    javi(`Faul: ${razlog}. Igrač ${igrac} ima bijelu u ruci: klikni bilo gdje na stolu da je postaviš.`);
    zvuk(180, 0.25);
  }

  function vratiNaStol(n) {
    const k = kugle.find((x) => x.n === n);
    k.u = false; k.vx = k.vy = 0; k.x = NOGA.x; k.y = NOGA.y;
    while (kugle.some((o) => o !== k && !o.u && Math.hypot(o.x - k.x, o.y - k.y) < R * 2)) k.x += R;
  }

  function pobjeda(tko, razlog) {
    stanje = "kraj";
    igrac = tko;
    javi(`${razlog} 🏆 Pobjednik: Igrač ${tko}! Klikni "nova igra" za revanš.`);
    zvuk(523, 0.15); setTimeout(() => zvuk(659, 0.15), 150); setTimeout(() => zvuk(784, 0.3), 300);
  }

  /* ---------- crtanje ---------- */
  function crtaj() {
    ctx.fillStyle = "#4a2b14"; ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = "#0f6b4b"; ctx.fillRect(RUB, RUB, W - 2 * RUB, H - 2 * RUB);
    const g = ctx.createRadialGradient(W / 2, H / 2, 40, W / 2, H / 2, W / 1.6);
    g.addColorStop(0, "rgba(255,255,255,0.07)"); g.addColorStop(1, "rgba(0,0,0,0.25)");
    ctx.fillStyle = g; ctx.fillRect(RUB, RUB, W - 2 * RUB, H - 2 * RUB);

    // linija razbijanja (jače istaknuta kad se bijela postavlja iza nje)
    ctx.strokeStyle = stanje === "ruka" && rukaSamoIzaLinije ? "rgba(255,255,255,0.6)" : "rgba(255,255,255,0.15)";
    ctx.beginPath(); ctx.moveTo(LINIJA, RUB); ctx.lineTo(LINIJA, H - RUB); ctx.stroke();
    ctx.fillStyle = "rgba(255,255,255,0.06)"; ctx.font = "bold 46px monospace"; ctx.textAlign = "center"; ctx.textBaseline = "alphabetic";
    ctx.fillText("JOSIP OS", W / 2, H / 2 + 16);

    // džepovi (najavljeni džep je označen)
    dzepovi.forEach(([px, py], i) => {
      ctx.fillStyle = "#050505";
      ctx.beginPath(); ctx.arc(px, py, DZEP, 0, Math.PI * 2); ctx.fill();
      if (stanje !== "kraj" && naCrnojSada() && stanje !== "kotrlja") {
        ctx.strokeStyle = i === pozvaniDzep ? "#ffb86b" : "rgba(255,184,107,0.35)";
        ctx.lineWidth = i === pozvaniDzep ? 4 : 2;
        ctx.beginPath(); ctx.arc(px, py, DZEP + 5, 0, Math.PI * 2); ctx.stroke();
        ctx.lineWidth = 1;
      }
    });

    for (const k of kugle) if (!k.u) kugla(k, 1);

    // bijela u ruci prati miš
    if (stanje === "ruka" && mis) {
      ctx.globalAlpha = slobodnoMjesto(mis) ? 0.75 : 0.25;
      kugla({ n: 0, x: mis.x, y: mis.y }, 1);
      ctx.globalAlpha = 1;
    }

    if (povlacenje && stanje === "cilja") linijaCiljanja();
  }

  // Linija ciljanja: od bijele do prve kugle (ili ruba) + "duh" kugla na mjestu dodira
  function linijaCiljanja() {
    const b = bijela(), v = vektorUdarca(), s = v.smjer;
    let najblize = Infinity, pogodena = null;
    for (const k of kugle) {
      if (k.u || k.n === 0) continue;
      const fx = k.x - b.x, fy = k.y - b.y;
      const proj = fx * s.x + fy * s.y;
      if (proj <= 0) continue;
      const okomito2 = fx * fx + fy * fy - proj * proj;
      const r2 = (2 * R) ** 2;
      if (okomito2 > r2) continue;
      const t = proj - Math.sqrt(r2 - okomito2);
      if (t < najblize) { najblize = t; pogodena = k; }
    }
    const tx = s.x > 0 ? (W - RUB - R - b.x) / s.x : s.x < 0 ? (RUB + R - b.x) / s.x : Infinity;
    const ty = s.y > 0 ? (H - RUB - R - b.y) / s.y : s.y < 0 ? (RUB + R - b.y) / s.y : Infinity;
    const doRuba = Math.min(tx, ty);
    const duljina = Math.min(najblize, doRuba);
    const ex = b.x + s.x * duljina, ey = b.y + s.y * duljina;

    ctx.setLineDash([6, 6]);
    ctx.strokeStyle = "rgba(255,255,255,0.75)";
    ctx.beginPath(); ctx.moveTo(b.x, b.y); ctx.lineTo(ex, ey); ctx.stroke();
    ctx.setLineDash([]);
    ctx.strokeStyle = "rgba(255,255,255,0.6)";
    ctx.beginPath(); ctx.arc(ex, ey, R, 0, Math.PI * 2); ctx.stroke();
    if (pogodena) {
      // smjer u kojem će otići pogođena kugla
      const nx = pogodena.x - ex, ny = pogodena.y - ey, d = Math.hypot(nx, ny) || 1;
      ctx.strokeStyle = "rgba(255,184,107,0.8)";
      ctx.beginPath(); ctx.moveTo(pogodena.x, pogodena.y); ctx.lineTo(pogodena.x + (nx / d) * 60, pogodena.y + (ny / d) * 60); ctx.stroke();
    }

    // štap
    ctx.strokeStyle = "#d9b38c"; ctx.lineWidth = 6;
    const kut = Math.atan2(s.y, s.x), odmak = R + 6 + v.snaga * 3;
    ctx.beginPath();
    ctx.moveTo(b.x - Math.cos(kut) * odmak, b.y - Math.sin(kut) * odmak);
    ctx.lineTo(b.x - Math.cos(kut) * (odmak + 220), b.y - Math.sin(kut) * (odmak + 220));
    ctx.stroke(); ctx.lineWidth = 1;

    // traka snage
    ctx.fillStyle = "rgba(0,0,0,0.5)"; ctx.fillRect(W - 150, H - 26, 120, 10);
    ctx.fillStyle = v.snaga > 14 ? "#ff6b8b" : "#5ee6c4";
    ctx.fillRect(W - 150, H - 26, 120 * (v.snaga / MAX_SNAGA), 10);
  }

  function kugla(k) {
    ctx.save();
    ctx.translate(k.x, k.y);
    ctx.fillStyle = "rgba(0,0,0,0.3)";
    ctx.beginPath(); ctx.arc(2, 3, R, 0, Math.PI * 2); ctx.fill();
    if (k.n === 0) {
      ctx.fillStyle = "#f5f3ea";
      ctx.beginPath(); ctx.arc(0, 0, R, 0, Math.PI * 2); ctx.fill();
    } else if (k.n >= 9) {
      ctx.fillStyle = "#f5f3ea"; ctx.beginPath(); ctx.arc(0, 0, R, 0, Math.PI * 2); ctx.fill();
      ctx.save(); ctx.beginPath(); ctx.arc(0, 0, R, 0, Math.PI * 2); ctx.clip();
      ctx.fillStyle = BOJE[k.n]; ctx.fillRect(-R, -R * 0.55, R * 2, R * 1.1); ctx.restore();
    } else {
      ctx.fillStyle = BOJE[k.n]; ctx.beginPath(); ctx.arc(0, 0, R, 0, Math.PI * 2); ctx.fill();
    }
    if (k.n !== 0) {
      ctx.fillStyle = "#fff"; ctx.beginPath(); ctx.arc(0, 0, R * 0.5, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "#111"; ctx.font = "bold 9px sans-serif"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
      ctx.fillText(k.n, 0, 0.5);
    }
    ctx.fillStyle = "rgba(255,255,255,0.45)";
    ctx.beginPath(); ctx.arc(-R * 0.35, -R * 0.4, R * 0.28, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }

  /* ---------- zvuk (Web Audio, bez datoteka) ---------- */
  let ac = null;
  function zvuk(f, trajanje) {
    try {
      ac = ac || new (window.AudioContext || window.webkitAudioContext)();
      const o = ac.createOscillator(), g = ac.createGain();
      o.type = "sine"; o.frequency.value = f;
      g.gain.setValueAtTime(0.08, ac.currentTime);
      g.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + trajanje);
      o.connect(g).connect(ac.destination);
      o.start(); o.stop(ac.currentTime + trajanje);
    } catch (e) { /* zvuk nije obavezan */ }
  }

  /* ---------- javno sučelje ---------- */
  function otvori() {
    if (!el) izgradi();
    el.classList.add("otvoren");
    novaIgra();
  }
  function zatvori() {
    cancelAnimationFrame(animacija);
    el.classList.remove("otvoren");
    const unos = document.querySelector("#unos");
    if (unos) unos.focus();
  }

  return { otvori, zatvori };
})();
