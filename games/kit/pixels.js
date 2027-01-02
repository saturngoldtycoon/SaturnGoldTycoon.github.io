// =====================================================================
// PIXELS — an old arcade screen
// =====================================================================
// The game draws on a tiny screen, about 130 dots wide on a phone. Then the
// whole thing is blown up, so every dot is a square you can see.
// Every color comes from one short list, like an old machine.
export const COLORS = {
  honey: "#f8c07a",
  amber: "#dd8f4c",
  beard: "#5c3322",
  darkBeard: "#3a1e17",
  blush: "#f08a4e",
  black: "#0b0a14",
  night: "#15122b",
  dusk: "#2a1a48",
  plum: "#4a2358",
  wine: "#7a2c50",
  brick: "#a83a3c",
  orange: "#dd6b34",
  gold: "#f4b23c",
  lemon: "#ffe27a",
  cream: "#fff3c9",
  white: "#ffffff",
  fog: "#b9c0d4",
  steel: "#7f88a6",
  slate: "#4b5374",
  ink: "#2b3050",
  navy: "#1a2346",
  sea: "#0f3a46",
  teal: "#1f6d6a",
  mint: "#4fb286",
  lime: "#a7d46f",
  sky: "#4a8fd0",
  ice: "#9bdcf0",
  sand: "#e0a070",
  tan: "#b87449",
  bark: "#7a4a32",
  soil: "#4d2f28",
  coal: "#2b1c1e",
  rose: "#e86a7c",
  lilac: "#a983d8",
  violet: "#6a4bb0",
  red: "#d92b2b",
  leaf: "#2c7a4b",
};
// Colors as one number, because that is what the screen's memory wants.
const toNumber = (hex) =>
  (255 << 24) |
  (parseInt(hex.slice(5, 7), 16) << 16) |
  (parseInt(hex.slice(3, 5), 16) << 8) |
  parseInt(hex.slice(1, 3), 16);
export const C = Object.fromEntries(Object.entries(COLORS).map(([name, hex]) => [name, toNumber(hex)]));

const glass = document.createElement("canvas");
const light = glass.getContext("2d");
export const screen = { wide: 0, high: 0, zoom: 1, dots: new Uint32Array(0) };
let memory = null;

// Picks a zoom so the picture is about `dotsHigh` dots tall.
// On a phone half steps are fine too (2.5), because its real dots are smaller.
export function fitScreen(wide, high, dotsHigh) {
  const steps = (globalThis.devicePixelRatio ?? 1) >= 2 ? 2 : 1;
  const zoom = Math.max(1, Math.round((high / dotsHigh) * steps) / steps);
  const w = Math.ceil(wide / zoom);
  const h = Math.ceil(high / zoom);
  if (w === screen.wide && h === screen.high) return false;
  glass.width = w;
  glass.height = h;
  memory = light.createImageData(w, h);
  Object.assign(screen, { wide: w, high: h, zoom, dots: new Uint32Array(memory.data.buffer) });
  return true; // the size changed, so paint the background again
}
// words: [{ text, x, y, color }] are written on top, in the game's own letters.
export function showScreen(pen, words = [], letters = "8px monospace", isOnBoard = false) {
  light.putImageData(memory, 0, 0);
  light.font = letters;
  light.textAlign = "center";
  for (const { text, x, y, color } of words) {
    light.fillStyle = COLORS.black;
    if (isOnBoard) {
      // a little dark sign behind it, so you can read it in front of anything
      const wide = Math.ceil(light.measureText(text).width) + 6;
      light.fillRect(Math.round(x - wide / 2), Math.round(y) - 12, wide, 15);
    }
    for (const [a, b] of [
      [-1, 0],
      [1, 0],
      [0, -1],
      [0, 1],
      [1, 1],
    ])
      light.fillText(text, Math.round(x) + a, Math.round(y) + b);
    light.fillStyle = COLORS[color];
    light.fillText(text, Math.round(x), Math.round(y));
  }
  pen.imageSmoothingEnabled = false;
  pen.drawImage(glass, 0, 0, screen.wide * screen.zoom, screen.high * screen.zoom);
}

