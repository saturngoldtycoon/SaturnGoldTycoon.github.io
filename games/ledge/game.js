// =====================================================================
// GOLD CLIFF CATCH — catch everybody
// =====================================================================
// People step off a ledge that is falling apart. You hold the net. Each
// bounce carries them to the right, until they can reach the roof.
// Places are written as parts of the screen: x 0 is left and 1 is right,
// y 0 is the top and 1 is the bottom. So it fits every phone.
import { $, begin, say, sound, drawPerson, drawSaturn, drawStars, newLook, clamp, mix, between, shade } from "../kit/kit.js";

// ----- NUMBERS YOU CAN CHANGE -----
const PEOPLE = 22;             // how many there are to save
const BAD_LANDINGS = 5;        // the ambulance has this many beds
const FALL = 0.52;             // how hard gravity pulls. Saturn's moons are gentle
const NET = { y: 0.84, wide: 0.27, speed: 2.4 };
const ROOF = { x: 0.85, y: 0.50 };
const LEDGE_Y = 0.27;
const BOUNCE = 0.735;          // how fast the net throws you up
const ACROSS = 0.125;          // how fast you drift to the right after a bounce
const AIM = 0.085;             // how much more (or less) at the very edge of the net

let people, rocks, dust, net, saved, hurt, sent, wait, rockWait, clock, shake, ending;
const howFar = () => sent / PEOPLE;                    // 0 at the start, 1 when the last one jumps
const ledgeEnd = () => mix(0.31, 0.15, howFar());      // the ledge gets shorter

const game = {
  id: "ledge", scoreName: "Saved",
  start() { people = []; rocks = []; dust = []; net = { x: 0.35, goal: 0.35, dip: 0, heavy: 0 }; saved = hurt = sent = clock = shake = 0; wait = 0.8; rockWait = 9; ending = null; showBar(); say("Here they come."); },
  press: (at) => { net.goal = at.x / kit.size.wide; },
  move: (at) => { net.goal = at.x / kit.size.wide; },

  update(seconds) {
    clock += seconds; shake = Math.max(0, shake - seconds);
    if (kit.keys.has("ArrowLeft")) net.goal -= seconds * 0.9;
    if (kit.keys.has("ArrowRight")) net.goal += seconds * 0.9;
    net.goal = clamp(net.goal, 0.12, 0.84);
    net.x += clamp(net.goal - net.x, -NET.speed * seconds, NET.speed * seconds);
    net.dip = Math.max(0, net.dip - seconds * 2.6); net.heavy = Math.max(0, net.heavy - seconds);

    // Somebody new walks to the edge.
    wait -= seconds;
    if (wait <= 0 && sent < PEOPLE) { sent++; wait = mix(3.7, 1.9, howFar()) * between(0.85, 1.15); people.push({ look: { ...newLook(), isScared: false }, x: -0.04, y: LEDGE_Y, upward: 0, across: 0.13, doing: "walk", time: Math.random() * 9 }); if (sent === 8) { say("The ledge is going."); rumble(); } if (sent === 16) { say("It's going faster."); rumble(); } }
    rockWait -= seconds;
    if (rockWait <= 0 && sent < PEOPLE) { rockWait = mix(6, 2.6, howFar()) * between(0.8, 1.2); rocks.push({ x: between(0.08, ledgeEnd() + 0.22), y: LEDGE_Y + 0.05, fall: 0, turn: 0, size: between(0.8, 1.3), spin: between(-4, 4) }); rumble(0.25); }

    for (const one of people) move(one, seconds);
    for (const rock of rocks) {
      rock.fall += FALL * 1.15 * seconds; rock.y += rock.fall * seconds; rock.turn += rock.spin * seconds;
      if (rock.y > NET.y && !rock.isDone && Math.abs(rock.x - net.x) < halfNet()) { rock.isDone = true; rock.y = 2; net.dip = 1; net.heavy = 1.8; sound.bad(); say("A rock! The net sags for a moment.", 2); }
      if (rock.y > 0.93 && rock.y < 2) { puff(rock.x, 0.93, 9, "#8a6a50"); rock.y = 2; sound.hiss(200, 0.3, 0.5); }
    }
    people = people.filter((one) => one.doing !== "gone"); rocks = rocks.filter((rock) => rock.y < 2);
    for (const grain of dust) { grain.x += grain.across * seconds; grain.y += grain.down * seconds; grain.down += 0.5 * seconds; grain.left -= seconds; }
    dust = dust.filter((grain) => grain.left > 0);

    if (!ending && (hurt >= BAD_LANDINGS || (sent === PEOPLE && !people.some((one) => ["walk", "fall"].includes(one.doing))))) ending = 1.6;
    if (ending !== null && (ending -= seconds) <= 0) over();
  },
  draw,
  get state() { return { people, rocks, net, saved, hurt, ended: ending !== null }; }, // for testing
};
const halfNet = () => (NET.wide / 2) * (net.heavy ? 0.66 : 1);
const showBar = () => { $("left").textContent = `Saved ${saved} of ${PEOPLE}`; $("right").textContent = `Beds left ${BAD_LANDINGS - hurt}`; };
function rumble(strong = 0.7) { shake = strong; sound.hiss(110, 0.9, strong); for (let i = 0; i < 10 * strong; i++) puff(ledgeEnd() - Math.random() * 0.05, LEDGE_Y + 0.02, 1, "#9a7556"); }
function puff(x, y, many, color) { for (let i = 0; i < many; i++) dust.push({ x, y, across: between(-0.14, 0.14), down: between(-0.28, 0), left: between(0.4, 0.9), size: between(2, 6), color }); }

