// =====================================================================
// PLACES — the six things that are falling apart
// =====================================================================
// Each place is two pictures: what is far away (place-1.png to place-6.png), and the ledge
// that goes across the top (one row each in ledges.png). Both are painted once and kept.
// When a piece breaks off, you see what is behind it.
// Things that move are drawn on top every time (moving).
// v says where things are, in dots: wide, high, ledgeY, ledgeLow, ground.
import { C, screen, dot, box, line, disc, bumps, loadSheet } from "../kit/pixels.js";

// ground: how far down the picture the ground starts. The picture is moved so that fits the game.
export const PLACES = [
  { name: "The Gold Cliff", ground: 0.902, moving: twinkle },
  { name: "The Clock Tower", ground: 0.922, moving: moveClock },
  { name: "The Dam", ground: 0.913, moving: moveWater },
  { name: "The Long Bridge", ground: 0.893, moving: moveRiver },
  { name: "The Old Mine", ground: 0.85, moving: moveLamps, isDark: true },
  { name: "The Space Station", ground: 0.87, moving: twinkle },
];
const WIDE = 330,
  HIGH = 220,
  LEDGE_WIDE = 384;
PLACES.forEach((place, i) => {
  place.number = i;
  place.picture = loadSheet(`place-${i + 1}.png`, WIDE, HIGH);
});
const ledges = loadSheet("ledges.png", LEDGE_WIDE, 34);
export const isReady = (place) => place.picture.at(0) && ledges.at(0);
// Past its edge, a picture goes on backwards, like in a mirror.
const mirror = (n, size) => {
  const at = ((n % (size * 2)) + size * 2) % (size * 2);
  return at < size ? at : size * 2 - 1 - at;
};
// From a spot in the picture (0 to 1) to a spot on the screen.
const onScreen = (place, v, x, y) => [
  Math.round(v.wide / 2 + (x - 0.5) * WIDE),
  Math.round(v.ground + (y - place.ground) * HIGH),
];
export function paintFar(place, v) {
  const dots = place.picture.at(0);
  const top = v.ground - Math.round(place.ground * HIGH);
  const left = Math.round(v.wide / 2 - WIDE / 2);
  for (let y = 0; y < v.high; y++) {
    const row = y < top && !place.isDark ? 0 : mirror(y - top, HIGH); // the sky just goes on up
    for (let x = 0; x < v.wide; x++) dot(x, y, dots[row * WIDE + mirror(x - left, WIDE)]);
  }
}
export function paintLedge(place, v) {
  const dots = ledges.at(place.number);
  for (let y = 0; y < ledges.high; y++)
    for (let x = 0; x < v.wide; x++) {
      const color = dots[y * LEDGE_WIDE + mirror(x, LEDGE_WIDE)];
      if (color) dot(x, v.ledgeY + y, color);
    }
}

// =====================================================================
// WHAT MOVES IN EACH PLACE
// =====================================================================
function twinkle(v, time) {
  for (let i = 0; i < 14; i++) {
    if (Math.sin(time * 2 + i * 2.1) < 0.8) continue;
    const x = Math.floor(bumps(i * 7.3, 1) * 997) % v.wide,
      y = Math.floor(bumps(i * 3.1, 9) * 991) % Math.max(1, v.ledgeY);
    for (const [a, b] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]]) dot(x + a, y + b, a || b ? C.steel : C.white);
  }
}
export const clockSpin = { extra: 0 };
function moveClock(v, time) {
  const [x, y] = onScreen(PLACES[1], v, 0.5, 0.401);
  const turn = time * 0.25 + clockSpin.extra;
  disc(x, y, 8, C.cream);
  for (let i = 0; i < 12; i++) dot(Math.round(x + Math.cos(i * 0.5236) * 8), Math.round(y + Math.sin(i * 0.5236) * 8), C.coal);
  line(x, y, x + Math.cos(turn) * 7, y + Math.sin(turn) * 7, C.coal);
  line(x, y, x + Math.cos(turn / 12) * 4, y + Math.sin(turn / 12) * 4, C.brick);
}
function moveWater(v, time) {
  for (const spot of [0.292, 0.5, 0.702]) {
    const [x, y] = onScreen(PLACES[2], v, spot, 0.48);
    const [, low] = onScreen(PLACES[2], v, spot, 0.77);
    for (let i = 0; i < 16; i++) {
      const fell = (bumps(i * 5.1, spot * 9) + time * (0.9 + (i % 3) * 0.2)) % 1;
      box(x - 7 + ((i * 5) % 15), y + Math.round(fell * (low - y)), 1, 5, i % 3 ? C.white : C.ice);
    }
  }
}
function moveRiver(v, time) {
  const [, top] = onScreen(PLACES[3], v, 0, 0.76);
  for (let i = 0; i < 20; i++) {
    const x = (i * 29 + Math.floor(time * (3 + (i % 3)))) % v.wide;
    box(x, top + ((i * 5) % Math.max(4, v.ground - top - 3)), 3 + (i % 4), 1, i % 3 ? C.plum : C.gold);
  }
}
export const lamps = (v) => [0.22, 0.78].map((x) => [Math.round(v.wide * x), v.ledgeLow + 18]);
function moveLamps(v, time) {
  for (const [x, y] of lamps(v)) {
    line(x, v.ledgeLow + 2, x, y - 4, C.steel);
    box(x - 3, y - 5, 7, 10, C.black);
    box(x - 2, y - 4, 5, 8, C.bark);
    box(x - 1, y - 2, 3, 5, Math.sin(time * 13 + x) > 0.5 ? C.cream : C.gold);
  }
}
