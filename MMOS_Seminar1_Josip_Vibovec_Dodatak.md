# Dodatak A – dnevnik razvoja
## MMOS – 1. seminarski rad · Josip OS · Josip Vibovec

**Sveučilište u Rijeci** · Fakultet informatike i digitalnih tehnologija · studij Informatika  
**Nastavnik:** Matija Burić · Rijeka, prosinac 2026.

Ovaj dodatak bilježi razvoj rada **po verzijama**: što je promijenjeno, kojim naredbama je verzija izgrađena i objavljena te kako je provjerena. Glavni postupak za ponavljanje završnog rada nalazi se u glavnom dokumentu (poglavlja 1–11).

> Starije verzije (do 1.7.2) zapisane su onako kako su tada izvedene. Neke naredbe u njima koriste kraći datum (`yyyy-MM-dd`) ili Bash zapis. Za završnu verziju vrijede upute iz glavnog dokumenta.

### A.1. Verzija 1.0.0 – prva objava

Postupak je opisan u poglavljima 5–7. Objavljene oznake: `1.0.0` i `latest`.

### A.2. Verzija 1.1.0 – igra 8 ball pool

**1. Nova datoteka `web/js/pool.js`**

Igra na `<canvas>` elementu: stol sa 6 džepova, 15 kugli u trokutu, fizika elastičnih sudara, trenje i otpor kotrljanja, pravila (pune/šarene, faul kad bijela padne u rupu ili ne dotakne kuglu, crna 8 na kraju), zvukovi preko Web Audio API-ja. Udarac: pritisak od bijele kugle, povlačenje unazad i otpuštanje.

**2. Učitavanje skripte u `web/index.html`** (prije `app.js`):

```html
<script src="js/pool.js" defer></script>
<script src="js/app.js" defer></script>
```

**3. Nove naredbe terminala u `web/js/app.js`** (objekt `naredbe`):

```javascript
pool: () => {
  ispisi("Postavljam kugle u trokut… 🎱", "zuto");
  setTimeout(() => Pool.otvori(), 400);
},
"8ball": () => naredbe.pool(),
igre: () => ispisi("Dostupne igre:\n  pool    8 ball pool za dva igrača na istom uređaju"),
```

i redak u ispisu naredbe `help`:

```
  pool            🎱 igraj 8 ball pool (2 igrača)
```

**4. Stilovi prozora igre na kraju `web/css/style.css`** (selektori `#pool`, `.pool-okvir`, `.pool-traka`, `#pool canvas`).

**5. Izgradnja i objava nove verzije** (PowerShell u mapi projekta):

```powershell
cd $HOME\Desktop\josip-os
docker buildx build --platform linux/amd64,linux/arm64 `
  --build-arg VERSION=1.1.0 --build-arg BUILD_DATE=$(Get-Date -Format yyyy-MM-dd) `
  -t josipv19/josip-os:1.1.0 -t josipv19/josip-os:latest --push .
```

**6. Zamjena lokalnog kontejnera i provjera:**

```powershell
docker rm -f josip-os
docker run -d -p 8080:8080 --name josip-os josipv19/josip-os:1.1.0
curl.exe -s http://localhost:8080/health            # OK
curl.exe -s http://localhost:8080/build-info.json   # "verzija":"1.1.0"
curl.exe -s -o NUL -w "%{http_code}" http://localhost:8080/js/pool.js   # 200
```

**7. Docker Hub → repozitorij → Repository overview → Edit:** zalijepljen ažurirani `README.md` (oznaka `1.1.0`, opis igre).

Rezultat: na Docker Hubu postoje oznake `1.0.0`, `1.1.0` i `latest` (= `1.1.0`).

---

### A.3. Verzija 1.1.1 – popravak predmemorije preglednika

**Problem:** nakon prelaska na 1.1.0 naredba `pool` javljala je „naredba nije pronađena”. Preglednik je i dalje koristio stari `js/app.js` iz verzije 1.0.0, jer je nginx za `.css/.js/.svg` slao `expires 7d` (spremanje na 7 dana bez provjere).

**Privremeno rješenje za korisnika:** `Ctrl + F5` na stranici.

**1. Izmjena `nginx/default.conf`:** blok

```nginx
location ~* \.(css|js|svg)$ { expires 7d; }
```

zamijenjen je blokom:

```nginx
location ~* \.(css|js|json|svg)$ {
    add_header Cache-Control "no-cache" always;
    add_header X-Content-Type-Options "nosniff" always;
    add_header X-Frame-Options "DENY" always;
    add_header Referrer-Policy "strict-origin-when-cross-origin" always;
}
```

`no-cache` znači da preglednik datoteku smije spremiti, ali je prije svake upotrebe provjerava kod poslužitelja (ETag). Sigurnosna zaglavlja su ponovljena jer `add_header` unutar `location` bloka poništava ona iz `server` bloka.

**2. Izgradnja i objava:**

```powershell
cd $HOME\Desktop\josip-os
docker buildx build --platform linux/amd64,linux/arm64 `
  --build-arg VERSION=1.1.1 --build-arg BUILD_DATE=$(Get-Date -Format yyyy-MM-dd) `
  -t josipv19/josip-os:1.1.1 -t josipv19/josip-os:latest --push .
```

**3. Zamjena kontejnera i provjera:**

```powershell
docker rm -f josip-os
docker run -d -p 8080:8080 --name josip-os josipv19/josip-os:1.1.1
curl.exe -s -I http://localhost:8080/js/app.js | Select-String "Cache-Control"   # Cache-Control: no-cache
curl.exe -s http://localhost:8080/build-info.json                               # "verzija":"1.1.1"
```

**4. Docker Hub → Repository overview → Edit:** README ažuriran na oznaku `1.1.1`.

Rezultat: oznake `1.0.0`, `1.1.0`, `1.1.1` i `latest` (= `1.1.1`).

---

### A.4. Verzija 1.2.0 – službena pravila 8-ball i e-mail

**1. Pravila u `web/js/pool.js`** (prema WPA pravilima za 8-ball):

| Pravilo | Implementacija |
|---|---|
| Razbijanje iza linije | stanje `ruka` s ograničenjem `x ≤ LINIJA` |
| Pravilno razbijanje | pala kugla ili ≥ 4 različite kugle udarile u rub (`kugleNaRubu`), inače protivnik razbija ponovno |
| Crna 8 na razbijanju | vraća se na točku noge stola (`vratiNaStol(8)`) |
| Otvoren stol | `grupe[igrac] === null`; grupa se dodjeljuje prvom pravilno potopljenom kuglom |
| Prvi dodir | `prvaDotaknuta` mora biti iz vlastite grupe (na otvorenom stolu bilo koja osim 8) |
| Rub nakon dodira | `rubNakonDodira` ili potopljena kugla, inače faul |
| Faul | protivnik dobiva bijelu u ruku: postavlja je bilo gdje na stolu (stanje `ruka`) |
| Crna 8 | tek kad je grupa očišćena; prije udarca klik na džep (`pozvaniDzep`); prerano, krivi džep ili uz faul = poraz |

