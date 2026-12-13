/* =========================================================
   Josip OS – logika stranice
   Autor: Josip Vibovec · MMOS seminar 1
   Bez vanjskih biblioteka: čisti JavaScript.
   ========================================================= */
"use strict";

const $ = (s) => document.querySelector(s);
let SADRZAJ = null;      // podaci iz data/sadrzaj.json
let BUILD = null;        // podaci iz build-info.json (generira Dockerfile)
const POCETAK = Date.now();

/* ---------- 1. BOOT ZASLON ---------- */
const bootLinije = [
  "[ OK ] Pokrećem Josip OS v1 ...",
  "[ OK ] Montiram /usr/share/nginx/html",
  "[ OK ] Učitavam osobnost.so",
  "[ OK ] Pokrećem kavu.service",
  "[WARN] kava.service: razina kofeina niska",
  "[ OK ] Spajam se na mrežu: port 8080",
  "[ OK ] Sustav spreman. Dobrodošli!"
];

function zavrsiBoot() {
  $("#boot").classList.add("gotovo");
  $(".potpis")?.classList.add("pisi");
  try { sessionStorage.setItem("boot", "1"); } catch (e) { /* storage nije dostupan */ }
}

function pokreniBoot() {
  let vidjeno = false;
  try { vidjeno = sessionStorage.getItem("boot") === "1"; } catch (e) {}
  if (vidjeno || matchMedia("(prefers-reduced-motion: reduce)").matches) return zavrsiBoot();

  const log = $("#boot-log");
  let i = 0;
  const korak = () => {
    if (i < bootLinije.length) {
      log.textContent += bootLinije[i++] + "\n";
      setTimeout(korak, 230 + Math.random() * 200);
    } else {
      setTimeout(zavrsiBoot, 450);
    }
  };
  korak();
  $("#boot-skip").addEventListener("click", zavrsiBoot);
}

/* ---------- 2. ANIMIRANA SCENA (canvas) ---------- */
const scena = (() => {
  const c = $("#scena");
  const ctx = c.getContext("2d");
  let w, h, kontejneri = [], valovi = [], t = 0, pauza = false;
  const boje = ["#5ee6c4", "#ffb86b", "#7aa2ff", "#ff6b8b", "#c3a6ff"];

  function velicina() {
    w = c.width = innerWidth * devicePixelRatio;
    h = c.height = innerHeight * devicePixelRatio;
    kontejneri = Array.from({ length: Math.round(innerWidth / 70) }, () => ({
      x: Math.random() * w,
      y: Math.random() * h,
      s: (14 + Math.random() * 26) * devicePixelRatio,
      v: (0.15 + Math.random() * 0.4) * devicePixelRatio,
      faza: Math.random() * Math.PI * 2,
      boja: boje[Math.floor(Math.random() * boje.length)]
    }));
  }

  function kontejner(k, svijetla) {
    const pomak = Math.sin(t / 40 + k.faza) * 6;
    const kut = Math.sin(t / 60 + k.faza) * 0.12;
    ctx.save();
    ctx.translate(k.x, k.y + pomak);
    ctx.rotate(kut);
    ctx.globalAlpha = svijetla ? 0.22 : 0.28;
    ctx.fillStyle = k.boja;
    const sw = k.s * 1.8, sh = k.s;
    ctx.fillRect(-sw / 2, -sh / 2, sw, sh);
    // rebra kontejnera
    ctx.globalAlpha = svijetla ? 0.25 : 0.35;
    ctx.strokeStyle = "#000";
    ctx.lineWidth = 1;
    for (let i = 1; i < 6; i++) {
      const x = -sw / 2 + (sw / 6) * i;
      ctx.beginPath(); ctx.moveTo(x, -sh / 2 + 2); ctx.lineTo(x, sh / 2 - 2); ctx.stroke();
    }
    ctx.restore();
  }

  function crtaj() {
    if (!pauza) {
      t++;
      const svijetla = document.body.classList.contains("svijetla");
      ctx.clearRect(0, 0, w, h);

      // more na dnu ekrana
      ctx.globalAlpha = svijetla ? 0.10 : 0.14;
      ctx.fillStyle = svijetla ? "#0f8f74" : "#5ee6c4";
      for (let s = 0; s < 3; s++) {
        ctx.beginPath();
        ctx.moveTo(0, h);
        for (let x = 0; x <= w; x += 20) {
          ctx.lineTo(x, h * (0.82 + s * 0.05) + Math.sin(x / (180 + s * 60) + t / (50 - s * 8)) * 14 * devicePixelRatio);
        }
        ctx.lineTo(w, h); ctx.fill();
      }

      // kontejneri lagano plutaju udesno
      for (const k of kontejneri) {
        k.x += k.v;
        if (k.x - k.s * 2 > w) k.x = -k.s * 2;
        kontejner(k, svijetla);
      }

      // valovi od miša
      valovi = valovi.filter((v) => v.r < v.max);
      for (const v of valovi) {
        v.r += 3 * devicePixelRatio;
        ctx.globalAlpha = 1 - v.r / v.max;
        ctx.strokeStyle = svijetla ? "#0f8f74" : "#5ee6c4";
        ctx.lineWidth = 1.5;
        ctx.beginPath(); ctx.arc(v.x, v.y, v.r, 0, Math.PI * 2); ctx.stroke();
      }
      ctx.globalAlpha = 1;
    }
    requestAnimationFrame(crtaj);
  }

  let zadnjiVal = 0;
  addEventListener("pointermove", (e) => {
    const sad = performance.now();
    if (sad - zadnjiVal < 120) return;
    zadnjiVal = sad;
    valovi.push({ x: e.clientX * devicePixelRatio, y: e.clientY * devicePixelRatio, r: 0, max: 90 * devicePixelRatio });
  });
  addEventListener("resize", velicina);

  return {
    start() { velicina(); crtaj(); },
    prebaci() { pauza = !pauza; return pauza; }
  };
})();