// ----- DOTS, BOXES, LINES -----
export function dot(x, y, color) {
  x |= 0;
  y |= 0;
  if (x >= 0 && y >= 0 && x < screen.wide && y < screen.high) screen.dots[y * screen.wide + x] = color;
}
export function box(x, y, wide, high, color) {
  for (let j = 0; j < high; j++) for (let i = 0; i < wide; i++) dot(x + i, y + j, color);
}
export function line(x, y, x2, y2, color, thick = 1) {
  const many = Math.max(1, Math.ceil(Math.max(Math.abs(x2 - x), Math.abs(y2 - y))));
  const back = (thick - 1) >> 1;
  for (let i = 0; i <= many; i++)
    box(
      Math.round(x + ((x2 - x) * i) / many) - back,
      Math.round(y + ((y2 - y) * i) / many) - back,
      thick,
      thick,
      color,
    );
}
export function disc(x, y, size, color) {
  for (let j = -size; j <= size; j++)
    for (let i = -size; i <= size; i++)
      if (i * i + j * j <= size * size + size * 0.6) dot(x + i, y + j, color);
}
// A picture made of letters. key says which color each letter is.
export function sprite(rows, key, x, y, isFlipped = false) {
  rows.forEach((row, j) => {
    for (let i = 0; i < row.length; i++) {
      const color = key[row[i]];
      if (color !== undefined) dot(x + (isFlipped ? row.length - 1 - i : i), y + j, color);
    }
  });
}

// The same, with a black edge around it.
export function stamp(rows, key, x, y) {
  const at = (i, j) => key[rows[j]?.[i]];
  for (let j = -1; j <= rows.length; j++) {
    for (let i = -1; i <= rows[0].length; i++) {
      const color =
        at(i, j) ?? ((at(i - 1, j) ?? at(i + 1, j) ?? at(i, j - 1) ?? at(i, j + 1)) ? C.black : undefined);
      if (color !== undefined) dot(x + i, y + j, color);
    }
  }
}
// ----- REAL PICTURES, ALREADY TURNED INTO DOTS -----
// A strip is one picture file with square pictures side by side. It loads on its own, and
// each picture is { size, dots } once it's ready. Until then it's empty, and nothing is drawn.
export function loadStrip(file, size, many) {
  const pictures = Array.from({ length: many }, () => ({ size, dots: null }));
  const image = new Image();
  image.onload = () => {
    const paper = document.createElement("canvas");
    paper.width = size * many;
    paper.height = size;
    const pen = paper.getContext("2d");
    pen.drawImage(image, 0, 0);
    pictures.forEach(
      (one, i) => (one.dots = new Uint32Array(pen.getImageData(i * size, 0, size, size).data.buffer)),
    );
  };
  image.src = file;
  return pictures;
}
export function paste(picture, x, y, isFlipped = false) {
  const { size, dots } = picture;
  if (!dots) return;
  for (let j = 0; j < size; j++)
    for (let i = 0; i < size; i++) {
      const color = dots[j * size + (isFlipped ? size - 1 - i : i)];
      if (color) dot(x + i, y + j, color);
    }
}
// A sheet is a picture file with many drawings in it, all in boxes of the same size.
// at(i) gives drawing number i, counting along each row, once the file is loaded.
export function loadSheet(file, wide, high) {
  const sheet = { wide, high, cells: [], at: (i) => sheet.cells[i] };
  const image = new Image();
  image.onload = () => {
    const paper = document.createElement("canvas");
    paper.width = image.width;
    paper.height = image.height;
    const pen = paper.getContext("2d", { willReadFrequently: true });
    pen.drawImage(image, 0, 0);
    for (let y = 0; y + high <= image.height; y += high)
      for (let x = 0; x + wide <= image.width; x += wide)
        sheet.cells.push(new Uint32Array(pen.getImageData(x, y, wide, high).data.buffer));
  };
  image.src = file;
  return sheet;
}
// Draws one of them with its feet on a spot. turns: quarter turns. flash: a color to blink in.
export function pasteCell(sheet, i, x, feet, { isFlipped = false, turns = 0, flash = 0 } = {}) {
  const dots = sheet.at(i);
  if (!dots) return;
  const { wide, high } = sheet;
  const mid = wide >> 1,
    half = high >> 1;
  for (let b = 0; b < high; b++)
    for (let a = 0; a < wide; a++) {
      const color = dots[b * wide + a];
      if (!color) continue;
      let dx = isFlipped ? mid - a : a - mid,
        dy = b - high;
      for (let t = 0; t < (turns & 3); t++) [dx, dy] = [-(dy + half), dx - half];
      dot(Math.round(x) + dx, Math.round(feet) + dy, flash && (a + b) % 2 ? flash : color);
    }
}
// Makes dots that are already there darker (part below 1).
export function dim(x, y, wide, high, part) {
  for (let j = Math.max(0, y); j < Math.min(screen.high, y + high); j++) {
    for (let i = Math.max(0, x); i < Math.min(screen.wide, x + wide); i++) {
      const at = j * screen.wide + i;
      const color = screen.dots[at];
      screen.dots[at] =
        (255 << 24) |
        ((((color >> 16) & 255) * part) << 16) |
        ((((color >> 8) & 255) * part) << 8) |
        ((color & 255) * part);
    }
  }
}

