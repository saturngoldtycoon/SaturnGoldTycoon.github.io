// =====================================================================
// PLANETS — the observatory's puzzle
// =====================================================================
// How it is solved (stop here if you want to solve it yourself!):
//   The machine stopped at the wrong moment. Put it back at the right one.
//   Simple: turn the three cranks until the moons match the picture in
//     the study. Turning one crank drags the next moon along with it, so
//     start with the gold one and work outward.
//   Normal: every day, each moon moves one stud around its ring. Count the
//     studs from each moon to the gold line on the floor, and count how
//     many studs are in each ring. Find the one day when all of them
//     reach the line together, then set the days and pull the lever.
//   Genius: find the day the same way. But the lever only takes HOURS,
//     and the motor speeds up as it runs. The chart in the gear room
//     gives its speed. The days it covers are the area under that curve:
//       speed = 2At + 3Bt²    so    days = At² + Bt³
import * as THREE from "three";
import { GLTFLoader } from "../lib/GLTFLoader.js";
import { place } from "./room.js";

const MIDDLE = 14; // the machine stands this far forward
const RINGS = [2.9, 4.1, 5.3, 6.5]; // how far out each moon travels
const MOONS = [ // name, color for paintings
  ["Gold", "#d9a02c"], ["Ice", "#8fc3dc"], ["Rust", "#b4552c"], ["Bone", "#e8dfc6"],
];
export const MOON_NAMES = MOONS.map(([name]) => name);
const shuffle = (list) => { const copy = [...list]; for (let i = copy.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [copy[i], copy[j]] = [copy[j], copy[i]]; } return copy; };
const pick = (low, high) => low + Math.floor(Math.random() * (high - low + 1));

// ----- MAKING UP A NEW SKY -----
export function inventSky(level) {
  const { kind, moons, studs } = level.planets;
  if (kind === "cranks") {
    const target = Array.from({ length: moons }, () => pick(0, studs[0] - 1)), at = [...target];
    const turns = Array.from({ length: moons }, () => pick(2, studs[0] - 2)); // undo these to solve it
    turns.forEach((count, i) => { at[i] -= count; if (i + 1 < moons) at[i + 1] -= count; });
    return { studs: Array(moons).fill(studs[0]), target, at: at.map((n) => ((n % studs[0]) + studs[0]) % studs[0]) };
  }
  for (;;) {
    const rings = shuffle(studs).slice(0, moons), all = rings.reduce((a, b) => a * b, 1);
    let days = pick(Math.floor(all * 0.3), all - 3), motor = null;
    if (kind === "hours") {
      motor = { hours: pick(3, 6), a: pick(1, 4), b: pick(1, 2) };
      days = motor.a * motor.hours ** 2 + motor.b * motor.hours ** 3;
    }
    const at = rings.map((count) => ((-days % count) + count) % count);
    if (days < all && days > 14 && at.filter((n) => n === 0).length <= (motor ? 1 : 0)) return { studs: rings, target: rings.map(() => 0), at, days, motor };
  }
}

// When are the slowest moons home? The pages use these numbers.
export function sharedDays(sky) {
  const slow = sky.studs.map((_, i) => i).sort((a, b) => sky.studs[b] - sky.studs[a]);
  const first = (i) => sky.studs[i] - (sky.at[i] % sky.studs[i]), [a, b] = slow;
  let meet = first(a); while ((meet - first(b)) % sky.studs[b] !== 0 || meet < first(b)) meet += sky.studs[a];
  return { slow, nights: [0, 1, 2].map((n) => first(a) + n * sky.studs[a]), meet, every: sky.studs[a] * sky.studs[b] };
}

export async function loadMachine() { return (await new GLTFLoader().loadAsync("./planets/machine.glb")).scene; }

