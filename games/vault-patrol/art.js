// =====================================================================
// ART — the building, cut open so you can see every floor
// =====================================================================
// Every picture is in the art folder. A room is at column c and floor f, and where()
// turns that into a place on the screen. Floor 0 is at the bottom.
import { clamp, mix, loadPicture } from "../kit/numbers.js";
import { WIDE, HOME, PUPS, colOf, floorOf } from "./plan.js";
import { drawHand } from "../kit/kit.js";

const load = (name) => loadPicture(`art/${name}.webp`);
const pupSheets = PUPS.map(load); // eight drawings side by side
// 8 is getting ready, 9 is his move, and 10 is right after it
const POSES = { idle: [0], walk: [1, 0, 2, 0], joy: [5], scared: [6], wave: [7], ready: [8], power: [9], after: [10] };
const TALL = [0.68, 0.74, 0.84]; // how much of a floor each pup fills
const NAMES = ["Cody", "Dusty", "Harry"];
const floors = [0, 1, 2, 3, 4, 5].map((i) => load(`floor-${i}`));
const P = Object.fromEntries("robot robotout crack rubble gate bed button widebutton lever bone cupcake drumstick ladder box door laser exit vaultdoor potion cage0 cage1 cage2 photo photobits".split(" ").map((name) => [name, load(name)]));
const TREATS = ["bone", "cupcake", "drumstick"];
// A color and a shape for every door, so you never have to go by color alone.
const MARKS = [
  { color: "#ff4d62", shape: "circle" },
  { color: "#43b6ff", shape: "triangle" },
  { color: "#ffd53d", shape: "square" },
  { color: "#5fe07f", shape: "diamond" },
  // lasers and their levers have their own two
  { color: "#ff8fe6", shape: "star" },
  { color: "#ff9a3d", shape: "hexagon" },
];
const LASER = 4; // where the laser marks start
const TINTS = [null, "#1d6b8f", "#a03a7a", "#8a5a1c", "#1f7f5f", "#b08a1c"]; // every place has its own light

let pen, L, now; // L: the layout. now: everything game.js told us
const isReady = (picture) => picture.complete && picture.naturalWidth > 0;

// ----- WHERE THINGS GO -----
function layOut(wide, high, many, top, bottom) {
  const tall = Math.min((high - top - bottom) / many, 190, ((wide - 16) / WIDE) * 1.95);
  const room = Math.min((wide - 16) / WIDE, tall * 1.3);
  const left = (wide - room * WIDE) / 2;
  const space = high - top - bottom - tall * many;
  return { wide, high, many, tall, room, left, floor: top + space * 0.45 + tall * many, bottom };
}
const where = (c, f) => ({ x: L.left + (c + 0.5) * L.room, y: L.floor - f * L.tall - L.tall * 0.055 });
// A picture standing on the floor.
function stand(picture, x, y, high, { isFlipped = false, turn = 0, wide = 0 } = {}) {
  if (!isReady(picture)) return;
  const w = wide || (picture.naturalWidth / picture.naturalHeight) * high;
  pen.save();
  pen.translate(x, y);
  if (isFlipped) pen.scale(-1, 1);
  if (turn) pen.rotate(turn);
  pen.drawImage(picture, -w / 2, -high, w, high);
  pen.restore();
}
function drawPup(who, x, y, high, pose, time, isFlipped = false) {
  const sheet = pupSheets[who];
  if (!isReady(sheet)) return;
  const list = POSES[pose] ?? POSES.idle;
  const frame = list[Math.floor(time * 9) % list.length];
  const size = high / 0.88;
  const hop = pose === "walk" ? Math.abs(Math.sin(time * 12)) * high * 0.03 : pose === "joy" ? Math.abs(Math.sin(time * 7)) * high * 0.2 : 0;
  const breathe = pose === "idle" ? 1 + Math.sin(time * 2.5 + who) * 0.012 : 1;
  pen.save();
  pen.translate(x, y - hop);
  pen.scale(isFlipped ? -1 : 1, breathe);
  pen.drawImage(sheet, frame * 300, 0, 300, 200, -size * 0.75, -size + size * 0.01, size * 1.5, size);
  pen.restore();
}
function shape(name, x, y, r, color) {
  pen.beginPath();
  if (name === "circle") pen.arc(x, y, r, 0, 7);
  else if (name === "square") pen.rect(x - r * 0.88, y - r * 0.88, r * 1.76, r * 1.76);
  else {
    const many = { triangle: 3, diamond: 4, hexagon: 6, star: 10 }[name];
    for (let i = 0; i < many; i++) {
      const far = r * (name === "star" && i % 2 ? 0.6 : 1.25);
      pen.lineTo(x + Math.sin((i / many) * 6.283) * far, y - Math.cos((i / many) * 6.283) * far + (many === 3 ? r * 0.2 : 0));
    }
    pen.closePath();
  }
  pen.fillStyle = color;
  pen.lineWidth = Math.max(2, r * 0.32);
  pen.strokeStyle = "#140a22";
  pen.lineJoin = "round";
  pen.fill();
  pen.stroke();
}
const sign = (number, x, y, r) => shape(MARKS[number].shape, x, y, r, MARKS[number].color);

