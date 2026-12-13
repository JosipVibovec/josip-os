/* =========================================================
   Josip OS – MMOS lab: Docker simulator (vježbe 04, 05, 06, 08, 09)
   Autor: Josip Vibovec · MMOS seminar 1
   Simulirani Docker koji PAMTI STANJE (slike, kontejneri, mreže,
   volumeni) i ponaša se prema pravilima s vježbi:
   - zadana bridge mreža: kontejneri se vide samo po IP-u,
     korisnička mreža: ugrađeni DNS (127.0.0.11) → rade imena
   - mreža none: nema adrese; host: dijeli mrežu domaćina (port 80)
   - rmi slike u upotrebi → conflict; rm pokrenutog → greška
   - docker build čita Dockerfile iz virtualnog direktorija
   - docker exec -it X bash / docker run -it alpine → ljuska u kontejneru
   - docker compose, docker swarm / service, kubectl
   ========================================================= */
"use strict";

const LabDocker = (() => {
  const H = Lab.hex;
  const verzija = () => { try { return document.querySelector("#kontejner-info").textContent.match(/:(\d+\.\d+\.\d+)/)[1]; } catch (e) { return "latest"; } };

  /* ---------- katalog slika koje se mogu "preuzeti" ---------- */
  const KATALOG = {
    "hello-world": { vel: "13.3kB", cmd: ["/hello"], vrsta: "hello" },
    nginx: { vel: "192MB", cmd: ["/docker-entrypoint.sh", "nginx", "-g", "daemon off;"], vrsta: "nginx", os: "debian" },
    alpine: { vel: "7.8MB", cmd: ["/bin/sh"], vrsta: "shell", os: "alpine" },
    ubuntu: { vel: "78.1MB", cmd: ["/bin/bash"], vrsta: "shell", os: "ubuntu" },
    fedora: { vel: "165MB", cmd: ["/bin/bash"], vrsta: "shell", os: "fedora" },
    python: { vel: "125MB", cmd: ["python3"], vrsta: "shell", os: "debian" },
    "jpetazzo/clock": { vel: "1.2MB", cmd: ["/bin/sh", "-c", "while date; do sleep 1; done"], vrsta: "clock", os: "alpine" },
    postgres: { vel: "270MB", cmd: ["docker-entrypoint.sh", "postgres"], vrsta: "db", os: "alpine" },
    "traefik/whoami": { vel: "6.8MB", cmd: ["/whoami"], vrsta: "whoami" },
    "nicolaka/netshoot": { vel: "418MB", cmd: ["zsh"], vrsta: "shell", os: "alpine", alati: true },
    "cloudflare/cloudflared": { vel: "63MB", cmd: ["cloudflared", "--no-autoupdate"], vrsta: "tunel" },
    "defnotgustavom/2048-cli": { vel: "9.1MB", cmd: ["2048"], vrsta: "igra", igra: "2048" },
    "defnotgustavom/minesweeper": { vel: "12MB", cmd: ["minesweeper"], vrsta: "igra", igra: "minolovac" },
    "defnotgustavom/tetris": { vel: "11MB", cmd: ["tetris"], vrsta: "igra", igra: "tetris" },
    "defnotgustavom/a_calc": { vel: "8MB", cmd: ["a_calc"], vrsta: "igra", igra: null }
  };

  /* ---------- stanje ---------- */
  const S = {
    slike: [], kontejneri: [], volumeni: [], prijavljen: null,
    mreze: [
      { ime: "bridge", driver: "bridge", subnet: "172.17.0.0/16", gw: "172.17.0.1", id: H(12), sljedeci: 3, korisnicka: false, scope: "local" },
      { ime: "host", driver: "host", id: H(12), scope: "local" },
      { ime: "none", driver: "null", id: H(12), scope: "local" }
    ],
    swarm: null, servisi: [], k8s: false, mrezaBroj: 18
  };

  function init() {
    if (S.slike.length) return;
    const v = verzija();
    S.slike.push({ repo: "josipv19/josip-os", tag: v, id: H(12), vel: "49.5MB", t: Date.now() - 3600e3, vrsta: "web", cmd: ["nginx", "-g", "daemon off;"] });
    S.kontejneri.push({
      id: H(64), ime: "josip-os", slika: `josipv19/josip-os:${v}`, cmd: ["nginx", "-g", "daemon off;"], t: Date.now() - 3600e3, start: Date.now() - 3600e3,
      status: "running", izlaz: 0, portovi: [], izlozeni: "8080/tcp", mreze: { bridge: "172.17.0.2" }, vrsta: "web", sustavni: true, logovi: [], paketi: new Set(["curl"]), html: "<h1>Josip OS</h1>", os: "alpine"
    });
  }

  /* ---------- pomoćne funkcije ---------- */
  function rastaviSliku(s) {
    let ime = s.replace(/^docker\.io\/(library\/)?/, ""), tag = "latest";
    const i = ime.lastIndexOf(":");
    if (i > ime.lastIndexOf("/")) { tag = ime.slice(i + 1); ime = ime.slice(0, i); }
    return { ime, tag };
  }
  const nadiSliku = (s) => { const { ime, tag } = rastaviSliku(s); return S.slike.find((x) => x.repo === ime && x.tag === tag) || S.slike.find((x) => x.id.startsWith(s)); };
  const nadiK = (x) => S.kontejneri.find((k) => k.ime === x || (x.length >= 2 && k.id.startsWith(x)));
  const nadiMrezu = (x) => S.mreze.find((m) => m.ime === x || m.id.startsWith(x));
  const kratki = (id) => id.slice(0, 12);
  const sha = () => "sha256:" + H(64);

  function preuzmi(s, tiho) {
    const { ime, tag } = rastaviSliku(s);
    const kat = KATALOG[ime];
    if (!kat) {
      Lab.greska(`docker: Error response from daemon: pull access denied for ${ime}, repository does not exist or may require 'docker login': denied: requested access to the resource is denied.`);
      return null;
    }
    if (!tiho) Lab.pisi(`Unable to find image '${ime}:${tag}' locally`);
    Lab.pisi(`${tag}: Pulling from ${ime.includes("/") ? ime : "library/" + ime}\n${H(12)}: Pull complete\nDigest: ${sha()}\nStatus: Downloaded newer image for ${ime}:${tag}`);
    const sl = { repo: ime, tag, id: H(12), vel: kat.vel, t: Date.now() - (2 + Math.floor(Math.random() * 20)) * 86400e3, ...kat };
    S.slike.push(sl);
    return sl;
  }

  function slobodniIp(m) {
    const [a, b] = m.subnet.split(".");
    return `${a}.${b}.0.${m.sljedeci++}`;
  }

  function stanje(k) {
    if (k.status === "running") return `Up ${Lab.trajanje(k.start)}`;
    if (k.status === "created") return "Created";
    return `Exited (${k.izlaz}) ${Lab.prije(k.kraj || k.t)}`;
  }
  const portoviTekst = (k) => k.portovi.length ? k.portovi.map((p) => `0.0.0.0:${p.h}->${p.c}/tcp`).join(", ") : (k.izlozeni || "");
  const cmdTekst = (k) => { const s = `"${k.cmd.join(" ")}"`; return s.length > 22 ? s.slice(0, 21) + "…\"" : s; };

  const HELLO = `
Hello from Docker!
This message shows that your installation appears to be working correctly.

To generate this message, Docker took the following steps:
 1. The Docker client contacted the Docker daemon.
 2. The Docker daemon pulled the "hello-world" image from the Docker Hub.
 3. The Docker daemon created a new container from that image which runs the
    executable that produces the output you are currently reading.
 4. The Docker daemon streamed that output to the Docker client, which sent it
    to your terminal.`;

  const NGINX_HTML = `<!DOCTYPE html>
<html>
<head>
<title>Welcome to nginx!</title>
</head>
<body>
<h1>Welcome to nginx!</h1>
<p>If you see this page, the nginx web server is successfully installed and
working. Further configuration is required.</p>
</body>
</html>`;

  function sadrzajWeba(k) {
    if (k.vrsta === "nginx") return k.html || NGINX_HTML;
    if (k.vrsta === "whoami") return `Hostname: ${kratki(k.id)}\nIP: 127.0.0.1\nIP: ${Object.values(k.mreze)[0] || ""}\nRemoteAddr: 172.17.0.1:${40000 + Math.floor(Math.random() * 9999)}\nGET / HTTP/1.1`;
    if (k.vrsta === "web") return k.html || "<h1>Josip OS</h1>";
    if (k.vrsta === "custom" && k.web) return k.web;
    return null;
  }

  /* ---------- izvršavanje naredbe "u" kontejneru (jednokratno) ---------- */
  function pokreniUnutra(k, argv) {
    const cmd = argv.join(" ");
    if (k.dockerfile) return pokreniDockerfile(k, argv);
    if (/wget -qO-\s+(\S+)/.test(cmd)) {
      const svc = S.servisi.find((s) => cmd.includes(s.ime));
      const n = (cmd.match(/for i in ([\d ]+);/) || [, "1"])[1].trim().split(/\s+/).length;
      if (svc) { for (let i = 0; i < n; i++) Lab.pisi(`Hostname: ${svc.replike[i % svc.replike.length]}`); return 0; }
      Lab.greska("wget: bad address"); return 1;
    }
    if (argv[0] === "ls") { Lab.pisi("bin    dev    etc    home   lib    media  mnt    opt    proc   root   run    sbin   srv    sys    tmp    usr    var"); return 0; }
    if (argv[0] === "echo") { Lab.pisi(argv.slice(1).join(" ")); return 0; }
    if (argv[0] === "hostname") { Lab.pisi(kratki(k.id)); return 0; }
    if (argv[0] === "cat" && /os-release|fedora-release/.test(argv[1] || "")) { Lab.pisi(osRelease(k)); return 0; }
    if (argv[0] === "df") { Lab.pisi("Filesystem     1K-blocks     Used Available Use% Mounted on\noverlay          5242880   912344   4330536  18% /\ntmpfs              65536        0     65536   0% /dev"); return 0; }
    if (argv[0] === "uname") { Lab.pisi("Linux " + kratki(k.id) + " 6.6.32-linuxkit #1 SMP x86_64 GNU/Linux"); return 0; }
    if (argv[0] === "ping") { pingIzK(k, argv.slice(1)); return 0; }
    if (argv[0] === "wget" && argv.includes("localhost") && k.mreze.host !== undefined) {
      const d = S.kontejneri.find((x) => x.status === "running" && x.mreze.host !== undefined && x.vrsta === "nginx");
      Lab.pisi(d ? sadrzajWeba(d) : "wget: can't connect to remote host (127.0.0.1): Connection refused"); return 0;
    }
    if (argv[0] === "ip" || argv.join(" ").includes("ip -br link")) { Lab.pisi(`lo               UNKNOWN\neth0@if${10 + S.kontejneri.indexOf(k)}       UP\ndocker0          UP\n${S.mreze.filter((m) => m.korisnicka).map((m) => `br-${m.id.slice(0, 12)}  UP`).join("\n")}\n${S.kontejneri.filter((x) => x.status === "running" && x.mreze.bridge !== undefined).map((x, i) => `veth${H(7)}@if${i + 2}  UP`).join("\n")}`); return 0; }
    if (argv[0] === "psql" || cmd.includes("psql")) { Lab.pisi("                                     version\n-------------------------------------------------------------------\n PostgreSQL 16.4 on x86_64-pc-linux-musl, compiled by gcc\n(1 row)"); return 0; }
    if (argv[0] === "tunnel" || cmd.includes("tunnel --url")) {
      const url = `https://${["moja", "brza", "plava", "sretna"][Math.floor(Math.random() * 4)]}-${["kava", "rijeka", "zmija", "kocka"][Math.floor(Math.random() * 4)]}-${H(4)}.trycloudflare.com`;
      Lab.pisi(`INF Requesting new quick Tunnel on trycloudflare.com...\nINF +--------------------------------------------------------------------------------------------+\nINF |  Your quick Tunnel has been created! Visit it at (it may take some time to be reachable):  |\nINF |  ${url.padEnd(90)}|\nINF +--------------------------------------------------------------------------------------------+`);
      Lab.zuto("(simulacija: pravi tunel pokrećeš na svom računalu – vidi vježbu 08)"); return 0;
    }
    Lab.greska(`${argv[0]}: (simulacija) naredba nije podržana u ovom kontejneru`);
    return 127;
  }

  function osRelease(k) {
    if (k.os === "fedora") return "Fedora release 44 (Forty Four)";
    if (k.os === "ubuntu") return 'PRETTY_NAME="Ubuntu 24.04.1 LTS"\nNAME="Ubuntu"\nVERSION_ID="24.04"';
    if (k.os === "debian") return 'PRETTY_NAME="Debian GNU/Linux 12 (bookworm)"\nNAME="Debian GNU/Linux"\nVERSION_ID="12"';
    return 'NAME="Alpine Linux"\nID=alpine\nVERSION_ID=3.20.3\nPRETTY_NAME="Alpine Linux v3.20"';
  }

  /* ---------- Dockerfile: izgradnja i pokretanje ---------- */
  function procitajDatoteku(ime) {
    const c = LabLinux._cvor(ime);
    return c && c.tip === "file" ? c.sadrzaj : null;
  }

  function parsirajJson(arg) {
    const t = arg.trim();
    if (t.startsWith("[")) { try { return { forma: "exec", v: JSON.parse(t) }; } catch (e) { return { forma: "los", v: [t] }; } }
    return { forma: "shell", v: ["/bin/sh", "-c", t] };
  }

  function build(a) {
    const ti = a.findIndex((x) => x === "-t" || x === "--tag");
    const oznaka = ti >= 0 ? a[ti + 1] : null;
    const args = {};
    a.forEach((x, i) => { if (x === "--build-arg" && a[i + 1]) { const [k, v] = a[i + 1].split("="); args[k] = v; } });
    if (!a.includes(".") && !a.some((x) => x.endsWith("/"))) return Lab.greska('ERROR: "docker buildx build" requires exactly 1 argument. (npr. docker build -t ime:tag .)');
    const df = procitajDatoteku("Dockerfile");
    if (df === null) {
      const alt = ["dockerfile", "DockerFile", "Dockerfile.txt"].find((n) => procitajDatoteku(n) !== null);
      return Lab.greska(`ERROR: failed to solve: failed to read dockerfile: open Dockerfile: no such file or directory${alt ? `\n(postoji "${alt}" – Linux razlikuje velika i mala slova, datoteka se mora zvati točno Dockerfile)` : "\nSavjet: napravi ga s  dockerfile primjer1  ili redak po redak:  echo 'FROM alpine:3.20' > Dockerfile"}`);
    }
    const linije = df.split("\n").map((l) => l.trim()).filter((l) => l && !l.startsWith("#"));
    const env = { ...args };
    const sl = { cmd: null, entry: null, from: null, os: "debian", paketi: new Set(), datoteke: {}, expose: [], workdir: "/", user: "root", aptUpdate: false, slojevi: [], web: null, vrsta: "custom" };
    const t0 = performance.now();
    const koraci = linije.filter((l) => /^(FROM|RUN|COPY|ADD|WORKDIR)\b/i.test(l)).length;
    let korak = 0;
    Lab.pisi(`[+] Building ${(Math.random() * 3 + 0.5).toFixed(1)}s (${koraci + 3}/${koraci + 3})                docker:desktop-linux\n => [internal] load build definition from Dockerfile\n => => transferring dockerfile: ${df.length}B`);
    for (const l of linije) {
      const [, ins, ostatak = ""] = l.match(/^(\w+)\s*(.*)$/) || [];
      const I = (ins || "").toUpperCase();
      const arg = ostatak.replace(/\$\{?(\w+)\}?/g, (m, k) => env[k] ?? m);
      const greska = (poruka) => {
        Lab.pisi(` => ERROR [${korak}/${koraci}] ${I} ${ostatak}`);
        Lab.greska(`------\nDockerfile:${linije.indexOf(l) + 1}\n   ${linije.indexOf(l) + 1} | >>> ${l}\n------\nERROR: failed to solve: ${poruka}`);
        return false;
      };
      if (I === "FROM") {
        korak++;
        const { ime, tag } = rastaviSliku(arg);
        sl.from = `${ime}:${tag}`;
        const kat = KATALOG[ime];
        if (!kat) return greska(`${ime}:${tag}: failed to resolve source metadata for docker.io/library/${ime}:${tag}: pull access denied`);
        sl.os = kat.os || "debian";
        if (ime === "nginx") { sl.vrsta = "nginx"; sl.cmd = kat.cmd; }
        if (!nadiSliku(sl.from)) S.slike.push({ repo: ime, tag, id: H(12), vel: kat.vel, t: Date.now() - 5 * 86400e3, ...kat });
        Lab.pisi(` => [${korak}/${koraci}] FROM docker.io/library/${ime}:${tag}@sha256:${H(16)}…`);
      } else if (I === "RUN") {
        korak++;
        const c = arg.replace(/^\[|\]$/g, "");
        if (/apt-get install/.test(c) && !/apt-get update/.test(c) && !sl.aptUpdate)
          return greska(`process "/bin/sh -c ${c}" did not complete successfully: exit code: 100\n(E: Unable to locate package – prvo treba apt-get update)`);
        if (/apt-get update/.test(c)) sl.aptUpdate = true;
        const inst = c.match(/(?:apt-get|dnf|yum|apk)\s+(?:install|add)\s+(?:-y\s+)?(.+?)(?:\s*&&|$)/);
        if (inst) inst[1].split(/\s+/).filter((p) => p && !p.startsWith("-")).forEach((p) => sl.paketi.add(p));
        if (/sudo\s+(?!-S)/.test(c) && !c.includes("-S")) return greska(`process "/bin/sh -c ${c}" did not complete successfully: exit code: 1\n(sudo: a terminal is required to read the password)`);
        const html = c.match(/echo\s+["'](.+)["']\s*>\s*\S*index\.html/);
        if (html) sl.web = html[1];
        if (/useradd\s+(-m\s+)?(\w+)/.test(c)) sl.korisnik = c.match(/useradd\s+(?:-m\s+)?(\w+)/)[1];
        Lab.pisi(` => [${korak}/${koraci}] RUN ${c.slice(0, 60)}${c.length > 60 ? "…" : ""}   ${(Math.random() * 3).toFixed(1)}s`);
      } else if (I === "COPY" || I === "ADD") {
        korak++;
        const dijelovi = Lab.rastavi(arg).filter((x) => !x.startsWith("--"));
        const izvor = dijelovi[0], cilj = dijelovi[dijelovi.length - 1];
        if (/^https?:\/\//.test(izvor) && I === "COPY") return greska("source can't be a URL for COPY (za URL koristi ADD)");
        if (!/^https?:\/\//.test(izvor) && izvor !== "." && procitajDatoteku(izvor) === null && !LabLinux._cvor(izvor))
          return greska(`failed to compute cache key: "/${izvor}": not found`);
        const ime = izvor.split("/").pop();
        sl.datoteke[cilj.endsWith("/") ? cilj + ime : cilj] = procitajDatoteku(izvor) ?? "(preuzeto s " + izvor + ")";
        if (/index\.html$/.test(cilj) || ime === "index.html") sl.web = procitajDatoteku(izvor);
        Lab.pisi(` => [${korak}/${koraci}] ${I} ${izvor} ${cilj}`);
      } else if (I === "WORKDIR") { korak++; sl.workdir = arg; Lab.pisi(` => [${korak}/${koraci}] WORKDIR ${arg}`); }
      else if (I === "CMD") sl.cmd = parsirajJson(arg);
      else if (I === "ENTRYPOINT") sl.entry = parsirajJson(arg);
      else if (I === "ENV") { const [k, ...v] = arg.split(/[= ]/); env[k] = v.join("="); }
      else if (I === "ARG") { const [k, v] = arg.split("="); if (!(k in env)) env[k] = v; }
      else if (I === "EXPOSE") sl.expose.push(arg);
      else if (I === "USER") sl.user = arg;
      else if (!["LABEL", "VOLUME", "HEALTHCHECK", "MAINTAINER", "SHELL", "STOPSIGNAL", "ONBUILD"].includes(I))
        return greska(`dockerfile parse error on line ${linije.indexOf(l) + 1}: unknown instruction: ${ins}`);
    }
    if (!sl.from) return Lab.greska("ERROR: failed to solve: no build stage in current context (Dockerfile mora početi s FROM)");
    const id = H(12);
    Lab.pisi(` => exporting to image\n => => writing image sha256:${id}${H(52)}\n => => naming to docker.io/library/${oznaka || "<none>"}`);
    const { ime, tag } = oznaka ? rastaviSliku(oznaka) : { ime: "<none>", tag: "<none>" };
    S.slike.filter((x) => x.repo === ime && x.tag === tag).forEach((x) => { x.repo = "<none>"; x.tag = "<none>"; });
    S.slike.push({ repo: ime, tag, id, vel: KATALOG[rastaviSliku(sl.from).ime].vel, t: Date.now(), vrsta: sl.vrsta, os: sl.os, dockerfile: sl, linije, cmd: sl.cmd ? sl.cmd.v : ["/bin/sh"] });
    Lab.ok(`Slika izgrađena za ${((performance.now() - t0) / 1000 + 1).toFixed(1)}s${oznaka ? ` → ${ime}:${tag}` : " (bez oznake: <none>)"}`);
  }

  // pokretanje kontejnera iz slike izgrađene Dockerfileom (vježba 05)
  function pokreniDockerfile(k, korisnicki) {
    const d = k.dockerfile;
    let exec;
    if (d.entry) exec = [...d.entry.v, ...(korisnicki.length ? korisnicki : d.cmd ? d.cmd.v : [])];
    else exec = korisnicki.length ? korisnicki : d.cmd ? d.cmd.v : ["/bin/sh"];
    const prog = exec[0];
    const ociGreska = (p) => { Lab.greska(`docker: Error response from daemon: failed to create task for container: OCI runtime create failed: runc create failed: unable to start container process: exec: "${prog}": ${p}: unknown.`); return 127; };
    if (/\s/.test(prog)) return ociGreska(`stat ${prog}: no such file or directory`);
    if (prog === "figlet") {
      if (!d.paketi.has("figlet")) return ociGreska("executable file not found in $PATH");
      const t = exec.slice(1).join(" ");
      if (t) Lab.pisi(Gradovi.natpis(t.slice(0, 16)).join("\n"), "art natpis");
      return 0;
    }
    if (prog === "python" || prog === "python3") {
      const skripta = exec[1];
      if (exec.includes("http.server")) { k.status = "running"; k.web = d.web || "<h1>Directory listing for /</h1>"; Lab.pisi(`Serving HTTP on 0.0.0.0 port ${exec[exec.indexOf("http.server") + 1] || 8000} (http://0.0.0.0:${exec[exec.indexOf("http.server") + 1] || 8000}/) ...`); return null; }
      const kod = d.datoteke["/" + skripta] ?? d.datoteke[skripta] ?? Object.entries(d.datoteke).find(([p]) => p.endsWith(skripta))?.[1];
      if (kod === undefined) { Lab.greska(`python: can't open file '/${skripta}': [Errno 2] No such file or directory`); return 2; }
      const nizovi = [...kod.matchAll(/"([^"\n]{3,})"/g)].map((m) => m[1]);
      const ispisi = kod.match(/print\(\s*["'](.+?)["']\s*\)/);
      Lab.pisi(kod.includes("random.choice") && nizovi.length ? nizovi[Math.floor(Math.random() * nizovi.length)] : ispisi ? ispisi[1] : "");
      return 0;
    }
    if (prog === "cat" && exec[1]) {
      const f = d.datoteke[exec[1]] ?? d.datoteke[exec[1].replace(/^\//, "")];
      if (/fedora-release|os-release/.test(exec[1])) { Lab.pisi(osRelease({ os: d.os })); return 0; }
      if (f !== undefined) { Lab.pisi(f.replace(/\n$/, "")); return 0; }
      Lab.greska(`cat: ${exec[1]}: No such file or directory`); return 1;
    }
    if (prog === "vim" || prog === "vi") {
      if (!d.paketi.has("vim")) return ociGreska("executable file not found in $PATH");
      if (d.user !== "root" && !d.chmod) { Lab.greska(`"${exec[1]}" [Permission Denied]`); return 1; }
      Lab.pisi(`(vim otvara ${exec[1]} – izlaz ESC, :q!, ENTER)`); return 0;
    }
    if (prog === "jp2a") {
      if (!d.paketi.has("jp2a")) return ociGreska("executable file not found in $PATH");
      Lab.pisi("MKdxxxxxxxxxxxxxxxxxxxxxxxxxxxdKM\nMkKo  0M, 'MO  dMMMMW  ,MMMMMKkM\nMkKo  0MMMMMO  :xxxOW  .xxxxNKkM\nMkKd..KMMMMM0......,W.......0KkM");
      return 0;
    }
    if (["/bin/sh", "/bin/bash", "bash", "sh"].includes(prog) && exec.length === 1) return null;   // interaktivna ljuska
    if (prog === "/bin/sh" && exec[1] === "-c") return pokreniUnutra({ ...k, dockerfile: null }, Lab.rastavi(exec[2] || ""));
    return pokreniUnutra({ ...k, dockerfile: null }, exec);
  }

  /* ---------- docker run ---------- */
  function run(a) {
    const o = { d: false, it: false, rm: false, ime: null, portovi: [], mreza: "bridge", vol: [], env: [] };
    let i = 0;
    for (; i < a.length; i++) {
      const x = a[i];
      if (!x.startsWith("-")) break;
      if (/^-[dit]+$/.test(x)) { if (x.includes("d")) o.d = true; if (x.includes("i") || x.includes("t")) o.it = true; }
      else if (x === "--detach") o.d = true;
      else if (x === "--interactive" || x === "--tty") o.it = true;
      else if (x === "--rm") o.rm = true;
      else if (x === "--name") o.ime = a[++i];
      else if (x.startsWith("--name=")) o.ime = x.slice(7);
      else if (x === "-p" || x === "--publish") o.portovi.push(a[++i]);
      else if (x === "--network" || x === "--net") o.mreza = a[++i];
      else if (x.startsWith("--network=")) o.mreza = x.slice(10);
      else if (x === "-v" || x === "--volume") o.vol.push(a[++i]);
      else if (x === "--mount") { const m = a[++i]; const s = (m.match(/source=([^,]+)/) || [])[1], d2 = (m.match(/destination=([^,]+)/) || [])[1]; if (s && d2) o.vol.push(`${s}:${d2}`); }
      else if (x === "-e" || x === "--env") o.env.push(a[++i]);
      else if (x === "--detach-keys") i++;
      else return Lab.greska(`unknown flag: ${x}`);
    }
    const slikaIme = a[i];
    if (!slikaIme) return Lab.greska('docker: "docker run" requires at least 1 argument.\nUsage:  docker run [OPTIONS] IMAGE [COMMAND] [ARG...]');
    const korisnicki = a.slice(i + 1);
    if (o.ime && S.kontejneri.some((k) => k.ime === o.ime))
      return Lab.greska(`docker: Error response from daemon: Conflict. The container name "/${o.ime}" is already in use by container "${nadiK(o.ime).id}". You have to remove (or rename) that container to be able to reuse that name.`);
    const m = nadiMrezu(o.mreza);
    if (!m) return Lab.greska(`docker: Error response from daemon: network ${o.mreza} not found.`);
    const portovi = [];
    for (const p of o.portovi) {
      const dij = p.replace(/^mode=host,published=(\d+),target=(\d+)$/, "$1:$2").split(":");
      const h = dij.length === 3 ? dij[1] : dij[0], c = dij[dij.length - 1];
      if (S.kontejneri.some((k) => k.status === "running" && k.portovi.some((q) => q.h === h)))
        return Lab.greska(`docker: Error response from daemon: driver failed programming external connectivity: Bind for 0.0.0.0:${h} failed: port is already allocated.`);
      portovi.push({ h, c });
    }
    let sl = nadiSliku(slikaIme);
    if (!sl) { sl = preuzmi(slikaIme); if (!sl) return; }
    // volumeni
    const montaze = o.vol.map((v) => {
      const [src, dst, opt] = v.split(":");
      const bind = /^[./~$]/.test(src);
      if (!bind && !S.volumeni.find((x) => x.ime === src)) S.volumeni.push({ ime: src, t: Date.now(), sadrzaj: dst === "/usr/share/nginx/html" && sl.vrsta === "nginx" ? ["50x.html", "index.html"] : [] });
      return { src, dst, ro: opt === "ro", bind };
    });
    const k = {
      id: H(64), ime: o.ime || imeKontejnera(), slika: sl.repo === "<none>" ? sl.id : `${sl.repo}${sl.tag === "latest" ? "" : ":" + sl.tag}`,
      cmd: korisnicki.length ? korisnicki : (sl.cmd || ["/bin/sh"]), t: Date.now(), start: Date.now(), status: "running", izlaz: 0,
      portovi, mreze: {}, vrsta: sl.vrsta, logovi: [], paketi: new Set(KATALOG[sl.repo]?.alati ? ["curl", "ping", "dig"] : sl.os === "alpine" ? ["ping", "wget"] : []),
      os: sl.os, dockerfile: sl.dockerfile || null, montaze, rm: o.rm, cwd: "/"
    };
    if (m.driver === "bridge" || m.driver === "overlay") k.mreze[m.ime] = slobodniIp(m);
    else k.mreze[m.ime] = m.driver === "host" ? "host" : "";
    const bindHtml = montaze.find((x) => x.bind && x.dst === "/usr/share/nginx/html");
    if (bindHtml) k.html = `(sadržaj direktorija ${bindHtml.src} s domaćina)`;
    if (sl.dockerfile && sl.dockerfile.web && sl.vrsta === "nginx") k.html = sl.dockerfile.web;
    S.kontejneri.push(k);

    const zavrsi = (kod) => { k.status = "exited"; k.izlaz = kod; k.kraj = Date.now(); if (o.rm) S.kontejneri.splice(S.kontejneri.indexOf(k), 1); };

    if (sl.dockerfile) {
      const kod = pokreniDockerfile(k, korisnicki);
      if (kod === null && o.it && !o.d) { Lab.ok("(ušao si u kontejner – 'exit' za izlaz)"); return Lab.udi(k); }
      if (kod === null) { if (o.d) Lab.pisi(k.id); return; }
      if (kod === 127 && !o.d) { S.kontejneri.splice(S.kontejneri.indexOf(k), 1); return; }
      if (o.d) Lab.pisi(k.id);
      return zavrsi(kod);
    }
    switch (sl.vrsta) {
      case "hello":
        k.logovi = HELLO.split("\n");
        if (o.d) Lab.pisi(k.id); else Lab.pisi(HELLO);
        return zavrsi(0);
      case "clock": {
        const d = (plus) => { const t = new Date(Date.now() + plus * 1000), x = t.toUTCString().split(" "); return `${x[0].replace(",", "")} ${x[2]} ${x[1].padStart(2)} ${x[4]} UTC ${x[3]}`; };
        k.logovi = [d(0), d(1), d(2)];
        if (o.d) return Lab.pisi(k.id);
        k.logovi.forEach((l) => Lab.pisi(l));
        return Lab.zuto(`(sat bi ispisivao vrijeme svake sekunde; kontejner ${k.ime} i dalje radi – zaustavi ga: docker stop ${kratki(k.id)})`);
      }
      case "nginx": case "web": case "db": case "whoami":
        k.logovi = sl.vrsta === "nginx" ? ["/docker-entrypoint.sh: Configuration complete; ready for start up", `${new Date().toISOString()} [notice] 1#1: start worker processes`] : ["ready"];
        if (korisnicki.length && sl.vrsta === "nginx") { const kod = pokreniUnutra(k, korisnicki); return zavrsi(kod); }
        if (o.d) return Lab.pisi(k.id);
        k.logovi.forEach((l) => Lab.pisi(l));
        return Lab.zuto(`(kontejner radi u prvom planu; u pregledniku ga ostavljam pokrenutog – nastavi s drugim naredbama)`);
      case "igra":
        Lab.zuto(`(terminalske igre ne rade u pregledniku – ali imamo svoju verziju! ${KATALOG[sl.repo].igra ? "Pokrećem…" : ""})`);
        zavrsi(0);
        if (KATALOG[sl.repo].igra) setTimeout(() => window.naredbe?.[KATALOG[sl.repo].igra]?.(), 400);
        return;
      case "tunel":
        pokreniUnutra(k, ["tunnel", "--url"]);
        return o.d ? Lab.pisi(k.id) : undefined;
      default: {
        if (korisnicki.length) { const kod = pokreniUnutra(k, korisnicki); return zavrsi(kod); }
        if (o.it && !o.d) { Lab.ok("(ušao si u kontejner – 'exit' za izlaz)"); k.interaktivni = true; return Lab.udi(k); }
        if (o.d && o.it) return Lab.pisi(k.id);
        if (o.d) Lab.pisi(k.id);
        return zavrsi(0);
      }
    }
  }

  const PRIDJEVI = ["sretni", "hrabri", "brzi", "mirni", "pametni", "veseli", "tihi", "vrijedni"];
  const IMENA = ["tesla", "vrancic", "ruzicka", "prelog", "bošković", "penkala", "mohorovicic", "skrlec"];
  const imeKontejnera = () => `${PRIDJEVI[Math.floor(Math.random() * 8)]}_${IMENA[Math.floor(Math.random() * 8)].normalize("NFD").replace(/[̀-ͯ]/g, "")}`;

  /* ---------- ps, images, start/stop/kill/rm/rmi/logs/inspect ---------- */
  function ps(a) {
    const sve = a.some((x) => /^-\w*a/.test(x) || x === "--all"), q = a.some((x) => /^-\w*q/.test(x) || x === "--quiet");
    const lista = S.kontejneri.filter((k) => sve || k.status === "running");
    if (q) return lista.length && Lab.pisi(lista.map((k) => kratki(k.id)).join("\n"));
    Lab.pisi(Lab.tablica(["CONTAINER ID", "IMAGE", "COMMAND", "CREATED", "STATUS", "PORTS", "NAMES"],
      lista.map((k) => [kratki(k.id), k.slika, cmdTekst(k), Lab.prije(k.t), stanje(k), portoviTekst(k), k.ime])));
  }

  function images(a) {
    if (a.some((x) => /^-\w*q/.test(x))) return Lab.pisi([...new Set(S.slike.map((s) => s.id))].join("\n"));
    Lab.pisi(Lab.tablica(["REPOSITORY", "TAG", "IMAGE ID", "CREATED", "SIZE"],
      S.slike.map((s) => [s.repo, s.tag, s.id, Lab.prije(s.t).replace("seconds", "seconds").replace(/^About a minute ago$/, "About a minute ago"), s.vel])));
  }

  function zaSvaki(a, fn) {
    const ciljevi = a.filter((x) => !x.startsWith("-"));
    if (!ciljevi.length) return Lab.greska("Naredba treba barem jedan kontejner (ime ili ID).");
    ciljevi.forEach((x) => {
      const k = nadiK(x);
      if (!k) return Lab.greska(`Error response from daemon: No such container: ${x}`);
      if (k.sustavni && fn.name !== "logsFn") return Lab.zuto(`${x}: ovaj kontejner pokreće ovu stranicu – ne diram ga 🙂`);
      fn(k, x, a);
    });
  }

  const start = (a) => zaSvaki(a, (k, x) => {
    if (k.status === "running") return Lab.pisi(x);
    k.status = "running"; k.start = Date.now(); Lab.pisi(x);
    if (k.vrsta === "hello") { k.logovi = k.logovi.concat(HELLO.split("\n")); k.status = "exited"; k.kraj = Date.now(); }
  });
  const stop = (a) => zaSvaki(a, (k, x) => { if (k.status === "running") { k.status = "exited"; k.izlaz = k.vrsta === "clock" ? 137 : 0; k.kraj = Date.now(); } Lab.pisi(x); if (k.rm) S.kontejneri.splice(S.kontejneri.indexOf(k), 1); });
  const kill = (a) => zaSvaki(a, (k, x) => {
    if (k.status !== "running") return Lab.greska(`Error response from daemon: cannot kill container: ${x}: container ${k.id} is not running`);
    k.status = "exited"; k.izlaz = 137; k.kraj = Date.now(); Lab.pisi(x); if (k.rm) S.kontejneri.splice(S.kontejneri.indexOf(k), 1);
  });
  const restart = (a) => zaSvaki(a, (k, x) => { k.status = "running"; k.start = Date.now(); Lab.pisi(x); });
  const rm = (a) => {
    const f = a.some((x) => /^-\w*f/.test(x) || x === "--force");
    zaSvaki(a, (k, x) => {
      if (k.status === "running" && !f) return Lab.greska(`Error response from daemon: cannot remove container "/${k.ime}": container is running: stop the container before removing or force remove`);
      S.kontejneri.splice(S.kontejneri.indexOf(k), 1); Lab.pisi(x);
    });
  };
  function logsFn(k) { Lab.pisi(k.logovi.length ? k.logovi.join("\n") : ""); }
  const logs = (a) => zaSvaki(a.filter((x) => x !== "-f" && x !== "--follow"), logsFn);

  function rmi(a) {
    const f = a.some((x) => /^-\w*f/.test(x));
    a.filter((x) => !x.startsWith("-")).forEach((x) => {
      const s = nadiSliku(x);
      if (!s) return Lab.greska(`Error response from daemon: No such image: ${x}`);
      const koristi = S.kontejneri.find((k) => k.slika === x || k.slika === `${s.repo}:${s.tag}` || k.slika === s.repo && s.tag === "latest" || k.slika === s.id);
      if (koristi && (!f || koristi.sustavni)) return Lab.greska(`Error response from daemon: conflict: unable to remove repository reference "${x}" (must force) - container ${kratki(koristi.id)} is using its referenced image ${s.id}`);
      S.slike.splice(S.slike.indexOf(s), 1);
      Lab.pisi(`Untagged: ${s.repo}:${s.tag}\nDeleted: sha256:${s.id}${H(52)}`);
    });
  }

  function inspect(a) {
    const x = a.find((y) => !y.startsWith("-"));
    const k = nadiK(x || "");
    if (k) {
      const mreze = Object.entries(k.mreze).map(([ime, ip]) => `            "${ime}": {\n                "IPAddress": "${ip === "host" ? "" : ip}",\n                "Gateway": "${ip && ip !== "host" ? ip.replace(/\.\d+$/, ".1") : ""}"\n            }`).join(",\n");
      const glavna = Object.values(k.mreze)[0];
      return Lab.pisi(`[\n    {\n        "Id": "${k.id}",\n        "Name": "/${k.ime}",\n        "State": { "Status": "${k.status}", "ExitCode": ${k.izlaz} },\n        "Image": "${k.slika}",\n        "Mounts": [${(k.montaze || []).map((m) => `{ "Type": "${m.bind ? "bind" : "volume"}", "Source": "${m.src}", "Destination": "${m.dst}", "RW": ${!m.ro} }`).join(", ")}],\n        "NetworkSettings": {\n            "IPAddress": "${k.mreze.bridge || ""}",\n            "Networks": {\n${mreze}\n            }\n        }\n    }\n]`);
    }
    const s = nadiSliku(x || "");
    if (s) return Lab.pisi(`[\n    {\n        "Id": "sha256:${s.id}…",\n        "RepoTags": ["${s.repo}:${s.tag}"],\n        "Config": { "Cmd": ${JSON.stringify(s.cmd || [])} },\n        "Size": "${s.vel}"\n    }\n]`);
    Lab.greska(`Error: No such object: ${x}`);
  }

  function history(a) {
    const s = nadiSliku(a.find((x) => !x.startsWith("-")) || "");
    if (!s) return Lab.greska("Error response from daemon: No such image");
    const red = (s.linije || ["CMD " + JSON.stringify(s.cmd || [])]).slice().reverse().map((l) => [s.linije ? "<missing>" : s.id, "1 minute ago", l.length > 50 ? l.slice(0, 49) + "…" : l, /^(RUN|COPY|ADD)/i.test(l) ? `${(Math.random() * 40).toFixed(1)}MB` : "0B"]);
    Lab.pisi(Lab.tablica(["IMAGE", "CREATED", "CREATED BY", "SIZE"], red));
    if (s.linije && s.linije.some((l) => /ARG|--build-arg|pass/i.test(l))) Lab.zuto("Pažnja: vrijednosti proslijeđene kroz ARG ostaju zapisane u povijesti slike – ne koristi ih za stvarne lozinke.");
  }

  function prune(vrsta, a) {
    const f = a.some((x) => /^-\w*f/.test(x) || x === "--force"), sve = a.some((x) => /^-\w*a/.test(x) || x === "--all");
    if (!f) Lab.pisi(`WARNING! This will remove ${vrsta === "container" ? "all stopped containers" : vrsta === "volume" ? "all local volumes not used by at least one container" : sve ? "all images without at least one container associated to them" : "all dangling images"}.\nAre you sure you want to continue? [y/N] y`);
    let obrisano = [];
    if (vrsta === "container") { obrisano = S.kontejneri.filter((k) => k.status !== "running" && !k.sustavni); S.kontejneri = S.kontejneri.filter((k) => !obrisano.includes(k)); Lab.pisi("Deleted Containers:\n" + obrisano.map((k) => k.id).join("\n")); }
    if (vrsta === "image") {
      const koristene = new Set(S.kontejneri.map((k) => k.slika));
      obrisano = S.slike.filter((s) => s.repo === "<none>" || (sve && !koristene.has(`${s.repo}:${s.tag}`) && !koristene.has(s.repo) && !koristene.has(s.id)));
      S.slike = S.slike.filter((s) => !obrisano.includes(s));
      Lab.pisi(obrisano.map((s) => `untagged: ${s.repo}:${s.tag}\ndeleted: sha256:${s.id}${H(52)}`).join("\n"));
    }
    if (vrsta === "volume") {
      const koristeni = new Set(S.kontejneri.flatMap((k) => (k.montaze || []).map((m) => m.src)));
      obrisano = S.volumeni.filter((v) => !koristeni.has(v.ime)); S.volumeni = S.volumeni.filter((v) => koristeni.has(v.ime));
      Lab.pisi("Deleted Volumes:\n" + obrisano.map((v) => v.ime).join("\n"));
    }
    Lab.pisi(`\nTotal reclaimed space: ${(obrisano.length * 7.3).toFixed(1)}MB`);
  }

  /* ---------- mreže ---------- */
  function network(a) {
    const [pod, ...r] = a;
    if (pod === "ls") return Lab.pisi(Lab.tablica(["NETWORK ID", "NAME", "DRIVER", "SCOPE"], S.mreze.map((m) => [m.id, m.ime, m.driver, m.scope])));
    if (pod === "create") {
      const di = r.findIndex((x) => x === "-d" || x === "--driver");
      const driver = di >= 0 ? r[di + 1] : "bridge";
      const ime = r.filter((x, i) => !x.startsWith("-") && r[i - 1] !== "-d" && r[i - 1] !== "--driver").pop();
      if (!ime) return Lab.greska('"docker network create" requires exactly 1 argument.');
      if (nadiMrezu(ime)) return Lab.greska(`Error response from daemon: network with name ${ime} already exists`);
      if (driver === "overlay" && !S.swarm) return Lab.greska("Error response from daemon: This node is not a swarm manager. Use \"docker swarm init\" or \"docker swarm join\" to connect this node to swarm and try again.");
      const m = { ime, driver, subnet: driver === "overlay" ? `10.0.${S.mrezaBroj++ - 17}.0/24` : `172.${S.mrezaBroj++}.0.0/16`, id: H(12), sljedeci: 2, korisnicka: true, scope: driver === "overlay" ? "swarm" : "local" };
      m.gw = m.subnet.replace(/0\/\d+$/, "1");
      S.mreze.push(m);
      return Lab.pisi(m.id + H(52));
    }
    if (pod === "rm") return r.forEach((x) => {
      const m = nadiMrezu(x);
      if (!m) return Lab.greska(`Error response from daemon: network ${x} not found`);
      if (!m.korisnicka) return Lab.greska(`Error response from daemon: ${x} is a pre-defined network and cannot be removed`);
      if (S.kontejneri.some((k) => m.ime in k.mreze)) return Lab.greska(`Error response from daemon: error while removing network: network ${x} id ${m.id} has active endpoints`);
      S.mreze.splice(S.mreze.indexOf(m), 1); Lab.pisi(x);
    });
    if (pod === "inspect") {
      const m = nadiMrezu(r[0] || "");
      if (!m) return Lab.greska(`Error response from daemon: network ${r[0]} not found`);
      const cont = S.kontejneri.filter((k) => m.ime in k.mreze).map((k) => `            "${k.id}": {\n                "Name": "${k.ime}",\n                "MacAddress": "02:42:${H(2)}:${H(2)}:${H(2)}:${H(2)}",\n                "IPv4Address": "${k.mreze[m.ime] && k.mreze[m.ime] !== "host" ? k.mreze[m.ime] + "/" + (m.subnet || "/16").split("/")[1] : ""}",\n                "IPv6Address": ""\n            }`).join(",\n");
      return Lab.pisi(`[\n    {\n        "Name": "${m.ime}",\n        "Id": "${m.id}${H(52)}",\n        "Scope": "${m.scope}",\n        "Driver": "${m.driver}",\n        "IPAM": {\n            "Config": [${m.subnet ? `\n                {\n                    "Subnet": "${m.subnet}",\n                    "Gateway": "${m.gw}"\n                }\n            ` : ""}]\n        },\n        "Containers": {\n${cont}\n        }\n    }\n]`);
    }
    if (pod === "connect" || pod === "disconnect") {
      const [mi, ki] = r.filter((x) => !x.startsWith("-"));
      const m = nadiMrezu(mi || ""), k = nadiK(ki || "");
      if (!m) return Lab.greska(`Error response from daemon: network ${mi} not found`);
      if (!k) return Lab.greska(`Error response from daemon: No such container: ${ki}`);
      if (pod === "connect") { if (m.ime in k.mreze) return Lab.greska(`Error response from daemon: endpoint with name ${k.ime} already exists in network ${m.ime}`); k.mreze[m.ime] = slobodniIp(m); }
      else { if (!(m.ime in k.mreze)) return Lab.greska(`Error response from daemon: container ${k.id} is not connected to network ${m.ime}`); delete k.mreze[m.ime]; }
      return;
    }
    if (pod === "prune") { const pr = S.mreze.filter((m) => m.korisnicka && !S.kontejneri.some((k) => m.ime in k.mreze)); S.mreze = S.mreze.filter((m) => !pr.includes(m)); return Lab.pisi("Deleted Networks:\n" + pr.map((m) => m.ime).join("\n")); }
    Lab.greska("Upotreba: docker network ls | create [-d overlay] IME | rm | inspect | connect MREŽA KONTEJNER | disconnect | prune");
  }

  /* ---------- volumeni ---------- */
  function volume(a) {
    const [pod, ...r] = a;
    if (pod === "ls") return Lab.pisi(Lab.tablica(["DRIVER", "VOLUME NAME"], S.volumeni.map((v) => ["local", v.ime]), 4));
    if (pod === "create") {
      const ime = (r.find((x, i) => r[i - 1] === "--name") || r.find((x) => !x.startsWith("-"))) || H(64);
      if (!S.volumeni.find((v) => v.ime === ime)) S.volumeni.push({ ime, t: Date.now(), sadrzaj: [] });
      return Lab.pisi(ime);
    }
    if (pod === "inspect") return r.forEach((x) => {
      const v = S.volumeni.find((y) => y.ime === x);
      if (!v) return Lab.greska(`Error response from daemon: get ${x}: no such volume`);
      Lab.pisi(`[\n    {\n        "CreatedAt": "${new Date(v.t).toISOString()}",\n        "Driver": "local",\n        "Mountpoint": "/var/lib/docker/volumes/${v.ime}/_data",\n        "Name": "${v.ime}",\n        "Scope": "local"\n    }\n]`);
    });
    if (pod === "rm") return r.forEach((x) => {
      const v = S.volumeni.find((y) => y.ime === x);
      if (!v) return Lab.greska(`Error response from daemon: get ${x}: no such volume`);
      if (S.kontejneri.some((k) => (k.montaze || []).some((m) => m.src === x))) return Lab.greska(`Error response from daemon: remove ${x}: volume is in use`);
      S.volumeni.splice(S.volumeni.indexOf(v), 1); Lab.pisi(x);
    });
    if (pod === "prune") return prune("volume", r);
    Lab.greska("Upotreba: docker volume ls | create IME | inspect IME | rm IME | prune");
  }

  /* ---------- objava (vježba 08) ---------- */
  function login(a) {
    const u = a[a.indexOf("-u") + 1];
    Lab.pisi("USING WEB-BASED LOGIN\n\nYour one-time device confirmation code is: " + H(4).toUpperCase() + "-" + H(4).toUpperCase() + "\nPress ENTER to open your browser or submit your device code here: https://login.docker.com/activate");
    S.prijavljen = a.includes("-u") && u ? u : "josipv19";
    Lab.ok("\nLogin Succeeded");
    Lab.zuto("(simulacija – prava prijava se radi u terminalu na računalu)");
  }
  function tag(a) {
    const [iz, u] = a;
    const s = nadiSliku(iz || "");
    if (!s || !u) return Lab.greska(s ? "Upotreba: docker tag IZVOR CILJ:tag" : `Error response from daemon: No such image: ${iz}`);
    const { ime, tag: t } = rastaviSliku(u);
    S.slike.push({ ...s, repo: ime, tag: t });
  }
  function push(a) {
    const s = nadiSliku(a[0] || "");
    if (!s) return Lab.greska(`An image does not exist locally with the tag: ${a[0]}`);
    if (!s.repo.includes("/")) return Lab.greska(`denied: requested access to the resource is denied\n(oznaka mora biti oblika korisnicko_ime/repo:tag)`);
    if (!S.prijavljen) return Lab.greska("denied: requested access to the resource is denied\n(prvo: docker login)");
    Lab.pisi(`The push refers to repository [docker.io/${s.repo}]\n${H(12)}: Pushed\n${H(12)}: Pushed\n${H(12)}: Mounted from library/${(s.dockerfile ? rastaviSliku(s.dockerfile.from).ime : "alpine")}\n${s.tag}: digest: ${sha()} size: 1574`);
    Lab.zuto(`(simulacija – stvarna slika ovog seminara je na https://hub.docker.com/r/josipv19/josip-os)`);
  }

  /* ---------- curl s "domaćina" ---------- */
  function curlHost(a) {
    const url = a.find((x) => !x.startsWith("-"));
    if (!url) return Lab.greska("Upotreba: curl <url>   npr. curl localhost:8080");
    const m = url.replace(/^https?:\/\//, "").match(/^(localhost|127\.0\.0\.1|0\.0\.0\.0)(?::(\d+))?/);
    if (m) {
      const port = m[2] || "80";
      const k = S.kontejneri.find((x) => x.status === "running" && (x.portovi.some((p) => p.h === port) || (port === "80" && x.mreze.host !== undefined && x.vrsta === "nginx")));
      if (!k) return Lab.greska(`curl: (7) Failed to connect to ${m[1]} port ${port} after 0 ms: Couldn't connect to server`);
      return Lab.pisi(sadrzajWeba(k) || "(odgovor kontejnera)");
    }
    if (/example\.com/.test(url)) return Lab.pisi('<!doctype html>\n<html>\n<head>\n    <title>Example Domain</title>\n…');
    const ip = url.match(/^(\d+\.\d+\.\d+\.\d+)/);
    if (ip) return Lab.greska(`curl: (28) Failed to connect to ${ip[1]} port 80 after 10000 ms: Timeout\n(IP adrese kontejnera vide se samo unutar Dockera – uđi u kontejner: docker exec -it IME bash)`);
    Lab.greska(`curl: (6) Could not resolve host: ${url}`);
  }

  /* ---------- naredbe UNUTAR kontejnera (docker exec -it / run -it) ---------- */
  function cilj(k, x) {
    const host = x.replace(/^https?:\/\//, "").split(/[:/]/)[0];
    if (/^(www\.)?example\.com$|google\.com$/.test(host)) return Object.keys(k.mreze).some((m) => m !== "none") ? { vani: true, host } : { greska: `Could not resolve host: ${host}` };
    if (host === "localhost" || host === "127.0.0.1") return { k };
    const naMrezi = (y) => Object.keys(k.mreze).filter((m) => m !== "none" && m in y.mreze && y.mreze[m]);
    if (/^\d+\.\d+\.\d+\.\d+$/.test(host)) {
      if (host.endsWith(".0.1")) return { gw: host };
      const y = S.kontejneri.find((c) => c.status === "running" && Object.values(c.mreze).includes(host));
      if (!y || !naMrezi(y).length) return { timeout: host };
      return { k: y };
    }
    // imena: samo u korisnički definiranoj mreži (ugrađeni DNS 127.0.0.11)
    const y = S.kontejneri.find((c) => c.ime === host && c.status === "running");
    const svc = S.servisi.find((s) => s.ime === host);
    if (svc && Object.keys(k.mreze).includes(svc.mreza)) return { svc };
    if (y && naMrezi(y).some((m) => nadiMrezu(m).korisnicka)) return { k: y };
    return { greska: `Could not resolve host: ${host}` };
  }

  function pingIzK(k, a) {
    const x = a.filter((y) => !y.startsWith("-") && !/^\d+$/.test(y))[0];
    if (!x) return Lab.greska("ping: usage error: Destination address required");
    if (k.mreze.none !== undefined) return Lab.greska("ping: connect: Network is unreachable");
    const c = cilj(k, x);
    if (c.greska) return Lab.greska(`ping: ${x}: Name or service not known`);
    if (c.timeout) { Lab.pisi(`PING ${x} (${x}) 56(84) bytes of data.`); return Lab.zuto(`(nema odgovora – ${x} nije u istoj mreži; prekid Ctrl+C)\n--- ${x} ping statistics ---\n3 packets transmitted, 0 received, 100% packet loss`); }
    const ip = c.gw || (c.k ? Object.values(c.k.mreze).find((v) => v && v !== "host") || "127.0.0.1" : "142.251.39.4");
    Lab.pisi(`PING ${x} (${ip}) 56(84) bytes of data.`);
    for (let i = 1; i <= 3; i++) Lab.pisi(`64 bytes from ${c.k && c.k.ime !== x && !/^\d/.test(x) ? `${c.k.ime}.${Object.keys(c.k.mreze)[0]} (${ip})` : ip}: icmp_seq=${i} ttl=64 time=0.0${Math.floor(Math.random() * 90 + 10)} ms`);
    Lab.pisi(`--- ${x} ping statistics ---\n3 packets transmitted, 3 received, 0% packet loss`);
  }

  function unutarKontejnera(k, w, linija) {
    const nar = w[0];
    if (nar === "exit" || nar === "logout") {
      Lab.izadi();
      if (k.interaktivni) { k.status = "exited"; k.izlaz = 0; k.kraj = Date.now(); if (k.rm) S.kontejneri.splice(S.kontejneri.indexOf(k), 1); }
      Lab.pisi("exit");
      return true;
    }
    const debian = k.os === "debian" || k.os === "ubuntu" || k.vrsta === "nginx";
    const nema = (p) => Lab.greska(`${debian ? "bash" : "sh"}: ${p}: command not found`);
    switch (nar) {
      case "ping":
        if (!k.paketi.has("ping") && !k.paketi.has("iputils-ping")) return nema("ping"), true;
        pingIzK(k, w.slice(1)); return true;
      case "curl": {
        if (!k.paketi.has("curl") && k.os === "alpine" && k.vrsta !== "web") return nema("curl"), true;
        const url = w.find((x, i) => i > 0 && !x.startsWith("-"));
        if (!url) return Lab.greska("curl: try 'curl --help' for more information"), true;
        if (k.mreze.none !== undefined) return Lab.greska(`curl: (6) Could not resolve host: ${url}`), true;
        const c = cilj(k, url);
        if (c.greska) Lab.greska(`curl: (6) ${c.greska}`);
        else if (c.timeout) Lab.greska(`curl: (28) Failed to connect to ${c.timeout} port 80: Connection timed out\n(prekinuto – kontejner nije u istoj mreži)`);
        else if (c.vani) Lab.pisi('<!doctype html>\n<html>\n<head>\n    <title>Example Domain</title>\n…');
        else if (c.svc) Lab.pisi(`Hostname: ${c.svc.replike[Math.floor(Math.random() * c.svc.replike.length)]}`);
        else if (c.gw) Lab.greska(`curl: (7) Failed to connect to ${c.gw} port 80: Connection refused`);
        else Lab.pisi(sadrzajWeba(c.k) || `curl: (7) Failed to connect: Connection refused`);
        return true;
      }
      case "wget": if (w.includes("-qO-")) { const c = cilj(k, w[w.length - 1]); Lab.pisi(c.k ? sadrzajWeba(c.k) || "" : c.svc ? `Hostname: ${c.svc.replike[0]}` : "wget: bad address"); } return true;
      case "dig": case "nslookup": {
        const c = cilj(k, w[1] || "");
        Lab.pisi(c.k ? `;; ANSWER SECTION:\n${w[1]}.\t600\tIN\tA\t${Object.values(c.k.mreze)[0]}\n;; SERVER: 127.0.0.11#53` : `;; ->>HEADER<<- status: NXDOMAIN\n;; SERVER: 127.0.0.11#53`);
        return true;
      }
      case "apt-get": case "apt":
        if (!debian) return nema(nar), true;
        if (w[1] === "update") { k.aptUpdate = true; Lab.pisi("Get:1 http://deb.debian.org/debian bookworm InRelease [151 kB]\nGet:2 http://deb.debian.org/debian bookworm/main amd64 Packages [8792 kB]\nFetched 9126 kB in 2s (4563 kB/s)\nReading package lists... Done"); return true; }
        if (w[1] === "install") {
          const p = w.slice(2).filter((x) => !x.startsWith("-"));
          if (!k.aptUpdate) { Lab.pisi("Reading package lists... Done\nBuilding dependency tree... Done"); p.forEach((x) => Lab.greska(`E: Unable to locate package ${x}`)); return true; }
          p.forEach((x) => { k.paketi.add(x); if (x === "iputils-ping") k.paketi.add("ping"); });
          Lab.pisi(`Reading package lists... Done\nThe following NEW packages will be installed:\n  ${p.join(" ")}\nSetting up ${p.join(", ")} ... Done.`);
          return true;
        }
        return Lab.greska("Upotreba: apt-get update | apt-get install -y PAKET"), true;
      case "apk":
        if (w[1] === "add") { w.slice(2).forEach((x) => k.paketi.add(x)); Lab.pisi(`fetch https://dl-cdn.alpinelinux.org/alpine/v3.20/main/x86_64/APKINDEX.tar.gz\nOK: ${w.slice(2).join(" ")} installed`); }
        return true;
      case "cat":
        if (w[1] === "/etc/hosts") Lab.pisi(`127.0.0.1\tlocalhost\n::1\tlocalhost ip6-localhost ip6-loopback\n${Object.values(k.mreze).filter((x) => x && x !== "host").map((ip) => `${ip}\t${kratki(k.id)}`).join("\n")}`);
        else if (w[1] === "/etc/resolv.conf") {
          const korisnicka = Object.keys(k.mreze).some((m) => nadiMrezu(m)?.korisnicka);
          Lab.pisi(korisnicka ? "nameserver 127.0.0.11\noptions ndots:0" : "# preuzeto s domaćina\nnameserver 8.8.8.8\nnameserver 1.1.1.1");
          Lab.zuto(korisnicka ? "→ korisnička mreža: Dockerov ugrađeni DNS (127.0.0.11) zna imena kontejnera" : "→ zadana bridge mreža: DNS domaćina ne zna ništa o kontejnerima, pa imena ne rade");
        } else if (/index\.html$/.test(w[1] || "") && (k.cwd === "/usr/share/nginx/html" || w[1].startsWith("/usr"))) Lab.pisi(sadrzajWeba(k) || "");
        else if (/os-release|fedora-release/.test(w[1] || "")) Lab.pisi(osRelease(k));
        else Lab.greska(`cat: ${w[1] || ""}: No such file or directory`);
        return true;
      case "cd": k.cwd = w[1] ? (w[1].startsWith("/") ? w[1] : (k.cwd === "/" ? "" : k.cwd) + "/" + w[1]) : "/root"; Lab.osvjeziPrompt(); return true;
      case "pwd": Lab.pisi(k.cwd); return true;
      case "echo": {
        const m = linija.match(/^echo\s+(.*?)\s*>\s*(\S+)\s*$/);
        if (m && /index\.html$/.test(m[2]) && (k.cwd === "/usr/share/nginx/html" || m[2].startsWith("/usr"))) { k.html = Lab.rastavi(m[1]).join(" "); return true; }
        if (m) return true;
        Lab.pisi(w.slice(1).join(" ")); return true;
      }
      case "touch": case "mkdir": {
        const vol = (k.montaze || []).find((m) => (w[1] || "").startsWith(m.dst));
        if (vol && vol.ro) return Lab.greska(`${nar}: cannot touch '${w[1]}': Read-only file system`), true;
        if (vol) { const v = S.volumeni.find((x) => x.ime === vol.src); if (v) v.sadrzaj.push(w[1].slice(vol.dst.length + 1)); }
        return true;
      }
      case "ls": {
        const put = w.find((x, i) => i > 0 && !x.startsWith("-")) || k.cwd;
        const vol = (k.montaze || []).find((m) => put.startsWith(m.dst));
        if (vol) { const v = S.volumeni.find((x) => x.ime === vol.src); return Lab.pisi(v ? v.sadrzaj.join("  ") : "(sadržaj s domaćina)"), true; }
        if (put === "/usr/share/nginx/html") return Lab.pisi("50x.html  index.html"), true;
        Lab.pisi("bin  boot  dev  etc  home  lib  media  mnt  opt  proc  root  run  sbin  srv  sys  tmp  usr  var"); return true;
      }
      case "hostname": Lab.pisi(kratki(k.id)); return true;
      case "whoami": Lab.pisi("root"); return true;
      case "ip": case "ifconfig":
        Lab.pisi(`1: lo: <LOOPBACK,UP> inet 127.0.0.1/8\n${Object.entries(k.mreze).filter(([, ip]) => ip && ip !== "host").map(([m, ip], i) => `${i + 2}: eth${i}@if${20 + i}: <BROADCAST,UP> inet ${ip}/${(nadiMrezu(m).subnet || "/16").split("/")[1]}  (${m})`).join("\n")}`);
        return true;
      case "psql": Lab.pisi("psql (16.4)\nmydb=# (simulacija)"); return true;
      case "clear": return false;
      default: nema(nar); return true;
    }
  }

  function exec(a) {
    let i = 0; let it = false;
    for (; i < a.length && a[i].startsWith("-"); i++) if (/[it]/.test(a[i])) it = true;
    const k = nadiK(a[i] || "");
    if (!k) return Lab.greska(`Error response from daemon: No such container: ${a[i] || ""}`);
    if (k.status !== "running") return Lab.greska(`Error response from daemon: container ${k.id} is not running`);
    if (k.sustavni) return Lab.zuto("josip-os je kontejner u kojem radi ova stranica – to si već ti 🙂 (probaj s nekim drugim kontejnerom)");
    const cmd = a.slice(i + 1);
    if (!cmd.length || ["bash", "sh", "ash", "zsh", "/bin/bash", "/bin/sh"].includes(cmd[0]) && cmd.length === 1) {
      if (cmd[0] === "bash" && k.os === "alpine" && k.vrsta !== "nginx") return Lab.greska('OCI runtime exec failed: exec failed: unable to start container process: exec: "bash": executable file not found in $PATH\n(alpine ima "sh" ili "ash")');
      k.cwd = "/"; k.interaktivni = false;
      Lab.udi(k);
      return Lab.ok(`(unutar kontejnera ${k.ime} – 'exit' za izlaz)`);
    }
    unutarKontejnera(k, cmd, cmd.join(" "));
  }

  /* ---------- docker compose (vježba 09) ---------- */
  function compose(a) {
    const pod = a[0];
    const dir = (LabLinux.cwdPrikaz().split("/").pop() || "josip").replace("~", "josip").toLowerCase();
    const yml = procitajDatoteku("docker-compose.yml") ?? procitajDatoteku("compose.yaml");
    if (pod === "version") return Lab.pisi("Docker Compose version v2.29.7");
    const imena = { web: `${dir}-web-1`, db: `${dir}-db-1` }, mreza = `${dir}_app-network`, vol = `${dir}_postgres_data`;
    if (pod === "up") {
      if (yml === null) Lab.zuto("(nema docker-compose.yml u ovom direktoriju – koristim primjer s vježbe 09: nginx + postgres. Vlastiti: dockerfile compose)");
      if (!nadiMrezu(mreza)) S.mreze.push({ ime: mreza, driver: "bridge", subnet: `172.${S.mrezaBroj++}.0.0/16`, id: H(12), sljedeci: 2, korisnicka: true, scope: "local" });
      const m = nadiMrezu(mreza); m.gw = m.subnet.replace(/0\/16$/, "1");
      if (!S.volumeni.find((v) => v.ime === vol)) S.volumeni.push({ ime: vol, t: Date.now(), sadrzaj: ["PG_VERSION", "base", "global"] });
      ["nginx", "postgres"].forEach((s) => { if (!S.slike.find((x) => x.repo === s)) S.slike.push({ repo: s, tag: s === "postgres" ? "16-alpine" : "latest", id: H(12), vel: KATALOG[s].vel, t: Date.now() - 6 * 86400e3, ...KATALOG[s] }); });
      for (const [svc, slika, vrsta, portovi] of [["db", "postgres:16-alpine", "db", []], ["web", "nginx:latest", "nginx", [{ h: "8080", c: "80" }]]]) {
        if (nadiK(imena[svc])) continue;
        if (portovi.length && S.kontejneri.some((k) => k.status === "running" && k.portovi.some((p) => p.h === "8080")))
          return Lab.greska("Error response from daemon: Bind for 0.0.0.0:8080 failed: port is already allocated");
        S.kontejneri.push({ id: H(64), ime: imena[svc], slika, cmd: vrsta === "db" ? ["docker-entrypoint.s…"] : ["/docker-entrypoint.…"], t: Date.now(), start: Date.now(), status: "running", izlaz: 0, portovi, mreze: { [mreza]: slobodniIp(m) }, vrsta, logovi: vrsta === "nginx" ? ["Configuration complete; ready for start up"] : ["database system is ready to accept connections"], paketi: new Set(["curl"]), os: vrsta === "db" ? "alpine" : "debian", html: "<h1>Pozdrav iz Docker Compose mreže!</h1>", montaze: vrsta === "db" ? [{ src: vol, dst: "/var/lib/postgresql/data" }] : [{ src: "./html", dst: "/usr/share/nginx/html", bind: true }], compose: true });
      }
      return Lab.pisi(`[+] Running 4/4\n ✔ Network ${mreza}      Created\n ✔ Volume "${vol}"  Created\n ✔ Container ${imena.db}       Started\n ✔ Container ${imena.web}      Started`);
    }
    const mojI = S.kontejneri.filter((k) => k.compose);
    if (pod === "ps") return Lab.pisi(Lab.tablica(["NAME", "IMAGE", "SERVICE", "STATUS", "PORTS"], mojI.map((k) => [k.ime, k.slika, k.ime.split("-").slice(-2, -1)[0], stanje(k), portoviTekst(k)])));
    if (pod === "logs") return mojI.filter((k) => !a[a.length - 1] || a.length < 2 || k.ime.includes(a[a.length - 1])).forEach((k) => k.logovi.forEach((l) => Lab.pisi(`${k.ime.split("-").slice(-2, -1)[0].padEnd(4)} | ${l}`)));
    if (pod === "exec") { const k = mojI.find((x) => x.ime.includes(`-${a[1]}-`)); if (!k) return Lab.greska(`service "${a[1]}" is not running`); return unutarKontejnera(k, a.slice(2), a.slice(2).join(" ")); }
    if (pod === "down") {
      if (!mojI.length) return Lab.pisi("(ništa za zaustaviti)");
      S.kontejneri = S.kontejneri.filter((k) => !k.compose);
      S.mreze = S.mreze.filter((m) => m.ime !== mreza);
      const v = a.includes("-v");
      if (v) S.volumeni = S.volumeni.filter((x) => x.ime !== vol);
      return Lab.pisi(`[+] Running ${v ? 4 : 3}/${v ? 4 : 3}\n ✔ Container ${imena.web}  Removed\n ✔ Container ${imena.db}   Removed\n${v ? ` ✔ Volume ${vol}  Removed\n` : ""} ✔ Network ${mreza}  Removed`);
    }
    Lab.greska("Upotreba: docker compose up -d | ps | logs [servis] | exec SERVIS NAREDBA | down [-v] | version");
  }

  /* ---------- docker swarm i service (vježba 09) ---------- */
  function swarm(a) {
    if (a[0] === "init") {
      if (S.swarm) return Lab.greska("Error response from daemon: This node is already part of a swarm.");
      S.swarm = { id: H(25) };
      S.mreze.push({ ime: "ingress", driver: "overlay", subnet: "10.0.0.0/24", gw: "10.0.0.1", id: H(12), sljedeci: 2, korisnicka: true, scope: "swarm" });
      return Lab.pisi(`Swarm initialized: current node (${S.swarm.id}) is now a manager.\n\nTo add a worker to this swarm, run the following command:\n\n    docker swarm join --token SWMTKN-1-${H(50)}-${H(25)} 172.17.0.2:2377\n\nTo add a manager to this swarm, run 'docker swarm join-token manager' and follow the instructions.`);
    }
    if (a[0] === "leave") {
      if (!S.swarm) return Lab.greska("Error response from daemon: This node is not part of a swarm");
      if (!a.includes("--force") && !a.includes("-f")) return Lab.greska("Error response from daemon: You are attempting to leave the swarm on a node that is participating as a manager. … Use `--force` to suppress this message.");
      S.swarm = null; S.servisi = []; S.kontejneri = S.kontejneri.filter((k) => !k.servis);
      S.mreze = S.mreze.filter((m) => m.driver !== "overlay");
      return Lab.pisi("Node left the swarm.");
    }
    Lab.greska("Upotreba: docker swarm init [--advertise-addr eth0] | docker swarm leave --force");
  }
  const trebaSwarm = () => { if (!S.swarm) { Lab.greska('Error response from daemon: This node is not a swarm manager. Use "docker swarm init" or "docker swarm join" to connect this node to swarm and try again.'); return false; } return true; };

  function replike(s, n) {
    while (s.replike.length < n) {
      const id = H(12); s.replike.push(id);
      const m = nadiMrezu(s.mreza) || nadiMrezu("ingress");
      S.kontejneri.push({ id: id + H(52), ime: `${s.ime}.${s.replike.length}.${H(25)}`, slika: `${s.slika}:latest`, cmd: KATALOG[rastaviSliku(s.slika).ime]?.cmd || ["/bin/sh"], t: Date.now(), start: Date.now(), status: "running", izlaz: 0, portovi: [], mreze: { [m.ime]: slobodniIp(m) }, vrsta: KATALOG[rastaviSliku(s.slika).ime]?.vrsta || "shell", logovi: [], paketi: new Set(), os: "alpine", servis: s.ime });
    }
    while (s.replike.length > n) { const id = s.replike.pop(); S.kontejneri = S.kontejneri.filter((k) => !k.id.startsWith(id)); }
  }

  function service(a) {
    if (!trebaSwarm()) return;
    const [pod, ...r] = a;
    if (pod === "create") {
      const v = (f) => { const i = r.indexOf(f); return i >= 0 ? r[i + 1] : null; };
      const ime = v("--name") || imeKontejnera(), n = parseInt(v("--replicas") || "1", 10), mreza = v("--network");
      const pub = v("--publish") || v("-p");
      const slika = r.filter((x, i) => !x.startsWith("-") && !r[i - 1]?.startsWith("-")).pop();
      if (!slika) return Lab.greska('"docker service create" requires at least 1 argument.');
      if (mreza && !nadiMrezu(mreza)) return Lab.greska(`Error response from daemon: network ${mreza} not found`);
      if (S.servisi.find((s) => s.ime === ime)) return Lab.greska(`Error response from daemon: rpc error: code = AlreadyExists desc = name conflicts with an existing object: service ${ime} already exists`);
      const hostMode = pub && pub.startsWith("mode=host");
      const s = { ime, id: H(25), slika: rastaviSliku(slika).ime, replike: [], zeljeno: n, mreza: mreza || "ingress", pub, hostMode };
      S.servisi.push(s);
      replike(s, hostMode ? Math.min(n, 1) : n);
      Lab.pisi(`${s.id}\noverall progress: ${s.replike.length} out of ${n} tasks`);
      for (let i = 1; i <= n; i++) Lab.pisi(`${i}/${n}: running   [==================================================>]`);
      return Lab.pisi("verify: Service " + s.id + " converged");
    }
    if (pod === "ls") return Lab.pisi(Lab.tablica(["ID", "NAME", "MODE", "REPLICAS", "IMAGE", "PORTS"], S.servisi.map((s) => [s.id.slice(0, 12), s.ime, "replicated", `${s.replike.length}/${s.zeljeno}`, `${s.slika}:latest`, s.pub ? `*:${(s.pub.match(/(\d+)[:,]/) || s.pub.match(/published=(\d+)/) || [, s.pub])[1]}->80/tcp` : ""])));
    const s = S.servisi.find((x) => x.ime === r[0] || (pod === "scale" && r[0] && x.ime === r[0].split("=")[0]) || (pod === "scale" && r[1] && x.ime === r[1].split("=")[0]));
    if (pod === "ps") {
      if (!s) return Lab.greska(`no such service: ${r[0]}`);
      return Lab.pisi(Lab.tablica(["ID", "NAME", "IMAGE", "NODE", "DESIRED STATE", "CURRENT STATE", "ERROR"], Array.from({ length: s.zeljeno }, (_, i) => [H(12), `${s.ime}.${i + 1}`, `${s.slika}:latest`, "josip-os", "Running", i < s.replike.length ? `Running ${Lab.prije(Date.now() - 5000)}` : "Pending 3 seconds ago", i < s.replike.length ? "" : '"no suitable node (host-mode port already in use on 1 node)"'])));
    }
    if (pod === "scale") {
      const arg = r.find((x) => x.includes("="));
      if (!s || !arg) return Lab.greska("Upotreba: docker service scale IME=BROJ");
      const n = parseInt(arg.split("=")[1], 10);
      s.zeljeno = n; replike(s, s.hostMode ? 1 : n);
      return Lab.pisi(`${s.ime} scaled to ${n}\noverall progress: ${s.replike.length} out of ${n} tasks${s.hostMode && n > 1 ? "\n(mode=host: na jednom čvoru samo jedna replika po portu – ostale su Pending)" : "\nverify: Service converged"}`);
    }
    if (pod === "rm") return r.forEach((x) => { const t = S.servisi.find((y) => y.ime === x); if (!t) return Lab.greska(`Error: no such service: ${x}`); replike(t, 0); S.servisi.splice(S.servisi.indexOf(t), 1); Lab.pisi(x); });
    Lab.greska("Upotreba: docker service create --name IME --replicas N [--network M] SLIKA | ls | ps IME | scale IME=N | rm IME");
  }

  function node(a) {
    if (!trebaSwarm()) return;
    if (a[0] !== "ls") return Lab.greska("Upotreba: docker node ls");
    Lab.pisi(Lab.tablica(["ID", "HOSTNAME", "STATUS", "AVAILABILITY", "MANAGER STATUS", "ENGINE VERSION"], [[S.swarm.id + " *", "josip-os", "Ready", "Active", "Leader", "27.3.1"]]));
  }

  /* ---------- kubectl (vježba 09, voting app) ---------- */
  function kubectl(a) {
    const s = a.join(" ");
    const app = [["vote", "dockersamples/examplevotingapp_vote", "NodePort", "10.96.12.41", "8080:31000/TCP"], ["result", "dockersamples/examplevotingapp_result", "NodePort", "10.96.88.7", "8081:31001/TCP"],
      ["redis", "redis:alpine", "ClusterIP", "10.96.45.2", "6379/TCP"], ["db", "postgres:15-alpine", "ClusterIP", "10.96.3.19", "5432/TCP"], ["worker", "dockersamples/examplevotingapp_worker", null]];
    if (/^get nodes/.test(s)) return Lab.pisi(Lab.tablica(["NAME", "STATUS", "ROLES", "AGE", "VERSION"], [["controlplane", "Ready", "control-plane", "42m", "v1.31.0"], ["node01", "Ready", "<none>", "41m", "v1.31.0"]]));
    if (/^get (ns|namespaces?)/.test(s)) return Lab.pisi(Lab.tablica(["NAME", "STATUS", "AGE"], [["default", "Active", "42m"], ["kube-node-lease", "Active", "42m"], ["kube-public", "Active", "42m"], ["kube-system", "Active", "42m"]]));
    if (/^apply -f/.test(s)) { S.k8s = true; return app.forEach(([n, , t]) => { Lab.pisi(`deployment.apps/${n} created`); if (t) Lab.pisi(`service/${n} created`); }); }
    if (/^delete -f/.test(s)) { if (!S.k8s) return Lab.greska("Error from server (NotFound)"); S.k8s = false; return app.forEach(([n, , t]) => { Lab.pisi(`deployment.apps "${n}" deleted`); if (t) Lab.pisi(`service "${n}" deleted`); }); }
    if (/^get/.test(s)) {
      if (!S.k8s) return Lab.pisi("No resources found in default namespace.");
      const sto = s.replace(/^get\s+/, "").split(/[\s,]+/);
      if (sto.some((x) => /^deploy/.test(x))) Lab.pisi(Lab.tablica(["NAME", "READY", "UP-TO-DATE", "AVAILABLE", "AGE"], app.map(([n]) => [`deployment.apps/${n}`, "1/1", 1, 1, "2m"])) + "\n");
      if (sto.some((x) => /^(po|pods?)$/.test(x))) Lab.pisi(Lab.tablica(["NAME", "READY", "STATUS", "RESTARTS", "AGE"], app.map(([n]) => [`pod/${n}-${H(10)}-${H(5)}`, "1/1", "Running", 0, "2m"])) + "\n");
      if (sto.some((x) => /^(svc|services?|vote|result)$/.test(x))) Lab.pisi(Lab.tablica(["NAME", "TYPE", "CLUSTER-IP", "EXTERNAL-IP", "PORT(S)", "AGE"], [["service/kubernetes", "ClusterIP", "10.96.0.1", "<none>", "443/TCP", "42m"], ...app.filter((x) => x[2] && (!/vote|result/.test(s) || /svc vote|result/.test(s) && /vote|result/.test(x[0]) || !/svc (vote|result)/.test(s))).map(([n, , t, ip, p]) => [`service/${n}`, t, ip, "<none>", p, "2m"])]));
      return;
    }
    if (/^port-forward/.test(s)) { const m = s.match(/svc\/(\w+)\s+(\d+):(\d+)/); return Lab.pisi(m ? `Forwarding from 127.0.0.1:${m[2]} -> ${m[3]}\nForwarding from [::1]:${m[2]} -> ${m[3]}` : "Upotreba: kubectl port-forward svc/vote 8080:80"); }
    if (/^(version|cluster-info)/.test(s)) return Lab.pisi("Client Version: v1.31.0\nServer Version: v1.31.0");
    Lab.greska("Upotreba: kubectl get nodes|ns|pods|svc|deploy,po,svc · kubectl apply -f . · kubectl delete -f . · kubectl port-forward svc/vote 8080:80");
  }

  /* ---------- predlošci (vježbe 05, 08, 09) ---------- */
  const PREDLOSCI = {
    minimalni: { Dockerfile: 'FROM python:3.12-slim\nCOPY app.py /app.py\nWORKDIR /\nCMD ["python", "app.py"]\n',
      "app.py": 'import random\ngreetings = [\n    "Avokado je voće, ne povrće",\n    "Eiffel-ov toranj je ljeti viši za 15 cm!",\n    "Australija je šira nego mjesec!",\n    "Venera se okreće u krivome smjeru!",\n    "Ne možeš poljubiti svoj lakat!",\n]\nprint(random.choice(greetings))\n' },
    primjer1: { Dockerfile: 'FROM fedora:44\nWORKDIR /\nRUN dnf install -y figlet\nENTRYPOINT ["figlet"]\nCMD ["radi li sada!"]\n' },
    primjer1los: { Dockerfile: 'FROM fedora:44\nWORKDIR /\nCMD ["cat /etc/fedora-release"]\n' },
    primjer2: { Dockerfile: 'FROM ubuntu:24.04\nRUN apt-get update && apt-get install -y jp2a vim\nRUN useradd -m arni\nENV WEBSITE1=https://37.27.193.216.sslip.io/vjezbe/slika.jpg\nADD $WEBSITE1 /\nWORKDIR /\nUSER arni\nCMD ["jp2a", "slika.jpg"]\n' },
    web: { Dockerfile: 'FROM python:3.11-slim\nCOPY index.html /site/index.html\nWORKDIR /site\nEXPOSE 8080\nCMD ["python", "-m", "http.server", "8080", "--directory", "/site"]\n',
      "index.html": '<h1>moja 1. docker slika na Docker Hub</h1><p>Docker Hub i cloud</p>\n' },
    volumen: { Dockerfile: 'FROM nginx:latest\nRUN echo "<h1>Pozdrav od tvog volume-a</h1>" > /usr/share/nginx/html/index.html\nVOLUME /usr/share/nginx/html\n' },
    compose: { "docker-compose.yml": "services:\n  web:\n    image: nginx:latest\n    ports:\n      - \"8080:80\"\n    volumes:\n      - ./html:/usr/share/nginx/html\n    networks:\n      - app-network\n    depends_on:\n      - db\n  db:\n    image: postgres:16-alpine\n    environment:\n      POSTGRES_DB: mydb\n      POSTGRES_USER: user\n      POSTGRES_PASSWORD: password\n    volumes:\n      - postgres_data:/var/lib/postgresql/data\n    networks:\n      - app-network\nnetworks:\n  app-network:\n    driver: bridge\nvolumes:\n  postgres_data:\n" }
  };
  function predlozak(a) {
    const p = PREDLOSCI[a[0]];
    if (!p) return Lab.pisi(`Upotreba: dockerfile <predložak>  – zapiše datoteke u trenutni direktorij
  minimalni    V05: python:3.12-slim + app.py (nasumična zanimljivost)
  primjer1     V05: fedora + figlet s ENTRYPOINT i CMD (konačna verzija)
  primjer1los  V05: CMD s krivom sintaksom (pogledaj grešku!)
  primjer2     V05: ubuntu + jp2a + korisnik arni
  web          V08: python http.server na portu 8080 + index.html
  volumen      V06: nginx s VOLUME uputom
  compose      V09: docker-compose.yml (nginx + postgres)
Primjer: mkdir -p ~/primjer1 && cd ~/primjer1  →  dockerfile primjer1  →  cat Dockerfile  →  docker build -t primjer1:06 .  →  docker run primjer1:06 RADI!!!`);
    Object.entries(p).forEach(([ime, sadrzaj]) => { LabLinux._pisiDatoteku(ime, sadrzaj); Lab.ok(`zapisano: ${ime}`); });
  }

  /* ---------- glavna naredba "docker" ---------- */
  function docker(a) {
    init();
    const [pod, ...r] = a;
    const mapa = {
      run, ps, images, pull: (x) => { const s = nadiSliku(x[0] || ""); if (!x[0]) return Lab.greska('"docker pull" requires exactly 1 argument.'); if (s) return Lab.pisi(`${rastaviSliku(x[0]).tag}: Pulling from library/${rastaviSliku(x[0]).ime}\nDigest: ${sha()}\nStatus: Image is up to date for ${x[0]}`); const n = preuzmi(x[0], true); if (n) Lab.pisi(`docker.io/${n.repo.includes("/") ? n.repo : "library/" + n.repo}:${n.tag}`); },
      start, stop, kill, restart, rm, rmi, logs, inspect, exec, history, build, network, volume, login, tag, push, compose, swarm, service, node,
      attach: (x) => { const k = nadiK(x.filter((y) => !y.startsWith("-") && !y.startsWith("ctrl"))[0] || ""); if (!k) return Lab.greska("No such container"); Lab.pisi(k.logovi.slice(-3).join("\n")); Lab.zuto("(odspajanje: Ctrl+P Ctrl+Q – u pregledniku se samo vraćaš u terminal)"); },
      logout: () => { S.prijavljen = null; Lab.pisi("Removing login credentials for https://index.docker.io/v1/"); },
      version: () => Lab.pisi("Client: Docker Engine - Community\n Version:           27.3.1 (simulacija u pregledniku)\nServer:\n Engine:\n  Version:          27.3.1"),
      "--version": () => Lab.pisi("Docker version 27.3.1, build ce12230 (simulacija u pregledniku)"),
      container: (x) => x[0] === "prune" ? prune("container", x.slice(1)) : x[0] === "ls" ? ps(x.slice(1)) : mapa[x[0]] ? mapa[x[0]](x.slice(1)) : Lab.greska("Upotreba: docker container ls|prune|…"),
      image: (x) => x[0] === "prune" ? prune("image", x.slice(1)) : x[0] === "ls" ? images(x.slice(1)) : x[0] === "rm" ? rmi(x.slice(1)) : x[0] === "inspect" ? inspect(x.slice(1)) : x[0] === "history" ? history(x.slice(1)) : Lab.greska("Upotreba: docker image ls|prune [-a]|rm|inspect|history"),
      buildx: (x) => x[0] === "build" ? (build(x.slice(1)), x.includes("--push") && push([x[x.indexOf("-t") + 1]])) : Lab.greska("Upotreba: docker buildx build …"),
      system: (x) => x[0] === "prune" ? (prune("container", ["-f"]), prune("image", ["-f"])) : Lab.pisi("Upotreba: docker system prune")
    };
    if (!pod || pod === "--help") return Lab.pisi("Usage:  docker [OPTIONS] COMMAND\n\nNajčešće naredbe: run, ps, images, pull, build, exec, stop, start, kill, rm, rmi, logs, inspect,\nnetwork, volume, compose, swarm, service, login, push, tag\n\nUpiši 'vjezbe' za primjere po vježbama.");
    const f = mapa[pod];
    if (!f) return Lab.greska(`docker: unknown command: docker ${pod}\nRun 'docker --help' for more information`);
    f(r);
  }

  // $(docker ps -aq) → ID-jevi
  function zamjena(w) {
    init();
    if (w === "$(docker ps -aq)" || w === "$(docker ps -qa)" || w === "docker ps -aq" || w === "docker ps -qa") return S.kontejneri.filter((k) => !k.sustavni).map((k) => kratki(k.id));
    if (w === "$(docker ps -q)" || w === "docker ps -q") return S.kontejneri.filter((k) => !k.sustavni && k.status === "running").map((k) => kratki(k.id));
    if (w === "$(docker images -q)" || w === "docker images -q") return [...new Set(S.slike.filter((s) => !s.repo.startsWith("josipv19/josip-os")).map((s) => s.id))];
    return [w];
  }

  Lab.registriraj("docker", docker);
  Lab.registriraj("docker-compose", (a) => compose(a));
  Lab.registriraj("kubectl", kubectl);
  Lab.registriraj("curl", curlHost);
  Lab.registriraj("dockerfile", predlozak);

  return { zamjena, unutarKontejnera, init, _S: S };
})();
