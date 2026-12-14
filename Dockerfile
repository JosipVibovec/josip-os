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
#    docker build --build-arg VERSION=1.8.5 --build-arg BUILD_DATE=2026-12-13T18:00:00Z -t josipv19/josip-os:1.8.5 .
#  Pokretanje: docker run -d -p 8080:8080 --name josip-os josipv19/josip-os:1.8.5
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
ARG VERSION=1.8.5
ARG BUILD_DATE=nepoznato
# VCS_REF je Git commit iz kojeg je slika izgrađena. GitHub Actions ga
# zadaje automatski (github.sha), a pri ručnoj izgradnji ostaje "lokalno".
ARG VCS_REF=lokalno

# LABEL dodaje metapodatke u sliku. Koristimo standardne OCI oznake
# (org.opencontainers.image.*) koje čitaju Docker Hub i drugi alati.
# Vidljive su naredbom: docker image inspect josipv19/josip-os:1.8.5
LABEL org.opencontainers.image.title="Josip OS" \
      org.opencontainers.image.description="Interaktivna osobna stranica Josipa Vibovca u obliku mini operacijskog sustava, posluzena nginxom." \
      org.opencontainers.image.authors="Josip Vibovec" \
      org.opencontainers.image.version="${VERSION}" \
      org.opencontainers.image.created="${BUILD_DATE}" \
      org.opencontainers.image.url="https://hub.docker.com/r/josipv19/josip-os" \
      org.opencontainers.image.source="https://github.com/JosipVibovec/josip-os" \
      org.opencontainers.image.revision="${VCS_REF}" \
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
#    nije Docker ID kontejnera. Polje "commit" je skraćeni Git commit
#    (7 znakova) iz kojeg je slika izgrađena.
RUN rm -f /etc/nginx/conf.d/default.conf /usr/share/nginx/html/* \
 && printf '{"slika":"josipv19/josip-os","verzija":"%s","izgradeno":"%s","id":"%s","commit":"%.7s"}\n' \
      "${VERSION}" "${BUILD_DATE}" "$(head -c 6 /dev/urandom | od -An -tx1 | tr -d ' \n')" "${VCS_REF}" \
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
