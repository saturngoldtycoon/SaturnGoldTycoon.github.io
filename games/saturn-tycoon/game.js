// =====================================================================
// SATURN TYCOON — one battered ship, seven days
// =====================================================================
// Every day: shop at the port, then pick a road. The safe road flies by
// itself. On the gold road you steer. Ships you buy fly behind you, grab
// crates too, and bring in a little on their own every day.
import { $, begin, say, sound, clamp, mix, between, oneOf, drawSaturn, drawStars } from "../kit/kit.js";

// ----- NUMBERS YOU CAN CHANGE -----
const DAYS = 7, CRATE = 8, SHIP_EARNS = 12, TOW = 0.5;  // a tow costs half of what you were carrying
const SECONDS = { safe: 4, gold: 15 };
const PORTS = ["Ring Dock", "Titan", "Rhea", "Mimas", "Enceladus", "Iapetus", "Dione"];
const ROADS = [["the Quiet Lane", "the Long Way"], ["the Ring Gap", "the Gravel", "the Gold Road"]];
// What the port sells. can: whether you can buy it now.
const SHOP = {
  repair: { name: "Patch the hull", price: () => 15, can: () => my.hull < my.strong, does: () => "One dent fewer", buy: () => my.hull++ },
  hull: { name: "Thicker hull", price: () => 25 + 15 * (my.strong - 3), can: () => my.strong < 5, does: () => "Take one more hit", buy: () => { my.strong++; my.hull++; } },
  magnet: { name: "Crate magnet", price: () => 30, can: () => !my.hasMagnet, does: () => "Crates come to you", buy: () => { my.hasMagnet = true; } },
  ship: { name: "Another ship", price: () => 45 + 25 * (my.ships - 1), can: () => my.ships < 5, does: () => `Earns ${SHIP_EARNS} a day, and flies with you`, buy: () => my.ships++ },
};

let my, day, road, trip, things, sparks, ship, trail, slide = 0, shake = 0, after = null;

const game = {
  id: "saturn-tycoon", scoreName: "Empire worth",
  start() { my = { credits: 20, hull: 2, strong: 3, ships: 1, hasMagnet: false }; day = 1; road = null; things = []; sparks = []; ship = { x: 0.5, goal: 0.5, safeFor: 0 }; trail = []; after = null; openPort(); },
  press: (at) => { ship.goal = at.x / kit.size.wide; },
  move: (at) => { ship.goal = at.x / kit.size.wide; },
  update(seconds) {
    shake = Math.max(0, shake - seconds); slide += seconds * (road === "gold" ? 0.16 : road === "safe" ? 0.3 : 0.02);
    for (const spark of sparks) { spark.x += spark.across * seconds; spark.y += spark.down * seconds; spark.left -= seconds; } sparks = sparks.filter((spark) => spark.left > 0);
    if (kit.keys.has("ArrowLeft")) ship.goal -= seconds * 1.1; if (kit.keys.has("ArrowRight")) ship.goal += seconds * 1.1;
    if (!road) ship.goal = 0.5;
    if (road === "safe") ship.goal = 0.5 + Math.sin(trip.time) * 0.08;
    ship.goal = clamp(ship.goal, 0.07, 0.93); ship.tilt = clamp((ship.goal - ship.x) * 4, -0.5, 0.5); ship.x += (ship.goal - ship.x) * Math.min(1, seconds * 11); ship.safeFor = Math.max(0, ship.safeFor - seconds);
    trail.unshift(ship.x); trail.length = Math.min(trail.length, 90);
    if (after && (after.wait -= seconds) <= 0) { const { then } = after; after = null; then(); return; }
    if (road && !after) fly(seconds);
  },
  draw,
  get state() { return { my, day, road, things, ship, trip }; }, // for testing
};
const SHIP_Y = 0.74, hard = () => (day - 1) / (DAYS - 1);

