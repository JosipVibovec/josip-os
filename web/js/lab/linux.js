/* =========================================================
   Josip OS – MMOS lab: Linux osnove (vježbe 03 i 05)
   Autor: Josip Vibovec · MMOS seminar 1
   Mali virtualni datotečni sustav u pregledniku:
   ls, pwd, cd, mkdir, touch, cat, echo > / >>, rm, nano
   i sistemske naredbe uname, df, free, top, uptime, hostname, date.
   Direktorij /usr/share/nginx/html sadrži STVARNE datoteke stranice
   (cat ih dohvaća s poslužitelja). Plus figlet (vježba 05) i "vjezbe".
   ========================================================= */
"use strict";

const LabLinux = (() => {
  const D = (djeca = {}) => ({ tip: "dir", djeca });
  const F = (sadrzaj = "", url = null) => ({ tip: "file", sadrzaj, url });

  const root = D({
    bin: D({ bash: F("(ELF binarka)"), ls: F("(ELF binarka)"), cat: F("(ELF binarka)") }),
    etc: D({
      hostname: F("josip-os\n"),
      "os-release": F('NAME="Alpine Linux"\nID=alpine\nVERSION_ID=3.20\nPRETTY_NAME="Alpine Linux v3.20"\n'),
      hosts: F("127.0.0.1\tlocalhost\n::1\tlocalhost ip6-localhost\n172.17.0.2\tjosip-os\n"),
      "resolv.conf": F("nameserver 127.0.0.11\noptions ndots:0\n"),
      nginx: D({ "conf.d": D({ "default.conf": F("", "/README.md#nginx") }) })
    }),
    home: D({ gost: D({
      "info.txt": F("MMOS lab u pregledniku.\nUpiši 'vjezbe' za popis naredbi po vježbama.\n"),
      "citaj_me.txt": F("Dobrodošao, gost!\nOvo je tvoj kućni direktorij na Josip OS-u.\nProbaj: ls -l | grep jos\nProbaj: jski pozdrav.jos\nProbaj: man jski\n"),
      "gradovi.txt": F("Zagreb\nSplit\nRijeka\nOsijek\nZadar\nPula\nDubrovnik\nŠibenik\nVaraždin\nKarlovac\nVukovar\nPoreč\nRovinj\nSplit\nRijeka\n"),
      "pozdrav.jos": F('# Prvi program na jeziku jski\nneka ime = "gost"\nispiši "Bok, " + ime + "! Dobrodošao na Josip OS."\nponovi 3 puta {\n  ispiši "🐳 kontejner"\n}\n'),
      "dockerhub.jos": F('# FizzBuzz, ali kontejnerski: Docker / Hub / DockerHub\nneka i = 1\ndok i <= 15 {\n  ako i % 15 == 0 {\n    ispiši "DockerHub"\n  } inače ako i % 3 == 0 {\n    ispiši "Docker"\n  } inače ako i % 5 == 0 {\n    ispiši "Hub"\n  } inače {\n    ispiši i\n  }\n  neka i = i + 1\n}\n'),
      "podmreza.jos": F('# Koliko računala stane u podmrežu /n?\nfunkcija racunala(n) {\n  vrati 2 ^ (32 - n) - 2\n}\nneka n = 24\ndok n <= 30 {\n  ispiši "/" + n + " → " + racunala(n) + " računala"\n  neka n = n + 1\n}\n'),
      "kocka.jos": F('# Bacanje kocke dok ne padne šestica\nneka bacanja = 0\nneka k = 0\ndok k != 6 {\n  neka k = slučajno(1, 6)\n  neka bacanja = bacanja + 1\n  ispiši "🎲 " + k\n}\nispiši "Šestica nakon " + bacanja + " bacanja!"\n')
    }) }),
    tmp: D(), var: D({ lib: D({ docker: D() }) }),
    usr: D({ share: D({ nginx: D({ html: D({
      "index.html": F("", "/index.html"), "o-meni.html": F("", "/o-meni.html"), "terminal.html": F("", "/terminal.html"), "projekti.html": F("", "/projekti.html"), "kontakt.html": F("", "/kontakt.html"), "404.html": F("", "/404.html"), "README.md": F("", "/README.md"),
      "humans.txt": F("", "/humans.txt"), "robots.txt": F("", "/robots.txt"), "favicon.svg": F("", "/favicon.svg"), "og.png": F("(slika 1200×630 za pregled poveznice)\n"),
      "build-info.json": F("", "/build-info.json"),
      css: D({ "style.css": F("", "/css/style.css") }),
      data: D({ "sadrzaj.json": F("", "/data/sadrzaj.json") }),
      js: D({ "app.js": F("", "/js/app.js"), "pool.js": F("", "/js/pool.js"), "gradovi.js": F("", "/js/gradovi.js"), "zabava.js": F("", "/js/zabava.js"), "jski.js": F("", "/js/jski.js"),
        igre: D({ "okvir.js": F("", "/js/igre/okvir.js"), "tetris.js": F("", "/js/igre/tetris.js"), "igra2048.js": F("", "/js/igre/igra2048.js"), "minolovac.js": F("", "/js/igre/minolovac.js"), "zmija.js": F("", "/js/igre/zmija.js"), "cetiri.js": F("", "/js/igre/cetiri.js"), "parovi.js": F("", "/js/igre/parovi.js"), "vjesala.js": F("", "/js/igre/vjesala.js"), "pong.js": F("", "/js/igre/pong.js") }),
        lab: D({ "jezgra.js": F("", "/js/lab/jezgra.js"), "mreza.js": F("", "/js/lab/mreza.js"), "linux.js": F("", "/js/lab/linux.js"), "docker.js": F("", "/js/lab/docker.js") }) })
    }) }) }) })
  });

  let cwd = "/home/gost";
  const HOME = "/home/gost";

  function apsolutna(p) {
    if (!p || p === "~") return HOME;
    if (p.startsWith("~/")) p = HOME + p.slice(1);
    const dijelovi = (p.startsWith("/") ? p : cwd + "/" + p).split("/");
    const r = [];
    for (const d of dijelovi) { if (!d || d === ".") continue; if (d === "..") r.pop(); else r.push(d); }
    return "/" + r.join("/");
  }
  function cvor(p) {
    let c = root;
    for (const d of apsolutna(p).split("/").filter(Boolean)) { if (c.tip !== "dir" || !c.djeca[d]) return null; c = c.djeca[d]; }
    return c;
  }
  function roditelj(p) { const a = apsolutna(p); const i = a.lastIndexOf("/"); return [cvor(a.slice(0, i) || "/"), a.slice(i + 1)]; }
  const cwdPrikaz = () => (cwd === HOME ? "~" : cwd.startsWith(HOME + "/") ? "~" + cwd.slice(HOME.length) : cwd);

  function ls(a) {
    const zast = a.filter((x) => x.startsWith("-")).join("");
    const put = a.find((x) => !x.startsWith("-")) || ".";
    const c = cvor(put);
    if (!c) return Lab.greska(`ls: cannot access '${put}': No such file or directory`);
    if (c.tip === "file") return Lab.pisi(put);
    let imena = Object.keys(c.djeca).sort();
    if (zast.includes("a")) imena = [".", "..", ...imena];
    if (zast.includes("l")) {
      return Lab.pisi(imena.map((i) => {
        const n = c.djeca[i] || { tip: "dir" };
        const dir = n.tip === "dir";
        return `${dir ? "drwxr-xr-x" : "-rw-r--r--"} 1 gost gost ${String(dir ? 4096 : (n.sadrzaj || "").length || 512).padStart(5)} Dec 13 12:00 ${i}${dir ? "/" : ""}`;
      }).join("\n"));
    }
    Lab.pisi(imena.map((i) => (c.djeca[i] && c.djeca[i].tip === "dir" ? i + "/" : i)).join(Lab.uCijevi() ? "\n" : "  ") || "");
  }

  function cd(a) {
    const c = cvor(a[0] || "~");
    if (!c) return Lab.greska(`cd: ${a[0]}: No such file or directory`);
    if (c.tip !== "dir") return Lab.greska(`cd: ${a[0]}: Not a directory`);
    cwd = apsolutna(a[0] || "~");
    Lab.osvjeziPrompt();
  }

  function mkdir(a) {
    const p = a.includes("-p"), putovi = a.filter((x) => x !== "-p");
    if (!putovi.length) return Lab.greska("mkdir: missing operand");
    for (const put of putovi) {
      if (p) {
        let c = root;
        for (const d of apsolutna(put).split("/").filter(Boolean)) { c.djeca[d] = c.djeca[d] || D(); c = c.djeca[d]; }
        continue;
      }
      const [r, ime] = roditelj(put);
      if (!r) return Lab.greska(`mkdir: cannot create directory '${put}': No such file or directory`);
      if (r.djeca[ime]) return Lab.greska(`mkdir: cannot create directory '${put}': File exists`);
      r.djeca[ime] = D();
    }
  }

  function touch(a) {
    for (const put of a) {
      const [r, ime] = roditelj(put);
      if (!r) return Lab.greska(`touch: cannot touch '${put}': No such file or directory`);
      r.djeca[ime] = r.djeca[ime] || F("");
    }
  }

  async function cat(a) {
    if (!a.length) return Lab.greska("cat: nedostaje datoteka (npr. cat info.txt)");
    for (const put of a) {
      const c = cvor(put);
      if (!c) { Lab.greska(`cat: ${put}: No such file or directory`); continue; }
      if (c.tip === "dir") { Lab.greska(`cat: ${put}: Is a directory`); continue; }
      if (c.url) {
        try {
          const t = await (await fetch(c.url.split("#")[0], { cache: "no-cache" })).text();
          const retci = t.split("\n");
          Lab.pisi(retci.slice(0, 80).join("\n") + (retci.length > 80 ? `\n… (${retci.length - 80} redaka više)` : ""));
        } catch (e) { Lab.greska(`cat: ${put}: greška pri čitanju`); }
      } else Lab.pisi(c.sadrzaj.replace(/\n$/, ""));
    }
  }

  function echo(a, linija) {
    const m = linija.match(/^echo\s+(.*?)\s*(>>?)\s*(\S+)\s*$/);
    if (m) {
      const tekst = Lab.rastavi(m[1]).join(" ") + "\n";
      const [r, ime] = roditelj(m[3]);
      if (!r) return Lab.greska(`bash: ${m[3]}: No such file or directory`);
      if (r.djeca[ime] && r.djeca[ime].url) return Lab.greska(`bash: ${m[3]}: Read-only file system (datoteke stranice su dio slike)`);
      const staro = m[2] === ">>" && r.djeca[ime] ? r.djeca[ime].sadrzaj : "";
      r.djeca[ime] = F(staro + tekst);
      return;
    }
    Lab.pisi(a.join(" "));
  }

  function rm(a) {
    const putovi = a.filter((x) => !x.startsWith("-"));
    if (putovi.includes("/") || putovi.includes("/*")) return Lab.greska("Lijepo pokušano. 😄 Korijenski direktorij ostaje gdje jest.");
    const rek = a.some((x) => /^-\w*r/.test(x));
    for (const put of putovi) {
      const [r, ime] = roditelj(put);
      const c = r && r.djeca[ime];
      if (!c) { Lab.greska(`rm: cannot remove '${put}': No such file or directory`); continue; }
      if (c.url || apsolutna(put).startsWith("/usr")) { Lab.greska(`rm: cannot remove '${put}': Read-only file system`); continue; }
      if (c.tip === "dir" && !rek) { Lab.greska(`rm: cannot remove '${put}': Is a directory`); continue; }
      delete r.djeca[ime];
    }
  }

  const uname = (a) => Lab.pisi(a.includes("-a") ? "Linux josip-os 6.6.32-linuxkit #1 SMP x86_64 Linux" : "Linux");
  const hostname = () => Lab.pisi("josip-os");
  const date = () => Lab.pisi(new Date().toUTCString().replace("GMT", "UTC"));
  const uptime = () => Lab.pisi(` ${new Date().toTimeString().slice(0, 8)} up ${Math.floor(performance.now() / 60000)} min,  1 user,  load average: 0.03, 0.05, 0.01`);

  function df() {
    Lab.pisi(Lab.tablica(["Filesystem", "Size", "Used", "Avail", "Use%", "Mounted on"], [
      ["overlay", "59G", "12G", "44G", "22%", "/"], ["tmpfs", "64M", "0", "64M", "0%", "/dev"],
      ["shm", "64M", "0", "64M", "0%", "/dev/shm"], ["/dev/sda1", "59G", "12G", "44G", "22%", "/etc/hosts"]
    ], 2));
  }
  function free() {
    Lab.pisi(Lab.tablica(["", "total", "used", "free", "shared", "buff/cache", "available"], [
      ["Mem:", "7.7Gi", "1.2Gi", "5.1Gi", "3.0Mi", "1.4Gi", "6.2Gi"], ["Swap:", "2.0Gi", "0B", "2.0Gi", "", "", ""]
    ], 2));
  }
  function top() {
    Lab.pisi(`top - ${new Date().toTimeString().slice(0, 8)} up ${Math.floor(performance.now() / 60000)} min,  1 user,  load average: 0.03, 0.05, 0.01
Tasks:   4 total,   1 running,   3 sleeping,   0 stopped,   0 zombie
%Cpu(s):  0.7 us,  0.3 sy,  0.0 ni, 99.0 id,  0.0 wa
MiB Mem :   7889.4 total,   5221.0 free,   1230.2 used,   1438.2 buff/cache

  PID USER      PR  NI    VIRT    RES    SHR S  %CPU  %MEM     TIME+ COMMAND
    1 nginx     20   0   10744   5632   4480 S   0.0   0.1   0:00.04 nginx
   29 nginx     20   0   11208   3100   1720 S   0.0   0.0   0:00.12 nginx: worker
   30 nginx     20   0   11208   3088   1720 S   0.0   0.0   0:00.09 nginx: worker
   41 josip     20   0    1680   1024    896 R   0.3   0.0   0:00.01 top`);
    Lab.zuto("(snimka stanja; pravi top se osvježava dok ne pritisneš q)");
  }

  const nano = (a) => Lab.zuto(`${a[0] || "nano"}: uređivači nisu dostupni u pregledniku. Koristi: echo "tekst" > ${a[0] || "datoteka.txt"}  pa  cat ${a[0] || "datoteka.txt"}`);

  function figlet(a) {
    const t = a.join(" ") || "MMOS";
    if (typeof Gradovi !== "undefined") Lab.pisi(Gradovi.natpis(t.slice(0, 16)).join("\n"), "art natpis");
  }

  function vjezbe() {
    Lab.pisi(
`MMOS lab u pregledniku – naredbe po vježbama (sve rade u ovom terminalu):

V02 Umrežavanje   ipconfig /all · ifconfig · ip addr · ping 8.8.8.8 · ping www.google.com
                  tracert 8.8.8.8 · traceroute · netstat -an · ss -tuln · nslookup · dig
                  subnet 10.0.5.42/24 · podijeli 172.16.8.0/24 4 · ip2bin · privatna
                  bin2ip 10101100.00010000.00001010.00000101 · ipv6 2001:0db8::0001/64
V03 Virtualizacija ls · pwd · mkdir test_vm · cd test_vm · echo "x" > info.txt · cat info.txt
                  uname -a · top · df -h · free -h · uptime
V04 Docker osnove docker pull hello-world · docker run hello-world · docker ps -a · docker images
                  docker run jpetazzo/clock · docker run -d … · docker start|stop|kill|logs
                  docker rmi alpine · docker container prune · docker image prune -a
                  docker stop $(docker ps -aq) · docker rm $(docker ps -aq)
V05 Dockerfile    docker build -t primjer1:01 . · figlet "radi li?" · docker history
V06 Mreže/volumeni docker network ls|create|inspect|connect|disconnect · docker run --network …
                  docker exec -it Jen bash (pa: curl Roy · cat /etc/resolv.conf · apt-get …)
                  docker run -p 8080:80 · curl localhost:8080 · --network host|none
                  docker volume create|ls|inspect|prune · docker run -v moj-volume:/data
V08 Objava        docker login · docker tag · docker push korisnik/repo:tag · docker logout
V09 Orkestracija  docker compose up -d|ps|logs|down -v · docker swarm init
                  docker service create --replicas 3 … · docker service scale x=5 · docker node ls
                  kubectl get nodes|ns|pods|svc · kubectl apply -f . · kubectl delete -f .`);
  }

  Lab.registriraj("ls", ls);
  Lab.registriraj("pwd", () => Lab.pisi(cwd));
  Lab.registriraj("cd", cd);
  Lab.registriraj("mkdir", mkdir);
  Lab.registriraj("touch", touch);
  Lab.registriraj("cat", cat);
  Lab.registriraj("echo", echo);
  Lab.registriraj("rm", rm);
  Lab.registriraj("uname", uname);
  Lab.registriraj("hostname", hostname);
  Lab.registriraj("date", date);
  Lab.registriraj("uptime", uptime);
  Lab.registriraj("df", df);
  Lab.registriraj("free", free);
  Lab.registriraj("top", top);
  Lab.registriraj(["nano", "vim", "vi"], nano);
  Lab.registriraj("figlet", figlet);
  Lab.registriraj(["vjezbe", "vježbe", "lab"], vjezbe);

  /* ======== dodatne Linux naredbe (verzija 1.6.0) ======== */
  // pročitaj sadržaj datoteke (datoteke stranice dohvaća s poslužitelja)
  async function procitaj(put) {
    const c = cvor(put);
    if (!c) throw new Error(`${put}: No such file or directory`);
    if (c.tip === "dir") throw new Error(`${put}: Is a directory`);
    if (c.url) return (await (await fetch(c.url.split("#")[0], { cache: "no-cache" })).text()).replace(/\n$/, "");
    return c.sadrzaj.replace(/\n$/, "");
  }
  // head/tail/wc/sort/uniq/grep/nl/rev nad datotekom: zadnji argument koji nije zastavica je datoteka
  function filterNadDatotekom(ime) {
    return async (a) => {
      const arg = a.slice();
      let dat = null;
      for (let i = arg.length - 1; i >= 0; i--) {
        if (arg[i].startsWith("-") || (i > 0 && ["-n", "-A"].includes(arg[i - 1]))) continue;
        if (ime === "grep" && arg.filter((x, j) => !x.startsWith("-") && !(j > 0 && ["-A"].includes(arg[j - 1]))).length < 2) break;
        if (ime === "tr") break;
        dat = arg.splice(i, 1)[0]; break;
      }
      if (!dat) return Lab.zuto(`${ime}: navedi datoteku (npr. ${ime} ${ime === "grep" ? "Split " : ""}gradovi.txt) ili koristi cijev: cat gradovi.txt | ${ime}${ime === "grep" ? " Split" : ""}`);
      try { const r = Lab.filtriraj(ime, (await procitaj(dat)).split("\n"), arg); if (r.length) Lab.pisi(r.join("\n")); }
      catch (e) { Lab.greska(`${ime}: ${e.message}`); }
    };
  }
  ["head", "tail", "wc", "sort", "uniq", "grep", "nl", "rev"].forEach((n) => Lab.registriraj(n, filterNadDatotekom(n)));

  function cp(a, mv) {
    const p = a.filter((x) => !x.startsWith("-"));
    if (p.length < 2) return Lab.greska(`${mv ? "mv" : "cp"}: missing destination file operand`);
    const izvor = cvor(p[0]);
    if (!izvor) return Lab.greska(`${mv ? "mv" : "cp"}: cannot stat '${p[0]}': No such file or directory`);
    let cilj = cvor(p[1]);
    let [r, ime] = roditelj(p[1]);
    if (cilj && cilj.tip === "dir") { r = cilj; ime = p[0].split("/").pop(); }
    if (!r) return Lab.greska(`${mv ? "mv" : "cp"}: cannot create '${p[1]}': No such file or directory`);
    if (izvor.tip === "dir" && !mv && !a.includes("-r")) return Lab.greska(`cp: -r not specified; omitting directory '${p[0]}'`);
    r.djeca[ime] = mv ? izvor : JSON.parse(JSON.stringify(izvor));
    if (mv) {
      if (izvor.url || apsolutna(p[0]).startsWith("/usr")) { delete r.djeca[ime]; return Lab.greska(`mv: cannot move '${p[0]}': Read-only file system`); }
      const [rr, ii] = roditelj(p[0]); delete rr.djeca[ii];
    }
  }

  function find(a) {
    const start = a[0] && !a[0].startsWith("-") ? a[0] : ".";
    const i = a.indexOf("-name");
    const uzorak = i >= 0 ? new RegExp("^" + (a[i + 1] || "*").replace(/[.+^${}()|[\]\\]/g, "\\$&").replace(/\*/g, ".*").replace(/\?/g, ".") + "$") : null;
    const tip = a.includes("-type") ? a[a.indexOf("-type") + 1] : null;
    const c = cvor(start);
    if (!c) return Lab.greska(`find: '${start}': No such file or directory`);
    const izlaz = [];
    (function hod(n, put, ime) {
      const ok = (!uzorak || uzorak.test(ime)) && (!tip || (tip === "d") === (n.tip === "dir"));
      if (ok) izlaz.push(put);
      if (n.tip === "dir") Object.keys(n.djeca).sort().forEach((k) => hod(n.djeca[k], put.replace(/\/$/, "") + "/" + k, k));
    })(c, start, start.split("/").pop());
    Lab.pisi(izlaz.join("\n"));
  }

  function tree(a) {
    const start = a[0] || ".";
    const c = cvor(start);
    if (!c || c.tip !== "dir") return Lab.greska(`${start} [error opening dir]`);
    const izlaz = [start]; let dirs = 0, files = 0;
    (function hod(n, prefiks) {
      const k = Object.keys(n.djeca).sort();
      k.forEach((ime, i) => {
        const zadnji = i === k.length - 1, d = n.djeca[ime];
        izlaz.push(prefiks + (zadnji ? "└── " : "├── ") + ime);
        if (d.tip === "dir") { dirs++; hod(d, prefiks + (zadnji ? "    " : "│   ")); } else files++;
      });
    })(c, "");
    izlaz.push("", `${dirs} directories, ${files} files`);
    Lab.pisi(izlaz.join("\n"));
  }

  function cal() {
    const d = new Date(), g = d.getFullYear(), m = d.getMonth();
    const mjeseci = ["siječanj", "veljača", "ožujak", "travanj", "svibanj", "lipanj", "srpanj", "kolovoz", "rujan", "listopad", "studeni", "prosinac"];
    const naslov = `${mjeseci[m]} ${g}`;
    const retci = [naslov.padStart(Math.floor((20 + naslov.length) / 2)), "po ut sr če pe su ne"];
    const prvi = (new Date(g, m, 1).getDay() + 6) % 7, dana = new Date(g, m + 1, 0).getDate();
    let red = "   ".repeat(prvi);
    for (let dan = 1; dan <= dana; dan++) {
      red += String(dan).padStart(2) + " ";
      if ((prvi + dan) % 7 === 0) { retci.push(red.trimEnd()); red = ""; }
    }
    if (red) retci.push(red.trimEnd());
    retci.push("", `danas: ${d.getDate()}. ${["siječnja", "veljače", "ožujka", "travnja", "svibnja", "lipnja", "srpnja", "kolovoza", "rujna", "listopada", "studenoga", "prosinca"][m]} ${g}.`);
    Lab.pisi(retci.join("\n"));
  }

  const OKOLINA = { USER: "gost", HOME: "/home/gost", SHELL: "/bin/ash", HOSTNAME: "josip-os", LANG: "hr_HR.UTF-8", PATH: "/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin", NGINX_VERSION: "stable", TERM: "xterm-256color" };
  const env = () => Lab.pisi(Object.entries(OKOLINA).map(([k, v]) => `${k}=${v}`).join("\n"));
  function exportFn(a) {
    const m = (a[0] || "").match(/^([A-Za-z_]\w*)=(.*)$/);
    if (!m) return Lab.greska("export: upotreba: export IME=vrijednost");
    OKOLINA[m[1]] = m[2];
  }

  function ps() {
    Lab.pisi(Lab.tablica(["PID", "USER", "TIME", "COMMAND"], [
      ["1", "nginx", "0:00", "nginx: master process nginx -g daemon off;"],
      ["29", "nginx", "0:00", "nginx: worker process"], ["30", "nginx", "0:00", "nginx: worker process"],
      ["57", "gost", "0:00", "-ash"], ["63", "gost", "0:00", "ps aux"]
    ], 3));
  }
  function kill(a) {
    const pid = a.find((x) => /^\d+$/.test(x));
    if (!pid) return Lab.greska("kill: upotreba: kill <PID>   (popis procesa: ps)");
    if (pid === "1") return Lab.greska("kill: (1) - Operation not permitted   (PID 1 je nginx: kad on stane, stane i cijeli kontejner!)");
    if (["29", "30"].includes(pid)) return Lab.greska(`kill: (${pid}) - Operation not permitted (proces pripada korisniku nginx)`);
    if (pid === "57") return Lab.zuto("Pokušao si ubiti vlastitu ljusku. Ljuska se ne da. 🐚");
    Lab.greska(`kill: (${pid}) - No such process`);
  }

  const MAN = {
    ls: "ls [-l] [-a] [put] – ispis sadržaja direktorija", cd: "cd [put] – promjena direktorija (cd .. gore, cd ~ kući)",
    pwd: "pwd – ispiši trenutni direktorij", cat: "cat datoteka – ispis datoteke", echo: 'echo tekst [> datoteka] – ispis ili pisanje u datoteku',
    mkdir: "mkdir [-p] ime – novi direktorij", touch: "touch ime – prazna datoteka", rm: "rm [-r] put – brisanje", cp: "cp izvor cilj – kopiranje",
    mv: "mv izvor cilj – premještanje / preimenovanje", head: "head [-n N] datoteka – prvih N redaka (zadano 10)", tail: "tail [-n N] datoteka – zadnjih N redaka",
    wc: "wc [-l|-w|-c] datoteka – broj redaka, riječi, znakova", sort: "sort [-r] [-n] datoteka – sortiranje redaka", uniq: "uniq [-c] – uklanja uzastopne duplikate",
    grep: "grep [-i] [-v] [-n] [-c] uzorak datoteka – traženje redaka", find: "find [put] [-name '*.jos'] [-type f|d] – traženje datoteka",
    tree: "tree [put] – stablo direktorija", ps: "ps [aux] – popis procesa", kill: "kill PID – zaustavljanje procesa", cal: "cal – kalendar mjeseca",
    env: "env – varijable okoline", export: "export IME=vrijednost – nova varijabla okoline", which: "which naredba – gdje se naredba nalazi",
    man: "man naredba – priručnik", history: "history – prethodne naredbe", whoami: "whoami – trenutni korisnik", id: "id – UID, GID i grupe",
    cowsay: "cowsay tekst – krava izgovara tekst", fortune: "fortune – nasumična mudrost", sl: "sl – parna lokomotiva (kazna za krivo upisani ls)",
    base64: "base64 [-d] tekst – kodiranje/dekodiranje", sha256sum: "sha256sum tekst – SHA-256 sažetak", jski: "jski [datoteka.jos] – moj programski jezik (bez argumenta: interaktivni način s naredbama nacrtaj, vic, uljepšaj; upomoc za popis naredbi; izlaz s čao)", profesor: "profesor – vođeni obilazak sustava",
    exit: "exit – odjava i gašenje Josip OS-a", docker: "docker … – simulirani Docker s vježbi (vidi: vjezbe)", "|": "naredba | filter – cijev: grep, head, tail, wc, sort, uniq, nl, rev, tr"
  };
  function man(a) {
    const n = a[0];
    if (!n) return Lab.zuto("Koju stranicu priručnika želiš? npr. man ls   (popis: man -k)");
    if (n === "-k") return Lab.pisi(Object.entries(MAN).map(([k, v]) => `${k.padEnd(10)} ${v}`).join("\n"));
    if (!MAN[n]) return Lab.greska(`No manual entry for ${n}`);
    const [sintaksa, opis] = MAN[n].split(" – ");
    Lab.pisi(`${n.toUpperCase()}(1)              Josip OS priručnik              ${n.toUpperCase()}(1)\n\nIME\n       ${n} – ${opis}\n\nSINTAKSA\n       ${sintaksa}\n`);
  }
  function which(a) {
    if (!a[0]) return;
    const sve = Lab.naredbe().concat(Object.keys(typeof window.naredbe === "object" ? window.naredbe : {}));
    if (sve.includes(a[0])) Lab.pisi(`/usr/bin/${a[0]}`);
    else Lab.greska(`which: no ${a[0]} in (${OKOLINA.PATH})`);
  }

  function cowsay(a) {
    const t = a.join(" ") || "Muuu! Docker je super.";
    const sir = Math.min(40, t.length);
    const retci = t.match(new RegExp(`.{1,${sir}}(\\s|$)`, "g")).map((x) => x.trim());
    const okvir = retci.length === 1 ? [`< ${retci[0]} >`] : retci.map((r, i) => `${i === 0 ? "/" : i === retci.length - 1 ? "\\" : "|"} ${r.padEnd(sir)} ${i === 0 ? "\\" : i === retci.length - 1 ? "/" : "|"}`);
    Lab.pisi([" " + "_".repeat(sir + 2), ...okvir, " " + "-".repeat(sir + 2),
      "        \\   ^__^", "         \\  (oo)\\_______", "            (__)\\       )\\/\\", "                ||----w |", "                ||     ||"].join("\n"), "art");
  }

  const MUDROSTI = [
    "Tko rano rani, dvije sreće grabi. Tko kasno deploya, cijelu noć debugira.",
    "Radi na mom računalu. — Zato postoji Docker.",
    "Bolje vrabac u ruci nego latest u produkciji.",
    "Nema kruha bez motike, ni slike bez Dockerfilea.",
    "Polako se daleko stiže. Osim kad je timeout 30 sekundi.",
    "Tko pita, ne skita. Tko čita dokumentaciju, ne pita.",
    "Kontejner je efemeran, ali volumen pamti.",
    "Ispeci pa reci. Izgradi pa pushaj.",
    "Svaka sila za vrijeme. Svaki proces za PID.",
    "U laži su kratke noge, a u nginx konfiguraciji kratke točke-zarezi.",
    "Fjaka nije lijenost, nego stanje uma. — dalmatinska poslovica",
    "Port ispod 1024? Bez posebnih ovlasti teško. Zato nginx-unprivileged sluša na 8080."
  ];
  const fortune = () => Lab.pisi(MUDROSTI[Math.floor(Math.random() * MUDROSTI.length)], "zuto");

  function sl() {
    const lok = [
      "      ====        ________                ___________ ",
      "  _D _|  |_______/        \\__I_I_____===__|_________| ",
      "   |(_)---  |   H\\________/ |   |        =|___ ___|   ",
      "   /     |  |   H  |  |     |   |         ||_| |_||   ",
      "  |      |  |   H  |__--------------------| [___] |   ",
      "  | ________|___H__/__|_____/[][]~\\_______|       |   ",
      "  |/ |   |-----------I_____I [][] []  D   |=======|__ ",
      "__/ =| o |=-~~\\  /~~\\  /~~\\  /~~\\ ____Y___________|__ ",
      " |/-=|___|=    ||    ||    ||    |_____/~\\___/        ",
      "  \\_/      \\O=====O=====O=====O_/      \\_/            "
    ];
    const d = document.createElement("div");
    d.className = "art";
    document.querySelector("#izlaz").appendChild(d);
    let x = 60;
    const t = setInterval(() => {
      const pomak = Math.max(0, x);
      d.textContent = lok.map((r) => (" ".repeat(pomak) + r.slice(Math.max(0, -x))).slice(0, 70)).join("\n");
      document.querySelector("#terminal").scrollTop = 1e9;
      x -= 2;
      if (x < -lok[0].length) { clearInterval(t); d.remove(); Lab.zuto("sl: možda si htio upisati ls? 🚂"); }
    }, 50);
  }

  function base64(a) {
    const d = a.includes("-d"), t = a.filter((x) => x !== "-d").join(" ");
    if (!t) return Lab.zuto("upotreba: base64 tekst   ili   base64 -d kodirani_tekst");
    try {
      Lab.pisi(d ? new TextDecoder().decode(Uint8Array.from(atob(t), (c) => c.charCodeAt(0)))
        : btoa(String.fromCharCode(...new TextEncoder().encode(t))));
    } catch (e) { Lab.greska("base64: invalid input"); }
  }
  async function sha256sum(a) {
    const t = a.join(" ");
    if (!t) return Lab.zuto("upotreba: sha256sum tekst");
    const h = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(t));
    Lab.pisi([...new Uint8Array(h)].map((b) => b.toString(16).padStart(2, "0")).join("") + "  -");
  }

  const apk = (a) => (a[0] === "add" || a[0] === "update"
    ? Lab.greska("ERROR: Unable to lock database: Permission denied\nERROR: Failed to open apk database: Permission denied  (gost nije root; slika je nepromjenjiva)")
    : Lab.zuto("apk – upravitelj paketa Alpine Linuxa (apk add paket). Ovdje radi samo za čitanje."));

  Lab.registriraj("cp", (a) => cp(a, false));
  Lab.registriraj("mv", (a) => cp(a, true));
  Lab.registriraj("find", find);
  Lab.registriraj("tree", tree);
  Lab.registriraj("cal", cal);
  Lab.registriraj(["env", "printenv"], env);
  Lab.registriraj("export", exportFn);
  Lab.registriraj("ps", ps);
  Lab.registriraj("kill", kill);
  Lab.registriraj("man", man);
  Lab.registriraj("which", which);
  Lab.registriraj("id", () => Lab.pisi("uid=1000(gost) gid=1000(gost) groups=1000(gost),101(nginx)"));
  Lab.registriraj(["w", "who"], () => Lab.pisi(`gost     pts/0    ${new Date().toTimeString().slice(0, 5)}    preglednik`));
  Lab.registriraj("cowsay", cowsay);
  Lab.registriraj("fortune", fortune);
  Lab.registriraj("sl", sl);
  Lab.registriraj("base64", base64);
  Lab.registriraj("sha256sum", sha256sum);
  Lab.registriraj(["apk", "apt", "apt-get"], apk);
  Lab.registriraj("chmod", (a) => (a.length < 2 ? Lab.greska("chmod: missing operand") : cvor(a[1]) ? null : Lab.greska(`chmod: cannot access '${a[1]}': No such file or directory`)));
  Lab.registriraj("lscpu", () => Lab.pisi("Architecture:        x86_64 (ili aarch64 – slika postoji za obje)\nCPU(s):              1 (Render free: 0.1 CPU)\nModel name:          virtualni procesor u oblaku\nHypervisor vendor:   KVM\nVirtualization type: full"));

  function pisiDatoteku(ime, sadrzaj) {
    const [r, i] = roditelj(ime);
    if (r) r.djeca[i] = F(sadrzaj);
  }

  return { cwdPrikaz, procitaj, _cvor: cvor, _pisiDatoteku: pisiDatoteku };
})();
