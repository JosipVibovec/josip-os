# 🐳 Josip OS — `josipv19/josip-os`

**Josip OS** je interaktivna osobna stranica (personal landing page) Josipa Vibovca u obliku malog operacijskog sustava: s boot zaslonom, terminalom u pregledniku i animiranom scenom kontejnera u pozadini. Statičke datoteke poslužuje **nginx** koji radi kao **neprivilegirani korisnik** na portu **8080**.

> 1. seminarski rad · kolegij *Mrežni i mobilni operacijski sustavi (MMOS)*

| | |
|---|---|
| **Autor** | Josip Vibovec |
| **Bazna slika** | `nginxinc/nginx-unprivileged:stable-alpine` |
| **Port** | `8080/tcp` (zadani port slike nginx-unprivileged) |
| **Korisnik u kontejneru** | `nginx` (UID 101), nije root |
| **Health check** | `GET /health` → `200 OK` |
| **Arhitekture** | `linux/amd64`, `linux/arm64` |
| **Javna stranica** | https://josipvibovec.from.hr i https://josip-os.onrender.com (besplatni plan: prvo otvaranje nakon mirovanja traje do ~50 s) |
| **Izvorni kod** | https://github.com/JosipVibovec/josip-os |

---

## Brzo pokretanje

```powershell
docker run -d -p 8080:8080 --name josip-os josipv19/josip-os:1.8.5
```

Otvori **http://localhost:8080** u pregledniku.

Zaustavljanje i brisanje:

```powershell
docker stop josip-os; docker rm josip-os
```

## Oznake (tags)

| Oznaka | Opis |
|---|---|
| `1.8.5` | Fiksna verzija (preporučeno): prva verzija koju je izgradio i objavio **CI/CD** (GitHub Actions); u slici su oznake `source` i `revision` (Git commit), a `build-info.json` ima polje `commit` |
| `1.8.4` | Domena josipvibovec.from.hr na stranici i u naredbi `put`, poveznice na domenu i GitHub na stranici kontakt |
| `1.8.3` | nginx šalje tekst kao UTF-8 (hrvatski znakovi u `humans.txt`), `README.md` i `LICENSE` otvaraju se u pregledniku, slika za pregled poveznice (`og.png`) s nazivom jski |
| `1.8.2` | Jezik se svugdje zove kratko **jski** (terminal, stranice, šalabahter, dokumentacija), tumač je u `js/jski.js` |
| `1.8.1` | LICENSE u slici (`/LICENSE`), usklađen izvorni paket, sigurnija uputa za promjenu korisničkog imena |
| `1.8.0` | Dorade nakon pregleda – oznaka izgradnje umjesto „ID kontejnera”, HTTP provjera umjesto „healthy”, `slojevi` prikazuje obje faze, oznake *simulacija* / *stvarni zahtjev*, gumb za obilazak, datum izgradnje u RFC 3339, datoteka LICENSE |
| `1.7.2` | U `jski` naredba **`upomoc`** (ili `help`) ispisuje kratak popis naredbi jezika; detaljna pravila su u `sintaksa` |
| `1.7.1` | Jezik se pokreće naredbom **`jski`**; crteži, vicevi i lijepe poruke su naredbe jezika (unutar `jski`) |
| `1.7.0` | **Višefazni Dockerfile** (esbuild smanjuje JS/CSS), jski crta (`nacrtaj srce od "Josip"`), `vic`, `kompliment`, izlaz iz jezika jski s `čao`, vodič `profesor` |
| `1.6.0` | Prompt `gost@josip-os`, vlastiti jezik **jski**, 4 nove igre, Linux naredbe s cijevima, hamburger izbornik, `exit` |
| `1.5.0` | 5 zasebnih stranica, naredbe `put`, `slojevi`, `kontejner`, `kviz`, `vrijeme`, `startx`, `tema crt`… |
| `1.4.0` | MMOS lab: naredbe s vježbi 02–09 u terminalu |
| `1.3.1` | Dodan grad Poreč |
| `1.3.0` | Igre Tetris, 2048, Minolovac, Zmija; naredbe `grad`, `terminal`, `font` |
| `1.2.0` | Službena pravila 8-ball |
| `1.1.1` | Popravak predmemorije preglednika |
| `1.1.0` | Dodana igra 8 ball pool |
| `1.0.0` | Prva verzija, bez igre |
| `latest` | Uvijek pokazuje na zadnju objavljenu verziju |

