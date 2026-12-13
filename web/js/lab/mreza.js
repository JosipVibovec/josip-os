/* =========================================================
   Josip OS – MMOS lab: mreže (vježba 02)
   Autor: Josip Vibovec · MMOS seminar 1
   - TOČNI kalkulatori: subnet, podijeli, bin2ip, ip2bin, privatna, ipv6
   - naredbe: ipconfig, ifconfig, ip, ping, traceroute/tracert,
     netstat, ss, nslookup/dig/host
   Mrežne postavke su postavke kontejnera u kojem radi stranica
   (simulacija); DNS upiti su STVARNI (DNS-over-HTTPS, Cloudflare).
   ========================================================= */
"use strict";

const LabMreza = (() => {
  /* ---------- IPv4 pomoćne funkcije ---------- */
  const ipUBroj = (ip) => {
    const d = ip.split(".");
    if (d.length !== 4 || d.some((x) => !/^\d{1,3}$/.test(x) || +x > 255)) return null;
    return d.reduce((a, x) => a * 256 + +x, 0);
  };
  const brojUIp = (n) => [24, 16, 8, 0].map((s) => Math.floor(n / 2 ** s) % 256).join(".");
  const bin = (n) => [24, 16, 8, 0].map((s) => (Math.floor(n / 2 ** s) % 256).toString(2).padStart(8, "0")).join(".");
  const maskaIzCidr = (c) => (c === 0 ? 0 : (2 ** 32 - 2 ** (32 - c)));
  const AND = (a, b) => Number((BigInt(a) & BigInt(b)));
  const OR = (a, b) => Number((BigInt(a) | BigInt(b)));

  function cidrIzMaske(m) {
    const n = ipUBroj(m); if (n === null) return null;
    const b = n.toString(2).padStart(32, "0");
    return /^1*0*$/.test(b) ? b.indexOf("0") === -1 ? 32 : b.indexOf("0") : null;
  }

  function ulaz(arg, arg2) {
    // prihvaća "10.0.5.42/24" ili "10.0.5.42 255.255.255.0"
    let [ip, c] = (arg || "").split("/");
    let cidr = c !== undefined ? +c : arg2 ? cidrIzMaske(arg2) : null;
    const n = ipUBroj(ip || "");
    if (n === null || cidr === null || !(cidr >= 0 && cidr <= 32) || !Number.isInteger(cidr)) return null;
    return { n, cidr };
  }

  function vrsta(n) {
    const u = (a, b, c) => { const x = ulaz(`${a}/${b}`); return AND(n, maskaIzCidr(x.cidr)) === x.n ? c : null; };
    return u("10.0.0.0", 8, "privatna (10.0.0.0/8, RFC 1918)") || u("172.16.0.0", 12, "privatna (172.16.0.0/12, RFC 1918)")
      || u("192.168.0.0", 16, "privatna (192.168.0.0/16, RFC 1918)") || u("127.0.0.0", 8, "loopback (127.0.0.0/8)")
      || u("169.254.0.0", 16, "link-local / APIPA (169.254.0.0/16)") || u("100.64.0.0", 10, "dijeljena CGNAT (100.64.0.0/10)")
      || u("224.0.0.0", 4, "multicast (224.0.0.0/4)") || u("240.0.0.0", 4, "rezervirana (240.0.0.0/4)")
      || u("0.0.0.0", 8, "posebna ('ova mreža', 0.0.0.0/8)") || "javna";
  }
  const klasa = (n) => { const p = Math.floor(n / 2 ** 24); return p < 128 ? "A" : p < 192 ? "B" : p < 224 ? "C" : p < 240 ? "D (multicast)" : "E"; };

  /* ---------- kalkulatori ---------- */
  function subnet(a) {
    const x = ulaz(a[0], a[1]);
    if (!x) return Lab.greska("Upotreba: subnet <ip>/<prefiks>   npr. subnet 10.0.5.42/24  ili  subnet 10.0.5.42 255.255.255.0");
    const m = maskaIzCidr(x.cidr), mreza = AND(x.n, m), bc = OR(mreza, 2 ** (32 - x.cidr) - 1);
    const ukupno = 2 ** (32 - x.cidr);
    const hostovi = x.cidr === 32 ? 1 : x.cidr === 31 ? 2 : ukupno - 2;
    const prvi = x.cidr >= 31 ? mreza : mreza + 1, zadnji = x.cidr >= 31 ? bc : bc - 1;
    Lab.pisi(
`IP adresa:      ${brojUIp(x.n).padEnd(16)} = ${bin(x.n)}
${("Maska /" + x.cidr + ":").padEnd(16)}${brojUIp(m).padEnd(16)} = ${bin(m)}
                                   (AND)
Mreža:          ${brojUIp(mreza).padEnd(16)} = ${bin(mreza)}
Emitiranje:     ${brojUIp(bc).padEnd(16)} = ${bin(bc)}
Raspon hostova: ${brojUIp(prvi)} – ${brojUIp(zadnji)}
Broj adresa:    2^${32 - x.cidr} = ${ukupno.toLocaleString("hr-HR")}
Broj hostova:   ${x.cidr >= 31 ? hostovi + (x.cidr === 31 ? " (point-to-point, RFC 3021)" : " (jedna adresa)") : `2^${32 - x.cidr} − 2 = ${hostovi.toLocaleString("hr-HR")}`}
Wildcard:       ${brojUIp(2 ** 32 - 1 - m)}
Klasa:          ${klasa(x.n)} · ${vrsta(x.n)}`);
  }

  function podijeli(a) {
    const x = ulaz(a[0]); const n = parseInt(a[1], 10);
    if (!x || !(n >= 2)) return Lab.greska("Upotreba: podijeli <mreža>/<prefiks> <broj podmreža>   npr. podijeli 172.16.8.0/24 4");
    const bitovi = Math.ceil(Math.log2(n)), novi = x.cidr + bitovi;
    if (novi > 30) return Lab.greska(`Ne može: /${x.cidr} na ${n} podmreža treba prefiks /${novi}, a za hostove treba barem /30.`);
    const mreza = AND(x.n, maskaIzCidr(x.cidr)), korak = 2 ** (32 - novi), broj = 2 ** bitovi;
    Lab.pisi(`${brojUIp(mreza)}/${x.cidr} → ${broj} podmreža s prefiksom /${novi} (${brojUIp(maskaIzCidr(novi))})`);
    Lab.pisi(`Posuđeno bitova: ${bitovi} · svaka podmreža: ${korak} adresa (${korak - 2} hostova) · korak ${korak}`);
    if (broj !== n) Lab.zuto(`Napomena: ${n} nije potencija broja 2, pa dobiješ ${broj} podmreža (prvih ${n} koristiš).`);
    const redovi = [];
    for (let i = 0; i < Math.min(broj, 64); i++) {
      const s = mreza + i * korak, e = s + korak - 1;
      redovi.push([`${i + 1}.`, `${brojUIp(s)}/${novi}`, `${brojUIp(s)} – ${brojUIp(e)}`, `${brojUIp(s + 1)} – ${brojUIp(e - 1)}`, brojUIp(e)]);
    }
    Lab.pisi(Lab.tablica(["#", "PODMREŽA", "RASPON", "HOSTOVI", "EMITIRANJE"], redovi, 2));
    if (broj > 64) Lab.pisi(`… i još ${broj - 64} podmreža.`);
  }

  function bin2ip(a) {
    const s = a.join("").replace(/[^01]/g, "");
    if (s.length !== 32) return Lab.greska("Upotreba: bin2ip 10101100.00010000.00001010.00000101  (32 bita)");
    const okteti = s.match(/.{8}/g);
    okteti.forEach((o) => Lab.pisi(`${o} = ${parseInt(o, 2)}`));
    Lab.ok(`IPv4 adresa = ${okteti.map((o) => parseInt(o, 2)).join(".")}`);
  }

  function ip2bin(a) {
    const n = ipUBroj(a[0] || "");
    if (n === null) return Lab.greska("Upotreba: ip2bin 172.16.10.5");
    a[0].split(".").forEach((o) => Lab.pisi(`${o.padStart(3)} = ${(+o).toString(2).padStart(8, "0")}`));
    Lab.ok(bin(n));
  }

  function privatna(a) {
    if (!a.length) return Lab.greska("Upotreba: privatna <ip> [ip …]   npr. privatna 172.20.5.10 8.8.8.8 192.168.100.25");
    a.forEach((ip) => {
      const n = ipUBroj(ip);
      if (n === null) return Lab.greska(`${ip}: neispravna IPv4 adresa`);
      const v = vrsta(n);
      Lab.pisi(`${ip.padEnd(16)} → ${v}`, v === "javna" ? "zuto" : "ok");
    });
  }

  /* ---------- IPv6 ---------- */
  function ipv6Rasiri(adr) {
    if (!/^[0-9a-f:]+$/i.test(adr) || (adr.match(/::/g) || []).length > 1) return null;
    let [l, d] = adr.split("::");
    const L = l ? l.split(":") : [], D = d !== undefined ? (d ? d.split(":") : []) : null;
    let grupe;
    if (D === null) grupe = L; else { const nedostaje = 8 - L.length - D.length; if (nedostaje < 1) return null; grupe = [...L, ...Array(nedostaje).fill("0"), ...D]; }
    if (grupe.length !== 8 || grupe.some((g) => !/^[0-9a-f]{1,4}$/i.test(g))) return null;
    return grupe.map((g) => g.toLowerCase().padStart(4, "0"));
  }
  function ipv6Skrati(grupe) {
    const g = grupe.map((x) => x.replace(/^0+(?=.)/, ""));
    let najS = -1, najD = 0;
    for (let i = 0; i < 8;) {
      if (g[i] !== "0") { i++; continue; }
      let j = i; while (j < 8 && g[j] === "0") j++;
      if (j - i > najD && j - i >= 2) { najS = i; najD = j - i; }
      i = j;
    }
    if (najS === -1) return g.join(":");
    return (g.slice(0, najS).join(":") + "::" + g.slice(najS + najD).join(":")).replace(/^:::/, "::");
  }
  function ipv6(a) {
    if (!a[0]) return Lab.greska("Upotreba: ipv6 <adresa>[/prefiks]   npr. ipv6 2001:0db8:0000:0000:0000:0000:0000:0001");
    let [adr, zona] = a[0].split("%"); let pref = null;
    if (adr.includes("/")) [adr, pref] = adr.split("/");
    if (zona && zona.includes("/")) [zona, pref] = zona.split("/");
    const g = ipv6Rasiri(adr);
    if (!g) return Lab.greska(`${a[0]}: neispravna IPv6 adresa`);
    const prva = parseInt(g[0], 16);
    const tip = g.join("") === "0".repeat(31) + "1" ? "loopback (::1)" : g.join("") === "0".repeat(32) ? "nespecificirana (::)"
      : (prva & 0xffc0) === 0xfe80 ? "link-local (fe80::/10) – samo unutar lokalnog segmenta"
      : (prva & 0xfe00) === 0xfc00 ? "unique local (fc00::/7) – privatna"
      : (prva & 0xff00) === 0xff00 ? `multicast (ff00::/8)${g.join(":") === "ff02:0000:0000:0000:0000:0000:0000:0001" ? " – svi čvorovi na lokalnom linku" : ""}`
      : g[0] === "2001" && g[1] === "0db8" ? "dokumentacijska (2001:db8::/32) – samo za primjere"
      : (prva & 0xe000) === 0x2000 ? "globalni unicast (2000::/3) – javna" : "ostalo / rezervirano";
    Lab.pisi(`Puni zapis:   ${g.join(":")}`);
    Lab.pisi(`Skraćeno:     ${ipv6Skrati(g)}${zona ? "%" + zona : ""}${pref ? "/" + pref : ""}`);
    Lab.pisi(`Vrsta:        ${tip}`);
    if (zona) Lab.pisi(`%${zona}:${" ".repeat(Math.max(1, 13 - zona.length - 2))}indeks/ime sučelja na kojem adresa vrijedi`);
    if (pref !== null) {
      const p = +pref;
      if (!(p >= 0 && p <= 128)) return Lab.greska("prefiks mora biti 0–128");
      const bitovi = g.map((x) => parseInt(x, 16).toString(2).padStart(16, "0")).join("");
      const mreza = (bitovi.slice(0, p) + "0".repeat(128 - p)).match(/.{16}/g).map((x) => parseInt(x, 2).toString(16).padStart(4, "0"));
      const opis = { 32: "ISP blok", 48: "organizacija", 56: "korisnik/kućanstvo", 64: "standardna LAN podmreža (SLAAC)", 128: "jedna adresa" }[p] || "";
      Lab.pisi(`Mreža /${p}:    ${ipv6Skrati(mreza)}/${p}${opis ? "  (" + opis + ")" : ""}`);
      Lab.pisi(`Adresa:       2^${128 - p} = ${(2n ** BigInt(128 - p)).toLocaleString("hr-HR")}`);
    }
  }

  /* ---------- DNS (stvarni upit preko DNS-over-HTTPS) ---------- */
  async function dns(ime, tip = "A") {
    try {
      const r = await fetch(`https://cloudflare-dns.com/dns-query?name=${encodeURIComponent(ime)}&type=${tip}`, { headers: { accept: "application/dns-json" } });
      const j = await r.json();
      return (j.Answer || []).filter((x) => x.type === (tip === "A" ? 1 : 28)).map((x) => x.data);
    } catch (e) { return null; }
  }

  /* ---------- postavke "našeg" kontejnera ---------- */
  const NAS = { ip: "172.17.0.2", maska: "255.255.0.0", gw: "172.17.0.1", mac: "02:42:ac:11:00:02", ll: "fe80::42:acff:fe11:2" };

  function ipconfig(a) {
    const sve = a.some((x) => x.toLowerCase() === "/all");
    Lab.zuto("(mrežne postavke kontejnera u kojem radi ova stranica – simulacija)");
    Lab.pisi(`Windows IP Configuration
${sve ? "\n   Host Name . . . . . . . . . . . . : josip-os\n   Node Type . . . . . . . . . . . . : Hybrid\n" : ""}
Ethernet adapter eth0:

   Connection-specific DNS Suffix  . :
${sve ? `   Physical Address. . . . . . . . . : ${NAS.mac.toUpperCase().replace(/:/g, "-")}\n   DHCP Enabled. . . . . . . . . . . : No\n` : ""}   Link-local IPv6 Address . . . . . : ${NAS.ll}%2
   IPv4 Address. . . . . . . . . . . : ${NAS.ip}
   Subnet Mask . . . . . . . . . . . : ${NAS.maska}
   Default Gateway . . . . . . . . . : ${NAS.gw}${sve ? "\n   DNS Servers . . . . . . . . . . . : 127.0.0.11" : ""}`);
  }

  function ifconfig() {
    Lab.pisi(`eth0      Link encap:Ethernet  HWaddr ${NAS.mac.toUpperCase()}
          inet addr:${NAS.ip}  Bcast:172.17.255.255  Mask:${NAS.maska}
          inet6 addr: ${NAS.ll}/64 Scope:Link
          UP BROADCAST RUNNING MULTICAST  MTU:1500  Metric:1
          RX packets:${1000 + Math.floor(Math.random() * 900)} errors:0 dropped:0 overruns:0 frame:0
          TX packets:${800 + Math.floor(Math.random() * 900)} errors:0 dropped:0 overruns:0 carrier:0

lo        Link encap:Local Loopback
          inet addr:127.0.0.1  Mask:255.0.0.0
          inet6 addr: ::1/128 Scope:Host
          UP LOOPBACK RUNNING  MTU:65536  Metric:1`);
  }

  function ip(a) {
    const s = a.join(" ");
    if (/^-br\s+(l|link)/.test(s)) return Lab.pisi(`lo               UNKNOWN        00:00:00:00:00:00 <LOOPBACK,UP,LOWER_UP>\neth0@if7         UP             ${NAS.mac} <BROADCAST,MULTICAST,UP,LOWER_UP>`);
    if (/^(a|addr|address)/.test(s) || !s) return Lab.pisi(`1: lo: <LOOPBACK,UP,LOWER_UP> mtu 65536 qdisc noqueue state UNKNOWN
    inet 127.0.0.1/8 scope host lo
    inet6 ::1/128 scope host
2: eth0@if7: <BROADCAST,MULTICAST,UP,LOWER_UP> mtu 1500 qdisc noqueue state UP
    link/ether ${NAS.mac} brd ff:ff:ff:ff:ff:ff
    inet ${NAS.ip}/16 brd 172.17.255.255 scope global eth0
    inet6 ${NAS.ll}/64 scope link`);
    if (/^(r|route)/.test(s)) return Lab.pisi(`default via ${NAS.gw} dev eth0\n172.17.0.0/16 dev eth0 proto kernel scope link src ${NAS.ip}`);
    Lab.greska("Upotreba: ip addr | ip -br link | ip route");
  }

  // procjena kašnjenja prema vrsti adrese (simulacija)
  function profil(adresa) {
    const n = ipUBroj(adresa);
    if (n === null) return { ms: 40, ttl: 57 };
    if (adresa.startsWith("127.") || adresa === NAS.ip) return { ms: 0.04, ttl: 64 };
    if (adresa === NAS.gw) return { ms: 0.08, ttl: 64 };
    if (vrsta(n).startsWith("privatna")) return { ms: 1.2, ttl: 64 };
    return { ms: 25 + (n % 30), ttl: [114, 117, 57, 118][n % 4] };
  }

  async function razrijesi(cilj) {
    if (ipUBroj(cilj) !== null) return cilj;
    if (cilj === "localhost") return "127.0.0.1";
    const ips = await dns(cilj);
    if (ips && ips.length) return ips[0];
    // rezervne adrese s vježbe 02 ako DNS nije dostupan
    const rezerva = { "www.google.com": "142.251.39.4", "google.com": "142.251.39.14", "dns.google": "8.8.8.8", "www.example.com": "93.184.215.14", "example.com": "93.184.215.14" };
    return ips === null ? rezerva[cilj.toLowerCase()] || null : null;
  }

  async function ping(a) {
    const cilj = a.find((x) => !x.startsWith("-") && !/^\d+$/.test(x) || ipUBroj(x) !== null);
    if (!cilj) return Lab.greska("Upotreba: ping <ip|domena> [-c broj]   npr. ping 8.8.8.8  ·  ping www.google.com");
    const ci = a.findIndex((x) => x === "-c" || x === "-n");
    const broj = ci >= 0 ? Math.min(parseInt(a[ci + 1], 10) || 4, 20) : 4;
    const adresa = await razrijesi(cilj);
    if (!adresa) return Lab.greska(`ping: ${cilj}: Name or service not known`);
    const p = profil(adresa), vremena = [];
    Lab.pisi(`PING ${cilj} (${adresa}): 56 data bytes`);
    for (let i = 0; i < broj; i++) {
      await new Promise((r) => setTimeout(r, 350));
      const t = +(p.ms * (0.8 + Math.random() * 0.5)).toFixed(p.ms < 1 ? 3 : 1);
      vremena.push(t);
      Lab.pisi(`64 bytes from ${adresa}: seq=${i} ttl=${p.ttl} time=${t} ms`);
    }
    const min = Math.min(...vremena), max = Math.max(...vremena), avg = vremena.reduce((x, y) => x + y) / vremena.length;
    Lab.pisi(`\n--- ${cilj} ping statistics ---\n${broj} packets transmitted, ${broj} packets received, 0% packet loss\nround-trip min/avg/max = ${min}/${avg.toFixed(3)}/${max} ms`);
    if (ipUBroj(cilj) === null) Lab.zuto("(DNS odgovor je stvaran, vremena odziva su simulirana)");
  }

  async function traceroute(a, linija) {
    const cilj = a.find((x) => !x.startsWith("-"));
    if (!cilj) return Lab.greska("Upotreba: traceroute <ip|domena>");
    const adresa = await razrijesi(cilj);
    if (!adresa) return Lab.greska(`traceroute: unknown host ${cilj}`);
    const win = linija.trim().startsWith("tracert");
    const skokovi = [
      [NAS.gw, "gateway (docker0)", 0.1], ["10.0.0.1", "router.cloud.local", 0.8], null, null,
      ["83.139.120.129", "core1.isp.hr", 9], ["213.19.207.81", "edge1.Zagreb1.ix.net", 14], ["171.75.8.57", "ear1.vie1.transit.net", 21],
      [adresa, cilj, profil(adresa).ms]
    ];
    Lab.pisi(win ? `Tracing route to ${cilj} [${adresa}]\nover a maximum of 30 hops:\n` : `traceroute to ${cilj} (${adresa}), 30 hops max, 46 byte packets`);
    for (let i = 0; i < skokovi.length; i++) {
      await new Promise((r) => setTimeout(r, 300));
      const s = skokovi[i], br = String(i + 1).padStart(2);
      if (!s) { Lab.pisi(win ? ` ${br}     *        *        *     Request timed out.` : ` ${br}  *  *  *`); continue; }
      const t = () => (s[2] * (0.9 + Math.random() * 0.3)).toFixed(s[2] < 1 ? 3 : 0);
      Lab.pisi(win ? ` ${br}  ${(t() + " ms").padStart(7)}  ${(t() + " ms").padStart(7)}  ${(t() + " ms").padStart(7)}  ${s[1]} [${s[0]}]`
        : ` ${br}  ${s[1]} (${s[0]})  ${t()} ms  ${t()} ms  ${t()} ms`);
    }
    if (win) Lab.pisi("\nTrace complete.");
    Lab.zuto("(simulirana ruta; * * * su usmjerivači koji ne odgovaraju na ICMP)");
  }

  function netstat() {
    Lab.pisi(`Active Internet connections (servers and established)
Proto Recv-Q Send-Q Local Address           Foreign Address         State
tcp        0      0 0.0.0.0:8080            0.0.0.0:*               LISTEN
tcp        0      0 127.0.0.11:41237        0.0.0.0:*               LISTEN
tcp        0      0 ${NAS.ip}:8080         10.0.0.1:${50000 + Math.floor(Math.random() * 9000)}         ESTABLISHED
udp        0      0 127.0.0.11:53891        0.0.0.0:*`);
    Lab.zuto("nginx sluša na portu 8080 (zato EXPOSE 8080 u Dockerfileu); 127.0.0.11 je Dockerov ugrađeni DNS.");
  }

  function ss() {
    Lab.pisi(Lab.tablica(["Netid", "State", "Recv-Q", "Send-Q", "Local Address:Port", "Peer Address:Port"], [
      ["udp", "UNCONN", 0, 0, "127.0.0.11:53891", "0.0.0.0:*"],
      ["tcp", "LISTEN", 0, 511, "0.0.0.0:8080", "0.0.0.0:*"],
      ["tcp", "LISTEN", 0, 4096, "127.0.0.11:41237", "0.0.0.0:*"]
    ], 1));
  }

  async function nslookup(a, linija) {
    const ime = a.find((x) => !x.startsWith("-") && !x.startsWith("+") && !/^(A|AAAA)$/i.test(x));
    if (!ime) return Lab.greska("Upotreba: nslookup <domena>  ·  dig <domena>  ·  host <domena>");
    const [v4, v6] = await Promise.all([dns(ime, "A"), dns(ime, "AAAA")]);
    if (v4 === null) return Lab.greska("DNS upit nije uspio (nema mreže?)");
    if (!v4.length && !v6.length) return Lab.greska(`** server can't find ${ime}: NXDOMAIN`);
    if (linija.startsWith("dig")) {
      Lab.pisi(`;; QUESTION SECTION:\n;${ime}.\t\tIN\tA\n\n;; ANSWER SECTION:`);
      v4.forEach((x) => Lab.pisi(`${ime}.\t300\tIN\tA\t${x}`));
      v6.forEach((x) => Lab.pisi(`${ime}.\t300\tIN\tAAAA\t${x}`));
      Lab.pisi(";; SERVER: 1.1.1.1#53 (DNS-over-HTTPS)");
    } else {
      Lab.pisi("Server:\t\t1.1.1.1\nAddress:\t1.1.1.1#53\n\nNon-authoritative answer:");
      v4.forEach((x) => Lab.pisi(`Name:\t${ime}\nAddress: ${x}`));
      v6.forEach((x) => Lab.pisi(`Name:\t${ime}\nAddress: ${x}`));
    }
    Lab.ok("(stvaran DNS odgovor)");
  }

  Lab.registriraj("subnet", subnet);
  Lab.registriraj("podijeli", podijeli);
  Lab.registriraj("bin2ip", bin2ip);
  Lab.registriraj("ip2bin", ip2bin);
  Lab.registriraj("privatna", privatna);
  Lab.registriraj("ipv6", ipv6);
  Lab.registriraj("ipconfig", ipconfig);
  Lab.registriraj("ifconfig", ifconfig);
  Lab.registriraj("ip", ip);
  Lab.registriraj(["ping", "ping6"], ping);
  Lab.registriraj(["traceroute", "tracert"], traceroute);
  Lab.registriraj("netstat", netstat);
  Lab.registriraj("ss", ss);
  Lab.registriraj(["nslookup", "dig", "host"], nslookup);

  return { ipUBroj, brojUIp, vrsta, ipv6Rasiri, ipv6Skrati, dns, _subnet: subnet };
})();