// =====================================================================
// THE WHOLE PICTURE
// =====================================================================
export function drawGame(into, wide, high, everything) {
  pen = into;
  now = everything;
  const isSideways = wide > high;
  L = layOut(wide, high, now.plan.floors, isSideways ? 66 : 92, isSideways ? 84 : 112);
  drawNight(now.time);
  drawBuilding(now.plan, now.place, now.level);
  drawLinks();
  drawThings();
  drawGates();
  drawRobots();
  drawPups();
  drawCages();
  if (now.phase === "play") drawDoorSign();
  drawPops();
  drawMarks();
  if (now.bubble) drawBubble();
  drawButtons();
  if (now.tip?.isLesson) pointAtTip();
  if (now.flash > 0) {
    pen.fillStyle = `rgba(255,255,255,${now.flash * 0.85})`;
    pen.fillRect(0, 0, L.wide, L.high);
  }
}
// The middle of a room, and of a pup's round button, on the screen.
export const middleOf = (spot) => {
  if (spot === HOME) {
    const { x, y, size } = doorAt();
    return { x, y: y - size * 0.45 };
  }
  const { x, y } = where(colOf(spot), floorOf(spot));
  return { x, y: y - L.tall * 0.3 };
};
export const buttonOf = (who) => spots[who];
// The pointing hand. First it points at the pup's button, and once you are that pup, at where he goes.
function pointAtTip() {
  const { who, spot } = now.tip;
  const { x, y } = who !== now.active ? buttonOf(who) : middleOf(spot);
  drawHand(pen, x, y, "tap", now.time);
}
function drawNight(time) {
  const sky = pen.createLinearGradient(0, 0, 0, L.high);
  sky.addColorStop(0, "#0d0720");
  sky.addColorStop(1, "#2a1450");
  pen.fillStyle = sky;
  pen.fillRect(0, 0, L.wide, L.high);
  pen.fillStyle = "#fff";
  for (let i = 0; i < 40; i++) {
    pen.globalAlpha = 0.25 + 0.35 * Math.abs(Math.sin(time + i));
    pen.fillRect((i * 97.3) % L.wide, (i * 53.7) % (L.high * 0.8), 2, 2);
  }
  pen.globalAlpha = 1;
}
function drawBuilding(plan, place, level) {
  const w = L.room * WIDE;
  const edge = Math.max(4, L.room * 0.1);
  pen.fillStyle = "#140a22";
  pen.fillRect(L.left - edge, L.floor - L.tall * plan.floors - edge, w + edge * 2, L.tall * plan.floors + edge * 2);
  pen.fillStyle = "#e5b33a";
  pen.fillRect(L.left - edge, L.floor - L.tall * plan.floors - edge, w + edge * 2, 3);
  for (let f = 0; f < plan.floors; f++) {
    // the vault is always at the bottom, and the roof is always on top
    const picture = floors[f === 0 ? 0 : f === plan.floors - 1 && plan.floors > 2 ? 5 : 1 + ((f + level) % 4)];
    if (isReady(picture)) pen.drawImage(picture, L.left, L.floor - (f + 1) * L.tall, w, L.tall);
  }
  if (TINTS[place]) {
    pen.save();
    pen.globalCompositeOperation = "color";
    pen.globalAlpha = 0.5;
    pen.fillStyle = TINTS[place];
    pen.fillRect(L.left, L.floor - L.tall * plan.floors, w, L.tall * plan.floors);
    pen.restore();
  }
}