// ----- MIXING TWO COLORS with a checker pattern, like the old machines did -----
const PATTERN = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
export const isMixed = (x, y, part) => part * 16 > PATTERN[(y & 3) * 4 + (x & 3)];
// A sky that goes through a list of colors from top to bottom.
export function fadeDown(colors, top, bottom) {
  for (let y = 0; y < screen.high; y++) {
    const along = Math.max(0, Math.min(0.9999, (y - top) / (bottom - top))) * (colors.length - 1);
    const step = Math.floor(along);
    // Flat bands with a short mixed edge look cleaner than mixing all the way.
    const part = Math.max(0, Math.min(1, (along - step - 0.55) / 0.45));
    for (let x = 0; x < screen.wide; x++) dot(x, y, isMixed(x, y, part) ? colors[step + 1] : colors[step]);
  }
}
// Bumpy numbers from 0 to 1 that are always the same in the same place. For rock and clouds.
const scramble = (x, y) => {
  const n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
  return n - Math.floor(n);
};
export function bumps(x, y) {
  const i = Math.floor(x),
    j = Math.floor(y);
  const a = (x - i) ** 2 * (3 - 2 * (x - i));
  const b = (y - j) ** 2 * (3 - 2 * (y - j));
  const top = scramble(i, j) * (1 - a) + scramble(i + 1, j) * a;
  const low = scramble(i, j + 1) * (1 - a) + scramble(i + 1, j + 1) * a;
  return top * (1 - b) + low * b;
}

