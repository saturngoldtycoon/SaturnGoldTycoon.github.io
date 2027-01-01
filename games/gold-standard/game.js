// =====================================================================
// THE GOLD STANDARD — run the show from the wings
// =====================================================================
// Before each act, look at the crowd and pick what they need:
//   asleep wants something LOUD, angry wants something FUNNY,
//   dizzy wants something GENTLE.
// While the act is on, things break. Tap each one before its ring runs out.
import { $, begin, say, sound, drawPerson, newLook, clamp, mix, between, oneOf, shuffled, pick, loadPicture } from "../kit/kit.js";

// ----- NUMBERS YOU CAN CHANGE -----
const ACTS = 6, ACT_SECONDS = 13;
const RIGHT_ACT = 16, WRONG_ACT = -18, FIXED = 3, BROKEN = -11, SCARED_CAT = -9; // how the crowd feels about it, out of 100
const MOODS = {
  sleep: { wants: "loud", looks: "They're nodding off." },
  angry: { wants: "funny", looks: "They're getting mean." },
  dizzy: { wants: "gentle", looks: "Their heads are spinning." },
};
const PROGRAM = [
  { name: "The One-Man Band", kind: "loud", line: "Eleven instruments. None in tune.", does: "drum" }, { name: "Brass Belinda", kind: "loud", line: "She once woke up a lighthouse.", does: "sing" }, { name: "Strongman Otto", kind: "loud", line: "Lifts things. Yells about it.", does: "lift" }, { name: "The Tap Twins", kind: "loud", line: "There is only one of them.", does: "tap" },
  { name: "Wobbly Walter", kind: "funny", line: "Falls down. Professionally.", does: "wobble" }, { name: "Plates Magee", kind: "funny", line: "The plates are not insured.", does: "juggle" }, { name: "The Worst Magician", kind: "funny", line: "The rabbit quit.", does: "magic" }, { name: "Mr. Pie", kind: "funny", line: "You can guess.", does: "wobble" },
  { name: "Madame Hush", kind: "gentle", line: "Hums. That's it. It's lovely.", does: "sway" }, { name: "The Paper Moon", kind: "gentle", line: "A slow dance, for one.", does: "sway" }, { name: "Old Feathers", kind: "gentle", line: "Tells a story about a pond.", does: "story" }, { name: "Soft-Shoe Sal", kind: "gentle", line: "Dances like snow.", does: "tap" },
];
// What can go wrong, and where on the stage it happens (0 to 1 across, 0 to 1 down the stage).
const TROUBLES = {
  light: { says: "The light fell asleep", at: () => [between(0.2, 0.8), 0.13] }, rope: { says: "The sandbag is loose", at: () => [oneOf([0.17, 0.83]), 0.38] }, mic: { says: "The mic is squealing", at: () => [oneOf([0.34, 0.66]), 0.66] },
  curtain: { says: "The curtain is coming down", at: () => [oneOf([0.1, 0.9]), 0.62] }, set: { says: "The moon is falling off", at: () => [0.5, 0.3] }, cat: { says: "", at: () => [-0.1, 0.84] },
};
const FACES = Object.fromEntries(["hype", "smug", "sleep", "angry", "dizzy"].map((mood) => [mood, loadPicture(`../../assets/images/brand/emote-${mood}.webp`)]));

