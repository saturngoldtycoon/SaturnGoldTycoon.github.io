// =====================================================================
// ART — ships, rocks, moons and bosses, dot by dot
// =====================================================================
// Upright, you fly up. Sideways, you fly to the right. Everything here is
// drawn pointing up, and put() turns it when the screen is sideways.
// Places in space are [across, along]: across goes from side to side, and
// along goes from where you are to where you're headed.
import {
  C,
  screen,
  dot,
  box,
  line,
  disc,
  sprite,
  stamp,
  fadeDown,
  isMixed,
  bumps,
  paint,
  loadStrip,
  paste,
} from "../kit/pixels.js";
import { face } from "../kit/faces.js";
// Who is where in kit/crew/crew-40.png. The buttons use it (port.js).
export const CREW_ORDER = ["dusty", "cody", "harrison", "curia", "smug", "angry", "hype", "dizzy", "gamer"];
const crew = loadStrip("../kit/crew/crew-40.png", 40, CREW_ORDER.length);
export const drawPilot = (feeling, x, y) => paste(face(feeling, 22), x, y);
import { mix, clamp } from "../kit/numbers.js";

export const isSide = () => screen.wide > screen.high;
export const acrossSize = () => (isSide() ? screen.high : screen.wide);
export const alongSize = () => (isSide() ? screen.wide : screen.high);
// From a place in space to a place on the screen.
export const toScreen = (a, v) =>
  isSide() ? [Math.round(v), Math.round(a)] : [Math.round(a), Math.round(screen.high - v)];
function spot(a, v, color) {
  const [x, y] = toScreen(a, v);
  dot(x, y, color);
}
export function put(rows, key, a, v, isUpsideDown = false) {
  const high = rows.length,
    wide = rows[0].length;
  const [cx, cy] = toScreen(a, v);
  for (let j = 0; j < high; j++) {
    for (let i = 0; i < wide; i++) {
      const color = key[rows[j][i]];
      if (color === undefined) continue;
      const x = i - (wide >> 1);
      const y = (j - (high >> 1)) * (isUpsideDown ? -1 : 1);
      if (isSide()) dot(cx - y, cy + x, color);
      else dot(cx + x, cy + y, color);
    }
  }
}