## Kako je slika izgrađena (multi-stage)

```
faza 1  node:22-alpine + esbuild  →  smanjuje sve .js i .css (≈ −28 % veličine, −18 % gzip)
faza 2  nginx-unprivileged:stable-alpine  ←  COPY --from=minifikacija (samo gotove datoteke)
```

Node.js i esbuild postoje samo u prvoj fazi i **ne ulaze u konačnu sliku**. Prva faza se izvodi na arhitekturi računala koje gradi (`--platform=$BUILDPLATFORM`), pa je izgradnja za `amd64` i `arm64` brza.

## Što se nalazi u slici

```
/usr/share/nginx/html/
├── index.html          # početna: pregled svega što stranica nudi
├── o-meni.html         # o meni i vještine
├── terminal.html       # terminal + šalabahter naredbi
├── projekti.html       # projekti, proces objave slike, igre
├── kontakt.html        # maskirani e-mail i obrazac za poruku
├── 404.html            # vlastita stranica za grešku
├── css/style.css       # stilovi (tamna i svijetla tema)
├── js/app.js           # terminal, animirana scena, zvuk, easter egg
├── js/pool.js          # igra 8 ball pool (naredba "pool")
├── js/gradovi.js       # ASCII znamenitosti gradova (naredba "grad")
├── js/zabava.js        # put, slojevi, kontejner, kviz, vrijeme, startx, exit, kava, fjaka, matrix…
├── js/jski.js          # tumač za moj programski jezik jski
├── js/igre/            # tetris, 2048, minolovac, zmija, cetiri, parovi, vjesala, pong
├── og.png              # slika za pregled poveznice (Open Graph)
├── js/lab/             # MMOS lab: jezgra.js, mreza.js, linux.js, docker.js
├── data/sadrzaj.json   # sav osobni sadržaj (tekst, vještine, projekti)
├── build-info.json     # generira se pri izgradnji (verzija, datum)
├── humans.txt          # podaci o autoru
├── robots.txt
├── favicon.svg
├── LICENSE             # MIT licenca (dostupna i na /LICENSE)
└── README.md           # ova dokumentacija
/etc/nginx/conf.d/default.conf   # nginx: port 8080, /health, 404, gzip, UTF-8, revalidacija predmemorije
```

## Mogućnosti stranice