let number, crowd, feeling, mood, act, performer, clock, troubles, next, left, fixed, missed, right, after, curtain = 0, jump = 0, floats;
const game = {
  id: "gold-standard", scoreName: "Applause",
  start() { number = 0; crowd = 58; feeling = 58; fixed = missed = right = 0; left = shuffled(PROGRAM); act = null; troubles = []; floats = []; after = null; mood = oneOf(Object.keys(MOODS)); nextAct(); },
  update(seconds) {
    feeling += (crowd - feeling) * Math.min(1, seconds * 3); jump = Math.max(0, jump - seconds); curtain = clamp(curtain + (act ? seconds : -seconds) * 1.8);
    for (const one of floats) one.time += seconds; floats = floats.filter((one) => one.time < 1.3);
    if (after && (after.wait -= seconds) <= 0) { const { then } = after; after = null; then(); return; }
    if (!act || after) return;
    clock += seconds; music(seconds);
    if ((next -= seconds) <= 0 && clock < ACT_SECONDS - 2.6) { next = mix(2.5, 1.25, number / ACTS) * between(0.85, 1.2); trouble(); }
    for (const one of troubles) {
      one.time += seconds; if (one.kind === "cat") { one.x += seconds * 0.2; if (one.x > 1.1) { one.isDone = true; change(4); say("They loved the cat.", 1.6); } continue; }
      if (one.time > one.lasts) { one.isDone = true; missed++; change(BROKEN); jump = 0.4; sound.bad(); say(`${TROUBLES[one.kind].says}.`, 1.6); }
    }
    troubles = troubles.filter((one) => !one.isDone);
    if (crowd <= 0) { act = null; troubles = []; say("They want their evening back.", 2.5); after = { wait: 2.4, then: over }; return; }
    if (clock >= ACT_SECONDS) { act = null; troubles = []; sound.clap(crowd, 2.2); jump = 1.2; number++; after = { wait: 2.1, then: number >= ACTS ? over : nextAct }; say(crowd > 70 ? "They're on their feet!" : crowd > 40 ? "Polite applause." : "Somebody coughed.", 2); }
  },
  press(at) {
    const { X, Y, unit } = stage(); let best = null, near = Math.max(44, unit * 0.14);
    for (const one of troubles) { const far = Math.hypot(at.x - X(one.x), at.y - Y(one.y)); if (far < near) { near = far; best = one; } }
    if (!best) return;
    best.isDone = true;
    if (best.kind === "cat") { change(SCARED_CAT); sound.tone(900, 300, 0.35, 0.2, "sawtooth"); say("You scared the cat. They saw.", 2); return; }
    fixed++; change(FIXED); sound.tone(500, 800, 0.12, 0.2); floats.push({ x: best.x, y: best.y, words: "Fixed", time: 0 });
  },
  draw,
  get state() { return { number, crowd, mood, act, troubles, spot: (one) => { const { X, Y } = stage(); return { x: X(one.x), y: Y(one.y) }; } }; }, // for testing
};
function change(much) { crowd = clamp(crowd + much, 0, 100); showBar(); }
const showBar = () => { $("left").textContent = `Act ${Math.min(number + 1, ACTS)} of ${ACTS}`; $("right").textContent = act?.name ?? ""; };
function trouble() { const isCat = number > 0 && Math.random() < 0.16 && !troubles.some((one) => one.kind === "cat"), kind = isCat ? "cat" : oneOf(["light", "rope", "mic", "curtain", "set"].filter((one) => !troubles.some((other) => other.kind === one))); if (!kind) return; const [x, y] = TROUBLES[kind].at(); troubles.push({ kind, x, y, time: 0, lasts: mix(2.9, 1.8, number / ACTS) }); if (kind === "mic") sound.tone(1900, 2400, 0.35, 0.05, "sine"); else if (kind !== "cat") sound.tone(260, 190, 0.14, 0.14); }