Dodano i: linija ciljanja s „duh” kuglom i smjerom pogođene kugle, ploče igrača (grupa, preostale kugle), gumb **pravila** s objašnjenjem, realističnije razbijanje (manje trenje, trokut sa sitnim odstupanjima).

**2. Stilovi** ploča igrača i prozora s pravilima na kraju `web/css/style.css` (`.pool-igraci`, `.pool-igrac`, `#pool-pravila`).

**3. E-mail kontakt** u `web/data/sadrzaj.json`:

```bash
echo -n "jvibovec@uniri.hr" | rev | base64
# cmguaXJpbnVAY2V2b2Jpdmo=  → upisano u "email_maskiran"
```

**4. Izgradnja, objava i provjera:**

```powershell
cd $HOME\Desktop\josip-os
docker buildx build --platform linux/amd64,linux/arm64 `
  --build-arg VERSION=1.2.0 --build-arg BUILD_DATE=$(Get-Date -Format yyyy-MM-dd) `
  -t josipv19/josip-os:1.2.0 -t josipv19/josip-os:latest --push .
docker rm -f josip-os
docker run -d -p 8080:8080 --name josip-os josipv19/josip-os:1.2.0
curl.exe -s http://localhost:8080/build-info.json   # "verzija":"1.2.0"
```

**5. Docker Hub → Repository overview → Edit:** README ažuriran na oznaku `1.2.0`.

Rezultat: oznake `1.0.0`, `1.1.0`, `1.1.1`, `1.2.0` i `latest` (= `1.2.0`).

---

### A.5. Verzija 1.3.0 – nove igre, gradovi i veličina terminala

**1. Zajednički prozor igara `web/js/igre/okvir.js`:** naslovna traka s gumbima *pravila*, *nova igra* i *✕*, tipka Esc, zvukovi (Web Audio) i rekordi u `localStorage`.

**2. Igre (svaka u svojoj datoteci u `web/js/igre/`):**

| Igra | Datoteka | Pravila |
|---|---|---|
| Tetris | `tetris.js` | Tetris Guideline: polje 10×20, 7-bag generator, SRS rotacija sa službenim wall kick tablicama, hold, 3 iduće kockice, duh kockica, lock delay 0,5 s (15 resetiranja), bodovi 100/300/500/800 × level, T-spin (pravilo 3 kuta) 400/800/1200/1600 × level, back-to-back ×1,5, combo 50 × n × level, meki/tvrdi pad 1/2 boda po redu, level svakih 10 linija, brzina (0,8 − (L−1)·0,007)^(L−1) s |
| 2048 | `igra2048.js` | ploča 4×4, nova pločica 2 (90 %) / 4 (10 %), spajanje najviše jednom po potezu, potez bez promjene ne vrijedi, pobjeda na 2048 uz mogućnost nastavka |
| Minolovac | `minolovac.js` | težine 9×9/10, 16×16/40, 30×16/99; mine se postavljaju nakon prvog klika (prvi klik i susjedi sigurni); zastavica/upitnik desnim klikom; chording; automatsko otvaranje praznih polja |
| Zmija | `zmija.js` | polje 20×20, hrana +1 bod i rast, zabrana okreta unatrag, zid i tijelo = kraj, brzina raste, međuspremnik za brze okrete |

**3. Naredba `grad <ime>` (`web/js/gradovi.js`):** autorski ASCII crteži znamenitosti 12 gradova i funkcija `natpis()` koja ime ispisuje vlastitim blok-fontom 5×5 (s kvačicama za Č, Ć, Š, Ž). Unos radi i bez dijakritika (`grad sibenik`).

**4. `web/js/app.js`:**
- naredbe s argumentima (`naredbeSArgumentima`): `grad`, `terminal`, `font`
- nove naredbe: `tetris`, `2048`, `minolovac`, `zmija`, `gradovi`; ažurirani `igre`, `help`, `ls`
- `postaviTerminal()`: klase `vel-mali/srednji/veliki/puni`, CSS varijabla `--term-font`, spremanje u `localStorage`; Esc izlazi iz punog zaslona

**5. `web/index.html`:** učitavanje novih skripti (`js/igre/okvir.js`, `tetris.js`, `igra2048.js`, `minolovac.js`, `zmija.js`, `js/gradovi.js`). **`web/css/style.css`:** stilovi prozora igara, ploče 2048, polja minolovca, veličina terminala i ASCII crteža.

**6. Izgradnja, objava i provjera:**

```powershell
cd $HOME\Desktop\josip-os
docker buildx build --platform linux/amd64,linux/arm64 `
  --build-arg VERSION=1.3.0 --build-arg BUILD_DATE=$(Get-Date -Format yyyy-MM-dd) `
  -t josipv19/josip-os:1.3.0 -t josipv19/josip-os:latest --push .
docker rm -f josip-os
docker run -d -p 8080:8080 --name josip-os josipv19/josip-os:1.3.0
curl.exe -s http://localhost:8080/build-info.json                                  # "verzija":"1.3.0"
curl.exe -s -o NUL -w "%{http_code}" http://localhost:8080/js/igre/tetris.js       # 200
```

**7. Docker Hub → Repository overview → Edit:** README ažuriran na oznaku `1.3.0`.

Rezultat: oznake `1.0.0`, `1.1.0`, `1.1.1`, `1.2.0`, `1.3.0` i `latest` (= `1.3.0`).

---

### A.6. Verzija 1.3.1 – grad Poreč

**1. `web/js/gradovi.js`:** u objekt `G` dodan je zapis `porec` (ime „Poreč”, znamenitost „Eufrazijeva bazilika (UNESCO)”, autorski ASCII crtež zvonika i pročelja bazilike). Ključ je bez dijakritika, pa rade i `grad porec` i `grad Poreč`; natpis koristi kvačicu za Č iz blok-fonta.

**2. Izgradnja, objava i provjera:**

```powershell
cd $HOME\Desktop\josip-os
docker buildx build --platform linux/amd64,linux/arm64 `
  --build-arg VERSION=1.3.1 --build-arg BUILD_DATE=$(Get-Date -Format yyyy-MM-dd) `
  -t josipv19/josip-os:1.3.1 -t josipv19/josip-os:latest --push .
docker rm -f josip-os
docker run -d -p 8080:8080 --name josip-os josipv19/josip-os:1.3.1
curl.exe -s http://localhost:8080/build-info.json                        # "verzija":"1.3.1"
curl.exe -s http://localhost:8080/js/gradovi.js | Select-String "porec"   # zapis postoji
```

Na stranici: terminal → `grad porec`.

**3. Docker Hub → Repository overview → Edit:** README ažuriran na oznaku `1.3.1`.

Rezultat: oznake `1.0.0`, `1.1.0`, `1.1.1`, `1.2.0`, `1.3.0`, `1.3.1` i `latest` (= `1.3.1`).

---