// ----- LADDERS AND BOUNCY BEDS -----
function drawLinks() {
  const { links } = now.plan;
  for (const { kind, a, b } of links) {
    const low = where(colOf(a), floorOf(a)),
      up = where(colOf(b), floorOf(b));
    if (kind === "ladder") {
      const size = L.room * 0.46;
      if (isReady(P.ladder)) pen.drawImage(P.ladder, low.x - size / 2, up.y - L.tall * 0.1, size, low.y - up.y + L.tall * 0.1);
    } else {
      // a hole in the ceiling, and a bouncy bed right under it
      const size = L.room * 0.74;
      pen.fillStyle = "#0d0616";
      pen.fillRect(low.x - size / 2, up.y - 1, size, L.tall * 0.1);
      const glow = pen.createLinearGradient(0, up.y, 0, low.y);
      glow.addColorStop(0, "rgba(214,140,255,.5)");
      glow.addColorStop(1, "rgba(214,140,255,0)");
      pen.fillStyle = glow;
      pen.beginPath();
      pen.moveTo(low.x - size * 0.5, up.y + L.tall * 0.05);
      pen.lineTo(low.x + size * 0.5, up.y + L.tall * 0.05);
      pen.lineTo(low.x + size * 0.36, low.y);
      pen.lineTo(low.x - size * 0.36, low.y);
      pen.fill();
      pen.strokeStyle = "#e5b33a";
      pen.lineWidth = 4;
      pen.beginPath();
      for (const side of [-0.5, 0.5]) {
        pen.moveTo(low.x + side * size, up.y - 2);
        pen.lineTo(low.x + side * size, up.y + L.tall * 0.1);
      }
      pen.stroke();
      const dip = now.pups.some((pup) => pup.riding?.by === "leap" && Math.abs(pup.x - colOf(a)) < 0.1 && pup.riding.part < 0.25) ? 0.7 : 1;
      stand(P.bed, low.x, low.y + 2, L.tall * 0.26 * dip, { wide: L.room * 0.8 });
    }
  }
}