/* ---------- 3. SADRŽAJ IZ JSON-a ---------- */
async function ucitajSadrzaj() {
  try {
    const r = await fetch("data/sadrzaj.json", { cache: "no-cache" });
    SADRZAJ = await r.json();
  } catch (e) {
    postavi("#o-meni-tekst", "Ne mogu učitati sadržaj (data/sadrzaj.json).", true);
    return;
  }
  postavi("#o-meni-tekst", SADRZAJ.o_meni, true);
  postavi("#cinjenice", SADRZAJ.cinjenice.map((c) => `<li>${esc(c)}</li>`).join(""));
  postavi("#vjestine", SADRZAJ.vjestine
    .map((v) => `<li>${esc(v.naziv)}<div class="traka-vjestine"><span data-razina="${Number(v.razina)}"></span></div></li>`)
    .join(""));
  postavi("#projekti-mreza", SADRZAJ.projekti
    .map((p) => `
      <article class="kartica">
        <div class="ikona">${esc(p.ikona)}</div>
        <h3>${p.poveznica ? `<a href="${esc(p.poveznica)}">${esc(p.naziv)}</a>` : esc(p.naziv)}</h3>
        <p>${esc(p.opis)}</p>
        <div class="oznake">${p.oznake.map((o) => `<span>${esc(o)}</span>`).join("")}</div>
      </article>`)
    .join(""));
  postavi("#poveznice", SADRZAJ.poveznice
    .map((p) => `<li><a href="${esc(p.url)}" target="_blank" rel="noopener">↗ ${esc(p.naziv)}</a></li>`)
    .join(""));

  if ($("#rotator")) rotator(SADRZAJ.uloge);
  if ($("#vjestine")) animirajVjestine();
  nagibKartica();
}

// upiši sadržaj samo ako element postoji na ovoj stranici
function postavi(sel, sadrzaj, kaoTekst) {
  const el = $(sel);
  if (!el) return;
  if (kaoTekst) el.textContent = sadrzaj; else el.innerHTML = sadrzaj;
}

