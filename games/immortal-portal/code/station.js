// =====================================================================
// STATION — a gas station at the end of the road
// =====================================================================
// How it is solved (stop here if you want to solve it yourself!):
//   There is a car under the lights, facing a closed door. Give it what it
//   wants and turn the key. Its headlights wake the door.
//   Four old pumps have glass tops, so you can see what is in them. You can
//   tell them apart by their gold bars: one, two, three, four.
//   Simple: the fuel is mixed up in layers of color. Pour from glass to
//     glass until every color has a glass to itself. The pictures show
//     which color belongs in which pump.
//   Normal: the car wants a certain number of gallons. The first two pumps
//     can only be filled to the top. Work out what each glass holds from its
//     shape (width x width x height), then pour until the fourth has enough.
//   Genius: the glasses run dry by themselves, slower and slower. The speed
//     goes with the square root of what is left, so the root drops by the
//     same amount every second. Work out when to shut each one.
import * as THREE from "three";
import { GLTFLoader } from "../lib/GLTFLoader.js";
import { place } from "./room.js";
import { paper, lettering, createNumbers } from "./papers.js";
import { createPhotographer, blankPhoto, setTable, writeBelow } from "./photos.js";

const pick = (low, high) => low + Math.floor(Math.random() * (high - low + 1));
const oneOf = (list) => list[pick(0, list.length - 1)];
const mixed = (list) => list.map((one) => [Math.random(), one]).sort((a, b) => a[0] - b[0]).map(([, one]) => one);
const QUARTER = Math.PI / 2;

const COLORS = { red: "#d8301c", gold: "#ffb52e", blue: "#2a6fd6" };
const PUMPS = { x: -3.2, at: [4.6, 6.06, 7.52, 8.98], base: 1.32 }; // [left/right], [how far in], [where the glass starts]
const CAR = { nose: 9.55 };
const UNIT = 0.11; // one step of width or height on a glass, in meters

// ----- POURING: the same rules on Simple and Normal -----
// fuel is a list of layers for each glass, bottom first: { color, amount }.
const inside = (layers) => layers.reduce((sum, { amount }) => sum + amount, 0);
export function howMuchPours(fuel, holds, from, to) {
  const top = fuel[from].at(-1), under = fuel[to].at(-1), room = holds[to] - inside(fuel[to]);
  if (from === to || !top || !room || (under && under.color !== top.color)) return 0;
  return Math.min(top.amount, room);
}
export function pour(fuel, holds, from, to) {
  const amount = howMuchPours(fuel, holds, from, to), { color } = fuel[from].at(-1), after = fuel.map((layers) => layers.map((layer) => ({ ...layer })));
  if ((after[from].at(-1).amount -= amount) === 0) after[from].pop();
  after[to].at(-1) ? (after[to].at(-1).amount += amount) : after[to].push({ color, amount });
  return after;
}

// The fewest moves to an answer, or null if there isn't one. moves(fuel) lists everything you could do next.
function fewestMoves(start, isDone, moves, most) {
  const name = (fuel) => fuel.map((layers) => layers.map(({ color, amount }) => color[0] + amount).join("")).join("/"), seen = new Set([name(start)]);
  let now = [start];
  for (let count = 0; count <= most && now.length; count++) {
    if (now.some(isDone)) return count;
    const next = [];
    for (const fuel of now) for (const after of moves(fuel)) { const id = name(after); if (!seen.has(id)) { seen.add(id); next.push(after); } }
    now = next;
  }
  return null;
}
const everyPour = (holds) => (fuel) => holds.flatMap((_, from) => holds.flatMap((_, to) => (howMuchPours(fuel, holds, from, to) ? [pour(fuel, holds, from, to)] : [])));