function move(one, seconds) {
  one.time += seconds;
  if (one.doing === "walk") { one.x += one.across * seconds; if (one.x > ledgeEnd()) { one.doing = "fall"; one.look.isScared = true; one.across = 0.055; one.upward = 0.06; sound.tone(900, 420, 0.5, 0.05, "sine"); } return; }
  if (one.doing === "run") { one.x += 0.22 * seconds; if (one.x > 1.08) one.doing = "gone"; return; }
  if (one.doing === "dizzy") { if (one.time > 1.5) one.x -= 0.16 * seconds; if (one.x < -0.1) one.doing = "gone"; return; }
  const before = one.y;
  one.upward -= FALL * seconds; one.y -= one.upward * seconds; one.x += one.across * seconds;
  // Onto the roof?
  if (one.upward < 0 && one.x > ROOF.x && before <= ROOF.y && one.y > ROOF.y) { one.doing = "run"; one.y = ROOF.y; one.look.isScared = false; saved++; sound.good(); showBar(); return; }
  if (one.x > ROOF.x - 0.02 && one.y > ROOF.y + 0.03) one.x = ROOF.x - 0.02; // the wall is in the way, until they bounce above it
  // Onto the net?
  if (one.upward < 0 && before <= NET.y && one.y > NET.y) {
    const spot = (one.x - net.x) / halfNet(); // -1 is the left edge, 1 is the right edge
    if (Math.abs(spot) < 1.12) { one.y = NET.y; one.upward = BOUNCE; one.across = ACROSS + AIM * clamp(spot, -1, 1); net.dip = 1; one.look.isScared = false; puff(one.x, NET.y, 7, "#ffcb3d"); sound.tone(170, 420, 0.28, 0.25, "sine"); return; }
  }
  if (one.y > 0.93) { one.doing = "dizzy"; one.y = 0.93; one.time = 0; hurt++; shake = 0.3; puff(one.x, 0.93, 12, "#c9b79a"); sound.bad(); showBar(); say(hurt >= BAD_LANDINGS ? "No beds left." : "Ouch. That's a bed.", 2); }
}
function over() {
  sound.win();
  kit.finish({ score: saved, heading: saved === PEOPLE ? "Everybody." : hurt >= BAD_LANDINGS ? "The ambulance is full." : saved >= 17 ? "What ledge?" : "The dust settles.",
    lines: saved === PEOPLE ? "All of them, on the roof, telling each other about you." : `${saved} people are on the roof, catching their breath. ${hurt} are in the ambulance, asking who was holding the net.` });
}