// =====================================================================
// LITTLE PEOPLE, 24 dots tall
// =====================================================================
// h hair  s skin  d darker skin  k black  y gold  w white  c shirt
const HEADS = {
  short: [
    "..hhhh..",
    ".hhhhhh.",
    "hhhhhhhh",
    "hhssssss",
    "hsskssks",
    "sssksskd",
    "sssssssd",
    ".sssssd.",
    "..sssd..",
  ],
  long: [
    "..hhhhh.",
    ".hhhhhhh",
    "hhhhhhhh",
    "hhhsssss",
    "hhskssks",
    "hhsksskd",
    "hhsssssd",
    "hhhsssd.",
    "hhhsssh.",
  ],
  bun: [
    "...hh...",
    "..hhhh..",
    ".hhhhhh.",
    "hhhsssss",
    "hsskssks",
    "sssksskd",
    "sssssssd",
    ".sssssd.",
    "..sssd..",
  ],
  curly: [
    ".hhhhhh.",
    "hhhhhhhh",
    "hhhhhhhh",
    "hhhsssss",
    "hhskssks",
    "hssksskd",
    "sssssssd",
    ".sssssd.",
    "..sssd..",
  ],
  cap: [
    "..cccc..",
    ".cccccc.",
    ".cccccccc",
    "hhssssss",
    "hsskssks",
    "sssksskd",
    "sssssssd",
    ".sssssd.",
    "..sssd..",
  ],
  ronald: [
    "..ssss..",
    ".syyyyyy",
    "ssykksyk",
    "ssssssss",
    "hsskssks",
    "hssksskd",
    "hhhhhhhh",
    ".hhhhhh.",
    "..hhhh..",
  ],
  helmet: [
    "..yyyy..",
    ".ywyyyy.",
    ".yyyyyy.",
    "yyyyyyyyy",
    "hsskssks",
    "sssksskd",
    "sssssssd",
    ".sssssd.",
    "..sssd..",
  ],
};
const SKINS = [
  ["sand", "tan"],
  ["cream", "sand"],
  ["tan", "bark"],
  ["bark", "soil"],
];
const HAIRS = ["coal", "bark", "gold", "orange", "steel", "soil"];
const SHIRTS = ["mint", "sky", "lilac", "rose", "orange", "lime", "fog"];
const PANTS = ["navy", "ink", "bark", "slate"];
const anyOf = (list) => list[Math.floor(Math.random() * list.length)];
export function newPerson() {
  if (Math.random() < 0.07)
    return { head: "ronald", skin: C.sand, dark: C.tan, hair: C.bark, shirt: C.plum, pants: C.coal };
  const [skin, dark] = anyOf(SKINS);
  return {
    head: anyOf(["short", "long", "bun", "curly", "cap"]),
    skin: C[skin],
    dark: C[dark],
    hair: C[anyOf(HAIRS)],
    shirt: C[anyOf(SHIRTS)],
    pants: C[anyOf(PANTS)],
  };
}

// Everybody is built on a small square first, then gets a black edge, then goes on the screen.
const SIDE = 60,
  MID = 30,
  FLOOR = 46;