// ----- WHAT'S LYING AROUND -----
function drawThings() {
  const { plan, state, held, time } = now;
  drawVaultDoor();
  for (const spot of plan.boxes) {
    const isUsed = now.pups.some((pup) => pup.spot === spot && !pup.path.length);
    if (!isUsed) {
      const { x, y } = where(colOf(spot), floorOf(spot));
      stand(P.box, x, y + 1, L.tall * 0.42);
    }
  }
  // the evidence
  for (const { spot } of now.photos) {
    const { x, y } = where(colOf(spot), floorOf(spot));
    const glow = pen.createRadialGradient(x, y - L.tall * 0.28, 2, x, y - L.tall * 0.28, L.room * 0.6);
    glow.addColorStop(0, "rgba(255,80,80,.6)");
    glow.addColorStop(1, "rgba(255,80,80,0)");
    pen.fillStyle = glow;
    pen.fillRect(x - L.room * 0.6, y - L.tall * 0.8, L.room * 1.2, L.tall * 0.85);
    stand(P.photo, x, y - L.tall * (0.08 + 0.03 * Math.sin(time * 4)), L.tall * 0.4, { turn: Math.sin(time * 3) * 0.08 });
  }
  for (const thing of plan.things.values()) {
    const { x, y } = where(colOf(thing.spot), floorOf(thing.spot));
    if (thing.kind === "button") {
      const isDown = held.has(thing.color) && now.pups.some((pup) => Math.round(pup.x) === colOf(thing.spot) && Math.round(pup.y) === floorOf(thing.spot));
      const size = L.room * (thing.isHeavy ? 0.98 : 0.62);
      const tall = L.tall * (isDown ? 0.1 : 0.2);
      if (isDown) {
        pen.fillStyle = MARKS[thing.color].color;
        pen.globalAlpha = 0.35;
        pen.beginPath();
        pen.ellipse(x, y, size * 0.8, L.tall * 0.14, 0, 0, 7);
        pen.fill();
        pen.globalAlpha = 1;
      }
      stand(thing.isHeavy ? P.widebutton : P.button, x, y + 2, thing.isHeavy ? tall * 1.25 : tall, { wide: size });
      // what it opens, floating above
      const lift = y - L.tall * 0.46 + Math.sin(time * 3 + x) * 2;
      sign(thing.color, x, lift, L.room * 0.13);
    } else if (thing.kind === "lever") {
      const isOff = state.levers & (1 << thing.color);
      stand(P.lever, x, y - L.tall * 0.1, L.tall * 0.5, { isFlipped: !!isOff, turn: isOff ? 0.35 : 0 });
      if (!isOff) sign(LASER + thing.color, x + L.room * 0.3, y - L.tall * 0.62, L.room * 0.12);
    } else if (!(state.treats & (1 << thing.number))) {
      const lift = Math.sin(time * 2.6 + x) * 3;
      const glow = pen.createRadialGradient(x, y - L.tall * 0.3, 2, x, y - L.tall * 0.3, L.room * 0.5);
      glow.addColorStop(0, "rgba(255,225,110,.55)");
      glow.addColorStop(1, "rgba(255,225,110,0)");
      pen.fillStyle = glow;
      pen.fillRect(x - L.room * 0.5, y - L.tall * 0.3 - L.room * 0.5, L.room, L.room);
      stand(P[TREATS[thing.look]], x, y - L.tall * 0.12 + lift, L.tall * (thing.look ? 0.4 : 0.34));
    }
  }
  if (now.hasPotion) {
    const { x, y } = where(colOf(plan.potion), floorOf(plan.potion));
    stand(P.potion, x, y - 3 + Math.sin(time * 4) * 2, L.tall * 0.4);
  }
}
// ----- THE VAULT DOOR: locked until you have every treat, and then it's the way out -----
let swing = 0; // 0 is shut, 1 is wide open
const doorAt = () => {
  const size = Math.min(L.tall * 0.95, L.room * 1.75);
  return { x: L.left + size * 0.56, y: where(0, 0).y + 2, size };
};
function drawVaultDoor() {
  const { x, y, size } = doorAt();
  const { time, isOpen, plan, state, pups, phase } = now;
  swing = phase === "title" ? 0 : clamp(swing + (isOpen ? 0.03 : -0.2));
  if (swing > 0) {
    // warm light from outside
    const glow = pen.createRadialGradient(x, y - size / 2, size * 0.2, x, y - size / 2, size * (1.1 + 0.1 * Math.sin(time * 5)));
    glow.addColorStop(0, `rgba(255, 232, 140, ${0.75 * swing})`);
    glow.addColorStop(1, "rgba(255, 232, 140, 0)");
    pen.fillStyle = glow;
    pen.fillRect(x - size * 1.3, y - size * 1.5, size * 2.6, size * 1.6);
    stand(P.exit, x, y, size, { wide: size * 0.96 });
  }
  // the door swings on its hinges, on the left
  const wide = size * 1.09 * Math.max(0.16, 1 - swing);
  if (isReady(P.vaultdoor)) pen.drawImage(P.vaultdoor, x - size * 0.56, y - size, wide, size);
}
// What the door says. This goes on top of the pups, so you can always read it.
function drawDoorSign() {
  const { x, y, size } = doorAt();
  const { time, isOpen, plan, state, pups } = now;
  if (isOpen) {
    const out = pups.filter((pup) => pup.spot === HOME && !pup.path.length).length;
    label(out ? `OUT ${out}/3` : "WAY OUT", x + size * 0.12, y - size * 0.9 - Math.abs(Math.sin(time * 5)) * 4, L.room * 0.36);
    return;
  }
  // one light for every treat: red is locked
  const many = plan.treats.length;
  for (let i = 0; i < many; i++) {
    pen.fillStyle = state.treats & (1 << i) ? "#5fe07f" : "#ff3347";
    pen.strokeStyle = "#140a22";
    pen.lineWidth = 2.5;
    pen.beginPath();
    pen.arc(x + (i - (many - 1) / 2) * L.room * 0.28, y - size * 0.93, L.room * 0.11, 0, 7);
    pen.fill();
    pen.stroke();
  }
}
export const isOnDoor = (at) => {
  const { x, y, size } = doorAt();
  return Math.hypot(at.x - x, at.y - (y - size / 2)) < size * 0.62;
};
function label(words, x, y, size) {
  pen.font = `400 ${size}px "Luckiest Guy", sans-serif`;
  pen.textAlign = "center";
  pen.textBaseline = "middle";
  pen.lineWidth = size * 0.3;
  pen.lineJoin = "round";
  pen.strokeStyle = "#140a22";
  pen.strokeText(words, x, y);
  pen.fillStyle = "#fff";
  pen.fillText(words, x, y);
}