### A.7. Verzija 1.4.0 – MMOS lab u terminalu

Cilj: sve naredbe s laboratorijskih vježbi MMOS 02–09 mogu se isprobati izravno u terminalu stranice. Docker je simuliran u pregledniku, ali **pamti stanje** i slijedi pravila s vježbi.

**1. Nove datoteke u `web/js/lab/`:**

| Datoteka | Sadržaj |
|---|---|
| `jezgra.js` | registar naredbi, rastavljanje retka (navodnici), `&&` ulančavanje, `\| grep [-A n] uzorak` (izvan navodnika), ispis tablica, prompt koji se mijenja unutar kontejnera |
| `mreza.js` | **V02:** točni kalkulatori `subnet`, `podijeli`, `bin2ip`, `ip2bin`, `privatna` (RFC 1918, loopback, APIPA, CGNAT, multicast), `ipv6` (proširivanje i skraćivanje po RFC 5952, vrste adresa, prefiksi); `ipconfig /all`, `ifconfig`, `ip addr`, `ping`, `tracert`/`traceroute`, `netstat`, `ss`, `nslookup`/`dig` (stvarni DNS preko DNS-over-HTTPS) |
| `linux.js` | **V03:** virtualni datotečni sustav (`ls`, `pwd`, `cd`, `mkdir -p`, `touch`, `cat`, `echo >`/`>>`, `rm`), `uname -a`, `df -h`, `free -h`, `top`, `uptime`; `/usr/share/nginx/html` sadrži stvarne datoteke stranice; **V05:** `figlet`; naredba `vjezbe` |
| `docker.js` | **V04–V09:** simulirani Docker (vidi tablicu ispod), predlošci Dockerfilea (`dockerfile primjer1`, `minimalni`, `web`, `compose`…) |

**2. Ponašanje simuliranog Dockera (kao na vježbama):**

| Vježba | Što radi |
|---|---|
| V04 | `pull`, `run` (`-d`, `-it`, `--rm`, `--name`), `ps [-a] [-q]`, `images`, `start`/`stop`/`kill`/`restart`/`logs`/`attach`; `rmi` slike u upotrebi → *conflict … must force*; `rm` pokrenutog → greška; `container/image prune [-a]`; `$(docker ps -aq)` |
| V05 | `docker build -t ime:tag .` čita **Dockerfile iz virtualnog direktorija** (FROM, RUN, COPY, ADD, WORKDIR, CMD, ENTRYPOINT, ENV, ARG, USER, EXPOSE); greške kao na vježbi: `COPY` URL-a, `apt-get install` bez `update`, `CMD ["cat /etc/fedora-release"]`, `figlet` bez instalacije; ENTRYPOINT + CMD + argumenti; `docker history` |
| V06 | `docker network ls/create/rm/inspect/connect/disconnect`; zadana bridge mreža: kontejneri se vide **samo po IP-u**; korisnička mreža: **ugrađeni DNS 127.0.0.11, rade imena**; `none` bez adrese, `host` na portu 80; `-p` s provjerom zauzetog porta; `docker exec -it Jen bash` → ljuska u kontejneru (`curl Roy`, `ping` tek nakon `apt-get update` i `apt-get install iputils-ping`, `cat /etc/resolv.conf`, promjena `index.html`); volumeni (`-v`, `--mount`, `:ro`, `docker volume …`), podaci preživljavaju `--rm` |
| V08 | `docker login`, `docker tag`, `docker push korisnik/repo:tag` (bez prijave → *denied*), `docker logout` |
| V09 | `docker compose up -d/ps/logs/exec/down [-v]` (nginx + postgres), `docker swarm init/leave --force`, overlay mreža, `docker service create --replicas`/`ls`/`ps`/`scale`/`rm`, round-robin `wget` petlja, `docker node ls`; `kubectl get nodes/ns/deploy,po,svc`, `apply -f .`, `delete -f .`, `port-forward` |

**3. Izmjene postojećih datoteka:** `web/index.html` učitava četiri nove skripte; `web/js/app.js` prosljeđuje nepoznate naredbe laboratoriju, prikazuje prompt iz laba (npr. `josip@kontejner:~/primjer1$` ili `root@<id>:/#`), a stare naredbe `ls` i `docker ps` zamijenjene su laboratorijskima.

**4. Primjer provjere (vježba 06) u terminalu stranice:**

```
docker run --name Jen -d nginx
docker run --name Roy -d nginx
docker exec -it Jen bash
curl Roy                 → Could not resolve host: Roy   (zadana bridge mreža)
exit
docker network create ITcrowd
docker rm -f Jen Roy
docker run --name Jen --network ITcrowd -d nginx
docker run --name Roy --network ITcrowd -d nginx
docker exec -it Jen bash
curl Roy                 → Welcome to nginx!             (korisnička mreža, DNS radi)
```

**5. Izgradnja, objava i provjera:**

```powershell
cd $HOME\Desktop\josip-os
docker buildx build --platform linux/amd64,linux/arm64 `
  --build-arg VERSION=1.4.0 --build-arg BUILD_DATE=$(Get-Date -Format yyyy-MM-dd) `
  -t josipv19/josip-os:1.4.0 -t josipv19/josip-os:latest --push .
docker rm -f josip-os
docker run -d -p 8080:8080 --name josip-os josipv19/josip-os:1.4.0
curl.exe -s http://localhost:8080/build-info.json                               # "verzija":"1.4.0"
curl.exe -s -o NUL -w "%{http_code}" http://localhost:8080/js/lab/docker.js     # 200
```

**6. Docker Hub → Repository overview → Edit:** README ažuriran na oznaku `1.4.0`.

Rezultat: oznake `1.0.0`, `1.1.0`, `1.1.1`, `1.2.0`, `1.3.0`, `1.3.1`, `1.4.0` i `latest` (= `1.4.0`).

### A.8. Verzija 1.5.0 – više stranica i kreativne naredbe

Cilj: (1) klik na logo **◆ Josip OS** vraća na početnu; (2) svaka kategorija u navigaciji postaje **zasebna stranica** umjesto skoka na dio iste stranice; (3) početna postaje pregled svega što stranica nudi; (4) nove kreativne naredbe koje pokazuju gradivo MMOS-a.

**1. Pet stranica umjesto jedne** (`web/`):

| Datoteka | Što je novo |
|---|---|
| `index.html` | početna: ime, potpis, uvod, brojke (5 stranica, 100+ naredbi, 5 igara + kviz, 13 gradova, 2 arhitekture) i **7 kartica** koje vode na sve dijelove stranice |
| `o-meni.html` | nova stranica: tekst o meni, činjenice, vještine |
| `terminal.html` | nova stranica: terminal + šalabahter sa 7 kategorija naredbi (klik pokreće naredbu) |
| `projekti.html` | nova stranica: projekti, „kako je nastala ova stranica” u 6 koraka, igre s gumbom „igraj” |
| `kontakt.html` | nova stranica: maskirani e-mail, poveznice, obrazac za poruku (otvara program za e-poštu, `mailto:`), „o ovoj stranici” |