// Simple: three colors, four glasses, one of them empty at the end.
function mixColors() {
  const holds = [4, 4, 4, 4];
  for (;;) {
    const goal = mixed([...Object.keys(COLORS), null]), empty = pick(0, 3), units = mixed(Object.keys(COLORS).flatMap((color) => Array(4).fill(color)));
    const fuel = holds.map((_, i) => { const layers = []; if (i !== empty) for (const color of units.splice(0, 4)) layers.at(-1)?.color === color ? layers.at(-1).amount++ : layers.push({ color, amount: 1 }); return layers; });
    const isDone = (now) => now.every((layers, i) => (goal[i] ? layers.length === 1 && layers[0].color === goal[i] && layers[0].amount === 4 : !layers.length));
    const count = fewestMoves(fuel, isDone, everyPour(holds), 14);
    if (count >= 7) return { goal, fuel, holds, isDone };
  }
}
// Normal: two glasses you can only fill to the top, and one that feeds the car.
function chooseGlasses() {
  for (;;) {
    const [one, two] = mixed(oneOf([[[2, 2], [1, 3]], [[2, 2], [1, 5]], [[3, 1], [1, 4]], [[3, 1], [1, 5]], [[2, 3], [1, 5]], [[2, 1], [3, 1]]])), shapes = [one, two, null, [3, 2]];
    const holds = shapes.map((shape) => (shape ? shape[0] ** 2 * shape[1] : 0)), total = pick(2, 17), isDone = (fuel) => inside(fuel[3]) === total;
    const moves = (fuel) => [...everyPour(holds)(fuel), ...[0, 1].flatMap((i) => [inside(fuel[i]) < holds[i] && fuel.with(i, [{ color: "gold", amount: holds[i] }]), inside(fuel[i]) && fuel.with(i, [])]).filter(Boolean), fuel.with(3, [])];
    const count = fewestMoves([[], [], [], []], isDone, moves, 9);
    if (count >= 6) return { shapes, holds, total, isDone, fuel: [[], [], [], []] };
  }
}
// Genius: full is a square, and so is what to leave. The root of what is left drops by "bite" every second.
function chooseDrains() {
  const times = new Set(), drains = [];
  while (drains.length < 3) {
    const root = pick(9, 15), bite = oneOf([0.5, 1, 1.5]), seconds = pick(4, 9), left = root - bite * seconds;
    if (left < 2 || left % 1 || times.has(seconds)) continue;
    times.add(seconds); drains.push({ root, bite, seconds, full: root ** 2, leave: left ** 2, speed: 2 * root * bite });
  }
  return drains;
}
const CLOSE_ENOUGH = 0.4; // seconds

export async function loadStation() { return (await new GLTFLoader().loadAsync("./station/things.glb")).scene; }