function esc(s) {
  return String(s).replace(/[&<>"']/g, (z) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[z]));
}

// "Pisaći stroj" koji vrti uloge ispod imena
function rotator(uloge) {
  const el = $("#rotator");
  let i = 0, j = 0, brise = false;
  (function tik() {
    const tekst = uloge[i];
    el.textContent = tekst.slice(0, j);
    if (!brise && j < tekst.length) j++;
    else if (!brise) { brise = true; return setTimeout(tik, 1800); }
    else if (j > 0) j--;
    else { brise = false; i = (i + 1) % uloge.length; }
    setTimeout(tik, brise ? 25 : 55);
  })();
}

// Trake vještina se pune kad sekcija dođe u vidno polje
function animirajVjestine() {
  const obs = new IntersectionObserver((unosi) => {
    unosi.forEach((u) => {
      if (u.isIntersecting) {
        u.target.querySelectorAll("span[data-razina]").forEach((s) => (s.style.width = s.dataset.razina + "%"));
        obs.disconnect();
      }
    });
  }, { threshold: 0.3 });
  obs.observe($("#vjestine"));
}

// Kartice projekata se blago naginju prema mišu (3D efekt)
function nagibKartica() {
  document.querySelectorAll(".kartica").forEach((k) => {
    k.addEventListener("pointermove", (e) => {
      const r = k.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width - 0.5;
      const y = (e.clientY - r.top) / r.height - 0.5;
      k.style.transform = `perspective(600px) rotateY(${x * 10}deg) rotateX(${-y * 10}deg)`;
    });
    k.addEventListener("pointerleave", () => (k.style.transform = ""));
  });
}

/* ---------- 4. PODACI O KONTEJNERU (build-info.json) ---------- */
async function ucitajBuildInfo() {
  try {
    const r = await fetch("build-info.json", { cache: "no-cache" });
    if (!r.ok) throw new Error();
    BUILD = await r.json();
    $("#kontejner-info").textContent =
      `🐳 ${BUILD.slika}:${BUILD.verzija} · izgrađeno ${String(BUILD.izgradeno).replace("T", " ").replace(/:\d\dZ$/, " UTC")} · nginx u kontejneru`;
  } catch (e) {
    $("#kontejner-info").textContent = "🐳 pokrenuto izvan Dockera (lokalni pregled)";
  }
}

/* ---------- 5. TERMINAL ---------- */
const izlaz = $("#izlaz");
const unos = $("#unos");
const povijest = [];
let indeksPovijesti = 0;

function ispisi(tekst, klasa = "") {
  if (!izlaz) return console.log(tekst);   // stranica bez terminala
  const d = document.createElement("div");
  if (klasa) d.className = klasa;
  d.textContent = tekst;
  izlaz.appendChild(d);
  $("#terminal").scrollTop = 1e9;
}

function vrijemeRada() {
  const s = Math.floor((Date.now() - POCETAK) / 1000);
  return `${Math.floor(s / 60)} min ${s % 60} s`;
}

const naredbe = {
  help: () => ispisi(
`Dostupne naredbe:
  whoami          tko sam ja
  o_meni          kratki opis
  vjestine        popis vještina
  projekti        moji projekti
  kontakt         kako me kontaktirati
  igre            🎮 popis igara: pool, tetris, 2048, minolovac, zmija, cetiri, parovi, vjesala, pong
  grad <ime>      🏛️ nacrtaj znamenitost grada (npr. grad rijeka)
  gradovi         popis gradova
  terminal <vel>  veličina terminala: mali | srednji | veliki | puni
  font <12-22>    veličina slova u terminalu
  put             🛰️ animacija puta zahtjeva do ovog kontejnera
  slojevi         🧱 slojevi Docker slike ove stranice
  kontejner       🩻 metapodaci izgradnje + stvarna HTTP provjera /health i zaglavlja
  kviz            🎓 kviz iz gradiva MMOS vježbi
  vrijeme <grad>  🌦️ stvarna vremenska prognoza, npr. vrijeme split
  startx          🖼️ grafička radna površina
  kava · fjaka · matrix · hack · tema crt   ☕ za opuštanje
  jski            🇭🇷 moj programski jezik jski: crteži (nacrtaj srce od "Josip"),
                  vicevi (vic), lijepe poruke (uljepšaj), programi (jski dockerhub.jos);
                  unutar jezika: upomoc za sve naredbe, čao za izlaz
  profesor        🎓 vođeni obilazak najboljih naredbi (30 s)
  man <naredba>   priručnik (man -k za popis): ls, cd, cat, grep, head, tail, wc, sort,
                  find, tree, cp, mv, ps, kill, cal, env, cowsay, fortune, sl, base64…
  naredba | filter  cijevi, npr. cat gradovi.txt | sort | uniq -c
  exit            odjava i gašenje sustava (reboot za ponovno pokretanje)
  vjezbe          🐳 MMOS lab: sve naredbe s vježbi 02–09 (docker, mreže, Linux…)
  docker ps       Docker u pregledniku (simulacija koja pamti stanje)
  subnet <ip/n>   kalkulator podmreže, npr. subnet 10.0.5.42/24
  cat humans.txt  pročitaj humans.txt (stvarna datoteka sa servera)
  ls              popis datoteka
  neofetch        podaci o sustavu
  tema            promijeni svijetlu/tamnu temu
  povijest        prethodne naredbe
  clear           očisti ekran`),

  whoami: () => ispisi("gost", "ok"),
  "who am i": () => ispisi(`gost · na sustavu kojeg je napravio ${SADRZAJ ? SADRZAJ.ime : "Josip Vibovec"} 🙂`, "ok"),
  o_meni: () => ispisi(SADRZAJ ? SADRZAJ.o_meni : "…"),
  vjestine: () => SADRZAJ && SADRZAJ.vjestine.forEach((v) =>
    ispisi(`${v.naziv.padEnd(26)} ${"█".repeat(Math.round(v.razina / 10)).padEnd(10, "░")} ${v.razina}%`)),
  projekti: () => SADRZAJ && SADRZAJ.projekti.forEach((p) => ispisi(`${p.ikona}  ${p.naziv} — ${p.opis}`)),
  kontakt: () => { ispisi("E-mail je maskiran. Pokrećem dekoder…", "zuto"); setTimeout(() => ispisi(otkrijEmail(), "ok"), 500); },


  "cat humans.txt": async () => {
    try {
      const r = await fetch("humans.txt");
      ispisi(await r.text());
    } catch (e) { ispisi("cat: humans.txt: nije pronađeno", "err"); }
  },


  neofetch: () => ispisi(
`      ◆◆◆        gost@josip-os
    ◆◆   ◆◆      ----------------
   ◆◆  J  ◆◆     OS: Josip OS (Alpine Linux u kontejneru)
    ◆◆   ◆◆      Poslužitelj: nginx (neprivilegirani korisnik)
      ◆◆◆        Slika: ${BUILD ? BUILD.slika + ":" + BUILD.verzija : "lokalni pregled"}
                 Uptime (ove kartice): ${vrijemeRada()}
                 Kava: ${typeof Zabava !== "undefined" ? Zabava.razinaKave() : "nedovoljno"}`),

  pool: () => {
    ispisi("Postavljam kugle u trokut… 🎱", "zuto");
    setTimeout(() => Pool.otvori(), 400);
  },
  "8ball": () => naredbe.pool(),
  igre: () => ispisi(
`Dostupne igre (sve po službenim pravilima, gumb "pravila" u svakoj igri):
  pool        🎱 8 ball pool za 2 igrača (WPA pravila)
  tetris      🧱 Tetris (7-bag, SRS rotacija, hold, T-spin)
  2048        🔢 2048 (spajanje pločica do 2048)
  minolovac   💣 Minolovac (9×9, 16×16, 30×16)
  zmija       🐍 Zmija (klasični Snake)
  cetiri      🔴 Četiri u nizu (protiv računala ili 2 igrača)
  parovi      🃏 Parovi (memory, 16 karata)
  vjesala     🪢 Vješala (pojmovi iz MMOS-a i gradovi)
  pong        🏓 Pong (do 11 bodova, protiv računala)
  kviz        🎓 MMOS kviz`),
  tetris: () => pokreniIgru("Tetris", () => Tetris.otvori()),
  "2048": () => pokreniIgru("2048", () => Igra2048.otvori()),
  minolovac: () => pokreniIgru("Minolovac", () => Minolovac.otvori()),
  minesweeper: () => naredbe.minolovac(),
  zmija: () => pokreniIgru("Zmiju", () => Zmija.otvori()),
  snake: () => naredbe.zmija(),
  gradovi: () => ispisi("Gradovi: " + Gradovi.popis() + "\nPrimjer: grad dubrovnik"),

  tema: () => { prebaciTemu(); ispisi("Tema promijenjena. (Probaj i: tema crt)", "ok"); },
  put: () => Zabava.put(),
  slojevi: () => Zabava.slojevi(),
  kontejner: () => Zabava.kontejner(),
  rendgen: () => Zabava.kontejner(),
  kviz: () => pokreniIgru("MMOS kviz", () => Zabava.kviz()),
  vrijeme: () => Zabava.vrijeme("zagreb"),
  jski: () => jski(""),
  profesor: () => obilazak(),
  obilazak: () => obilazak(),
  cetiri: () => pokreniIgru("Četiri u nizu", () => CetiriUNizu.otvori()),
  "4unizu": () => naredbe.cetiri(),
  parovi: () => pokreniIgru("Parove", () => Parovi.otvori()),
  memory: () => naredbe.parovi(),
  vjesala: () => pokreniIgru("Vješala", () => Vjesala.otvori()),
  "vješala": () => naredbe.vjesala(),
  hangman: () => naredbe.vjesala(),
  pong: () => pokreniIgru("Pong", () => Pong.otvori()),
  kava: () => Zabava.kava(),
  fjaka: () => Zabava.fjaka(),
  matrix: () => Zabava.matrix(),
  hack: () => Zabava.hack(),
  startx: () => { ispisi("Pokrećem grafičko sučelje… 🖼️", "zuto"); setTimeout(() => Zabava.startx(), 400); },
  history: () => naredbe.povijest(),
  povijest: () => povijest.forEach((p, i) => ispisi(`${String(i + 1).padStart(3)}  ${p}`)),
  clear: () => (izlaz.innerHTML = "")
};

// "profesor": vođeni obilazak najzanimljivijih naredbi, jedna za drugom
let obilazakTraje = false, obilazakTimeri = [];
function obilazakStop(poruka) {
  if (!obilazakTraje) return false;
  obilazakTimeri.forEach(clearTimeout); obilazakTimeri = [];
  obilazakTraje = false;
  if (poruka) ispisi("Obilazak zaustavljen. Možeš ga ponovno pokrenuti naredbom profesor.", "zuto");
  return true;
}
addEventListener("keydown", (e) => { if (e.key === "Escape" && obilazakTraje) obilazakStop(true); });
function obilazak() {
  if (obilazakTraje) return;
  obilazakTraje = true;
  const koraci = [
    ["Dobrodošli, profesore! 🎓 Ovo je kratki obilazak Josip OS-a (oko 30 sekundi). Esc ili stop ga zaustavlja.", null],
    ["1/6 · Sustav radi u Docker kontejneru. Evo metapodataka izgradnje i stvarne HTTP provjere:", "kontejner"],
    ["2/6 · Slojevi slike iz Dockerfilea:", "slojevi"],
    ["3/6 · MMOS lab: Docker i mreže s vježbi rade u pregledniku:", "subnet 10.0.5.42/26"],
    ["4/6 · Linux s cijevima:", "cat gradovi.txt | sort | uniq -c | sort -rn | head -3"],
    ["5/6 · Vlastiti programski jezik jski crta riječima:", "jski -e 'nacrtaj srce od \"MMOS\"'"],
    ["6/6 · Hrvatski gradovi u ASCII-ju:", "grad rijeka"],
    ["Kraj obilaska. Probajte još: igre · put · startx · jski · help 🙂", null]
  ];
  let i = 0;
  (function sljedeci() {
    if (!obilazakTraje) return;
    if (i >= koraci.length) { obilazakTraje = false; return; }
    const [tekst, naredba] = koraci[i++];
    ispisi(tekst, "zuto");
    if (naredba) obilazakTimeri.push(setTimeout(() => izvrsi(naredba), 600));
    obilazakTimeri.push(setTimeout(sljedeci, naredba === "slojevi" || naredba === "grad rijeka" ? 4200 : 2600));
  })();
}

function pokreniIgru(naziv, fn) {
  ispisi(`Pokrećem ${naziv}… (Esc za izlaz)`, "zuto");
  setTimeout(fn, 300);
}

// ispis crteža redak po redak, kao da se crta
function crtajRetke(retci, klasa, kasnjenje, gotovo) {
  let i = 0;
  (function sljedeci() {
    if (i >= retci.length) return gotovo && gotovo();
    ispisi(retci[i++], klasa);
    setTimeout(sljedeci, kasnjenje);
  })();
}

const VELICINE = ["mali", "srednji", "veliki", "puni"];
function postaviTerminal(vel, font) {
  const sek = document.querySelector("#terminal-sekcija");
  if (!sek) return;
  if (vel) {
    VELICINE.forEach((v) => sek.classList.remove("vel-" + v));
    sek.classList.add("vel-" + vel);
    try { localStorage.setItem("terminal-vel", vel); } catch (e) {}
  }
  if (font) {
    document.documentElement.style.setProperty("--term-font", font + "px");
    try { localStorage.setItem("terminal-font", font); } catch (e) {}
  }
  $("#terminal").scrollTop = 1e9;
}

// naredbe s argumentima: "grad split", "terminal veliki", "font 18"
const naredbeSArgumentima = {
  grad: (arg) => {
    if (!arg) return ispisi("Upotreba: grad <ime>   npr. grad zagreb\nGradovi: " + Gradovi.popis());
    const r = Gradovi.nacrtaj(arg);
    if (!r) return ispisi(`grad: "${arg}" nije (još) u bazi. Dostupni gradovi: ${Gradovi.popis()}`, "err");
    ispisi(`Crtam: ${r.znamenitost} ✏️`, "zuto");
    crtajRetke(r.crtez, "art", 45, () => {
      ispisi(" ");
      crtajRetke(r.natpis, "art natpis", 70, () => ispisi(`${r.ime} · ${r.znamenitost}`, "ok"));
    });
  },
  terminal: (arg) => {
    if (!VELICINE.includes(arg)) return ispisi("Upotreba: terminal mali | srednji | veliki | puni   (Esc vraća iz punog zaslona)");
    postaviTerminal(arg);
    ispisi(`Veličina terminala: ${arg}.`, "ok");
  },
  vrijeme: (arg) => Zabava.vrijeme(arg),
  jski: (arg) => jski(arg.trim()),
  tema: (arg) => {
    const a = arg.toLowerCase();
    if (a === "crt") return ispisi(Zabava.temaCrt() ? "CRT monitor uključen. 📺 (tema crt ponovno za isključivanje)" : "CRT monitor isključen.", "ok");
    if (a === "svijetla" || a === "tamna") {
      if (document.body.classList.contains("svijetla") !== (a === "svijetla")) prebaciTemu();
      return ispisi(`Tema: ${a}.`, "ok");
    }
    ispisi("Upotreba: tema | tema svijetla | tema tamna | tema crt", "err");
  },
  font: (arg) => {
    const n = parseInt(arg, 10);
    if (!(n >= 12 && n <= 22)) return ispisi("Upotreba: font <12-22>   npr. font 18", "err");
    postaviTerminal(null, n);
    ispisi(`Veličina slova: ${n}px.`, "ok");
  }
};

// poseban način rada terminala (npr. interaktivni jski): {prompt, izvrsi(c)}
let nacin = null;
function trenutniPrompt() {
  if (nacin) return nacin.prompt;
  return typeof Lab !== "undefined" ? Lab.prompt() : "gost@josip-os:~$";
}
function postaviNacin(n) {
  nacin = n;
  const p = document.querySelector(".prompt");
  if (p) p.textContent = trenutniPrompt();
}

// jski u interaktivnom načinu (REPL): višeredni blokovi dok se { } ne zatvore
function jskiRepl() {
  const okolina = Jski.napraviOkolinu(ispisi);
  okolina.repl = true;
  let zapoceto = "";
  ispisi("jski 1.2 – interaktivni način. Probaj: nacrtaj srce od \"Josip\" · vic · uljepšaj · upomoc (sve naredbe) · izlaz: čao", "ok");
  postaviNacin({
    prompt: "jski>",
    izvrsi(c) {
      if (!zapoceto && /^(čao|cao|ćao|čao!|cao!)$/i.test(c)) { postaviNacin(null); return ispisi("Čao! 👋 Izašao si iz jezika jski. Natrag u ljusci.", "ok"); }
      if (!zapoceto && ["izlaz", "exit", "kraj", "quit"].includes(c)) return ispisi("Iz jezika jski se izlazi pozdravom: napiši čao 👋", "zuto");
      if (!zapoceto && ["upomoc", "upomoć", "pomoć", "pomoc", "help"].includes(c.toLowerCase())) return ispisi(Jski.UPOMOC);
      if (!zapoceto && c.toLowerCase() === "sintaksa") return ispisi(Jski.POMOC);
      if (c === "clear") return naredbe.clear();
      zapoceto += c + "\n";
      const otvoreno = (zapoceto.match(/{/g) || []).length - (zapoceto.match(/}/g) || []).length;
      if (otvoreno > 0) { nacin.prompt = "......>"; postaviNacin(nacin); return; }
      const kod = zapoceto; zapoceto = "";
      nacin.prompt = "jski>"; postaviNacin(nacin);
      Jski.pokreni(kod, ispisi, okolina);
    }
  });
}

async function jski(arg) {
  if (typeof Jski === "undefined") return ispisi("jski: jezik nije učitan na ovoj stranici", "err");
  if (!arg) return jskiRepl();
  if (["upomoc", "upomoć", "pomoć", "pomoc", "help", "--help"].includes(arg)) return ispisi(Jski.UPOMOC);
  if (arg === "sintaksa") return ispisi(Jski.POMOC);
  if (arg.startsWith("-e ")) {
    let kod = arg.slice(3).trim();
    const m = kod.match(/^(["'])(.*)\1$/);      // skini vanjske navodnike: -e "ispiši 2+2"
    if (m) kod = m[2];
    return Jski.pokreni(kod, ispisi);
  }
  try {
    const kod = await LabLinux.procitaj(arg);
    Jski.pokreni(kod, ispisi);
  } catch (e) { ispisi(`jski: ${e.message}`, "err"); }
}

function izvrsi(cmd) {
  const c = cmd.trim().replace(/\s+/g, " ");
  ispisi(`${trenutniPrompt()} ${c}`, "cmd");
  if (!c) return;
  povijest.push(c);
  indeksPovijesti = povijest.length;

  if (c === "stop" && obilazakStop(true)) return;
  if (nacin) return nacin.izvrsi(c);
  if (/^(nacrtaj|vic|uljepšaj|uljepsaj|kompliment)\b/i.test(c)) return ispisi(`"${c.split(" ")[0]}" je naredba mog jezika jski. Upiši jski, pa onda: ${c}   (izlaz: čao)`, "zuto");
  if (typeof Lab !== "undefined" && Lab.unutar()) { if (c === "clear") return naredbe.clear(); Lab.izvrsi(c, ispisi); return; }
  if (/^(sudo )?rm -rf \/\*?$/.test(c)) return Zabava.panika();
  if (naredbe[c]) return naredbe[c]();
  const [prva, ...ostalo] = c.split(" ");
  if (naredbeSArgumentima[prva.toLowerCase()]) return naredbeSArgumentima[prva.toLowerCase()](ostalo.join(" "));
  if (naredbe[c.toLowerCase()]) return naredbe[c.toLowerCase()]();
  if (typeof Lab !== "undefined" && Lab.izvrsi(c, ispisi)) return;
  if (c.startsWith("sudo")) return ispisi("josip nije u sudoers datoteci. Ovaj incident će biti prijavljen profesoru. 😄", "err");
  if (c.startsWith("rm ")) return ispisi("Lijepo pokušano. Datotečni sustav je samo za čitanje. 🔒", "err");
  if (/^(exit|logout|odjava|poweroff|shutdown( -h now)?|halt|ajde bok|bok|doviđenja|dovidenja|laku noć)$/i.test(c)) return Zabava.ugasi(false);
  if (/^(reboot|shutdown -r now|restart)$/.test(c)) return Zabava.ugasi(true);
  if (c.startsWith("echo ")) return ispisi(c.slice(5));
  ispisi(`${c.split(" ")[0]}: naredba nije pronađena. Upiši "help".`, "err");
}

$("#unos-forma")?.addEventListener("submit", (e) => {
  e.preventDefault();
  izvrsi(unos.value);
  unos.value = "";
});

unos?.addEventListener("keydown", (e) => {
  if (e.key === "ArrowUp" && indeksPovijesti > 0) {
    unos.value = povijest[--indeksPovijesti]; e.preventDefault();
  } else if (e.key === "ArrowDown") {
    indeksPovijesti = Math.min(povijest.length, indeksPovijesti + 1);
    unos.value = povijest[indeksPovijesti] || "";
  } else if (e.key === "Tab") {
    // jednostavno dovršavanje naredbi tipkom Tab
    e.preventDefault();
    const sve = Object.keys(naredbe).concat(Object.keys(naredbeSArgumentima), typeof Lab !== "undefined" ? Lab.naredbe() : []);
    const pogodak = sve.find((n) => n.startsWith(unos.value));
    if (pogodak && unos.value) unos.value = pogodak;
  }
});

$("#terminal")?.addEventListener("click", () => unos.focus());

/* ---------- 6. MASKIRANI E-MAIL ---------- */
// Adresa je u JSON-u spremljena obrnuto i kodirana u Base64,
// pa je botovi koji traže "@" u HTML-u ne mogu pročitati.
function otkrijEmail() {
  if (!SADRZAJ) return "…";
  return atob(SADRZAJ.email_maskiran).split("").reverse().join("");
}

$("#email-gumb")?.addEventListener("click", () => {
  const adresa = otkrijEmail();
  $("#email-mjesto").innerHTML = `<a href="mailto:${esc(adresa)}">${esc(adresa)}</a>`;
});

/* ---------- 7. TEMA ---------- */
function prebaciTemu() {
  document.body.classList.toggle("svijetla");
  try { localStorage.setItem("tema", document.body.classList.contains("svijetla") ? "svijetla" : "tamna"); } catch (e) {}
}
$("#tema")?.addEventListener("click", prebaciTemu);
try { if (localStorage.getItem("tema") === "svijetla") document.body.classList.add("svijetla"); } catch (e) {}

/* ---------- 8. ZVUK POKRETANJA (Web Audio API) ---------- */
$("#zvuk")?.addEventListener("click", () => {
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return;
  const ac = new AC();
  // tri tona u durskom akordu, jedan za drugim: "sustav se pokrenuo"
  [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => {
    const osc = ac.createOscillator();
    const g = ac.createGain();
    osc.type = "triangle";
    osc.frequency.value = f;
    const t0 = ac.currentTime + i * 0.14;
    g.gain.setValueAtTime(0, t0);
    g.gain.linearRampToValueAtTime(0.18, t0 + 0.02);
    g.gain.exponentialRampToValueAtTime(0.001, t0 + 0.6);
    osc.connect(g).connect(ac.destination);
    osc.start(t0);
    osc.stop(t0 + 0.65);
  });
});

$("#pauza")?.addEventListener("click", (e) => {
  e.target.textContent = scena.prebaci() ? "▶ nastavi scenu" : "❚❚ pauziraj scenu";
});

/* ---------- 9. EASTER EGG: Konami kod (↑↑↓↓←→←→BA) ---------- */
const konami = ["ArrowUp", "ArrowUp", "ArrowDown", "ArrowDown", "ArrowLeft", "ArrowRight", "ArrowLeft", "ArrowRight", "b", "a"];
let kIdx = 0;
addEventListener("keydown", (e) => {
  kIdx = e.key === konami[kIdx] ? kIdx + 1 : 0;
  if (kIdx === konami.length) {
    kIdx = 0;
    document.body.classList.add("konami");
    setTimeout(() => document.body.classList.remove("konami"), 1300);
    ispisi("🎮 Konami kod aktiviran! +30 bodova za kreativnost (nažalost samo ovdje).", "zuto");
  }
});

/* ---------- spremljene postavke terminala ---------- */
try {
  const v = localStorage.getItem("terminal-vel"), f = localStorage.getItem("terminal-font");
  if (v && v !== "puni") postaviTerminal(v);
  if (f) postaviTerminal(null, Number(f));
} catch (e) {}
addEventListener("keydown", (e) => {
  const sek = document.querySelector("#terminal-sekcija");
  if (e.key === "Escape" && sek && sek.classList.contains("vel-puni") && !document.querySelector(".igra-overlay.otvoren, #pool.otvoren")) {
    postaviTerminal("srednji");
    ispisi("Izašao si iz punog zaslona.", "ok");
  }
});

window.naredbe = naredbe;

/* ---------- POKRETANJE ---------- */
postavi("#godina", new Date().getFullYear(), true);
scena.start();
pokreniBoot();
ucitajSadrzaj();
ucitajBuildInfo();
if (izlaz) {
  ispisi("Dobrodošli u Josip OS. Upiši \"help\" za popis naredbi ili \"vjezbe\" za MMOS lab.", "ok");
  // terminal.html?naredba=kviz pokreće naredbu odmah (poveznice s ostalih stranica)
  const zadana = new URLSearchParams(location.search).get("naredba");
  if (zadana && zadana.length < 60) setTimeout(() => izvrsi(zadana), 300);
}

// klikabilne naredbe na stranici (šalabahter): <button data-naredba="kviz">
document.querySelectorAll("[data-naredba]").forEach((b) => b.addEventListener("click", () => {
  if (b.dataset.jski && izlaz) {
    if (!nacin) jskiRepl();
    izvrsi(b.dataset.naredba); unos.focus(); return;
  }
  if (izlaz) { izvrsi(b.dataset.naredba); unos.focus(); }
  else location.href = "terminal.html?naredba=" + encodeURIComponent(b.dataset.naredba);
}));

// gumbi "igraj" na stranici projekti.html
document.querySelectorAll("[data-igra]").forEach((b) => b.addEventListener("click", () => {
  const igre = {
    pool: () => Pool.otvori(), tetris: () => Tetris.otvori(), "2048": () => Igra2048.otvori(),
    minolovac: () => Minolovac.otvori(), zmija: () => Zmija.otvori(), kviz: () => Zabava.kviz(),
    cetiri: () => CetiriUNizu.otvori(), parovi: () => Parovi.otvori(), vjesala: () => Vjesala.otvori(), pong: () => Pong.otvori()
  };
  igre[b.dataset.igra]();
}));

// obrazac na kontakt.html: samo priprema e-mail u korisnikovom programu (mailto), ništa se ne šalje sa stranice
$("#poruka-forma")?.addEventListener("submit", (e) => {
  e.preventDefault();
  const f = new FormData(e.target);
  const tijelo = `${f.get("poruka")}\n\n— ${f.get("ime")}`;
  location.href = `mailto:${otkrijEmail()}?subject=${encodeURIComponent(f.get("tema"))}&body=${encodeURIComponent(tijelo)}`;
});

// hamburger izbornik na mobitelu
const hamburger = $("#hamburger");
hamburger?.addEventListener("click", () => {
  const otvoren = document.querySelector(".traka").classList.toggle("izbornik-otvoren");
  hamburger.setAttribute("aria-expanded", otvoren);
});
document.querySelectorAll(".traka nav a").forEach((a) => a.addEventListener("click", () => {
  document.querySelector(".traka").classList.remove("izbornik-otvoren");
  hamburger?.setAttribute("aria-expanded", "false");
}));

// aktivna stavka navigacije
document.querySelectorAll(".traka nav a").forEach((a) => {
  const stranica = location.pathname.split("/").pop() || "index.html";
  if (a.getAttribute("href") === stranica) a.setAttribute("aria-current", "page");
});
if (typeof Lab !== "undefined") Lab.osvjeziPrompt();