// =====================================================================
// SPRITES
// =====================================================================
const SHIP = [
  ".......k.......",
  "......kwk......",
  "......kwk......",
  ".....kwwfk.....",
  ".....kwcfk.....",
  "....kwcccfk....",
  "....kwcbcfk....",
  "....kwwwwfk....",
  "...kkwrrrfkk...",
  "..kwkwwwwfkfk..",
  ".kwwkwggwfkffk.",
  "kwwwkwwwwfkfffk",
  "krrwkwwwwfkfrrk",
  "krrwkwtwffkfrrk",
  "kkkkksssssskkkk",
  "....ksk.ksk....",
  "....kkk.kkk....",
];
const SHIP_KEY = {
  k: C.black,
  w: C.white,
  f: C.fog,
  c: C.ice,
  b: C.sky,
  r: C.red,
  g: C.gold,
  s: C.slate,
  t: C.tan,
};
const WINGMAN = [
  "....k....",
  "...kyk...",
  "...kyk...",
  "..kycok..",
  "..kyyok..",
  ".kkyyokk.",
  "kyykyokok",
  "kyykyokok",
  "kkkksskkk",
];
const WING_KEY = { k: C.black, y: C.lemon, o: C.orange, c: C.ice, s: C.slate };
const PIRATE = [
  "kkk.......kkk",
  "kvvk.....kvvk",
  "kvvvkkkkkvvvk",
  "kvvvvvvvvvvvk",
  ".kvwwvvvwwvk.",
  ".kvwkvvvkwvk.",
  ".kvvvvvvvvvk.",
  "..kvkwkwkvk..",
  "..kvwkwkwvk..",
  "...kvvvvvk...",
  "....krrrk....",
  ".....kkk.....",
];
const PIRATE_KEY = { k: C.black, v: C.violet, w: C.cream, r: C.red };
const CRATE = [
  "kkkkkkkkk",
  "ktsstsstk",
  "kstttttsk",
  "kssttttsk",
  "ktstyttsk",
  "kstttstsk",
  "ksttttssk",
  "ktsstsstk",
  "kkkkkkkkk",
];
const CRATE_KEY = { k: C.black, t: C.tan, s: C.sand, y: C.lemon };
const GIFTS = {
  shield: ["..ccc..", ".c...c.", "c..w..c", "c.w...c", "c.....c", ".c...c.", "..ccc.."],
  wrench: ["w...w..", "ww.ww..", ".www...", "..ww...", "...ww..", "....ww.", ".....ww"],
  double: ["y...y..", ".y.y...", "..y....", ".y.y...", "y...yyy", "......y", ".....yy"],
  bomb: [".....o.", "....s..", "..kkk..", ".kwkkk.", ".kkkkk.", ".kkkkk.", "..kkk.."],
};
export const ICONS = {
  heal: [
    "............",
    "...kkkkkk...",
    "..kwwwwwwk..",
    ".kwwwrrwwwk.",
    ".kwwwrrwwwk.",
    ".kwrrrrrrwk.",
    ".kwrrrrrrwk.",
    ".kwwwrrwwwk.",
    ".kwwwrrwwwk.",
    "..kkkkkkkk..",
  ],
  parcels: [
    "............",
    ".ttttttttttt",
    ".tssssyssst.",
    ".tssssyssst.",
    ".tyyyyyyyyt.",
    ".tssssyssst.",
    ".tssssyssst.",
    ".tssssyssst.",
    ".ttttttttttt",
    "............",
  ],
  ore: [
    "............",
    "....kkkk....",
    "...kffskk...",
    "..kffssssk..",
    ".kfssyssskk.",
    ".kssyysssssk",
    "kssssssyyssk",
    "kssssssssssk",
    ".kkkkkkkkkk.",
    "............",
  ],
  glass: [
    "..cccccc....",
    "...cwwc.....",
    "....cc......",
    "....cc......",
    "...cwwc.....",
    "..cwwccc....",
    "..cwcccc....",
    "..cwcccc....",
    "...cccc.....",
    "............",
  ],
  goat: [
    ".k......k...",
    ".kk.....k...",
    "..kwwwwk....",
    ".wwkwwkww...",
    "..wwwwww....",
    "..wwrrww....",
    "...wwww.....",
    "....ww......",
    "....w.......",
    "............",
  ],
  fireworks: [
    ".....r......",
    "....rrr.....",
    "....rwr.....",
    "....rrr.....",
    "....wwr.....",
    "....rrr.....",
    "...rrrrr....",
    "..r..y..r...",
    "....yoy.....",
    ".....o......",
  ],
  box: [
    "............",
    ".kkkkkkkkkk.",
    ".kvvvyyvvvk.",
    ".kvvyvvyvvk.",
    ".kvvvvvyvvk.",
    ".kvvvvyvvvk.",
    ".kvvvvvvvvk.",
    ".kvvvvyvvvk.",
    ".kkkkkkkkkk.",
    "............",
  ],
  laser: [
    "....rr......",
    "....rr......",
    "....rr......",
    "....ww......",
    "...kffk.....",
    "...kffk.....",
    "..kffffk....",
    "..kssssk....",
    "..kkkkkk....",
    "............",
  ],
  hull: [
    ".kkk..kkk...",
    "krrrkkrrrk..",
    "krwrrrrrrk..",
    "krrrrrrrrk..",
    ".krrrrrrk...",
    "..krrrrk....",
    "...krrk.....",
    "....kk......",
    "............",
    "............",
  ],
  engine: [
    "..kkkkkk....",
    "..kffffk....",
    "..kffffk....",
    ".kssssssk...",
    ".kkkkkkkk...",
    "..oyyyyo....",
    "..oyyyyo....",
    "...oyyo.....",
    "....oo......",
    "............",
  ],
  magnet: [
    ".rrr.rrr....",
    ".rrr.rrr....",
    ".www.www....",
    ".rrr.rrr....",
    ".rrr.rrr....",
    ".rrrrrrr....",
    "..rrrrr.....",
    "...rrr......",
    "............",
    "............",
  ].reverse(),
  shield: [
    "..cccccc....",
    ".cwwssssc...",
    ".cwsssssc...",
    ".cwsssssc...",
    ".cssssssc...",
    "..cssssc....",
    "...cssc.....",
    "....cc......",
    "............",
    "............",
  ],
  hold: [
    "............",
    ".kkkkkkkkk..",
    ".ktttkssk...",
    ".ktttksskk..",
    ".kkkkkkkkk..",
    ".ksskttttk..",
    ".ksskttttk..",
    ".kkkkkkkkk..",
    "............",
    "............",
  ],
  ships: [
    "....yy......",
    "...yyyy.....",
    "...ycyy.....",
    "..yyyyyy....",
    ".yyyyyyyy...",
    ".yokkkkoy...",
    ".o......o...",
    "............",
    "............",
    "............",
  ],
  ports: [
    ".....k......",
    "..kkkkkk....",
    "..kyykyk....",
    "..kkkkkk....",
    "..kykyyk....",
    "..kkkkkk....",
    ".kkkkkkkk...",
    "fffffffffff.",
    ".f..f..f....",
    "............",
  ],
};
export const ICON_COLORS = {
  k: "black",
  t: "bark",
  s: "sand",
  y: "lemon",
  f: "fog",
  c: "ice",
  w: "white",
  r: "red",
  o: "orange",
  v: "violet",
};
const ICON_KEY = paint(ICON_COLORS);