export function createStation(scene, loaded, player, sound, say) {
  const puzzle = { solved: false, pieces: [], isWeighed: true, level: null, onNoise: () => {}, frames: {}, handles: [], clues: [], pictures: [], fuel: [[], [], [], []] };
  const S = loaded.surfaces, parts = {};

  // ----- SURFACES -----
  const skin = (from, shine) => { const one = from.clone(); one.lightMap = null; one.envMapIntensity = shine; return one; };
  const skins = Object.fromEntries(["gold", "beam", "dark", "pump", "shell"].map((name) => [name, skin(S[name], 1.6)]));
  Object.assign(skins, { black: new THREE.MeshStandardMaterial({ color: "#0b0a09", roughness: 0.6 }), far: new THREE.MeshBasicMaterial({ color: "#04050a", side: THREE.DoubleSide, fog: false }) });
  for (const part of [...loaded.extra.children]) parts[part.name] = part;
  loaded.extra.traverse((part) => { if (part.isMesh) part.material = skins[part.material.name] ?? skins.beam; });
  for (const name of ["cap", "globe", "lever"]) loaded.extra.remove(parts[name]); // patterns: every pump gets a copy
  scene.add(loaded.extra);
  const clear = new THREE.MeshStandardMaterial({ color: "#a9c0bd", roughness: 0.06, metalness: 0.1, envMapIntensity: 2.2, transparent: true, opacity: 0.16, depthWrite: false, side: THREE.DoubleSide });
  const blind = new THREE.MeshStandardMaterial({ color: "#8f988f", roughness: 0.8, envMapIntensity: 1.4 }); // Genius: you can't see in
  const liquid = Object.fromEntries(Object.entries(COLORS).map(([name, color]) => [name, new THREE.MeshStandardMaterial({ color, roughness: 0.25, envMapIntensity: 1.1, emissive: color, emissiveIntensity: 0.2 })]));
  const round = new THREE.CylinderGeometry(1, 1, 1, 40).translate(0, 0.5, 0);

  // A glass with fuel in it. shape is [how wide, how tall] in steps.
  function makeGlass([wide, tall], surface = clear) {
    const group = new THREE.Group(), shell = new THREE.Mesh(round, surface), layers = [], size = { wide: (wide * UNIT) / 2, tall: tall * UNIT };
    shell.scale.set(size.wide, size.tall, size.wide); shell.renderOrder = 2; group.add(shell);
    for (let i = 0; i < 4; i++) { const layer = new THREE.Mesh(round, liquid.gold); layer.visible = false; group.add(layer); layers.push(layer); }
    group.show = (fuel, holds) => { // what is in it, bottom first
      let height = 0;
      layers.forEach((layer, i) => {
        const one = fuel[i]; layer.visible = !!one && one.amount > 0.001 && surface === clear; if (!layer.visible) return;
        const high = (one.amount / holds) * size.tall * 0.985; layer.material = liquid[one.color]; layer.scale.set(size.wide * 0.93, high, size.wide * 0.93); layer.position.y = height + 0.003; height += high;
      });
    };
    group.tall = size.tall;
    return group;
  }

  // ----- THE PUMPS -----
  const pumps = PUMPS.at.map((forward, i) => {
    const group = new THREE.Group(), lamp = new THREE.MeshStandardMaterial({ color: "#cfc7b2", roughness: 0.35, envMapIntensity: 1.5 }), cap = parts.cap.clone(), globe = parts.globe.clone(), lever = parts.lever.clone();
    group.position.copy(place(PUMPS.x, forward, PUMPS.base)); globe.traverse((part) => { if (part.isMesh) part.material = lamp; }); cap.add(globe); group.add(cap); scene.add(group);
    lever.position.copy(place(-2.88, forward, 1.12)); scene.add(lever);
    for (let bar = 0; bar <= i; bar++) { const gold = new THREE.Mesh(new THREE.BoxGeometry(0.014, 0.034, 0.38), skins.gold); gold.position.copy(place(-2.964, forward, 0.345 + bar * 0.062)); scene.add(gold); } // one bar, two bars, three, four
    const plate = new THREE.Mesh(new THREE.PlaneGeometry(0.40, 0.50), new THREE.MeshStandardMaterial({ roughness: 0.6, envMapIntensity: 1.2, emissive: "#fff", emissiveIntensity: 0.22 })); plate.rotation.y = QUARTER; plate.position.copy(place(-2.953, forward, 0.86)); plate.visible = false; scene.add(plate);
    return { group, cap, lamp, lever, plate, glass: null, lift: 0, pulled: 0, light: null };
  });
  function light(i, color, strength = 1.25) { const { lamp } = pumps[i]; lamp.emissive.set(color ?? "#000"); lamp.emissiveIntensity = strength; lamp.color.set(color ? "#3a3833" : "#cfc7b2"); }
  function fitGlass(i, shape, surface) {
    const { group, cap } = pumps[i];
    if (shape) { pumps[i].glass = makeGlass(shape, surface); group.add(pumps[i].glass); cap.position.y = pumps[i].glass.tall; }
    else cap.position.y = 0.01; // no glass on this one
    cap.children.forEach((part) => part.traverse((mesh) => { if (mesh.isMesh && mesh.material === skins.gold && !shape) mesh.visible = false; })); // nothing for the cage to hold
  }

  // ----- NUMBERS IN LIGHTS -----
  const numbers = createNumbers();
  for (const [at, wide] of [[[-1.7, 2.93, 3.70], 1.25], [[0, 13.79, 3.46], 1.25]]) {
    const glass = new THREE.Mesh(new THREE.PlaneGeometry(wide, wide * 0.343), numbers.surface), box = new THREE.Mesh(new THREE.BoxGeometry(wide + 0.12, wide * 0.343 + 0.12, 0.06), skins.dark);
    glass.position.copy(place(...at)); box.position.copy(place(at[0], at[1] + 0.034, at[2])); scene.add(glass, box);
  }

  // ----- THE CAR -----
  const beamPicture = paper(64, 256, (pen) => { const glow = pen.createLinearGradient(0, 0, 0, 256); glow.addColorStop(0, "rgba(255,236,190,.5)"); glow.addColorStop(1, "rgba(255,236,190,0)"); pen.clearRect(0, 0, 64, 256); pen.fillStyle = glow; pen.fillRect(0, 0, 64, 256); });
  const eyes = new THREE.MeshBasicMaterial({ color: "#000" }), beam = new THREE.MeshBasicMaterial({ map: beamPicture, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false });
  for (const side of [-1, 1]) {
    for (const x of [0.68, 0.48]) { const eye = new THREE.Mesh(new THREE.CircleGeometry(0.07, 28), eyes); eye.rotation.y = Math.PI; eye.position.copy(place(side * x, CAR.nose - 0.004, 0.66)); scene.add(eye); }
    const cone = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.85, 4.2, 32, 1, true).translate(0, -2.1, 0), beam); cone.rotation.x = QUARTER; cone.position.copy(place(side * 0.58, CAR.nose, 0.66)); cone.raycast = () => {}; scene.add(cone);
  }
  const headlight = new THREE.SpotLight("#ffe9bd", 0, 12, 0.5, 0.7, 1.2); headlight.position.copy(place(0, CAR.nose, 0.7)); headlight.target.position.copy(place(0, 14, 1.2)); scene.add(headlight, headlight.target);
  let shine = 0;
  function headlights(amount) { shine = amount; eyes.color.set("#fff3d0").multiplyScalar(amount * 3); beam.opacity = amount * 0.075; headlight.intensity = amount * 34; }

  // ----- PICTURES -----
  // Two on the billboard, one in the shop, and one hidden in something you open.
  const board = (x, canvas) => { const map = new THREE.CanvasTexture(canvas); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8; const one = new THREE.Mesh(new THREE.PlaneGeometry(2.0, 2.345), new THREE.MeshBasicMaterial({ map, color: "#9a8f7d" })); one.rotation.y = Math.PI; one.position.copy(place(x, 1.14, 3.1)); scene.add(one); return map; };
  const frame = new THREE.Group(); frame.add(new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.99, 0.04), skins.gold)); frame.position.copy(place(-5.35, 17.875, 1.62)); frame.userData.wide = 0.86; scene.add(frame); puzzle.frames.shop = frame;
  const hang = (canvas) => { const map = new THREE.CanvasTexture(canvas); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8; const one = new THREE.Mesh(new THREE.PlaneGeometry(0.74, 0.868), new THREE.MeshStandardMaterial({ map, roughness: 0.75, emissiveMap: map, emissive: "#ffe9c8", emissiveIntensity: 0.22 })); one.position.z = 0.022; frame.add(one); return map; };
  let toDraw = [];
  puzzle.beforeDraw = (renderer) => {
    if (!toDraw.length) return;
    const photographer = createPhotographer(renderer);
    for (const { canvas, map, pump, glasses, words } of toDraw) {
      if (pump !== undefined) { // one pump, the way it should be
        const { goal, holds } = puzzle, color = goal?.[pump];
        if (goal) { pumps[pump].glass.show(color ? [{ color, amount: 4 }] : [], holds[pump]); light(pump, COLORS[color]); }
        const forward = PUMPS.at[pump]; photographer.take(scene, canvas, place(-0.98, forward - 0.2, 1.5), place(-3.0, forward, 1.27), 53);
      } else { // glasses on a dark table
        const { studio, finish } = setTable(scene.environment, S.wood), wide = glasses.reduce((sum, { shape }) => sum + shape[0] * UNIT + 0.05, 0); let x = -wide / 2;
        for (const { shape, part } of glasses) { const one = makeGlass(shape); one.show([{ color: "gold", amount: part }], 1); x += (shape[0] * UNIT) / 2 + 0.025; one.position.x = x; x += (shape[0] * UNIT) / 2 + 0.025; studio.add(one); }
        photographer.take(studio, canvas, new THREE.Vector3(0, 0.42, 0.75 + wide * 0.5), new THREE.Vector3(0, 0.14, 0), 44); finish();
      }
      if (words) writeBelow(canvas, words);
      map && (map.needsUpdate = true);
    }
    photographer.finish(); toDraw = []; showFuel(); lights();
  };

  // ----- START A LEVEL -----
  const spot = ([x0, y0, z0], [x1, y1, z1]) => new THREE.Box3().setFromPoints([place(x0, y0, z0), place(x1, y1, z1)]);
  let kind = "sort", first = null, seen = [];
  const copyOf = (fuel) => fuel.map((layers) => layers.map((layer) => ({ ...layer })));
  puzzle.begin = (level) => {
    puzzle.level = level; ({ kind } = level.station);
    if (kind === "sort") {
      Object.assign(puzzle, mixColors()); puzzle.holds.forEach((_, i) => fitGlass(i, [2.4, 5]));
      toDraw = mixed([0, 1, 2, 3]).map((pump) => ({ pump }));
    }
    if (kind === "measure") {
      Object.assign(puzzle, chooseGlasses()); puzzle.shapes.forEach((shape, i) => { fitGlass(i, shape); if (shape) drawShape(i, shape); });
      const small = { shape: [1, 1], part: 1 }; // each picture is one glass poured into small ones
      toDraw = [{ glasses: [{ shape: [2, 1], part: 1 }] }, { glasses: Array(4).fill(small) }, { glasses: [{ shape: [1, 3], part: 1 }, small, small, small] }, { glasses: [small], words: "1" }];
    }
    if (kind === "drain") {
      puzzle.drains = chooseDrains(); puzzle.holds = [...puzzle.drains.map(({ full }) => full), 0];
      puzzle.drains.forEach((drain, i) => { fitGlass(i, [2.4, 5], blind); drain.level = drain.full; drain.openFor = 0; drain.isOpen = false; drawDrain(i, drain); }); fitGlass(3, null);
      const every = [0, 1, 2, 3, 4, 5].map((second) => ({ shape: [1, 5], part: ((5 - second) / 5) ** 2 })); // the same glass, once a second
      toDraw = [...mixed([0, 1, 2]).map((pump) => ({ pump, words: String(puzzle.drains[pump].speed) }))]; toDraw.splice(2, 0, { glasses: every });
    }
    for (const one of toDraw) one.canvas = blankPhoto();
    toDraw[0].map = board(-7.95, toDraw[0].canvas); toDraw[1].map = board(-10.05, toDraw[1].canvas); toDraw[2].map = hang(toDraw[2].canvas); // the billboard reads left to right from the lot
    puzzle.pictures = toDraw.slice(3).map(({ canvas }) => canvas);
    first = copyOf(puzzle.fuel); headlights(0); rest(); showFuel(); lights();

    puzzle.handles = PUMPS.at.flatMap((forward, i) => [
      { box: spot([-3.5, forward - 0.36, 1.27], [-2.88, forward + 0.36, 2.2]), get word() { return wordForGlass(i); }, use: () => useGlass(i) },
      { box: spot([-3.45, forward - 0.33, 0.3], [-2.78, forward + 0.33, 1.26]), get word() { return wordForLever(i); }, use: () => useLever(i) },
    ]);
    puzzle.handles.push({ box: spot([-1.0, 7.2, 0.7], [-0.6, 7.75, 1.3]), get word() { return puzzle.solved || trying ? "" : "Turn the key"; }, use: turnKey });
    puzzle.clues = [
      { name: "stationCar", at: place(-0.8, 7.5, 0.95), within: 3, words: "The key is still in it. It must be waiting for fuel." },
      { name: "stationBars", at: place(-2.95, 7.52, 0.45), within: 2.4, words: "Gold bars. One, two, three, four. That is how to tell the pumps apart." },
      ...(kind === "sort" ? [] : [{ name: "stationPlate", at: place(-2.95, 4.6, 0.86), within: 2.4, words: kind === "measure" ? "The plate shows the shape of the glass. How wide, and how tall." : "The big number is a full glass. The small one is what to leave in it." }]),
    ];
  };
  const rest = () => numbers.show(kind === "measure" ? String(puzzle.total) : "\u2013\u2013\u2013");

  // The plates on the pumps: the shape of the glass (Normal), or how much to leave (Genius).
  function drawPlate(i, draw) { const { plate } = pumps[i]; plate.material.map = paper(320, 400, (pen, w, h) => { pen.fillStyle = "#d9cba4"; pen.fillRect(0, 0, w, h); pen.strokeStyle = "#8a5a34"; pen.lineWidth = 10; pen.strokeRect(5, 5, w - 10, h - 10); pen.strokeStyle = pen.fillStyle = "#3a1a10"; pen.textAlign = "center"; pen.textBaseline = "middle"; pen.lineWidth = 7; draw(pen, w, h); }); plate.material.emissiveMap = plate.material.map; plate.visible = true; }
  function drawShape(i, [wide, tall]) {
    drawPlate(i, (pen) => {
      const step = 46, w = wide * step, h = tall * step, x = 185 - w / 2, y = 320 - h;
      pen.fillStyle = "rgba(224,150,40,.55)"; pen.fillRect(x, y, w, h); pen.strokeRect(x, y, w, h); pen.fillStyle = "#3a1a10"; pen.font = lettering(64);
      const arrow = (x1, y1, x2, y2) => { pen.beginPath(); pen.moveTo(x1, y1); pen.lineTo(x2, y2); const a = Math.atan2(y2 - y1, x2 - x1); for (const [px, py, turn] of [[x2, y2, Math.PI], [x1, y1, 0]]) for (const side of [-0.6, 0.6]) { pen.moveTo(px, py); pen.lineTo(px + Math.cos(a + turn + side) * 15, py + Math.sin(a + turn + side) * 15); } pen.stroke(); };
      pen.lineWidth = 5; arrow(x, 338, x + w, 338); arrow(x - 20, y, x - 20, 320); pen.fillText(String(wide), 185, 372); pen.fillText(String(tall), x - 56, y + h / 2);
    });
  }
  function drawDrain(i, { full, leave }) { drawPlate(i, (pen, w) => { pen.font = lettering(120); pen.fillText(String(full), w / 2, 110); pen.beginPath(); pen.moveTo(w / 2, 182); pen.lineTo(w / 2, 250); pen.moveTo(w / 2 - 24, 226); pen.lineTo(w / 2, 252); pen.lineTo(w / 2 + 24, 226); pen.stroke(); pen.font = lettering(84); pen.fillText(String(leave), w / 2, 318); }); }

  // ----- WHAT YOU SEE IN THE GLASSES -----
  function showFuel() {
    seen = copyOf(puzzle.fuel);
    if (kind !== "drain") pumps.forEach(({ glass }, i) => glass?.show(seen[i], puzzle.holds[i]));
  }
  function lights(verdict = null) {
    pumps.forEach((_, i) => {
      const color = puzzle.goal?.[i], layers = puzzle.fuel[i];
      if (kind === "sort") light(i, color && layers.length === 1 && layers[0].color === color && layers[0].amount === 4 ? COLORS[color] : null);
      if (kind === "measure") light(i, i === 2 ? null : "#e8d2a0", i === 3 ? 1.1 : 0.55);
      if (kind === "drain") light(i, i === 3 ? null : verdict ? (verdict[i] ? "#35ff7a" : "#ff3a20") : puzzle.drains[i].isOpen ? "#ffb52e" : "#e8d2a0", verdict || puzzle.drains[i]?.isOpen ? 1.3 : 0.5);
    });
  }

  // ----- POUR -----
  let from = null, flow = null; // the pump you are pouring from, and fuel on its way
  const isBusy = () => flow || trying || puzzle.solved;
  function wordForGlass(i) {
    if (kind === "drain" || isBusy() || !pumps[i].glass) return "";
    if (from === null) return puzzle.fuel[i].length ? "Pour from here" : "";
    return from === i ? "Never mind" : "Pour in here";
  }
  function useGlass(i) {
    if (from === null) { from = i; sound.knob(); return; }
    if (from === i) { from = null; sound.knob(); return; }
    const amount = howMuchPours(puzzle.fuel, puzzle.holds, from, i);
    if (!amount) { sound.touch("glass", 0.4); return say(inside(puzzle.fuel[i]) >= puzzle.holds[i] ? "It is already full." : "It only pours onto its own color.", 3); }
    flow = { from, to: i, amount, left: amount, color: puzzle.fuel[from].at(-1).color };
    puzzle.fuel = pour(puzzle.fuel, puzzle.holds, from, i); from = null; sound.pour(0.9); puzzle.onNoise(0.1);
  }
  function wordForLever(i) {
    if (isBusy()) return "";
    if (kind === "sort") return JSON.stringify(puzzle.fuel) === JSON.stringify(first) ? "" : "Put it all back";
    if (kind === "measure") return i === 2 ? "" : inside(puzzle.fuel[i]) && (i === 3 || inside(puzzle.fuel[i]) === puzzle.holds[i]) ? "Let it all out" : i === 3 ? "" : "Fill it up";
    const drain = puzzle.drains[i]; if (!drain) return "";
    return drain.isOpen ? "Shut it" : drain.level === drain.full ? "Open it" : "Fill it again";
  }
  function useLever(i) {
    const word = wordForLever(i); pumps[i].pulled = 1; from = null; sound.crank(); lights();
    if (word === "Put it all back") { puzzle.fuel = copyOf(first); sound.pour(1.4); }
    if (word === "Fill it up") { puzzle.fuel[i] = [{ color: "gold", amount: puzzle.holds[i] }]; sound.pour(1.2); }
    if (word === "Let it all out") { puzzle.fuel[i] = []; sound.pour(1.2); }
    if (kind !== "drain") { showFuel(); return lights(); }
    const drain = puzzle.drains[i];
    if (word === "Open it") { drain.isOpen = true; drain.openFor = 0; drain.ticks = 0; }
    if (word === "Shut it") { drain.isOpen = false; sound.clang(); }
    if (word === "Fill it again") { drain.level = drain.full; drain.openFor = 0; sound.pour(1.4); }
    lights();
  }
  const howFull = ({ root, bite }, seconds) => Math.max(0, root - bite * seconds) ** 2;
  const isShutRight = (drain) => !drain.isOpen && Math.abs(drain.openFor - drain.seconds) <= CLOSE_ENOUGH;

  // ----- TURN THE KEY -----
  let trying = null, opening = 0;
  const isRight = () => (kind === "drain" ? puzzle.drains.every(isShutRight) : puzzle.isDone(puzzle.fuel));
  function turnKey() { trying = { time: 0 }; from = null; if (kind === "drain") for (const drain of puzzle.drains) drain.isOpen = false; sound.engine(isRight()); puzzle.onNoise(1); }
  function answer(onWrong, onSolved) {
    trying = null;
    if (isRight()) { puzzle.solved = true; headlights(1); if (kind === "drain") lights([true, true, true]); sound.aligned(); onSolved(); return say("The car is running. Its lights are on the door.", 6); }
    onWrong(); headlights(0);
    if (kind === "sort") say("It coughs and dies. The lamps show which pumps are right.", 5);
    if (kind === "measure") { const got = inside(puzzle.fuel[3]); numbers.show(String(got)); setTimeout(() => { if (!puzzle.solved) rest(); }, 3200); puzzle.fuel[3] = []; showFuel(); say(!got ? "Nothing in it. The car drinks from the pump with four bars." : got > puzzle.total ? "Too much. It floods and dies." : "Not enough. It coughs and dies.", 5); }
    if (kind === "drain") { lights(puzzle.drains.map(isShutRight)); setTimeout(() => { if (!puzzle.solved) lights(); }, 5000); say("It coughs and dies. Green pumps were right. Red ones were not.", 6); }
  }

  // ----- WHAT THE GAME ASKS EVERY PUZZLE -----
  puzzle.pieceYouSee = () => null; puzzle.nameOf = () => ""; puzzle.take = () => {}; puzzle.putDown = () => {}; puzzle.holdIt = () => {};
  puzzle.dropIt = () => { player.carrying.length = 0; };
  puzzle.whereWouldItGo = () => ({ word: "" }); puzzle.floorHeight = () => 0;
  puzzle.isLit = (x, forward) => puzzle.solved && Math.abs(x) < 1.6 && forward > 9.6 && forward < 14; // in the headlights
  puzzle.stage = () => (puzzle.solved ? "leave" : isRight() ? "key" : "fuel");
  puzzle.progress = () => puzzle.stage() + JSON.stringify(puzzle.fuel) + (puzzle.drains?.map(({ openFor }) => Math.round(openFor)) ?? "");
  const BARS = ["one gold bar", "two gold bars", "three gold bars", "four gold bars"];
  puzzle.hints = () => {
    const { goal, shapes, holds, total, drains } = puzzle;
    return {
      fuel: {
        sort: ["Give every color its own glass.", "You can pour onto the same color, or into an empty glass.", "The pictures show which color goes in which pump. Two are on the billboard.",
          ...(goal ?? []).map((color, i) => (color ? `The pump with ${BARS[i]} is for ${color}.` : `The pump with ${BARS[i]} ends up empty.`)), "Stuck? Any lever starts it over. Try to empty one glass first."],
        measure: ["Get the number in lights into the pump with four gold bars.", "How much a glass holds: width times width times height.", "The first two pumps only fill to the top. So pour between them.",
          ...(shapes ? [`The first pump holds ${holds[0]}. The second holds ${holds[1]}.`, `Fill the big one and pour it into the small one. That leaves ${Math.abs(holds[0] - holds[1])}.`, `Keep adding to the last pump until it has ${total}.`] : [])],
        drain: ["Shut each pump when it is down to the small number.", "Take the square root of both numbers on the plate.", "The root drops by the same amount every tick.", "That amount is the speed under the picture, divided by twice the first root.",
          ...(drains ?? []).map(({ full, leave, seconds }, i) => `Pump ${i + 1}: from ${full} down to ${leave} takes ${seconds} ticks.`)],
      }[kind],
      key: ["It has what it wants. Turn the key in the car."],
      leave: ["The door in front of the car is open. Go in."],
    }[puzzle.stage()];
  };

  // ----- EVERY MOMENT -----
  puzzle.update = (seconds, onWrong, onSolved) => {
    if (flow) { // fuel runs from one glass to the other
      const step = Math.min(flow.left, (flow.amount * seconds) / 0.9); flow.left -= step;
      const top = seen[flow.from].at(-1); if (top) top.amount = Math.max(0, top.amount - step);
      const under = seen[flow.to].at(-1); under?.color === flow.color ? (under.amount += step) : seen[flow.to].push({ color: flow.color, amount: step });
      for (const i of [flow.from, flow.to]) pumps[i].glass.show(seen[i], puzzle.holds[i]);
      if (flow.left <= 1e-6) { flow = null; showFuel(); lights(); }
    }
    if (kind === "drain") for (const drain of puzzle.drains) if (drain.isOpen) {
      drain.openFor += seconds; drain.level = howFull(drain, drain.openFor);
      if (Math.floor(drain.openFor) > drain.ticks) { drain.ticks++; sound.tick(); sound.tick(); } // once a second
    }
    pumps.forEach((pump, i) => {
      const goal = from === i ? 0.09 : 0; pump.lift += (goal - pump.lift) * Math.min(1, seconds * 9); // its lid comes up when you pour from it
      pump.cap.position.y = (pump.glass?.tall ?? 0.01) + pump.lift;
      if (pump.pulled > 0) { pump.pulled = Math.max(0, pump.pulled - seconds * 1.6); pump.lever.rotation.x = Math.sin(pump.pulled * Math.PI) * 1.0; }
    });
    if (trying) { trying.time += seconds; headlights(trying.time > 0.3 ? 0.25 + 0.25 * Math.sin(trying.time * 34) : 0); parts.key.rotation.z = Math.min(1, trying.time * 4) * 0.8; if (trying.time > 1.7) { parts.key.rotation.z = 0; answer(onWrong, onSolved); } }
    if (puzzle.solved && opening < 1) { // the door rolls up into the wall
      opening = Math.min(1, opening + seconds / 4.5); const eased = opening * opening * (3 - 2 * opening);
      parts.door.position.y = eased * 2.74; parts.door.scale.y = 1 - eased * 0.97; headlights(0.92 + 0.08 * Math.sin(opening * 90));
    }
  };
  return puzzle;
}