Zajednička navigacija `početna · o_meni · terminal · projekti · kontakt`; logo je poveznica na `index.html`, a trenutna stranica je označena (`aria-current="page"`). Poveznica oblika `terminal.html?naredba=put` otvara terminal i odmah pokreće naredbu, pa kartice na početnoj vode ravno na animaciju ili lab.

**2. Nove naredbe** (`web/js/zabava.js`):

| Naredba | Što radi | Veza s gradivom |
|---|---|---|
| `put` | animacija: preglednik → DNS → Render → kontejner → nginx → natrag, uz **stvarno mjerenje** `GET /health` i čitanje sigurnosnih zaglavlja | DNS (port 53), HTTPS, port 8080, neprivilegirani korisnik |
| `slojevi` | toranj slojeva slike iz našeg Dockerfilea (sloj s datotekama / metapodaci / bazna slika) | Docker slojevi, `docker history` |
| `kontejner` | JSON kao `docker inspect`: verzija i ID iz `build-info.json`, health, zaglavlja | HEALTHCHECK, `build-info.json` iz Dockerfilea |
| `kviz` | 10 od 18 pitanja (podmreže, RFC 1918, IPv6, Docker, mreže, volumeni, swarm, kubectl), objašnjenja, ocjena 1–5, rekord; tipke 1–4 | vježbe 02–09 |
| `vrijeme <grad>` | stvarna prognoza (Open-Meteo API, bez ključa) s ASCII ikonom; 13 gradova ili bilo koje mjesto preko geokodiranja | rad s javnim API-jem iz kontejnera |
| `startx` | radna površina: ikone, pomični prozori, Start izbornik, programska traka, sat; Esc za izlaz | grafičko sučelje nad terminalom |
| `kava`, `fjaka`, `matrix`, `hack` | animacije za zabavu (`neofetch` nakon `kava` pokazuje razinu kofeina) | – |
| `tema crt`, `tema svijetla/tamna` | izgled starog CRT monitora (linije, vinjeta, treperenje) | – |
| `sudo rm -rf /` | *kernel panic*, odbrojavanje i ponovno pokretanje (boot zaslon) | nepromjenjivost slike |

**3. Izmjene postojećih datoteka:** `web/js/app.js` (radi na svim stranicama: elementi koji ne postoje na stranici se preskaču; nove naredbe; parametar `?naredba=`; gumbi šalabahtera i igara; obrazac za poruku), `web/css/style.css` (stilovi stranica, šalabahtera, kviza, animacija, radne površine i CRT teme), `web/js/lab/linux.js` (nove datoteke u virtualnom `/usr/share/nginx/html`), `web/data/sadrzaj.json` (poveznice projekata na nove stranice; uklonjena privremena GitHub poveznica, dodana adresa na Renderu).

**4. Lokalno testiranje prije objave** (nginx + preglednik bez glave): svih pet stranica vraća 200, nema grešaka u konzoli, sve nove naredbe rade, `terminal.html?naredba=whoami` pokreće naredbu, gumb „igraj” otvara Tetris.

**5. Izgradnja, objava i provjera** (terminal u Docker Desktopu):

```powershell
cd $HOME\Desktop\josip-os
docker buildx build --platform linux/amd64,linux/arm64 --build-arg VERSION=1.5.0 --build-arg BUILD_DATE=2026-12-13 -t josipv19/josip-os:1.5.0 -t josipv19/josip-os:latest --push .
docker rm -f josip-os
docker run -d -p 8080:8080 --name josip-os josipv19/josip-os:1.5.0
curl.exe -s http://localhost:8080/build-info.json        # "verzija":"1.5.0"
foreach($f in 'o-meni.html','terminal.html','projekti.html','kontakt.html','js/zabava.js'){ $f + ' ' + (curl.exe -s -o NUL -w '%{http_code}' http://localhost:8080/$f) }   # sve 200
```

**6. Render:** servis `josip-os` → **Settings → Image → Edit** → Image URL `docker.io/josipv19/josip-os:1.5.0` → **Connect**. Render odmah pokreće novu objavu. Provjera: podnožje na https://josip-os.onrender.com prikazuje `josipv19/josip-os:1.5.0`, a `vrijeme split` vraća stvarnu prognozu.

**7. Docker Hub → Repository overview → Edit → Update:** README ažuriran (pet stranica, nove naredbe, oznaka `1.5.0`).

Rezultat: oznake `1.0.0` … `1.4.0`, `1.5.0` i `latest` (= `1.5.0`).

### A.9. Verzija 1.6.0 – gost, jezik jski, nove igre i Linux

Cilj: (1) posjetitelj je **gost** na sustavu; (2) više igara s pravilima; (3) izbornik na mobitelu kao **hamburger**; (4) više stvarnih Linux naredbi; (5) vlastiti način izlaska iz terminala; (6) **vlastiti izmišljeni jezik** za naredbe.

**1. Gost umjesto vlasnika.** Prompt je sada `gost@josip-os:~$`, kućni direktorij `/home/gost`, `whoami` → `gost`, `id` → `uid=1000(gost)`, a `who am i` otkriva tko je napravio sustav. Promjena je u `web/js/lab/jezgra.js` (prompt), `web/js/lab/linux.js` (direktorij, vlasnik datoteka) i u HTML-u terminala.

**2. Jezik jski** (nova datoteka `web/js/jski.js`). Mali programski jezik s hrvatskim ključnim riječima i vlastitim tumačem (leksička analiza → sintaksno stablo → izvođenje, s ograničenjem od 200 000 koraka protiv beskonačnih petlji):

```
# dockerhub.jos – FizzBuzz, ali kontejnerski
neka i = 1
dok i <= 15 {
  ako i % 15 == 0 { ispiši "DockerHub" }
  inače ako i % 3 == 0 { ispiši "Docker" }
  inače ako i % 5 == 0 { ispiši "Hub" }
  inače { ispiši i }
  neka i = i + 1
}
```

| Element | jski |
|---|---|
| varijabla, ispis | `neka x = 5`, `ispiši "x je", x` |
| uvjet | `ako … { } inače ako … { } inače { }` |
| petlje | `dok uvjet { }`, `ponovi 3 puta { }` |
| funkcije | `funkcija ime(a, b) { vrati a + b }` (i rekurzija) |
| operatori | `+ - * / % ^`, `== != < > <= >=`, `i ili ne`, `"ab" * 3` |
| ugrađene funkcije | `slučajno`, `duljina`, `velika`, `mala`, `korijen`, `zaokruži`, `tekst`, `broj`, `sada` |
| greške | na hrvatskom s brojem retka, npr. *Greška (redak 3): nepoznata varijabla 'y'* |

Pokretanje: `jski datoteka.jos`, `jski -e "ispiši 6*7"`, `jski` (interaktivni način s promptom `jski>`, višeredni blokovi, `izlaz`), `jski pomoć`. U `/home/gost` su primjeri `pozdrav.jos`, `dockerhub.jos`, `podmreza.jos` (koliko računala stane u /24…/30) i `kocka.jos`.

