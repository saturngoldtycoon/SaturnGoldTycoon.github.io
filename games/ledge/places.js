// =====================================================================
// PLACES — the six things that are falling apart, dot by dot
// =====================================================================
// Each place has two paintings: what is far away (paint), and the ledge that
// goes across the top (ledge). Both are painted once and kept. When a piece
// breaks off, you see what is behind it.
// Things that move are drawn on top every time (moving).
// v says where things are, in dots: wide, high, ledgeY, ledgeLow, ground.
import { C, screen, dot, box, line, disc, fadeDown, isMixed, bumps } from "../kit/pixels.js";

export const PLACES = [
  { name: "The Gold Cliff", paint: paintDusk, ledge: cliffLedge, moving: twinkle },
  { name: "The Clock Tower", paint: paintTown, ledge: brickLedge, moving: moveClock },
  { name: "The Dam", paint: paintDam, ledge: damLedge, moving: moveWater },
  { name: "The Long Bridge", paint: paintRiver, ledge: bridgeLedge, moving: moveRiver },
  { name: "The Old Mine", paint: paintCave, ledge: mineLedge, moving: moveLamps, isDark: true },
  { name: "The Space Station", paint: paintSpace, ledge: stationLedge, moving: twinkle },
];

// =====================================================================
// PIECES THEY SHARE
// =====================================================================
let stars = [];
function paintStars(many, from, to) {
  stars = Array.from({ length: many }, (_, i) => [
    Math.floor(bumps(i * 7.3, 1) * 997) % screen.wide,
    from + (Math.floor(bumps(i * 3.1, 9) * 991) % (to - from)),
    i,
  ]);
  for (const [x, y, i] of stars) dot(x, y, i % 4 ? C.steel : C.white);
}
function twinkle(v, time) {
  for (const [x, y, i] of stars) {
    const isBright = i % 5 === 0 && y > v.ledgeLow + 4 && Math.sin(time * 3 + i) > 0.75;
    if (!isBright) continue;
    dot(x, y, C.white);
    if (i % 10 === 0)
      for (const [a, b] of [
        [1, 0],
        [-1, 0],
        [0, 1],
        [0, -1],
      ])
        dot(x + a, y + b, C.steel);
  }
}
function paintHills(base, bump, size, color, light, seed) {
  const topAt = (x) =>
    Math.round(base - bumps(x / size + seed, seed) * bump - bumps((x / size) * 4 + seed, seed) * bump * 0.25);
  for (let x = 0; x < screen.wide; x++) {
    box(x, topAt(x), 1, screen.high - topAt(x), color);
    if (topAt(x + 1) <= topAt(x)) box(x, topAt(x), 1, 2, light); // the side that faces the light
  }
}
function paintGround(v, top, color, speck) {
  box(0, v.ground, v.wide, v.high - v.ground, color);
  for (let x = 0; x < v.wide; x++) {
    if (bumps(x / 2, 3) > 0.35) dot(x, v.ground, top);
    if (bumps(x / 3, 8) > 0.5) dot(x, v.ground + 1, top);
    dot((x * 37) % v.wide, v.ground + 4 + ((x * 53) % Math.max(1, v.high - v.ground - 4)), speck);
  }
}
// How far down the ledge goes at each dot. Bumpy underneath, like it broke.
const roughUnder = (v, x, bump) =>
  Math.round(v.ledgeLow - bump + bumps(x / 7, 5) * bump + bumps(x / 2.3, 8) * bump * 0.5);
function rockLedge(v, colors) {
  for (let x = 0; x < v.wide; x++) {
    const low = roughUnder(v, x, 9);
    for (let y = v.ledgeY; y <= low; y++) {
      const fromLow = low - y;
      const chunk = bumps(x / 9 + Math.floor(y / 9) * 3.7, y / 6);
      const shade =
        chunk * 0.6 +
        bumps(x / 2.6, y / 2.2) * 0.3 +
        Math.min(0.35, fromLow / 40) -
        (bumps(x / 9, y / 11) > 0.72 ? 0.3 : 0);
      dot(x, y, fromLow === 0 ? C.black : colors[Math.max(0, Math.min(3, Math.floor(shade * 4)))]);
    }
  }
}
function ledgeTop(v, color, under) {
  box(0, v.ledgeY, v.wide, 2, color);
  box(0, v.ledgeY + 2, v.wide, 1, under);
}

