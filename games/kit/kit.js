// =====================================================================
// KIT — what every small SGT game shares
// =====================================================================
//   begin()    the title page, the end page, and the loop that runs the game
//   say()      one line of text at the top, for a few seconds
//   sound      every noise is built live by the browser. No files
//   drawPerson a little person you can pose: falling, dancing, waving...
//   drawSaturn the planet in the background

export const $ = (id) => document.getElementById(id);
export const clamp = (n, low = 0, high = 1) => Math.max(low, Math.min(high, n));
export const mix = (a, b, part) => a + (b - a) * part;
export const pick = (low, high) => low + Math.floor(Math.random() * (high - low + 1));
export const between = (low, high) => low + Math.random() * (high - low);
export const oneOf = (list) => list[pick(0, list.length - 1)];
export const shuffled = (list) => list.map((one) => [Math.random(), one]).sort((a, b) => a[0] - b[0]).map(([, one]) => one);
export const loadPicture = (file) => { const picture = new Image(); picture.src = file; return picture; };

// ----- THE PAGES AND THE LOOP -----
// game needs: start(), update(seconds), draw(pen, width, height).
// It calls finish({ heading, lines, score }) when it is over.
export function begin(game) {
  const canvas = $("view"), pen = canvas.getContext("2d"), saveName = "sgt-" + game.id;
  let isPlaying = false, before = 0;
  const size = { wide: 0, high: 0 };
  const fit = () => {
    const sharp = Math.min(2, devicePixelRatio || 1);
    size.wide = innerWidth; size.high = innerHeight; canvas.width = size.wide * sharp; canvas.height = size.high * sharp; pen.setTransform(sharp, 0, 0, sharp, 0, 0);
  };
  addEventListener("resize", fit); fit();

  function play() { sound.start(); $("title").hidden = $("end").hidden = true; $("bar").hidden = false; isPlaying = true; game.start(); }
  function finish({ heading, lines, score }) {
    isPlaying = false; $("bar").hidden = true; say("");
    let best = null;
    if (score !== undefined) try { best = Math.max(score, Number(localStorage.getItem(saveName) ?? 0)); localStorage.setItem(saveName, best); } catch { best = score; } // private browsing can't save
    $("heading").textContent = heading; $("lines").textContent = lines;
    $("best").textContent = best === null ? "" : `${game.scoreName}: ${score}. Your best: ${best}.`;
    $("end").hidden = false;
  }
  for (const id of ["play", "again"]) $(id).addEventListener("click", play);
  function moment(seconds) { if (isPlaying) game.update(seconds); game.draw(pen, size.wide, size.high, isPlaying); }
  function loop(now) { const seconds = Math.min(0.05, (now - before) / 1000); before = now; moment(seconds); requestAnimationFrame(loop); }
  requestAnimationFrame(loop);

  // Your finger, in the same numbers the game draws with.
  const point = (e) => ({ x: e.clientX, y: e.clientY });
  canvas.addEventListener("pointerdown", (e) => { canvas.setPointerCapture?.(e.pointerId); if (isPlaying) game.press?.(point(e)); });
  canvas.addEventListener("pointermove", (e) => { if (isPlaying) game.move?.(point(e)); });
  const keys = new Set();
  addEventListener("keydown", (e) => keys.add(e.key)); addEventListener("keyup", (e) => keys.delete(e.key));
  const kit = { size, finish, keys, moment, game, get isPlaying() { return isPlaying; } };
  window.game = kit; // for testing
  return kit;
}

// ----- ONE LINE OF TEXT -----
let sayTimer = null;
export function say(words, seconds = 3) {
  clearTimeout(sayTimer); if (words) $("say").textContent = words; $("say").classList.toggle("on", !!words);
  if (words) sayTimer = setTimeout(() => $("say").classList.remove("on"), seconds * 1000);
}