**3. Četiri nove igre** (`web/js/igre/`), svaka s gumbom „pravila” i rekordom:

| Igra | Naredba | Pravila |
|---|---|---|
| Četiri u nizu | `cetiri` | 7×6, žeton pada na dno, 4 u nizu (vodoravno, okomito, dijagonalno), puna ploča = neriješeno; računalo igra minimaxom s alfa-beta rezanjem ili 2 igrača |
| Parovi | `parovi` | 16 karata / 8 parova, okreću se dvije po potezu, cilj što manje poteza (najmanje 8) |
| Vješala | `vjesala` | pojmovi iz MMOS-a i gradovi, hrvatska abeceda (Č, Ć, Đ, Š, Ž), 6 pogrešaka = poraz |
| Pong | `pong` | kut odbijanja ovisi o mjestu udarca, loptica ubrzava, servis prema igraču koji je izgubio poen, prvi do 11 |

**4. Linux naredbe i cijevi.** `web/js/lab/jezgra.js` sada podržava opće cijevi (`|`) s filterima `grep` (`-i -v -n -c -A`), `head`, `tail`, `wc`, `sort` (`-r -n`), `uniq -c`, `nl`, `rev`, `tr`. Primjer: `cat gradovi.txt | sort | uniq -c | sort -rn | head -3`. U `web/js/lab/linux.js` su dodane naredbe `head`, `tail`, `wc`, `sort`, `uniq`, `grep`, `nl` nad datotekama, te `cp`, `mv`, `find -name/-type`, `tree`, `ps aux`, `kill` (PID 1 je nginx i ne smije se ubiti), `cal`, `env`/`export`, `man` (priručnik, `man -k`), `which`, `id`, `w`, `cowsay`, `fortune` (hrvatske poslovice u IT izdanju), `sl`, `base64 [-d]`, `sha256sum` (Web Crypto API), `apk`, `lscpu`. Naredba `history` je dodana kao sinonim za `povijest`.

**5. Vlastiti izlaz iz terminala.** `exit` (ili `logout`, `odjava`, `shutdown`, `ajde bok`, `laku noć`) pokreće animirano gašenje u stilu systemd-a (odjava gosta, zaustavljanje nginx workera, *Exited (0)*). Slijedi ekran „Hvala na posjeti!” s gumbom `docker start josip-os` koji ponovno pokreće sustav s boot zaslonom. `reboot` ponovno pokreće sustav odmah.

**6. Mobitel i dijeljenje.** Na zaslonima užim od 700 px izbornik se skriva iza gumba ☰ (hamburger) i otvara kao padajući popis; animirani križić ga zatvara. Svaka stranica ima Open Graph oznake i sliku `og.png` (1200×630), pa poveznica poslana porukom prikazuje naslov i sličicu.

**7. Testiranje prije objave** (lokalni nginx + preglednik bez glave, računalo i mobitel 390×844): sve naredbe iz ovog poglavlja daju očekivan izlaz, `jski dockerhub.jos` ispisuje točan niz, Četiri u nizu odgovara potezom računala, na mobitelu nijedna stranica nije šira od ekrana, nema grešaka u konzoli.

**8. Izgradnja, objava i provjera** (terminal u Docker Desktopu):

```powershell
cd $HOME\Desktop\josip-os
docker buildx build --platform linux/amd64,linux/arm64 --build-arg VERSION=1.6.0 --build-arg BUILD_DATE=2026-12-13 -t josipv19/josip-os:1.6.0 -t josipv19/josip-os:latest --push .
docker rm -f josip-os
docker run -d -p 8080:8080 --name josip-os josipv19/josip-os:1.6.0
curl.exe -s http://localhost:8080/build-info.json        # "verzija":"1.6.0"
foreach($f in 'js/jski.js','js/igre/cetiri.js','js/igre/pong.js','og.png'){ $f + ' ' + (curl.exe -s -o NUL -w '%{http_code}' http://localhost:8080/$f) }   # sve 200
```

**9. Render:** Settings → Image → Edit → `docker.io/josipv19/josip-os:1.6.0` → Connect (nova objava se pokreće sama). **Docker Hub:** Repository overview → Edit → README za `1.6.0` → Update.

Rezultat: oznake `1.0.0` … `1.6.0` i `latest` (= `1.6.0`).

### A.10. Verzija 1.7.0 – višefazni Dockerfile, crtanje u jeziku jski i slike zaslona

Cilj: (1) naprednija Docker slika; (2) jezik jski dobiva naredbe za crtanje, viceve i lijepe poruke, popis naredbi s objašnjenjima i vlastiti izlaz `čao`; (3) vodič za profesora; (4) dokumentacija sa slikama zaslona i tablicom zahtjeva.

**1. Višefazni Dockerfile.** Dodana je prva faza `minifikacija` (vidi 5.3):

```dockerfile
FROM --platform=$BUILDPLATFORM node:22-alpine AS minifikacija
WORKDIR /src
RUN npm install --global esbuild@0.24.2
COPY web/ ./web/
RUN find web -name '*.js'  -exec esbuild {} --minify --outfile={} --allow-overwrite \; \
 && find web -name '*.css' -exec esbuild {} --minify --outfile={} --allow-overwrite \;
...
COPY --from=minifikacija --chown=101:101 /src/web/ /usr/share/nginx/html/
```

| | prije | poslije |
|---|---|---|
| JS + CSS (nesažeto) | 337 KB | 242 KB (−28 %) |
| JS + CSS (gzip, prijenos) | 105 KB | 87 KB (−18 %) |

Faza se izvodi na arhitekturi računala koje gradi (`--platform=$BUILDPLATFORM`), jer je rezultat običan tekst. Zato izgradnja za `arm64` ne emulira Node.js. U `.dockerignore` su dodani `slike/`, `*.docx` i `*.pdf`. Prije objave minificirana verzija je testirana u pregledniku: sve stranice, igre, jski i vodič rade bez grešaka u konzoli.

**2. jski 1.1** (`web/js/jski.js`):

| Naredba | Što radi |
|---|---|
| `nacrtaj srce` | crta oblik: `srce`, `jelka`, `zvijezda`, `romb`, `krug` |
| `nacrtaj srce od "Josip"` | isti oblik, ispunjen slovima zadane riječi |
| `nacrtaj kit` | gotovi crteži: `kit`, `sunce`, `mačka`, `kuća`, `brod`, `kava`, `robot`, `raketa`, `cvijet`, `kontejner` |
| `nacrtaj natpis "Bok"` | veliki natpis od blokova |
| `nacrtaj popis` | popis svega što se može nacrtati |
| `vic` | nasumični vic (o programiranju, Dockeru, mrežama i fjaki) |
| `uljepšaj` / `kompliment` | poruka koja uljepša dan, s pozdravom prema dobu dana |
| `help` / `pomoć` | popis svih naredbi jezika s kratkim objašnjenjem |
| `čao` | izlaz iz interaktivnog načina (`izlaz` samo podsjeti da se izlazi s `čao`) |

