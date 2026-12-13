/* =========================================================
   Josip OS – naredba "grad <ime>"
   Autor: Josip Vibovec · MMOS seminar 1
   U terminalu se crta (redak po redak) znamenitost grada u
   ASCII umjetnosti, a ispod veliki natpis s imenom grada
   izveden vlastitim blok-fontom 5 × 5 (s kvačicama za Č, Ć, Š, Ž).
   Svi crteži su autorski.
   ========================================================= */
"use strict";

const Gradovi = (() => {
  const G = {
    zagreb: { ime: "Zagreb", znamenitost: "Katedrala Uznesenja BDM", crtez: String.raw`
             /\                /\
            /  \              /  \
           / /\ \            / /\ \
          /_/  \_\          /_/  \_\
           |    |            |    |
           | /\ |            | /\ |
           | || |            | || |
           |    |    _/\_    |    |
           | () |   / || \   | () |
           |    |__/  ||  \__|    |
           | /\ |  |  /\  |  | /\ |
           | || |  | |  | |  | || |
        ___|_||_|__|_|__|_|__|_||_|___` },

    split: { ime: "Split", znamenitost: "Zvonik sv. Duje i Peristil", crtez: String.raw`
                    |
                   /^\
                  /___\
                  |[ ]|
                  | | |
                 _|___|_
                 |[] []|
                 | | | |
                _|_____|_
                |[]   []|
      __________|  _ _  |__________
     |  _   _   | | | | |  _   _   |
     | ( ) ( )  | | | | | ( ) ( )  |
     | | | | |  | |_|_| | | | | |  |
  ~~~|_|_|_|_|__|_______|_|_|_|_|__|~~~` },

    dubrovnik: { ime: "Dubrovnik", znamenitost: "Gradske zidine i tvrđava Minčeta", crtez: String.raw`
                  _  _  _
                 | || || |
                 |_______|
                 |       |
       _   _   _ |  [ ]  |
      | |_| |_| ||       |  _   _   _
      |  _ _ _  ||       |_| |_| |_| |_
      | | | | | ||  ___  |           |
  ____|_|_|_|_|_||_|   |_|___________|____
 ~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~` },

    rijeka: { ime: "Rijeka", znamenitost: "Gradski toranj na Korzu", crtez: String.raw`
                 _|_
                (   )
               __| |__
              (_______)
               |  _  |
               | (|) |
               |  '  |
              _|_____|_
              | []  [] |
              |   __   |
              |  |  |  |
              |  |  |  |
     _________|__|__|__|_________` },

    pula: { ime: "Pula", znamenitost: "Arena, rimski amfiteatar", crtez: String.raw`
    ____________________________________
   /  _    _    _    _    _    _    _   \
  |  | |  | |  | |  | |  | |  | |  | |   |
  |  |_|  |_|  |_|  |_|  |_|  |_|  |_|   |
  |   _    _    _    _    _    _    _    |
  |  / \  / \  / \  / \  / \  / \  / \   |
  |  | |  | |  | |  | |  | |  | |  | |   |
  |  / \  / \  / \  / \  / \  / \  / \   |
  |  | |  | |  | |  | |  | |  | |  | |   |
__|__|_|__|_|__|_|__|_|__|_|__|_|__|_|___|__` },

    osijek: { ime: "Osijek", znamenitost: "Konkatedrala sv. Petra i Pavla", crtez: String.raw`
                    +
                    |
                   /\
                  /  \
                 / /\ \
                /_/  \_\
                 |    |
                 | /\ |
                 | || |
           /\    |    |    /\
          /  \___| () |___/  \
          |  /\  |    |  /\  |
          |  ||  | /\ |  ||  |
       ___|__||__|_||_|__||__|___` },

    zadar: { ime: "Zadar", znamenitost: "Sv. Donat i Morske orgulje", crtez: String.raw`
                 _______
               /         \
              |   _   _   |
             _|  | | | |  |_
           /   \ |_| |_| /   \
          |  _  |       |  _  |
          | | | |  /\   | | | |
          | |_| |  ||   | |_| |
    ______|_____|__||___|_____|______
    \_____\_____\_____\_____\_____\__\    ~ ♪ ~ ♫ ~
  ~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~` },

    sibenik: { ime: "Šibenik", znamenitost: "Katedrala sv. Jakova", crtez: String.raw`
                     _
                   _( )_
                  /     \
                 /_______\
                  |  _  |
          _______/  ( )  \_______
         /      |         |      \
        /   _   |    _    |   _   \
       |   ( )  |   ( )   |  ( )   |
       |        |  /   \  |        |
       |   []   | |     | |   []   |
     __|________|_|_____|_|________|__` },

    varazdin: { ime: "Varaždin", znamenitost: "Stari grad", crtez: String.raw`
            ^              ^
           /|\     __     /|\
          /_|_\   |  |   /_|_\
          |[ ]|___|  |___|[ ]|
          |   |  [ ]  [ ] |   |
          | []|           |[] |
          |   |    ___    |   |
          |   |   |   |   |   |
     _____|___|___|___|___|___|_____
    /_______________________________\ ` },

    karlovac: { ime: "Karlovac", znamenitost: "Zvijezda, tvrđava iz 1579. (pogled odozgo)", crtez: String.raw`
                   /\
                  /  \
        _________/    \_________
        \                      /
         \      *  1579  *    /
          \                  /
          /                  \
         /                    \
        /_________    _________\
                  \  /
                   \/` },

    vukovar: { ime: "Vukovar", znamenitost: "Vodotoranj", crtez: String.raw`
                 ______
                /      \
               |  o  o  |
               | o    o |
               |   o   o|
                \______/
                 | o  |
                 |  o |
                 | o  |
                 |   o|
                 |o   |
                 |  o |
          _______|____|_______` },

    porec: { ime: "Poreč", znamenitost: "Eufrazijeva bazilika (UNESCO)", crtez: String.raw`
          _
         | |
        /___\
        |[ ]|
        |   |        __________
        |[ ]|       /    /\    \
        |   |      /    /  \    \
        |   |     /____/____\____\
        |   |     | () | () | () |
        |   |     |    |    |    |
        |[ ]|_____| /\ | /\ | /\ |____
     ___|___|_____|_||_|_||_|_||_|____
    ~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~` },

    rovinj: { ime: "Rovinj", znamenitost: "Crkva sv. Eufemije", crtez: String.raw`
                     |
                    /^\
                    |_|
                    | |
                   _|_|_
                   |[ ]|
                   |   |
          _____    |   |   ____
         /_____\ __|___|__/____\
         | [] | /         \ [] |  ___
     ____|____|/___________\___|_|_|_|___
    ~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~` }
  };

  /* ---------- blok-font 5 × 5 za veliki natpis ---------- */
  const F = {
    A: [" ### ", "#   #", "#####", "#   #", "#   #"], B: ["#### ", "#   #", "#### ", "#   #", "#### "],
    C: [" ####", "#    ", "#    ", "#    ", " ####"], D: ["#### ", "#   #", "#   #", "#   #", "#### "],
    E: ["#####", "#    ", "#### ", "#    ", "#####"], F: ["#####", "#    ", "#### ", "#    ", "#    "],
    G: [" ####", "#    ", "#  ##", "#   #", " ####"], H: ["#   #", "#   #", "#####", "#   #", "#   #"],
    I: ["#####", "  #  ", "  #  ", "  #  ", "#####"], J: ["#####", "   # ", "   # ", "#  # ", " ##  "],
    K: ["#   #", "#  # ", "###  ", "#  # ", "#   #"], L: ["#    ", "#    ", "#    ", "#    ", "#####"],
    M: ["#   #", "## ##", "# # #", "#   #", "#   #"], N: ["#   #", "##  #", "# # #", "#  ##", "#   #"],
    O: [" ### ", "#   #", "#   #", "#   #", " ### "], P: ["#### ", "#   #", "#### ", "#    ", "#    "],
    Q: [" ### ", "#   #", "# # #", "#  # ", " ## #"], R: ["#### ", "#   #", "#### ", "#  # ", "#   #"],
    S: [" ####", "#    ", " ### ", "    #", "#### "], T: ["#####", "  #  ", "  #  ", "  #  ", "  #  "],
    U: ["#   #", "#   #", "#   #", "#   #", " ### "], V: ["#   #", "#   #", "#   #", " # # ", "  #  "],
    W: ["#   #", "#   #", "# # #", "## ##", "#   #"], X: ["#   #", " # # ", "  #  ", " # # ", "#   #"],
    Y: ["#   #", " # # ", "  #  ", "  #  ", "  #  "], Z: ["#####", "   # ", "  #  ", " #   ", "#####"],
    "Đ": ["#### ", "#   #", "### #", "#   #", "#### "], " ": ["   ", "   ", "   ", "   ", "   "]
  };
  const KVACICE = { "Č": ["C", " # # "], "Ć": ["C", "   # "], "Š": ["S", " # # "], "Ž": ["Z", " # # "], "Đ": ["Đ", "     "] };

  function natpis(tekst) {
    const slova = [...tekst.toUpperCase()];
    const imaKvacicu = slova.some((s) => KVACICE[s] && s !== "Đ");
    const redovi = Array(imaKvacicu ? 6 : 5).fill("");
    for (const s of slova) {
      const [osnova, kvacica] = KVACICE[s] || [s, null];
      const g = F[osnova] || F[" "];
      const sirina = g[0].length;
      let r = 0;
      if (imaKvacicu) redovi[r++] += (kvacica && s !== "Đ" ? kvacica : " ".repeat(sirina)) + " ";
      g.forEach((red) => (redovi[r++] += red + " "));
    }
    return redovi.map((r) => r.replace(/#/g, "█").replace(/\s+$/, ""));
  }

  // "Šibenik", "sibenik", "ŠIBENIK" → "sibenik"
  const kljuc = (s) => s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/đ/g, "d").trim();

  function popis() { return Object.values(G).map((g) => g.ime).join(", "); }

  // vraća retke za ispis ili null
  function nacrtaj(upit) {
    const g = G[kljuc(upit)];
    if (!g) return null;
    const crtez = g.crtez.replace(/^\n/, "").split("\n");
    return { crtez, natpis: natpis(g.ime), znamenitost: g.znamenitost, ime: g.ime };
  }

  return { nacrtaj, popis, natpis };
})();
