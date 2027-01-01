// =====================================================================
// MARKET — a grocery store with nobody in it
// =====================================================================
// How it is solved (stop here if you want to solve it yourself!):
//   One checkout still works. Find the five kinds of goods, fill the five
//   places on its belt, and pull the lever. If it likes what it gets,
//   the cold room at the back of the store opens.
//   Simple: it takes them in one order. Each picture shows two neighbors,
//     so four pictures link all five together.
//   Normal: the window shows a number. Nothing has a price on it, but the
//     pictures show what other people paid. Work out each price, then find
//     five things that add up to the number.
//   Genius: everything loses something while it rides. The curve in each
//     picture is how FAST it loses, so the area under it is how MUCH.
//     The belt starts from rest and speeds up, so a thing d away arrives
//     after the square root of d seconds. Find the order that loses least.
import * as THREE from "three";
import { GLTFLoader } from "../lib/GLTFLoader.js";
import { place } from "./room.js";
import { paper, lettering, createNumbers } from "./papers.js";
import { createPhotographer, blankPhoto, setTable, writeBelow } from "./photos.js";

const pick = (low, high) => low + Math.floor(Math.random() * (high - low + 1));
const oneOf = (list) => list[pick(0, list.length - 1)];
const mixed = (list) => list.map((one) => [Math.random(), one]).sort((a, b) => a[0] - b[0]).map(([, one]) => one);
const QUARTER = Math.PI / 2;

export const GOODS = ["milk", "can", "bread", "apple", "fish"];
const NAMES = { milk: "milk", can: "a can", bread: "bread", apple: "an apple", fish: "a fish" };
const PLACES_ON_BELT = 5;

// Where things are: [left/right, forward, height]
const BELT = { x: 3.2, top: 0.88, mouth: 6.45 };
const EVEN = [0.3, 0.8, 1.3, 1.8, 2.3]; // how far each place is from the mouth, in meters
const SQUARES = [1, 4, 9, 16, 25]; // Genius: the same, in tenths of a meter
const BELT_SPEED = 0.8;

// ----- NORMAL: prices nobody wrote down -----
// Every way to choose five things from four kinds.
function* fives(kinds, left = PLACES_ON_BELT) { if (kinds === 1) return yield [left]; for (let n = 0; n <= left; n++) for (const rest of fives(kinds - 1, left - n)) yield [n, ...rest]; }
const FIVES = [...fives(4)];
const cost = (basket, prices) => basket.reduce((sum, count, i) => sum + count * prices[i], 0);
function makePrices() {
  for (;;) {
    const prices = mixed([2, 3, 4, 5, 6, 7, 8, 9]).slice(0, 4), answer = oneOf(FIVES.filter((five) => Math.max(...five) <= 2)), total = cost(answer, prices);
    if (FIVES.filter((five) => cost(five, prices) === total).length > 1) continue; // only one answer
    // Two pictures that differ by one thing, then one new thing at a time.
    const pictures = [[2, 1, 0, 0], [1, 1, 0, 0], [0, 1, 2, 0], [1, 0, 1, 1]];
    return { prices, answer, total, pictures: pictures.map((basket) => ({ basket, total: cost(basket, prices) })) };
  }
}

// ----- GENIUS: how fast each thing goes bad -----
// rate(t) is a straight line: start + slope x t. What is lost by time t is the area under it.
const lost = ({ start, slope }, t) => start * t + (slope * t * t) / 2;
const everyOrder = (list) => (list.length < 2 ? [list] : list.flatMap((one, i) => everyOrder([...list.slice(0, i), ...list.slice(i + 1)]).map((rest) => [one, ...rest])));
const ORDERS = everyOrder(GOODS);
function makeRates() {
  for (;;) {
    const rates = { milk: { start: oneOf([10, 12, 14]), slope: -2 }, can: { start: oneOf([1, 2]), slope: 0 }, bread: { start: oneOf([3, 5, 7, 8]), slope: 0 }, apple: { start: oneOf([0, 1, 2]), slope: 2 }, fish: { start: oneOf([0, 1]), slope: oneOf([4, 6]) } };
    const totals = ORDERS.map((order) => order.reduce((sum, name, i) => sum + lost(rates[name], i + 1), 0)), least = Math.min(...totals);
    if (totals.filter((total) => total === least).length === 1) return { rates, total: least, answer: ORDERS[totals.indexOf(least)] };
  }
}