// ----- PICK THE NEXT ACT -----
function nextAct() {
  const before = mood; if (number) mood = oneOf(Object.keys(MOODS).filter((one) => one !== before));
  const three = shuffled(["loud", "funny", "gentle"].map((kind) => left.find((one) => one.kind === kind) ?? PROGRAM.find((one) => one.kind === kind)));
  $("bill").hidden = false; showBar(); say("");
  $("bill").innerHTML = `<h2>${MOODS[mood].looks} Who goes on?</h2>` + three.map((one, i) => `<button class="act" data-act="${i}"><b>${one.name}</b><span>${one.line} <i>${one.kind[0].toUpperCase() + one.kind.slice(1)}.</i></span></button>`).join("");
  for (const button of $("bill").querySelectorAll("[data-act]")) button.addEventListener("click", () => goOn(three[button.dataset.act]));
}
function goOn(one) {
  $("bill").hidden = true; left = left.filter((other) => other !== one); act = one; clock = 0; next = 2; troubles = []; performer = { ...newLook(), hat: HATS[one.does] };
  const isRight = one.kind === MOODS[mood].wants; if (isRight) right++; change(isRight ? RIGHT_ACT : WRONG_ACT); jump = isRight ? 0.8 : 0;
  say(isRight ? "That's the one." : "Not what they needed.", 2); sound.tone(262, 262, 0.2, 0.2); sound.tone(330, 330, 0.2, 0.2, "triangle", 0.15); sound.tone(392, 392, 0.5, 0.2, "triangle", 0.3);
}
function over() {
  const score = Math.round(crowd * 10 + fixed * 15 + right * 50);
  if (crowd > 40) sound.win();
  kit.finish({ score, heading: crowd <= 0 ? "Show's over." : crowd > 75 ? "Standing ovation." : crowd > 40 ? "They'll be back." : "They clapped. Once.", lines: crowd <= 0 ? "The crowd went home in the middle of it. The cat stayed." : `You picked ${right} of ${ACTS} acts right, fixed ${fixed} things, and let ${missed} fall on somebody.` });
}

// ----- A LITTLE PIANO, in the style of the act -----
let beat = 0; const TUNES = { loud: [[196, 247, 294, 392, 294, 247], 0.19], funny: [[262, 330, 277, 349, 294, 370, 311, 392], 0.24], gentle: [[262, 330, 392, 494, 392, 330], 0.42] };
function music(seconds) { const [notes, every] = TUNES[act.kind], now = Math.floor(clock / every); if (now !== beat) { beat = now; const pitch = notes[now % notes.length]; sound.tone(pitch, pitch * 0.995, every * 1.6, 0.05); if (now % 2 === 0) sound.tone(pitch / 2, pitch / 2, every, 0.05); } }

