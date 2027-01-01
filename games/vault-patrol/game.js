// =====================================================================
// VAULT PATROL — set the traps, then hope
// =====================================================================
// By day you place the dogs' traps. By night the raccoons walk in, one
// step at a time, along the shortest way to the vault. Nobody moves a trap
// after dark. If the sun comes up first, the treats are safe.
import { $, begin, say, sound, clamp, mix, loadPicture } from "../kit/kit.js";

// ----- THE THREE DOGS -----
const DOGS = {
  popcorn: { name: "Cody", trap: "Popcorn", does: "The first one stops to eat for 5 steps.", picture: "../../assets/images/brand/merch/d-halo-pup.webp" },
  paperwork: { name: "Harrison", trap: "Paperwork", does: "Everyone goes back to the window to sign. Once each.", picture: "../../assets/images/brand/profits-dog.webp" },
  airlock: { name: "Dusty", trap: "Airlock", does: "Launches one. Then it needs 4 steps to reload.", picture: "../../assets/images/brand/merch/s-astro-pup.webp" },
};
const EATS = 5, RELOADS = 4, STEP = 0.42; // steps to eat, steps to reload, seconds for one step

// ----- THE THREE NIGHTS -----
// # wall   . floor   1 2 3 windows the raccoons climb in through   V the vault
// raccoons: [which window, at which step]
export const NIGHTS = [
  { map: ["#1###2#", "#.###.#", "#.....#", "###.###", "#.....#", "#.###.#", "#...#.#", "###.V.#", "#######"], raccoons: [[1, 0], [2, 3], [1, 5]], traps: { popcorn: 1, airlock: 1 }, dawn: 20, says: "Three raccoons. Two traps. Start with the airlock." },
  { map: ["#1#2#3#", "#.#.#.#", "#.#...#", "#...#.#", "###.#.#", "#...#.#", "#.###.#", "#..V..#", "#######"], raccoons: [[1, 0], [3, 1], [2, 3], [3, 5], [1, 6]], traps: { popcorn: 1, paperwork: 1, airlock: 2 }, dawn: 27, says: "Three windows tonight. Harrison brought forms." },
  { map: ["#1###2###3#", "#.###.###.#", "#...#...#.#", "###.###.#.#", "#...#...#.#", "#.###.###.#", "#.........#", "#####.#####", "#...#.#...#", "#.#...#.#.#", "#.###.###.#", "#....V....#", "###########"], raccoons: [[2, 0], [1, 1], [3, 2], [2, 4], [3, 5], [1, 6], [2, 8]], traps: { popcorn: 2, paperwork: 1, airlock: 2 }, dawn: 48, says: "Word got out. All of them are coming." },
];