// ----- SOUND -----
let audio = null, loud = null;
export const sound = {
  start() {
    if (audio) return void audio.resume();
    try { audio = new (window.AudioContext || window.webkitAudioContext)(); loud = audio.createGain(); loud.gain.value = 0.5; loud.connect(audio.destination); void audio.resume(); } catch { audio = null; }
  },
  // A note that slides from one pitch to another.
  tone(from, to, seconds, volume = 0.2, type = "triangle", wait = 0) {
    if (!audio) return;
    const note = audio.createOscillator(), knob = audio.createGain(), t = audio.currentTime + wait;
    note.type = type; note.frequency.setValueAtTime(from, t); note.frequency.exponentialRampToValueAtTime(to, t + seconds);
    knob.gain.setValueAtTime(0.0001, t); knob.gain.exponentialRampToValueAtTime(volume, t + 0.01); knob.gain.exponentialRampToValueAtTime(0.0001, t + seconds);
    note.connect(knob).connect(loud); note.start(t); note.stop(t + seconds + 0.05);
  },
  // Air: wind, rocks, clapping.
  hiss(pitch, seconds, volume = 0.2, wait = 0) {
    if (!audio) return;
    const many = Math.ceil(audio.sampleRate * seconds), noise = audio.createBuffer(1, many, audio.sampleRate), data = noise.getChannelData(0);
    for (let i = 0; i < many; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / many) ** 2;
    const source = audio.createBufferSource(), tube = audio.createBiquadFilter(), knob = audio.createGain();
    source.buffer = noise; tube.type = "bandpass"; tube.frequency.value = pitch; knob.gain.value = volume; source.connect(tube).connect(knob).connect(loud); source.start(audio.currentTime + wait);
  },
  good() { [523, 659, 784].forEach((pitch, i) => sound.tone(pitch, pitch, 0.25, 0.14, "triangle", i * 0.07)); },
  bad() { sound.tone(220, 110, 0.4, 0.2, "sawtooth"); sound.hiss(300, 0.25, 0.3); },
  tap() { sound.tone(700, 560, 0.06, 0.12); },
  win() { [392, 523, 659, 784, 1047].forEach((pitch, i) => sound.tone(pitch, pitch, 0.5, 0.14, "triangle", i * 0.12)); },
  clap(people = 40, seconds = 2) { for (let i = 0; i < people; i++) sound.hiss(between(900, 2300), 0.05, between(0.05, 0.16), Math.random() ** 0.7 * seconds); },
};

// ----- A LITTLE PERSON -----
// Everything hangs from the hips. size is how tall they are. Angles are in
// radians: 0 points straight down, and plus is toward the right.
const SKIN = ["#f0c7a0", "#d9a273", "#a8713f", "#7a4b2a", "#f6d9bd"], HAIR = ["#2a1a12", "#5a3418", "#a8642a", "#d8b25a", "#1a1a22", "#8a8a92"], CLOTHES = ["#e4572e", "#3d9be9", "#8f5bff", "#35b37e", "#f2a516", "#e0508f", "#d8d4c9"];
export const newLook = () => ({ skin: oneOf(SKIN), hair: oneOf(HAIR), shirt: oneOf(CLOTHES), pants: oneOf(["#2b3350", "#3a2b28", "#20303a", "#4a3a5e"]), isLongHair: Math.random() < 0.45 });
const STAND = { lean: 0, arms: [-0.25, 0.25], elbows: [0.1, -0.1], legs: [-0.12, 0.12], knees: [0, 0], head: 0 };
export function drawPerson(pen, x, y, size, look, pose = {}) {
  const { lean, arms, elbows, legs, knees, head } = { ...STAND, ...pose }, part = size / 10;
  const hand = look.gloves ?? look.skin; // give a look "gloves" to color its hands
  const limb = (fromX, fromY, angle, bend, long, thick, color, tip) => {
    const midX = fromX + Math.sin(angle) * long, midY = fromY + Math.cos(angle) * long, endX = midX + Math.sin(angle + bend) * long, endY = midY + Math.cos(angle + bend) * long;
    pen.strokeStyle = color; pen.lineWidth = thick; pen.beginPath(); pen.moveTo(fromX, fromY); pen.lineTo(midX, midY); pen.lineTo(endX, endY); pen.stroke();
    if (tip) { pen.fillStyle = tip; pen.beginPath(); pen.arc(endX, endY, thick * 0.62, 0, 7); pen.fill(); }
    return [endX, endY];
  };
  pen.save(); pen.translate(x, y); pen.rotate(lean); pen.lineCap = pen.lineJoin = "round";
  const shoulder = -part * 3.1;
  const hands = [limb(-part * 0.85, shoulder, arms[0], elbows[0], part * 1.55, part * 0.78, shade(look.shirt, -0.22), hand)]; // the far arm
  const feet = legs.map((angle, i) => limb((i ? 1 : -1) * part * 0.5, 0, angle, knees[i], part * 2.1, part * 1.0, i ? look.pants : shade(look.pants, -0.2), "#17141c"));
  pen.fillStyle = look.shirt; pen.beginPath(); pen.moveTo(-part * 1.15, shoulder - part * 0.25); pen.quadraticCurveTo(0, shoulder - part * 0.9, part * 1.15, shoulder - part * 0.25); pen.lineTo(part * 0.95, part * 0.35); pen.quadraticCurveTo(0, part * 0.7, -part * 0.95, part * 0.35); pen.closePath(); pen.fill();
  hands.push(limb(part * 0.85, shoulder, arms[1], elbows[1], part * 1.55, part * 0.78, look.shirt, hand));
  pen.translate(0, shoulder - part * 1.75); pen.rotate(head);
  if (look.isLongHair) { pen.fillStyle = look.hair; pen.beginPath(); pen.ellipse(0, part * 0.35, part * 1.32, part * 1.65, 0, 0, 7); pen.fill(); }
  pen.fillStyle = look.skin; pen.beginPath(); pen.arc(0, 0, part * 1.15, 0, 7); pen.fill();
  pen.fillStyle = look.hair; pen.beginPath(); pen.arc(0, -part * 0.12, part * 1.22, Math.PI * 1.02, Math.PI * 1.98); pen.quadraticCurveTo(part * 0.4, -part * 0.75, -part * 1.2, -part * 0.1); pen.fill();
  pen.fillStyle = "#17141c"; for (const side of [-1, 1]) { pen.beginPath(); pen.arc(side * part * 0.42, part * 0.12, part * 0.15, 0, 7); pen.fill(); }
  if (look.isScared) { pen.beginPath(); pen.ellipse(0, part * 0.62, part * 0.24, part * 0.32, 0, 0, 7); pen.fill(); }
  else { pen.strokeStyle = "#17141c"; pen.lineWidth = part * 0.16; pen.beginPath(); pen.arc(0, part * 0.35, part * 0.38, 0.35, 2.8); pen.stroke(); }
  look.hat?.(pen, part);
  pen.restore();
  const turn = ([a, b]) => [x + a * Math.cos(lean) - b * Math.sin(lean), y + a * Math.sin(lean) + b * Math.cos(lean)];
  return { hands: hands.map(turn), feet: feet.map(turn) }; // so a game can put things in their hands
}
// A lighter (plus) or darker (minus) version of a color.
export function shade(color, amount) {
  const parts = [1, 3, 5].map((i) => parseInt(color.slice(i, i + 2), 16)).map((n) => Math.round(clamp(amount < 0 ? n * (1 + amount) : n + (255 - n) * amount, 0, 255)));
  return `rgb(${parts.join()})`;
}