// ----- DOORS, LASERS, CRATES, WALLS AND HOLES -----
const openness = new Map(); // how far each door has slid up, 0 to 1
function drawGates() {
  const { plan, state, held, time } = now;
  for (const [name, gate] of Object.entries(plan.gates)) {
    const spot = Number(name);
    const x = L.left + (colOf(spot) + 1) * L.room;
    const low = where(0, floorOf(spot)).y + 2;
    const top = L.floor - (floorOf(spot) + 1) * L.tall + 2;
    const tall = low - top;
    if (gate.kind === "door") {
      const isUp = held.has(gate.color);
      const part = clamp((openness.get(name) ?? 0) + (isUp ? 0.12 : -0.12));
      openness.set(name, part);
      pen.save();
      pen.beginPath();
      pen.rect(x - L.room, top, L.room * 2, tall);
      pen.clip();
      stand(P.door, x, low - part * tall * 0.86, tall, { wide: L.room * 0.36 });
      pen.restore();
      sign(gate.color, x, top + tall * 0.2 * (1 - part) + L.room * 0.13, L.room * 0.15);
    } else if (gate.kind === "laser") {
      const isOff = state.levers & (1 << gate.color);
      const r = L.room * 0.15;
      if (!isOff) {
        pen.strokeStyle = MARKS[LASER + gate.color].color;
        for (const [size, see] of [[9, 0.25], [5, 0.6], [2, 1]]) {
          pen.globalAlpha = see * (0.8 + 0.2 * Math.sin(time * 30));
          pen.lineWidth = size;
          for (const side of [-0.07, 0.07]) {
            pen.beginPath();
            pen.moveTo(x + side * L.room, top + r);
            pen.lineTo(x + side * L.room, low - r);
            pen.stroke();
          }
        }
        pen.globalAlpha = 1;
        sign(LASER + gate.color, x, (top + low) / 2, L.room * 0.13);
      }
      for (const y of [top + r * 2, low]) stand(P.laser, x, y, r * 2);
    } else if (gate.kind === "crack") {
      if (state.cracks & (1 << gate.number)) stand(P.rubble, x, low, tall * 0.24);
      else {
        const shake = now.pups[1].push ? Math.sin(time * 50) * 1.5 : 0;
        stand(P.crack, x + shake, low, tall, { wide: L.room * 0.4 });
      }
    } else if (gate.kind === "snap") {
      // open for a blink, then SNAP
      const beat = (time * 0.9 + spot * 0.37) % 1;
      const isHarryHere = now.pups[2].power && Math.abs(now.pups[2].x - colOf(spot) - 0.5) < 0.9 && Math.round(now.pups[2].y) === floorOf(spot);
      const part = isHarryHere ? 1 : beat < 0.12 ? beat / 0.12 : beat < 0.2 ? 1 : beat < 0.24 ? (0.24 - beat) / 0.04 : 0;
      pen.fillStyle = "#1b1030";
      pen.fillRect(x - L.room * 0.15, top, L.room * 0.3, tall);
      pen.save();
      pen.beginPath();
      pen.rect(x - L.room, top, L.room * 2, tall);
      pen.clip();
      stand(P.gate, x, low - part * tall * 0.72, tall, { wide: L.room * 0.42 });
      pen.restore();
    } else {
      // a wall
      const size = L.room * 0.3;
      pen.fillStyle = "#140a22";
      pen.fillRect(x - size / 2 - 2, top, size + 4, tall);
      pen.fillStyle = "#5a3a86";
      pen.fillRect(x - size / 2, top, size, tall);
      pen.fillStyle = "#452a6b";
      for (let y = top, i = 0; y < low - 2; y += tall / 7, i++) {
        pen.fillRect(x - size / 2, y, size, 2);
        pen.fillRect(x + (i % 2 ? -size * 0.18 : size * 0.15), y, 2, tall / 7);
      }
    }
  }
}