// Rocks are made up once: three of every size, for every place.
const ROCK_COLORS = [
  [C.soil, C.bark, C.tan, C.sand],
  [C.navy, C.sky, C.ice, C.white],
  [C.ink, C.slate, C.steel, C.fog],
  [C.coal, C.wine, C.brick, C.orange],
  [C.night, C.dusk, C.violet, C.lilac],
  [C.bark, C.orange, C.gold, C.cream],
];
const rocks = new Map();
export function rockPicture(size, look, place) {
  const name = `${size}-${look}-${place}`;
  if (rocks.has(name)) return rocks.get(name);
  const rows = [];
  const edge = (turn) => size * (0.78 + bumps(turn * 1.9 + look * 11 + 20, look + size) * 0.34);
  for (let j = -size - 1; j <= size + 1; j++) {
    let row = "";
    for (let i = -size - 1; i <= size + 1; i++) {
      const far = Math.hypot(i, j);
      const most = edge(Math.atan2(j, i) + 3.2);
      if (far > most + 1) row += ".";
      else if (far > most) row += "k";
      else {
        const shade =
          0.52 - (i * 0.45 + j * 0.55) / size / 2 + (bumps(i / 2.5 + look * 7, j / 2.5 + size) - 0.5) * 0.7;
        row += Math.max(0, Math.min(3, Math.floor(shade * 4)));
      }
    }
    rows.push(row);
  }
  const key = { k: C.black, ...ROCK_COLORS[place] };
  rocks.set(name, { rows, key });
  return rocks.get(name);
}