Iste naredbe rade i izravno u terminalu (`nacrtaj kit`, `vic`, `kompliment`) i u programima `.jos`.

**3. Naredba `profesor`.** Vođeni obilazak od 30 sekundi: stvarni podaci kontejnera, slojevi slike, kalkulator podmreže, Linux cijev, crtež u jeziku jski i ASCII grad, sve se izvodi automatski. U šalabahteru je nova kategorija „Za profesora”.

**4. Dokumentacija.** Na početak je dodana tablica *Ispunjenost zahtjeva* (zahtjev → što je napravljeno → poglavlje). Dodano je šest slika zaslona (mapa `slike/`): početna, terminal na javnoj adresi, mobitel, izgradnja u Docker Desktopu, Docker Hub i Render. Poglavlje 5.3 sadrži cijeli novi Dockerfile.

**5. Izgradnja, objava i provjera** (terminal u Docker Desktopu, slika 4):

```powershell
cd $HOME\Desktop\josip-os
docker buildx build --platform linux/amd64,linux/arm64 --build-arg VERSION=1.7.0 --build-arg BUILD_DATE=2026-12-13 -t josipv19/josip-os:1.7.0 -t josipv19/josip-os:latest --push .
docker rm -f josip-os
docker run -d -p 8080:8080 --name josip-os josipv19/josip-os:1.7.0
curl.exe -s http://localhost:8080/build-info.json      # "verzija":"1.7.0"
docker images josipv19/josip-os:1.7.0                   # veličina slike
docker history josipv19/josip-os:1.7.0                  # slojevi: COPY /src/web/ iz faze minifikacija
```

**6. Render:** Settings → Image → Edit → `docker.io/josipv19/josip-os:1.7.0` → Connect (slika 6). Provjera: podnožje stranice prikazuje `josipv19/josip-os:1.7.0`, a `terminal.html?naredba=nacrtaj srce od "MMOS"` crta srce (slika 2). **Docker Hub:** Repository overview → Edit → README za `1.7.0` → Update (slika 5).

Rezultat: oznake `1.0.0` … `1.7.0` i `latest` (= `1.7.0`).

### A.11. Verzija 1.7.1 – naredba `jski`, crteži i vicevi samo unutar jezika

Cilj: crteži, vicevi i lijepe poruke pripadaju **mom programskom jeziku**, a ne običnoj ljusci; jezik se pokreće kraćom naredbom **`jski`**.

**1. Promjene u `web/js/app.js`:**

| Prije (1.7.0) | Sada (1.7.1) |
|---|---|
| `jski` | **`jski`** (interaktivni način, prompt `jski>`); stari, dulji naziv naredbe samo podsjeti na novu |
| `jski dockerhub.jos`, `jski -e "…"` | `jski dockerhub.jos`, `jski -e '…'` |
| `nacrtaj`, `vic`, `kompliment` radili su i u ljusci | rade **samo unutar `jski`** (i u programima `.jos`); u ljusci ispišu uputu: *Upiši jski, pa onda: vic* |

Primjer:

```
gost@josip-os:~$ jski
jski 1.2 – interaktivni način. Probaj: nacrtaj srce od "Josip" · vic · uljepšaj · help · izlaz: čao
jski> help                      ← sve naredbe jezika s kratkim objašnjenjem
jski> nacrtaj srce od "Josip"   ← srce sastavljeno od slova riječi
jski> vic
jski> uljepšaj
jski> čao
Čao! 👋 Vidimo se u jeziku jski. Natrag u ljusci.
```

**2. Šalabahter** (`web/terminal.html`): kategorija *Unutar jskija: crteži, vicevi, lijepe poruke* ima isprekidani okvir. Klik na takvu naredbu prvo otvori `jski`, pa je izvede, a `čao` zatvara jezik. Vodič `profesor` crta srce naredbom `jski -e 'nacrtaj srce od "MMOS"'`. Ažurirani su i `man jski`, `help` i kartica na početnoj stranici.

**3. Test prije objave** (minificirana verzija, kao u slici): `vic` u ljusci → uputa; `jski` → `vic`, `nacrtaj romb od "ab"`, `uljepšaj`; `izlaz` → podsjetnik; `čao` → povratak u ljusku; klik na naredbe u šalabahteru; nema grešaka u konzoli.

**4. Izgradnja i objava:** isti postupak kao u A.10, s oznakom `1.7.1`; Render → Image URL `docker.io/josipv19/josip-os:1.7.1`; README na Docker Hubu ažuriran.

### A.12. Verzija 1.7.2 – `upomoc`: kratak popis naredbi u jskiju

Cilj: kad korisnik u jskiju zatraži pomoć, treba dobiti **kratak popis naredbi** koje može koristiti, svaku s jednim redom objašnjenja, a ne detaljna pravila jezika.

**1. Nova naredba `upomoc`** (`web/js/jski.js` → `UPOMOC`, `web/js/app.js`). Radi i s `help` te `upomoć`, a izvana kao `jski upomoc`:

```
jski> upomoc
Naredbe jezika jski 🇭🇷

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
  čao                       izlaz iz jskija
```

**2. `sintaksa`.** Prijašnji dugi ispis (operatori, ugrađene funkcije, primjeri blokova) sada se dobiva naredbom `sintaksa`, za one koji žele programirati.

**3. Ostalo.** Uvodna poruka jskija spominje `upomoc`. U šalabahteru je gumb `upomoc` umjesto `help`. Ažurirani su `help` u ljusci i `man jski`.

**4. Test, izgradnja i objava:** test minificirane verzije (`upomoc`, `help`, klik na gumb `upomoc`, bez grešaka u konzoli); zatim isti postupak kao u A.10 s oznakom `1.7.2`, Render → `docker.io/josipv19/josip-os:1.7.2`, README na Docker Hubu ažuriran.

---

### A.13. Verzija 1.8.0 – dorade nakon vanjskog pregleda

Cilj: rad je dan na pregled drugom AI asistentu (ChatGPT). Ugrađene su opravdane primjedbe o točnosti tehničkih tvrdnji, usklađenosti verzija i duljini dokumentacije.