// ----- ROBOTS -----
function drawRobots() {
  for (const robot of now.robots) {
    if (robot.holds) continue; // see drawCages
    const { x, y } = where(robot.x, robot.floor);
    if (robot.out > 0) {
      stand(P.robotout, x, y + 2, L.tall * 0.5, { turn: Math.sin(now.time * 6) * 0.05 });
      continue;
    }
    const isAsleep = now.frozen > 0;
    if (!isAsleep) {
      const end = clamp(robot.x + robot.way * (now.sees + 0.2), robot.from - 0.5, robot.to + 0.5);
      const far = where(end, robot.floor).x;
      const light = pen.createLinearGradient(x, 0, far, 0);
      light.addColorStop(0, "rgba(255,60,60,.6)");
      light.addColorStop(1, "rgba(255,60,60,.14)");
      pen.fillStyle = light;
      pen.beginPath();
      pen.moveTo(x, y - L.tall * 0.24);
      pen.lineTo(far, y - L.tall * 0.72);
      pen.lineTo(far, y);
      pen.lineTo(x, y - L.tall * 0.14);
      pen.fill();
    }
    stand(P.robot, x, y + 2 + (isAsleep ? 0 : Math.sin(now.time * 20) * 0.6), L.tall * 0.46, { isFlipped: robot.way < 0 });
    if (robot.sees > 0) {
      // a big ! that fills up
      const part = clamp(robot.sees / now.notice);
      label("!", x, y - L.tall * 0.66, L.room * (0.35 + part * 0.35));
      pen.strokeStyle = "#ff2a3a";
      pen.lineWidth = 5;
      pen.beginPath();
      pen.arc(x, y - L.tall * 0.66, L.room * 0.3, -1.57, -1.57 + part * 6.28);
      pen.stroke();
    }
    if (isAsleep) label("Z z z", x, y - L.tall * (0.6 + 0.06 * Math.sin(now.time * 3)), L.room * 0.22);
  }
}

// A robot that caught somebody turns into a cage around him.
function drawCages() {
  for (const { x: c, floor, holds } of now.robots) {
    if (!holds) continue;
    const { x, y } = where(c, floor);
    const part = holds.cage ? 1 : 1 - holds.scared / now.turnsIntoCage;
    const shake = Math.sin(now.time * 14) * (holds.cage ? 0.012 : 0.04);
    if (part < 0.55) stand(P.cage0, x, y + 3, L.tall * mix(0.46, 0.8, part / 0.55), { turn: shake });
    else stand(P.cage1, x, y + 4, L.tall * 0.98, { turn: shake, wide: L.tall * 0.86 });
  }
}

