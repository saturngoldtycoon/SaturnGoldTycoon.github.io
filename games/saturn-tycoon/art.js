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
  loadStrip,
  paste,
  loadSheet,
  pasteCell,
} from "../kit/pixels.js";
// Who is where in kit/crew/crew-40.png. The buttons use it (port.js).
export const CREW_ORDER = ["dusty", "cody", "harrison", "curia", "smug", "angry", "hype", "dizzy", "gamer"];
const crew = loadStrip("../kit/crew/crew-40.png", 40, CREW_ORDER.length);
// pilot.png is your face close up, in every mood.
const pilot = loadSheet("pilot.png", 46, 34);
const MOODS = ["smug", "hype", "angry", "dizzy"];
export const drawPilot = (mood, x, y) => pasteCell(pilot, MOODS.indexOf(mood), x + 17, y + 34);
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

// =====================================================================
// SPRITES
// =====================================================================
// Everything here is a small picture file. Ships point up, and turn with the screen.
const ships = loadSheet("ships.png", 26, 26);
const SHIPS = { you: 0, curia: 1, mjolnir: 2, fenrir: 3, cody: 4, wingman: 5, pirate: 6, crate: 7 };
function putShip(name, a, v) {
  const dots = ships.at(SHIPS[name]);
  if (!dots) return;
  const [cx, cy] = toScreen(a, v);
  for (let j = 0; j < 26; j++)
    for (let i = 0; i < 26; i++) {
      const color = dots[j * 26 + i];
      if (!color) continue;
      if (isSide()) dot(cx - (j - 13), cy + i - 13, color);
      else dot(cx + i - 13, cy + j - 13, color);
    }
}
const GIFTS = {
  shield: ["..ccc..", ".c...c.", "c..w..c", "c.w...c", "c.....c", ".c...c.", "..ccc.."],
  wrench: ["w...w..", "ww.ww..", ".www...", "..ww...", "...ww..", "....ww.", ".....ww"],
  double: ["y...y..", ".y.y...", "..y....", ".y.y...", "y...yyy", "......y", ".....yy"],
  bomb: [".....o.", "....s..", "..kkk..", ".kwkkk.", ".kkkkk.", ".kkkkk.", "..kkk.."],
};
// The same pictures the shop buttons use (port.js), but smaller.
const ICON_ORDER = ["parcels", "ore", "glass", "goat", "fireworks", "box", "laser", "hull", "engine", "magnet", "heal", "shield", "hold", "ships", "ports"];
const icons = loadSheet("icons-small.png", 14, 14);

// ----- ROCKS: rocks.png has a row for every size from 4 to 18. In a row: 3 shapes of 6 kinds -----
const SMALLEST_ROCK = 4,
  BIGGEST_ROCK = 18,
  ROCK_WIDE = 40;
const rockRows = {}; // size -> sheet
{
  const image = new Image();
  image.onload = () => {
    const paper = document.createElement("canvas");
    paper.width = image.width;
    paper.height = image.height;
    const pen = paper.getContext("2d", { willReadFrequently: true });
    pen.drawImage(image, 0, 0);
    let y = 0;
    for (let size = SMALLEST_ROCK; size <= BIGGEST_ROCK; size++) {
      const high = size * 2 + 4;
      const cells = Array.from(
        { length: 18 },
        (_, i) => new Uint32Array(pen.getImageData(i * ROCK_WIDE, y, ROCK_WIDE, high).data.buffer),
      );
      rockRows[size] = { wide: ROCK_WIDE, high, at: (i) => cells[i] };
      y += high;
    }
  };
  image.src = "rocks.png";
}
export const drawRock = (rock, place) => {
  const sheet = rockRows[clamp(Math.round(rock.size), SMALLEST_ROCK, BIGGEST_ROCK)];
  if (!sheet) return;
  const [x, y] = toScreen(rock.a, rock.v);
  pasteCell(sheet, (rock.look % 3) * 6 + place, x, y + (sheet.high >> 1));
};