// =====================================================================
// SPACE, one for each place
// =====================================================================
const SPACES = [
  {
    sky: [C.black, C.night, C.dusk, C.plum],
    dust: [C.bark, C.tan, C.sand],
    planet: [C.sand, C.cream, C.tan],
    ringed: true,
  },
  { sky: [C.black, C.navy, C.sea, C.teal], dust: [C.sky, C.ice, C.white], planet: [C.ice, C.white, C.sky] },
  {
    sky: [C.black, C.night, C.ink, C.slate],
    dust: [C.slate, C.steel, C.fog],
    planet: [C.steel, C.fog, C.slate],
  },
  {
    sky: [C.black, C.coal, C.wine, C.brick],
    dust: [C.wine, C.brick, C.orange],
    planet: [C.brick, C.orange, C.wine],
  },
  {
    sky: [C.black, C.night, C.violet, C.plum],
    dust: [C.violet, C.lilac, C.ice],
    planet: [C.lilac, C.violet, C.ice],
    ringed: true,
  },
  {
    sky: [C.black, C.coal, C.bark, C.orange],
    dust: [C.tan, C.gold, C.lemon],
    planet: [C.gold, C.lemon, C.orange],
    ringed: true,
  },
];
export function paintSpace(place) {
  fadeDown(SPACES[place].sky, 0, screen.high * 1.15);
  // Clouds of dust, far away.
  for (let y = 0; y < screen.high; y++) {
    for (let x = 0; x < screen.wide; x++) {
      const thick = bumps(x / 26 + place * 9, y / 17) * 0.7 + bumps(x / 8, y / 6 + place) * 0.3;
      if (thick > 0.62 && isMixed(x, y, (thick - 0.6) * 1.5)) dot(x, y, SPACES[place].sky[3]);
    }
  }
}
export function drawMovingSpace(place, far) {
  const A = acrossSize(),
    L = alongSize();
  const wrap = (v) => (((v % (L + 20)) + L + 20) % (L + 20)) - 10;
  for (let i = 0; i < 70; i++) {
    const depth = 0.1 + (i % 7) * 0.08;
    spot(
      Math.floor(bumps(i * 7.3, 1) * 997) % A,
      wrap(bumps(i * 3.1, 9) * 991 - far * depth),
      i % 5 ? C.steel : C.white,
    );
  }
  const { dust } = SPACES[place];
  for (let i = 0; i < 34; i++) {
    const a = Math.floor(bumps(i * 5.7, 4) * 983) % A,
      v = wrap(bumps(i * 2.3, 6) * 977 - far * 1.5);
    for (let k = 0; k < 4 + (i % 3) * 3; k++) spot(a, v + k, dust[i % 3]);
  }
}
export function drawPlanet(place, x, y, size) {
  const { planet, ringed } = SPACES[place];
  const ring = (isFront) => {
    for (let t = 0; t < 6.283; t += 0.6 / size / 2) {
      if (Math.sin(t) > 0 !== isFront) continue;
      for (let r = 1.35; r < 2.1; r += 0.6 / size) {
        if (r > 1.7 && r < 1.8) continue;
        const i = Math.cos(t) * size * r,
          j = Math.sin(t) * size * r * 0.25;
        dot(Math.round(x + i - j * 0.3), Math.round(y + j - i * 0.3), r < 1.5 ? planet[2] : planet[0]);
      }
    }
  };
  if (ringed) ring(false);
  for (let j = -size; j <= size; j++) {
    for (let i = -size; i <= size; i++) {
      if (i * i + j * j > size * size) continue;
      const band = planet[Math.abs(Math.floor((j + i * 0.3 + bumps(i / 9, j / 9) * 5) / (size * 0.17))) % 3];
      const dark = (i * 0.75 + j * 0.5) / size;
      dot(
        x + i,
        y + j,
        dark > 0.66 ? C.night : dark > 0.34 && isMixed(x + i, y + j, (dark - 0.2) * 1.9) ? C.ink : band,
      );
    }
  }
  if (ringed) ring(true);
}