// ----- THE PUPS -----
// When they share a room they stand next to each other, not inside each other.
export function spotOfPup(pup, pups) {
  const isShared = pups.some((other) => other !== pup && !other.path.length && !pup.path.length && other.spot === pup.spot);
  const { x, y: floor } = where(pup.x, pup.y);
  // A leap goes up and comes down again.
  const leap = pup.who === 0 && pup.power && !pup.riding ? Math.abs(Math.sin((pup.time - pup.leapt) * 5.6)) * L.tall * 0.42 : 0;
  const y = floor - leap;
  // In front of the vault there is more room.
  if (pup.spot === HOME && !pup.path.length) return { x: x + [0.05, 0.5, 0.98][pup.who] * L.room, y };
  return { x: x + (isShared ? (pup.who === 2 ? 0.3 : pup.who ? 0.02 : -0.28) * L.room : 0), y };
}
function drawPups() {
  const order = [2, 1, 0].filter((who) => who !== now.active).concat(now.active);
  for (const who of order) {
    const pup = now.pups[who];
    const high = L.tall * TALL[who] * (pup.cage ? 0.72 : 1); // he has to fit in there
    const spotNow = spotOfPup(pup, now.pups);
    const { x } = pup.cage ? where(pup.x, pup.y) : spotNow;
    const y = spotNow.y - (pup.cage ? L.tall * 0.1 : 0);
    if (who === now.active && now.phase === "play") {
      pen.strokeStyle = "#ffe14a";
      pen.lineWidth = 3;
      pen.beginPath();
      pen.ellipse(x, y, L.room * (0.3 + 0.03 * Math.sin(now.time * 6)), L.tall * 0.07, 0, 0, 7);
      pen.stroke();
    }
    const isHiding = now.plan.boxes.includes(pup.spot) && !pup.path.length && pup.pose !== "scared";
    if (isHiding) stand(P.box, x, y + 1, L.tall * 0.52, { turn: Math.sin(now.time * 9) * 0.02 });
    else drawPup(who, x, y, high, pup.pose, pup.time, pup.way < 0);
    if (who === now.active && now.phase === "play") {
      const top = y - (isHiding ? L.tall * 0.55 : high) - 8 - Math.abs(Math.sin(now.time * 4)) * 5;
      pen.fillStyle = "#ffe14a";
      pen.strokeStyle = "#140a22";
      pen.lineWidth = 3;
      pen.beginPath();
      pen.moveTo(x - 8, top - 9);
      pen.lineTo(x + 8, top - 9);
      pen.lineTo(x, top);
      pen.closePath();
      pen.stroke();
      pen.fill();
    }
  }
}
function drawPops() {
  for (const pop of now.pops) {
    const { x, y } = where(pop.x, pop.y);
    const part = pop.time / 0.9;
    pen.globalAlpha = 1 - part;
    if (pop.kind === "cage") stand(P.cage2, x, y + 4, L.tall * 0.98);
    if (pop.kind === "photo") stand(P.photobits, x, y - L.tall * (0.1 + part * 0.5), L.tall * 0.42, { turn: part * 0.6 });
    if (pop.kind === "treat") stand(P[TREATS[pop.look]], x, y - L.tall * (0.5 + part * 0.9), L.tall * 0.5);
    else
      for (let i = 0; i < 4; i++)
        stand(P.rubble, x + pop.way * part * L.room * (0.3 + i * 0.45), y - L.tall * 0.2 - Math.sin(part * 3.1) * L.tall * 0.25 * (i % 3), L.tall * (0.2 + (i % 2) * 0.08), { turn: pop.way * part * (3 + i) });
    pen.globalAlpha = 1;
  }
}
// Where you sent him, and the hint.
function drawMarks() {
  const { mark, tip, time } = now;
  if (mark && (mark.time += 0.016) < 0.5) {
    const { x, y } = where(colOf(mark.spot), floorOf(mark.spot));
    pen.strokeStyle = mark.isGood ? "#ffe14a" : "#ff4d62";
    pen.globalAlpha = 1 - mark.time * 2;
    pen.lineWidth = 4;
    pen.beginPath();
    pen.arc(x, y - L.tall * 0.35, L.room * (0.15 + mark.time * 0.7), 0, 7);
    pen.stroke();
    pen.globalAlpha = 1;
  }
  if (!tip) return;
  const box = outlineOf(tip.spot);
  pen.strokeStyle = "#fff";
  pen.lineWidth = 4;
  pen.setLineDash([9, 7]);
  pen.lineDashOffset = -time * 30;
  pen.beginPath();
  pen.roundRect(box.left, box.top, box.wide, box.high, 12);
  pen.stroke();
  pen.setLineDash([]);
}
// The dashed line goes around one room. The vault door is wider than a room, so it gets a bigger one.
function outlineOf(spot) {
  if (spot === HOME) {
    const { x, y, size } = doorAt();
    const left = Math.max(4, x - size * 0.6);
    return { left, top: y - size * 1.04, wide: x + size * 0.58 - left, high: size * 1.08 };
  }
  const { x, y } = where(colOf(spot), floorOf(spot));
  return { left: x - L.room * 0.46, top: y - L.tall * 0.86, wide: L.room * 0.92, high: L.tall * 0.9 };
}
function drawBubble() {
  const { who, words } = now.bubble;
  const pup = now.pups[who];
  const { x, y } = spotOfPup(pup, now.pups);
  const size = clamp(L.room * 0.27, 14, 19);
  pen.font = `600 ${size}px Fredoka, sans-serif`;
  const lines = [""];
  for (const word of words.split(" ")) {
    const longer = lines.at(-1) ? `${lines.at(-1)} ${word}` : word;
    if (pen.measureText(longer).width > Math.min(210, L.wide * 0.5)) lines.push(word);
    else lines[lines.length - 1] = longer;
  }
  const w = Math.max(...lines.map((line) => pen.measureText(line).width)) + 24;
  const h = lines.length * size * 1.15 + 14;
  const left = clamp(x - w / 2, 8, L.wide - w - 8);
  const top = Math.max(72, y - L.tall * TALL[who] - h - 16);
  pen.fillStyle = "#fff";
  pen.strokeStyle = "#140a22";
  pen.lineWidth = 3;
  pen.beginPath();
  pen.roundRect(left, top, w, h, 14);
  pen.stroke();
  pen.fill();
  pen.beginPath();
  pen.moveTo(x - 8, top + h - 1);
  pen.lineTo(x + 8, top + h - 1);
  pen.lineTo(x, top + h + 10);
  pen.fill();
  pen.fillStyle = "#2a1446";
  pen.textAlign = "center";
  pen.textBaseline = "middle";
  lines.forEach((line, i) => pen.fillText(line, left + w / 2, top + 8 + size * 1.15 * (i + 0.5)));
}

