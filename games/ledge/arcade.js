// =====================================================================
// ARCADE — how the game looks on an old arcade machine
// =====================================================================
// It gets everything it needs from game.js in one package, called now.
import { clamp, mix, between } from "../kit/kit.js";
import { C, screen, showScreen, dot, box, line, disc, bumps, paste, loadSheet, pasteCell } from "../kit/pixels.js";
import { lamps, isReady, paintFar, paintLedge } from "./places.js";
import { face } from "../kit/faces.js";
import { POWERS } from "./powers.js";

let painted = null; // the two paintings of this place, kept until something changes
let now, time;

function paintPlace(place, v) {
  const size = [screen.wide, screen.high, v.ledgeY, v.ground].join();
  if (painted?.place === place && painted.size === size) return true;
  if (!isReady(place)) return false;
  paintFar(place, v);
  const behind = screen.dots.slice();
  paintLedge(place, v);
  painted = { place, size, behind, whole: screen.dots.slice() };
  return true;
}

export function drawArcade(pen, everything) {
  now = everything;
  time = performance.now() / 1000;
  const { v, X, place, isOn } = now;
  if (!paintPlace(place, v)) return showScreen(pen); // the pictures are still loading
  screen.dots.set(painted.whole);
  if (!isOn) {
    place.moving(v, time);
    return showScreen(pen);
  }
  for (const hole of now.holes) openHole(v, Math.round(X(hole.x)), hole.half);
  place.moving(v, time);
  if (Math.abs(now.wind.now) > 0.015) drawWind(v);
  for (const one of now.people) drawSpot(v, one);
  now.rescuers.forEach((one, i) => drawRescuer(v, one, i));
  drawHelp(v);
  drawBlanket(v, inBlanket(now.people));
  for (const one of now.people) drawFaller(v, one);
  for (const rock of now.rocks) if (rock.warn <= 0) drawRock(Math.round(rock.x), Math.round(rock.y));
  for (const drop of now.drops) if (drop.isOut && !drop.isDone) drawDrop(v, drop);
  for (const grain of now.dust) {
    const size = grain.left > 0.35 ? 2 : 1;
    box(Math.round(grain.x), Math.round(grain.y), size, size, grain.color);
  }
  if (place.isDark) makeDark(v);
  if (now.powers.gamer) makeBlue();
  drawPowers(v);
  const words = now.notes.map((note) => ({
    text: note.text,
    color: note.color === "gold" ? "white" : note.color, // gold disappears in front of a sunset
    x: clamp(X(note.x), note.text.length * 4, screen.wide - note.text.length * 4),
    y: v.blanketY - 42 - note.row * 17 - note.time * 12,
  }));
  const jolt = () => (now.shake > 0 ? Math.round(between(-1, 1)) * screen.zoom : 0);
  pen.save();
  pen.translate(jolt(), jolt());
  showScreen(pen, words, '16px "Jersey 10"', true);
  pen.restore();
}
// Everybody who is in the blanket right now. It can be two.
export const inBlanket = (people) =>
  people.filter((one) => one.doing === "land" || (one.doing === "off" && one.time < 0.35));
// How low the blanket hangs at one place along it. 0 is where they hold it, 1 is the ground.
export function blanketLow(along, sag, landed) {
  const empty = 4 * along * (1 - along) * sag;
  const pulled = landed.map(
    ({ along: spot, depth }) => depth * (along < spot ? along / spot : (1 - along) / (1 - spot)),
  );
  return Math.max(empty, ...pulled);
}

// Where a piece broke off, you see what is behind the ledge.
function openHole(v, x, half) {
  for (let y = v.ledgeY; y <= v.ledgeLow + 6; y++) {
    const torn = half + ((y * 7) % 5 < 2 ? 1 : 0);
    for (let i = -torn; i <= torn; i++) {
      if (x + i < 0 || x + i >= screen.wide) continue;
      const at = y * screen.wide + x + i;
      const isLedge = painted.behind[at] !== painted.whole[at];
      screen.dots[at] = Math.abs(i) === torn && isLedge ? C.black : painted.behind[at];
    }
  }
}