const desk = new Uint32Array(SIDE * SIDE);
// pose, in dots from the feet (x to the right, y up is minus):
//   arms, legs: each is [elbow or knee, hand or foot]. lean: how far the head is moved.
//   face: a bigger head, from loadStrip().
//   turns: quarter turns. mouth: "open" or "shut". isSmall for kids.
export function drawPerson(
  x,
  feet,
  look,
  {
    arms,
    legs,
    lean = 0,
    turns = 0,
    mouth = "shut",
    isFlipped = false,
    drop = 0,
    isSmall = false,
    face = null,
  },
) {
  desk.fill(0);
  const put = (a, b, color) => {
    a = Math.round(a) + MID;
    b = Math.round(b) + FLOOR + drop;
    if (a >= 0 && b >= 0 && a < SIDE && b < SIDE) desk[b * SIDE + a] = color;
  };
  const limb = (points, color, thick, end) => {
    for (let i = 0; i < points.length - 1; i++) {
      const [ax, ay] = points[i];
      const [bx, by] = points[i + 1];
      const many = Math.ceil(Math.max(Math.abs(bx - ax), Math.abs(by - ay), 1));
      for (let k = 0; k <= many; k++)
        for (let m = 0; m < thick; m++)
          for (let n = 0; n < thick; n++)
            put(ax + ((bx - ax) * k) / many + m, ay + ((by - ay) * k) / many + n, color);
    }
    const [hx, hy] = points.at(-1);
    for (let m = 0; m < 2; m++) for (let n = 0; n < 2; n++) put(hx + m, hy + n, end);
  };
  const hip = [0, -9],
    neck = [lean, -16];
  const glove = look.gloves ?? look.skin;
  const out = isSmall ? 1 : 0;
  limb([[neck[0] - 4 + out, -15], ...arms[0]], look.shirt, 2, glove);
  legs.forEach((leg, i) => limb([[hip[0] - 2 + i * 2, hip[1]], ...leg], look.pants, 2, C.black));
  for (let row = 0; row < 8; row++) {
    const along = row / 7;
    const half = isSmall ? 2 : 3;
    for (let i = -half; i <= half; i++)
      put(
        neck[0] * (1 - along) + i,
        -16 + row,
        row > 6 ? look.pants : i === half ? (look.shade ?? look.shirt) : look.shirt,
      );
    if (look.stripe && row === 4)
      for (let i = -3; i <= 3; i++) put(neck[0] * (1 - along) + i, -16 + row, look.stripe);
  }
  const key = { h: look.hair, s: look.skin, d: look.dark, k: C.black, y: C.gold, w: C.white, c: look.shirt };
  if (!face)
    HEADS[look.head].forEach((line, j) =>
      [...line].forEach(
        (letter, i) =>
          key[letter] !== undefined && put(Math.round(neck[0] * 1.35) - 4 + i, -25 + j, key[letter]),
      ),
    );
  const mx = Math.round(neck[0] * 1.35);
  if (face) {
    const { size, dots } = face;
    if (dots)
      for (let j = 0; j < size; j++)
        for (let i = 0; i < size; i++)
          if (dots[j * size + i]) put(mx - size / 2 + 0.5 + i, j - size - 12, dots[j * size + i]);
  } else if (mouth === "open")
    for (const [a, b] of [
      [0, -19],
      [1, -19],
      [0, -18],
      [1, -18],
    ])
      put(mx + a, b, C.black);
  else if (mouth === "smile")
    for (const [a, b] of [
      [-1, -19],
      [0, -18],
      [1, -18],
      [2, -19],
    ])
      put(mx + a, b, C.black);
  else for (const a of [0, 1]) put(mx + a, -18, look.dark);
  limb([[neck[0] + 3 - out, -15], ...arms[1]], look.shirt, 2, glove);
  // The black edge: every empty dot that touches a full one.
  const at = (a, b) => (a >= 0 && b >= 0 && a < SIDE && b < SIDE ? desk[b * SIDE + a] : 0);
  for (let b = 0; b < SIDE; b++)
    for (let a = 0; a < SIDE; a++) {
      const color = at(a, b) || (at(a - 1, b) || at(a + 1, b) || at(a, b - 1) || at(a, b + 1) ? C.black : 0);
      if (!color) continue;
      let dx = (a - MID) * (isFlipped ? -1 : 1),
        dy = b - FLOOR;
      for (let i = 0; i < (turns & 3); i++) [dx, dy] = [-(dy + 12), dx - 12 + 0]; // around the belt
      dot(Math.round(x) + dx, Math.round(feet) + dy, color);
    }
}
// A picture made of letters, as an <img> a button can show.
// key says which color each letter is, by name: { k: "black", w: "white" }.
export function pictureOf(rows, key) {
  const paper = document.createElement("canvas");
  paper.width = rows[0].length;
  paper.height = rows.length;
  const pen = paper.getContext("2d");
  rows.forEach((row, y) =>
    [...row].forEach((letter, x) => {
      if (!key[letter]) return;
      pen.fillStyle = COLORS[key[letter]];
      pen.fillRect(x, y, 1, 1);
    }),
  );
  return `<img alt="" src="${paper.toDataURL()}">`;
}
// { k: "black" } turned into { k: C.black }, for sprite() and stamp().
export const paint = (key) =>
  Object.fromEntries(Object.entries(key).map(([letter, name]) => [letter, C[name]]));