// ----- THE RULES, without any drawing -----
const keyOf = (x, y) => x + "," + y;
export function readMap({ map }) {
  const windows = {}; let vault = null;
  map.forEach((row, y) => [...row].forEach((tile, x) => { if ("123".includes(tile)) windows[tile] = [x, y]; if (tile === "V") vault = [x, y]; }));
  // How many steps every tile is from the vault.
  const far = new Map([[keyOf(...vault), 0]]), waiting = [vault];
  while (waiting.length) { const [x, y] = waiting.shift(); for (const [a, b] of [[x, y + 1], [x - 1, y], [x + 1, y], [x, y - 1]]) if ((map[b]?.[a] ?? "#") !== "#" && !far.has(keyOf(a, b))) { far.set(keyOf(a, b), far.get(keyOf(x, y)) + 1); waiting.push([a, b]); } }
  const nextFrom = ([x, y]) => [[x, y + 1], [x - 1, y], [x + 1, y], [x, y - 1]].find(([a, b]) => far.get(keyOf(a, b)) === far.get(keyOf(x, y)) - 1);
  const routes = Object.fromEntries(Object.entries(windows).map(([name, start]) => { const route = [start]; while (keyOf(...route.at(-1)) !== keyOf(...vault)) route.push(nextFrom(route.at(-1))); return [name, route]; }));
  return { vault, windows, routes, canHold: (x, y) => map[y]?.[x] === "." };
}
// A night is a list of raccoons and traps. step() moves everything once and tells what happened.
export function startNight(night, plan, traps) {
  return { clock: 0, dawn: night.dawn, traps: new Map(Object.entries(traps).map(([spot, kind]) => [spot, { kind, busy: 0, isUsed: false }])),
    raccoons: night.raccoons.map(([from, at]) => ({ route: plan.routes[from], at, spot: -1, goes: 1, eats: 0, hasSigned: false, state: "outside" })), result: null };
}
export function step(now) {
  const news = []; now.clock++;
  for (const trap of now.traps.values()) trap.busy = Math.max(0, trap.busy - 1);
  for (const one of now.raccoons) {
    if (one.state === "gone") continue;
    if (one.state === "outside") { if (now.clock > one.at) { one.state = "inside"; one.spot = 0; } continue; }
    if (one.eats > 0) { one.eats--; continue; }
    one.spot += one.goes;
    if (one.goes < 0 && one.spot <= 0) { one.spot = 0; one.goes = 1; one.hasSigned = true; news.push(["signed", one]); continue; }
    if (one.spot === one.route.length - 1) { now.result = "stolen"; news.push(["stolen", one]); return news; }
    const trap = now.traps.get(keyOf(...one.route[one.spot])); if (!trap) continue;
    if (trap.kind === "popcorn" && !trap.isUsed) { trap.isUsed = true; one.eats = EATS; news.push(["popcorn", one]); }
    if (trap.kind === "paperwork" && !one.hasSigned && one.goes > 0) { one.goes = -1; news.push(["paperwork", one]); }
    if (trap.kind === "airlock" && !trap.busy) { trap.busy = RELOADS + 1; one.state = "gone"; news.push(["airlock", one]); }
  }
  if (now.raccoons.every((one) => one.state === "gone")) now.result = "safe";
  else if (now.clock >= now.dawn) now.result = "dawn";
  return news;
}