export function createPlanets(scene, loaded, player, sound, say, plan) {
  const puzzle = { solved: false, pieces: [], isWeighed: true, level: null, onNoise: () => {}, sky: null, set: 0, isRunning: false };
  const S = loaded.surfaces;
  const paper = (wide, high, draw) => {
    const canvas = document.createElement("canvas"); canvas.width = wide; canvas.height = high; draw(canvas.getContext("2d"), wide, high);
    const texture = new THREE.CanvasTexture(canvas); texture.colorSpace = THREE.SRGBColorSpace; texture.anisotropy = 8;
    return texture;
  };

  // ----- THE MACHINE -----
  const machine = loaded.extra, parts = {};
  const saturnSkin = paper(16, 512, (pen) => { const bands = ["#a8793f", "#c79a5c", "#dcb67c", "#b88a4e", "#e6c894", "#9c6c36", "#d3a868"]; for (let y = 0; y < 512; y++) { const n = Math.sin(y * 0.05) + Math.sin(y * 0.13 + 1) * 0.6 + Math.sin(y * 0.31 + 2) * 0.35; pen.fillStyle = bands[Math.floor(((n + 2) / 4) * 6.99)]; pen.globalAlpha = 0.75; pen.fillRect(0, y, 16, 2); } });
  const metal = (from, shine) => { const skin = from.clone(); skin.lightMap = null; skin.envMapIntensity = shine; return skin; };
  const skins = {
    gold: metal(S.gold, 1.5), beam: metal(S.beam, 1.3), rust: metal(S.rust, 1.3), wood: metal(S.wood, 1), velvet: metal(S.velvet, 1), black: metal(S.black, 1),
    m0: metal(S.gold, 2.4),
    m1: new THREE.MeshStandardMaterial({ color: "#8fc3dc", roughness: 0.16, metalness: 0.1, envMapIntensity: 1.8, normalMap: S.marble.normalMap, emissive: "#17384a", emissiveIntensity: 0.6 }),
    m2: new THREE.MeshStandardMaterial({ color: "#b9552a", roughness: 0.75, metalness: 0.2, envMapIntensity: 1.4, map: S.rust.map, normalMap: S.rust.normalMap, emissive: "#3a1206", emissiveIntensity: 0.6 }),
    m3: new THREE.MeshStandardMaterial({ color: "#efe6cd", roughness: 0.7, envMapIntensity: 1.4, normalMap: S.night.normalMap, emissive: "#2c2719", emissiveIntensity: 0.7 }),
    plaster: new THREE.MeshStandardMaterial({ map: saturnSkin, roughness: 0.55, envMapIntensity: 1.2, emissive: "#ffb765", emissiveMap: saturnSkin, emissiveIntensity: 0.22 }),
  };
  for (const part of [...machine.children]) parts[part.name] = part;
  machine.traverse((part) => { if (part.isMesh) part.material = skins[part.material.name] ?? skins.beam; });
  // Saturn's stripes run around it, whatever the model's own texture layout was.
  parts.globe.traverse((part) => { if (part.isMesh) { const spots = part.geometry.attributes.position, uv = part.geometry.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, 0.5, spots.getY(i) / 2.05 + 0.5); } });
  parts.globe.rotation.set(-0.42, 0, -0.18);
  scene.add(machine);
  const heart = new THREE.PointLight("#ffb765", 5, 13, 1.5); heart.position.copy(place(0, MIDDLE - 1.5, 3.1)); scene.add(heart);

  // A soft disc of light on the floor under each moon, to show which stud it is on.
  const glowPicture = paper(128, 128, (pen) => { const g = pen.createRadialGradient(64, 64, 0, 64, 64, 64); g.addColorStop(0, "rgba(255,255,255,1)"); g.addColorStop(0.25, "rgba(255,255,255,.55)"); g.addColorStop(1, "rgba(255,255,255,0)"); pen.fillStyle = g; pen.fillRect(0, 0, 128, 128); });
  const spots = MOONS.map(([, color]) => { const mesh = new THREE.Mesh(new THREE.PlaneGeometry(0.95, 0.95), new THREE.MeshBasicMaterial({ map: glowPicture, color: new THREE.Color(color).multiplyScalar(1.5), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false })); mesh.rotation.x = -Math.PI / 2; mesh.visible = false; scene.add(mesh); return mesh; });

  // Where a moon is: 0 is on the gold line, pointing at the dead ring.
  const angleOf = (moon) => Math.PI / 2 - (turned[moon] / puzzle.sky.studs[moon]) * Math.PI * 2;
  let turned = [0, 0, 0, 0]; // how many studs each moon has moved, fractions included
  function poseMoons() {
    puzzle.sky.studs.forEach((_, i) => {
      const a = angleOf(i);
      parts["arm" + i].rotation.y = a;
      spots[i].position.copy(place(Math.cos(a) * RINGS[i], MIDDLE + Math.sin(a) * RINGS[i], 0.016 + i * 0.002)); spots[i].visible = true;
    });
  }
  // The studs light up between a moon and the gold line. Count the lit ones:
  // that is how many days until the moon gets there.
  const lit = [];
  let litFor = "";
  function lightStuds() {
    const now = turned.map((n) => Math.round(n)).join() + puzzle.isRunning;
    if (now === litFor) return;
    litFor = now;
    lit.forEach(({ caps, count, ring }) => {
      const at = ((Math.round(turned[ring]) % count) + count) % count, one = new THREE.Object3D();
      for (let k = 0; k < count; k++) {
        const isLit = !puzzle.isRunning && at > 0 && (k > at || k === 0), a = Math.PI / 2 - (k / count) * Math.PI * 2;
        one.position.copy(place(Math.cos(a) * RINGS[ring], MIDDLE + Math.sin(a) * RINGS[ring], 0.045)); one.scale.setScalar(isLit ? (k ? 1 : 1.5) : 0.0001); one.updateMatrix(); caps.setMatrixAt(k, one.matrix);
      }
      caps.instanceMatrix.needsUpdate = true;
    });
  }
  let wheel = 0; // turns the gears, the ring and the sky
  function turnGears() {
    [1, -2.2, -1.83, 2.4, 1.69].forEach((speed, i) => { parts["gear" + i].rotation.x = wheel * speed; });
    parts.gear5.rotation.y = wheel * 1.2; parts.gear6.rotation.y = -wheel * 1.56;
    parts.rings.rotation.y = wheel * 0.06;
    // The machine doesn't copy the sky. The sky copies the machine.
    scene.backgroundRotation.set(0, 0, wheel * 0.045); loaded.saturn.position.copy(place(...plan.saturn.at)).applyAxisAngle(new THREE.Vector3(0, 0, 1), wheel * 0.045);
  }

  // ----- PAINTINGS AND CHARTS -----
  const font = (size) => `700 ${size}px TitleLetters, Georgia, serif`;
  function frame(texture, wide, high, x, forward, height, turn, glow = 0.18) {
    const group = new THREE.Group(), skin = new THREE.MeshStandardMaterial({ map: texture, roughness: 0.75, envMapIntensity: 0.6, emissiveMap: texture, emissive: "#ffc48a", emissiveIntensity: glow });
    const edge = new THREE.Mesh(new THREE.BoxGeometry(wide + 0.14, high + 0.14, 0.05), skins.gold), sheet = new THREE.Mesh(new THREE.PlaneGeometry(wide, high), skin); sheet.position.z = 0.028;
    group.add(edge, sheet); group.position.copy(place(x, forward, height)); group.rotation.y = turn; group.userData.wide = wide + 0.14; scene.add(group);
    return group;
  }
  const chartPaper = (pen, w, h) => { pen.fillStyle = "#0f1b30"; pen.fillRect(0, 0, w, h); for (let i = 0; i < 90; i++) { pen.fillStyle = `rgba(150,180,220,${Math.random() * 0.05})`; pen.beginPath(); pen.arc(Math.random() * w, Math.random() * h, Math.random() * w * 0.12, 0, 7); pen.fill(); } for (let i = 0; i < 150; i++) { pen.fillStyle = `rgba(240,230,200,${Math.random() * 0.8})`; pen.fillRect(Math.random() * w, Math.random() * h, 2, 2); } };
  const GOLD = "#e2b95c";
  // The machine from above. The dead ring is at the top.
  function fromAbove(pen, cx, cy, size, places, shines) {
    pen.strokeStyle = GOLD; pen.lineWidth = size * 0.008;
    RINGS.slice(0, places.length).forEach((r) => { pen.beginPath(); pen.arc(cx, cy, (r / 6.5) * size, 0, 7); pen.stroke(); });
    pen.beginPath(); pen.moveTo(cx, cy); pen.lineTo(cx, cy - size * 1.05); pen.stroke();
    if (shines) { const beam = pen.createLinearGradient(0, cy, 0, cy - size * 1.2); beam.addColorStop(0, "rgba(255,214,130,.2)"); beam.addColorStop(1, "rgba(255,240,200,.95)"); pen.fillStyle = beam; pen.beginPath(); pen.moveTo(cx - size * 0.03, cy); pen.lineTo(cx + size * 0.03, cy); pen.lineTo(cx + size * 0.16, cy - size * 1.2); pen.lineTo(cx - size * 0.16, cy - size * 1.2); pen.fill(); }
    pen.fillStyle = "#c79a5c"; pen.beginPath(); pen.arc(cx, cy, size * 0.14, 0, 7); pen.fill(); pen.lineWidth = size * 0.02; pen.strokeStyle = GOLD; pen.beginPath(); pen.ellipse(cx, cy, size * 0.25, size * 0.07, -0.35, 0, 7); pen.stroke();
    pen.lineWidth = size * 0.035; pen.beginPath(); pen.arc(cx, cy - size * 1.24, size * 0.13, 0, 7); pen.stroke();
    places.forEach((part, i) => { // part: 0 at the top, going clockwise
      const a = part * Math.PI * 2, r = (RINGS[i] / 6.5) * size, x = cx + Math.sin(a) * r, y = cy - Math.cos(a) * r, big = size * [0.075, 0.062, 0.09, 0.054][i];
      pen.fillStyle = "#0a1220"; pen.beginPath(); pen.arc(x, y, big * 1.25, 0, 7); pen.fill(); pen.fillStyle = MOONS[i][1]; pen.beginPath(); pen.arc(x, y, big, 0, 7); pen.fill();
    });
  }
  function hangCharts(level) {
    const { sky } = puzzle, isCranks = level.planets.kind === "cranks";
    puzzle.frames = {}; // things.js lets you move these
    puzzle.frames.study = frame(paper(1024, 1180, (pen, w, h) => { chartPaper(pen, w, h); fromAbove(pen, w / 2, h * 0.58, w * 0.4, isCranks ? sky.target.map((n, i) => n / sky.studs[i]) : sky.studs.map(() => 0), true); }), 1.5, 1.73, 16.0, 14, 2.15, -Math.PI / 2, 0.3);
    puzzle.frames.entry = frame(paper(1024, 700, (pen, w, h) => { // one night: every moon moves one stud
      chartPaper(pen, w, h); pen.strokeStyle = GOLD; pen.lineWidth = 6;
      [0, 1].forEach((night) => { const cy = 200 + night * 300; pen.beginPath(); pen.moveTo(250, cy); pen.lineTo(960, cy); pen.stroke(); for (let i = 0; i < 6; i++) { pen.fillStyle = GOLD; pen.beginPath(); pen.arc(290 + i * 128, cy, 13, 0, 7); pen.fill(); } pen.fillStyle = MOONS[1][1]; pen.beginPath(); pen.arc(290 + (1 + night) * 128, cy, 40, 0, 7); pen.fill();
        pen.beginPath(); pen.fillStyle = "#f3e2b0"; pen.arc(120, cy, 52, 0, 7); pen.fill(); if (night) { pen.fillStyle = "#0f1b30"; pen.beginPath(); pen.arc(146, cy - 14, 48, 0, 7); pen.fill(); } }); // sun, then night
    }), 1.4, 0.96, 1.25, 3.2, 1.6, -Math.PI / 2, 0.26);
    // Pictures to find: the sky from above, the way it should be.
    puzzle.pictures = [paper(1024, 1024, (pen, w, h) => { chartPaper(pen, w, h); fromAbove(pen, w / 2, h * 0.6, w * 0.38, isCranks ? sky.target.map((n, i) => n / sky.studs[i]) : sky.studs.map(() => 0), true); }).image];
    if (sky.motor) { // a drawing of the motor's speed, to find
      const { a, b } = sky.motor, speed = (t) => 2 * a * t + 3 * b * t * t, most = speed(8);
      puzzle.pictures.push(paper(1200, 900, (pen, w, h) => {
        chartPaper(pen, w, h); const X = (t) => 150 + (t / 8) * 950, Y = (v) => 760 - (v / most) * 560;
        pen.strokeStyle = "rgba(226,185,92,.28)"; pen.lineWidth = 2; for (let t = 0; t <= 8; t++) { pen.beginPath(); pen.moveTo(X(t), 760); pen.lineTo(X(t), 180); pen.stroke(); }
        pen.fillStyle = "rgba(143,195,220,.28)"; pen.beginPath(); pen.moveTo(X(0), 760); for (let t = 0; t <= 5; t += 0.1) pen.lineTo(X(t), Y(speed(t))); pen.lineTo(X(5), 760); pen.fill();
        pen.strokeStyle = GOLD; pen.lineWidth = 7; pen.beginPath(); pen.moveTo(X(0), 180); pen.lineTo(X(0), 760); pen.lineTo(X(8), 760); pen.stroke();
        pen.strokeStyle = "#8fc3dc"; pen.lineWidth = 9; pen.beginPath(); for (let t = 0; t <= 8; t += 0.1) pen.lineTo(X(t), Y(speed(t))); pen.stroke();
        pen.fillStyle = "#f3e2b0"; pen.font = font(38); pen.textAlign = "center"; for (let t = 0; t <= 8; t++) pen.fillText(String(t), X(t), 806); pen.fillText("hours", 625, 860); pen.save(); pen.translate(62, 470); pen.rotate(-Math.PI / 2); pen.fillText("days each hour", 0, 0); pen.restore();
        pen.font = font(60); pen.fillText(`speed = ${2 * a}t + ${3 * b}t²`, 600, 112);
        pen.font = font(44); pen.fillStyle = "#8fc3dc"; pen.fillText("days", X(3.9), 700);
      }).image);
    }
    // Star charts in the frames around the walls.
    for (let i = 0; i < 14; i++) {
      const a = ((i * 4 + 1.5) / 56) * Math.PI * 2, degrees = (a * 180) / Math.PI;
      if ([0, 180, 270].some((e) => Math.abs(((degrees - e + 540) % 360) - 180) < 7) || Math.abs(degrees - 90) < 13) continue;
      const chart = paper(400, 540, (pen, w, h) => { chartPaper(pen, w, h); pen.strokeStyle = "rgba(226,185,92,.7)"; pen.lineWidth = 3; const stars = Array.from({ length: 7 }, () => [60 + Math.random() * 280, 70 + Math.random() * 400]); pen.beginPath(); stars.forEach(([x, y], k) => pen[k ? "lineTo" : "moveTo"](x, y)); pen.stroke(); for (const [x, y] of stars) { pen.fillStyle = "#f3e2b0"; pen.beginPath(); pen.arc(x, y, 4 + Math.random() * 6, 0, 7); pen.fill(); } pen.strokeRect(16, 16, w - 32, h - 32); });
      const sheet = new THREE.Mesh(new THREE.PlaneGeometry(0.82, 1.1), new THREE.MeshStandardMaterial({ map: chart, roughness: 0.7, emissiveMap: chart, emissive: "#9fb8e0", emissiveIntensity: 0.12 }));
      sheet.position.copy(place(Math.cos(a) * 9.11, MIDDLE + Math.sin(a) * 9.11, 2.45)); sheet.lookAt(place(0, MIDDLE, 2.45)); scene.add(sheet);
    }
  }

  // ----- THE PICTURE BESIDE THE CONTROLS (Simple) -----
  function setUpBoards(kind) {
    const { sky } = puzzle;
    if (kind === "cranks") {
      puzzle.clues = [
        { name: "3 goal", at: place(16.0, 14, 2.15), words: "This is where the moons belong. The ring is at the top.", within: 4 },
      ];
      return;
    }
    puzzle.clues = [
      { name: "3 studs", at: place(1.6, MIDDLE - 5.5, 0), words: "Every lit stud is one day until that moon reaches the gold line.", within: 5.2, aim: 0.8, seconds: 7 },
      { name: "3 numbers", at: place(0.4, MIDDLE + 5, 0), words: "The numbers say how many days each moon takes to come around again.", within: 5, aim: 0.8, seconds: 7 },
    ];
  }

  // ----- START A LEVEL -----
  puzzle.begin = (level) => {
    puzzle.level = level; const sky = (puzzle.sky = inventSky(level)); const { kind } = level.planets;
    turned = [...sky.at]; puzzle.set = 0;
    for (let i = sky.studs.length; i < 4; i++) parts["arm" + i].visible = false;
    parts.lever.visible = kind !== "cranks"; for (let i = 0; i < 3; i++) parts["crank" + i].visible = kind === "cranks";
    // Brass studs in the floor: one for every day it takes a moon to come around.
    const knob = new THREE.CylinderGeometry(0.055, 0.07, 0.03, 20);
    sky.studs.forEach((count, ring) => {
      const studs = new THREE.InstancedMesh(knob, skins.gold, count), one = new THREE.Object3D();
      for (let k = 0; k < count; k++) { const a = Math.PI / 2 - (k / count) * Math.PI * 2; one.position.copy(place(Math.cos(a) * RINGS[ring], MIDDLE + Math.sin(a) * RINGS[ring], 0.02)); one.scale.setScalar(k ? 1.25 : 2); one.scale.y = 1; one.updateMatrix(); studs.setMatrixAt(k, one.matrix); }
      studs.frustumCulled = false; scene.add(studs);
      if (kind !== "cranks") {
        const caps = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.13, 0.13, 0.02, 28), new THREE.MeshBasicMaterial({ color: new THREE.Color(MOONS[ring][1]).multiplyScalar(2.1) }), count);
        caps.frustumCulled = false; scene.add(caps); lit.push({ caps, count, ring });
        // The number of studs in this ring, inlaid beside the gold line.
        const digit = paper(128, 128, (pen) => { pen.fillStyle = "#fff"; pen.font = font(108); pen.textAlign = "center"; pen.textBaseline = "middle"; pen.fillText(String(count), 64, 70); });
        const inlay = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.5), new THREE.MeshBasicMaterial({ map: digit, color: MOONS[ring][1], transparent: true, depthWrite: false })); inlay.rotation.x = -Math.PI / 2; inlay.position.copy(place(0.42, MIDDLE + RINGS[ring] - 0.3, 0.018)); scene.add(inlay);
      }
    });
    hangCharts(level); setUpBoards(kind); poseMoons(); turnGears(); lightStuds();
    $("panelWord").textContent = kind === "hours" ? "Hours" : "Days";
    const steps = kind === "hours" ? [-1, -0.25, 0.25, 1] : [-10, -1, 1, 10];
    steps.forEach((step, i) => { $("step" + i).textContent = (step > 0 ? "+" : "−") + (Math.abs(step) === 0.25 ? "¼" : Math.abs(step)); });
    puzzle.steps = steps;
  };

  // ----- THE NUMBER PANEL (Normal and Genius) -----
  const $ = (id) => document.getElementById(id);
  const showSet = () => { $("panelNumber").textContent = Number.isInteger(puzzle.set) ? puzzle.set : puzzle.set.toFixed(2); };
  puzzle.isPanelOpen = false;
  puzzle.closePanel = () => { puzzle.isPanelOpen = false; $("panel").hidden = true; };
  puzzle.changeSet = (i) => { if (puzzle.isRunning) return; const most = puzzle.sky.motor ? 12 : 400; puzzle.set = Math.max(0, Math.min(most, puzzle.set + puzzle.steps[i])); sound.tick(); showSet(); };
  puzzle.pullLever = () => { if (!puzzle.isRunning && puzzle.set > 0) startRun(); };
  for (let i = 0; i < 4; i++) $("step" + i).onclick = () => puzzle.changeSet(i);
  $("pull").onclick = () => puzzle.pullLever();
  puzzle.throwAway = () => { puzzle.closePanel(); $("counter").hidden = true; };

  const daysAfter = (t) => (puzzle.sky.motor ? puzzle.sky.motor.a * t * t + puzzle.sky.motor.b * t * t * t : t);
  let run = null, crankTurn = [0, 0, 0], wanted = null, leverDown = 0, wins = 0;
  function startRun() {
    puzzle.isRunning = true; puzzle.closePanel();
    run = { time: 0, lasts: Math.min(13, 2.2 + daysAfter(puzzle.set) * 0.2), day: 0, from: [...turned], days: daysAfter(puzzle.set), wheel, back: false };
    sound.machine(run.lasts); puzzle.onNoise(1);
  }

  // While the machine runs, count the nights out loud. Every time a moon
  // comes home its own bell rings, so you can watch and listen for the
  // night when they all ring at once.
  const shining = [0, 0, 0, 0];
  function nightsPass(night) {
    if (night <= run.day) return;
    run.day = night; $("counter").hidden = false; $("counterNumber").textContent = night;
    const home = puzzle.sky.studs.map((count, i) => (puzzle.sky.at[i] + night) % count === 0);
    home.forEach((isHome, i) => { if (isHome) { sound.bell(i); shining[i] = 1; } });
    [...$("counterMoons").children].forEach((dot, i) => { dot.hidden = i >= home.length; dot.classList.toggle("home", !!home[i]); });
  }

  // ----- USING THINGS -----
  const aim = new THREE.Vector3(), toIt = new THREE.Vector3();
  puzzle.pieceYouSee = () => null; puzzle.nameOf = () => ""; puzzle.take = () => {}; puzzle.putDown = () => {}; puzzle.dropIt = () => { player.carrying.length = 0; }; puzzle.holdIt = () => {};
  puzzle.whereWouldItGo = () => ({ word: "" });
  puzzle.otherThing = (camera) => {
    if (puzzle.solved || puzzle.isRunning || puzzle.isPanelOpen) return null;
    camera.getWorldDirection(aim);
    if (puzzle.level.planets.kind === "cranks") {
      let best = 0.94, found = null;
      for (let i = 0; i < 3; i++) { toIt.set((i - 1) * 0.42, 1.2, -6.4).sub(camera.position); if (toIt.length() < 1.9) { const score = toIt.normalize().dot(aim); if (score > best) { best = score; found = i; } } }
      return found === null ? null : { word: `Turn ${MOONS[found][0]}`, use: () => crank(found) };
    }
    toIt.set(0, 1.25, -6.4).sub(camera.position);
    return toIt.length() < 2 && toIt.normalize().dot(aim) > 0.85 ? { word: "Use controls", use: () => { puzzle.isPanelOpen = true; $("panel").hidden = false; showSet(); } } : null;
  };
  function crank(i) {
    if (puzzle.isRunning) return;
    puzzle.isRunning = true; wanted = { time: 0, from: [...turned], moves: puzzle.sky.studs.map((_, m) => (m === i || m === i + 1 ? 1 : 0)), i, crankFrom: crankTurn[i], wheel };
    sound.crank(); puzzle.onNoise(0.3);
  }

  const wrap = (n, count) => ((Math.round(n) % count) + count) % count;
  const isRight = () => puzzle.sky.studs.every((count, i) => Math.abs(turned[i] - Math.round(turned[i])) < 0.02 && wrap(turned[i], count) === puzzle.sky.target[i] % count);
  puzzle.stage = () => (puzzle.solved ? "leave" : puzzle.level.planets.kind);
  puzzle.progress = () => puzzle.stage() + turned.map((n) => n.toFixed(1)).join();
  puzzle.floorHeight = () => 0;

  // ----- HINTS -----
  puzzle.hints = () => {
    const { sky } = puzzle, days = sky.days, list = sky.studs.map((n) => n);
    const nights = "Each moon is over a lit stud on the floor.", daily = "Every day, each moon moves one stud.";
    const count = "Count the studs from a moon to the gold line. That is how many days it needs.";
    return {
      cranks: ["Put the moons where the picture in the study shows them.", "In that picture, the ring is at the top.", "A crank can move more than one moon.", "Do gold first. Then ice. Then rust."],
      days: ["Get every moon to the gold line on the same day.", nights, daily, count, `After that, a moon comes back every ${list.join(", ")} days.`, "Write down the days for each moon. Find one that is on every list.", `It takes ${days} days.`],
      hours: ["First, find the day all the moons reach the gold line.", nights, daily, count, `That day is ${days}.`, "The lever counts hours, not days. One clue shows how fast the motor runs.", "The area under that curve is how many days have gone by.", sky.motor ? `The area is ${sky.motor.a}t² + ${sky.motor.b}t³. When is that ${days}?` : "", sky.motor ? `${sky.motor.hours} hours.` : ""],
      leave: ["The ring is awake. Walk into it."],
    }[puzzle.stage()].filter(Boolean);
  };

  // The light that runs through every moon when they line up.
  const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.07, 11.6, 28, 1, true).translate(0, 5.8, 0), new THREE.MeshBasicMaterial({ color: "#000", transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
  beam.position.copy(place(0, MIDDLE, 4.0)); beam.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(0, -1.9, -11.7).normalize()); scene.add(beam);

  // ----- EVERY MOMENT -----
  let clock = 0, mistakes = 0;
  puzzle.update = (seconds, onWrong, onSolved) => {
    clock += seconds;
    if (puzzle.isPanelOpen && Math.hypot(player.position.x, -player.position.z - 6.4) > 2.1) puzzle.closePanel();
    heart.intensity = 5 + Math.sin(clock * 1.3) * 0.5 + (puzzle.solved ? 5 : 0);
    let settled = false;
    if (wanted) { // a crank is turning
      wanted.time += seconds; const t = Math.min(1, wanted.time / 0.9), smooth = t * t * (3 - 2 * t);
      turned = wanted.from.map((n, m) => n + (wanted.moves[m] ?? 0) * smooth); crankTurn[wanted.i] = wanted.crankFrom + smooth * Math.PI; parts["crank" + wanted.i].rotation.y = -crankTurn[wanted.i]; wheel = wanted.wheel + smooth * 0.7;
      if (t >= 1) { turned = turned.map(Math.round); wanted = null; puzzle.isRunning = false; settled = true; }
    }
    if (run) { // the whole machine is running
      run.time += seconds; const t = Math.min(1, run.time / run.lasts), smooth = run.back ? 1 - t * t * (3 - 2 * t) : puzzle.sky.motor ? daysAfter(puzzle.set * t) / run.days : 0.75 * t + 0.25 * t * t * (3 - 2 * t);
      if (!run.back && run.time >= 0) nightsPass(Math.floor(run.days * smooth + 0.001));
      turned = run.from.map((n) => n + run.days * smooth); wheel = run.wheel + run.days * 0.35 * smooth;
      if (t >= 1 && run.back) { $("counter").hidden = true; turned = [...puzzle.sky.at]; wheel = run.wheel; run = null; puzzle.isRunning = false; }
      else if (t >= 1) {
        if (isRight()) { $("counter").hidden = true; run = null; puzzle.isRunning = false; settled = true; }
        else { mistakes++; onWrong(); say(mistakes === 1 ? "Not the right moment. The machine winds itself back." : "It winds itself back.", 4); run = { ...run, time: -1.2, lasts: 2.6, back: true }; sound.windBack(); }
      }
      if (run && run.time < 0) turned = run.from.map((n) => n + run.days);
    }
    leverDown += ((run && !run.back ? 1 : 0) - leverDown) * Math.min(1, seconds * 7); parts.lever.rotation.x = 0.55 - leverDown * 1.1;
    poseMoons(); turnGears(); lightStuds();
    spots.forEach((spot, i) => { shining[i] = Math.max(0, shining[i] - seconds * 1.6); spot.scale.setScalar(1 + shining[i] * 2.4); });
    if (settled && isRight() && !puzzle.solved) { puzzle.solved = true; sound.aligned(); onSolved(); }
    if (puzzle.solved) wins = Math.min(1, wins + seconds * 0.5);
    beam.material.color.setRGB(0.42 * wins, 0.29 * wins, 0.14 * wins); beam.scale.set(1, Math.max(0.001, wins), 1);
  };
  return puzzle;
}