// =====================================================================
// WHAT FLIES
// =====================================================================
export function drawShip(a, v, { tilt = 0, isBlinking, shield, time, hasPod }) {
  if (isBlinking && Math.floor(time * 16) % 2) return;
  const long = 5 + (Math.floor(time * 30) % 4);
  for (const side of [-3, 2]) {
    // fire
    for (let k = 0; k < long; k++) {
      const wide = k < long / 2 ? 2 : 1;
      for (let i = 0; i < wide; i++)
        spot(a + side + i - tilt * k * 0.3, v - 9 - k, k < 2 ? C.white : k < 4 ? C.lemon : C.orange);
    }
  }
  if (hasPod) {
    for (let k = 9; k < 15; k++) spot(a - Math.round(tilt), v - k, C.fog);
  }
  put(SHIP, SHIP_KEY, a, v);
  if (shield)
    for (let i = 0; i < 40; i++)
      if ((i + Math.floor(time * 20)) % 5)
        spot(a + Math.cos(i * 0.157) * 13, v + Math.sin(i * 0.157) * 13, i % 3 ? C.ice : C.white);
}
export function drawCargo(kind, a, v, time) {
  const [x, y] = toScreen(a, v);
  const hop = kind === "goat" ? Math.round(Math.abs(Math.sin(time * 7)) * 2) : 0;
  box(x - 7, y - 6, 15, 13, C.black);
  box(x - 6, y - 5, 13, 11, C.ink);
  sprite(ICONS[kind], ICON_KEY, x - 6, y - 5 - hop);
}
// ----- THE SHIPS WITH A NAME -----
// Curia flies next to you from the start. Mjolnir and Fenrir fly themselves, once you buy them.
// Cody gets his own ship when you have five. It is mostly popcorn.
export const NAMED = {
  curia: {
    rows: [
      "......p......",
      ".....pwp.....",
      ".....pvp.....",
      "....ppvpp....",
      "...pmpvpmp...",
      "..pmmpppmmp..",
      ".pmm.ppp.mmp.",
      "pmm..pkp..mmp",
      "pm...pkp...mp",
      "......k......",
    ],
    key: { p: "rose", w: "white", v: "ice", m: "violet", k: "violet" },
  },
  mjolnir: {
    rows: [
      ".kkkkkkkkkkk.",
      "kfffffffffffk",
      "kfcfffyfffcfk",
      "ksssssssssssk",
      ".kkkkkkkkkkk.",
      ".....kbk.....",
      ".....kgk.....",
      ".....kbk.....",
      ".....kgk.....",
      "......k......",
    ],
    key: { k: "black", f: "fog", s: "steel", c: "ice", y: "lemon", b: "bark", g: "gold" },
  },
  cody: {
    rows: [
      "...c.y.c.y...",
      "..ycycycycy..",
      "..cyccyccyc..",
      ".krwrwrwrwrk.",
      ".krwrwrwrwrk.",
      "..krwrwrwrk..",
      "ookrwrwrwrkoo",
      "ookkrwrwrkkoo",
      "...kkkkkkk...",
      "....o...o....",
    ],
    key: { c: "cream", y: "lemon", k: "black", r: "red", w: "white", o: "orange" },
  },
  fenrir: {
    rows: [
      "......k......",
      ".....kgk.....",
      "....kgggk....",
      "...kgfgfgk...",
      "..kgrgggrgk..",
      "..kgggggggk..",
      ".kgsgggggsgk.",
      ".kgk.ggg.kgk.",
      "kgk..gkg..kgk",
      "kk...k.k...kk",
    ],
    key: { k: "black", g: "slate", f: "fog", r: "red", s: "steel" },
  },
};
export function drawNamed(name, a, v, time) {
  for (let k = 0; k < 3 + (Math.floor(time * 24) % 3); k++) spot(a, v - 6 - k, k < 2 ? C.white : C.ice);
  put(NAMED[name].rows, paint(NAMED[name].key), a, v);
}
// Lightning from one place to another.
export function drawZap({ from, to, age, color }) {
  let [x, y] = toScreen(...from);
  const [x2, y2] = toScreen(...to);
  for (let i = 1; i <= 6; i++) {
    const nx = mix(x, x2, i / 6) + Math.sin(age * 90 + i * 5) * (i < 6 ? 5 : 0),
      ny = mix(y, y2, i / 6) + Math.cos(age * 70 + i * 3) * (i < 6 ? 3 : 0);
    line(x, y, nx, ny, C[color], 3);
    line(x, y, nx, ny, C.white, 1);
    [x, y] = [nx, ny];
  }
}
export function drawWingman(a, v, time) {
  for (let k = 0; k < 3 + (Math.floor(time * 24) % 3); k++) spot(a, v - 5 - k, k < 2 ? C.lemon : C.orange);
  put(WINGMAN, WING_KEY, a, v);
}
export const drawPirate = (a, v) => put(PIRATE, PIRATE_KEY, a, v);
export const drawCrate = (a, v) => put(CRATE, CRATE_KEY, a, v);
export const drawRock = (rock, place) => {
  const { rows, key } = rockPicture(rock.size, rock.look, place);
  put(rows, key, rock.a, rock.v);
};
export function drawShot(a, v, isBig) {
  for (let k = -3; k <= 3; k++) {
    spot(a, v + k, Math.abs(k) < 2 ? C.white : C.ice);
    if (isBig) for (const i of [-1, 1]) spot(a + i, v + k, C.sky);
  }
}
export function drawBullet(a, v, time) {
  const [x, y] = toScreen(a, v);
  disc(x, y, 3, C.black);
  disc(x, y, 2, Math.floor(time * 12) % 2 ? C.rose : C.red);
  dot(x, y, C.white);
}
export function drawGift(kind, a, v, time) {
  const [x, y] = toScreen(a, v);
  const size = 8 + Math.round(Math.sin(time * 6));
  disc(x, y, size + 1, C.black);
  disc(x, y, size, C.ink);
  for (let i = 0; i < 24; i++)
    dot(
      Math.round(x + Math.cos(i * 0.262 + time * 2) * size),
      Math.round(y + Math.sin(i * 0.262 + time * 2) * size),
      i % 4 ? C.lemon : C.white,
    );
  sprite(GIFTS[kind], { c: C.ice, w: C.white, y: C.lemon, o: C.orange, s: C.sand, k: C.rose }, x - 3, y - 3);
}
// A moon that pulls on you. The circles show how far it reaches.
export function drawMoon(a, v, size, reach, time) {
  const [x, y] = toScreen(a, v);
  for (let k = 0; k < 3; k++) {
    const r = mix(reach, size, (time * 0.5 + k / 3) % 1);
    for (let i = 0; i < 50; i += 2)
      dot(Math.round(x + Math.cos(i * 0.1257) * r), Math.round(y + Math.sin(i * 0.1257) * r), C.lilac);
  }
  disc(x, y, size + 1, C.black);
  for (let j = -size; j <= size; j++)
    for (let i = -size; i <= size; i++) {
      if (i * i + j * j > size * size) continue;
      const dark = (i * 0.7 + j * 0.6) / size;
      dot(
        x + i,
        y + j,
        dark > 0.5
          ? C.ink
          : dark > 0.15 && isMixed(x + i, y + j, dark)
            ? C.slate
            : bumps(i / 5 + 3, j / 5) > 0.68
              ? C.slate
              : C.steel,
      );
    }
}
export function drawLightning(a, isOn, time) {
  let at = a;
  for (let v = alongSize(); v > 0; v -= 3) {
    const next = a + Math.round((bumps(v / 9, Math.floor(time * 18)) - 0.5) * 11);
    if (isOn) {
      const [x, y] = toScreen(at, v),
        [x2, y2] = toScreen(next, v - 3);
      line(x, y, x2, y2, C.lilac, 5);
      line(x, y, x2, y2, C.white, 2);
    } else if (v % 9 === 0) spot(a, v - ((time * 30) % 9), Math.floor(time * 10) % 2 ? C.lemon : C.rose);
    at = next;
  }
}
// ----- THE TAX MAN'S SHIPS -----
// tax-ships.png has six ships in a row, and the same six in gold plates under them.
const TAX_WIDE = 76,
  TAX_HIGH = 60;
