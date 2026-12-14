/* =========================================================
   Josip OS – kreativne naredbe (verzija 1.5.0)
   Autor: Josip Vibovec · MMOS seminar 1
   put       animacija puta HTTP zahtjeva: preglednik → DNS → cloud → kontejner → nginx
   slojevi   slojevi Docker slike iz Dockerfilea, nacrtani kao toranj
   kontejner metapodaci izgradnje (build-info) + stvarni zahtjev /health
   kviz      kviz iz gradiva MMOS vježbi
   vrijeme   stvarna vremenska prognoza (Open-Meteo API) s ASCII ikonom
   kava, fjaka, matrix, hack, sudo rm -rf /, startx, tema crt
   Ovisi o funkcijama iz app.js (ispisi, izvrsi, crtajRetke) koje se
   pozivaju tek kad korisnik upiše naredbu.
   ========================================================= */
"use strict";

const Zabava = (() => {
  const esc = (s) => String(s).replace(/[&<>"']/g, (z) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[z]));
  const izmijesaj = (a) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const cekaj = (ms) => new Promise((r) => setTimeout(r, ms));
  const verzija = () => (typeof BUILD !== "undefined" && BUILD ? BUILD.verzija : "lokalno");

  /* ======================= 1. PUT ZAHTJEVA ======================= */
  let putProzor = null, putTimer = null;

  function putKoraci(mjerenje) {
    const host = location.host || "localhost";
    const naRenderu = /onrender\.com$/.test(location.hostname);
    const lokalno = /^(localhost|127\.|\[::1\])/.test(location.hostname) || !location.hostname;
    const dns = lokalno
      ? `${host} je lokalna adresa: DNS nije potreban, zahtjev ide ravno na port računala.`
      : naRenderu
        ? `Resolver pita DNS za ${location.hostname} i dobiva IP adresu Renderovog rubnog poslužitelja.`
        : `Resolver pita DNS za ${location.hostname}. Registar .hr upućuje na Cloudflareove nameservere, a oni vraćaju ${/^www\./.test(location.hostname) ? "CNAME → josip-os.onrender.com → IP adresu Rendera" : "A zapis 216.24.57.1, IP adresu Rendera"}.`;
    return [
      { cvor: 0, smjer: 1, naslov: "1 · Preglednik", tekst: `Upisao si ${location.protocol}//${host}. Preglednik priprema HTTP GET zahtjev.` },
      { cvor: 1, smjer: 1, naslov: "2 · DNS", tekst: dns + " (DNS radi na portu 53.)" },
      { cvor: 2, smjer: 1, naslov: "3 · Cloud (Render, Frankfurt)", tekst: lokalno ? "Lokalno nema clouda: Docker Desktop prosljeđuje port računala u kontejner (-p 8080:8080)." : "TLS veza (HTTPS, port 443) završava na Renderu. Render prosljeđuje zahtjev na port 8080 kontejnera (varijabla PORT=8080)." },
      { cvor: 3, smjer: 1, naslov: "4 · Docker kontejner", tekst: `Kontejner iz slike josipv19/josip-os:${verzija()} radi kao neprivilegirani korisnik (UID 101), ne kao root.` },
      { cvor: 4, smjer: 1, naslov: "5 · nginx", tekst: "nginx traži datoteku (try_files), dodaje sigurnosna zaglavlja (X-Frame-Options, nosniff…) i komprimira odgovor (gzip)." },
      { cvor: 0, smjer: -1, naslov: "6 · Odgovor natrag", tekst: mjerenje
        ? `Stvarno izmjereno upravo sada: GET /health → ${mjerenje.status} ${mjerenje.tijelo.trim()} za ${mjerenje.ms} ms. Zaglavlja: X-Frame-Options=${mjerenje.xfo || "?"}, X-Content-Type-Options=${mjerenje.xcto || "?"}.`
        : "Odgovor 200 OK putuje istim putem natrag i preglednik iscrtava stranicu." }
    ];
  }

  async function izmjeri() {
    try {
      const t0 = performance.now();
      const r = await fetch("health?t=" + Date.now(), { cache: "no-store" });
      const tijelo = await r.text();
      return { status: r.status, tijelo, ms: Math.round(performance.now() - t0),
        xfo: r.headers.get("X-Frame-Options"), xcto: r.headers.get("X-Content-Type-Options") };
    } catch (e) { return null; }
  }

  async function put() {
    if (!putProzor) {
      putProzor = Okvir.prozor({
        id: "put",
        naslov: "🛰️ Put zahtjeva",
        pravila: "<p>Animacija prikazuje što se dogodi kad otvoriš ovu stranicu: od preglednika, preko DNS-a i cloud platforme, do Docker kontejnera i nginxa, pa natrag. Zadnji korak koristi stvarno mjerenje zahtjeva prema <code>/health</code>.</p>",
        naNovu: () => pokreniPut(),
        naZatvori: () => clearTimeout(putTimer)
      });
      putProzor.el.querySelector(".igra-nova").textContent = "ponovi";
      putProzor.tijelo.innerHTML = `
        <div class="put-staza">
          ${["💻|Preglednik", "📖|DNS", "☁️|Render", "🐳|Kontejner", "🟩|nginx"].map((c) => {
            const [i, n] = c.split("|");
            return `<div class="put-cvor"><span class="put-ikona">${i}</span><span>${n}</span></div>`;
          }).join("")}
          <div class="put-paket">📦</div>
        </div>
        <div class="put-opis"><h3></h3><p></p></div>`;
    }
    putProzor.otvori();
    pokreniPut();
  }

  async function pokreniPut() {
    clearTimeout(putTimer);
    const staza = putProzor.tijelo.querySelector(".put-staza");
    const cvorovi = [...staza.querySelectorAll(".put-cvor")];
    const paket = staza.querySelector(".put-paket");
    const opis = putProzor.tijelo.querySelector(".put-opis");
    putProzor.poruka("Mjerim stvarni zahtjev…");
    const mjerenje = await izmjeri();
    putProzor.poruka(mjerenje ? `Izmjereno: ${mjerenje.ms} ms do kontejnera i natrag.` : "Mjerenje nije uspjelo (pregled bez poslužitelja).");
    const koraci = putKoraci(mjerenje);
    let i = 0;
    const pomakni = (cvor) => {
      const r = staza.getBoundingClientRect(), c = cvorovi[cvor].getBoundingClientRect();
      paket.style.transform = `translate(${c.left - r.left + c.width / 2 - 14}px, ${c.top - r.top - 30}px)`;
    };
    (function korak() {
      if (!putProzor.otvorena()) return;
      const k = koraci[i];
      cvorovi.forEach((c, j) => c.classList.toggle("aktivan", j === k.cvor));
      cvorovi.forEach((c, j) => c.classList.toggle("prosao", k.smjer === 1 ? j < k.cvor : true));
      paket.textContent = k.smjer === 1 ? "📦" : "✅";
      pomakni(k.cvor);
      opis.querySelector("h3").textContent = k.naslov;
      opis.querySelector("p").textContent = k.tekst;
      Okvir.zvuk(k.smjer === 1 ? 520 + i * 80 : 1046, 0.08, "triangle", 0.04);
      i++;
      if (i < koraci.length) putTimer = setTimeout(korak, 2600);
    })();
  }

  /* ======================= 2. SLOJEVI SLIKE ======================= */
  // Stvarne instrukcije iz našeg Dockerfilea, od dna prema vrhu.
  // faza 1 (ne ulazi u konačnu sliku)
  const FAZA1 = [
    "FROM node:22-alpine AS minifikacija",
    "RUN npm install --global esbuild@0.24.2",
    "COPY web/ ./web/",
    "RUN find web … esbuild --minify   (smanjuje JS i CSS)"
  ];
  const SLOJEVI = [
    { ins: "FROM nginxinc/nginx-unprivileged:stable-alpine", opis: "bazna slika: Alpine Linux + nginx (više slojeva)", vrsta: "baza" },
    { ins: "ARG VERSION / ARG BUILD_DATE", opis: "varijable izgradnje", vrsta: "meta" },
    { ins: "LABEL org.opencontainers.image.*", opis: "OCI metapodaci (autor, opis, verzija)", vrsta: "meta" },
    { ins: "USER root", opis: "privremeno root za pripremu", vrsta: "meta" },
    { ins: "RUN rm default.conf … > build-info.json", opis: "briše zadane datoteke, generira build-info.json", vrsta: "sloj" },
    { ins: "COPY nginx/default.conf", opis: "naša nginx konfiguracija", vrsta: "sloj" },
    { ins: "COPY --from=minifikacija /src/web/", opis: "HTML + smanjeni JS i CSS iz faze 1", vrsta: "sloj" },
    { ins: "COPY README.md", opis: "dokumentacija unutar slike", vrsta: "sloj" },
    { ins: "USER 101", opis: "natrag na neprivilegiranog korisnika", vrsta: "meta" },
    { ins: "EXPOSE 8080", opis: "dokumentira port", vrsta: "meta" },
    { ins: "HEALTHCHECK … /health", opis: "provjera zdravlja svakih 30 s", vrsta: "meta" },
    { ins: 'CMD ["nginx","-g","daemon off;"]', opis: "naredba pri pokretanju", vrsta: "meta" }
  ];

  function slojevi() {
    const SIR = 50;
    const kutija = (s) => {
      const t = s.ins.length > SIR - 4 ? s.ins.slice(0, SIR - 5) + "…" : s.ins;
      const oznaka = s.vrsta === "baza" ? "▓" : s.vrsta === "sloj" ? "█" : "░";
      return `${oznaka} ${t.padEnd(SIR - 4)} ${oznaka}  ← ${s.opis}`;
    };
    const retci = [
      "  FAZA 1 · minifikacija (privremena, NE ulazi u konačnu sliku)",
      ...FAZA1.map((f) => "    ⋯ " + f),
      "                 │ COPY --from=minifikacija",
      "                 ▼",
      "  FAZA 2 · konačna slika",
      "  ┌" + "─".repeat(SIR - 2) + "┐   josipv19/josip-os:" + verzija()];
    [...SLOJEVI].reverse().forEach((s) => retci.push("  " + kutija(s)));
    retci.push("  └" + "─".repeat(SIR - 2) + "┘");
    retci.push("");
    retci.push("  █ sloj s datotekama (RUN, COPY)   ░ samo metapodaci, 0 B   ▓ bazna slika");
    retci.push("  Slojevi su samo za čitanje; kontejner dobiva tanki sloj za pisanje na vrhu.");
    retci.push("  Isto vidiš u Docker Desktopu: docker history josipv19/josip-os:" + verzija());
    ispisi("Gradim toranj slojeva od dna prema vrhu… 🧱", "zuto");
    crtajRetke(retci, "art", 90);
  }

  /* ======================= 3. RENDGEN KONTEJNERA ======================= */
  async function kontejner() {
    ispisi("Snimam kontejner… 🩻  [metapodaci izgradnje + stvarni zahtjev]", "zuto");
    const podaci = { Host: location.host || "(datoteka)", Protokol: location.protocol.replace(":", "") };
    try {
      const r = await fetch("build-info.json", { cache: "no-store" });
      const b = await r.json();
      Object.assign(podaci, { Slika: b.slika, Verzija: b.verzija, Izgradeno: b.izgradeno, OznakaIzgradnje: b.id });
    } catch (e) { podaci.Slika = "nije pokrenuto u Dockeru"; }
    const m = await izmjeri();
    if (m) {
      podaci.HttpProvjera = { Zahtjev: "GET /health", Rezultat: m.status === 200 ? "uspješna" : "neuspješna", Odgovor: `${m.status} ${m.tijelo.trim()}`, VrijemeMs: m.ms };
      podaci.SigurnosnaZaglavlja = { "X-Frame-Options": m.xfo, "X-Content-Type-Options": m.xcto };
    }
    podaci.Korisnik = "nginx (UID 101, nije root – prema Dockerfileu)";
    podaci.Port = "8080/tcp (EXPOSE u Dockerfileu)";
    podaci.Preglednik = { Jezik: navigator.language, Ekran: `${screen.width}x${screen.height}`, ProvedenoNaStranici: `${Math.round((Date.now() - POCETAK) / 1000)} s` };
    ispisi(JSON.stringify([podaci], null, 2));
    ispisi("Metapodaci izgradnje (build-info.json nastaje u Dockerfileu pri izgradnji slike) + stvarni HTTP zahtjev na /health i stvarna zaglavlja odgovora.\nNapomena: OznakaIzgradnje je ista za sve kontejnere iz iste slike; to nije Docker ID kontejnera, a HTTP provjera nije isto što i Dockerov interni HEALTHCHECK status.", "ok");
  }

  /* ======================= 4. KVIZ ======================= */
  const PITANJA = [
    { p: "Koja naredba prikazuje SVE kontejnere, i zaustavljene?", o: ["docker ps -a", "docker ps", "docker images", "docker ls"], obj: "Bez -a docker ps prikazuje samo pokrenute kontejnere." },
    { p: "Koliko upotrebljivih adresa za računala ima podmreža /26?", o: ["62", "64", "30", "126"], obj: "2^(32−26) = 64 adrese, minus mrežna i broadcast = 62." },
    { p: "Koja je mrežna adresa za 192.168.10.77/27?", o: ["192.168.10.64", "192.168.10.72", "192.168.10.96", "192.168.10.0"], obj: "Blok /27 ima 32 adrese: 64–95, pa je mrežna adresa .64." },
    { p: "Koji raspon NIJE privatan prema RFC 1918?", o: ["172.32.0.0/16", "10.0.0.0/8", "192.168.0.0/16", "172.20.0.0/16"], obj: "Privatni raspon je 172.16.0.0/12, tj. 172.16.x.x – 172.31.x.x. 172.32 je javna." },
    { p: "Na zadanoj (default) bridge mreži kontejneri se međusobno mogu dohvatiti…", o: ["samo po IP adresi", "po imenu kontejnera", "nikako", "samo preko hosta"], obj: "Ugrađeni DNS (127.0.0.11) postoji samo na korisničkim mrežama (docker network create)." },
    { p: "Što znači -p 8080:80 u naredbi docker run?", o: ["port 8080 računala vodi na port 80 kontejnera", "port 80 računala vodi na 8080 kontejnera", "kontejner dobiva 8080 MB memorije", "pokreće 80 replika"], obj: "Zapis je HOST:KONTEJNER." },
    { p: "Koja Dockerfile instrukcija se izvršava tijekom IZGRADNJE slike?", o: ["RUN", "CMD", "ENTRYPOINT", "EXPOSE"], obj: "RUN stvara novi sloj pri izgradnji; CMD se izvršava tek pri pokretanju kontejnera." },
    { p: "Koja instrukcija određuje naredbu koja se pokreće kad se pokrene kontejner?", o: ["CMD", "RUN", "COPY", "FROM"], obj: "CMD (ili ENTRYPOINT) je zadana naredba kontejnera." },
    { p: "Što se dogodi s podacima u imenovanom volumenu nakon docker rm kontejnera?", o: ["ostaju sačuvani", "brišu se", "zapišu se u sliku", "prebace se u /tmp"], obj: "Volumen živi neovisno o kontejneru; briše se tek s docker volume rm." },
    { p: "Kako glasi skraćeni zapis 2001:0db8:0000:0000:0000:0000:0000:0001 prema RFC 5952?", o: ["2001:db8::1", "2001:0db8::0001", "2001:db8:::1", "2001:db8:0::1"], obj: "Vodeće nule se brišu, a najdulji niz nula zamjenjuje se s ::." },
    { p: "Kojom naredbom servis 'web' u Docker Swarmu skaliraš na 5 replika?", o: ["docker service scale web=5", "docker scale web 5", "docker swarm scale web=5", "docker run --replicas 5 web"], obj: "Može i docker service update --replicas 5 web." },
    { p: "Koja naredba prikazuje podove u Kubernetesu?", o: ["kubectl get pods", "kubectl ps", "kubectl list pods", "kubectl show pods"], obj: "kubectl get <resurs>: pods, services, deployments…" },
    { p: "Na kojem portu radi DNS?", o: ["53", "80", "22", "443"], obj: "DNS koristi port 53 (UDP i TCP)." },
    { p: "Koja je broadcast adresa podmreže 10.0.5.42/24?", o: ["10.0.5.255", "10.0.5.0", "10.0.255.255", "10.0.5.254"], obj: "Kod /24 broadcast ima sve jedinice u zadnjem oktetu: .255." },
    { p: "Koju adresu ima ugrađeni Docker DNS na korisničkim mrežama?", o: ["127.0.0.11", "8.8.8.8", "172.17.0.1", "127.0.0.1"], obj: "Kontejneri na user-defined mreži imaju nameserver 127.0.0.11 u /etc/resolv.conf." },
    { p: "Što radi naredba docker compose up -d?", o: ["pokreće sve servise iz compose datoteke u pozadini", "briše sve kontejnere", "gradi samo jednu sliku", "objavljuje slike na Docker Hub"], obj: "-d (detached) znači pokretanje u pozadini." },
    { p: "Čemu služi HEALTHCHECK u Dockerfileu?", o: ["Docker periodično provjerava radi li aplikacija", "smanjuje veličinu slike", "otvara port prema van", "određuje baznu sliku"], obj: "Ova slika provjerava /health svakih 30 s; status vidiš u docker ps." },
    { p: "Zašto ova slika koristi port 8080, a ne 80?", o: ["jer nginx-unprivileged ne radi kao root i zato je konfiguriran za port 8080", "jer je 8080 brži", "jer Docker Hub zabranjuje port 80", "jer HTTPS radi na 8080"], obj: "Na Linuxu portovi ispod 1024 obično traže posebne ovlasti (root ili CAP_NET_BIND_SERVICE), pa neprivilegirana nginx slika prema dokumentaciji svog održavatelja sluša na 8080." }
  ];
  let kvizProzor = null, kvizStanje = null;

  function kviz() {
    if (!kvizProzor) {
      kvizProzor = Okvir.prozor({
        id: "kviz",
        naslov: "🎓 MMOS kviz",
        pravila: "<ul><li>10 nasumičnih pitanja iz vježbi 02–09 (Docker, mreže, podmreže, IPv6, swarm, Kubernetes).</li><li>Klikni odgovor ili pritisni tipku 1–4.</li><li>Nakon svakog odgovora vidiš objašnjenje. Najbolji rezultat se pamti.</li></ul>",
        naNovu: () => noviKviz(),
        naTipku: (e) => {
          const n = Number(e.key);
          if (n >= 1 && n <= 4) { const b = kvizProzor.tijelo.querySelectorAll(".kviz-odg")[n - 1]; if (b && !b.disabled) b.click(); return true; }
          if (e.key === "Enter") { const d = kvizProzor.tijelo.querySelector(".kviz-dalje"); if (d && !d.hidden) d.click(); return true; }
        }
      });
    }
    kvizProzor.otvori();
    noviKviz();
  }

  function noviKviz() {
    kvizStanje = { pitanja: izmijesaj(PITANJA).slice(0, 10), i: 0, bodovi: 0 };
    prikaziPitanje();
  }

  function prikaziPitanje() {
    const s = kvizStanje, t = kvizProzor.tijelo;
    kvizProzor.info(`pitanje ${Math.min(s.i + 1, 10)}/10 · bodovi ${s.bodovi} · rekord ${Okvir.rekord.citaj("kviz")}`);
    if (s.i >= s.pitanja.length) {
      if (s.bodovi > Okvir.rekord.citaj("kviz")) Okvir.rekord.pisi("kviz", s.bodovi);
      const ocjena = s.bodovi >= 9 ? "izvrstan (5) 🏆" : s.bodovi >= 8 ? "vrlo dobar (4)" : s.bodovi >= 6 ? "dobar (3)" : s.bodovi >= 5 ? "dovoljan (2)" : "nedovoljan (1), ponovi vježbe 😅";
      t.innerHTML = `<div class="kviz-kraj"><div class="kviz-rez">${s.bodovi}/10</div><p>Ocjena: <b>${ocjena}</b></p><button type="button" class="gumb kviz-ponovo">nova runda</button></div>`;
      t.querySelector(".kviz-ponovo").onclick = noviKviz;
      kvizProzor.poruka("");
      return;
    }
    const q = s.pitanja[s.i];
    const odgovori = izmijesaj(q.o.map((tekst, k) => ({ tekst, tocan: k === 0 })));
    t.innerHTML = `<div class="kviz"><p class="kviz-pitanje">${esc(q.p)}</p>
      ${odgovori.map((o, k) => `<button type="button" class="kviz-odg" data-t="${o.tocan ? 1 : 0}"><b>${k + 1}</b> ${esc(o.tekst)}</button>`).join("")}
      <p class="kviz-obj" hidden></p><button type="button" class="gumb kviz-dalje" hidden>dalje ▸</button></div>`;
    kvizProzor.poruka("");
    t.querySelectorAll(".kviz-odg").forEach((b) => (b.onclick = () => {
      const tocno = b.dataset.t === "1";
      t.querySelectorAll(".kviz-odg").forEach((x) => { x.disabled = true; if (x.dataset.t === "1") x.classList.add("tocno"); });
      if (!tocno) b.classList.add("krivo");
      if (tocno) s.bodovi++;
      Okvir.zvuk(tocno ? 880 : 180, tocno ? 0.12 : 0.25, tocno ? "triangle" : "sawtooth", 0.05);
      kvizProzor.poruka(tocno ? "Točno! ✔" : "Netočno ✘");
      const obj = t.querySelector(".kviz-obj"); obj.textContent = q.obj; obj.hidden = false;
      const d = t.querySelector(".kviz-dalje"); d.hidden = false; d.focus();
      d.onclick = () => { s.i++; prikaziPitanje(); };
      kvizProzor.info(`pitanje ${s.i + 1}/10 · bodovi ${s.bodovi} · rekord ${Okvir.rekord.citaj("kviz")}`);
    }));
  }

  /* ======================= 5. VRIJEME ======================= */
  const KOORDINATE = {
    zagreb: [45.815, 15.982, "Zagreb"], split: [43.508, 16.440, "Split"], dubrovnik: [42.650, 18.094, "Dubrovnik"],
    rijeka: [45.327, 14.442, "Rijeka"], pula: [44.867, 13.850, "Pula"], osijek: [45.555, 18.695, "Osijek"],
    zadar: [44.119, 15.231, "Zadar"], sibenik: [43.735, 15.890, "Šibenik"], varazdin: [46.304, 16.338, "Varaždin"],
    karlovac: [45.487, 15.548, "Karlovac"], vukovar: [45.351, 19.002, "Vukovar"], porec: [45.227, 13.595, "Poreč"],
    rovinj: [45.081, 13.639, "Rovinj"]
  };
  const kljuc = (s) => s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/đ/g, "d").trim();

  const IKONE = {
    vedro: ["    \\   /    ", "     .-.     ", "  ― (   ) ―  ", "     `-’     ", "    /   \\    "],
    djelomicno: ["   \\  /      ", " _ /\"\".-.    ", "   \\_(   ).  ", "   /(___(__) ", "             "],
    oblacno: ["             ", "     .--.    ", "  .-(    ).  ", " (___.__)__) ", "             "],
    magla: ["             ", " _ - _ - _ - ", "  _ - _ - _  ", " _ - _ - _ - ", "             "],
    kisa: ["     .-.     ", "    (   ).   ", "   (___(__)  ", "    ‚‘‚‘‚‘   ", "    ‚’‚’‚’   "],
    snijeg: ["     .-.     ", "    (   ).   ", "   (___(__)  ", "    *  *  *  ", "   *  *  *   "],
    grmljavina: ["     .-.     ", "    (   ).   ", "   (___(__)  ", "    ⚡‘‘⚡‘‘  ", "    ‚’‚’⚡’   "]
  };
  function opisKoda(k) {
    if (k === 0) return ["vedro", "vedro"];
    if (k <= 2) return ["djelomicno", "djelomično oblačno"];
    if (k === 3) return ["oblacno", "oblačno"];
    if (k === 45 || k === 48) return ["magla", "magla"];
    if (k >= 51 && k <= 57) return ["kisa", "rosulja"];
    if ((k >= 61 && k <= 67) || (k >= 80 && k <= 82)) return ["kisa", k >= 80 ? "pljuskovi" : "kiša"];
    if ((k >= 71 && k <= 77) || k === 85 || k === 86) return ["snijeg", "snijeg"];
    if (k >= 95) return ["grmljavina", "grmljavina"];
    return ["oblacno", "promjenjivo"];
  }

  async function vrijeme(arg) {
    const upit = (arg || "zagreb").trim();
    let mjesto = KOORDINATE[kljuc(upit)];
    ispisi(`Pitam meteorološki API za: ${upit}… 🌦️`, "zuto");
    try {
      if (!mjesto) {
        const g = await (await fetch(`https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(upit)}&count=1&language=hr`)).json();
        if (!g.results || !g.results.length) return ispisi(`vrijeme: mjesto "${upit}" nije pronađeno.`, "err");
        const r = g.results[0];
        mjesto = [r.latitude, r.longitude, `${r.name}${r.country ? ", " + r.country : ""}`];
      }
      const url = `https://api.open-meteo.com/v1/forecast?latitude=${mjesto[0]}&longitude=${mjesto[1]}` +
        "&current=temperature_2m,apparent_temperature,relative_humidity_2m,wind_speed_10m,weather_code&timezone=auto";
      const d = await (await fetch(url)).json();
      const c = d.current;
      const [ikona, opis] = opisKoda(c.weather_code);
      const info = [
        `${mjesto[2]}`,
        `${opis}`,
        `${c.temperature_2m} °C (osjet ${c.apparent_temperature} °C)`,
        `vlaga ${c.relative_humidity_2m} %`,
        `vjetar ${c.wind_speed_10m} km/h`
      ];
      ispisi(IKONE[ikona].map((r, i) => r + "  " + (info[i] || "")).join("\n"), "art");
      ispisi(`Izvor: Open-Meteo, mjerenje ${c.time.replace("T", " ")} (lokalno vrijeme mjesta)`, "ok");
      if (c.temperature_2m > 28) ispisi("Prevruće za rad. Preporuka: fjaka", "zuto");
    } catch (e) {
      ispisi("vrijeme: meteorološki servis trenutno nije dostupan.", "err");
    }
  }

  /* ======================= 6. KAVA ======================= */
  let kofein = 0;
  function kava() {
    const d = document.createElement("div");
    d.className = "art";
    document.querySelector("#izlaz").appendChild(d);
    const salica = ["   _________ ", "  |         |]", "  |  KAVA   | ", "   \\_______/  ", "  ‾‾‾‾‾‾‾‾‾‾‾ "];
    const para = [["    (  )  (   ", "     )  (  )  ", "    (  )  (   "], ["     )  (  )  ", "    (  )  (   ", "     )  (  )  "]];
    let f = 0, razina = 0;
    const t = setInterval(() => {
      f++; razina = Math.min(100, razina + 7);
      const sadrzaj = salica.slice();
      sadrzaj[2] = razina < 100 ? `  |${"▒".repeat(Math.round(razina / 12.5)).padEnd(9)}| ` : "  |  KAVA ☕ | ";
      d.textContent = [...para[f % 2], ...sadrzaj, `  kuham… ${razina}%`].join("\n");
      document.querySelector("#terminal").scrollTop = 1e9;
      if (razina >= 100) {
        clearInterval(t);
        kofein++;
        ispisi(kofein === 1 ? "Kava je gotova. Razina kofeina: dovoljna. (provjeri: neofetch)" : `Kava broj ${kofein}. Razina kofeina: ${kofein >= 4 ? "opasno visoka ⚠️" : "visoka"}.`, "ok");
      }
    }, 160);
  }
  const razinaKave = () => (kofein === 0 ? "nedovoljno" : kofein < 4 ? `dovoljno ☕×${kofein}` : `previše ☕×${kofein}`);

  /* ======================= 7. CJELOZASLONSKI EFEKTI ======================= */
  function overlay(klasa, html) {
    const el = document.createElement("div");
    el.className = "efekt " + klasa;
    el.innerHTML = html || "";
    document.body.appendChild(el);
    return el;
  }
  function zatvoriNa(el, gotovo) {
    const kraj = () => { removeEventListener("keydown", kraj, true); el.remove(); gotovo && gotovo(); const u = document.querySelector("#unos"); if (u) u.focus(); };
    setTimeout(() => { addEventListener("keydown", kraj, true); el.addEventListener("click", kraj); }, 300);
    return kraj;
  }

  // Matrix kiša znakova
  function matrix() {
    const el = overlay("matrix", '<canvas></canvas><p class="efekt-izlaz">bilo koja tipka ili klik za izlaz</p>');
    const c = el.querySelector("canvas"), ctx = c.getContext("2d");
    const vel = 16, znakovi = "アイウエオカキクケコサシスセソ01DOCKERJOSIPOS{}[]<>/*".split("");
    let stupci;
    const prilagodi = () => { c.width = innerWidth; c.height = innerHeight; stupci = Array.from({ length: Math.ceil(innerWidth / vel) }, () => Math.random() * -50); };
    prilagodi();
    let radi = true;
    (function crtaj() {
      if (!radi) return;
      ctx.fillStyle = "rgba(0,0,0,0.08)"; ctx.fillRect(0, 0, c.width, c.height);
      ctx.font = vel + "px monospace";
      stupci.forEach((y, i) => {
        ctx.fillStyle = Math.random() < 0.03 ? "#e8ffe8" : "#22ff66";
        ctx.fillText(znakovi[Math.floor(Math.random() * znakovi.length)], i * vel, y * vel);
        stupci[i] = y * vel > c.height && Math.random() > 0.975 ? 0 : y + 1;
      });
      setTimeout(() => requestAnimationFrame(crtaj), 40);
    })();
    zatvoriNa(el, () => { radi = false; ispisi("Probudio si se iz Matrixa. Plava ili crvena pilula? 💊", "ok"); });
  }

  // Lažno "hakiranje" (samo animacija teksta)
  async function hack() {
    const linije = [
      "Inicijaliziram mainframe… [OK]",
      "Zaobilazim firewall (port 8080)… [OK]",
      "Dekriptiram ključeve: ████████░░ 80%",
      "Dekriptiram ključeve: ██████████ 100%",
      "Pristupam bazi ocjena: moodle.uniri.hr/ocjene …",
      "Mijenjam ocjenu iz MMOS-a u 5 …",
      "ACCESS DENIED ⛔",
      "Profesor ima bolju lozinku od tebe.",
      "Pokušaj umjesto toga upisati: kviz 😉"
    ];
    for (let i = 0; i < 18; i++) {
      ispisi(Array.from({ length: 6 }, () => Math.random().toString(16).slice(2, 10)).join(" "), "hack");
      await cekaj(40);
    }
    for (const l of linije) {
      ispisi(l, l.startsWith("ACCESS") ? "err" : l.startsWith("Pokušaj") ? "ok" : "hack");
      await cekaj(l.startsWith("Dekriptiram") ? 500 : 380);
    }
  }

  // sudo rm -rf / → kernel panic i "ponovno pokretanje"
  function panika() {
    const el = overlay("panika", `<pre>
Kernel panic - not syncing: korisnik je pokušao obrisati korijenski direktorij (/)

CPU: 0 PID: 1 Comm: nginx Not tainted 6.6.0-josip-os
Call Trace:
 &lt;TASK&gt;
 rm_rf_root+0x1f/0x2a [ne_radi_to]
 sudo_bez_dozvole+0x42/0x88
 profesor_gleda+0x0/0x1
 &lt;/TASK&gt;

---[ end Kernel panic ]---

Ponovno pokretanje za <span id="panika-broj">5</span>…</pre>`);
    let n = 5;
    const t = setInterval(() => {
      n--;
      const b = el.querySelector("#panika-broj"); if (b) b.textContent = n;
      if (n <= 0) {
        clearInterval(t);
        el.remove();
        try { sessionStorage.removeItem("boot"); } catch (e) {}
        const boot = document.querySelector("#boot");
        boot.classList.remove("gotovo");
        document.querySelector("#boot-log").textContent = "";
        pokreniBoot();
        ispisi("Sustav je ponovno pokrenut. Ništa nije izgubljeno: slika je nepromjenjiva, a kontejner se uvijek pokreće iz istog stanja. 🐳", "ok");
      }
    }, 1000);
  }

  // Fjaka: dalmatinski način mirovanja
  function fjaka() {
    const el = overlay("fjaka", `<div class="fjaka-sadrzaj">
      <pre class="fjaka-art">
          \\  |  /
        --   ☀   --         ~ fjaka ~
          /  |  \\
                      🌴
    ~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~
      ~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~
    </pre>
      <p>Sustav je u stanju fjake. Procesi su usporeni, obaveze odgođene.</p>
      <p class="fjaka-sat"></p>
      <p class="efekt-izlaz">pritisni bilo koju tipku… ali polako</p></div>`);
    const sat = el.querySelector(".fjaka-sat");
    const t = setInterval(() => { sat.textContent = `U fjaki već ${Math.round((Date.now() - pocetak) / 1000)} s`; }, 1000);
    const pocetak = Date.now();
    zatvoriNa(el, () => { clearInterval(t); ispisi(`Izašao si iz fjake nakon ${Math.round((Date.now() - pocetak) / 1000)} s. Ajmo dalje. 🌊`, "ok"); });
  }

  /* ======================= 8. TEMA CRT ======================= */
  function temaCrt() {
    const ukljucena = document.body.classList.toggle("crt");
    try { localStorage.setItem("crt", ukljucena ? "1" : "0"); } catch (e) {}
    return ukljucena;
  }
  try { if (localStorage.getItem("crt") === "1") document.body.classList.add("crt"); } catch (e) {}

  /* ======================= 9. STARTX: RADNA POVRŠINA ======================= */
  let radna = null;
  function startx() {
    if (radna) return;
    radna = overlay("radna", `
      <div class="radna-ikone"></div>
      <div class="radna-prozori"></div>
      <div class="radna-izbornik" hidden></div>
      <div class="radna-traka">
        <button type="button" class="radna-start">◆ Start</button>
        <span class="radna-zadaci"></span>
        <span class="radna-sat"></span>
      </div>`);
    const ikone = [
      ["🖥️", "Terminal", () => { zatvori(); ispisi("Natrag u terminalu.", "ok"); }],
      ["👤", "O meni", () => prozor("O meni", `<p>${esc(typeof SADRZAJ !== "undefined" && SADRZAJ ? SADRZAJ.o_meni : "Josip Vibovec, student.")}</p>`)],
      ["📄", "README.md", async () => {
        const p = prozor("README.md", "<pre>učitavam…</pre>");
        try { p.querySelector("pre").textContent = await (await fetch("README.md")).text(); } catch (e) { p.querySelector("pre").textContent = "README.md nije dostupan."; }
      }],
      ["🎮", "Igre", () => prozor("Igre", gumbi(["pool", "tetris", "2048", "minolovac", "zmija"]))],
      ["🏛️", "Gradovi", () => prozor("Gradovi", gumbi(["grad zagreb", "grad split", "grad rijeka", "grad dubrovnik", "grad porec", "grad pula"]))],
      ["🎓", "Kviz", () => pokreni("kviz")],
      ["🛰️", "Put zahtjeva", () => pokreni("put")],
      ["🧱", "Slojevi slike", () => pokreni("slojevi")],
      ["🌦️", "Vrijeme", () => pokreni("vrijeme zagreb")],
      ["🗑️", "Kanta", () => prozor("Kanta za smeće", "<p>Kanta je prazna.</p><p>Kontejneri su efemerni: sve što se zapiše u kontejner nestaje s <code>docker rm</code>. Za trajne podatke koristi volumene. 🐳</p>")]
    ];
    const mjestoIkona = radna.querySelector(".radna-ikone");
    ikone.forEach(([ik, naziv, fn]) => {
      const b = document.createElement("button");
      b.type = "button"; b.className = "radna-ikona";
      b.innerHTML = `<span>${ik}</span>${esc(naziv)}`;
      b.addEventListener("dblclick", fn);
      b.addEventListener("keydown", (e) => { if (e.key === "Enter") fn(); });
      b.addEventListener("click", (e) => { if (e.detail === 0 || matchMedia("(pointer: coarse)").matches) fn(); });
      mjestoIkona.appendChild(b);
    });
    const izb = radna.querySelector(".radna-izbornik");
    izb.innerHTML = ikone.map((x, i) => `<button type="button" data-i="${i}">${x[0]} ${esc(x[1])}</button>`).join("") + '<hr><button type="button" data-odjava>⏻ Odjava (natrag u terminal)</button>';
    izb.addEventListener("click", (e) => {
      const b = e.target.closest("button"); if (!b) return;
      izb.hidden = true;
      if (b.hasAttribute("data-odjava")) return zatvori();
      ikone[Number(b.dataset.i)][2]();
    });
    radna.querySelector(".radna-start").onclick = () => (izb.hidden = !izb.hidden);
    const sat = radna.querySelector(".radna-sat");
    const otkucaj = () => (sat.textContent = new Date().toLocaleTimeString("hr-HR", { hour: "2-digit", minute: "2-digit" }));
    otkucaj();
    radna._sat = setInterval(otkucaj, 10000);
    radna._esc = (e) => { if (e.key === "Escape" && !document.querySelector(".igra-overlay.otvoren, #pool.otvoren")) zatvori(); };
    addEventListener("keydown", radna._esc);
    prozor("Dobrodošli", `<p>Ovo je <b>Josip OS</b> u grafičkom načinu (<code>startx</code>).</p><p>Dvoklik na ikonu otvara program, prozore možeš pomicati za naslovnu traku. <b>Esc</b> ili Start → Odjava vraća u terminal.</p>`, 150, 30);
  }

  function gumbi(naredbe) {
    return `<div class="radna-gumbi">${naredbe.map((n) => `<button type="button" data-n="${esc(n)}">${esc(n)}</button>`).join("")}</div>`;
  }
  function pokreni(naredba) { zatvori(); izvrsi(naredba); }
  function zatvori() {
    if (!radna) return;
    clearInterval(radna._sat);
    removeEventListener("keydown", radna._esc);
    radna.remove(); radna = null;
    const t = document.querySelector("#terminal-sekcija"); if (t) t.scrollIntoView({ block: "center" });
    const u = document.querySelector("#unos"); if (u) u.focus();
  }

  let zOsnova = 10, pomakProzora = 0;
  function prozor(naslov, html, x, y) {
    const mjesto = radna.querySelector(".radna-prozori");
    const p = document.createElement("div");
    p.className = "radni-prozor";
    pomakProzora = (pomakProzora + 30) % 180;
    p.style.left = (x ?? 160 + pomakProzora) + "px";
    p.style.top = (y ?? 60 + pomakProzora) + "px";
    p.style.zIndex = ++zOsnova;
    p.innerHTML = `<div class="radni-naslov"><span>${esc(naslov)}</span><button type="button" aria-label="Zatvori">✕</button></div><div class="radni-sadrzaj">${html}</div>`;
    mjesto.appendChild(p);
    const zadatak = document.createElement("button");
    zadatak.type = "button"; zadatak.textContent = naslov;
    radna.querySelector(".radna-zadaci").appendChild(zadatak);
    zadatak.onclick = () => (p.style.zIndex = ++zOsnova);
    p.querySelector(".radni-naslov button").onclick = () => { p.remove(); zadatak.remove(); };
    p.addEventListener("pointerdown", () => (p.style.zIndex = ++zOsnova));
    p.querySelectorAll("[data-n]").forEach((b) => (b.onclick = () => pokreni(b.dataset.n)));
    // povlačenje prozora za naslovnu traku
    const traka = p.querySelector(".radni-naslov");
    traka.addEventListener("pointerdown", (e) => {
      if (e.target.closest("button")) return;
      const sx = e.clientX - p.offsetLeft, sy = e.clientY - p.offsetTop;
      traka.setPointerCapture(e.pointerId);
      const mice = (ev) => {
        p.style.left = Math.max(0, Math.min(innerWidth - 80, ev.clientX - sx)) + "px";
        p.style.top = Math.max(0, Math.min(innerHeight - 80, ev.clientY - sy)) + "px";
      };
      const pusti = () => { traka.removeEventListener("pointermove", mice); traka.removeEventListener("pointerup", pusti); };
      traka.addEventListener("pointermove", mice);
      traka.addEventListener("pointerup", pusti);
    });
    return p;
  }

  /* ======================= 10. ODJAVA I GAŠENJE (exit) ======================= */
  function ugasi(ponovnoPokreni) {
    const linije = [
      "[  OK  ] Odjavljujem korisnika gost s pts/0",
      "[  OK  ] Spremam rekorde igara (localStorage)",
      "[  OK  ] Zaustavljam simulirani Docker i MMOS lab",
      "[  OK  ] Šaljem SIGQUIT nginx worker procesima (PID 29, 30)",
      "[  OK  ] Odmontiravam /usr/share/nginx/html",
      "[  OK  ] Kontejner josip-os: Exited (0)"
    ];
    const el = overlay("gasenje", '<pre class="gasenje-log"></pre><div class="gasenje-kraj" hidden></div>');
    const log = el.querySelector(".gasenje-log");
    let i = 0;
    (function sljedeca() {
      if (i < linije.length) { log.textContent += linije[i++] + "\n"; return setTimeout(sljedeca, 260); }
      if (ponovnoPokreni) return setTimeout(() => upali(el), 500);
      const kraj = el.querySelector(".gasenje-kraj");
      kraj.hidden = false;
      kraj.innerHTML = `<div class="gasenje-ikona">⏻</div><h2>Hvala na posjeti! 👋</h2>
        <p>Josip OS je ugašen. Kontejner čeka sljedećeg gosta.</p>
        <button type="button" class="gumb">▶ docker start josip-os</button>
        <p class="efekt-izlaz">ili pritisni bilo koju tipku</p>`;
      const start = () => { removeEventListener("keydown", tipka, true); upali(el); };
      const tipka = (e) => { e.preventDefault(); start(); };
      kraj.querySelector("button").onclick = start;
      setTimeout(() => addEventListener("keydown", tipka, true), 400);
    })();
  }
  function upali(el) {
    el.remove();
    try { sessionStorage.removeItem("boot"); } catch (e) {}
    document.querySelector("#boot").classList.remove("gotovo");
    document.querySelector("#boot-log").textContent = "";
    pokreniBoot();
    const izl = document.querySelector("#izlaz");
    if (izl) izl.innerHTML = "";
    ispisi("Josip OS je ponovno pokrenut (docker start josip-os). Dobrodošao natrag, gost! 🐳", "ok");
    const u = document.querySelector("#unos"); if (u) u.focus();
  }

  return { ugasi, put, slojevi, kontejner, kviz, vrijeme, kava, razinaKave, matrix, hack, panika, fjaka, temaCrt, startx, _PITANJA: PITANJA };
})();
