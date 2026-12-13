/* =========================================================
   Josip OS – programski jezik "jski" (verzija 1.6.0)
   Autor: Josip Vibovec · MMOS seminar 1
   Mali izmišljeni jezik s hrvatskim ključnim riječima.
   Tumač (interpreter) u čistom JavaScriptu: leksička analiza →
   sintaksna analiza (stablo) → izvođenje, s ograničenjem koraka
   da beskonačna petlja ne zamrzne preglednik.

     neka x = 5                 varijabla
     ispiši "x je " + x         ispis
     ako x > 3 { … } inače { … }
     dok x > 0 { … }            petlja
     ponovi 3 puta { … }        petlja s brojem ponavljanja
     funkcija zbroj(a, b) { vrati a + b }
     # komentar
   Ugrađeno: slučajno(a,b), duljina(t), velika(t), mala(t),
   korijen(x), zaokruži(x), tekst(x), broj(t), sada()
   ========================================================= */
"use strict";

const Jski = (() => {
  const KLJUCNE = new Set(["neka", "ispiši", "ispisi", "ako", "inače", "inace", "dok", "ponovi", "puta", "funkcija", "vrati", "ili", "ne", "istina", "laž", "laz", "ništa", "nista",
    "nacrtaj", "vic", "uljepšaj", "uljepsaj", "kompliment"]);
  const MAX_KORAKA = 200000;

  class GreskaJ extends Error { constructor(poruka, redak) { super(poruka); this.redak = redak; } }

  /* ---------- 1. leksička analiza ---------- */
  function tokeni(kod) {
    const t = []; let i = 0, redak = 1;
    const slovo = (z) => /[A-Za-zČĆĐŠŽčćđšž_]/.test(z), znam = (z) => /[0-9]/.test(z);
    while (i < kod.length) {
      const z = kod[i];
      if (z === "\n" || z === ";") { t.push({ v: "NL", redak }); if (z === "\n") redak++; i++; continue; }
      if (/\s/.test(z)) { i++; continue; }
      if (z === "#") { while (i < kod.length && kod[i] !== "\n") i++; continue; }
      if (znam(z)) { let s = ""; while (i < kod.length && /[0-9.]/.test(kod[i])) s += kod[i++]; t.push({ v: "BROJ", x: parseFloat(s), redak }); continue; }
      if (z === '"' || z === "'") {
        const kraj = z; let s = ""; i++;
        while (i < kod.length && kod[i] !== kraj) { if (kod[i] === "\n") throw new GreskaJ("tekst nije zatvoren navodnikom", redak); s += kod[i++]; }
        if (i >= kod.length) throw new GreskaJ("tekst nije zatvoren navodnikom", redak);
        i++; t.push({ v: "TEKST", x: s, redak }); continue;
      }
      if (slovo(z)) {
        let s = ""; while (i < kod.length && (slovo(kod[i]) || znam(kod[i]))) s += kod[i++];
        t.push(KLJUCNE.has(s) ? { v: s.replace("ispisi", "ispiši").replace("inace", "inače").replace("laz", "laž").replace("nista", "ništa").replace("uljepsaj", "uljepšaj").replace("kompliment", "uljepšaj"), redak } : { v: "IME", x: s, redak });
        continue;
      }
      const dva = kod.slice(i, i + 2);
      if (["==", "!=", "<=", ">="].includes(dva)) { t.push({ v: dva, redak }); i += 2; continue; }
      if ("+-*/%^()<>{},=".includes(z)) { t.push({ v: z, redak }); i++; continue; }
      throw new GreskaJ(`neočekivan znak '${z}'`, redak);
    }
    t.push({ v: "KRAJ", redak });
    return t;
  }

  /* ---------- 2. sintaksna analiza (rekurzivni spust) ---------- */
  function parsiraj(kod) {
    const t = tokeni(kod); let p = 0;
    const vidi = () => t[p], uzmi = () => t[p++];
    const je = (v) => t[p].v === v;
    const ocekuj = (v, sto) => { if (!je(v)) throw new GreskaJ(`očekivao sam ${sto || "'" + v + "'"}, a našao '${opis(t[p])}'`, t[p].redak); return uzmi(); };
    const opis = (tk) => (tk.v === "NL" ? "kraj retka" : tk.v === "KRAJ" ? "kraj programa" : tk.x !== undefined ? tk.x : tk.v);
    const preskociNL = () => { while (je("NL")) p++; };

    function program() { const n = []; preskociNL(); while (!je("KRAJ")) { n.push(naredba()); preskociNL(); } return n; }
    function blok() {
      ocekuj("{"); const n = []; preskociNL();
      while (!je("}")) { if (je("KRAJ")) throw new GreskaJ("blok nije zatvoren s '}'", vidi().redak); n.push(naredba()); preskociNL(); }
      uzmi(); return n;
    }
    function naredba() {
      const tk = vidi();
      switch (tk.v) {
        case "neka": { uzmi(); const ime = ocekuj("IME", "ime varijable").x; ocekuj("=", "'=' nakon imena varijable"); return { tip: "neka", ime, izraz: izraz(), redak: tk.redak }; }
        case "ispiši": { uzmi(); const dijelovi = [izraz()]; while (je(",")) { uzmi(); dijelovi.push(izraz()); } return { tip: "ispis", dijelovi, redak: tk.redak }; }
        case "ako": {
          uzmi(); const uvjet = izraz(), da = blok(); let ne = null;
          const sacuvaj = p; preskociNL();
          if (je("inače")) { uzmi(); ne = je("ako") ? [naredba()] : blok(); } else p = sacuvaj;
          return { tip: "ako", uvjet, da, ne, redak: tk.redak };
        }
        case "dok": { uzmi(); return { tip: "dok", uvjet: izraz(), tijelo: blok(), redak: tk.redak }; }
        case "ponovi": { uzmi(); const n = izraz(); ocekuj("puta", "riječ 'puta' (npr. ponovi 3 puta { … })"); return { tip: "ponovi", n, tijelo: blok(), redak: tk.redak }; }
        case "funkcija": {
          uzmi(); const ime = ocekuj("IME", "ime funkcije").x; ocekuj("(");
          const param = []; if (!je(")")) { param.push(ocekuj("IME", "ime parametra").x); while (je(",")) { uzmi(); param.push(ocekuj("IME").x); } }
          ocekuj(")"); return { tip: "funkcija", ime, param, tijelo: blok(), redak: tk.redak };
        }
        case "vrati": { uzmi(); return { tip: "vrati", izraz: je("NL") || je("}") ? null : izraz(), redak: tk.redak }; }
        case "vic": uzmi(); return { tip: "vic", redak: tk.redak };
        case "uljepšaj": uzmi(); return { tip: "uljepšaj", redak: tk.redak };
        case "nacrtaj": {
          // nacrtaj srce · nacrtaj srce od "Josip" · nacrtaj natpis "Bok"
          uzmi();
          if (!je("IME")) throw new GreskaJ("što da nacrtam? npr. nacrtaj srce (popis: nacrtaj popis)", tk.redak);
          const sto = uzmi().x;
          let od = null;
          if (sto === "natpis") return { tip: "nacrtaj", sto, od: izraz(), redak: tk.redak };
          if (je("IME") && vidi().x === "od") { uzmi(); od = izraz(); }
          return { tip: "nacrtaj", sto, od, redak: tk.redak };
        }
        default: return { tip: "izraz", izraz: izraz(), redak: tk.redak };
      }
    }
    // prioriteti: ili < i < ne < usporedba < + - < * / % < ^ < unarni minus
    function izraz() { return ili(); }
    function ili() { let l = iOp(); while (je("ili")) { uzmi(); l = { tip: "bin", op: "ili", l, d: iOp() }; } return l; }
    function iOp() { let l = neOp(); while (je("IME") && vidi().x === "i") { uzmi(); l = { tip: "bin", op: "i", l, d: neOp() }; } return l; }
    function neOp() { if (je("ne")) { uzmi(); return { tip: "ne", x: neOp() }; } return usporedba(); }
    function usporedba() {
      let l = zbroj();
      while (["==", "!=", "<", ">", "<=", ">="].includes(vidi().v)) { const op = uzmi().v; l = { tip: "bin", op, l, d: zbroj() }; }
      return l;
    }
    function zbroj() { let l = umnozak(); while (je("+") || je("-")) { const op = uzmi().v; l = { tip: "bin", op, l, d: umnozak() }; } return l; }
    function umnozak() { let l = potencija(); while (je("*") || je("/") || je("%")) { const op = uzmi().v; l = { tip: "bin", op, l, d: potencija() }; } return l; }
    function potencija() { const l = unarni(); if (je("^")) { uzmi(); return { tip: "bin", op: "^", l, d: potencija() }; } return l; }
    function unarni() { if (je("-")) { uzmi(); return { tip: "minus", x: unarni() }; } return osnovno(); }
    function osnovno() {
      const tk = uzmi();
      if (tk.v === "BROJ" || tk.v === "TEKST") return { tip: "vrijednost", x: tk.x };
      if (tk.v === "istina") return { tip: "vrijednost", x: true };
      if (tk.v === "laž") return { tip: "vrijednost", x: false };
      if (tk.v === "ništa") return { tip: "vrijednost", x: null };
      if (tk.v === "(") { const e = izraz(); ocekuj(")"); return e; }
      if (tk.v === "IME") {
        if (je("(")) {
          uzmi(); const arg = [];
          if (!je(")")) { arg.push(izraz()); while (je(",")) { uzmi(); arg.push(izraz()); } }
          ocekuj(")"); return { tip: "poziv", ime: tk.x, arg, redak: tk.redak };
        }
        return { tip: "varijabla", ime: tk.x, redak: tk.redak };
      }
      throw new GreskaJ(`neočekivano '${opis(tk)}'`, tk.redak);
    }
    return program();
  }

  /* ---------- 3. izvođenje ---------- */
  const UGRADJENO = {
    "slučajno": (a, b) => Math.floor(Math.random() * (b - a + 1)) + a,
    slucajno: (a, b) => UGRADJENO["slučajno"](a, b),
    duljina: (t) => String(t).length,
    velika: (t) => String(t).toUpperCase(),
    mala: (t) => String(t).toLowerCase(),
    korijen: (x) => Math.sqrt(x),
    "zaokruži": (x, d = 0) => Math.round(x * 10 ** d) / 10 ** d,
    zaokruzi: (x, d) => UGRADJENO["zaokruži"](x, d),
    tekst: (x) => prikaz(x),
    broj: (t) => { const n = parseFloat(t); if (isNaN(n)) throw new Error(`'${t}' nije broj`); return n; },
    sada: () => new Date().toLocaleTimeString("hr-HR")
  };
  function prikaz(x) {
    if (x === true) return "istina";
    if (x === false) return "laž";
    if (x === null || x === undefined) return "ništa";
    if (typeof x === "number") return Number.isInteger(x) ? String(x) : String(Math.round(x * 1e6) / 1e6);
    if (typeof x === "object" && x.funkcija) return `<funkcija ${x.ime}>`;
    return String(x);
  }
  const istinito = (x) => !(x === false || x === null || x === 0 || x === "");

  class Povratak { constructor(v) { this.v = v; } }

  function napraviOkolinu(ispis) {
    return { globalne: new Map(), ispis, koraci: 0 };
  }

  function izvedi(naredbe, okolina, lokalne) {
    for (const n of naredbe) {
      if (++okolina.koraci > MAX_KORAKA) throw new GreskaJ(`prekinuto nakon ${MAX_KORAKA} koraka (beskonačna petlja?)`, n.redak);
      switch (n.tip) {
        case "neka": postavi(n.ime, vrijednost(n.izraz, okolina, lokalne, n.redak), okolina, lokalne); break;
        case "ispis": okolina.ispis(n.dijelovi.map((d) => prikaz(vrijednost(d, okolina, lokalne, n.redak))).join(" ")); break;
        case "ako":
          if (istinito(vrijednost(n.uvjet, okolina, lokalne, n.redak))) izvedi(n.da, okolina, lokalne);
          else if (n.ne) izvedi(n.ne, okolina, lokalne);
          break;
        case "dok":
          while (istinito(vrijednost(n.uvjet, okolina, lokalne, n.redak))) {
            if (++okolina.koraci > MAX_KORAKA) throw new GreskaJ(`prekinuto nakon ${MAX_KORAKA} koraka (beskonačna petlja?)`, n.redak);
            izvedi(n.tijelo, okolina, lokalne);
          }
          break;
        case "ponovi": {
          const k = vrijednost(n.n, okolina, lokalne, n.redak);
          if (typeof k !== "number" || k < 0) throw new GreskaJ("ponovi traži pozitivan broj", n.redak);
          for (let i = 0; i < Math.floor(k); i++) izvedi(n.tijelo, okolina, lokalne);
          break;
        }
        case "vic": okolina.ispis(nasumicno(VICEVI), "zuto"); break;
        case "uljepšaj": okolina.ispis(uljepsaj(), "ok"); break;
        case "nacrtaj": nacrtaj(n, okolina, lokalne); break;
        case "funkcija": postavi(n.ime, { funkcija: true, ime: n.ime, param: n.param, tijelo: n.tijelo }, okolina, lokalne); break;
        case "vrati":
          if (!lokalne) throw new GreskaJ("'vrati' se smije koristiti samo unutar funkcije", n.redak);
          throw new Povratak(n.izraz ? vrijednost(n.izraz, okolina, lokalne, n.redak) : null);
        case "izraz": {
          const v = vrijednost(n.izraz, okolina, lokalne, n.redak);
          if (okolina.repl && v !== undefined && v !== null) okolina.ispis("= " + prikaz(v), "zuto");
          break;
        }
      }
    }
  }

  function postavi(ime, v, okolina, lokalne) {
    if (lokalne && (lokalne.has(ime) || !okolina.globalne.has(ime))) lokalne.set(ime, v);
    else okolina.globalne.set(ime, v);
  }
  function dohvati(ime, okolina, lokalne, redak) {
    if (lokalne && lokalne.has(ime)) return lokalne.get(ime);
    if (okolina.globalne.has(ime)) return okolina.globalne.get(ime);
    throw new GreskaJ(`nepoznata varijabla '${ime}' (prvo je postavi: neka ${ime} = …)`, redak);
  }

  function vrijednost(e, ok, lok, redak) {
    switch (e.tip) {
      case "vrijednost": return e.x;
      case "varijabla": return dohvati(e.ime, ok, lok, e.redak || redak);
      case "minus": { const v = vrijednost(e.x, ok, lok, redak); if (typeof v !== "number") throw new GreskaJ("minus ide samo uz broj", redak); return -v; }
      case "ne": return !istinito(vrijednost(e.x, ok, lok, redak));
      case "bin": {
        if (e.op === "i") return istinito(vrijednost(e.l, ok, lok, redak)) && istinito(vrijednost(e.d, ok, lok, redak));
        if (e.op === "ili") return istinito(vrijednost(e.l, ok, lok, redak)) || istinito(vrijednost(e.d, ok, lok, redak));
        const a = vrijednost(e.l, ok, lok, redak), b = vrijednost(e.d, ok, lok, redak);
        switch (e.op) {
          case "+": return typeof a === "string" || typeof b === "string" ? prikaz(a) + prikaz(b) : brojevi(a, b, redak, "+") && a + b;
          case "-": brojevi(a, b, redak, "-"); return a - b;
          case "*":
            if (typeof a === "string" && typeof b === "number") return a.repeat(Math.max(0, b));
            brojevi(a, b, redak, "*"); return a * b;
          case "/": brojevi(a, b, redak, "/"); if (b === 0) throw new GreskaJ("dijeljenje s nulom", redak); return a / b;
          case "%": brojevi(a, b, redak, "%"); if (b === 0) throw new GreskaJ("dijeljenje s nulom", redak); return a % b;
          case "^": brojevi(a, b, redak, "^"); return a ** b;
          case "==": return a === b;
          case "!=": return a !== b;
          case "<": return a < b; case ">": return a > b; case "<=": return a <= b; case ">=": return a >= b;
        }
        break;
      }
      case "poziv": {
        const arg = e.arg.map((x) => vrijednost(x, ok, lok, redak));
        let f = null;
        try { f = dohvati(e.ime, ok, lok, e.redak); } catch (x) { /* možda je ugrađena */ }
        if (f && f.funkcija) {
          if (arg.length !== f.param.length) throw new GreskaJ(`funkcija ${f.ime} traži ${f.param.length} argument(a), dobila ${arg.length}`, e.redak);
          if (++ok.dubina > 200) throw new GreskaJ("preduboka rekurzija", e.redak);
          const lokalne = new Map(f.param.map((p, i) => [p, arg[i]]));
          try { izvedi(f.tijelo, ok, lokalne); } catch (x) { if (x instanceof Povratak) return x.v; throw x; } finally { ok.dubina--; }
          return null;
        }
        if (UGRADJENO[e.ime]) { try { return UGRADJENO[e.ime](...arg); } catch (x) { throw new GreskaJ(x.message, e.redak); } }
        throw new GreskaJ(`nepoznata funkcija '${e.ime}'`, e.redak);
      }
    }
  }
  function brojevi(a, b, redak, op) {
    if (typeof a !== "number" || typeof b !== "number") throw new GreskaJ(`operacija '${op}' traži brojeve (dobio: ${prikaz(a)}, ${prikaz(b)})`, redak);
    return true;
  }

  /* ---------- 4. crteži, vicevi i lijepe poruke ---------- */
  const nasumicno = (a) => a[Math.floor(Math.random() * a.length)];

  // oblici koji se mogu "popuniti" riječju: nacrtaj srce od "Josip"
  const OBLICI = {
    srce: ["  XXX   XXX  ", " XXXXX XXXXX ", "XXXXXXXXXXXXX", "XXXXXXXXXXXXX", " XXXXXXXXXXX ", "  XXXXXXXXX  ", "   XXXXXXX   ", "    XXXXX    ", "     XXX     ", "      X      "],
    jelka: ["      X      ", "     XXX     ", "    XXXXX    ", "   XXXXXXX   ", "    XXXXX    ", "   XXXXXXX   ", "  XXXXXXXXX  ", "   XXXXXXX   ", "  XXXXXXXXX  ", " XXXXXXXXXXX ", "XXXXXXXXXXXXX", "     XXX     ", "     XXX     "],
    zvijezda: ["      X      ", "     XXX     ", "    XXXXX    ", "XXXXXXXXXXXXX", " XXXXXXXXXXX ", "   XXXXXXX   ", "  XXXXXXXXX  ", " XXXX   XXXX ", "XX         XX"],
    romb: ["    X    ", "   XXX   ", "  XXXXX  ", " XXXXXXX ", "XXXXXXXXX", " XXXXXXX ", "  XXXXX  ", "   XXX   ", "    X    "],
    krug: ["   XXXXX   ", " XXXXXXXXX ", "XXXXXXXXXXX", "XXXXXXXXXXX", "XXXXXXXXXXX", " XXXXXXXXX ", "   XXXXX   "]
  };
  const ZADANA_ISPUNA = { srce: "♥", jelka: "*", zvijezda: "★", romb: "◆", krug: "●" };

  // gotovi crteži
  const CRTEZI = {
    kit: ["                    ##        .", "              ## ## ##       ==", "           ## ## ## ##      ===", "       /\"\"\"\"\"\"\"\"\"\"\"\"\"\"\"\"\"\"\"___/ ===", "  ~~~ {~~ ~~~~ ~~~ ~~~~ ~~ ~ /  ===- ~~~", "       \\______ o          __/", "         \\    \\        __/", "          \\____\\______/      Docker kit 🐳"],
    sunce: ["      \\   |   /      ", "    '.  \\ | /  .'    ", "  --- ( ☀ ☀ ) ---    ", "    .'  / | \\  '.    ", "      /   |   \\      ", "   Sunce za tebe! "],
    "mačka": ["   /\\_/\\  ", "  ( o.o ) ", "   > ^ <  ", "  /     \\ ", " (       )  mijau", "  \\__ __/  "],
    "kuća": ["       /\\        ", "      /  \\   ~   ", "     /    \\  ~   ", "    /______\\ |   ", "    | []  []|     ", "    |   __  |     ", "    |__|  |_|     "],
    brod: ["         |\\      ", "         | \\     ", "         |  \\    ", "         |___\\   ", "   \\--------------/", "~~~~\\____________/~~~~", "  ~~~ Jadran ~~~  "],
    kava: ["     ( (     ", "      ) )    ", "   ........  ", "   |      |] ", "   \\      /  ", "    `----'   ", "  Kava je spremna ☕"],
    robot: ["   [■_■]   ", "  /|___|\\  ", "   |   |   ", "  _|   |_  ", "  Bip bup, ja sam Josip OS robot 🤖"],
    raketa: ["     /\\     ", "    /  \\    ", "   | 🐳 |   ", "   |    |   ", "  /|    |\\  ", " /_|____|_\\ ", "    /\\/\\    ", "   ( ** )   ", "  docker push → oblak 🚀"],
    cvijet: ["    _ _    ", "  _{ ' }_  ", " { `.!.` } ", "  {_,_,_}  ", "     |     ", "   \\ | /   ", "    \\|/    ", "  ~~~~~~~  "],
    kontejner: ["  ___________________________ ", " |  |  |  |  |  |  |  |  |  |", " |  |  |  |  |  |  |  |  |  |", " |__|__|__|__|__|__|__|__|__|", "   josipv19/josip-os:latest "]
  };

  function nacrtaj(n, okolina, lokalne) {
    const sto = n.sto.toLowerCase();
    if (sto === "popis") {
      return okolina.ispis(`Oblici (mogu se ispuniti riječju): ${Object.keys(OBLICI).join(", ")}\n` +
        `Crteži: ${Object.keys(CRTEZI).join(", ")}\nVeliki natpis: nacrtaj natpis "Bok"\n` +
        `Primjer: nacrtaj srce od "Josip"`);
    }
    if (sto === "natpis") {
      const t = prikaz(vrijednost(n.od, okolina, lokalne, n.redak)).slice(0, 14);
      if (typeof Gradovi !== "undefined") return okolina.ispis(Gradovi.natpis(t).join("\n"), "art natpis");
      return okolina.ispis(t.toUpperCase(), "art");
    }
    if (OBLICI[sto]) {
      const rijec = n.od ? prikaz(vrijednost(n.od, okolina, lokalne, n.redak)).replace(/\s+/g, "") || "*" : ZADANA_ISPUNA[sto];
      let i = 0;
      const retci = OBLICI[sto].map((red) => [...red].map((z) => (z === "X" ? [...rijec][i++ % [...rijec].length] : " ")).join(""));
      return okolina.ispis(retci.join("\n"), "art");
    }
    if (CRTEZI[sto]) return okolina.ispis(CRTEZI[sto].join("\n"), "art");
    throw new GreskaJ(`ne znam nacrtati '${n.sto}'. Upiši: nacrtaj popis`, n.redak);
  }

  const VICEVI = [
    "Zašto programeri ne idu na plažu? Jer ih tamo čeka previše bugova… i nijedan breakpoint. 🏖️",
    "Koliko je programera potrebno da promijene žarulju? Nijedan, to je hardverski problem. 💡",
    "Docker kontejner ulazi u kafić. Konobar pita: „Što ćete?” Kontejner: „Isto što i jučer, molim. Nepromjenjiv sam.” ☕",
    "Moj kod radi i ne znam zašto. Moj kod ne radi i ne znam zašto. Dobrodošli u programiranje. 🤷",
    "Zašto je Linux pingvin uvijek miran? Jer ima root pristup svojim emocijama. 🐧",
    "— Mama, što je oblak? — To je samo tuđe računalo, sine. ☁️",
    "Kontejner kaže volumenu: „Bez tebe sam ništa. Čim me ugase, sve zaboravim.” 💾",
    "Zašto se mreža /30 osjeća usamljeno? Jer u njoj stanu samo dva računala. 🖧",
    "Dalmatinac je napisao najbrži program na svijetu: pokrene se tek kad prođe fjaka. 😴",
    "Kako se zove nginx koji ne radi kao root? Odgovoran odrasli proces. 🙂",
    "— Je li ti kod spreman za produkciju? — Radi na mom računalu. — Onda pakiraj računalo u kontejner. 🐳",
    "Zašto je ping otišao kod psihologa? Nitko mu nije odgovarao: Request timed out. 📡",
    "Tri najteže stvari u informatici: imenovanje varijabli i greška za jedan. 🔢",
    "Sistemski administrator ide spavati. Na noćnom ormariću dvije čaše: jedna puna vode za žeđ, jedna prazna ako ne bude žedan. 🥛"
  ];

  const PORUKE = [
    "Danas si napravio nešto što prije nisi znao. To se zove napredak. 🌱",
    "Svaki stručnjak je jednom bio početnik koji nije odustao. Ti si na dobrom putu. 💪",
    "Tvoj osmijeh ima bolji uptime od ovog poslužitelja. 😊",
    "Ako ti nešto ne ide iz prve, sjeti se: i Docker je imao verziju 0.1. 🐳",
    "Popij vodu, protegni se i budi ponosan na sebe. Zaslužio si. 💧",
    "Ti si kao dobar Dockerfile: jasan, uredan i uvijek se izgradiš iznova. 🧱",
    "Danas je odličan dan za naučiti nešto novo. A sutra još bolji za to pokazati. ☀️",
    "Netko negdje je danas sretan baš zbog tebe. 💛",
    "Greške su samo dokaz da pokušavaš. Bez njih nema ni pobjede. 🏆",
    "Bura prođe, sunce ostane. Tako i s teškim danima. 🌊",
    "Tvoja upornost je jača od bilo kojeg firewalla. 🔥",
    "Ako si stigao dovde u terminalu, već si pametniji od prosjeka. 😉"
  ];
  function uljepsaj() {
    const sat = new Date().getHours();
    const pozdrav = sat < 10 ? "Dobro jutro! ☕" : sat < 18 ? "Dobar dan! 🌤️" : "Dobra večer! 🌙";
    return `${pozdrav} ${nasumicno(PORUKE)}`;
  }

  /* ---------- 5. sučelje prema terminalu ---------- */
  function pokreni(kod, ispis, okolina) {
    const ok = okolina || napraviOkolinu(ispis);
    ok.ispis = ispis; ok.koraci = 0; ok.dubina = 0;
    try {
      izvedi(parsiraj(kod), ok, null);
      return true;
    } catch (x) {
      if (x instanceof GreskaJ) ispis(`Greška (redak ${x.redak}): ${x.message}`, "err");
      else if (x instanceof Povratak) ispis("Greška: 'vrati' izvan funkcije", "err");
      else ispis("Greška: " + x.message, "err");
      return false;
    }
  }

  const POMOC = `Sintaksa jezika jski – detaljno, za programere:

  neka x = 5                 sprema vrijednost u varijablu x (broj, "tekst", istina/laž)
  ispiši "x je", x           ispisuje vrijednosti na ekran (više njih odvoji zarezom)
  ako x > 3 { … }            izvodi blok samo ako je uvjet istinit
    inače ako … { … }        … ili provjerava sljedeći uvjet
    inače { … }              … ili izvodi ovaj blok ako ništa prije nije vrijedilo
  dok x > 0 { … }            ponavlja blok dok god vrijedi uvjet
  ponovi 3 puta { … }        ponavlja blok točno zadani broj puta
  funkcija zbroj(a, b) {     stvara vlastitu naredbu s parametrima
    vrati a + b              … i vraća rezultat
  }
  nacrtaj srce               crta oblik: srce, jelka, zvijezda, romb, krug
  nacrtaj srce od "Josip"    … oblik ispunjen tvojom riječju
  nacrtaj kit                gotovi crteži: kit, sunce, mačka, kuća, brod, kava,
                             robot, raketa, cvijet, kontejner (nacrtaj popis)
  nacrtaj natpis "Bok"       veliki natpis od blokova
  vic                        ispiše nasumični vic 😄
  uljepšaj                   poruka koja uljepša dan (isto: kompliment)
  # tekst                    komentar, ne izvodi se

Operatori:   + - * / % ^    == != < > <= >=    i  ili  ne
             "ab" * 3 → "ababab"    "x = " + 5 → "x = 5"
Ugrađeno:    slučajno(1,6)  duljina(t)  velika(t)  mala(t)  korijen(x)
             zaokruži(x, decimale)  tekst(x)  broj(t)  sada()

Programi:    ls (datoteke .jos)  →  jski dockerhub.jos
Izlaz:       čao 👋`;

  // kratki popis naredbi (upomoc / help)
  const UPOMOC = `Naredbe jezika jski 🇭🇷

  nacrtaj srce              nacrta oblik: srce, jelka, zvijezda, romb, krug
  nacrtaj srce od "Josip"   nacrta oblik od slova zadane riječi
  nacrtaj kit               nacrta gotov crtež (nacrtaj popis za sve crteže)
  nacrtaj natpis "Bok"      napiše riječ velikim slovima od blokova
  vic                       ispriča nasumični vic
  uljepšaj                  poruka koja uljepša dan (isto: kompliment)
  ispiši "Bok"              ispiše tekst ili račun, npr. ispiši 2 + 2
  neka ime = "Ana"          zapamti vrijednost pod imenom
  ponovi 3 puta { … }       ponovi naredbe u zagradama
  ako … { … } inače { … }   napravi nešto samo ako je uvjet istinit
  dok … { … }               ponavljaj dok vrijedi uvjet
  funkcija ime(x) { … }     napravi vlastitu naredbu
  sintaksa                  detaljna pravila jezika (operatori, ugrađene funkcije)
  upomoc                    ovaj popis (isto: help)
  čao                       izlaz iz jskija`;

  return { pokreni, napraviOkolinu, POMOC, UPOMOC, _parsiraj: parsiraj };
})();