// Where somebody will come down. Simple shows it early, Normal late, Genius never.
function drawSpot(v, one) {
  if (one.doing !== "fall" || one.fallFor - one.time > now.showsSpot) return;
  const near = clamp(one.time / one.fallFor);
  const half = Math.round(mix(9, 3, near));
  const x = Math.round(now.X(one.spot));
  const color = Math.floor(now.clock * 8) % 2 ? C.lemon : C.red;
  for (const side of [-1, 1]) {
    box(x + side * half - (side > 0 ? 2 : 0), v.ground + 4, 3, 1, color);
    box(x + side * half, v.ground + 2, 1, 5, color);
  }
  dot(x, v.ground + 4, color);
}

// ----- THE TWO RESCUERS AND THE BLANKET -----
// people.png: eight drawings of Ronald, then four each of Dusty, Cody, Harrison and Curia.
const people = loadSheet("people.png", 48, 46);
const flyer = loadSheet("flying-dusty.png", 40, 38);
const RESCUE = { ready: 0, run: 1, pull: 2, dizzy: 3 };
const RONALD = { walk: 4, fall: 5, sit: 6, run: 7, dizzy: 3 };
const CREW = Object.fromEntries(
  ["dusty", "cody", "harrison", "curia"].map((name, i) => [
    name,
    { walk: 8 + i * 4, run: 8 + i * 4, fall: 9 + i * 4, sit: 10 + i * 4, dizzy: 11 + i * 4 },
  ]),
);
function drawRescuer(v, one, i) {
  const side = i ? -1 : 1; // which way he faces
  const isRunning = Math.abs(one.speed) > 0.03;
  const step = Math.floor(time * 9 + i) % 2;
  const pose =
    now.numb > 0 ? "dizzy" : isRunning && step ? "run" : now.tight > 0.8 ? "pull" : "ready";
  const x = Math.round(now.X(one.x)) - side * 13; // his hands are on the blanket
  pasteCell(people, RESCUE[pose], x, v.ground + 1 - (isRunning ? step : 0), { isFlipped: i === 1 });
  if (now.powers.helmet) {
    const top = v.ground - 45;
    box(x - 11, top + 7, 23, 3, C.black);
    box(x - 10, top + 7, 21, 2, C.gold);
    for (let k = 0; k < 7; k++)
      box(x - 3 - k, top + k, 7 + k * 2, 1, k === 0 ? C.black : k < 3 ? C.cream : C.lemon);
  }
}
// Red and white stripes. They go closer together as it gets loose.
function drawBlanket(v, landed) {
  const a = Math.round(now.X(now.rescuers[0].x));
  const b = Math.round(now.X(now.rescuers[1].x));
  for (let x = a; x <= b; x++) {
    const along = (x - a) / (b - a);
    const y = Math.round(v.blanketY + blanketLow(along, now.sag, landed) * (v.ground - v.blanketY));
    const isRed = Math.floor(along * 8) % 2 === 0;
    const soft = now.powers.feather; // it turns blue and fluffy
    box(x, y - 1, 1, 6, C.black);
    box(x, y - (soft ? 1 + (x % 3) : 0), 1, soft ? 5 : 4, isRed ? (soft ? C.sky : C.red) : C.white);
    box(x, y + 3, 1, 1, isRed ? C.brick : C.fog);
    if (now.tight > 0.85 && Math.floor(time * 12 + x) % 9 === 0) dot(x, y - 3, C.white); // it hums
  }
}