// ----- THE THREE BUTTONS: who do you want to be? -----
let spots = []; // where they are
function drawButtons() {
  const r = Math.min(36, L.bottom * 0.3);
  const gap = Math.min(L.wide / 3, 150);
  const y = L.high - 44 - r;
  spots = [0, 1, 2].map((i) => ({ x: L.wide / 2 + (i - 1) * gap, y, r }));
  spots.forEach(({ x }, who) => {
    const isActive = who === now.active;
    pen.beginPath();
    pen.arc(x, y, r, 0, 7);
    pen.fillStyle = isActive ? "#ffc22e" : "#3a2160";
    pen.fill();
    pen.lineWidth = isActive ? 5 : 3;
    pen.strokeStyle = isActive ? "#fff" : "#8b6bc0";
    pen.stroke();
    pen.save();
    pen.beginPath();
    pen.arc(x, y, r - 2, 0, 7);
    pen.rect(x - r * 2, y - r * 2, r * 4, r * 2);
    pen.clip();
    drawPup(who, x, y + r * 1.75, r * 2.9, isActive ? "wave" : "idle", now.time);
    pen.restore();
    label(NAMES[who], x, y + r + 4, 19);
    // what happens if you tap him again
    if (!isActive) return;
    const words = now.words[who];
    pen.font = `400 17px "Luckiest Guy", sans-serif`;
    const w = pen.measureText(words).width + 22;
    pen.fillStyle = now.pups[who].rest ? "#6b5a80" : "#ff4d62";
    pen.beginPath();
    pen.roundRect(x - w / 2, y + r + 13, w, 21, 10);
    pen.fill();
    label(words, x, y + r + 24, 15);
  });
}

// =====================================================================
// WHAT YOU TOUCHED
// =====================================================================
export const pupButtonAt = (at) => spots.findIndex(({ x, y, r }) => Math.hypot(at.x - x, at.y - y) < r + 12);
export function spotAt(at, plan) {
  const c = Math.floor((at.x - L.left) / L.room),
    f = Math.floor((L.floor - at.y) / L.tall);
  if (f < 0 || f >= plan.floors || at.x < L.left - 12 || at.x > L.left + L.room * WIDE + 12) return null;
  return f * WIDE + clamp(c, 0, WIDE - 1);
}
export function isOnRobot(at, robot) {
  const { x, y } = where(robot.x, robot.floor);
  return Math.abs(at.x - x) < L.room * 0.55 && at.y < y + 6 && at.y > y - L.tall * 0.7;
}
export function isOnPup(at, pup) {
  const { x, y } = spotOfPup(pup, now.pups);
  return Math.abs(at.x - x) < L.room * 0.3 && at.y < y + 4 && at.y > y - L.tall * TALL[pup.who];
}