// =====================================================================
// SPACE, one for each place
// =====================================================================
const SPACES = [
  {
    sky: [C.black, C.night, C.dusk, C.plum],
    dust: [C.bark, C.tan, C.sand],
  },
  { sky: [C.black, C.navy, C.sea, C.teal], dust: [C.sky, C.ice, C.white] },
  {
    sky: [C.black, C.night, C.ink, C.slate],
    dust: [C.slate, C.steel, C.fog],
  },
  {
    sky: [C.black, C.coal, C.wine, C.brick],
    dust: [C.wine, C.brick, C.orange],
  },
  {
    sky: [C.black, C.night, C.violet, C.plum],
    dust: [C.violet, C.lilac, C.ice],
  },
  {
    sky: [C.black, C.coal, C.bark, C.orange],
    dust: [C.tan, C.gold, C.lemon],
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
// Two sizes of every planet, so the dots always stay square.
const planets = { 56: loadSheet("planets-56.png", 87, 70), 92: loadSheet("planets-92.png", 143, 115) };
export function drawPlanet(place, x, y, size) {
  const sheet = planets[size > 36 ? 92 : 56];
  pasteCell(sheet, place, x, y + (sheet.high >> 1));
}

// =====================================================================
// WHAT FLIES
// =====================================================================
export function drawShip(a, v, { tilt = 0, isBlinking, shield, time, hasPod }) {
  if (isBlinking && Math.floor(time * 16) % 2) return;
  const long = 5 + (Math.floor(time * 30) % 4);
  for (const side of [-5, 4]) {
    // fire
    for (let k = 0; k < long; k++) {
      const wide = k < long / 2 ? 2 : 1;
      for (let i = 0; i < wide; i++)
        spot(a + side + i - tilt * k * 0.3, v - 12 - k, k < 2 ? C.white : k < 4 ? C.lemon : C.orange);
    }
  }
  if (hasPod) {
    for (let k = 9; k < 15; k++) spot(a - Math.round(tilt), v - k, C.fog);
  }
  putShip("you", a, v);
  if (shield)
    for (let i = 0; i < 40; i++)
      if ((i + Math.floor(time * 20)) % 5)
        spot(a + Math.cos(i * 0.157) * 16, v + Math.sin(i * 0.157) * 16, i % 3 ? C.ice : C.white);
}
export function drawCargo(kind, a, v, time) {
  const [x, y] = toScreen(a, v);
  const hop = kind === "goat" ? Math.round(Math.abs(Math.sin(time * 7)) * 2) : 0;
  box(x - 7, y - 6, 15, 13, C.black);
  box(x - 6, y - 5, 13, 11, C.ink);
  pasteCell(icons, ICON_ORDER.indexOf(kind), x, y + 7 - hop);
}
// ----- THE SHIPS WITH A NAME -----
// Curia flies next to you from the start. Mjolnir and Fenrir fly themselves, once you buy them.
// Cody gets his own ship when you have five. It is mostly popcorn.
export function drawNamed(name, a, v, time) {
  for (let k = 0; k < 3 + (Math.floor(time * 24) % 3); k++) spot(a, v - 6 - k, k < 2 ? C.white : C.ice);
  putShip(name, a, v);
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
  putShip("wingman", a, v);
}
export const drawPirate = (a, v) => putShip("pirate", a, v);
export const drawCrate = (a, v) => putShip("crate", a, v);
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
const moons = loadSheet("moons.png", 42, 42);
// A moon that pulls on you. The circles show how far it reaches.
export function drawMoon(a, v, size, reach, time) {
  const [x, y] = toScreen(a, v);
  for (let k = 0; k < 3; k++) {
    const r = mix(reach, size, (time * 0.5 + k / 3) % 1);
    for (let i = 0; i < 50; i += 2)
      dot(Math.round(x + Math.cos(i * 0.1257) * r), Math.round(y + Math.sin(i * 0.1257) * r), C.lilac);
  }
  const spare = Math.round((size * 2 - 20) / 4); // moons.png goes up in steps of 4 dots
  pasteCell(moons, clamp(spare, 0, 5), x, y + 21);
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
const TAX_BACK = [15, 19, 23, 27, 27, 25]; // how far back each ship's engines are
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
        y - TAX_BACK[one.number] - k,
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
const customers = loadSheet("customers.png", 40, 34); // six of them, happy and then mad
export function drawDock(place, { a, v }, time, mood) {
  const [x, y] = toScreen(a, v);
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
  // whoever ordered it
  const hop = mood === "happy" ? Math.round(Math.abs(Math.sin(time * 9)) * 5) : 0;
  const shake = mood === "mad" ? Math.round(Math.sin(time * 40)) : 0;
  pasteCell(customers, place * 2 + (mood === "mad" ? 1 : 0), x + shake, y + 1 - hop);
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
    pasteCell(ships, [SHIPS.mjolnir, SHIPS.fenrir, SHIPS.wingman, SHIPS.cody][i] ?? SHIPS.wingman, x + 4, y + 18);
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
  pasteCell(ships, SHIPS.you, shipX, floor - 44 + Math.round(Math.sin(time * 2) * 2));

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