// ----- PEOPLE -----
function poseOf(one) {
  const { v } = now;
  const deep = v.ground - v.blanketY;
  const step = Math.floor(time * 7 + one.name) % 2;
  const walking = step ? "run" : "walk";
  switch (one.doing) {
    case "walk":
      return { feet: v.ledgeY + 1 - step - now.hopOver(one), pose: walking };
    case "uhoh":
      return { feet: v.ledgeY + 1 + Math.round(Math.random()), pose: "fall" };
    case "fall":
      return { feet: mix(v.ledgeY, v.blanketY, one.fell) + 4, pose: "fall" };
    case "off":
      return {
        feet: v.blanketY + deep * one.depth + 1 - step,
        pose: one.depth >= 0.95 ? walking : "sit",
      };
    case "dizzy":
      return { feet: v.ground + 1, pose: one.time < 2.4 ? "dizzy" : walking };
    case "carried":
      return { feet: v.ground - 6 - one.time * 95, pose: "sit" };
    default: // in the blanket, or thrown off it
      return {
        feet: v.blanketY + deep * one.depth + 4,
        pose: one.doing === "flung" ? "fall" : "sit",
        turns: one.doing === "flung" ? Math.floor(one.time * 9) : 0,
      };
  }
}
function drawFaller(v, one) {
  const { feet, pose, turns } = poseOf(one);
  const x = now.X(one.x);
  const isFlipped = ["off", "dizzy", "carried"].includes(one.doing) ? one.runs < 0 : one.isFromRight;
  // The small ones are the dogs, and every so often it's Curia Charm.
  const who =
    one.kind === "kid"
      ? CREW[["dusty", "cody", "harrison"][one.name % 3]]
      : one.name % 6 === 4
        ? CREW.curia
        : RONALD;
  const number = who === RONALD && pose === "dizzy" ? 6 : who[pose];
  pasteCell(people, number, x, feet, { isFlipped, turns });
  if (one.doing === "carried") drawFlyingDusty(x, feet - 46, one.runs < 0);
  if (one.kind === "gold") drawSack(Math.round(x) + (isFlipped ? -13 : 13), Math.round(feet) - 9);
  if (one.doing !== "dizzy" || one.time > 1.8) return;
  // Stars go around their head.
  const t = time * 10 + one.name * 3;
  for (let i = 0; i < 3; i++) {
    const turn = t * 0.6 + i * 2.1;
    box(Math.round(x + Math.cos(turn) * 12), Math.round(feet - 38 + Math.sin(turn) * 3), 2, 2, C.lemon);
  }
}
function drawSack(x, y) {
  disc(x, y, 5, C.black);
  disc(x, y, 4, C.tan);
  disc(x - 1, y - 1, 2, C.sand);
  box(x - 2, y - 7, 5, 3, C.black);
  box(x - 1, y - 7, 3, 2, C.gold);
  dot(x, y - 7, C.cream);
}
function drawRock(x, y) {
  disc(x, y, 5, C.black);
  disc(x, y, 4, C.soil);
  disc(x + 1, y - 1, 2, C.bark);
  dot(x + 2, y - 2, C.tan);
}

// ----- POWER-UPS: one of the crew in a little basket -----
const ICON_COLORS = { k: C.black, r: C.red, w: C.white, b: C.bark, c: C.ice, s: C.sky, y: C.gold };
function drawCrate(kind, x, y) {
  box(x - 13, y - 12, 26, 25, C.black);
  box(x - 12, y - 11, 24, 23, C.lemon);
  box(x - 11, y - 10, 22, 21, C.dusk);
  const { icon } = POWERS[kind];
  if (!icon) return paste(face(kind), x - 11, y - 11);
  box(x - 11, y - 10, 22, 21, C.cream);
  // The little pictures are drawn twice as big.
  icon.forEach((row, j) =>
    [...row].forEach(
      (letter, i) => ICON_COLORS[letter] && box(x - 11 + i * 2, y - 9 + j * 2, 2, 2, ICON_COLORS[letter]),
    ),
  );
}
function drawDrop(v, drop) {
  const x = Math.round(now.X(drop.x));
  const y = Math.round(mix(v.ledgeLow - 4, v.blanketY, drop.fell));
  if (drop.fell > 1.06 && Math.floor(time * 10) % 2) return; // you missed it: it blinks and it's gone
  for (let i = -15; i <= 15; i++) {
    const high = Math.round(Math.sqrt(225 - i * i) * 0.7);
    box(x + i, y - 34 - high, 1, high + 1, C.black);
    if (high > 1) box(x + i, y - 33 - high, 1, high - 1, Math.floor((i + 15) / 6) % 2 ? C.white : C.red);
  }
  line(x - 14, y - 34, x - 11, y - 24, C.white);
  line(x + 14, y - 34, x + 11, y - 24, C.white);
  drawCrate(drop.kind, x, y - 12);
}
// Who is helping, in the corner, with the time they have left.
function drawPowers(v) {
  Object.entries(now.powers).forEach(([kind, left], i) => {
    const x = 17 + i * 30;
    const y = v.wide > v.high ? 34 : 40;
    drawCrate(kind, x, y);
    box(x - 13, y + 14, 26, 4, C.black);
    const color = left < 3 && Math.floor(time * 6) % 2 ? C.red : C.lime;
    box(x - 12, y + 15, Math.ceil((24 * left) / POWERS[kind].lasts), 2, color);
  });
}
// What their help looks like.
function drawHelp(v) {
  if (now.powers.magnet)
    for (const one of now.people) {
      if (one.doing !== "fall") continue;
      const y = mix(v.ledgeY, v.blanketY, one.fell) - 8;
      const middle = (now.X(now.rescuers[0].x) + now.X(now.rescuers[1].x)) / 2;
      for (let i = 0; i < 9; i++) {
        // a pull you can see
        const part = (i / 9 + time * 1.4) % 1;
        box(
          Math.round(mix(now.X(one.x), middle, part)),
          Math.round(mix(y, v.blanketY, part)),
          2,
          2,
          i % 2 ? C.red : C.white,
        );
      }
    }
  if (now.powers.cody) {
    // Popcorn, everywhere. Three round bits make one piece.
    for (let i = 0; i < v.wide * 0.55; i++) {
      const x = Math.round(bumps(i * 7.3, 2) * v.wide * 1.3 - v.wide * 0.15);
      const y = v.ground - 1 - Math.round(bumps(i * 3.1, 5) * 11);
      disc(x, y, 2, C.amber);
      for (const [a, b] of [
        [-1, 0],
        [1, 0],
        [0, -1],
      ])
        box(x + a, y + b - 1, 2, 2, i % 3 ? C.cream : C.white);
    }
  }
  if (now.powers.dusty && !now.people.some((one) => one.doing === "carried")) {
    const x = now.X(0.5 + Math.sin(time * 1.3) * 0.32);
    drawFlyingDusty(x, v.ground - 24 + Math.sin(time * 4) * 3, Math.cos(time * 1.3) < 0);
  }
}
function drawFlyingDusty(x, y, isFlipped) {
  pasteCell(flyer, 0, x, y + 18 + Math.floor(time * 12) % 2, { isFlipped });
}
// In slow motion everything turns blue.
function makeBlue() {
  const { dots } = screen;
  for (let i = 0; i < dots.length; i++) {
    const color = dots[i];
    const dark = 0.7;
    dots[i] =
      (255 << 24) |
      (Math.min(255, ((color >> 16) & 255) * 0.95 + ((color >> 8) & 255) * 0.25 + 12) << 16) |
      ((((color >> 8) & 255) * 0.9) << 8) |
      ((color & 255) * dark);
  }
}

