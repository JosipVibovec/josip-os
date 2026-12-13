# MMOS – 1. seminarski rad
## Josip OS: Dockerizirana osobna web stranica na cloud platformi

**Sveučilište u Rijeci** · Fakultet informatike i digitalnih tehnologija · studij Informatika  
**Kolegij:** Mrežni i mobilni operacijski sustavi (MMOS)  
**Student:** Josip Vibovec  
**Nastavnik:** Matija Burić  
Rijeka, prosinac 2026.

---

## Predane poveznice

| Što | Poveznica |
|---|---|
| 🐳 **Docker Hub slika** | [https://hub.docker.com/r/josipv19/josip-os](https://hub.docker.com/r/josipv19/josip-os) |
| 🌐 **Web stranica (domena)** | `josipvibovec.from.hr` – zatražena 13. 12. 2026., čeka odobrenje CARNET-a |
| ☁️ **Web stranica (aktivna adresa)** | [https://josip-os.onrender.com](https://josip-os.onrender.com) |
| 💻 **Izvorni kod (GitHub)** | [https://github.com/JosipVibovec/josip-os](https://github.com/JosipVibovec/josip-os) |

```powershell
docker pull josipv19/josip-os:1.8.3
```

## Ispunjenost zahtjeva

| Zahtjev (bodovi) | Što je napravljeno | Gdje |
|---|---|---|
| **Docker slika (3)** – Dockerfile s detaljnim komentarima, autor, opis slike | Komentirana svaka instrukcija; zaglavlje s imenom slike, autorom, kolegijem i opisom; OCI `LABEL`; višefazna izgradnja (esbuild), neprivilegirani korisnik, `HEALTHCHECK` | pogl. 5.3, 12 |
| **Web aplikacija (7)** – kreativna osobna landing stranica, najmanje 3 dokumenta | 5 HTML stranica (početna, o meni, terminal, projekti, kontakt) + 404; terminal s 100+ naredbi, 9 igara, kviz, vlastiti jezik jski, MMOS lab, ASCII gradovi | pogl. 4 (izrada korak po korak: 4.3), slike 1–3 |
| **Docker Hub (3)** – javno, best practice, detaljan opis | Javni repozitorij `josipv19/josip-os`, kratki opis, kategorija, README kao *Repository overview*, semantičke oznake `1.0.0`–`1.8.3` + `latest`, `amd64` + `arm64` | pogl. 7, slika 5 |
| **Implementacija u oblaku (5)** – cloud platforma, javna adresa, lako pamtljiva poveznica | Render (Frankfurt) pokreće sliku s Docker Huba: aktivna adresa `josip-os.onrender.com` (HTTPS); domena `josipvibovec.from.hr` je zatražena i čeka odobrenje | pogl. 8, 9, slika 6 |
| **Dokumentacija (7)** – README na Docker Hubu i u slici, korak po korak | README na Docker Hubu i u slici (`/README.md`); ovaj dokument: izrada aplikacije od praznog projekta (4.3) te svaki korak izgradnje i objave s naredbama (PowerShell) i slikama zaslona; razvoj po verzijama u zasebnom dodatku; izvorni kod i oba dokumenta javno na GitHubu | pogl. 1–12, Dodatak A |
| **Predaja** – datoteka s aktivnim poveznicama | `MMOS_Seminar1_Josip_Vibovec.pdf` / `.docx` | gore: *Predane poveznice* |

---

## Sadržaj

1. [Pregled rješenja](#1-pregled-rješenja)
2. [Preduvjeti](#2-preduvjeti)
3. [Struktura projekta](#3-struktura-projekta)
4. [Web aplikacija](#4-web-aplikacija) – uključuje **4.3. Izrada aplikacije korak po korak**
5. [Dockerfile](#5-dockerfile)
6. [Izgradnja i lokalno testiranje](#6-izgradnja-i-lokalno-testiranje)
7. [Objava na Docker Hubu](#7-objava-na-docker-hubu)
8. [Postavljanje na cloud platformu (Render)](#8-postavljanje-na-cloud-platformu-render)
9. [Domena from.hr](#9-domena-fromhr)
10. [Provjera cijelog rješenja](#10-provjera-cijelog-rješenja)
11. [Ažuriranje na novu verziju](#11-ažuriranje-na-novu-verziju)
12. [Razvoj i povijest verzija](#12-razvoj-i-povijest-verzija)
13. [Izvori](#13-izvori)

Dodatak A – dnevnik razvoja: zasebna datoteka `MMOS_Seminar1_Josip_Vibovec_Dodatak.pdf`

---

## 1. Pregled rješenja

```
računalo (Dockerfile, web/, nginx/)
   │  docker buildx build --push
   ▼
Docker Hub: josipv19/josip-os  (:1.8.3, :latest · amd64 + arm64)
   │  Render povlači sliku
   ▼
Render web servis (nginx :8080) → https://josip-os.onrender.com
   ▲
   │  DNS (Cloudflare CNAME) – nakon odobrenja domene
josipvibovec.from.hr (zatražena)
```

| Dio | Odabir | Razlog |
|---|---|---|
| Web poslužitelj | `nginxinc/nginx-unprivileged:stable-alpine` | mala slika, ne radi kao root |
| Aplikacija | HTML + CSS + JavaScript (bez okvira) | brzo učitavanje, nema ovisnosti |
| Registar | Docker Hub (javni repozitorij) | traženo zadatkom |
| Cloud | Render, besplatni plan, *Existing Image* | pokreće gotovu sliku s Docker Huba, daje HTTPS |
| Domena | `josipvibovec.from.hr` | besplatna osobna domena |

---

## 2. Preduvjeti

| Potrebno | Provjera |
|---|---|
| Uređivač teksta (npr. Visual Studio Code) i preglednik; Python 3 za lokalni pregled (nije obavezan) | `python --version` |
| Git za preuzimanje izvornog koda s GitHuba (nije obavezan, može i *Download ZIP*) | `git --version` |
| Windows + Docker Desktop (s `buildx`); naredbe u ovom radu su za **PowerShell** (terminal u Docker Desktopu) | `docker --version` i `docker buildx version` |
| Korisnički račun na [Docker Hubu](https://hub.docker.com/signup) | korisničko ime u ovom radu: `JosipV19` (u nazivima slika uvijek malim slovima: `josipv19`) |
| Korisnički račun na [Renderu](https://dashboard.render.com/register) | prijava je moguća GitHub ili Google računom |
| OIB i pristup e-pošti za [from.hr domenu](https://domene.hr/o-domenama/besplatna-from-hr-domena/) | samo za fizičke osobe, nekomercijalno |

> Za ponavljanje rada s drugim Docker Hub računom u tekstualnim datotekama projekta (Dockerfile, README.md, HTML, JS) zamijeni `josipv19` svojim korisničkim imenom. Slike, arhive i dokumente nemoj obrađivati naredbama za zamjenu teksta.

---

## 3. Struktura projekta

Cijeli izvorni kod javno je objavljen na GitHubu: [github.com/JosipVibovec/josip-os](https://github.com/JosipVibovec/josip-os). Preuzmi ga i prijeđi u mapu koja sadrži Dockerfile:

```powershell
git clone https://github.com/JosipVibovec/josip-os.git
Set-Location .\josip-os
Get-Item Dockerfile, README.md, LICENSE, nginx/default.conf, web/index.html   # provjera da su datoteke tu
```

Bez Gita: na stranici repozitorija odaberi **Code → Download ZIP**, raspakiraj arhivu i uđi u mapu `josip-os-main`.

```
josip-os/
├── Dockerfile              # upute za izgradnju slike (s komentarima)
├── .dockerignore           # što ne ulazi u kontekst izgradnje
├── README.md               # dokumentacija slike (Docker Hub + unutar slike)
├── LICENSE                 # MIT licenca
├── nginx/
│   └── default.conf        # nginx: port 8080, /health, 404, gzip, sigurnosna zaglavlja
└── web/
    ├── index.html          # početna: pregled svega što stranica nudi
    ├── o-meni.html         # o meni, činjenice i vještine
    ├── terminal.html       # terminal + šalabahter naredbi
    ├── projekti.html       # projekti, proces objave slike, igre
    ├── kontakt.html        # maskirani e-mail i obrazac za poruku
    ├── 404.html            # vlastita stranica greške
    ├── humans.txt          # podaci o autoru (čita ga i terminal)
    ├── robots.txt
    ├── favicon.svg
    ├── css/style.css       # izgled, tamna/svijetla tema, animacije
    ├── js/app.js           # terminal, canvas scena, zvuk, e-mail dekoder
    ├── js/pool.js          # igra 8 ball pool (naredba "pool")
    ├── js/gradovi.js       # ASCII znamenitosti gradova (naredba "grad")
    ├── js/zabava.js        # put, slojevi, kviz, startx, exit…
    ├── js/jski.js      # tumač jezika jski
    ├── js/igre/            # tetris, 2048, minolovac, zmija,
    │                       # cetiri, parovi, vjesala, pong
    ├── og.png              # slika za pregled poveznice
    ├── js/lab/             # MMOS lab (jezgra, mreza, linux, docker)
    └── data/sadrzaj.json   # sav osobni sadržaj stranice
```

Za izgradnju se kao kontekst koristi ta mapa (korijen repozitorija). Datoteke preuzete iz gotove slike nisu zamjena za izvorni kod, jer sadrže smanjeni JavaScript i CSS te generirane metapodatke.

---

## 4. Web aplikacija

Stranica je zamišljena kao **mali operacijski sustav u animiranoj sceni**. Spaja dva kolegija koja trenutno slušam: operacijske sustave i kontejnere (MMOS) te animaciju (RAN).

![Slika 1. Početna stranica: pregled svega što stranica nudi](slike/04_pocetna.jpg)

![Slika 2. Terminal na javnoj adresi: naredba jski, zatim nacrtaj srce od "MMOS"; ispod je šalabahter](slike/05_terminal_uzivo.jpg)

![Slika 3. Mobitel: hamburger izbornik i program na jeziku jski](slike/06_mobitel.jpg)

Stranica ima **pet dokumenata (stranica)** sa zajedničkom navigacijom; klik na logo **◆ Josip OS** uvijek vraća na početnu:

| Stranica | Sadržaj |
|---|---|
| `index.html` – početna | ime, potpis, kratak uvod i **pregled svega što stranica nudi** (kartice s poveznicama), multimedija |
| `o-meni.html` – o meni | tekst o meni, činjenice, vještine s animiranim trakama |
| `terminal.html` – terminal | interaktivni terminal i **šalabahter**: naredbe po kategorijama koje se pokreću klikom |
| `projekti.html` – projekti | projekti, proces objave (kod → Dockerfile → buildx → Docker Hub → Render → domena), igre s gumbom „igraj” |
| `kontakt.html` – kontakt | maskirani e-mail, poveznice, obrazac koji priprema e-mail u korisnikovom programu za poštu |

| Funkcionalnost | Gdje se nalazi |
|---|---|
| Boot zaslon (jednom po sesiji, može se preskočiti) | `js/app.js` → `pokreniBoot()` |
| Ime, rotirajući podnaslov i **potpis koji se sam ispisuje** (SVG animacija) | `index.html` → `.hero`, `css/style.css` → `@keyframes potpis` |
| Sadržaj (o meni, vještine, projekti, poveznice) učitan iz JSON-a | `data/sadrzaj.json` → `ucitajSadrzaj()` |
| **Terminal u pregledniku**: `help`, `whoami`, `projekti`, `vjestine`, `docker ps`, `cat humans.txt`, `neofetch`, `tema`, `igre`, `pool`, `tetris`, `2048`, `minolovac`, `zmija`, `grad`, `gradovi`, `terminal`, `font`, `povijest`, `clear` + povijest ↑↓ i Tab dovršavanje | `js/app.js` → objekt `naredbe` |
| **Igra 8 ball pool** 🎱: naredba `pool` otvara biljar za 2 igrača sa službenim WPA pravilima (razbijanje, otvoren stol, prvi dodir, rub, bijela u ruci, najava džepa za crnu 8), linija ciljanja, zvukovi | `js/pool.js` |
| **MMOS lab** (`vjezbe`): naredbe s vježbi 02–09 u terminalu – simulirani Docker sa stanjem, točni kalkulatori podmreža, mrežne i Linux naredbe | `js/lab/*.js` |
| **Igre** `tetris`, `2048`, `minolovac`, `zmija`: službena pravila, gumb „pravila”, rekordi u `localStorage` | `js/igre/*.js` |
| **`grad <ime>`**: znamenitost grada u ASCII umjetnosti (crta se redak po redak) + veliki natpis vlastitim blok-fontom, 13 gradova | `js/gradovi.js` |
| **`terminal mali/srednji/veliki/puni`**, **`font 12–22`**: veličina terminala i slova, pamti se | `js/app.js` → `postaviTerminal()` |
| **Animirana scena** na `<canvas>`: kontejneri plutaju po moru, miš stvara valove; gumb za pauzu | `js/app.js` → `scena` |
| **Zvuk pokretanja** generiran Web Audio API-jem (bez audio datoteka) | `js/app.js` → `#zvuk` |
| **Maskirani e-mail** (obrnut + Base64, otkriva se klikom) | `sadrzaj.json` → `email_maskiran` |
| Podnožje i `docker ps` prikazuju **stvarnu verziju slike** | `build-info.json` (generira ga Dockerfile) |
| Svijetla/tamna tema, `prefers-reduced-motion`, prilagodba mobitelu | `css/style.css` |
| Easter egg: Konami kod ↑↑↓↓←→←→BA | `js/app.js` |
| **`put`**: animacija puta HTTP zahtjeva (preglednik → DNS → Render → kontejner → nginx) sa stvarnim mjerenjem `/health` | `js/zabava.js` |
| **`slojevi`**: slojevi Docker slike iz Dockerfilea; **`kontejner`**: metapodaci izgradnje, HTTP provjera i zaglavlja odgovora | `js/zabava.js` |
| **`kviz`**: 10 nasumičnih pitanja iz vježbi 02–09, objašnjenja, ocjena, rekord | `js/zabava.js` |
| **`vrijeme <grad>`**: stvarna prognoza s Open-Meteo API-ja i ASCII ikona | `js/zabava.js` |
| **`startx`**: grafička radna površina (ikone, pomični prozori, Start izbornik, sat) | `js/zabava.js` |
| **`kava`**, **`fjaka`**, **`matrix`**, **`hack`**, **`tema crt`**, **`sudo rm -rf /`** (kernel panic + ponovno pokretanje) | `js/zabava.js`, `css/style.css` |
| **Jezik jski** (`jski`): vlastiti programski jezik s hrvatskim ključnim riječima, tumač, interaktivni način, primjeri `.jos` | `js/jski.js` |
| **Linux naredbe s cijevima** (`\|`): `head`, `tail`, `wc`, `sort`, `uniq`, `grep`, `nl`, `find`, `tree`, `cp`, `mv`, `ps`, `kill`, `cal`, `env`, `man`, `cowsay`, `fortune`, `sl`, `base64`, `sha256sum`… | `js/lab/jezgra.js`, `js/lab/linux.js` |
| **Igre** `cetiri`, `parovi`, `vjesala`, `pong` sa službenim pravilima | `js/igre/*.js` |
| **`exit`**: odjava, animirano gašenje i ponovno pokretanje | `js/zabava.js` |
| **Hamburger izbornik** na mobitelu, **Open Graph** pregled poveznice | `css/style.css`, `og.png` |
| Vlastita 404 stranica u stilu terminala | `404.html` |

### 4.1. Osobni sadržaj

Osnovni osobni sadržaj i podaci o projektima mijenjaju se u datoteci `web/data/sadrzaj.json`. HTML i JavaScript ostaju isti.

Maskirana e-mail adresa (na stranici: `jvibovec@uniri.hr`) generira se naredbom i upisuje u polje `email_maskiran`:

```powershell
$t = "ime.prezime@domena.hr"
[Convert]::ToBase64String([Text.Encoding]::UTF8.GetBytes(-join $t[($t.Length-1)..0]))
```

### 4.2. Lokalni pregled bez Dockera (nije obavezno)

```powershell
cd web; python -m http.server 8000      # otvori http://localhost:8000 (treba Python)
```

U tom načinu rada podnožje prikazuje „pokrenuto izvan Dockera”, jer `build-info.json` postoji samo u slici.

### 4.3. Izrada aplikacije korak po korak

Ovo poglavlje pokazuje kako je aplikacija napravljena, tako da je svatko može ponoviti ili napraviti svoju verziju. Prikazani su skraćeni isječci postojeće aplikacije (mapa `web/` u repozitoriju, izostavljeni dio označen je s `…`) i zasebno označeni **primjeri proširenja**. Primjeri proširenja (naredbe `pozdrav`, `kocka` i `datum`, igra Pismo-glava i crtež ribe) nisu uključeni u predanu aplikaciju. Služe kao vježba i isprobani su na kopiji stranice. MMOS lab i jezik jski opisani u 4.3.10 i 4.3.11 dio su aplikacije.

Aplikacija ne koristi okvire (React, Vue) ni alate za izgradnju. To su obične HTML, CSS i JavaScript datoteke koje preglednik izravno učitava. Smanjivanje datoteka (esbuild) radi tek Dockerfile, u prvoj fazi izgradnje (pogl. 5.3).

#### 4.3.1. Alati i prazan projekt

| Alat | Za što |
|---|---|
| uređivač teksta, npr. Visual Studio Code | pisanje HTML, CSS i JS datoteka |
| preglednik (Chrome, Edge, Firefox) | pregled stranice; **F12 → Console** pokazuje greške u JavaScriptu |
| Python 3 (nije obavezan) | jednostavan lokalni poslužitelj prije Dockera (pogl. 4.2) |

Za ponavljanje ovog rada dovoljno je preuzeti izvorni kod s GitHuba (pogl. 3). Tko radi svoju aplikaciju od nule, mape stvara u PowerShellu:

```powershell
New-Item -ItemType Directory -Force josip-os\web\css, josip-os\web\js\igre, josip-os\web\js\lab, josip-os\web\data, josip-os\nginx
Set-Location josip-os
```

Stranica se mora otvarati preko poslužitelja (`http://localhost:...`), a ne dvoklikom na datoteku. Preglednik naime ne dopušta `fetch()` iz lokalne datoteke, pa se `sadrzaj.json` ne bi učitao.

#### 4.3.2. Kostur stranice (HTML)

Svih pet stranica dijeli zajedničku strukturu: boot zaslon, zaglavlje s navigacijom, glavni dio i podnožje. Razlikuju se sadržajem (`<main>`), metapodacima (naslov, opis, Open Graph) i skriptama koje učitavaju. Novu stranicu najlakše je napraviti tako da se kopira postojeća (npr. `o-meni.html`) i promijene njezin naslov, opis i `<main>`.

Prikaz ispod je skraćen. Elementi `#boot`, `#boot-log` i `#boot-skip` moraju postojati, jer ih `app.js` koristi pri svakom učitavanju stranice:

```html
<!DOCTYPE html>
<html lang="hr">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">   <!-- prilagodba mobitelu -->
  <title>O meni · Josip OS</title>
  <meta name="description" content="Tko je Josip Vibovec: studij, interesi i vještine.">
  <meta property="og:image" content="https://josip-os.onrender.com/og.png"> <!-- pregled poveznice -->
  <link rel="icon" href="favicon.svg" type="image/svg+xml">
  <link rel="stylesheet" href="css/style.css">
</head>
<body data-stranica="o-meni">
  <canvas id="scena" aria-hidden="true"></canvas>          <!-- animirana pozadina (4.3.6) -->

  <div id="boot" role="status" aria-live="polite">          <!-- boot zaslon (obavezan za app.js) -->
    <pre id="boot-log"></pre>
    <button id="boot-skip" type="button">Preskoči ▸</button>
  </div>

  <header class="traka">
    <a class="logo" href="index.html">◆ Josip&nbsp;OS</a>   <!-- logo uvijek vodi na početnu -->
    <button id="hamburger" class="hamburger" type="button" aria-label="Izbornik"
            aria-expanded="false"><span></span><span></span><span></span></button>
    <nav id="glavni-izbornik">
      <a href="index.html">početna</a>
      <a href="o-meni.html">o_meni</a>
      <a href="terminal.html">terminal</a>
      <a href="projekti.html">projekti</a>
      <a href="kontakt.html">kontakt</a>
    </nav>
    <button id="tema" type="button" aria-label="Promijeni temu">◐</button>
  </header>

  <main>
    <section class="prozor">
      <div class="prozor-naslov"> o_meni.txt</div>
      <div class="prozor-tijelo">
        <p id="o-meni-tekst">Učitavam…</p>   <!-- tekst upisuje JavaScript iz JSON-a (4.3.4) -->
        <ul id="vjestine" class="vjestine"></ul>
      </div>
    </section>
  </main>

  <footer>
    <div id="kontejner-info">🐳 slika: učitavam podatke o izgradnji…</div>   <!-- 4.3.12 -->
  </footer>

  <script src="js/app.js" defer></script>
</body>
</html>
```

Svaki izgled koji podsjeća na prozor operacijskog sustava (naslovna traka s tri točkice, tijelo prozora) dobiva se istim klasama: `prozor`, `prozor-naslov` i `prozor-tijelo`.

Skripte se učitavaju s `defer`, pa se izvode tek kad je HTML učitan i to redom kojim su navedene. Na stranici `terminal.html` zato najprije dolaze moduli (igre, lab, jezik), a **`app.js` je uvijek zadnji**, jer koristi objekte koje su moduli stvorili:

```html
<script src="js/igre/okvir.js" defer></script>   <!-- zajednički prozor za igre -->
<script src="js/igre/tetris.js" defer></script>
…
<script src="js/lab/jezgra.js" defer></script>   <!-- MMOS lab: jezgra pa naredbe -->
<script src="js/lab/linux.js" defer></script>
<script src="js/zabava.js" defer></script>
<script src="js/jski.js" defer></script>
<script src="js/app.js" defer></script>          <!-- uvijek zadnji -->
```

#### 4.3.3. Izgled (CSS): teme i mobitel

Sve boje definirane su jednom, kao **CSS varijable**. Svijetla tema samo promijeni vrijednosti tih varijabli, a ostatak stila ostaje isti (`css/style.css`):

```css
:root {
  --pozadina: #0b1020;  --tekst: #dfe6ff;  --naglasak: #5ee6c4;  --rub: #27345c;  …
}
body.svijetla {                 /* gumb ◐ ili naredba "tema" dodaju klasu "svijetla" */
  --pozadina: #f3efe6;  --tekst: #1f2333;  --naglasak: #0f8f74;  --rub: #d8cfbd;  …
}
body { background: var(--pozadina); color: var(--tekst); }
```

Na užem zaslonu (mobitel) navigacija se sakrije, a umjesto nje se prikazuje gumb s tri crtice (hamburger). Klik na njega dodaje klasu `izbornik-otvoren`, koja izbornik prikaže:

```css
@media (max-width: 700px) {
  .hamburger { display: flex; }
  .traka nav { display: none; flex-direction: column; flex-basis: 100%; }
  .traka.izbornik-otvoren nav { display: flex; }
}
```

```javascript
// js/app.js
hamburger?.addEventListener("click", () => {
  const otvoren = document.querySelector(".traka").classList.toggle("izbornik-otvoren");
  hamburger.setAttribute("aria-expanded", otvoren);       // za čitače zaslona
});
```

Odabrana tema pamti se u pregledniku (`localStorage`), pa ostaje ista i nakon ponovnog otvaranja stranice:

```javascript
function prebaciTemu() {
  document.body.classList.toggle("svijetla");
  try { localStorage.setItem("tema", document.body.classList.contains("svijetla") ? "svijetla" : "tamna"); } catch (e) {}
}
```

`try … catch` je tu zato što neki preglednici (npr. privatni način) zabranjuju `localStorage`. Stranica tada i dalje radi, samo bez pamćenja.

#### 4.3.4. Osobni sadržaj iz JSON-a

Tekst o meni, vještine, projekti i poveznice nisu upisani u HTML, nego u datoteku `data/sadrzaj.json`. Tko želi ovakvu stranicu za sebe, mijenja samo tu datoteku (pogl. 4.1):

```javascript
{
  "ime": "Josip Vibovec",
  "uloge": ["student · kontejnerizator · animator scena", "docker run josip ✓"],
  "o_meni": "Bok! Ja sam Josip, student koji …",
  "cinjenice": ["studiram i učim kako stvari rade ispod haube", "…"],
  "vjestine": [ { "naziv": "Docker i kontejneri", "razina": 75 }, … ],      // razina = širina trake u %
  "projekti": [ { "ikona": "🐳", "naziv": "Josip OS", "opis": "…", "oznake": ["Docker", "nginx", "JavaScript"], "poveznica": "terminal.html" }, … ],
  "poveznice": [ { "naziv": "Docker Hub", "url": "https://hub.docker.com/r/josipv19/josip-os" }, … ],
  "email_maskiran": "…"                                                      // vidi 4.1
}
```

(Komentari s `//` ovdje služe samo kao objašnjenje. U stvarnoj JSON datoteci komentari nisu dopušteni.)

JavaScript učita datoteku i upiše podatke u elemente stranice. Funkcija `postavi` piše samo u elemente koji postoje na trenutnoj stranici, pa isti kod radi na svih pet stranica:

```javascript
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
  …
}

function postavi(sel, sadrzaj, kaoTekst) {
  const el = $(sel);
  if (!el) return;                       // element ne postoji na ovoj stranici
  if (kaoTekst) el.textContent = sadrzaj; else el.innerHTML = sadrzaj;
}

// esc(): znakove < > & " ' pretvara u HTML entitete, pa tekst iz JSON-a
// ne može ubaciti HTML ni skriptu u stranicu (zaštita od XSS-a)
function esc(s) {
  return String(s).replace(/[&<>"']/g, (z) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[z]));
}
```

#### 4.3.5. Pokretanje stranice (`app.js`)

`app.js` je zajednički za sve stranice. Na kraju datoteke pokreće dijelove stranice ovim redom:

```javascript
scena.start();        // animirana pozadina (4.3.6)
pokreniBoot();        // boot zaslon, jednom po posjetu (sessionStorage)
ucitajSadrzaj();      // osobni sadržaj iz JSON-a (4.3.4)
ucitajBuildInfo();    // verzija slike u podnožju (4.3.12)
```

Elementi se traže kratkom funkcijom `$`, a operator `?.` znači „samo ako element postoji“:

```javascript
const $ = (s) => document.querySelector(s);
$("#tema")?.addEventListener("click", prebaciTemu);   // na stranici bez gumba ne radi ništa
```

#### 4.3.6. Animirana scena (`<canvas>`)

Pozadina je jedan `<canvas>` preko cijelog zaslona. Na njemu se oko 60 puta u sekundi (`requestAnimationFrame`) iscrtavaju kontejneri koji plutaju. Svaki kontejner je objekt s položajem, veličinom, brzinom i bojom:

```javascript
kontejneri = Array.from({ length: Math.round(innerWidth / 70) }, () => ({
  x: Math.random() * w,  y: Math.random() * h,
  s: (14 + Math.random() * 26) * devicePixelRatio,     // veličina
  v: (0.15 + Math.random() * 0.4) * devicePixelRatio,  // brzina
  faza: Math.random() * Math.PI * 2,                   // da se ne ljuljaju svi jednako
  boja: boje[Math.floor(Math.random() * boje.length)]
}));

function crtaj() {
  if (!pauza) {
    t++;
    ctx.clearRect(0, 0, w, h);
    …   // more, kontejneri (sin(t) daje ljuljanje), valovi od miša
  }
  requestAnimationFrame(crtaj);   // sljedeća sličica
}
```

Pomicanje miša dodaje val (krug koji raste i blijedi). Ako korisnik u sustavu ima uključeno smanjenje animacija (`prefers-reduced-motion`), boot zaslon se preskače.

#### 4.3.7. Terminal

Terminal u HTML-u ima samo dva dijela: element za ispis i obrazac s jednim poljem za unos (`terminal.html`):

```html
<div id="terminal" class="prozor-tijelo terminal">
  <div id="izlaz" aria-live="polite"></div>
  <form id="unos-forma" autocomplete="off">
    <label for="unos" class="prompt">gost@josip-os:~$</label>
    <input id="unos" type="text" spellcheck="false" autocapitalize="off">
  </form>
</div>
```

Rad terminala svodi se na tri funkcije u `app.js`:

1. **`ispisi(tekst, klasa)`** dodaje redak u `#izlaz`. Klasa određuje boju: `ok` je zelena, `err` crvena, a `zuto` žuta.
2. Kad korisnik pritisne Enter, obrazac poziva **`izvrsi(unos)`**:

   ```javascript
   $("#unos-forma")?.addEventListener("submit", (e) => {
     e.preventDefault();          // obrazac ne smije ponovno učitati stranicu
     izvrsi(unos.value);
     unos.value = "";
   });
   ```

3. **`izvrsi`** očisti razmake, spremi naredbu u povijest i potraži tko je obrađuje:

   ```javascript
   function izvrsi(cmd) {
     const c = cmd.trim().replace(/\s+/g, " ");
     ispisi(`${trenutniPrompt()} ${c}`, "cmd");         // ponovi naredbu na ekranu
     if (!c) return;
     povijest.push(c);  indeksPovijesti = povijest.length;
     if (nacin) return nacin.izvrsi(c);                  // npr. unutar jezika jski
     …
     if (naredbe[c]) return naredbe[c]();                // 1) naredba bez argumenata
     const [prva, ...ostalo] = c.split(" ");
     if (naredbeSArgumentima[prva.toLowerCase()])        // 2) naredba s argumentima
       return naredbeSArgumentima[prva.toLowerCase()](ostalo.join(" "));
     if (typeof Lab !== "undefined" && Lab.izvrsi(c, ispisi)) return;   // 3) MMOS lab (4.3.10)
     …
     ispisi(`${c.split(" ")[0]}: naredba nije pronađena. Upiši "help".`, "err");
   }
   ```

Naredbe su obični objekti u kojima je ključ ime naredbe, a vrijednost funkcija koja se izvodi:

```javascript
const naredbe = {
  help:   () => ispisi(`Dostupne naredbe: …`),
  whoami: () => ispisi("gost", "ok"),
  …
};
```

Strelice ↑ i ↓ prolaze kroz `povijest`, a tipka Tab dovršava naziv prema popisu svih ključeva u objektima naredbi.

#### 4.3.8. Primjer: dodavanje vlastite naredbe

**Naredba bez argumenata** (`pozdrav`) dodaje se u tri koraka:

1. U `js/app.js`, u objekt `naredbe`, dodaj redak:

   ```javascript
   pozdrav: () => ispisi("Bok! Dobrodošao u moj sustav. 👋", "ok"),
   ```

2. U tekst naredbe `help` dodaj redak s opisom, npr. `pozdrav         kratak pozdrav`.
3. Po želji dodaj gumb u šalabahter u `terminal.html`. Klik na gumb pokreće naredbu, a s drugih stranica otvara `terminal.html?naredba=pozdrav`:

   ```html
   <button type="button" class="cip" data-naredba="pozdrav">pozdrav</button>
   ```

**Naredba s argumentom** (`kocka 20`) ide u objekt `naredbeSArgumentima`. Funkcija dobiva sve što je upisano iza imena naredbe:

```javascript
kocka: (arg) => {
  const n = parseInt(arg, 10) || 6;                        // bez broja: obična kocka
  if (n < 2 || n > 100) return ispisi("Upotreba: kocka <2-100>   npr. kocka 20", "err");
  ispisi(`🎲 Kocka s ${n} strana: palo je ${1 + Math.floor(Math.random() * n)}.`, "ok");
},
```

Provjera: osvježi stranicu (Ctrl + F5) i upiši `pozdrav`, `kocka 20` i `kocka 1`. Zadnja naredba mora ispisati uputu za upotrebu.

#### 4.3.9. Igre: zajednički prozor i primjer nove igre

Osam mini igara (Tetris, 2048, Minolovac, Zmija, Četiri u nizu, Parovi, Vješala, Pong) koristi zajednički prozor iz datoteke `js/igre/okvir.js`. Biljar ima zasebnu izvedbu u `js/pool.js`, jer crta stol i fiziku kugli na vlastitom `<canvas>` elementu. Prozor sam stvara naslovnu traku, gumbe **pravila**, **nova igra** i **✕**, zatvaranje tipkom Esc, zvuk i pamćenje rekorda. Igra sama crta samo svoj sadržaj u `p.tijelo`.

| `Okvir.prozor({...})` prima | Značenje |
|---|---|
| `id`, `naslov` | oznaka prozora i tekst u naslovnoj traci |
| `pravila` | HTML s pravilima (prikazuje gumb „pravila”) |
| `naNovu` | funkcija koja se pozove na gumb „nova igra” |
| `naTipku(e)` | obrada tipkovnice; ako vrati `true`, tipka se ne prosljeđuje stranici |

| Vraća objekt `p` | Značenje |
|---|---|
| `p.tijelo` | element u koji igra crta |
| `p.otvori()`, `p.zatvori()` | prikaži ili sakrij prozor |
| `p.poruka(t)`, `p.info(t)` | poruka ispod igre i podatak u naslovnoj traci |

Uz to su dostupni `Okvir.zvuk(frekvencija)` (kratki ton preko Web Audio API-ja) i `Okvir.rekord.citaj(ime)` / `Okvir.rekord.pisi(ime, broj)`.

Primjer cijele nove igre, **Pismo-glava**, spremljen u `js/igre/pismoglava.js`:

```javascript
"use strict";

const PismoGlava = (() => {
  let p, bodovi = 0;

  function baci(izbor) {
    const palo = Math.random() < 0.5 ? "pismo" : "glava";
    if (palo === izbor) { bodovi++; Okvir.zvuk(700); } else { Okvir.zvuk(160); }
    if (bodovi > Okvir.rekord.citaj("pismoglava")) Okvir.rekord.pisi("pismoglava", bodovi);
    p.poruka(`Palo je: ${palo}. ${palo === izbor ? "Pogodak!" : "Promašaj."}`);
    p.info(`bodovi: ${bodovi} · rekord: ${Okvir.rekord.citaj("pismoglava")}`);
  }

  function nova() {
    bodovi = 0;
    p.poruka("Odaberi pismo ili glavu (klik ili tipke P i G).");
    p.info(`bodovi: 0 · rekord: ${Okvir.rekord.citaj("pismoglava")}`);
  }

  function otvori() {
    if (!p) {                                   // prozor se stvara samo prvi put
      p = Okvir.prozor({
        id: "pismoglava", naslov: "🪙 Pismo-glava",
        pravila: "<ul><li>Pogodi na koju će stranu pasti novčić.</li><li>Svaki pogodak donosi bod.</li></ul>",
        naNovu: nova,
        naTipku: (e) => {
          const k = e.key.toLowerCase();
          if (k === "p" || k === "g") { baci(k === "p" ? "pismo" : "glava"); return true; }
        }
      });
      p.tijelo.innerHTML =
        '<button type="button" class="gumb" data-izbor="pismo">pismo</button> ' +
        '<button type="button" class="gumb" data-izbor="glava">glava</button>';
      p.tijelo.querySelectorAll("[data-izbor]").forEach((b) =>
        b.addEventListener("click", () => baci(b.dataset.izbor)));
    }
    p.otvori();
    nova();
  }

  return { otvori };                            // izvana je vidljiva samo funkcija otvori
})();
```

Uzorak `const Ime = (() => { … return { … }; })();` je **modul**. Varijable `p` i `bodovi` vidljive su samo unutar igre, pa se igre međusobno ne ometaju.

Igra se uključuje u dva koraka:

1. U `terminal.html` (i `projekti.html`, ako tamo treba gumb „igraj”) dodaj skriptu **prije** `app.js`:

   ```html
   <script src="js/igre/pismoglava.js" defer></script>
   ```

2. U `js/app.js`, u objekt `naredbe`, dodaj:

   ```javascript
   pismoglava: () => pokreniIgru("Pismo-glava", () => PismoGlava.otvori()),
   ```

Provjera: `pismoglava` otvara prozor, klik i tipke P/G bacaju novčić, a Esc zatvara igru. Igre koje koriste zajednički prozor (Tetris, Četiri u nizu, Vješala…) građene su na isti način, samo s više logike u funkcijama poput `baci`.

#### 4.3.10. MMOS lab: Linux naredbe i cijevi

Naredbe s vježbi (Linux, mreže, Docker) nalaze se u `js/lab/`. Datoteka `jezgra.js` vodi registar naredbi i podržava cijevi (`|`) i ulančavanje (`&&`). Ostale datoteke samo prijavljuju svoje naredbe:

```javascript
// js/lab/linux.js
Lab.registriraj("ls", ls);
Lab.registriraj("cd", cd);
```

Cijev radi tako da se izlaz prve naredbe skupi u niz redaka, a zatim se redom propušta kroz filtere (`grep`, `sort`, `uniq`, `wc`, `head`…):

```javascript
// js/lab/jezgra.js (skraćeno)
let skupljeno = [];
ispis = (t) => skupljeno.push(...String(t).split("\n"));   // privremeno skupljaj umjesto ispisa
await izvrsiJedan(dijelovi[0]);                             // prva naredba
for (const d of dijelovi.slice(1)) {                        // svaki filter dobiva retke prethodnog
  const r = rastavi(d);
  skupljeno = filteri[r[0].toLowerCase()](skupljeno, r.slice(1));
}
fnIspis(skupljeno.join("\n"));
```

**Primjer: vlastita naredba u labu.** Nova datoteka `js/lab/moje.js` učitava se u `terminal.html` nakon `js/lab/docker.js`:

```javascript
"use strict";
Lab.registriraj("datum", () => Lab.pisi(new Date().toLocaleString("hr-HR")));
```

Provjera: `datum` ispisuje datum i vrijeme, a `datum | wc -l` ispisuje `1`. Cijev automatski radi i za novu naredbu.

Docker u labu je **simulacija**. Objekti u pregledniku pamte slike, kontejnere, mreže i volumene, pa se naredbe ponašaju kao na vježbama, ali se ništa ne pokreće na poslužitelju. Šalabahter zato razlikuje *simulaciju* od *stvarnog zahtjeva* (pogl. 4).

#### 4.3.11. Jezik jski

Tumač jezika (`js/jski.js`) radi u tri koraka, kao i tumači pravih programskih jezika:

1. **Leksička analiza** (`tokeni`): tekst programa dijeli se na tokene, npr. `neka`, `x`, `=`, `5`. Ključne riječi mogu se pisati i bez dijakritika (`ispisi` = `ispiši`).
2. **Sintaksna analiza** (`parsiraj`, rekurzivni spust): od tokena se gradi stablo naredbi. Npr. `ponovi 3 puta { … }` postaje `{ tip: "ponovi", n: 3, tijelo: […] }`.
3. **Izvođenje** (`izvedi`): stablo se obilazi i svaka naredba izvodi. Brojač koraka (`MAX_KORAKA = 200000`) broji izvedene naredbe i krugove petlje `dok`, pa prekida beskonačne petlje poput `dok istina { }`. Ograničenje smanjuje rizik dugotrajnog izvođenja, ali ne jamči zaštitu od svih zahtjevnih programa: na primjer, petlja `ponovi` s praznim tijelom i vrlo velikim brojem ponavljanja ne povećava brojač, pa može na trenutak usporiti preglednik.

Greške se ispisuju s brojem retka, npr. `Greška (redak 2): tekst nije zatvoren navodnikom`.

**Primjer: novi crtež.** Crteži za naredbu `nacrtaj` nalaze se u objektu `CRTEZI`. Svaki crtež je niz redaka:

```javascript
const CRTEZI = {
  riba: ["    ><(((('>  ", "  ~ Jadranska riba ~"],
  kit: [ … ],
  …
};
```

Provjera: `jski` → `nacrtaj riba` → `čao`.

#### 4.3.12. Veza s Dockerom: stranica zna svoju verziju

Pri izgradnji slike Dockerfile (pogl. 5.3, naredba `RUN`) stvara datoteku `build-info.json`:

```json
{"slika":"josipv19/josip-os","verzija":"1.8.3","izgradeno":"2026-12-13T22:43:51Z","id":"86ea909293d4"}
```

Stranica je učita i prikaže u podnožju. Ako datoteke nema (stranica je pokrenuta bez Dockera, pogl. 4.2), ispisuje to umjesto verzije:

```javascript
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
```

Isti podaci koriste se u naredbama `docker ps` i `kontejner`. Tako se na javnoj stranici odmah vidi koja je verzija slike pokrenuta na Renderu.

#### 4.3.13. Provjera prije Dockera

Prije izgradnje slike aplikacija se provjerava lokalno (pogl. 4.2):

```powershell
Set-Location web; python -m http.server 8000     # otvori http://localhost:8000
```

| Provjera | Očekivano |
|---|---|
| sve stranice i klik na logo | otvaraju se bez greške; logo vodi na početnu |
| F12 → Console | nema crvenih poruka o greškama |
| tekst „o meni” i vještine | učitani iz `sadrzaj.json` (nema „Učitavam…”) |
| gumb ◐ i ponovno učitavanje | tema ostaje zapamćena |
| uski prozor (F12 → ikona mobitela) | prikazuje se hamburger izbornik |
| terminal: `help`, `whoami`, `cat gradovi.txt \| sort`, `tetris` | ispravan ispis; igra se otvara i zatvara s Esc |
| vlastite naredbe i igre iz primjera (4.3.8–4.3.11), ako su dodane | `pozdrav`, `kocka 20`, `datum \| wc -l`, `pismoglava` rade |
| podnožje | „pokrenuto izvan Dockera” (verzija se vidi tek u kontejneru) |

Kad sve prođe, aplikacija se pakira u Docker sliku (pogl. 5 i 6).

---

## 5. Dockerfile

### 5.1. nginx konfiguracija – `nginx/default.conf`

```nginx
server {
    listen       8080;
    server_name  _;

    root   /usr/share/nginx/html;
    index  index.html;

    server_tokens off;                                      # ne otkrivaj verziju nginxa

    add_header X-Content-Type-Options "nosniff" always;
    add_header X-Frame-Options "DENY" always;
    add_header Referrer-Policy "strict-origin-when-cross-origin" always;

    charset utf-8;                                          # hrvatski znakovi i u .txt/.md
    charset_types text/plain text/css application/javascript application/json;

    gzip on;
    gzip_types text/plain text/css application/javascript application/json image/svg+xml;

    location = /health {                                    # za HEALTHCHECK i Render
        access_log off;
        default_type text/plain;
        return 200 "OK\n";
    }

    # preglednik sprema datoteke, ali uvijek provjeri postoji li novija verzija
    location ~* \.(css|js|json|svg)$ {
        add_header Cache-Control "no-cache" always;
        add_header X-Content-Type-Options "nosniff" always;
        add_header X-Frame-Options "DENY" always;
        add_header Referrer-Policy "strict-origin-when-cross-origin" always;
    }

    # README.md i LICENSE kao običan tekst: otvaraju se u pregledniku
    location = /README.md { types { } default_type text/plain; }
    location = /LICENSE   { types { } default_type text/plain; }

    location / { try_files $uri $uri/ =404; }

    error_page 404 /404.html;
}
```

> Port je **8080** jer je to zadani port slike `nginx-unprivileged` (prema dokumentaciji njezina održavatelja): kontejner ne radi kao root, a na Linuxu portovi ispod 1024 obično traže posebne ovlasti.

### 5.2. `.dockerignore`

```
.git
.gitignore
*.md
!README.md
*.zip
.DS_Store
Thumbs.db
slike/
*.docx
*.pdf
```

Dokumentacija i slike zaslona ne šalju se u kontekst izgradnje, pa je izgradnja brža.

### 5.3. `Dockerfile`

Slika se gradi u **dvije faze** (*multi-stage build*):

1. **faza `minifikacija`** (`node:22-alpine` + `esbuild`) smanjuje sav JavaScript i CSS (uklanja razmake i komentare, skraćuje lokalna imena);
2. **konačna faza** (`nginx-unprivileged:stable-alpine`) preuzima samo gotove datoteke naredbom `COPY --from=minifikacija`.

Node.js i esbuild ne ulaze u konačnu sliku. Cijela datoteka:

```dockerfile
# syntax=docker/dockerfile:1
# =====================================================================
#  Slika:    josipv19/josip-os
#  Autor:    Josip Vibovec
#  Kolegij:  Mrežni i mobilni operacijski sustavi (MMOS), 1. seminarski rad
#  Opis:     "Josip OS" – interaktivna osobna stranica (landing page) u obliku
#            malog operacijskog sustava s terminalom u pregledniku.
#            Statičke datoteke poslužuje nginx koji radi kao neprivilegirani
#            korisnik na portu 8080.
#
#  Izgradnja (PowerShell, jedan redak):
#    docker build --build-arg VERSION=1.8.3 --build-arg BUILD_DATE=2026-12-13T18:00:00Z -t josipv19/josip-os:1.8.3 .
#  Pokretanje: docker run -d -p 8080:8080 --name josip-os josipv19/josip-os:1.8.3
#
#  Višefazna izgradnja (multi-stage build):
#    faza 1 "minifikacija" – Node.js + esbuild smanjuju JavaScript i CSS
#    faza 2 (konačna slika) – samo nginx i gotove datoteke; Node.js i
#            esbuild NE ulaze u konačnu sliku
# =====================================================================

# ---------------------------------------------------------------------
# FAZA 1: minifikacija JavaScripta i CSS-a
# ---------------------------------------------------------------------
# --platform=$BUILDPLATFORM: ova faza se uvijek izvodi na arhitekturi
# računala koje gradi (rezultat je običan tekst, isti za amd64 i arm64),
# pa izgradnja za više arhitektura ne mora emulirati Node.js.
FROM --platform=$BUILDPLATFORM node:22-alpine AS minifikacija

# WORKDIR postavlja radni direktorij unutar ove faze.
WORKDIR /src

# esbuild s fiksnom verzijom (ponovljiva izgradnja).
RUN npm install --global esbuild@0.24.2

# Kopiramo samo web aplikaciju.
COPY web/ ./web/

# Svaku .js i .css datoteku smanjujemo na mjestu: uklanjaju se razmaci,
# komentari i skraćuju lokalna imena. Globalna imena (npr. Lab, Pool)
# ostaju ista, pa skripte i dalje surađuju.
RUN find web -name '*.js'  -exec esbuild {} --minify --outfile={} --allow-overwrite --log-level=warning \; \
 && find web -name '*.css' -exec esbuild {} --minify --outfile={} --allow-overwrite --log-level=warning \;

# ---------------------------------------------------------------------
# FAZA 2: konačna slika
# ---------------------------------------------------------------------
# FROM određuje baznu sliku na kojoj gradimo.
# nginx-unprivileged je službena varijanta nginxa koja ne radi kao root
# (sigurnija praksa), a alpine varijanta je vrlo mala (oko 20 MB).
FROM nginxinc/nginx-unprivileged:stable-alpine

# ARG definira varijable koje se zadaju samo tijekom izgradnje
# (docker build --build-arg ...). Ovdje imaju zadane vrijednosti.
# BUILD_DATE se zadaje u obliku RFC 3339 (datum i vrijeme u UTC-u),
# npr. 2026-12-13T18:00:00Z, kako to traži OCI oznaka "created".
ARG VERSION=1.8.3
ARG BUILD_DATE=nepoznato

# LABEL dodaje metapodatke u sliku. Koristimo standardne OCI oznake
# (org.opencontainers.image.*) koje čitaju Docker Hub i drugi alati.
# Vidljive su naredbom: docker image inspect josipv19/josip-os:1.8.3
LABEL org.opencontainers.image.title="Josip OS" \
      org.opencontainers.image.description="Interaktivna osobna stranica Josipa Vibovca u obliku mini operacijskog sustava, posluzena nginxom." \
      org.opencontainers.image.authors="Josip Vibovec" \
      org.opencontainers.image.version="${VERSION}" \
      org.opencontainers.image.created="${BUILD_DATE}" \
      org.opencontainers.image.url="https://hub.docker.com/r/josipv19/josip-os" \
      org.opencontainers.image.licenses="MIT"

# USER mijenja korisnika za sljedeće naredbe. Bazna slika radi kao
# korisnik nginx (UID 101), a za generiranje datoteke ispod nam
# privremeno treba root.
USER root

# RUN izvršava naredbu tijekom izgradnje i rezultat sprema u novi sloj slike.
# 1) brišemo zadanu nginx konfiguraciju i pozdravnu stranicu,
# 2) generiramo build-info.json koji stranica prikazuje u podnožju
#    i u terminalu (naredbe "kontejner" i "docker ps"). Tako stranica
#    "zna" iz koje je verzije slike pokrenuta. Polje "id" je nasumična
#    OZNAKA IZGRADNJE: ista je za sve kontejnere iz iste slike, pa to
#    nije Docker ID kontejnera.
RUN rm -f /etc/nginx/conf.d/default.conf /usr/share/nginx/html/* \
 && printf '{"slika":"josipv19/josip-os","verzija":"%s","izgradeno":"%s","id":"%s"}\n' \
      "${VERSION}" "${BUILD_DATE}" "$(head -c 6 /dev/urandom | od -An -tx1 | tr -d ' \n')" \
      > /usr/share/nginx/html/build-info.json \
 && chown 101:101 /usr/share/nginx/html/build-info.json

# COPY kopira datoteke s računala (iz konteksta izgradnje) u sliku.
# --chown postavlja vlasnika na korisnika nginx (UID 101).
# Vlastita nginx konfiguracija (port 8080, /health, stranica 404):
COPY --chown=101:101 nginx/default.conf /etc/nginx/conf.d/default.conf

# Sve datoteke web aplikacije (HTML, CSS, JS, JSON, TXT, SVG, PNG)
# uzimamo iz faze 1, gdje su JS i CSS već smanjeni (COPY --from):
COPY --from=minifikacija --chown=101:101 /src/web/ /usr/share/nginx/html/

# Dokumentacija slike ide i u samu sliku, dostupna na /README.md
COPY --chown=101:101 README.md /usr/share/nginx/html/README.md

# Licenca se isporučuje zajedno s aplikacijom (dostupna na /LICENSE).
COPY --chown=101:101 LICENSE /usr/share/nginx/html/LICENSE

# Vraćamo neprivilegiranog korisnika: kontejner NE radi kao root.
USER 101

# EXPOSE dokumentira na kojem portu aplikacija sluša unutar kontejnera.
# (-p objavljuje port kontejnera na računalu domaćinu.) Port 8080 je zadani port
# slike nginx-unprivileged: na Linuxu portovi ispod 1024 obično traže
# posebne ovlasti, a ova slika ne radi kao root.
EXPOSE 8080

# HEALTHCHECK: Docker svakih 30 s provjerava odgovara li /health.
# Ako ne odgovori 3 puta zaredom, kontejner se označava kao "unhealthy".
HEALTHCHECK --interval=30s --timeout=3s --start-period=5s --retries=3 \
  CMD wget -q -O /dev/null http://127.0.0.1:8080/health || exit 1

# CMD je naredba koja se pokreće kad se kontejner pokrene.
# "daemon off;" drži nginx u prvom planu, kako bi kontejner ostao živ.
CMD ["nginx", "-g", "daemon off;"]
```

---

## 6. Izgradnja i lokalno testiranje

Sve naredbe izvode se u **PowerShellu** (npr. terminal na dnu Docker Desktopa), u mapi projekta.

```powershell
# u mapi josip-os (sadrži Dockerfile), vidi pogl. 3

# Datum i vrijeme izgradnje u obliku RFC 3339 (traži ga OCI oznaka "created")
$datum = (Get-Date).ToUniversalTime().ToString("yyyy-MM-ddTHH:mm:ssZ")

# Izgradnja slike
docker build --build-arg VERSION=1.8.3 --build-arg BUILD_DATE=$datum -t josipv19/josip-os:1.8.3 .

# Slika postoji i koliko je velika
docker images josipv19/josip-os

# Pokretanje: port 8080 računala -> 8080 kontejnera
docker run -d -p 8080:8080 --name josip-os josipv19/josip-os:1.8.3
```

Provjere:

```powershell
curl.exe http://localhost:8080/health                                   # OK
curl.exe -s http://localhost:8080/build-info.json                       # "verzija":"1.8.3"
curl.exe -s -o NUL -w "%{http_code}" http://localhost:8080/nepostoji    # 404
docker exec josip-os whoami                                             # nginx (ne root)
docker inspect --format "{{.State.Health.Status}}" josip-os             # healthy (nakon ~30 s)
docker image inspect josipv19/josip-os:1.8.3 --format "{{json .Config.Labels}}"
```

Otvori **http://localhost:8080** u pregledniku. Zaustavljanje lokalnog kontejnera:

```powershell
docker stop josip-os; docker rm josip-os
```

---

## 7. Objava na Docker Hubu

### 7.1. Prijava pristupnim tokenom (umjesto lozinke)

1. Na Docker Hubu otvori **Account settings → Personal access tokens → Generate new token**.
2. Naziv: `mmos-seminar`, ovlasti: **Read & Write**. Kopiraj token.

```powershell
docker login -u josipv19      # kao lozinku zalijepi token
```

### 7.2. Izgradnja za više arhitektura i objava

Render pokreće `linux/amd64`, a računala s Apple Silicon čipom koriste `linux/arm64`, pa se slika gradi za obje arhitekture odjednom:

```powershell
# Jednokratno: builder koji podržava više platformi
docker buildx create --name mmos-builder --use
docker buildx inspect --bootstrap

# Izgradnja + objava s dvije oznake: fiksna verzija i latest
$datum = (Get-Date).ToUniversalTime().ToString("yyyy-MM-ddTHH:mm:ssZ")
docker buildx build --platform linux/amd64,linux/arm64 --build-arg VERSION=1.8.3 --build-arg BUILD_DATE=$datum -t josipv19/josip-os:1.8.3 -t josipv19/josip-os:latest --push .

# Provjera objavljenih arhitektura
docker buildx imagetools inspect josipv19/josip-os:1.8.3
```

![Slika 4. Izgradnja i objava u terminalu Docker Desktopa: build-info.json i docker history](slike/01_docker_desktop_izgradnja.jpg)

### 7.3. Opis repozitorija (best practice)

Na [hub.docker.com/r/josipv19/josip-os](https://hub.docker.com/r/josipv19/josip-os):

1. **Settings → Visibility:** `Public`.
2. **General → Short description** (do 100 znakova):
   `Josip OS – interaktivna osobna stranica u obliku mini OS-a, nginx (non-root), port 8080`
3. **General → Repository overview → Edit:** zalijepi cijeli sadržaj datoteke `README.md`.
4. **Categories:** `Web Servers`.

Primijenjene dobre prakse:

| Praksa | Kako |
|---|---|
| Semantička verzija + `latest` | oznake `1.8.3` i `latest` |
| Mala bazna slika | Alpine |
| Kontejner ne radi kao root | `USER 101`, port 8080 |
| Metapodaci | OCI `LABEL` oznake |
| Provjera zdravlja | `HEALTHCHECK` + `/health` |
| Više arhitektura | `amd64` + `arm64` |
| Višefazna izgradnja | alati za izgradnju (Node.js, esbuild) ne ulaze u konačnu sliku |
| Bez tajni u slici | nema lozinki ni tokena; e-mail je maskiran |
| Čist kontekst izgradnje | `.dockerignore` |
| Dokumentacija | README na Docker Hubu i u slici (`/README.md`) |

![Slika 5. Javni repozitorij na Docker Hubu: opis, kategorija i oznake verzija](slike/03_docker_hub.jpg)

### 7.4. Provjera javne dostupnosti

```powershell
docker logout
docker rmi josipv19/josip-os:1.8.3
docker pull josipv19/josip-os:1.8.3     # mora uspjeti bez prijave
```

### 7.5. Objava izvornog koda na GitHubu

Docker Hub sadrži gotovu sliku, u kojoj su JavaScript i CSS smanjeni. Zato je i izvorni kod, zajedno s ovim dokumentom, objavljen u javnom repozitoriju na GitHubu. Tako je za ponavljanje rada dovoljan ovaj PDF (pogl. 3).

1. Prijavi se na [github.com](https://github.com) i otvori **New repository** (`github.com/new`):
   - **Repository name:** `josip-os`
   - **Description:** kratak opis i poveznica na Docker Hub
   - **Visibility:** *Public*; README, `.gitignore` i licencu ne dodaj, jer već postoje u projektu
   - **Create repository**
2. U PowerShellu, u mapi projekta (ona koja sadrži Dockerfile):

```powershell
git init -b main
git config user.name "Josip Vibovec"
git config user.email "jvibovec@uniri.hr"
git add .
git commit -m "Josip OS 1.8.3 - MMOS 1. seminarski rad (izvorni kod i dokumentacija)"
git remote add origin https://JosipVibovec@github.com/JosipVibovec/josip-os.git
git push -u origin main
```

3. Pri prvom `git push` otvara se prozor **Git Credential Manager**: **Sign in with your browser** → u pregledniku **Authorize**. Korisničko ime u adresi (`JosipVibovec@`) osigurava prijavu pravim računom, ako je na računalu već spremljen neki drugi GitHub račun.
4. Provjera: [github.com/JosipVibovec/josip-os](https://github.com/JosipVibovec/josip-os) prikazuje Dockerfile, README, `web/`, `nginx/`, slike i dokumente.

Kasnije promjene objavljuju se s tri naredbe:

```powershell
git add .
git commit -m "Opis promjene"
git push
```

---

## 8. Postavljanje na cloud platformu (Render)

1. Registracija na [dashboard.render.com/register](https://dashboard.render.com/register) → **Google** (prijava Google računom).
2. **+ New → Web Service → Source Code: Existing Image**.
3. Image URL:
   ```
   docker.io/josipv19/josip-os:1.8.3
   ```
   → **Connect**. Slika je javna, pa *Credential* ostaje prazan.
   > Koristi se fiksna oznaka (npr. `1.8.3`), a ne `latest`. Render čuva predmemoriju javnih slika s Docker Huba, pa promjenjiva oznaka može povući stariju verziju.
4. Postavke servisa:

   | Polje | Vrijednost |
   |---|---|
   | Name | `josip-os` (određuje adresu `josip-os.onrender.com`) |
   | Region | `Frankfurt (EU Central)` |
   | Compute | `$0 / month` – **Free** (0,1 CPU, 512 MB RAM) |
   | Environment Variables | `PORT` = `8080` |
   | Advanced → Health Check Path | `/health` |

5. **Deploy web service**. U zapisima (*Logs*) se vidi pokretanje nginxa, a zatim:
   ```
   ==> Your service is live 🎉
   ==> Available at your primary URL https://josip-os.onrender.com
   ```
6. Javna adresa: **[https://josip-os.onrender.com](https://josip-os.onrender.com)** (HTTPS certifikat je automatski).

Provjera:

```powershell
curl.exe https://josip-os.onrender.com/health              # OK
curl.exe -s https://josip-os.onrender.com/build-info.json  # "verzija":"1.8.3"
```

> **Napomena (besplatni plan):** servis se uspava nakon 15 minuta bez posjeta. Prvo otvaranje nakon toga traje do ~50 sekundi, a zatim stranica radi normalno.

![Slika 6. Render: nova verzija slike u Settings → Image → Edit](slike/02_render_nova_slika.jpg)

**Nova verzija na Renderu:** servis `josip-os` → **Settings → Image → Image URL** → **Edit** → nova oznaka (npr. `docker.io/josipv19/josip-os:1.8.3`) → **Connect**. Render odmah pokreće novu objavu (*Trigger: Image updated*).

---

## 9. Domena from.hr

### 9.1. Registracija

Besplatnu `.from.hr` domenu dodjeljuje CARNET (registar `.hr` domena) fizičkim osobama za nekomercijalnu upotrebu. Zahtjev se podnosi s prijavom preko sustava NIAS (e-Građani).

1. Otvori stranicu [Besplatna from.hr domena](https://domene.hr/o-domenama/besplatna-from-hr-domena/) i klikni poveznicu na obrazac. Obrazac je na adresi [administracija.domene.hr/register/fromhr](https://administracija.domene.hr/register/fromhr).

   **Pozor:** gumb „Registriraj domenu” na naslovnici domene.hr nakon pretrage `.from.hr` imena otvara obrazac za *obične* `.hr` domene (traži obrt ili djelatnost). To nije pravi obrazac.
2. Prijavi se preko **e-Građana** (NIAS).
3. **Korak 1 – podaci o korisniku:** ime, prezime, OIB, adresa i e-mail se popunjavaju iz prijave ili se upisuju. Priloži sken osobne iskaznice kao dokaz identiteta i klikni **Nastavi**.
4. **Korak 2 – domena i slanje:**

   | Polje | Odabrano |
   |---|---|
   | Naziv domene | **`josipvibovec.from.hr`** |
   | Kontakti (administrativni / tehnički) | „Ista kao korisnik domene” |
   | DNS zapisi | prazno (postavlja se nakon odobrenja, 9.2.) |
   | Zaključano za transfer | isključeno |
   | Objava podataka u WHOIS-u | **isključeno** (zaštita privatnosti) |

5. Klikni **Registriraj domenu**. Pojavi se poruka *„Vaš zahtjev za registraciju domene je zaprimljen…”*.
6. Pričekaj obavijest o ishodu. Ona stiže na e-mail iz zahtjeva i u **Korisnički pretinac** na e-Građanima. Kad je domena odobrena, vidi se kao aktivna u [administraciji domena](https://administracija.domene.hr).

**Status:** zahtjev predan 13. 12. 2026., čeka odobrenje CARNET-a.

### 9.2. Usmjeravanje domene na Render – planirani postupak nakon odobrenja

> **Ovi koraci još nisu izvršeni** jer domena čeka odobrenje. Dok domena ne proradi, aktivna adresa aplikacije je **https://josip-os.onrender.com**.

**a) Cloudflare** (besplatni račun)

1. [dash.cloudflare.com](https://dash.cloudflare.com) → **Add a domain** → `josipvibovec.from.hr` → plan **Free**.
2. Zapiši dva dodijeljena nameservera (npr. `xxx.ns.cloudflare.com`, `yyy.ns.cloudflare.com`).
3. **DNS → Records → Add record**:

   | Type | Name | Target | Proxy status |
   |---|---|---|---|
   | `CNAME` | `@` | `josip-os.onrender.com` | **DNS only** (siva oblačić) |
   | `CNAME` | `www` | `josip-os.onrender.com` | **DNS only** |

**b) domene.hr**

1. Prijavi se u [administraciju domena](https://administracija.domene.hr) (e-Građani) i otvori domenu `josipvibovec.from.hr`.
2. U DNS postavkama domene dopušteni su samo NS i DS zapisi. Zato upiši dva NS zapisa s Cloudflareovim nameserverima iz koraka a) 2. i spremi.

**c) Render**

1. Servis `josip-os` → **Settings → Custom Domains → Add Custom Domain** → `josipvibovec.from.hr`.
2. **Verify**. Kad DNS propagira, Render automatski izdaje TLS certifikat.

Provjera:

```powershell
nslookup -type=NS josipvibovec.from.hr      # Cloudflare nameserveri
nslookup josipvibovec.from.hr               # vodi na Render
curl.exe -I https://josipvibovec.from.hr    # HTTP/2 200
```

> **Rezervna opcija:** ako administracija domene nudi samo preusmjeravanje (URL forwarding), postavi preusmjeravanje na `https://josip-os.onrender.com`. Domena tada ostaje lako pamtljiva poveznica, ali preglednik prikazuje adresu na Renderu.

---

## 10. Provjera cijelog rješenja

| Provjera | Naredba / radnja | Očekivano |
|---|---|---|
| Slika je javna | `docker pull josipv19/josip-os:1.8.3` (odjavljen) | preuzimanje uspije |
| Više arhitektura | `docker buildx imagetools inspect josipv19/josip-os:1.8.3` | `linux/amd64`, `linux/arm64` |
| Cloud radi | `curl.exe https://josip-os.onrender.com/health` | `OK` |
| Verzija u produkciji | podnožje stranice ili terminal → `kontejner` | `josipv19/josip-os:1.8.3` |
| Pet stranica | početna → o_meni → terminal → projekti → kontakt → logo | svaka stranica se otvara, logo vraća na početnu |
| Terminal | gumb **▶ Obilazak projekta** ili naredba `profesor` | vođeni obilazak od 30 s |
| Igre i lab | `igre`, `vjezbe`, `subnet 10.0.5.42/24` | prozor igre, popis naredbi, izračun podmreže |
| Jezik jski | `jski` → `upomoc` → `nacrtaj srce od "Josip"` → `čao` | popis naredbi, crtež, povratak u ljusku |
| Mobitel | otvori stranicu na mobitelu, dodirni ☰ | padajući izbornik sa svih 5 stranica |
| README u slici | [josip-os.onrender.com/README.md](https://josip-os.onrender.com/README.md) | dokumentacija slike |
| 404 | [josip-os.onrender.com/nepostoji](https://josip-os.onrender.com/nepostoji) | terminalska 404 stranica |
| Domena (nakon odobrenja) | otvori `https://josipvibovec.from.hr` | ista stranica s HTTPS-om |

---

## 11. Ažuriranje na novu verziju

1. Izmijeni datoteke (npr. tekst u `web/data/sadrzaj.json`).
2. Izgradi i objavi **novu** oznaku (primjer: `1.8.4`):

```powershell
$datum = (Get-Date).ToUniversalTime().ToString("yyyy-MM-ddTHH:mm:ssZ")
docker buildx build --platform linux/amd64,linux/arm64 --build-arg VERSION=1.8.4 --build-arg BUILD_DATE=$datum -t josipv19/josip-os:1.8.4 -t josipv19/josip-os:latest --push .
```

3. Render → servis `josip-os` → **Settings → Image → Edit** → `docker.io/josipv19/josip-os:1.8.4` → **Connect**.
4. Docker Hub → **Repository overview → Edit**: ažuriraj README (tablica oznaka) → **Update**.
5. Provjera: podnožje stranice prikazuje `1.8.4`. Preglednik učitava novi kod bez ručnog brisanja predmemorije, jer nginx za CSS/JS šalje `Cache-Control: no-cache` (vidi 5.1).

---

## 12. Razvoj i povijest verzija

Rad je nastajao postupno. Svaka promjena objavljena je kao nova oznaka slike na Docker Hubu i postavljena na Render. Detaljan dnevnik razvoja (koraci, naredbe i provjere za svaku verziju) nalazi se u zasebnom dokumentu **Dodatak A – dnevnik razvoja** (`MMOS_Seminar1_Josip_Vibovec_Dodatak.pdf`).

Sve verzije objavljene su 13. 12. 2026.

| Verzija | Promjena |
|---|---|
| `1.0.0` | Prva verzija: osobna stranica, terminal, animirana scena, healthcheck |
| `1.1.0` | Nova naredba `pool`: igra 8 ball pool za dva igrača (`web/js/pool.js`) |
| `1.1.1` | Popravak: nakon nadogradnje preglednik je učitavao stari `app.js` iz predmemorije |
| `1.2.0` | Službena pravila 8-ball u igri, linija ciljanja, pravi e-mail kontakt |
| `1.3.0` | Igre Tetris, 2048, Minolovac, Zmija; naredbe `grad`, `gradovi`, `terminal`, `font` |
| `1.3.1` | Naredba `grad`: dodan Poreč (Eufrazijeva bazilika) |
| `1.4.0` | MMOS lab: naredbe s vježbi 02–09 (mreže, Linux, Docker, compose, swarm, kubectl) |
| — | Verzija `1.4.0` postavljena na Render: [josip-os.onrender.com](https://josip-os.onrender.com) (poglavlje 8) |
| `1.5.0` | Pet zasebnih stranica, logo vodi na početnu; naredbe `put`, `slojevi`, `kontejner`, `kviz`, `vrijeme`, `startx`, `kava`, `fjaka`, `matrix`, `hack`, `tema crt` |
| — | Predan zahtjev za domenu `josipvibovec.from.hr` (poglavlje 9.1), čeka odobrenje |
| — | Render prebačen na verziju `1.5.0` (Dodatak A.8) |
| `1.6.0` | Prompt `gost@josip-os`, jezik jski, igre Četiri u nizu, Parovi, Vješala i Pong, Linux naredbe s cijevima, `exit`, hamburger izbornik, Open Graph (Dodatak A.9) |
| `1.7.0` | Višefazni Dockerfile (esbuild); jski: `nacrtaj`, `vic`, `uljepšaj`, `help`, izlaz `čao`; naredba `profesor`; slike zaslona i tablica zahtjeva u dokumentaciji (Dodatak A.10) |
| `1.7.1` | Jezik se pokreće naredbom `jski`; `nacrtaj`, `vic` i `uljepšaj` su samo naredbe jezika; šalabahter otvara jezik (Dodatak A.11) |
| `1.7.2` | U `jski` naredba `upomoc` (i `help`) ispisuje kratak popis naredbi jezika; detaljna pravila premještena u `sintaksa` (Dodatak A.12) |
| `1.8.0` | Dorade nakon pregleda: oznaka izgradnje umjesto „ID kontejnera”, HTTP provjera umjesto „healthy”, obje faze u `slojevi`, oznake *simulacija* / *stvarni zahtjev*, gumb za obilazak, RFC 3339 datum, LICENSE, PowerShell upute, kraća dokumentacija (Dodatak A.13) |
| `1.8.1` | Završno usklađivanje nakon drugog pregleda: LICENSE u slici, jedan usklađeni izvorni paket, sigurnija uputa za promjenu korisničkog imena, precizniji opis naredbe `kontejner` (Dodatak A.14) |
| `1.8.2` | Jezik se svugdje zove kratko **jski**: terminal, stranice, šalabahter, priručnik (`man jski`) i dokumentacija; tumač je u `js/jski.js` (Dodatak A.16) |
| `1.8.3` | nginx šalje tekst kao UTF-8 (`humans.txt` s hrvatskim znakovima), `README.md` i `LICENSE` otvaraju se u pregledniku, slika za pregled poveznice s nazivom jski (Dodatak A.17) |

**Važniji problemi i rješenja tijekom razvoja:**

- **Predmemorija preglednika (1.1.1).** Nakon nadogradnje preglednik je koristio stari `app.js`, jer je nginx za CSS/JS slao `expires 7d`. Rješenje je zaglavlje `Cache-Control: no-cache` (vidi 5.1). Preglednik i dalje sprema datoteke, ali prije svake upotrebe provjerava ima li novija verzija (ETag).
- **Promjenjiva oznaka na Renderu.** Render čuva predmemoriju javnih slika, pa se na njemu uvijek koristi fiksna oznaka (npr. `1.8.3`), a ne `latest` (vidi 8.).
- **Manja slika bez alata za izgradnju (1.7.0).** Višefazni Dockerfile smanjuje JS i CSS u prvoj fazi, a u konačnu sliku ulaze samo gotove datoteke (vidi 5.3).
- **Točnost prikaza (1.8.0).** Terminal jasno označava što je **stvarni zahtjev** (npr. `/health`, prognoza, DNS), a što **simulacija** (MMOS lab). Polje `id` iz `build-info.json` prikazuje se kao *oznaka izgradnje*, jer je isto za sve kontejnere iz iste slike.

---

## 13. Izvori

- Docker dokumentacija – Dockerfile reference: [docs.docker.com/reference/dockerfile](https://docs.docker.com/reference/dockerfile/)
- Docker dokumentacija – Multi-platform builds: [docs.docker.com/build/building/multi-platform](https://docs.docker.com/build/building/multi-platform/)
- Docker dokumentacija – Personal access tokens: [docs.docker.com/security/for-developers/access-tokens](https://docs.docker.com/security/for-developers/access-tokens/)
- OCI Image Annotations: [github.com/opencontainers/image-spec/blob/main/annotations.md](https://github.com/opencontainers/image-spec/blob/main/annotations.md)
- Bazna slika nginx-unprivileged: [hub.docker.com/r/nginxinc/nginx-unprivileged](https://hub.docker.com/r/nginxinc/nginx-unprivileged)
- Render – Deploy a Prebuilt Docker Image: [render.com/docs/deploying-an-image](https://render.com/docs/deploying-an-image)
- Render – Docker on Render: [render.com/docs/docker](https://render.com/docs/docker)
- Render – Custom domains: [render.com/docs/custom-domains](https://render.com/docs/custom-domains)
- Open-Meteo – besplatni meteorološki API (naredba `vrijeme`): [open-meteo.com](https://open-meteo.com/)
- Connect Four – pravila (Hasbro): [hasbro.com](https://www.hasbro.com/) · Pong (Atari, 1972.) – igra do 11 bodova
- esbuild (minifikacija JS/CSS): [esbuild.github.io](https://esbuild.github.io/)
- Docker – Multi-stage builds: [docs.docker.com/build/building/multi-stage](https://docs.docker.com/build/building/multi-stage/)
- Open Graph protokol: [ogp.me](https://ogp.me/)
- CARNET – besplatne .from.hr domene: [domene.hr/o-domenama/besplatna-from-hr-domena](https://domene.hr/o-domenama/besplatna-from-hr-domena/)
- Cloudflare – Change nameservers: [developers.cloudflare.com/dns/zone-setups/full-setup/setup](https://developers.cloudflare.com/dns/zone-setups/full-setup/setup/)
- RFC 1918 (privatne IPv4 adrese): [rfc-editor.org/rfc/rfc1918](https://www.rfc-editor.org/rfc/rfc1918)
- RFC 5952 (zapis IPv6 adresa): [rfc-editor.org/rfc/rfc5952](https://www.rfc-editor.org/rfc/rfc5952)
- Laboratorijske vježbe MMOS 02–09 (M. Burić, HackMD) – naredbe i scenariji za MMOS lab
- MDN – Web Audio API: [developer.mozilla.org/en-US/docs/Web/API/Web_Audio_API](https://developer.mozilla.org/en-US/docs/Web/API/Web_Audio_API)
- U izradi je korišten AI asistent Claude (Anthropic), uz dopuštenje nastavnika. Za vanjski pregled rada korišten je ChatGPT (OpenAI); opravdane primjedbe ugrađene su u verzije 1.8.0 i 1.8.1 te u dokumentaciju (Dodatak A.13–A.15).