let taxShips = null;
const taxPicture = new Image();
taxPicture.onload = () => {
  const paper = document.createElement("canvas");
  paper.width = taxPicture.width;
  paper.height = taxPicture.height;
  const pen = paper.getContext("2d");
  pen.drawImage(taxPicture, 0, 0);
  taxShips = new Uint32Array(pen.getImageData(0, 0, paper.width, paper.height).data.buffer);
};
taxPicture.src = "tax-ships.png";
export function drawBoss(a, v, one) {
  const [x, y] = toScreen(a, v);
  const shake =
    one.charge && one.charge.time < one.charge.warns ? Math.round(Math.sin(one.time * 70) * 2) : 0;
  // fire out of the back
  for (const side of [-9, 9])
    for (let k = 0; k < 8 + (Math.floor(one.time * 30 + side) % 5); k++)
      box(
        x + side - 2 + (k >> 2),
        y - 27 - k,
        Math.max(1, 5 - (k >> 1)),
        1,
        k < 3 ? C.white : k < 6 ? C.lemon : C.orange,
      );
  if (one.hook) drawTaxHook(x, y, one);
  if (!taxShips) return;
  const across = TAX_WIDE * 6;
  const from = (one.isGold ? TAX_HIGH * across : 0) + one.number * TAX_WIDE;
  for (let j = 0; j < TAX_HIGH; j++)
    for (let i = 0; i < TAX_WIDE; i++) {
      const color = taxShips[from + j * across + i];
      if (color)
        dot(
          x + shake + i - (TAX_WIDE >> 1),
          y + j - (TAX_HIGH >> 1),
          one.isHit && (i + j) % 2 ? C.white : color,
        );
    }
}
function drawTaxHook(x, y, { hook, a, v, time }) {
  if (!hook.isOut) {
    for (let k = y + 34; k < screen.high; k += 7)
      box(x, k + (Math.floor(time * 30) % 7), 1, 3, Math.floor(time * 10) % 2 ? C.lemon : C.rose);
    return;
  }
  const [, low] = toScreen(a, hook.v ?? v);
  for (let k = y + 26; k < low; k += 3) box(x, k, 2, 2, (k / 3) & 1 ? C.fog : C.steel);
  sprite(
    ["..ww....", "..ff....", "..ff...f", "..ff..ff", "f.ff..ff", "ff....ff", ".ffffff.", "..ffff.."],
    { w: C.white, f: C.fog },
    x - 4,
    low - 4,
  );
}
// A box with a black edge and a bright top.
function framed(x, y, wide, high, color, light = color) {
  box(x - 1, y - 1, wide + 2, high + 2, C.black);
  box(x, y, wide, high, color);
  box(x, y, wide, 2, light);
}