// ----- WIND AND DARKNESS -----
function drawWind(v) {
  const way = Math.sign(now.wind.now);
  const many = Math.round(Math.abs(now.wind.now) * 120);
  for (let i = 0; i < many; i++) {
    const x = (((i * 41 + time * 70 * way) % v.wide) + v.wide) % v.wide;
    const y = v.ledgeLow + 6 + ((i * 31) % (v.blanketY - v.ledgeLow));
    line(x, y, x + way * 6, y, C.white);
  }
}
// In the mine you only see what the lamps reach.
function makeDark(v) {
  const flicker = Math.sin(time * 11) * 1.2;
  const middle = (now.X(now.rescuers[0].x) + now.X(now.rescuers[1].x)) / 2;
  const lights = [...lamps(v).map(([x, y]) => [x, y, 34]), [middle, v.blanketY, 54]];
  for (const drop of now.drops)
    if (drop.isOut && !drop.isDone)
      lights.push([now.X(drop.x), mix(v.ledgeLow, v.blanketY, drop.fell) - 10, 16]);
  for (const one of now.people) {
    const isUp = ["walk", "uhoh"].includes(one.doing);
    const y =
      one.doing === "fall" ? mix(v.ledgeY, v.blanketY, one.fell) - 12 : isUp ? v.ledgeY - 12 : v.blanketY;
    lights.push([now.X(one.x), y, 19]);
  }
  for (let y = 0; y < screen.high; y++) {
    for (let x = 0; x < screen.wide; x++) {
      let near = 9;
      for (const [a, b, size] of lights) near = Math.min(near, Math.hypot(x - a, y - b) / (size + flicker));
      if (near < 1) continue;
      const at = y * screen.wide + x;
      const color = screen.dots[at];
      const part = near < 1.25 && (x + y) % 2 ? 0.7 : 0.42;
      const red = (color & 255) * part;
      const green = ((color >> 8) & 255) * part;
      const blue = ((color >> 16) & 255) * part;
      screen.dots[at] = (255 << 24) | (blue << 16) | (green << 8) | red;
    }
  }
}