// ----- AT THE PORT -----
function openPort() {
  const safePay = safePays(), names = [ROADS[0][day % 2], ROADS[1][day % 3]];
  road = null; $("port").hidden = false; showBar();
  $("port").innerHTML = `<h2>${PORTS[day - 1]}</h2>
    <div id="shop">${Object.entries(SHOP).filter(([, one]) => one.can()).map(([id, one]) => `<button class="buy" data-buy="${id}" ${one.price() > my.credits ? "disabled" : ""}><b>${one.name}</b><span>${one.does()}</span><span class="pay">${one.price()} credits</span></button>`).join("")}</div>
    <button class="road" data-road="safe"><b>Take ${names[0]}</b><span>Safe. Nothing ever happens there.</span><span class="pay">${safePay} credits</span></button>
    <button class="road gold" data-road="gold"><b>Take ${names[1]}</b><span>${["A few loose rocks.", "Plenty of rocks.", "Mostly rocks."][Math.min(2, Math.floor(hard() * 3))]} ${CRATE + day} credits a crate.</span><span class="pay">Up to you</span></button>`;
  for (const button of $("port").querySelectorAll("[data-buy]")) button.addEventListener("click", () => { const one = SHOP[button.dataset.buy]; my.credits -= one.price(); one.buy(); sound.good(); openPort(); });
  for (const button of $("port").querySelectorAll("[data-road]")) button.addEventListener("click", () => leave(button.dataset.road));
}
const safePays = () => 16 + day * 3;
function leave(which) { road = which; trip = { time: 0, hold: 0, nextRock: 0.8, nextCrate: 1.2 }; things = []; $("port").hidden = true; sound.hiss(240, 1.4, 0.6); sound.tone(60, 150, 1.4, 0.25, "sawtooth"); say(which === "gold" ? "Steady." : "A quiet trip.", 1.8); showBar(); }
function showBar() { $("left").textContent = `Day ${day} of ${DAYS}`; $("right").textContent = road === "gold" ? `Aboard ${trip.hold}  \u00B7  Hull ${my.hull}` : `${my.credits} credits  \u00B7  Hull ${my.hull} of ${my.strong}`; }

// ----- ON THE WAY -----
function fly(seconds) {
  trip.time += seconds;
  if (trip.time > SECONDS[road]) { after = { wait: 1.2, then: arrive }; if (road === "safe") trip.hold = safePays(); say("Port ahead.", 1.5); return; }
  if (road === "safe") return;
  const speed = mix(0.34, 0.56, hard());
  if ((trip.nextRock -= seconds) <= 0 && trip.time < SECONDS.gold - 2) { trip.nextRock = mix(0.62, 0.30, hard()) * between(0.7, 1.3); const isAimed = Math.random() < 0.3; things.push({ kind: "rock", x: isAimed ? ship.x : between(0.05, 0.95), y: -0.1, size: between(0.045, mix(0.07, 0.10, hard())), across: between(-0.04, 0.04), turn: between(0, 6), spin: between(-2, 2), shape: Array.from({ length: 9 }, () => between(0.78, 1.12)) }); }
  if ((trip.nextCrate -= seconds) <= 0 && trip.time < SECONDS.gold - 2) { trip.nextCrate = between(0.9, 1.5); const x = between(0.12, 0.88); for (let i = 0; i < oneOf([1, 2, 3]); i++) things.push({ kind: "crate", x: clamp(x + i * 0.05, 0.05, 0.95), y: -0.08 - i * 0.07, size: 0.032, across: 0, turn: between(0, 6), spin: between(-1, 1) }); }
  const shape = kit.size.high / kit.size.wide; // how much taller the screen is than it is wide
  for (const one of things) {
    one.y += speed * seconds * (one.kind === "rock" ? 1 : 0.9); one.x += one.across * seconds; one.turn += one.spin * seconds;
    if (one.kind === "crate" && my.hasMagnet && Math.abs(one.x - ship.x) < 0.3 && Math.abs(one.y - SHIP_Y) < 0.2) one.x += Math.sign(ship.x - one.x) * seconds * 0.5;
    const reach = (x, y, near) => Math.hypot(one.x - x, (one.y - y) * shape) < near;
    if (one.kind === "crate" && fleet().some(({ x, y }) => reach(x, y, 0.085))) { one.isDone = true; trip.hold += CRATE + day; sound.tone(600, 900, 0.1, 0.16); burst(one.x, one.y, "#8fe0ff", 8); showBar(); }
    if (one.kind === "rock" && !ship.safeFor && reach(ship.x, SHIP_Y, one.size + 0.045)) { my.hull--; ship.safeFor = 1.4; one.isDone = true; shake = 0.5; sound.bad(); burst(one.x, one.y, "#c98a5c", 18); showBar(); if (my.hull <= 0) return towed(); say(my.hull === 1 ? "One more and we're scrap." : "That left a dent.", 1.6); }
  }
  things = things.filter((one) => !one.isDone && one.y < 1.15);
}
// Where every one of your ships is: you first, the others follow where you have been.
const fleet = () => Array.from({ length: my.ships }, (_, i) => ({ x: clamp((trail[i * 9] ?? ship.x) + (i ? (i % 2 ? -0.13 : 0.13) * Math.ceil(i / 2) : 0), 0.05, 0.95), y: SHIP_Y + 0.055 * Math.ceil(i / 2), isMine: !i }));
function burst(x, y, color, many) { for (let i = 0; i < many; i++) sparks.push({ x, y, across: between(-0.4, 0.4), down: between(-0.3, 0.3), left: between(0.25, 0.6), color }); }
function towed() { const lost = Math.round(trip.hold * TOW); trip.hold -= lost; my.hull = 1; after = { wait: 2.2, then: arrive }; things = []; say(lost ? `Towed in. That cost ${lost} credits.` : "Towed in.", 2.4); }
function arrive() {
  const earned = (my.ships - 1) * SHIP_EARNS; my.credits += trip.hold + earned; sound.win(); day++; things = [];
  if (day > DAYS) return over();
  say(earned ? `${trip.hold} from the trip, ${earned} from your other ships.` : `${trip.hold} credits. Not bad.`, 3.5); openPort();
}
function over() {
  const worth = my.credits + (my.ships - 1) * 60 + (my.strong - 3) * 20 + (my.hasMagnet ? 20 : 0), many = ["no", "one", "two", "three", "four", "five"][my.ships];
  kit.finish({ score: worth, heading: worth >= 620 ? "An empire." : worth >= 400 ? "A shipping company." : worth >= 230 ? "A small fleet." : "Still flying.",
    lines: my.ships > 1 ? `${many[0].toUpperCase() + many.slice(1)} ships, ${my.credits} credits, and everybody at ${PORTS[6]} knows your name.` : `One ship, ${my.credits} credits, and a lot of stories about dents.` });
}