// ----- PLAYING -----
if (typeof document !== "undefined") play();
function play() {
  let number, plan, traps, holding, now, timer, flying, tries, isNight, after, glow = 0;
  const night = () => NIGHTS[number];
  const pictures = Object.fromEntries(Object.entries(DOGS).map(([kind, dog]) => [kind, loadPicture(dog.picture)]));
  const left = (kind) => (night().traps[kind] ?? 0) - Object.values(traps).filter((one) => one === kind).length;

  const game = {
    id: "vault-patrol",
    start() { number = 0; tries = 0; day(); },
    update(seconds) {
      for (const one of flying) one.time += seconds; flying = flying.filter((one) => one.time < 1.4);
      glow = clamp(glow + (isNight ? seconds : -seconds) * 2);
      if (after && (after.wait -= seconds) <= 0) { const { then } = after; after = null; then(); return; }
      if (!isNight || now.result) return;
      timer += seconds; if (timer < STEP) return; timer -= STEP;
      for (const one of now.raccoons) one.before = one.spot;
      for (const [what, one] of step(now)) tell(what, one);
      $("right").textContent = `Dawn in ${Math.max(0, now.dawn - now.clock)}`;
      if (now.result) { isNight = now.result === "stolen"; after = { wait: 2, then: now.result === "stolen" ? lost : won }; if (now.result === "dawn") say("The sun is up. They run for it.", 2.5); if (now.result === "safe") say("All of them. In space.", 2.5); }
    },
    press(at) {
      if (isNight || after) return;
      const { x, y } = tileAt(at), spot = keyOf(x, y); if (!plan.canHold(x, y)) return;
      if (traps[spot]) { delete traps[spot]; sound.tap(); }
      else if (holding && left(holding) > 0) { traps[spot] = holding; sound.tone(300, 500, 0.12, 0.2); }
      if (left(holding) <= 0) holding = Object.keys(night().traps).find((kind) => left(kind) > 0) ?? null;
      tray();
    },
    draw,
    get state() { return { number, now, isNight, tile: (x, y) => { const { left: l, top: t, size } = board(); return { x: l + (x + 0.5) * size, y: t + (y + 0.5) * size }; } }; },
  };
  function day(keep = false) { plan = readMap(night()); if (!keep) traps = {}; flying = []; now = null; isNight = false; after = null; timer = 0; holding = Object.keys(night().traps).find((kind) => left(kind) > 0) ?? null; $("left").textContent = `Night ${number + 1} of ${NIGHTS.length}`; $("right").textContent = `${night().raccoons.length} raccoons`; tray(); $("tray").hidden = false; say(night().says, 5); }
  function fall() { now = startNight(night(), plan, traps); isNight = true; timer = 0; tries++; $("tray").hidden = true; say("Lights out.", 1.5); sound.tone(320, 90, 1.2, 0.2, "sine"); }
  function won() { sound.win(); if (number < NIGHTS.length - 1) { number++; return day(); } $("tray").hidden = true; kit.finish({ heading: tries <= 3 ? "Not one treat." : "The vault holds.", lines: tries <= 3 ? "Three nights, three plans, no mistakes. Harrison has printed a certificate." : `Three nights safe, on ${tries} plans. Cody says he knew all along.` }); }
  function lost() { say("They got the treats. Move something and try again.", 4); day(true); }
  function tell(what) {
    if (what === "airlock") { sound.hiss(500, 0.6, 0.6); sound.tone(200, 900, 0.5, 0.2, "sine"); flying.push({ route: arguments[1].route[arguments[1].spot], time: 0 }); }
    if (what === "popcorn") { sound.hiss(2400, 0.15, 0.3); say("Popcorn!", 1.5); }
    if (what === "paperwork") { sound.hiss(1800, 0.2, 0.25); say("\u201CSign here. And at the window.\u201D", 1.8); }
    if (what === "stolen") { sound.bad(); say("They're in the vault!", 2); }
  }

  // ----- THE TRAY: who you have tonight -----
  function tray() {
    $("tray").innerHTML = `<div id="dogs">${Object.entries(DOGS).map(([kind, dog]) => `<button data-kind="${kind}" aria-pressed="${holding === kind}" ${night().traps[kind] ? "" : "disabled"}><img src="${dog.picture}" alt=""><span>${dog.trap}<small>${night().traps[kind] ? left(kind) + " left" : "day off"}</small></span></button>`).join("")}</div><p id="does"></p><button class="main" id="dark">Let night fall</button>`;
    $("does").textContent = holding ? `${DOGS[holding].name}: ${DOGS[holding].does}` : "All set. Tap a trap to pick it up again.";
    for (const button of $("dogs").children) button.addEventListener("click", () => { holding = button.dataset.kind; sound.tap(); tray(); });
    $("dark").addEventListener("click", fall);
  }

  // ----- DRAWING -----
  function board() { const { map } = night(), { wide, high } = kit.size, top = 86, room = high - top - 250, size = Math.floor(Math.min((wide - 16) / map[0].length, room / map.length)); return { size, left: (wide - size * map[0].length) / 2, top: top + (room - size * map.length) / 2 }; }
  const tileAt = ({ x, y }) => { const { size, left, top } = board(); return { x: Math.floor((x - left) / size), y: Math.floor((y - top) / size) }; };
  function draw(pen, wide, high, isPlaying) {
    const back = pen.createLinearGradient(0, 0, 0, high); back.addColorStop(0, "#1a1230"); back.addColorStop(1, "#0b0a16"); pen.fillStyle = back; pen.fillRect(0, 0, wide, high);
    if (!isPlaying || number === undefined) return;
    const { size, left, top } = board(), { map } = night(), X = (x) => left + x * size, Y = (y) => top + y * size, isFloor = (x, y) => (map[y]?.[x] ?? "#") !== "#";
    // Walls stand up a little, so the floor looks sunk in.
    map.forEach((row, y) => [...row].forEach((tile, x) => {
      if (tile === "#") { pen.fillStyle = "#3a2a5c"; pen.fillRect(X(x), Y(y), size + 1, size + 1); return; }
      pen.fillStyle = (x + y) % 2 ? "#d9b98a" : "#cfa976"; pen.fillRect(X(x), Y(y), size + 1, size + 1);
      if (!isFloor(x, y - 1)) { pen.fillStyle = "#57418a"; pen.fillRect(X(x), Y(y), size + 1, size * 0.28); pen.fillStyle = "rgba(0,0,0,.22)"; pen.fillRect(X(x), Y(y) + size * 0.28, size + 1, size * 0.1); }
    }));
    for (const [x, y] of Object.values(plan.windows)) { pen.fillStyle = "#8fc7e8"; pen.fillRect(X(x) + size * 0.14, Y(y) + size * 0.06, size * 0.72, size * 0.5); pen.strokeStyle = "#f4f2ec"; pen.lineWidth = 3; pen.strokeRect(X(x) + size * 0.14, Y(y) + size * 0.06, size * 0.72, size * 0.5); pen.beginPath(); pen.moveTo(X(x) + size * 0.5, Y(y) + size * 0.06); pen.lineTo(X(x) + size * 0.5, Y(y) + size * 0.56); pen.stroke(); }
    if (glow < 0.5) { // which way they will walk
      pen.setLineDash([2, size * 0.24]); pen.lineCap = "round"; pen.lineWidth = Math.max(5, size * 0.13); pen.strokeStyle = "rgba(90,45,30,.75)";
      for (const route of Object.values(plan.routes)) { pen.beginPath(); route.forEach(([x, y], i) => pen[i ? "lineTo" : "moveTo"](X(x) + size / 2, Y(y) + size / 2 + (i ? 0 : size * 0.2))); pen.stroke(); }
      pen.setLineDash([]);
    }
    drawVault(pen, X(plan.vault[0]) + size / 2, Y(plan.vault[1]) + size / 2, size);
    pen.fillStyle = `rgba(14,8,46,${glow * 0.5})`; pen.fillRect(0, 0, wide, high); // night
    for (const [spot, kind] of Object.entries(traps)) { const [x, y] = spot.split(",").map(Number); drawTrap(pen, X(x) + size / 2, Y(y) + size / 2, size, kind, now?.traps.get(spot)); }
    if (now) for (const one of now.raccoons) if (one.state === "inside") {
      const part = clamp(timer / STEP), from = one.route[Math.max(0, one.before ?? one.spot)], to = one.route[one.spot], x = mix(from[0], to[0], part), y = mix(from[1], to[1], part);
      drawRaccoon(pen, X(x) + size / 2, Y(y) + size / 2 - Math.abs(Math.sin(part * Math.PI)) * size * 0.1, size * 0.46, one);
    }
    for (const { route: [x, y], time } of flying) { pen.save(); pen.translate(X(x) + size / 2 + time * 40, Y(y) + size / 2 - time * high * 0.55); pen.rotate(time * 9); drawRaccoon(pen, 0, 0, size * (0.46 + time * 0.3), { eats: 0, goes: 1 }); pen.restore(); }
  }
  const circle = (pen, x, y, size, color) => { pen.fillStyle = color; pen.beginPath(); pen.arc(x, y, size, 0, 7); pen.fill(); };
  function drawVault(pen, x, y, size) {
    circle(pen, x, y, size * 0.52, "#5f6672"); circle(pen, x, y, size * 0.44, "#aab2bf"); circle(pen, x, y, size * 0.34, "#7d8694");
    pen.strokeStyle = "#e8ecf2"; pen.lineWidth = size * 0.07; pen.lineCap = "round"; for (let i = 0; i < 3; i++) { const a = i * 1.047 + 0.3; pen.beginPath(); pen.moveTo(x - Math.cos(a) * size * 0.26, y - Math.sin(a) * size * 0.26); pen.lineTo(x + Math.cos(a) * size * 0.26, y + Math.sin(a) * size * 0.26); pen.stroke(); } circle(pen, x, y, size * 0.1, "#d4af37");
  }
  function drawTrap(pen, x, y, size, kind, trap) {
    const isOff = trap && (trap.isUsed || trap.busy > 0), big = size * 0.46;
    pen.globalAlpha = isOff ? 0.45 : 1; circle(pen, x, y, big, { popcorn: "#d9301f", paperwork: "#2f62c9", airlock: "#e07a2a" }[kind]); const picture = pictures[kind];
    if (picture.complete && picture.naturalWidth) { pen.save(); pen.beginPath(); pen.arc(x, y, big * 0.84, 0, 7); pen.clip(); const zoom = big * 2.1; pen.drawImage(picture, x - zoom / 2, y - zoom * 0.44, zoom, zoom); pen.restore(); }
    pen.globalAlpha = 1;
    if (trap?.busy > 0) { pen.strokeStyle = "#ffe08a"; pen.lineWidth = 4; pen.beginPath(); pen.arc(x, y, big, -1.57, -1.57 + 6.28 * (1 - trap.busy / (RELOADS + 1))); pen.stroke(); }
  }
  function drawRaccoon(pen, x, y, size, one) {
    const tail = Math.sin(performance.now() / 160 + x) * 0.3; pen.save(); pen.translate(x, y); pen.lineCap = "round";
    for (let i = 0; i < 5; i++) { pen.strokeStyle = i % 2 ? "#2b2a33" : "#a4a3ad"; pen.lineWidth = size * 0.42; pen.beginPath(); pen.moveTo(size * (0.5 + i * 0.17), size * (0.5 - i * 0.16 + tail * i * 0.14)); pen.lineTo(size * (0.62 + i * 0.17), size * (0.4 - i * 0.16 + tail * i * 0.14)); pen.stroke(); }
    pen.fillStyle = "#777682"; pen.beginPath(); pen.ellipse(0, size * 0.55, size * 0.62, size * 0.6, 0, 0, 7); pen.fill();
    for (const side of [-1, 1]) { circle(pen, side * size * 0.55, -size * 0.62, size * 0.27, "#55545f"); circle(pen, side * size * 0.55, -size * 0.6, size * 0.14, "#d8b7b0"); }
    pen.fillStyle = "#a4a3ad"; pen.beginPath(); pen.ellipse(0, -size * 0.1, size * 0.86, size * 0.7, 0, 0, 7); pen.fill();
    pen.fillStyle = "#26252e"; for (const side of [-1, 1]) { pen.beginPath(); pen.ellipse(side * size * 0.4, -size * 0.12, size * 0.34, size * 0.24, side * 0.35, 0, 7); pen.fill(); }
    pen.fillStyle = "#ece9e2"; pen.beginPath(); pen.ellipse(0, size * 0.2, size * 0.33, size * 0.26, 0, 0, 7); pen.fill(); circle(pen, 0, size * 0.09, size * 0.1, "#17161d");
    for (const side of [-1, 1]) { circle(pen, side * size * 0.37, -size * 0.13, size * 0.13, "#fff6cf"); circle(pen, side * size * 0.37, -size * 0.11, size * 0.06, "#17161d"); }
    if (one.goes < 0) { pen.fillStyle = "#f4f2ec"; pen.fillRect(-size * 0.3, size * 0.45, size * 0.6, size * 0.5); pen.fillStyle = "#2f62c9"; for (let i = 0; i < 3; i++) pen.fillRect(-size * 0.2, size * (0.55 + i * 0.12), size * 0.4, size * 0.04); }
    if (one.eats > 0) for (let i = 0; i < 4; i++) circle(pen, Math.cos(i * 1.6 + performance.now() / 300) * size * 0.5, size * (0.5 + Math.sin(i * 2 + performance.now() / 200) * 0.25), size * 0.13, i % 2 ? "#ffe9a8" : "#fff8e0");
    pen.restore();
  }
  const kit = begin(game);
}