export async function loadMarket() { return (await new GLTFLoader().loadAsync("./market/things.glb")).scene; }

export function createMarket(scene, loaded, player, sound, say) {
  const puzzle = { solved: false, pieces: [], isWeighed: true, level: null, onNoise: () => {}, frames: {}, handles: [], clues: [], pictures: [], belt: Array(PLACES_ON_BELT).fill(null), have: [] };
  const S = loaded.surfaces, parts = {};

  // ----- SURFACES -----
  const skin = (from, shine) => { const one = from.clone(); one.lightMap = null; one.envMapIntensity = shine; return one; };
  const skins = Object.fromEntries(["gold", "beam", "dark", "velvet", "wood"].map((name) => [name, skin(S[name], 1.5)]));
  skins.goods = skin(S.goods, 2.2);
  for (const part of [...loaded.extra.children]) parts[part.name] = part;
  loaded.extra.traverse((part) => { if (part.isMesh) part.material = skins[part.material.name] ?? skins.beam; });
  for (const name of GOODS) loaded.extra.remove(parts[name]); // these are only patterns to copy from
  scene.add(loaded.extra);
  const start = Object.fromEntries(Object.entries(parts).map(([name, part]) => [name, part.position.clone()]));
  const turnOf = (name) => (name === "fish" ? -0.7 : -QUARTER); // a fish lies at an angle, so it fits its place
  const copyOf = (name) => { const one = parts[name].clone(); one.rotation.y = turnOf(name); return one; }; // facing whoever is buying

  // One of each kind for every place on the belt, and one of each for the basket.
  const onBelt = Array.from({ length: PLACES_ON_BELT }, () => Object.fromEntries(GOODS.map((name) => { const one = copyOf(name); one.visible = false; scene.add(one); return [name, one]; })));
  const inBasket = Object.fromEntries(GOODS.map((name) => { const one = copyOf(name); one.visible = false; scene.add(one); return [name, one]; })); // where they sit: see holdIt

  // ----- THE BELT -----
  let distances = EVEN;
  const spotAt = (away) => place(BELT.x, BELT.mouth - away, BELT.top);
  const flat = (wide, high, map, color = "#fff") => { const one = new THREE.Mesh(new THREE.PlaneGeometry(wide, high), new THREE.MeshBasicMaterial({ map, color, transparent: true, depthWrite: false })); scene.add(one); return one; };
  const tray = paper(128, 128, (pen) => { pen.clearRect(0, 0, 128, 128); pen.strokeStyle = "#fff"; pen.lineWidth = 5; pen.setLineDash([22, 12]); pen.strokeRect(8, 8, 112, 112); });
  const trays = EVEN.map(() => { const one = flat(0.42, 0.25, tray, "#8d866f"); one.rotation.x = -QUARTER; return one; });
  // Genius: how far each place is, painted on the belt beside it.
  const marks = SQUARES.map((away) => { const one = flat(0.11, 0.11, paper(96, 96, (pen) => { pen.clearRect(0, 0, 96, 96); pen.fillStyle = "#fff"; pen.font = lettering(64); pen.textAlign = "center"; pen.textBaseline = "middle"; pen.fillText(String(away), 48, 52); }), "#e8d9a4"); one.rotation.set(-QUARTER, 0, -QUARTER); return one; });
  // A little lamp for each place. It turns green when the checkout likes what went by.
  const bulb = new THREE.SphereGeometry(0.018, 16, 12), lamps = EVEN.map(() => { const one = new THREE.Mesh(bulb, new THREE.MeshBasicMaterial()); scene.add(one); return one; });
  const OFF = new THREE.Color("#1c1712"), GREEN = new THREE.Color("#35ff7a").multiplyScalar(1.6), RED = new THREE.Color("#ff3a20").multiplyScalar(1.6);
  const allLamps = (color) => lamps.forEach((lamp) => lamp.material.color.copy(color));

  // The window on the checkout.
  const numbers = createNumbers(), glowing = numbers.surface, show = numbers.show;
  for (const [at, turn] of [[[BELT.x - 0.372, 6.86, 1.53], -QUARTER], [[BELT.x, 6.5, 1.775], 0]]) { // one faces you, one faces the front door
    const glass = new THREE.Mesh(new THREE.PlaneGeometry(0.46, 0.158), glowing), box = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.215, 0.05), skins.dark);
    glass.position.copy(place(...at)); glass.rotation.y = box.rotation.y = turn; box.position.copy(glass.position); const out = new THREE.Vector3(Math.sin(turn), 0, Math.cos(turn)); box.position.addScaledVector(out, -0.027); scene.add(glass, box);
  }
  const shine = new THREE.PointLight("#ff8a40", 0.8, 2.4, 1.6); shine.position.copy(place(2.5, 6.6, 1.5)); scene.add(shine);

  // ----- PICTURES -----
  // Two hang on the walls in gold frames. The rest are hidden in things you open.
  for (const [name, at, faces] of [["fruit", [-7.965, 7.1, 1.62], 90], ["desk", [-10.5, 7.375, 1.72], 0]]) {
    const frame = new THREE.Group(); frame.add(new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.99, 0.04), skins.gold));
    frame.position.copy(place(...at)); frame.rotation.y = (faces * Math.PI) / 180; frame.userData.wide = 0.86; scene.add(frame); puzzle.frames[name] = frame;
  }
  function hang(name, canvas) {
    const map = new THREE.CanvasTexture(canvas); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8;
    const painting = new THREE.Mesh(new THREE.PlaneGeometry(0.74, 0.868), new THREE.MeshStandardMaterial({ map, roughness: 0.75, envMapIntensity: 0.9, emissiveMap: map, emissive: "#ffe9c8", emissiveIntensity: 0.2 }));
    painting.position.z = 0.022; puzzle.frames[name].add(painting); return map;
  }
  function groceries(names) { // on a dark table, ready for their picture
    const table = setTable(scene.environment, S.wood);
    names.forEach((name, i) => { const one = parts[name].clone(); one.position.set((i - (names.length - 1) / 2) * 0.2, 0, (i % 2) * 0.05); one.rotation.y = (i % 2 ? -0.2 : 0.2); if (name === "bread") one.rotation.y = 0.9; if (name === "fish") one.position.z += 0.08; one.scale.setScalar(name === "fish" ? 0.62 : 0.95); table.studio.add(one); });
    return table;
  }
  // How fast it goes bad, second by second. The shaded part is what is gone.
  function drawRate(canvas, { start: from, slope }) {
    const ink = canvas.getContext("2d"), top = 300, bottom = 612, left = 96, right = 530, highest = Math.max(from, from + slope * 5), across = (t) => left + ((right - left) * t) / 5, up = (rate) => bottom - ((bottom - top - 16) * rate) / highest;
    ink.fillStyle = "#e9e1cc"; ink.fillRect(0, top - 26, 580, 680);
    ink.strokeStyle = "rgba(74,31,18,.22)"; ink.lineWidth = 2; const step = highest > 12 ? 5 : highest > 5 ? 2 : 1;
    ink.fillStyle = "#4a1f12"; ink.font = lettering(30); ink.textBaseline = "middle";
    for (let t = 0; t <= 5; t++) { ink.beginPath(); ink.moveTo(across(t), top); ink.lineTo(across(t), bottom); ink.stroke(); ink.textAlign = "center"; if (t) ink.fillText(String(t), across(t), bottom + 30); }
    for (let rate = 0; rate <= highest; rate += step) { ink.beginPath(); ink.moveTo(left, up(rate)); ink.lineTo(right, up(rate)); ink.stroke(); ink.textAlign = "right"; ink.fillText(String(rate), left - 14, up(rate)); }
    ink.fillStyle = "rgba(168,64,44,.38)"; ink.beginPath(); ink.moveTo(across(0), bottom); ink.lineTo(across(0), up(from)); ink.lineTo(across(5), up(from + slope * 5)); ink.lineTo(across(5), bottom); ink.fill();
    ink.strokeStyle = "#a8402c"; ink.lineWidth = 7; ink.beginPath(); ink.moveTo(across(0), up(from)); ink.lineTo(across(5), up(from + slope * 5)); ink.stroke();
  }
  let toDraw = []; // pictures to make as soon as there is something to draw with
  puzzle.beforeDraw = (renderer) => {
    if (!toDraw.length) return;
    const photographer = createPhotographer(renderer), wasSeen = onBelt.map((kinds) => GOODS.map((name) => kinds[name].visible));
    for (const { canvas, neighbors, names, words, rate, map, isPainting } of toDraw) {
      if (neighbors) { // two things on the real belt, on their way to the dark end
        onBelt.forEach((kinds) => GOODS.forEach((name) => { kinds[name].visible = false; })); trays.forEach((one) => { one.visible = false; });
        neighbors.forEach((name, i) => { const one = onBelt[i][name]; one.visible = true; one.position.copy(spotAt(0.62 + i * 0.42)); });
        photographer.take(scene, canvas, place(1.75, 5.55, 1.68), place(3.2, 5.98, 0.95), 52);
        trays.forEach((one) => { one.visible = true; });
      } else {
        const { studio, finish } = groceries(names), many = names.length;
        if (rate) photographer.take(studio, canvas, new THREE.Vector3(0.1, 0.46, 1.05), new THREE.Vector3(0, -0.075, 0), 38); // sits high, above its curve
        else photographer.take(studio, canvas, new THREE.Vector3(0.12, 0.5, 0.85 + many * 0.06), new THREE.Vector3(0, 0.09, 0), 42);
        finish(); if (rate) drawRate(canvas, rate); else writeBelow(canvas, words, isPainting ? "#e8d3a0" : "#4a1f12");
      }
      if (map) map.needsUpdate = true;
    }
    onBelt.forEach((kinds, i) => GOODS.forEach((name, j) => { kinds[name].visible = wasSeen[i][j]; }));
    photographer.finish(); toDraw = []; layOut();
  };

  // ----- START A LEVEL -----
  const spot = ([x0, y0, z0], [x1, y1, z1]) => new THREE.Box3().setFromPoints([place(x0, y0, z0), place(x1, y1, z1)]);
  puzzle.begin = (level) => {
    puzzle.level = level; const { kind } = level.market;
    if (kind === "order") { const answer = mixed(GOODS); puzzle.answer = answer; toDraw = mixed([0, 1, 2, 3]).map((i) => ({ neighbors: [answer[i], answer[i + 1]] })); }
    if (kind === "total") {
      const kinds = mixed(GOODS).slice(0, 4), bill = makePrices(); Object.assign(puzzle, { kinds, total: bill.total, prices: { ...Object.fromEntries(GOODS.map((name) => [name, bill.total])), ...Object.fromEntries(kinds.map((name, i) => [name, bill.prices[i]])) } }); // the kind that is in no picture always costs too much
      puzzle.answer = bill.answer.flatMap((count, i) => Array(count).fill(kinds[i]));
      toDraw = bill.pictures.map(({ basket, total }) => ({ names: basket.flatMap((count, i) => Array(count).fill(kinds[i])), words: String(total) }));
    }
    if (kind === "belt") { const { rates, total, answer } = makeRates(); Object.assign(puzzle, { rates, total, answer }); toDraw = mixed(GOODS).map((name) => ({ names: [name], rate: rates[name] })); }
    toDraw.forEach((one, i) => { one.isPainting = i < 2 && kind !== "belt"; one.canvas = blankPhoto(one.isPainting ? "#2b1d10" : undefined); }); // the first two are painted, and hang on walls
    toDraw[0].map = hang("fruit", toDraw[0].canvas); toDraw[1].map = hang("desk", toDraw[1].canvas);
    puzzle.pictures = toDraw.slice(2).map(({ canvas }) => canvas);

    distances = kind === "belt" ? SQUARES.map((n) => n / 10) : EVEN;
    trays.forEach((one, i) => { one.position.copy(spotAt(distances[i])).y += 0.0025; });
    marks.forEach((one, i) => { one.visible = kind === "belt"; one.position.copy(place(BELT.x - 0.275, BELT.mouth - distances[i], BELT.top + 0.003)); });
    lamps.forEach((one, i) => one.position.copy(place(BELT.x - 0.385, BELT.mouth - distances[i], 0.918))); allLamps(OFF);
    rest(); layOut();

    // What you can use: the goods on the shelves, the places on the belt, and the lever.
    const FROM = { milk: spot([7.02, 10.65, 0.92], [7.7, 11.6, 1.75]), can: spot([1.5, 7.65, 0.5], [2.4, 8.55, 1.4]), bread: spot([7.2, 3.9, 0.15], [7.8, 6.15, 1.75]), apple: spot([-8, 10.15, 0.55], [-7.0, 12.8, 1.1]), fish: spot([-6.8, 16.36, 0.85], [-4.1, 17.2, 1.2]) };
    puzzle.handles = GOODS.map((name) => ({ name, box: FROM[name], get word() { return puzzle.have.includes(name) || (name === "milk" && !milkDoor()?.goal) ? "" : `Take ${NAMES[name]}`; }, use: () => take(name) }));
    distances.forEach((away, i) => { const reach = kind === "belt" && i < 2 ? 0.14 : 0.2; puzzle.handles.push({ box: spot([BELT.x - 0.4, BELT.mouth - away - reach, 0.84], [BELT.x + 0.36, BELT.mouth - away + reach, 1.14]), get word() { return wordFor(i); }, use: () => change(i) }); });
    puzzle.handles.push({ box: spot([2.54, 6.48, 1.25], [2.8, 6.76, 1.56]), get word() { return puzzle.solved || run ? "" : "Pull the lever"; }, use: pull });
    puzzle.clues = [
      { name: "marketBelt", at: place(BELT.x, 5.2, 0.9), within: 2.6, words: "Five places on the belt. The dark end takes the first one first." },
      ...(kind === "order" ? [] : [{ name: "marketWindow", at: place(2.83, 6.86, 1.53), within: 2.6, words: "The window is still lit. It is waiting for that number." }]),
    ];
  };
  const milkDoor = () => puzzle.things?.openers.find((it) => it.name === "milkDoor");
  const rest = () => show(puzzle.level.market.kind === "order" ? "\u2013\u2013\u2013\u2013\u2013" : String(puzzle.total));

  // ----- TAKE, AND PUT ON THE BELT -----
  // Once you have found something, there is plenty more where it came from.
  function take(name) {
    puzzle.have.push(name); sound.woodUp();
    say(puzzle.have.length === 1 ? `You take ${NAMES[name]}. There is a basket at the checkout for it.` : puzzle.have.length === GOODS.length ? "That is one of everything." : `You take ${NAMES[name]}.`, 4);
  }
  // Normal: touch a place again and again to go through what you have. The same thing can go down twice.
  // Simple and Genius: there is one of each. Put them all down, then trade places until the order is right.
  const mayRepeat = () => puzzle.level.market.kind === "total";
  let inHand = null;
  const leftInBasket = () => puzzle.have.filter((name) => name !== inHand && !puzzle.belt.includes(name));
  function nextFor(i) { const choices = [null, ...GOODS.filter((name) => puzzle.have.includes(name))]; return choices[(choices.indexOf(puzzle.belt[i]) + 1) % choices.length]; }
  function wordFor(i) {
    const here = puzzle.belt[i];
    if (run || puzzle.solved || !puzzle.have.length) return "";
    if (mayRepeat()) { const next = nextFor(i); return !next ? "Take it back" : `${here ? "Change to" : "Put down"} ${NAMES[next]}`; }
    if (inHand) return here ? `Trade for ${NAMES[here]}` : `Put down ${NAMES[inHand]}`;
    return here ? `Pick up ${NAMES[here]}` : leftInBasket().length ? `Put down ${NAMES[leftInBasket()[0]]}` : "";
  }
  function change(i) {
    if (mayRepeat()) puzzle.belt[i] = nextFor(i);
    else if (inHand || puzzle.belt[i]) [inHand, puzzle.belt[i]] = [puzzle.belt[i], inHand];
    else puzzle.belt[i] = leftInBasket()[0] ?? null;
    allLamps(OFF); puzzle.belt[i] ? sound.woodDown() : sound.woodUp(); layOut();
  }
  // The basket shows what you have not put down yet. What you picked up stays in front of you.
  puzzle.holdIt = (camera) => GOODS.forEach((name, i) => {
    const one = inBasket[name], isHeld = name === inHand;
    one.visible = isHeld || (puzzle.have.includes(name) && (mayRepeat() || !puzzle.belt.includes(name)));
    one.scale.setScalar(isHeld ? 0.42 : 0.85); one.rotation.y = isHeld ? player.turn + 0.3 : turnOf(name);
    if (isHeld) one.position.set(-0.2, -0.2 + Math.sin(player.walked * 4.4) * 0.004, -0.5).applyMatrix4(camera.matrixWorld);
    else one.position.copy(place(BELT.x - 0.2 + i * 0.1, 3.93 + (i % 2 ? 0.05 : -0.05), 0.89));
  });
  function layOut(moved = () => 0) { // show what is on the belt, moved along by so many meters
    onBelt.forEach((kinds, i) => GOODS.forEach((name) => { const away = distances[i] - moved(i); kinds[name].visible = puzzle.belt[i] === name && away > -0.12; kinds[name].position.copy(spotAt(away)); }));
  }

  // ----- PULL THE LEVER -----
  let run = null, pulled = 0, opening = 0;
  const comesTo = () => puzzle.belt.reduce((sum, name, i) => sum + (puzzle.level.market.kind === "total" ? puzzle.prices[name] : lost(puzzle.rates[name], i + 1)), 0);
  function pull() {
    pulled = 1; sound.crank(); puzzle.onNoise(0.6);
    if (puzzle.belt.includes(null)) return say("The belt will not move until every place is full.", 4);
    allLamps(OFF); run = { time: 0, taken: 0, sum: 0, back: 0, moved: 0 }; if (puzzle.level.market.kind !== "order") show("0");
  }
  // Genius: from rest, two faster every second. That covers time x time.
  const traveled = (time) => (puzzle.level.market.kind === "belt" ? (time * time) / 10 : time * BELT_SPEED);
  function ride(seconds, onWrong, onSolved) {
    if (run.back) { // spit it all out again
      run.moved = Math.max(0, run.moved - seconds * 2.4); layOut(() => run.moved);
      if (!run.moved) { run = null; layOut(); setTimeout(() => { if (!run && !puzzle.solved) rest(); }, 2600); }
      return;
    }
    run.time += seconds; run.moved = traveled(run.time); layOut(() => run.moved);
    const i = run.taken, name = puzzle.belt[i], { kind } = puzzle.level.market;
    if (i < PLACES_ON_BELT && run.moved >= distances[i]) { // one more goes into the dark
      run.taken++; const isWelcome = kind !== "order" || name === puzzle.answer[i];
      if (kind === "total") run.sum += puzzle.prices[name];
      if (kind === "belt") run.sum += lost(puzzle.rates[name], i + 1);
      if (kind !== "order") show(String(run.sum));
      lamps[i].material.color.copy(isWelcome ? GREEN : RED); isWelcome ? sound.bell(i % 4) : sound.clang();
      if (!isWelcome) return fail("It takes the first ones, then stops. That one was too soon.", onWrong, i === 0 ? "It will not start with that one." : null);
    }
    if (run.taken === PLACES_ON_BELT && run.moved > distances.at(-1) + 0.25) {
      if (kind !== "order" && run.sum !== puzzle.total) { allLamps(RED); return fail(run.sum > puzzle.total ? "Too much. It gives everything back." : "Too little. It gives everything back.", onWrong); }
      allLamps(GREEN); puzzle.solved = true; run = null; sound.aligned(); onSolved(); say("Something heavy moves at the back of the store.", 6);
    }
  }
  function fail(words, onWrong, instead = null) { run.back = 1; onWrong(); say(instead ?? words, 5); }

  // ----- WHAT THE GAME ASKS EVERY PUZZLE -----
  puzzle.pieceYouSee = () => null; puzzle.nameOf = () => ""; puzzle.take = () => {}; puzzle.putDown = () => {};
  puzzle.dropIt = () => { player.carrying.length = 0; };
  puzzle.whereWouldItGo = () => ({ word: "" }); puzzle.floorHeight = () => 0; puzzle.isLit = () => false;
  const isRight = () => !puzzle.belt.includes(null) && (puzzle.level.market.kind === "order" ? puzzle.belt.every((name, i) => name === puzzle.answer[i]) : puzzle.belt.every((name) => name) && comesTo() === puzzle.total);
  const needed = () => [...new Set(puzzle.answer)].filter((name) => !puzzle.have.includes(name));
  puzzle.stage = () => (puzzle.solved ? "leave" : needed().length ? "find" : isRight() ? "pull" : "fill");
  puzzle.progress = () => puzzle.stage() + puzzle.have.length + puzzle.belt.join();
  const WHERE = { milk: "The milk is behind the middle glass door, on the right.", can: "The cans are piled up where the long shelves begin.", bread: "The bread is on the wooden rack, behind the checkout.", apple: "The apples are in the boxes along the left wall.", fish: "The fish is on the ice, at the back on the left." };
  puzzle.hints = () => {
    const { answer, prices, rates } = puzzle, { kind } = puzzle.level.market, first = answer[0], last = answer.at(-1);
    return {
      find: ["Find five things: milk, a can, bread, an apple, a fish.", ...needed().map((name) => WHERE[name])],
      fill: {
        order: ["Put the five things on the belt in the right order.", "Each picture shows two that go together. The darker end goes first.", "Link the pictures, like a chain.", `The checkout starts with ${NAMES[first]}.`, `It ends with ${NAMES[last]}.`, `The order is ${answer.map((name) => NAMES[name]).join(", ")}.`],
        total: ["Put five things on the belt that add up to the number in the window.", "The number under a picture is what all of it costs.", "Find two pictures that are almost the same. The extra thing costs the difference.", ...(prices ? Object.entries(prices).filter(([name]) => puzzle.kinds.includes(name)).map(([name, price]) => `${NAMES[name][0].toUpperCase() + NAMES[name].slice(1)} costs ${price}.`) : []), `Put down ${answer.map((name) => NAMES[name]).join(", ")}.`],
        belt: ["Put the things that spoil least at the back.", "The five places arrive after 1, 2, 3, 4 and 5 seconds.", "The area under a curve is how much is lost. Work it out for each second.", ...(rates ? [`What can wait the longest is ${NAMES[last]}.`] : []), `The order is ${answer.map((name) => NAMES[name]).join(", ")}.`],
      }[kind],
      pull: ["The belt is full. Pull the lever."],
      leave: ["The steel doors at the back are open. Go in."],
    }[puzzle.stage()];
  };

  // ----- EVERY MOMENT -----
  puzzle.update = (seconds, onWrong, onSolved) => {
    if (run) ride(seconds, onWrong, onSolved);
    if (pulled > 0) { pulled = Math.max(0, pulled - seconds * 1.6); parts.lever.rotation.x = -Math.sin(pulled * Math.PI) * 1.1; }
    if (puzzle.solved && opening < 1) { // the cold room doors roll apart
      opening = Math.min(1, opening + seconds / 4); const eased = opening * opening * (3 - 2 * opening);
      parts.doorLeft.position.x = start.doorLeft.x - eased * 1.5; parts.doorRight.position.x = start.doorRight.x + eased * 1.5;
    }
  };
  return puzzle;
}