- **Jezik jski** 🇭🇷: vlastiti mali programski jezik s hrvatskim ključnim riječima (`neka`, `ispiši`, `ako`/`inače`, `dok`, `ponovi N puta`, `funkcija`/`vrati`), tumačem u pregledniku, interaktivnim načinom (izlaz: `čao`, popis naredbi: `upomoc`) i primjerima (`jski dockerhub.jos`).
- **Unutar jezika (`jski`)**: `nacrtaj srce od "Josip"` (srce, jelka, zvijezda, romb, krug ispunjeni tvojom riječju), `nacrtaj kit|sunce|mačka|brod|raketa…`, `nacrtaj natpis "Bok"`, `vic`, `uljepšaj` (poruka koja uljepša dan), `upomoc` ili `help` (kratak popis svih naredbi jezika), `sintaksa` (detaljna pravila), izlaz `čao`.
- **`profesor`**: vođeni obilazak najboljih naredbi u 30 sekundi.
- **Linux u terminalu**: prompt `gost@josip-os`, cijevi `|` (`cat gradovi.txt | sort | uniq -c`), `head`, `tail`, `wc`, `sort`, `uniq`, `grep`, `nl`, `find`, `tree`, `cp`, `mv`, `ps`, `kill`, `cal`, `env`, `man`, `which`, `id`, `cowsay`, `fortune`, `sl`, `base64`, `sha256sum`.
- **`exit`**: odjava i animirano gašenje sustava, zatim ponovno pokretanje (`reboot` odmah).
- **Igre**: uz pool, Tetris, 2048, Minolovac i Zmiju još **Četiri u nizu** (protiv računala, minimax), **Parovi**, **Vješala** i **Pong**, sve sa službenim pravilima.
- **Mobilni izbornik** (hamburger) i **pregled poveznice** (Open Graph slika).
- **Pet stranica**: početna (pregled), o meni, terminal, projekti i kontakt, sa zajedničkom navigacijom. Klik na logo **◆ Josip OS** vraća na početnu.
- **`put`** 🛰️: animacija puta HTTP zahtjeva (preglednik → DNS → Render → kontejner → nginx) sa stvarnim mjerenjem odziva `/health`.
- **`slojevi`** 🧱: slojevi ove Docker slike iz Dockerfilea nacrtani kao toranj. **`kontejner`** 🩻: metapodaci izgradnje iz `build-info.json` (verzija, datum, oznaka izgradnje) i stvarni HTTP zahtjev na `/health` sa sigurnosnim zaglavljima.
- **`kviz`** 🎓: 10 nasumičnih pitanja iz MMOS vježbi s objašnjenjima i ocjenom.
- **`vrijeme <grad>`** 🌦️: stvarna prognoza (Open-Meteo API) s ASCII ikonom.
- **`startx`** 🖼️: grafička radna površina s ikonama, pomičnim prozorima i Start izbornikom.
- **Za opuštanje**: `kava`, `fjaka`, `matrix`, `hack`, `tema crt` (stari monitor), a `sudo rm -rf /` izaziva *kernel panic* i ponovno pokretanje.
- **Šalabahter** ispod terminala: naredbe po kategorijama, pokreću se klikom. Poveznica `terminal.html?naredba=kviz` odmah pokreće naredbu.
- **Boot zaslon** koji se prikazuje jednom po sesiji (može se preskočiti).
- **Terminal u pregledniku** s naredbama `help`, `whoami`, `projekti`, `vjestine`, `docker ps`, `cat humans.txt`, `neofetch`, `tema`, `pool`… Podržava povijest (↑ ↓) i dovršavanje tipkom Tab.
- **Igra 8 ball pool** 🎱: naredba `pool` u terminalu otvara biljar za dva igrača sa službenim pravilima (WPA): razbijanje iza linije, otvoren stol, obavezan prvi dodir vlastite grupe, rub nakon dodira, bijela u ruci nakon faula, najava džepa za crnu 8. Linija ciljanja prikazuje putanju.
- **MMOS lab** 🐳 (naredba `vjezbe`): naredbe s vježbi 02–09 rade u terminalu stranice. Simulirani Docker pamti stanje (slike, kontejneri, mreže, volumeni) i ponaša se kao na vježbama: `docker run/ps/images/stop/kill/rm/rmi/prune`, `docker build` iz Dockerfilea, `docker exec -it X bash`, `docker network` (ime radi samo u korisničkoj mreži), `docker volume`, `docker compose`, `docker swarm`/`service`, `kubectl`. Točni kalkulatori: `subnet`, `podijeli`, `bin2ip`, `ip2bin`, `privatna`, `ipv6`. Mrežne naredbe (`ping`, `tracert`, `ipconfig`, `netstat`, `nslookup` sa stvarnim DNS-om) i Linux osnove (`ls`, `cd`, `mkdir`, `cat`, `echo >`, `uname`, `df`, `top`).
- **Još igre**: `tetris` (Tetris Guideline: 7-bag, SRS, hold, T-spin, B2B, combo), `2048` (originalna pravila), `minolovac` (Windows težine, prvi klik siguran, chording), `zmija` (klasični Snake), `cetiri`, `parovi`, `vjesala`, `pong`. Svaka ima gumb **pravila** i pamti rekord.
- **`grad <ime>`**: crta ASCII znamenitost grada i veliki natpis (Zagreb, Split, Dubrovnik, Rijeka, Pula, Osijek, Zadar, Šibenik, Varaždin, Karlovac, Vukovar, Poreč, Rovinj).
- **`terminal mali|srednji|veliki|puni`** i **`font 12–22`**: veličina terminala i slova (pamti se).
- **Animirana pozadina** na `<canvas>`: kontejneri plutaju po moru, a miš stvara valove.
- **Potpis** koji se sam "ispisuje" (SVG animacija).
- **Zvuk pokretanja** generiran Web Audio API-jem, bez audio datoteka.
- **Maskirani e-mail**: adresa je obrnuta i kodirana u Base64, a otkriva se tek klikom.
- **Svijetla/tamna tema**, poštuje `prefers-reduced-motion`.
- `docker ps` u terminalu i podnožje stranice prikazuju **stvarnu verziju slike** iz `build-info.json`.