// =====================================================================
// 1. THE GOLD CLIFF
// =====================================================================
function paintDusk(v) {
  fadeDown([C.night, C.dusk, C.plum, C.wine, C.brick, C.orange], v.ledgeY, v.ground);
  paintStars(46, 0, Math.round(v.high * 0.5));
  const x = Math.round(v.wide * 0.78),
    y = v.ledgeLow + 22;
  disc(x, y, 11, C.cream);
  for (let j = -11; j <= 11; j++) {
    for (let i = -11; i <= 11; i++) {
      const shade = i + j * 0.6;
      if (i * i + j * j < 128 && shade > 4 && (shade > 8 || isMixed(x + i, y + j, 0.5)))
        dot(x + i, y + j, C.lemon);
    }
  }
  for (const [a, b, size] of [
    [-4, -3, 2],
    [3, 3, 1],
    [-2, 5, 1],
  ])
    disc(x + a, y + b, size, C.lemon);
  paintHills(v.ground - 8, 26, 34, C.wine, C.brick, 2);
  paintHills(v.ground - 2, 18, 22, C.plum, C.wine, 7);
  paintGround(v, C.soil, C.coal, C.soil);
}
function cliffLedge(v) {
  rockLedge(v, [C.coal, C.soil, C.bark, C.tan]);
  // One long seam of gold, up and down through the rock.
  let before = null;
  for (let x = -4; x < v.wide + 12; x += 9) {
    const here = [x, Math.round(v.ledgeY + 8 + bumps(x / 9, 2) * (v.ledgeLow - v.ledgeY - 18))];
    if (before && Math.floor(x / 9) % 6 !== 0) {
      line(before[0], before[1] + 1, here[0], here[1] + 1, C.orange, 2);
      line(...before, ...here, C.gold);
      dot(...here, C.lemon);
    }
    before = here;
  }
  ledgeTop(v, C.sand, C.tan);
}

// =====================================================================
// 2. THE CLOCK TOWER
// =====================================================================
const clock = { x: 0, y: 0, size: 10 };
export const clockSpin = { extra: 0 };
function paintTown(v) {
  fadeDown([C.navy, C.ink, C.sky, C.ice, C.cream], v.ledgeY - 10, v.ground);
  for (const [a, b, long] of [
    [0.2, 0.3, 26],
    [0.84, 0.38, 20],
    [0.16, 0.56, 24],
  ])
    paintCloud(Math.round(v.wide * a), Math.round(v.high * b), long);
  // The tower, far away.
  clock.x = Math.round(v.wide * 0.5);
  const top = Math.round(v.ledgeLow + (v.ground - v.ledgeLow) * 0.2);
  clock.y = top + 18;
  box(clock.x - 15, top, 31, v.ground - top, C.tan);
  box(clock.x + 9, top, 7, v.ground - top, C.bark);
  box(clock.x - 17, top, 35, 3, C.sand);
  for (let i = 0; i < 12; i++) box(clock.x - 12 + i, top - i - 1, 25 - i * 2, 1, C.brick);
  for (let y = top + 36; y < v.ground - 8; y += 14)
    for (const x of [-9, 3]) box(clock.x + x, y, 5, 8, (y + x) % 4 ? C.navy : C.gold);
  disc(clock.x, clock.y, clock.size + 1, C.coal);
  disc(clock.x, clock.y, clock.size - 1, C.cream);
  for (let i = 0; i < 12; i++)
    dot(
      Math.round(clock.x + Math.cos(i * 0.5236) * 8),
      Math.round(clock.y + Math.sin(i * 0.5236) * 8),
      C.coal,
    );
  for (let x = 0; x < v.wide; x += 13) {
    // the roofs of the town
    const tall = 12 + ((x * 7) % 15);
    box(x, v.ground - tall, 12, tall, C.slate);
    for (let i = 0; i < 6; i++) box(x + i, v.ground - tall - i, 12 - i * 2, 1, C.brick);
    for (let y = v.ground - tall + 4; y < v.ground - 3; y += 6)
      for (const k of [2, 7]) box(x + k, y, 2, 3, (x + y + k) % 3 ? C.gold : C.navy);
  }
  paintGround(v, C.fog, C.slate, C.ink);
}
function paintCloud(x, y, long) {
  for (let i = 0; i < long; i++) {
    const tall = Math.round(5 * Math.sin((i / long) * Math.PI) + bumps(i / 4, y) * 3);
    box(Math.round(x + i - long / 2), y - tall, 1, tall + 2, C.white);
    dot(Math.round(x + i - long / 2), y + 2, C.fog);
  }
}
function moveClock(v, time) {
  const turn = time * 0.25 + clockSpin.extra;
  line(clock.x, clock.y, clock.x + Math.cos(turn) * 7, clock.y + Math.sin(turn) * 7, C.coal);
  line(clock.x, clock.y, clock.x + Math.cos(turn / 12) * 4, clock.y + Math.sin(turn / 12) * 4, C.brick);
}
function brickLedge(v) {
  for (let x = 0; x < v.wide; x++) {
    const low = v.ledgeLow - 8 + Math.round(Math.sin(((x % 26) / 26) * Math.PI) * -6) + 6; // arches underneath
    for (let y = v.ledgeY; y <= low; y++) {
      const row = Math.floor((y - v.ledgeY) / 5);
      const along = x + (row % 2) * 5;
      const isGap = (y - v.ledgeY) % 5 === 4 || along % 10 === 9;
      dot(
        x,
        y,
        y === low
          ? C.black
          : isGap
            ? C.soil
            : bumps(Math.floor(along / 10) * 3.3, row * 2.1) > 0.55
              ? C.tan
              : C.bark,
      );
    }
  }
  ledgeTop(v, C.cream, C.sand);
  for (let x = 2; x < v.wide; x += 6) box(x, v.ledgeY + 3, 3, 3, C.sand);
}