| Primjedba | Što je promijenjeno | Datoteke |
|---|---|---|
| Nasumični `id` iz Dockerfilea prikazivan je kao „ID kontejnera” | prikazuje se kao **OznakaIzgradnje**, uz napomenu da je ista za sve kontejnere iz iste slike | `web/js/zabava.js`, `Dockerfile` (komentar) |
| Uspješan `/health` prikazivan je kao Dockerov status `healthy` | prikazuje se kao **HTTP provjera: uspješna**; Dockerov status se provjerava s `docker inspect` | `web/js/zabava.js` |
| Dockerfile i dokumentacija nisu imali istu verziju | zadani `ARG VERSION=1.8.0`, primjeri u Dockerfileu, README-u i dokumentaciji usklađeni | `Dockerfile`, `README.md`, dokumentacija |
| `org.opencontainers.image.created` je imao samo datum | `BUILD_DATE` u obliku RFC 3339 (npr. `2026-12-13T18:17:49Z`); podnožje ga prikazuje kao `2026-12-13 18:17 UTC` | `Dockerfile`, `web/js/app.js` |
| Domena je na stranici Projekti opisana kao već postavljena | piše da je zatražena i čeka odobrenje; aktivna adresa je `josip-os.onrender.com`; 9.2 je označeno kao planirani postupak | `projekti.html`, README, dokumentacija |
| Upute su miješale Bash i PowerShell | glavni postupak je u **PowerShellu** (`curl.exe`, `$datum`, `;`) | dokumentacija, README |
| Tvrdnja o portovima ispod 1024 bila je preapsolutna | „obično traže posebne ovlasti”; 8080 je zadani port slike nginx-unprivileged | kviz, `nginx/default.conf`, `Dockerfile`, dokumentacija |
| Nedostajala je datoteka licence | dodana `LICENSE` (MIT) | `LICENSE` |
| Dokumentacija je izgledala kao dnevnik razvoja | poglavlje 12 skraćeno na tablicu i važnije probleme; dnevnik premješten u ovaj Dodatak | dokumentacija |

Dodane kreativne dorade:

- Naredba `slojevi` prikazuje **obje faze** izgradnje (Node/esbuild i nginx).
- Šalabahter ima legendu i oznake **stvarni zahtjev** / **simulacija**.
- Na stranici Terminal je gumb **▶ Obilazak projekta**, a na početnoj gumb „obilazak projekta”. Obilazak pokazuje napredak (1/6 … 6/6) i zaustavlja se tipkom **Esc** ili naredbom `stop`.

Izgradnja i objava (PowerShell, terminal u Docker Desktopu):

```powershell
$datum = (Get-Date).ToUniversalTime().ToString('yyyy-MM-ddTHH:mm:ssZ')
docker buildx build --platform linux/amd64,linux/arm64 --build-arg VERSION=1.8.0 --build-arg BUILD_DATE=$datum -t josipv19/josip-os:1.8.0 -t josipv19/josip-os:latest --push .
docker rm -f josip-os; docker run -d -p 8080:8080 --name josip-os josipv19/josip-os:1.8.0
curl.exe -s http://localhost:8080/build-info.json    # "verzija":"1.8.0","izgradeno":"2026-12-13T18:17:49Z"
```

Render → Settings → Image → Edit → `docker.io/josipv19/josip-os:1.8.0` → Connect. Docker Hub → Repository overview → README za `1.8.0` → Update. Provjera: podnožje na https://josip-os.onrender.com prikazuje `josipv19/josip-os:1.8.0 · izgrađeno 2026-12-13 18:17 UTC`.

### A.14. Verzija 1.8.1 – završno usklađivanje nakon drugog pregleda

Drugi vanjski pregled (ChatGPT) usporedio je dokumentaciju, paket i izvorni kod. Nije dodana nova funkcionalnost, nego je sve usklađeno na jednu verziju.

| Primjedba | Promjena u 1.8.1 |
|---|---|
| U vanjskoj ZIP arhivi bili su stariji Dockerfile i README (1.7.0) | Paket sadrži samo jednu kopiju izvornog koda, u mapi `izvorni_kod/` |
| LICENSE je bio u repozitoriju, ali ne i u slici | `COPY --chown=101:101 LICENSE /usr/share/nginx/html/LICENSE`, pa je licenca dostupna na `/LICENSE` |
| Naredba za masovnu zamjenu teksta u poglavlju 2 mogla je oštetiti slike i dokumente | Uklonjena; zamjena korisničkog imena radi se samo u tekstualnim datotekama |
| Upute za izgradnju nisu jasno govorile iz koje mape se gradi | Poglavlje 3 kreće od raspakiranog paketa i `Set-Location ...\izvorni_kod` |
| Opis naredbe `kontejner` („stvarni podaci kontejnera”) bio je preopćenit | „metapodaci izgradnje, HTTP provjera i zaglavlja odgovora”; isti tekst u obilasku (`profesor`) |
| Komentar uz EXPOSE | Precizniji: `-p` objavljuje port kontejnera na računalu domaćinu |

Izgradnja i objava (Docker Desktop, PowerShell, mapa s Dockerfileom):

```powershell
$datum = (Get-Date).ToUniversalTime().ToString('yyyy-MM-ddTHH:mm:ssZ')
docker buildx build --platform linux/amd64,linux/arm64 --build-arg VERSION=1.8.1 --build-arg BUILD_DATE=$datum -t josipv19/josip-os:1.8.1 -t josipv19/josip-os:latest --push .
docker rm -f josip-os; docker run -d -p 8080:8080 --name josip-os josipv19/josip-os:1.8.1
curl.exe -s http://localhost:8080/build-info.json    # "verzija":"1.8.1","izgradeno":"2026-12-13T20:52:07Z"
curl.exe -s -o NUL -w '%{http_code}' http://localhost:8080/LICENSE   # 200
docker exec josip-os whoami                          # nginx (ne root)
```

Render → Settings → Image → Edit → `docker.io/josipv19/josip-os:1.8.1` → Connect. Docker Hub → Repository overview → README za `1.8.1` → Update. Provjera: podnožje na https://josip-os.onrender.com prikazuje `josipv19/josip-os:1.8.1 · izgrađeno 2026-12-13 20:52 UTC`, a https://josip-os.onrender.com/LICENSE preuzima datoteku MIT licence (HTTP 200).

### A.15. Dokumentacija: izrada aplikacije korak po korak

Slika i stranica se nisu mijenjale (i dalje `1.8.1`). U glavni dokument dodano je poglavlje **4.3. Izrada aplikacije korak po korak**, kako bi svatko mogao ponoviti i izradu same web aplikacije, a ne samo njezino pakiranje u Docker i objavu:

- kostur HTML stranice, CSS teme i hamburger izbornik, učitavanje sadržaja iz JSON-a (sa zaštitom od XSS-a), animirana scena, terminal i način na koji izvršava naredbe;
- primjeri koje čitatelj može sam dodati: naredba bez argumenta (`pozdrav`), naredba s argumentom (`kocka 20`), cijela nova igra na zajedničkom prozoru (`pismoglava`), Linux naredba u labu koja radi i u cijevi (`datum | wc -l`) te novi crtež u jeziku jski (`nacrtaj riba`);
- veza s Dockerom preko `build-info.json` i popis provjera prije izgradnje slike.

Svi primjeri isprobani su na kopiji stranice u pregledniku (Chromium) bez JavaScript grešaka. Predana aplikacija ih ne sadrži, jer služe kao vježba za čitatelja.