// ----- THE DOCK: where the delivery goes -----
// Somebody is always waiting for it. mood: "waiting", "happy" or "mad".
const WHO_WAITS = [C.lime, C.ice, C.lilac, C.rose, C.orange, C.gold];
export function drawDock(place, { a, v }, time, mood) {
  const [x, y] = toScreen(a, v);
  const skin = WHO_WAITS[place];
  // the station
  for (const side of [-1, 1]) {
    framed(x + side * 46 - 13, y - 30, 26, 40, C.slate, C.steel);
    for (let j = 0; j < 4; j++)
      for (let i = 0; i < 3; i++)
        box(
          x + side * 46 - 9 + i * 7,
          y - 24 + j * 8,
          4,
          4,
          (i + j * 2 + Math.floor(time * 2)) % 4 ? C.lemon : C.navy,
        );
    box(x + side * 46, y - 42, 1, 12, C.fog);
    box(x + side * 46 - 1, y - 43, 3, 3, Math.floor(time * 3) % 2 ? C.red : C.white);
  }
  framed(x - 34, y - 34, 69, 30, C.ink, C.steel);
  for (let i = 0; i < 8; i++)
    box(x - 32 + i * 9 - (Math.floor(time * 8) % 2), y - 31, 3, 2, i % 2 ? C.gold : C.lemon);
  // whoever ordered it: one big head with three eyes
  const hop = mood === "happy" ? Math.round(Math.abs(Math.sin(time * 9)) * 5) : 0;
  const shake = mood === "mad" ? Math.round(Math.sin(time * 40)) : 0;
  const hx = x + shake,
    hy = y - 12 - hop;
  disc(hx, hy, 12, C.black);
  disc(hx, hy, 11, mood === "mad" ? C.red : skin);
  for (const side of [-6, 0, 6]) {
    line(hx + side, hy - 9, hx + side * 1.5, hy - 16, C.black, 2);
    disc(Math.round(hx + side * 1.5), hy - 17, 2, skin);
    box(hx + side - 2, hy - 5 - (side ? 0 : 2), 4, 4, C.white);
    box(hx + side - 1, hy - 3 - (side ? 0 : 2), 2, 2, C.black);
  }
  if (mood === "happy") {
    box(hx - 6, hy + 3, 13, 4, C.black);
    box(hx - 5, hy + 3, 11, 1, C.white);
  } else if (mood === "mad") {
    box(hx - 5, hy + 4, 11, 2, C.black);
    for (const side of [-6, 5]) dot(hx + side, hy + 6, C.black);
  } else box(hx - 2, hy + 4, 5, 2, C.black);
  // the counter, and where the cargo lands
  framed(x - 60, y, 121, 8, C.steel, C.fog);
  for (let i = -58; i < 58; i += 10) box(x + i, y + 4, 6, 2, (i / 10) & 1 ? C.gold : C.black);
  framed(x - 10, y + 8, 21, 7, C.slate, C.steel);
}
export function drawBoom(x, y, age, size) {
  const r = Math.round(size * Math.min(1, age * 3.5));
  for (let i = 0; i < 26; i++) {
    const far = r * (0.4 + ((i * 37) % 60) / 100);
    const px = Math.round(x + Math.cos(i * 2.4) * far),
      py = Math.round(y + Math.sin(i * 2.4) * far);
    const big = age < 0.15 ? 4 : age < 0.3 ? 3 : 1;
    box(
      px - 1,
      py - 1,
      big,
      big,
      [C.white, C.lemon, C.orange, C.red, C.slate][Math.min(4, Math.floor(age * 9) + (i % 2))],
    );
  }
}