## Provjera zdravlja

```powershell
docker inspect --format "{{.State.Health.Status}}" josip-os   # healthy (Dockerov HEALTHCHECK)
curl.exe http://localhost:8080/health                          # OK
```

## Izgradnja iz izvornog koda (PowerShell)

```powershell
$datum = (Get-Date).ToUniversalTime().ToString("yyyy-MM-ddTHH:mm:ssZ")   # RFC 3339
docker build --build-arg VERSION=1.8.5 --build-arg BUILD_DATE=$datum -t josipv19/josip-os:1.8.5 .
```

Za više arhitektura odjednom (`amd64` i `arm64`) i objavu na Docker Hub:

```powershell
docker buildx build --platform linux/amd64,linux/arm64 --build-arg VERSION=1.8.5 --build-arg BUILD_DATE=$datum -t josipv19/josip-os:1.8.5 -t josipv19/josip-os:latest --push .
```

## Promjena sadržaja

Sav osobni tekst nalazi se u `web/data/sadrzaj.json`. Nakon izmjene ponovno izgradi sliku s novom verzijom (npr. `1.8.6`) ili je prepusti CI/CD-u (vidi niže).

Maskirani e-mail se generira ovako:

```powershell
$t = "ime.prezime@domena.hr"; [Convert]::ToBase64String([Text.Encoding]::UTF8.GetBytes(-join $t[($t.Length-1)..0]))
```

## CI/CD (GitHub Actions)

Izvorni kod je na GitHubu, a datoteka `.github/workflows/docker.yml` automatski gradi i objavljuje sliku:

| Događaj | Što se dogodi |
|---|---|
| `git push` na `main` ili pull request | izgradnja slike i test kontejnera (`/health`, `build-info.json`, korisnik `nginx`, stranica 404) – ništa se ne objavljuje |
| `git tag v1.8.6` + `git push origin v1.8.6` | sve gore + izgradnja za `amd64` i `arm64`, objava oznaka `1.8.6` i `latest` na Docker Hub, ažuriranje ovog README-a, pokretanje nove verzije na Renderu i provjera javne stranice |

Oznaka (`v1.8.6`) mora odgovarati `ARG VERSION` u Dockerfileu, inače se objava zaustavlja. Pristupni podaci nisu u kodu nego u GitHub tajnama `DOCKERHUB_TOKEN` i `RENDER_DEPLOY_HOOK`.

## Metapodaci slike

```powershell
docker image inspect josipv19/josip-os:1.8.5 --format "{{json .Config.Labels}}"
```

## Licenca

MIT · © 2026 Josip Vibovec · puni tekst u datoteci `LICENSE` (u slici i na adresi `/LICENSE`)