// ----- SATURN -----
export function drawSaturn(pen, x, y, size, tilt = -0.35) {
  const rings = (isFront) => {
    pen.save(); pen.translate(x, y); pen.rotate(tilt); pen.beginPath(); pen.rect(-size * 3, isFront ? 0 : -size * 3, size * 6, size * 3); pen.clip();
    for (const [wide, thick, color] of [[2.25, 0.05, "rgba(210,170,110,.35)"], [2.05, 0.16, "rgba(232,196,132,.75)"], [1.82, 0.10, "rgba(196,150,90,.7)"], [1.62, 0.16, "rgba(244,214,158,.85)"], [1.42, 0.05, "rgba(170,125,75,.5)"]]) {
      pen.strokeStyle = color; pen.lineWidth = size * thick; pen.beginPath(); pen.ellipse(0, 0, size * wide, size * wide * 0.27, 0, 0, 7); pen.stroke();
    }
    pen.restore();
  };
  rings(false);
  const body = pen.createRadialGradient(x - size * 0.4, y - size * 0.4, size * 0.1, x, y, size * 1.05); body.addColorStop(0, "#fbe3b0"); body.addColorStop(0.5, "#d9a35c"); body.addColorStop(1, "#3c1f16");
  pen.save(); pen.beginPath(); pen.arc(x, y, size, 0, 7); pen.clip(); pen.fillStyle = body; pen.fillRect(x - size, y - size, size * 2, size * 2);
  pen.translate(x, y); pen.rotate(tilt); for (let i = -4; i <= 4; i++) { pen.fillStyle = i % 2 ? "rgba(120,64,30,.14)" : "rgba(255,236,196,.12)"; pen.beginPath(); pen.ellipse(0, i * size * 0.21, size * 1.05, size * 0.09, 0, 0, 7); pen.fill(); }
  pen.restore(); rings(true);
}
// Stars that stay in the same place.
const STARS = Array.from({ length: 130 }, () => [Math.random(), Math.random(), Math.random()]);
export function drawStars(pen, wide, high, slide = 0) { for (const [x, y, size] of STARS) { pen.fillStyle = `rgba(255,244,220,${0.25 + size * 0.6})`; const s = 0.6 + size * 1.5; pen.fillRect(x * wide, ((y + slide * (0.3 + size)) % 1) * high, s, s); } }