// =====================================================================
// THE PORT: your ship at the dock, your company, and you
// =====================================================================
export function drawPort(place, run, time, low) {
  drawMovingSpace(place, time * 6);
  const wide = isSide() ? Math.round(screen.wide * 0.5) : screen.wide;
  const floor = isSide() ? screen.high - 22 : low;
  drawPlanet(
    place,
    Math.round(wide * 0.74),
    Math.round(floor * 0.4),
    Math.round(Math.min(wide, floor) * 0.19),
  );
  // Every ship you own is parked out there.
  for (let i = 0; i < run.ships - 1; i++) {
    const x = 14 + (i % 4) * 17,
      y = 40 + Math.floor(i / 4) * 17 + Math.round(Math.sin(time * 2 + i) * 1.5);
    sprite(WINGMAN, WING_KEY, x, y);
  }
  box(0, floor, wide, screen.high - floor, C.ink);
  box(0, floor, wide, 2, C.fog);
  box(0, floor + 2, wide, 2, C.steel);
  for (let x = 0; x < wide; x += 10) box(x, floor + 6, 6, 3, x % 20 ? C.gold : C.black);
  for (let i = 0; i < run.ports; i++) {
    // the towers of the ports you bought
    const x = wide - 12 - i * 11,
      tall = 14 + (i % 3) * 6;
    box(x, floor - tall, 9, tall, C.black);
    box(x + 1, floor - tall + 1, 7, tall - 1, i % 2 ? C.slate : C.violet);
    for (let y = floor - tall + 3; y < floor - 2; y += 4)
      for (const k of [2, 5]) box(x + k, y, 2, 2, (y + k + i) % 3 ? C.lemon : C.navy);
  }
  const shipX = Math.round(wide * 0.3);
  sprite(SHIP, SHIP_KEY, shipX - 7, floor - 64 + Math.round(Math.sin(time * 2) * 2));

  // Everybody's at the dock, behind the rail. Ronald is the pilot, so he's in the middle.
  const mood = run.credits < 60 ? "angry" : run.ships > 3 ? "hype" : "smug";
  const gap = (wide - 40) / 4;
  for (const [who, i] of [
    ["cody", 0],
    ["curia", 4],
    ["dusty", 1],
    ["harrison", 3],
    [mood, 2],
  ]) {
    const hop = Math.sin(time * 2.2 + i * 1.7) > 0.92 ? 1 : 0;
    paste(crew[CREW_ORDER.indexOf(who)], Math.round(i * gap), floor - (i % 2 ? 41 : 38) - hop);
  }
  box(0, floor - 4, wide, 4, C.black); // the rail
  box(0, floor - 3, wide, 1, C.lemon);
  box(0, floor - 2, wide, 2, C.gold);
}
// Hearts for the hull, six in a row.
const HEART = [".r.r.", "rrrrr", ".rrr.", "..r.."];
export function drawHearts(hull, most, x, y) {
  for (let i = 0; i < most; i++)
    stamp(HEART, { r: i < hull ? C.red : C.slate }, x + (i % 6) * 7, y + Math.floor(i / 6) * 7);
}
export function drawBar(x, y, wide, part, color) {
  box(x - 1, y - 1, wide + 2, 5, C.black);
  box(x, y, wide, 3, C.ink);
  box(x, y, Math.round(wide * clamp(part)), 3, color);
}
export const GREEN = C.lime,
  YELLOW = C.gold,
  RED = C.red,
  BLUE = C.ice;
// A little mark that runs along the bar at the top.
export const drawTinyShip = (x, y) => stamp([".w.", "www", "w.w"], { w: C.white }, x - 1, y - 1);
export function drawSpark(x, y) {
  for (const [i, j] of [
    [0, 0],
    [2, 0],
    [-2, 0],
    [0, 2],
    [0, -2],
    [3, 3],
    [-3, -3],
    [3, -3],
    [-3, 3],
  ])
    dot(x + i, y + j, C.white);
}
// Curia's purple lightning, all around your ship.
export function drawCharm(a, v, left, time) {
  for (let i = 0; i < 7; i++) {
    const turn = i * 0.9 + time * 5;
    let [x, y] = toScreen(a + Math.cos(turn) * 6, v + Math.sin(turn) * 6);
    for (let k = 1; k < 4; k++) {
      const far = 6 + k * 5 * (1.2 - left * 0.4);
      const [x2, y2] = toScreen(
        a + Math.cos(turn + Math.sin(time * 40 + i * k) * 0.4) * far,
        v + Math.sin(turn + Math.sin(time * 40 + i * k) * 0.4) * far,
      );
      line(x, y, x2, y2, k % 2 ? C.lilac : C.rose, 2);
      [x, y] = [x2, y2];
    }
  }
}