// ----- DRAWING -----
// The stage is a box at the top. X and Y turn 0..1 into places on the screen.
function stage() { const { wide, high } = kit.size, unit = Math.min(wide, high * 0.72), top = 92, tall = Math.min(high * 0.5, unit * 1.12), from = (wide - Math.min(wide, unit * 1.25)) / 2, long = wide - from * 2; return { X: (x) => from + x * long, Y: (y) => top + y * tall, unit, top, tall, from, long }; }
const circle = (pen, x, y, size, color) => { pen.fillStyle = color; pen.beginPath(); pen.arc(x, y, size, 0, 7); pen.fill(); };
function draw(pen, wide, high, isPlaying) {
  const { X, Y, unit, top, tall, from, long } = stage(), time = performance.now() / 1000;
  const room = pen.createLinearGradient(0, 0, 0, high); room.addColorStop(0, "#2a0a12"); room.addColorStop(1, "#0d0508"); pen.fillStyle = room; pen.fillRect(0, 0, wide, high);
  if (!isPlaying) return;
  const wall = pen.createLinearGradient(0, top, 0, top + tall); wall.addColorStop(0, "#1d2350"); wall.addColorStop(1, "#5b3f86"); pen.fillStyle = wall; pen.fillRect(from, top, long, tall);
  for (let i = 0; i < 26; i++) circle(pen, X((i * 0.377) % 1), Y(0.05 + ((i * 0.213) % 0.5)), 1 + (i % 3) * 0.7, "rgba(255,240,200,.7)"); // painted stars
  const isMoonLoose = troubles.find((one) => one.kind === "set"), moonX = X(0.5), moonY = Y(0.3); pen.save(); pen.beginPath(); pen.rect(from, top, long, tall); pen.clip(); pen.translate(moonX, moonY - unit * 0.16); pen.rotate(isMoonLoose ? Math.sin(time * 14) * 0.35 : 0); pen.strokeStyle = "#c9b27a"; pen.lineWidth = 2; pen.beginPath(); pen.moveTo(0, -unit * 0.3); pen.lineTo(0, unit * 0.06); pen.stroke(); circle(pen, 0, unit * 0.16, unit * 0.1, "#f3d98b"); circle(pen, unit * 0.045, unit * 0.14, unit * 0.085, "#2b2c5c"); pen.restore();
  // the floor
  pen.fillStyle = "#8a5430"; pen.beginPath(); pen.moveTo(from, Y(0.78)); pen.lineTo(from + long, Y(0.78)); pen.lineTo(from + long, Y(1)); pen.lineTo(from, Y(1)); pen.fill(); pen.strokeStyle = "rgba(50,24,12,.5)"; pen.lineWidth = 2; for (let i = -3; i <= 13; i++) { pen.beginPath(); pen.moveTo(X(0.5 + (i / 10 - 0.5) * 0.8), Y(0.78)); pen.lineTo(X(0.5 + (i / 10 - 0.5) * 1.3), Y(1)); pen.stroke(); }
  // the spotlight
  const light = troubles.find((one) => one.kind === "light"), aim = light ? light.x + Math.sin(time * 2) * 0.2 : 0.5;
  if (act) { const cone = pen.createLinearGradient(0, top, 0, Y(0.92)); cone.addColorStop(0, `rgba(255,240,190,${light ? 0.14 : 0.42})`); cone.addColorStop(1, `rgba(255,240,190,${light ? 0.03 : 0.16})`); pen.fillStyle = cone; pen.beginPath(); pen.moveTo(X(0.5) - 10, top); pen.lineTo(X(0.5) + 10, top); pen.lineTo(X(aim) + unit * 0.24, Y(0.9)); pen.lineTo(X(aim) - unit * 0.24, Y(0.9)); pen.fill(); pen.fillStyle = `rgba(255,240,190,${light ? 0.08 : 0.3})`; pen.beginPath(); pen.ellipse(X(aim), Y(0.9), unit * 0.24, unit * 0.045, 0, 0, 7); pen.fill(); }
  if (act) perform(pen, X(0.5), Y(0.9), unit * 0.36, time);
  drawMic(pen, X(0.66), Y(0.9), unit, troubles.some((one) => one.kind === "mic") ? Math.sin(time * 60) * 2.5 : 0);
  for (const side of [0.17, 0.83]) { const isLoose = troubles.find((one) => one.kind === "rope" && one.x === side), swing = isLoose ? Math.sin(time * 6) * 0.28 : 0, drop = isLoose ? 0.28 : 0.13; pen.save(); pen.translate(X(side), top); pen.rotate(swing); pen.strokeStyle = "#c9a86a"; pen.lineWidth = 3; pen.beginPath(); pen.moveTo(0, 0); pen.lineTo(0, tall * drop); pen.stroke(); pen.fillStyle = "#8f7a55"; pen.beginPath(); pen.ellipse(0, tall * (drop + 0.07), unit * 0.05, unit * 0.07, 0, 0, 7); pen.fill(); pen.fillStyle = "#6f5d3e"; pen.fillRect(-unit * 0.02, tall * drop, unit * 0.04, unit * 0.02); pen.restore(); }
  drawCurtain(pen, troubles.find((one) => one.kind === "curtain"));
  // the gold frame, with bulbs
  pen.strokeStyle = "#b8892e"; pen.lineWidth = 12; pen.strokeRect(from + 2, top, long - 4, tall); for (let i = 0; i <= 14; i++) circle(pen, from + (long * i) / 14, top, 4.5, (i + Math.floor(time * 4)) % 2 ? "#fff3c9" : "#e0a63a");
  for (const one of troubles) one.kind === "cat" ? drawCat(pen, X(one.x), Y(0.9), unit * 0.1, time) : drawRing(pen, X(one.x), Y(one.y), Math.max(30, unit * 0.095), 1 - one.time / one.lasts);
  for (const { x, y, words, time: t } of floats) { pen.globalAlpha = clamp(1.3 - t); pen.fillStyle = "#b8ffce"; pen.font = "800 20px Sora, sans-serif"; pen.textAlign = "center"; pen.fillText(words, X(x), Y(y) - t * 34); pen.globalAlpha = 1; }
  drawCrowd(pen, wide, high, top + tall, time);
}
function drawRing(pen, x, y, size, part) { pen.fillStyle = "rgba(255,255,255,.16)"; pen.beginPath(); pen.arc(x, y, size, 0, 7); pen.fill(); pen.lineWidth = 7; pen.strokeStyle = "rgba(0,0,0,.5)"; pen.stroke(); pen.strokeStyle = part > 0.4 ? "#ffe08a" : "#ff5a3a"; pen.lineCap = "round"; pen.beginPath(); pen.arc(x, y, size, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * clamp(part)); pen.stroke(); }
function drawMic(pen, x, y, unit, shiver) { pen.strokeStyle = "#c9ccd4"; pen.lineWidth = 4; pen.lineCap = "round"; pen.beginPath(); pen.moveTo(x - unit * 0.04, y); pen.lineTo(x + unit * 0.04, y); pen.moveTo(x, y); pen.lineTo(x + shiver, y - unit * 0.25); pen.stroke(); circle(pen, x + shiver, y - unit * 0.27, unit * 0.028, "#3a3f4a"); circle(pen, x + shiver - 2, y - unit * 0.275, unit * 0.014, "#9aa0ac"); }
function drawCurtain(pen, falling) {
  const { top, tall, from, long } = stage(), folds = 7, open = 1 - curtain * 0.86;
  for (const side of [0, 1]) { const isFalling = falling && (falling.x > 0.5) === !!side, reach = clamp(open + (isFalling ? (falling.time / falling.lasts) * 0.55 : 0)), half = (long / 2) * reach; for (let i = 0; i < folds; i++) { const wide = half / folds, x = side ? from + long - wide * (i + 1) : from + wide * i, cloth = pen.createLinearGradient(x, 0, x + wide, 0); cloth.addColorStop(0, "#5c0d14"); cloth.addColorStop(0.45, "#c22a2f"); cloth.addColorStop(1, "#4a0a10"); pen.fillStyle = cloth; pen.fillRect(x, top, wide + 1, tall); } pen.fillStyle = "#d4af37"; pen.fillRect(side ? from + long - half : from, top + tall - 10, half, 6); }
  for (let i = 0; i < 9; i++) { const wide = long / 9, x = from + wide * i; pen.fillStyle = i % 2 ? "#a51f26" : "#8a161d"; pen.beginPath(); pen.moveTo(x, top); pen.lineTo(x + wide, top); pen.quadraticCurveTo(x + wide / 2, top + tall * 0.17, x, top); pen.fill(); pen.strokeStyle = "#d4af37"; pen.lineWidth = 2.5; pen.beginPath(); pen.moveTo(x + wide, top + 1); pen.quadraticCurveTo(x + wide / 2, top + tall * 0.17, x, top + 1); pen.stroke(); }
}
const drawCat = (pen, x, y, size, time) => {
  const step = Math.sin(time * 11) * size * 0.25; pen.save(); pen.translate(x, y); pen.strokeStyle = pen.fillStyle = "#17151c"; pen.lineCap = "round"; pen.lineWidth = size * 0.2;
  for (const [leg, way] of [[-0.55, 1], [-0.35, -1], [0.4, -1], [0.6, 1]]) { pen.beginPath(); pen.moveTo(leg * size, -size * 0.55); pen.lineTo(leg * size + step * way, 0); pen.stroke(); }
  pen.beginPath(); pen.ellipse(0, -size * 0.75, size * 0.8, size * 0.34, 0, 0, 7); pen.fill(); pen.beginPath(); pen.moveTo(-size * 0.7, -size * 0.85); pen.quadraticCurveTo(-size * 1.3, -size * 1.1, -size * 1.05, -size * 1.75 + step); pen.stroke();
  pen.beginPath(); pen.arc(size * 0.85, -size * 1.15, size * 0.38, 0, 7); pen.fill(); for (const ear of [0.62, 1.08]) { pen.beginPath(); pen.moveTo(size * (ear - 0.14), -size * 1.35); pen.lineTo(size * ear, -size * 1.78); pen.lineTo(size * (ear + 0.14), -size * 1.35); pen.fill(); }
  circle(pen, size * 0.98, -size * 1.18, size * 0.08, "#ffe08a"); pen.restore();
};
// Everybody in the seats is looking at the stage, and it shows on their faces.
function drawCrowd(pen, wide, high, from, time) {
  const face = Math.min(118, wide * 0.25), rows = Math.max(1, Math.ceil((high - from - 18) / (face * 0.62))), sad = mood && (!act || feeling < 45) ? FACES[mood] : null, happy = feeling > 68 ? FACES.hype : FACES.smug;
  pen.fillStyle = "rgba(0,0,0,.35)"; pen.fillRect(0, from + 12, wide, high);
  for (let row = 0; row < rows; row++) { const many = Math.ceil(wide / (face * 0.78)) + 1; for (let i = 0; i < many; i++) {
    const id = row * 31 + i * 17, picture = sad && (!act || (id * 7) % 100 > feeling * 1.3) ? sad : happy; if (!picture.complete || !picture.naturalWidth) continue;
    const size = face * (0.84 + Math.min(row, 4) * 0.13), x = (i - (row % 2) * 0.5) * face * 0.78 + Math.sin(time + id) * 2, y = from + 18 + row * face * 0.62 - (jump > 0 ? Math.abs(Math.sin(time * 9 + id)) * 16 : 0);
    pen.drawImage(picture, x - size * 0.2, y, size, size);
  } }
  // how they feel, all together
  const long = Math.min(wide - 32, 528), x = (wide - long) / 2, y = 42; pen.fillStyle = "rgba(255,255,255,.16)"; pen.fillRect(x, y, long, 8); pen.fillStyle = feeling > 60 ? "#6fe39a" : feeling > 30 ? "#ffcf5a" : "#ff5a3a"; pen.fillRect(x, y, (long * feeling) / 100, 8);
}
// ----- THE ACTS -----
const tall = (pen, part, color, wideness = 1) => { pen.fillStyle = color; pen.fillRect(-part * 0.95 * wideness, -part * 2.7, part * 1.9 * wideness, part * 1.9); pen.fillRect(-part * 1.6, -part * 0.95, part * 3.2, part * 0.34); };
const HATS = { magic: (pen, part) => tall(pen, part, "#17141c"), story: (pen, part) => tall(pen, part, "#6b4a2a", 0.9), drum: (pen, part) => tall(pen, part, "#b3262b", 0.8), tap: (pen, part) => { pen.fillStyle = "#e6cd94"; pen.beginPath(); pen.ellipse(0, -part * 0.75, part * 1.7, part * 0.3, 0, 0, 7); pen.fill(); pen.fillRect(-part * 0.95, -part * 1.6, part * 1.9, part * 0.85); } };
function perform(pen, x, floor, size, time) {
  const t = time * 6, wave = Math.sin, hips = floor - size * 0.44;
  const poses = {
    drum: { arms: [-0.9 + wave(t * 2) * 0.5, 0.9 - wave(t * 2) * 0.5], elbows: [1.6, -1.6], legs: [-0.2, 0.2 + Math.max(0, wave(t)) * 0.5] }, sing: { arms: [-1.2 + wave(t * 0.5) * 0.3, 2.2], lean: wave(t * 0.5) * 0.1, head: -0.15 }, lift: { arms: [-2.7, 2.7], elbows: [0.3 + wave(t) * 0.25, -0.3 - wave(t) * 0.25], legs: [-0.5, 0.5] },
    tap: { arms: [-0.8 + wave(t) * 0.4, 0.8 + wave(t) * 0.4], legs: [wave(t * 1.5) * 0.5, -wave(t * 1.5) * 0.5], knees: [-0.5, 0.5], lean: wave(t * 0.75) * 0.12 }, wobble: { lean: wave(t * 0.7) * 0.5, arms: [-1.6 + wave(t * 1.4) * 0.8, 1.6 + wave(t * 1.1) * 0.8], legs: [-0.5 + wave(t) * 0.4, 0.5 + wave(t * 1.3) * 0.4] },
    juggle: { arms: [-1.9 + wave(t * 1.5) * 0.3, 1.9 + wave(t * 1.5) * 0.3], elbows: [-0.7, 0.7] }, magic: { arms: [-0.6, 1.9 + wave(t) * 0.2], elbows: [0.9, 0.2] }, sway: { lean: wave(t * 0.35) * 0.16, arms: [-2.0 + wave(t * 0.35) * 0.5, 2.0 + wave(t * 0.35) * 0.5], head: wave(t * 0.35) * 0.2 }, story: { arms: [-0.4, 1.2 + wave(t * 0.5) * 0.4], elbows: [0.8, 0.6] },
  };
  const { hands } = drawPerson(pen, x, hips, size, performer, poses[act.does]), [[lx, ly], [rx, ry]] = hands, part = size / 10;
  if (act.does === "lift") { const mid = (lx + rx) / 2, y = (ly + ry) / 2; pen.strokeStyle = "#c9ccd4"; pen.lineWidth = part * 0.5; pen.beginPath(); pen.moveTo(mid - size * 0.55, y); pen.lineTo(mid + size * 0.55, y); pen.stroke(); for (const side of [-1, 1]) circle(pen, mid + side * size * 0.55, y, part * 1.5, "#2b2b35"); }
  if (act.does === "juggle") for (let i = 0; i < 4; i++) { const a = t * 0.9 + i * 1.57; pen.fillStyle = ["#f4f2ec", "#8fc7e8", "#f2a516", "#e0508f"][i]; pen.beginPath(); pen.ellipse(x + Math.cos(a) * size * 0.34, hips - size * 0.72 + Math.sin(a) * size * 0.2, part * 0.95, part * 0.34, a, 0, 7); pen.fill(); }
  if (act.does === "drum") { circle(pen, x, hips - part * 0.4, part * 2.1, "#b3262b"); circle(pen, x, hips - part * 0.4, part * 1.7, "#f6e6bf"); }
  if (act.does === "magic") { pen.strokeStyle = "#17141c"; pen.lineWidth = part * 0.3; pen.beginPath(); pen.moveTo(rx, ry); pen.lineTo(rx + part * 1.8, ry - part * 1.4); pen.stroke(); for (let i = 0; i < 5; i++) circle(pen, rx + part * 2 + Math.cos(t + i * 1.3) * part * (1 + i * 0.4), ry - part * 1.6 + wave(t * 1.3 + i) * part * (1 + i * 0.3), 2.5, oneOf(["#ffe08a", "#fff"])); }
  if (act.does === "sing" || act.does === "sway") for (let i = 0; i < 3; i++) { const up = (time * 0.35 + i / 3) % 1; pen.globalAlpha = 1 - up; pen.fillStyle = "#ffe9b0"; pen.font = `${Math.round(size * 0.14)}px serif`; pen.fillText(i % 2 ? "\u266A" : "\u266B", x + size * (0.2 + up * 0.3) * (i % 2 ? -1 : 1), hips - size * (0.6 + up * 0.5)); pen.globalAlpha = 1; }
}
const kit = begin(game);