// ----- DRAWING -----
function draw(pen, wide, high, isPlaying) {
  pen.save(); const sky = pen.createLinearGradient(0, 0, 0, high); sky.addColorStop(0, "#080510"); sky.addColorStop(0.6, "#24102c"); sky.addColorStop(1, "#5a2618"); pen.fillStyle = sky; pen.fillRect(0, 0, wide, high);
  if (shake) pen.translate(between(-8, 8) * shake, between(-8, 8) * shake);
  drawStars(pen, wide, high, slide); drawSaturn(pen, wide * 0.78, high * 0.2, Math.min(wide, high) * 0.19, -0.42);
  if (!isPlaying) return pen.restore();
  const small = Math.min(wide, high * 0.62), X = (x) => x * wide, Y = (y) => y * high;
  if (road === "gold") for (let i = 0; i < 26; i++) { const y = ((i * 0.137 + slide * 2.4) % 1.1) - 0.05, x = (i * 0.379) % 1; pen.fillStyle = `rgba(214,160,100,${0.12 + (i % 4) * 0.05})`; pen.fillRect(X(x), Y(y), 2 + (i % 3), 6 + (i % 5) * 3); } // ring dust
  for (const one of things) one.kind === "rock" ? drawRock(pen, X(one.x), Y(one.y), one.size * wide, one) : drawCrate(pen, X(one.x), Y(one.y), one.size * small, one.turn);
  const where = road ? SHIP_Y : 0.36;
  for (const { x, y, isMine } of fleet().reverse()) if (!isMine || !ship.safeFor || Math.sin(ship.safeFor * 40) > -0.2) drawShip(pen, X(road ? x : 0.5 + (x - ship.x)), Y(y - SHIP_Y + where), small * (isMine ? 0.115 : 0.085), isMine, ship.tilt ?? 0);
  for (const spark of sparks) { pen.globalAlpha = clamp(spark.left * 2.4); pen.fillStyle = spark.color; pen.beginPath(); pen.arc(X(spark.x), Y(spark.y), 3, 0, 7); pen.fill(); } pen.globalAlpha = 1;
  if (road) { const part = clamp(trip.time / SECONDS[road]); pen.fillStyle = "rgba(255,255,255,.18)"; pen.fillRect(16, 42, wide - 32, 5); pen.fillStyle = "#f3d98b"; pen.fillRect(16, 42, (wide - 32) * part, 5); } // how far to go
  pen.restore();
}
function drawRock(pen, x, y, size, { shape, turn }) {
  const outline = (k, moveX = 0, moveY = 0) => { pen.beginPath(); shape.forEach((far, i) => { const a = (i / shape.length) * Math.PI * 2 + turn; pen[i ? "lineTo" : "moveTo"](x + moveX + Math.cos(a) * size * far * k, y + moveY + Math.sin(a) * size * far * k); }); pen.closePath(); pen.fill(); };
  pen.fillStyle = "#3d2626"; outline(1); pen.fillStyle = "#80553f"; outline(0.84, -size * 0.08, -size * 0.1); pen.fillStyle = "#a8754f"; outline(0.5, -size * 0.2, -size * 0.26);
  pen.fillStyle = "rgba(50,28,26,.7)"; for (const [a, k, s] of [[1, 0.45, 0.17], [3.4, 0.5, 0.12], [5, 0.3, 0.1]]) { pen.beginPath(); pen.arc(x + Math.cos(a + turn) * size * k, y + Math.sin(a + turn) * size * k, size * s, 0, 7); pen.fill(); }
}
function drawCrate(pen, x, y, size, turn) { pen.save(); pen.translate(x, y); pen.rotate(Math.sin(turn) * 0.5); pen.shadowColor = "#6fd3ff"; pen.shadowBlur = 14; pen.fillStyle = "#2f8fc0"; pen.fillRect(-size, -size, size * 2, size * 2); pen.shadowBlur = 0; pen.fillStyle = "#58b9e6"; pen.fillRect(-size * 0.8, -size * 0.8, size * 1.6, size * 0.65); pen.fillRect(-size * 0.8, size * 0.1, size * 1.6, size * 0.65); pen.fillStyle = "#dff4ff"; pen.fillRect(-size * 0.16, -size, size * 0.32, size * 2); pen.restore(); }
function drawShip(pen, x, y, size, isMine, tilt) {
  const shapeOf = (points, color) => { pen.fillStyle = color; pen.beginPath(); points.forEach(([a, b], i) => pen[i ? "lineTo" : "moveTo"](a * size, b * size)); pen.closePath(); pen.fill(); };
  pen.save(); pen.translate(x, y); pen.rotate(tilt * 0.7);
  const fire = between(0.7, 1.15); for (const side of [-0.36, 0.36]) { const flame = pen.createLinearGradient(0, size * 0.75, 0, size * (0.9 + fire * 0.8)); flame.addColorStop(0, "#fff2c4"); flame.addColorStop(0.3, "#ff9a3a"); flame.addColorStop(1, "rgba(255,70,20,0)"); pen.fillStyle = flame; pen.beginPath(); pen.ellipse(side * size, size * (0.75 + fire * 0.4), size * 0.15, size * 0.45 * fire, 0, 0, 7); pen.fill(); }
  shapeOf([[-0.25, 0.1], [-1, 0.55], [-1, 0.8], [-0.2, 0.68]], "#7d8694"); shapeOf([[0.25, 0.1], [1, 0.55], [1, 0.8], [0.2, 0.68]], "#5f6672");          // wings
  shapeOf([[-1, 0.55], [-1, 0.8], [-0.84, 0.79], [-0.84, 0.46]], "#d9301f"); shapeOf([[1, 0.55], [1, 0.8], [0.84, 0.79], [0.84, 0.46]], "#a82418");
  for (const side of [-1, 1]) shapeOf([[side * 0.24, 0.45], [side * 0.48, 0.45], [side * 0.46, 0.82], [side * 0.26, 0.82]], "#3a3f4a");                     // engines
  shapeOf([[0, -1.05], [-0.3, -0.45], [-0.34, 0.6], [0, 0.72]], "#eceae2"); shapeOf([[0, -1.05], [0.3, -0.45], [0.34, 0.6], [0, 0.72]], "#bdb9ae");        // body
  if (isMine) { shapeOf([[-0.31, -0.1], [-0.05, -0.05], [-0.08, 0.2], [-0.33, 0.18]], "#8f8a7d"); shapeOf([[0.06, 0.28], [0.33, 0.24], [0.34, 0.46], [0.09, 0.5]], "#d08a3e"); } // old patches
  const glass = pen.createLinearGradient(0, -0.6 * size, 0, 0); glass.addColorStop(0, "#9fe4ff"); glass.addColorStop(1, "#1f5d86"); pen.fillStyle = glass; pen.beginPath(); pen.ellipse(0, -size * 0.38, size * 0.16, size * 0.27, 0, 0, 7); pen.fill();
  pen.restore();
}
const kit = begin(game);