// =====================================================================
// 3. THE DAM
// =====================================================================
const pipes = (v) =>
  [0.14, 0.5, 0.86].map((x, i) => [Math.round(v.wide * x), v.ledgeLow + 14 + (i % 2) * 22]);
function paintDam(v) {
  fadeDown([C.sea, C.teal, C.mint, C.lime], 0, v.ledgeLow + 20);
  for (let y = v.ledgeY; y < v.ground; y++) {
    for (let x = 0; x < v.wide; x++) {
      // the wall goes all the way across
      const isLine = (y - v.ledgeY) % 19 === 18 || x % 27 === 26;
      const wet = bumps(x / 3, 2);
      const isWet = wet > 0.6 && wet * 110 > (y - v.ledgeY) % 76;
      const deep = (y - v.ledgeY) / (v.ground - v.ledgeY);
      const plain = isMixed(x, y, Math.max(0, deep * 1.4 - 0.3)) ? C.steel : C.fog;
      dot(x, y, isLine ? C.slate : isWet ? (plain === C.fog ? C.steel : C.slate) : plain);
    }
  }
  for (const [x, y] of pipes(v)) {
    disc(x, y, 7, C.slate);
    disc(x, y, 5, C.navy);
  }
  box(0, v.ground - 7, v.wide, 7, C.sky);
  for (let x = 0; x < v.wide; x += 7) box(x + (x % 3), v.ground - 7, 4, 1, C.ice);
  paintGround(v, C.mint, C.leaf, C.sea);
}
function moveWater(v, time) {
  for (const [x, y] of pipes(v)) {
    for (let j = 0; j < v.ground - 5 - y; j++) {
      for (let i = -3; i <= 3; i++)
        dot(
          x + i,
          y + 2 + j,
          (((j - Math.floor(time * 44) + i * 3) % 7) + 7) % 7 === 0 ? C.white : i % 2 ? C.ice : C.sky,
        );
    }
    for (let i = 0; i < 5; i++)
      box(
        x - 7 + ((i * 7 + Math.floor(time * 12)) % 15),
        v.ground - 8 - ((i * 5 + Math.floor(time * 9)) % 4),
        2,
        1,
        C.white,
      );
  }
}
function damLedge(v) {
  box(0, v.ledgeY, v.wide, v.ledgeLow - v.ledgeY - 6, C.fog);
  for (let x = 0; x < v.wide; x++) {
    const low = v.ledgeLow - 6 + (x % 18 < 9 ? 5 : 0);
    box(x, v.ledgeLow - 7, 1, low - v.ledgeLow + 7, C.steel);
    dot(x, low, C.black);
    if (x % 18 === 0) box(x, v.ledgeY + 3, 1, v.ledgeLow - v.ledgeY - 9, C.steel);
  }
  ledgeTop(v, C.white, C.slate);
}

