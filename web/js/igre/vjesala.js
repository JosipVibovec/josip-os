/* =========================================================
   Josip OS – Vješala (Hangman)
   Autor: Josip Vibovec · MMOS seminar 1
   Pravila:
   - računalo zamisli riječ; vidiš samo broj slova (crtice)
   - pogađaš jedno po jedno slovo (hrvatska abeceda)
   - točno slovo otkriva sva mjesta na kojima se nalazi
   - svako krivo slovo dodaje dio crteža: glava, tijelo, dvije ruke,
     dvije noge – nakon 6 pogrešaka igra je izgubljena
   - pobjeda: otkriješ cijelu riječ prije šeste pogreške
   Riječi: pojmovi iz kolegija MMOS i hrvatski gradovi.
   ========================================================= */
"use strict";

const Vjesala = (() => {
  const RIJECI = {
    "MMOS pojmovi": ["KONTEJNER", "DOCKERFILE", "VOLUMEN", "PODMREŽA", "VIRTUALIZACIJA", "HIPERVIZOR", "ORKESTRACIJA",
      "REPOZITORIJ", "SLIKA", "MREŽA", "USMJERNIK", "POSLUŽITELJ", "KUBERNETES", "REPLIKA", "PRIKLJUČAK", "JEZGRA", "PROCES"],
    "Gradovi": ["ZAGREB", "SPLIT", "RIJEKA", "OSIJEK", "ZADAR", "PULA", "DUBROVNIK", "ŠIBENIK", "VARAŽDIN", "KARLOVAC", "VUKOVAR", "POREČ", "ROVINJ"]
  };
  const ABECEDA = ["A", "B", "C", "Č", "Ć", "D", "Đ", "E", "F", "G", "H", "I", "J", "K", "L", "M", "N", "O", "P", "R", "S", "Š", "T", "U", "V", "Z", "Ž"];
  const CRTEZ = [
    ["  +---+", "  |   |", "      |", "      |", "      |", "      |", "========="],
    ["  +---+", "  |   |", "  O   |", "      |", "      |", "      |", "========="],
    ["  +---+", "  |   |", "  O   |", "  |   |", "      |", "      |", "========="],
    ["  +---+", "  |   |", "  O   |", " /|   |", "      |", "      |", "========="],
    ["  +---+", "  |   |", "  O   |", " /|\\  |", "      |", "      |", "========="],
    ["  +---+", "  |   |", "  O   |", " /|\\  |", " /    |", "      |", "========="],
    ["  +---+", "  |   |", "  O   |", " /|\\  |", " / \\  |", "      |", "========="]
  ];
  let p, rijec, kategorija, pogodjena, krivo, kraj;

  function nova() {
    const kat = Object.keys(RIJECI);
    kategorija = kat[Math.floor(Math.random() * kat.length)];
    const popis = RIJECI[kategorija];
    rijec = popis[Math.floor(Math.random() * popis.length)];
    pogodjena = new Set(); krivo = 0; kraj = false;
    p.poruka(`Kategorija: ${kategorija}. Pogađaj slova (klik ili tipkovnica).`);
    crtaj();
  }

  function pogodi(slovo) {
    if (kraj || pogodjena.has(slovo) || !ABECEDA.includes(slovo)) return;
    pogodjena.add(slovo);
    if (rijec.includes(slovo)) {
      Okvir.zvuk(700, 0.06, "triangle", 0.05);
      if ([...rijec].every((z) => pogodjena.has(z))) {
        kraj = true;
        Okvir.rekord.pisi("vjesala", Okvir.rekord.citaj("vjesala") + 1);
        p.poruka(`🏆 Bravo! Riječ je ${rijec}. (${krivo} pogreš${krivo === 1 ? "ka" : "aka"})`);
      }
    } else {
      krivo++;
      Okvir.zvuk(160, 0.15, "sawtooth", 0.05);
      if (krivo >= 6) { kraj = true; p.poruka(`Obješen si! 😵 Tražena riječ: ${rijec}`); }
    }
    crtaj();
  }

  function crtaj() {
    const t = p.tijelo;
    t.querySelector(".vj-crtez").textContent = CRTEZ[krivo].join("\n");
    t.querySelector(".vj-rijec").textContent = [...rijec].map((z) => (pogodjena.has(z) || kraj ? z : "_")).join(" ");
    const tip = t.querySelector(".vj-tipke");
    tip.innerHTML = "";
    ABECEDA.forEach((s) => {
      const b = document.createElement("button");
      b.type = "button"; b.textContent = s;
      const koristeno = pogodjena.has(s);
      b.disabled = koristeno || kraj;
      if (koristeno) b.className = rijec.includes(s) ? "pogodak" : "promasaj";
      b.onclick = () => pogodi(s);
      tip.appendChild(b);
    });
    p.info(`pogreške ${krivo}/6 · ${kategorija} · pogođenih riječi: ${Okvir.rekord.citaj("vjesala")}`);
  }

  function otvori() {
    if (!p) {
      p = Okvir.prozor({
        id: "vjesala", naslov: "🪢 Vješala",
        pravila: `<ul>
          <li>Računalo zamisli riječ (pojam iz MMOS-a ili hrvatski grad); vidiš samo crtice za slova.</li>
          <li>Pogađaš jedno po jedno slovo hrvatske abecede (klik ili tipkovnica; Č, Ć, Đ, Š, Ž klikom).</li>
          <li>Točno slovo otkriva sva mjesta na kojima se nalazi.</li>
          <li>Svako krivo slovo dodaje dio crteža: glava, tijelo, dvije ruke, dvije noge. Nakon <b>6 pogrešaka</b> igra je izgubljena.</li>
          <li>Pobjeđuješ ako otkriješ cijelu riječ prije šeste pogreške.</li></ul>`,
        naNovu: nova,
        naTipku: (e) => { if (e.key.length === 1) { pogodi(e.key.toUpperCase()); return true; } }
      });
      p.tijelo.innerHTML = '<pre class="vj-crtez"></pre><div class="vj-rijec"></div><div class="vj-tipke"></div>';
    }
    p.otvori();
    nova();
  }

  return { otvori, _RIJECI: RIJECI };
})();
