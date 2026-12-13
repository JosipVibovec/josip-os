/* =========================================================
   Josip OS – MMOS lab: jezgra
   Autor: Josip Vibovec · MMOS seminar 1
   Zajednički dio simulatora naredbi s vježbi MMOS 02–09:
   registar naredbi, rastavljanje naredbenog retka, ispis tablica,
   prompt (mijenja se kad si "unutar" kontejnera).
   ========================================================= */
"use strict";

const Lab = (() => {
  const naredbe = {};          // ime → funkcija(args, linija)
  let ispis = null;            // funkcija (tekst, klasa) iz app.js
  let unutar = null;
  let cijevAktivna = false;    // true dok se izlaz naredbe skuplja za cijev (ls tada piše jedno ime po retku)           // kontejner u koji smo ušli s "docker exec -it X bash"

  // rastavi redak na riječi, poštuj navodnike: echo "a b" > x → [echo, a b, >, x]
  function rastavi(linija) {
    const r = []; let cur = "", nav = null, ima = false;
    for (const z of linija) {
      if (nav) { if (z === nav) nav = null; else cur += z; ima = true; continue; }
      if (z === '"' || z === "'") { nav = z; ima = true; continue; }
      if (/\s/.test(z)) { if (ima) { r.push(cur); cur = ""; ima = false; } continue; }
      cur += z; ima = true;
    }
    if (ima) r.push(cur);
    return r;
  }

  // poravnata tablica kao u Docker CLI-ju
  function tablica(zaglavlje, redovi, razmak = 3) {
    const sir = zaglavlje.map((h, i) => Math.max(h.length, ...redovi.map((r) => String(r[i] ?? "").length)));
    const red = (r) => r.map((c, i) => (i === r.length - 1 ? String(c ?? "") : String(c ?? "").padEnd(sir[i] + razmak))).join("");
    return [red(zaglavlje), ...redovi.map(red)].join("\n");
  }

  const hex = (n) => Array.from({ length: n }, () => "0123456789abcdef"[Math.floor(Math.random() * 16)]).join("");

  function prije(ms) {
    const s = Math.floor((Date.now() - ms) / 1000);
    if (s < 60) return s <= 1 ? "1 second ago" : `${s} seconds ago`;
    const m = Math.floor(s / 60);
    if (m < 60) return m === 1 ? "About a minute ago" : `${m} minutes ago`;
    const h = Math.floor(m / 60);
    if (h < 24) return h === 1 ? "About an hour ago" : `${h} hours ago`;
    const d = Math.floor(h / 24);
    return d < 14 ? `${d} days ago` : `${Math.floor(d / 7)} weeks ago`;
  }

  function trajanje(ms) {
    const s = Math.floor((Date.now() - ms) / 1000);
    if (s < 60) return `${Math.max(s, 1)} seconds`;
    const m = Math.floor(s / 60);
    if (m < 60) return m === 1 ? "About a minute" : `${m} minutes`;
    const h = Math.floor(m / 60);
    return h === 1 ? "About an hour" : `${h} hours`;
  }

  function registriraj(imena, fn) { [].concat(imena).forEach((i) => (naredbe[i] = fn)); }

  /* ---- filteri za cijevi (|): rade nad recima teksta ---- */
  const filteri = {
    grep(r, a) {
      a = a.slice(); let poslije = 0, nocase = false, obrni = false, broji = false, brojevi = false;
      while (a[0] && a[0].startsWith("-") && a[0].length > 1) {
        const f = a.shift();
        if (f === "-A") { poslije = parseInt(a.shift(), 10) || 0; continue; }
        if (f.includes("i")) nocase = true; if (f.includes("v")) obrni = true;
        if (f.includes("c")) broji = true; if (f.includes("n")) brojevi = true;
      }
      let uz;
      try { uz = new RegExp((a[0] || "").replace(/\\\|/g, "|").replace(/\\/g, ""), nocase ? "i" : ""); } catch (e) { uz = /$^/; }
      let ostalo = 0; const izlaz = [];
      r.forEach((red, i) => {
        const pogodak = uz.test(red) !== obrni;
        if (pogodak) { ostalo = poslije; izlaz.push(brojevi ? `${i + 1}:${red}` : red); }
        else if (ostalo > 0) { ostalo--; izlaz.push(red); }
      });
      return broji ? [String(izlaz.length)] : izlaz;
    },
    head: (r, a) => r.slice(0, broj(a, 10)),
    tail: (r, a) => r.slice(-broj(a, 10)),
    wc(r, a) {
      const t = r.join("\n"), l = r.length, w = t.split(/\s+/).filter(Boolean).length, c = t.length + (l ? 1 : 0);
      if (a.includes("-l")) return [String(l)];
      if (a.includes("-w")) return [String(w)];
      if (a.includes("-c")) return [String(c)];
      return [`${String(l).padStart(7)}${String(w).padStart(8)}${String(c).padStart(8)}`];
    },
    sort(r, a) {
      const n = a.some((x) => /^-\w*n/.test(x)), rev = a.some((x) => /^-\w*r/.test(x));
      const s = r.slice().sort(n ? (x, y) => parseFloat(x) - parseFloat(y) : (x, y) => x.localeCompare(y, "hr"));
      return rev ? s.reverse() : s;
    },
    uniq(r, a) {
      const izlaz = [];
      r.forEach((red) => { const z = izlaz[izlaz.length - 1]; if (z && z.red === red) z.n++; else izlaz.push({ red, n: 1 }); });
      return izlaz.map((x) => (a.includes("-c") ? `${String(x.n).padStart(7)} ${x.red}` : x.red));
    },
    rev: (r) => r.map((red) => [...red].reverse().join("")),
    nl: (r) => r.map((red, i) => `${String(i + 1).padStart(6)}\t${red}`),
    tr(r, a) {
      if (a[0] === "a-z" && a[1] === "A-Z") return r.map((x) => x.toUpperCase());
      if (a[0] === "A-Z" && a[1] === "a-z") return r.map((x) => x.toLowerCase());
      if (a[0] && a[1] !== undefined) return r.map((x) => x.split(a[0]).join(a[1]));
      return r;
    }
  };
  // "-n 5", "-5" ili "-n5" → 5
  function broj(a, zadano) {
    for (let i = 0; i < a.length; i++) {
      if (a[i] === "-n") return parseInt(a[i + 1], 10) || zadano;
      const m = a[i].match(/^-n?(\d+)$/); if (m) return parseInt(m[1], 10);
    }
    return zadano;
  }

  // podijeli redak na dijelove cijevi (|) izvan navodnika
  function cijev(linija) {
    const d = []; let cur = "", nav = null;
    for (const z of linija) {
      if (nav) { if (z === nav) nav = null; cur += z; continue; }
      if (z === '"' || z === "'") { nav = z; cur += z; continue; }
      if (z === "|") { d.push(cur.trim()); cur = ""; continue; }
      cur += z;
    }
    d.push(cur.trim());
    return d;
  }

  // vraća true ako je lab obradio naredbu
  function izvrsi(linija, fnIspis) {
    ispis = fnIspis;
    // ulančavanje: mkdir -p ~/x && cd ~/x
    if (linija.includes(" && ")) {
      const dijelovi = linija.split(" && ").map((d) => d.trim());
      if (!unutar && !dijelovi.every((d) => naredbe[(rastavi(d)[0] || "").toLowerCase()])) return false;
      (async () => { for (const d of dijelovi) await izvrsiJedan(d); })();
      return true;
    }
    // cijevi: ls -l | grep html | wc -l
    const dijelovi = cijev(linija);
    if (dijelovi.length > 1 && dijelovi.every(Boolean)) {
      if (!unutar && !naredbe[(rastavi(dijelovi[0])[0] || "").toLowerCase()]) return false;
      const nepoznat = dijelovi.slice(1).map((d) => (rastavi(d)[0] || "").toLowerCase()).find((f) => !filteri[f]);
      if (nepoznat) { fnIspis(`${nepoznat}: nije podržan u cijevi. Filteri: ${Object.keys(filteri).join(", ")}`, "err"); return true; }
      (async () => {
        let skupljeno = [];
        ispis = (t) => skupljeno.push(...String(t).split("\n"));
        cijevAktivna = true;
        try { await izvrsiJedan(dijelovi[0]); } finally { ispis = fnIspis; cijevAktivna = false; }
        for (const d of dijelovi.slice(1)) { const r = rastavi(d); skupljeno = filteri[r[0].toLowerCase()](skupljeno, r.slice(1)); }
        if (skupljeno.length) fnIspis(skupljeno.join("\n"));
      })();
      return true;
    }
    return !!izvrsiJedan(linija);
  }

  function izvrsiJedan(linija) {
    // zamjena $(docker ps -aq), $(docker ps -q), $(docker images -q) kao na vježbi 04
    if (linija.includes("$(") && typeof LabDocker !== "undefined") {
      linija = linija.replace(/\$\((docker (?:ps -aq|ps -qa|ps -q|images -q))\)/g, (m) => LabDocker.zamjena(m).join(" "));
    }
    const rijeci = rastavi(linija);
    if (!rijeci.length) return false;
    if (unutar) return LabDocker.unutarKontejnera(unutar, rijeci, linija);
    const fn = naredbe[rijeci[0].toLowerCase()];
    if (!fn) return false;
    const r = fn(rijeci.slice(1), linija);
    return r && typeof r.then === "function" ? r.then(() => true) : true;
  }

  function prompt() {
    if (unutar) return `root@${unutar.id.slice(0, 12)}:${unutar.cwd || "/"}#`;
    return `gost@josip-os:${typeof LabLinux !== "undefined" ? LabLinux.cwdPrikaz() : "~"}$`;
  }

  function osvjeziPrompt() {
    const p = document.querySelector(".prompt");
    if (p) p.textContent = prompt();
  }

  return {
    registriraj, izvrsi, prompt, osvjeziPrompt, rastavi, tablica, hex, prije, trajanje,
    pisi: (t, k) => ispis && ispis(t, k),
    greska: (t) => ispis && ispis(t, "err"),
    ok: (t) => ispis && ispis(t, "ok"),
    zuto: (t) => ispis && ispis(t, "zuto"),
    udi: (k) => { unutar = k; osvjeziPrompt(); },
    izadi: () => { unutar = null; osvjeziPrompt(); },
    unutar: () => unutar,
    naredbe: () => Object.keys(naredbe),
    imaNaredbu: (n) => !!naredbe[n],
    uCijevi: () => cijevAktivna,
    filtriraj: (ime, retci, a) => filteri[ime](retci, a)
  };
})();