Nakon vanjskog pregleda poglavlje 4.3 dodatno je usklađeno s kodom: HTML primjer sadrži obavezni boot zaslon (`#boot`, `#boot-log`, `#boot-skip`); navedeno je da se stranice razlikuju i metapodacima i skriptama; biljar je izdvojen kao igra s vlastitom izvedbom (ne koristi `okvir.js`); opis brojača koraka u jeziku jski više ne tvrdi potpunu zaštitu od zamrzavanja. Primjer u poglavlju 11 (nova verzija) sada koristi oznaku `1.8.2`, jer je `1.8.1` predana verzija.

### A.16. Verzija 1.8.2 – jezik se svugdje zove jski

Jezik se u terminalu već pokretao naredbom `jski`, ali je na stranicama, u ispisima i u dokumentaciji imao i dulji naziv. Sada se svugdje zove samo **jski**:

| Gdje | Promjena |
|---|---|
| terminal (`app.js`) | `help`, pozdravna poruka jezika (`jski 1.2 – interaktivni način`), poruke pri izlazu (`Izašao si iz jezika jski`), uputa kad se `nacrtaj`/`vic` upišu izvan jezika, obilazak `profesor` |
| tumač | datoteka preimenovana u `js/jski.js`, objekt u kodu je `Jski`; `sintaksa` ispisuje „Sintaksa jezika jski” |
| MMOS lab (`linux.js`) | `man jski`, komentar u `pozdrav.jos`, popis datoteka u `/usr/share/nginx/html/js` |
| stranice | kartica na početnoj „Jezik jski”, kategorija u šalabahteru „Jezik jski” |
| dokumentacija | glavni dokument, ovaj dodatak i README (Docker Hub i u slici) |

Stari dulji naziv naredbe više ne postoji. Radi jednostavnosti ovaj dnevnik i u opisima starijih verzija koristi naziv jski.

```powershell
$datum = (Get-Date).ToUniversalTime().ToString('yyyy-MM-ddTHH:mm:ssZ')
docker buildx build --platform linux/amd64,linux/arm64 --build-arg VERSION=1.8.2 --build-arg BUILD_DATE=$datum -t josipv19/josip-os:1.8.2 -t josipv19/josip-os:latest --push .
docker rm -f josip-os; docker run -d -p 8080:8080 --name josip-os josipv19/josip-os:1.8.2
curl.exe -s http://localhost:8080/build-info.json                        # "verzija":"1.8.2"
curl.exe -s -o NUL -w '%{http_code}' http://localhost:8080/js/jski.js   # 200 (stara datoteka tumača: 404)
```

Render → Settings → Image → Edit → `docker.io/josipv19/josip-os:1.8.2` → Connect; Docker Hub → README za `1.8.2` → Update.

Nakon toga glavni dokument i ovaj dodatak dobili su **naslovnicu** (sveučilište, fakultet, studij, kolegij, student, nastavnik, mjesto i datum) i **automatski sadržaj s brojevima stranica**, a sve stranice osim naslovnice imaju broj stranice u podnožju.

Svih šest slika zaslona u glavnom dokumentu ponovno je snimljeno na verziji 1.8.2 (Docker Desktop, Docker Hub, Render, početna stranica, terminal i mobitel), tako da nijedna više ne prikazuje stariju verziju ni stari naziv jezika.

### A.17. Verzija 1.8.3 – UTF-8, README i LICENSE u pregledniku, nova slika za pregled poveznice

Pri završnoj provjeri javnih poveznica uočene su tri sitnice, ispravljene u verziji 1.8.3:

| Problem | Ispravak |
|---|---|
| `humans.txt` je u pregledniku prikazivao riječ „Poslužitelj” s pogrešnim znakovima, jer nginx nije navodio kodiranje | `charset utf-8;` u `nginx/default.conf`: tekstualne datoteke šalju se kao `text/plain; charset=utf-8` |
| `README.md` i `LICENSE` preglednik je preuzimao umjesto da ih prikaže (nepoznat nastavak) | dvije točne lokacije u nginxu (`location = /README.md`, `location = /LICENSE`) s `default_type text/plain` |
| Slika za pregled poveznice (`og.png`) imala je u sebi upisan stari naziv jezika, koji pretraga teksta nije mogla pronaći | redak na slici ponovno je ispisan istim fontom kao „igre · terminal · MMOS lab · jezik jski” |

```powershell
$datum = (Get-Date).ToUniversalTime().ToString('yyyy-MM-ddTHH:mm:ssZ')
docker buildx build --platform linux/amd64,linux/arm64 --build-arg VERSION=1.8.3 --build-arg BUILD_DATE=$datum -t josipv19/josip-os:1.8.3 -t josipv19/josip-os:latest --push .
docker rm -f josip-os; docker run -d -p 8080:8080 --name josip-os josipv19/josip-os:1.8.3
curl.exe -s http://localhost:8080/build-info.json      # "verzija":"1.8.3","izgradeno":"2026-12-13T22:43:51Z"
foreach($u in 'humans.txt','README.md','LICENSE'){ curl.exe -s -o NUL -w "$u %{http_code} %{content_type}`n" http://localhost:8080/$u }
# humans.txt 200 text/plain; charset=utf-8  (isto za README.md i LICENSE)
```

Render → Settings → Image → Edit → `docker.io/josipv19/josip-os:1.8.3` → Connect; Docker Hub → README za `1.8.3` → Update. Na javnoj adresi `humans.txt` sada ispravno prikazuje „Poslužitelj”, a slike zaslona Docker Desktopa, Docker Huba i Rendera u glavnom dokumentu snimljene su na verziji 1.8.3.

### A.18. Izvorni kod na GitHubu

Da bi za ponavljanje rada bio dovoljan sam glavni PDF, cijeli projekt objavljen je u javnom repozitoriju **https://github.com/JosipVibovec/josip-os**: Dockerfile, `.dockerignore`, README, LICENSE, nginx konfiguracija, web aplikacija (originalni, nesmanjeni JavaScript i CSS), slike zaslona te glavni dokument i ovaj dodatak (Markdown, Word i PDF). Poglavlje 3 glavnog dokumenta sada počinje s `git clone` (ili *Code → Download ZIP*) umjesto s raspakiravanjem priloženog paketa, a poveznica na GitHub dodana je na naslovnicu i u tablicu predanih poveznica.

Postupak objave (detaljno u pogl. 7.5 glavnog dokumenta): repozitorij `josip-os` napravljen je na `github.com/new` kao javni, bez početnih datoteka; zatim su u mapi projekta izvedeni `git init -b main`, `git add .`, `git commit`, `git remote add origin https://JosipVibovec@github.com/JosipVibovec/josip-os.git` i `git push -u origin main`. Prvi pokušaj objave GitHub je odbio (*Permission denied*), jer je na računalu bio spremljen drugi GitHub račun. Zato je korisničko ime upisano u adresu repozitorija, a prijava je potvrđena u pregledniku (Git Credential Manager). Nakon objave svih 47 datoteka u repozitoriju uspoređeno je s lokalnom kopijom (Git SHA svake datoteke) i sve su identične.