// =====================================================================
// 4. THE LONG BRIDGE
// =====================================================================
function paintRiver(v) {
  fadeDown([C.dusk, C.plum, C.wine, C.rose, C.sand, C.cream], v.ledgeY - 10, v.ground - 16);
  disc(Math.round(v.wide * 0.5), v.ground - 22, 14, C.lemon);
  paintHills(v.ground - 16, 14, 30, C.wine, C.brick, 5);
  box(0, v.ground - 16, v.wide, 16, C.plum);
  for (const x of [Math.round(v.wide * 0.1), Math.round(v.wide * 0.9)]) {
    const top = v.ledgeY - 36;
    box(x - 4, top, 9, v.ground - top - 4, C.brick);
    box(x - 4, top, 2, v.ground - top - 4, C.orange);
    box(x + 4, top, 1, v.ground - top - 4, C.wine);
    for (let y = top + 6; y < v.ground - 8; y += 9) box(x - 1, y, 3, 4, C.wine);
  }
  // The cable hangs between the towers, with thin ones down to the road.
  for (let x = 0; x < v.wide; x++) {
    const along = (x / v.wide - 0.5) / 0.4;
    const y = Math.round(v.ledgeY - 34 * Math.min(1, along * along));
    if (Math.abs(along) <= 1 || y > v.ledgeY - 40) {
      const high = Math.abs(along) <= 1 ? y : Math.round(v.ledgeY - 34 + (Math.abs(along) - 1) * 90);
      if (high > v.ledgeY) continue;
      dot(x, high, C.orange);
      dot(x, high + 1, C.brick);
      if (x % 7 === 0) box(x, high, 1, v.ledgeY - high, C.brick);
    }
  }
  paintGround(v, C.tan, C.soil, C.coal);
}
function moveRiver(v, time) {
  for (let i = 0; i < 26; i++) {
    const x = (i * 29 + Math.floor(time * (3 + (i % 3)))) % v.wide;
    box(x, v.ground - 14 + ((i * 5) % 13), 3 + (i % 4), 1, i % 3 ? C.wine : C.rose);
  }
}
function bridgeLedge(v) {
  const deep = v.ledgeLow - v.ledgeY - 6;
  box(0, v.ledgeY, v.wide, 6, C.slate);
  box(0, v.ledgeY + deep - 3, v.wide, 3, C.brick);
  box(0, v.ledgeY + deep, v.wide, 1, C.black);
  for (let x = 0; x < v.wide; x += 14) {
    // steel crosses
    line(x, v.ledgeY + 6, x + 14, v.ledgeY + deep - 3, C.brick, 2);
    line(x + 14, v.ledgeY + 6, x, v.ledgeY + deep - 3, C.orange, 2);
  }
  ledgeTop(v, C.fog, C.steel);
}