// ----- DRAWING -----
function draw(pen, wide, high, isPlaying) {
  const X = (x) => x * wide, Y = (y) => y * high, tall = Math.min(high * 0.085, wide * 0.17);
  pen.save();
  const sky = pen.createLinearGradient(0, 0, 0, high); sky.addColorStop(0, "#0b0820"); sky.addColorStop(0.45, "#3a1a4a"); sky.addColorStop(0.75, "#a8492f"); sky.addColorStop(1, "#e2933f"); pen.fillStyle = sky; pen.fillRect(0, 0, wide, high);
  drawStars(pen, wide, high * 0.55); drawSaturn(pen, X(0.66), Y(0.25), Math.min(wide, high) * 0.14);
  // Hills, far to near.
  [["#7a3434", 0.70, 0.05, 3], ["#4f2332", 0.77, 0.04, 5], ["#2c1424", 0.84, 0.03, 8]].forEach(([color, y, bump, many]) => { pen.fillStyle = color; pen.beginPath(); pen.moveTo(0, high); for (let i = 0; i <= 40; i++) pen.lineTo((i / 40) * wide, Y(y + bump * Math.sin((i / 40) * many + y * 50) * Math.cos(i * 0.33))); pen.lineTo(wide, high); pen.fill(); });
  if (shake > 0) pen.translate(between(-4, 4) * shake, between(-4, 4) * shake);
  pen.fillStyle = "#1c0d18"; pen.fillRect(0, Y(0.93), wide, high);
  const end = isPlaying ? ledgeEnd() : 0.31;
  drawCliff(pen, X, Y, end); drawRoof(pen, X, Y, wide, high);

  if (isPlaying) {
    for (const rock of rocks) drawRock(pen, X(rock.x), Y(rock.y), tall * 0.26 * rock.size, rock.turn);
    // A soft spot on the ground shows where each person will come down.
    for (const one of people) if (one.doing === "fall") {
      const drop = NET.y - one.y, time = (one.upward + Math.sqrt(Math.max(0, one.upward ** 2 + 2 * FALL * drop))) / FALL, x = Math.min(ROOF.x - 0.02, one.x + one.across * time);
      const lands = one.x + one.across * ((one.upward + Math.sqrt(Math.max(0, one.upward ** 2 + 2 * FALL * (ROOF.y - one.y)))) / FALL) > ROOF.x; if (lands) continue; // this one makes the roof
      pen.fillStyle = `rgba(255,214,120,${clamp(1.1 - time * 0.45, 0.16, 0.75)})`; pen.beginPath(); pen.ellipse(X(x), Y(0.935), clamp(26 - time * 7, 9, 26), 5, 0, 0, 7); pen.fill();
    }
    drawNet(pen, X, Y, tall);
    for (const one of people) drawFaller(pen, X(one.x), Y(one.y), tall, one);
    for (const grain of dust) { pen.globalAlpha = clamp(grain.left * 1.6); pen.fillStyle = grain.color; pen.beginPath(); pen.arc(X(grain.x), Y(grain.y), grain.size, 0, 7); pen.fill(); }
  }
  pen.restore();
}
const swing = (time, speed, much) => Math.sin(time * speed) * much;
function drawFaller(pen, x, y, tall, one) {
  const t = one.time * 9, hips = y - tall * 0.44;
  if (one.doing === "walk" || one.doing === "run" || (one.doing === "dizzy" && one.time > 1.5)) { const fast = one.doing === "run" ? 1.5 : 1; drawPerson(pen, x, hips, tall, one.look, { legs: [swing(t, fast, 0.55), -swing(t, fast, 0.55)], knees: [-0.35, -0.35], arms: one.doing === "run" ? [2.7 + swing(t, 2, 0.2), -2.7] : [-swing(t, fast, 0.6), swing(t, fast, 0.6)] }); return; }
  if (one.doing === "dizzy") { drawPerson(pen, x, y - tall * 0.2, tall, one.look, { legs: [-1.3, 1.3], arms: [-0.9, 0.9], head: swing(t, 0.8, 0.25) }); for (let i = 0; i < 3; i++) { pen.fillStyle = "#ffe08a"; pen.beginPath(); pen.arc(x + Math.cos(t * 0.7 + i * 2.1) * tall * 0.3, y - tall * 0.95 + Math.sin(t * 0.7 + i * 2.1) * tall * 0.08, 3, 0, 7); pen.fill(); } return; }
  drawPerson(pen, x, hips, tall, one.look, { lean: one.upward > 0 ? swing(t, 0.35, 0.3) : swing(t, 0.5, 0.18), arms: [-2.2 + swing(t, 2, 0.5), 2.2 + swing(t, 2.2, 0.5)], legs: [-0.55 + swing(t, 1.6, 0.3), 0.55 - swing(t, 1.4, 0.3)], knees: [0.6, -0.6] });
}
const GOLD = "#ffcb3d"; // the gloves, and the gold in the cliff
const HELPERS = [{ ...newLook(), shirt: "#d9301f", pants: "#2b3350", gloves: GOLD, isLongHair: false }, { ...newLook(), shirt: "#d9301f", pants: "#2b3350", gloves: GOLD, isLongHair: false }];
for (const look of HELPERS) look.hat = (pen, part) => { pen.fillStyle = "#f2c230"; pen.beginPath(); pen.arc(0, -part * 0.25, part * 1.3, Math.PI, 0); pen.fill(); pen.fillRect(-part * 1.6, -part * 0.4, part * 3.2, part * 0.32); }; // fire helmets
function drawNet(pen, X, Y, tall) {
  const half = X(halfNet()), x = X(net.x), y = Y(NET.y), dip = 8 + net.dip * 20 + (net.heavy ? 12 : 0), step = Math.sin(clock * 18) * clamp(Math.abs(net.goal - net.x) * 12, 0, 0.5);
  HELPERS.forEach((look, i) => { const side = i ? 1 : -1; drawPerson(pen, x + side * (half + tall * 0.2), Y(0.93) - tall * 0.43, tall, look, { lean: side * 0.12, arms: [-side * 1.75, -side * 1.75], elbows: [-side * 0.35, -side * 0.35], legs: [step, -step] }); });
  pen.strokeStyle = "#fff3d6"; pen.lineWidth = 5; pen.lineCap = "round"; pen.beginPath(); pen.moveTo(x - half, y); pen.quadraticCurveTo(x, y + dip * 2, x + half, y); pen.stroke();
  pen.fillStyle = "rgba(217,48,31,.9)"; pen.beginPath(); pen.moveTo(x - half, y); pen.quadraticCurveTo(x, y + dip * 2, x + half, y); pen.quadraticCurveTo(x, y + dip * 2 + 15, x - half, y); pen.fill();
}
function drawCliff(pen, X, Y, end) {
  const edge = [[end, LEDGE_Y], [end + 0.022, LEDGE_Y + 0.022], [end - 0.01, LEDGE_Y + 0.05], [end - 0.03, LEDGE_Y + 0.07], [end - 0.065, LEDGE_Y + 0.13], [0.10, LEDGE_Y + 0.22], [0.115, LEDGE_Y + 0.34], [0.07, LEDGE_Y + 0.48], [0.085, 0.94], [-0.02, 0.94], [-0.02, LEDGE_Y]];
  const rock = pen.createLinearGradient(0, Y(LEDGE_Y), X(end), Y(0.9)); rock.addColorStop(0, "#8a5a44"); rock.addColorStop(0.4, "#5a3334"); rock.addColorStop(1, "#2a1420");
  pen.fillStyle = rock; pen.beginPath(); edge.forEach(([x, y], i) => pen[i ? "lineTo" : "moveTo"](X(x), Y(y))); pen.closePath(); pen.fill();
  pen.fillStyle = "#c98a5c"; pen.beginPath(); pen.moveTo(0, Y(LEDGE_Y)); pen.lineTo(X(end), Y(LEDGE_Y)); pen.lineTo(X(end + 0.022), Y(LEDGE_Y + 0.02)); pen.lineTo(0, Y(LEDGE_Y + 0.013)); pen.fill();
  // Seams of gold run through the rock. They stay inside the cliff's shape.
  pen.save(); pen.beginPath(); edge.forEach(([x, y], i) => pen[i ? "lineTo" : "moveTo"](X(x), Y(y))); pen.clip(); pen.lineJoin = "round";
  for (const [thick, color] of [[9, "rgba(255,190,60,.16)"], [3.2, "#d79a2b"], [1.2, "#ffe7a0"]]) {
    pen.strokeStyle = color; pen.lineWidth = thick;
    for (const seam of [[[-0.02, 0.10], [0.05, 0.075], [0.10, 0.11], [0.17, 0.07], [0.30, 0.045]], [[-0.02, 0.27], [0.03, 0.24], [0.07, 0.29], [0.14, 0.25]], [[-0.02, 0.43], [0.02, 0.46], [0.06, 0.42], [0.13, 0.45]], [[0.05, 0.075], [0.06, 0.15], [0.03, 0.24]]]) { pen.beginPath(); seam.forEach(([x, y], i) => pen[i ? "lineTo" : "moveTo"](X(x), Y(LEDGE_Y + y))); pen.stroke(); }
  }
  pen.restore();
  pen.strokeStyle = "rgba(20,8,16,.55)"; pen.lineWidth = 2.5; for (const [x, y, x2, y2, x3, y3] of [[end - 0.05, 0, end - 0.07, 0.03, end - 0.055, 0.06], [end - 0.12, 0, end - 0.1, 0.05, end - 0.13, 0.1], [0.03, 0.03, 0.06, 0.14, 0.02, 0.26]]) { pen.beginPath(); pen.moveTo(X(x), Y(LEDGE_Y + y)); pen.lineTo(X(x2), Y(LEDGE_Y + y2)); pen.lineTo(X(x3), Y(LEDGE_Y + y3)); pen.stroke(); }
}
function drawRoof(pen, X, Y, wide, high) {
  const x = X(ROOF.x), y = Y(ROOF.y), wall = pen.createLinearGradient(x, 0, wide, 0); wall.addColorStop(0, "#54303e"); wall.addColorStop(1, "#2a1424"); pen.fillStyle = wall; pen.fillRect(x, y, wide - x, high - y - high * 0.07);
  pen.fillStyle = "#e8c48a"; pen.fillRect(x - 7, y, wide - x + 7, 8); pen.fillStyle = "#8c5a44"; pen.fillRect(x - 4, y + 8, wide - x + 4, 5);
  const w = (wide - x) / 5; for (let row = 0; row < 5; row++) for (let column = 0; column < 2; column++) { pen.fillStyle = (row * 3 + column * 5) % 4 ? "#ffcf73" : "#3b2030"; pen.fillRect(x + w * (0.8 + column * 2), y + 32 + row * high * 0.072, w * 1.3, high * 0.036); }
  pen.fillStyle = "#35b37e"; pen.beginPath(); const mid = (x + wide) / 2; pen.moveTo(mid - 11, y - 46); pen.lineTo(mid + 11, y - 46); pen.lineTo(mid, y - 30); pen.fill(); // down here
}
function drawRock(pen, x, y, size, turn) { pen.save(); pen.translate(x, y); pen.rotate(turn); pen.fillStyle = "#4a2c30"; pen.beginPath(); [[-1, -0.3], [-0.3, -1], [0.7, -0.8], [1, 0.1], [0.4, 0.9], [-0.7, 0.7]].forEach(([a, b], i) => pen[i ? "lineTo" : "moveTo"](a * size, b * size)); pen.fill(); pen.fillStyle = shade("#8a5a44", 0.1); pen.beginPath(); [[-1, -0.3], [-0.3, -1], [0.7, -0.8], [0.1, -0.2]].forEach(([a, b], i) => pen[i ? "lineTo" : "moveTo"](a * size, b * size)); pen.fill(); pen.restore(); }

const kit = begin(game);