// =====================================================================
// 5. THE OLD MINE
// =====================================================================
export const lamps = (v) => [0.22, 0.78].map((x) => [Math.round(v.wide * x), v.ledgeLow + 16]);
function paintCave(v) {
  box(0, 0, v.wide, v.high, C.coal);
  for (let y = 0; y < v.ground; y++)
    for (let x = 0; x < v.wide; x++)
      if (bumps(x / 8, y / 6) > 0.64) dot(x, y, isMixed(x, y, 0.5) ? C.soil : C.coal);
  for (const [a, b] of [
    [0.1, 0.4],
    [0.35, 0.55],
    [0.68, 0.42],
    [0.9, 0.62],
    [0.5, 0.7],
  ]) {
    const x = Math.round(v.wide * a),
      y = Math.round(v.high * b);
    disc(x, y, 2, C.orange);
    disc(x, y, 1, C.gold);
    dot(x, y - 1, C.cream);
  }
  for (const a of [0.06, 0.94]) {
    const x = Math.round(v.wide * a) - 3;
    box(x, v.ledgeY, 7, v.ground - v.ledgeY, C.soil);
    box(x, v.ledgeY, 2, v.ground - v.ledgeY, C.bark);
    for (let y = v.ledgeY; y < v.ground; y += 7) dot(x + 4, y, C.coal);
  }
  paintGround(v, C.soil, C.black, C.coal);
}
function moveLamps(v, time) {
  for (const [x, y] of lamps(v)) {
    line(x, v.ledgeLow - 4, x, y - 4, C.steel);
    box(x - 2, y - 4, 5, 8, C.slate);
    box(x - 1, y - 2, 3, 4, Math.sin(time * 13 + x) > 0.5 ? C.cream : C.gold);
  }
}
function mineLedge(v) {
  const deep = v.ledgeLow - v.ledgeY - 8;
  box(0, v.ledgeY + 2, v.wide, 5, C.bark);
  box(0, v.ledgeY + deep - 4, v.wide, 4, C.bark);
  box(0, v.ledgeY + deep, v.wide, 1, C.black);
  for (let x = 0; x < v.wide; x += 20) {
    box(x, v.ledgeY + 6, 3, deep - 9, C.soil);
    line(x + 3, v.ledgeY + deep - 5, x + 19, v.ledgeY + 7, C.soil, 2);
  }
  for (let x = 1; x < v.wide; x += 7) box(x, v.ledgeY + 2, 4, 2, C.tan);
  box(0, v.ledgeY, v.wide, 1, C.fog);
  box(0, v.ledgeY + 1, v.wide, 1, C.steel);
}

// =====================================================================
// 6. THE SPACE STATION
// =====================================================================
function paintSpace(v) {
  fadeDown([C.black, C.black, C.night, C.navy], 0, v.ground);
  paintStars(100, 0, v.ground - 8);
  paintRinged(
    Math.round(v.wide * 0.6),
    Math.round(v.ledgeLow + (v.ground - v.ledgeLow) * 0.36),
    Math.round(Math.min(v.wide, v.high) * 0.17),
  );
  box(0, v.ground, v.wide, v.high - v.ground, C.ink);
  box(0, v.ground, v.wide, 2, C.fog);
  for (let x = 0; x < v.wide; x += 12) {
    box(x, v.ground + 2, 1, v.high, C.navy);
    box(x + 4, v.ground + 5, 4, 2, x % 24 ? C.gold : C.black);
  }
}
function paintRinged(x, y, size) {
  const ring = (isFront) => {
    for (let a = 0; a < 6.283; a += 0.004) {
      if (Math.sin(a) > 0 !== isFront) continue;
      for (let r = 1.35; r < 2.15; r += 0.5 / size) {
        if (r > 1.72 && r < 1.8) continue;
        const i = Math.cos(a) * size * r,
          j = Math.sin(a) * size * r * 0.26;
        dot(
          Math.round(x + i - j * 0.3),
          Math.round(y + j - i * 0.3),
          r < 1.5 ? C.bark : r < 1.72 ? C.sand : C.tan,
        );
      }
    }
  };
  ring(false);
  const bands = [C.sand, C.cream, C.sand, C.tan, C.sand, C.lemon];
  for (let j = -size; j <= size; j++) {
    for (let i = -size; i <= size; i++) {
      if (i * i + j * j > size * size) continue;
      const band = bands[Math.abs(Math.floor((j + i * 0.3) / (size * 0.19)) % 6)];
      const dark = (i * 0.75 + j * 0.5) / size + 0.02;
      dot(
        x + i,
        y + j,
        dark > 0.62 ? C.soil : dark > 0.34 && isMixed(x + i, y + j, (dark - 0.2) * 1.8) ? C.bark : band,
      );
    }
  }
  ring(true);
}
function stationLedge(v) {
  const deep = v.ledgeLow - v.ledgeY - 5;
  box(0, v.ledgeY, v.wide, deep, C.fog);
  box(0, v.ledgeY + deep - 5, v.wide, 5, C.steel);
  box(0, v.ledgeY + deep, v.wide, 1, C.black);
  for (let x = 4; x < v.wide; x += 15) {
    box(x, v.ledgeY + 6, 8, 8, C.slate);
    box(x + 1, v.ledgeY + 7, 6, 6, x % 4 ? C.sky : C.gold);
    box(x + 2, v.ledgeY + 8, 2, 2, C.white);
    box(x + 11, v.ledgeY + 3, 1, deep - 4, C.steel);
  }
  ledgeTop(v, C.white, C.steel);
}
