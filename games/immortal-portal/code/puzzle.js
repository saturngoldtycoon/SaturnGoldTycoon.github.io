// =====================================================================
// PUZZLE — your weight in gold
// =====================================================================
// How it is solved (stop here if you want to solve it yourself!):
//   What goes on the other side of the scale? You do.
//   Simple and Normal: weigh yourself on the striped plate, weigh the
//   gold, and pile up pieces that add up to exactly your weight. Then
//   stand on the empty side with empty hands.
//   Genius: there is not enough gold to match you, but the scale has a
//   long arm that works like a seesaw. A piece that weighs 3 pulls 3 on
//   the first ring, 6 on the second, 9 on the third. Fill every ring so
//   the pulls add up to your weight.
// The weights, and the answer, are different every time you play.

import * as THREE from "three";
import { place } from "./room.js";
import { METERS } from "./settings.js";
import { paper as sheetInRoom, sheet, agedPaper, oilPaint } from "./papers.js";

const PLATE = { x: -3.05, forward: 5.4, half: 0.85 };
const SCALE = { forward: 10.55, pivot: 2.9, step: 0.85 }; // step: one ring to the next
const PAN_REACH = 1.8; // where the two pans hang on Simple and Normal
const RING_HEIGHT = 1.68;

// ----- MAKING UP A NEW PUZZLE -----
const shuffle = (list) => { const copy = [...list]; for (let i = copy.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [copy[i], copy[j]] = [copy[j], copy[i]]; } return copy; };

// Every way to put `howMany` of the pieces on the rings, in order.
function everyWay(pieces, howMany) {
  if (howMany === 0) return [[]];
  return pieces.flatMap((piece, i) => everyWay(pieces.filter((_, j) => j !== i), howMany - 1).map((rest) => [piece, ...rest]));
}

export function inventPuzzle(level) {
  return level.kind === "arm" ? inventArm(level) : inventPan(level);
}
// Simple and Normal: some of the gold adds up to your weight. Which?
function inventPan(level) {
  for (;;) {
    const weights = shuffle(level.weights).slice(0, level.pieces), answersFor = new Map();
    for (let mask = 1; mask < 1 << weights.length; mask++) {
      const group = weights.map((_, i) => i).filter((i) => mask & (1 << i)), total = group.reduce((sum, i) => sum + weights[i], 0);
      answersFor.set(total, [...(answersFor.get(total) ?? []), group]);
    }
    const good = [...answersFor].filter(([total, groups]) => total < level.dialGoesTo - 6 && groups.length <= level.mostAnswers && groups.every((group) => level.piecesInAnswer.includes(group.length)));
    if (good.length) { const [yourWeight, groups] = good[Math.floor(Math.random() * good.length)]; return { weights, yourWeight, answer: groups[0] }; }
  }
}
function inventArm(level) {
  for (;;) {
    const weights = shuffle(level.weights).slice(0, level.pieces);
    const all = weights.reduce((a, b) => a + b, 0);
    const ways = everyWay(weights.map((_, i) => i), level.rings.length);
    const pull = (way) => way.reduce((sum, piece, ring) => sum + weights[piece] * level.rings[ring], 0);
    const answersFor = new Map();
    for (const way of ways) { const total = pull(way); answersFor.set(total, [...(answersFor.get(total) ?? []), way]); }
    const totals = [...answersFor.keys()], biggest = Math.max(...totals);
    // Your weight must need the long arm, have few answers, and not be
    // solved by simply hanging the heaviest piece the farthest out.
    const good = totals.filter((total) => total > all + 1 && total < biggest * 0.93 && total < level.dialGoesTo - 8 && answersFor.get(total).length <= level.mostAnswers);
    if (good.length) { const yourWeight = good[Math.floor(Math.random() * good.length)]; return { weights, yourWeight, answer: answersFor.get(yourWeight)[0] }; }
  }
}

export function createPuzzle(scene, loaded, player, sound, say, plan) {
  const puzzle = { yourWeight: 0, solved: false, pieces: [], rings: [], onYourSide: false, tilt: 0, isWeighed: false, level: null, answer: [], isArm: false, onNoise: () => {} };
  const gold = loaded.goldForLooseBars, iron = loaded.surfaces.black;

  // ----- SMALL HELPERS FOR DRAWING -----
  function paint(size, draw) {
    const paper = document.createElement("canvas");
    paper.width = paper.height = size;
    draw(paper.getContext("2d"), size);
    const texture = new THREE.CanvasTexture(paper);
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.anisotropy = 8;
    return texture;
  }
  function drawBar(pen, x, y, width) {
    const w = width / 2, h = width * 0.22;
    pen.beginPath(); pen.moveTo(x - w * 0.78, y - h); pen.lineTo(x + w * 0.78, y - h); pen.lineTo(x + w, y + h); pen.lineTo(x - w, y + h); pen.closePath(); pen.fill();
  }
  function drawFeet(pen, x, y, size) {
    for (const side of [-1, 1]) {
      pen.beginPath(); pen.ellipse(x + side * size * 0.24, y - size * 0.16, size * 0.15, size * 0.27, side * 0.12, 0, 7); pen.fill();
      pen.beginPath(); pen.ellipse(x + side * size * 0.21, y + size * 0.3, size * 0.11, size * 0.14, 0, 0, 7); pen.fill();
    }
  }
  function wear(pen, size) { // rub some of the paint off
    pen.globalCompositeOperation = "destination-out";
    for (let i = 0; i < 500; i++) { pen.fillStyle = `rgba(0,0,0,${Math.random() * 0.5})`; pen.beginPath(); pen.arc(Math.random() * size, Math.random() * size, Math.random() * size * 0.012, 0, 7); pen.fill(); }
  }
  function stencil(draw, width, parent, position, isOnWall) {
    const paintLayer = new THREE.MeshBasicMaterial({ map: paint(512, (pen, size) => { pen.fillStyle = pen.strokeStyle = "#fff"; draw(pen, size); wear(pen, size); }), color: "#5c4515", transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 });
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(width, width), paintLayer);
    mesh.position.copy(position);
    if (isOnWall) mesh.rotation.y = Math.PI / 2; else mesh.rotation.x = -Math.PI / 2;
    parent.add(mesh);
    return mesh;
  }

  // ----- PAINT ON THE FLOOR AND WALL -----
  const feet = (pen, size) => drawFeet(pen, size / 2, size / 2, size * 0.8);
  const plateFeet = stencil(feet, 0.75, scene, place(PLATE.x - 0.1, PLATE.forward, 0.135));
  plateFeet.rotation.z = Math.PI / 2;
  // ----- THE CLUES: two oil paintings, and drawings hidden in the things you open -----
  function drawPerson(pen, x, y, high) { // y is where the feet are
    pen.beginPath(); pen.arc(x, y - high * 0.88, high * 0.11, 0, 7); pen.fill();
    pen.beginPath(); pen.moveTo(x - high * 0.17, y - high * 0.72); pen.lineTo(x + high * 0.17, y - high * 0.72); pen.lineTo(x + high * 0.1, y - high * 0.34); pen.lineTo(x + high * 0.11, y); pen.lineTo(x + high * 0.02, y); pen.lineTo(x, y - high * 0.3); pen.lineTo(x - high * 0.02, y); pen.lineTo(x - high * 0.11, y); pen.lineTo(x - high * 0.1, y - high * 0.34); pen.closePath(); pen.fill();
  }
  function drawArm(pen, size, top, from, to, tilt = 0) {
    pen.lineWidth = size * 0.022;
    const at = (steps) => size * (0.4 + steps * 0.145), high = (steps) => top + steps * tilt * size;
    pen.beginPath(); pen.moveTo(at(from - 0.2), high(from - 0.2)); pen.lineTo(at(to + 0.2), high(to + 0.2));
    pen.moveTo(at(0), top); pen.lineTo(at(0) - size * 0.05, size * 0.88); pen.lineTo(at(0) + size * 0.05, size * 0.88); pen.closePath();
    for (let i = from; i <= to; i++) if (i) { pen.moveTo(at(i), high(i) - size * 0.035); pen.lineTo(at(i), high(i) + size * 0.035); }
    pen.stroke();
    return { at, high };
  }
  // A plain scale, with something on each side.
  function drawPans(pen, size, left, right) {
    pen.lineWidth = size * 0.022;
    pen.beginPath(); pen.moveTo(size * 0.2, size * 0.2); pen.lineTo(size * 0.8, size * 0.2); pen.moveTo(size * 0.5, size * 0.14); pen.lineTo(size * 0.5, size * 0.92); pen.moveTo(size * 0.38, size * 0.92); pen.lineTo(size * 0.62, size * 0.92);
    for (const x of [0.22, 0.78]) { pen.moveTo(size * (x - 0.03), size * 0.2); pen.lineTo(size * (x - 0.16), size * 0.7); pen.lineTo(size * (x + 0.16), size * 0.7); pen.lineTo(size * (x + 0.03), size * 0.2); }
    pen.stroke();
    left(size * 0.22, size * 0.685); right(size * 0.78, size * 0.65);
  }
  function drawShine(pen, x, y, size) {
    pen.beginPath(); pen.arc(x, y, size * 0.11, 0, 7); pen.stroke();
    pen.beginPath(); for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6; pen.moveTo(x + Math.cos(a) * size * 0.14, y + Math.sin(a) * size * 0.14); pen.lineTo(x + Math.cos(a) * size * 0.19, y + Math.sin(a) * size * 0.19); } pen.stroke();
  }
  const drawPile = (pen, x, y, width) => { drawBar(pen, x, y - width * 0.27, width * 0.5); drawBar(pen, x - width * 0.29, y, width * 0.5); drawBar(pen, x + width * 0.29, y, width * 0.5); };

  // An oil painting of the hall, the great scale, a man in a long coat and a heap of gold.
  function paintHall(pen, size, { isArm, isEven }) {
    const at = (x, y) => [x * size, y * size], tilt = isEven ? 0 : 0.1;
    oilPaint(pen, size, size);
    // Far wall and floor, lit from the middle.
    const wall = pen.createRadialGradient(...at(0.5, 0.36), size * 0.05, ...at(0.5, 0.4), size * 0.62); wall.addColorStop(0, isEven ? "rgba(255,206,120,.75)" : "rgba(120,96,70,.5)"); wall.addColorStop(1, "rgba(10,6,4,0)"); pen.fillStyle = wall; pen.fillRect(0, 0, size, size);
    const ground = pen.createLinearGradient(0, size * 0.72, 0, size); ground.addColorStop(0, "rgba(28,17,9,.95)"); ground.addColorStop(1, isEven ? "rgba(104,66,28,.95)" : "rgba(52,33,18,.95)"); pen.fillStyle = ground; pen.fillRect(0, size * 0.74, size, size * 0.26);
    // The portal: a great ring at the back. Asleep it is a dark hole. Awake it is a sunrise.
    const inside = pen.createRadialGradient(...at(0.5, 0.4), 0, ...at(0.5, 0.4), size * 0.25);
    if (isEven) { inside.addColorStop(0, "#fff6d8"); inside.addColorStop(0.55, "#f3b64e"); inside.addColorStop(1, "#a4521a"); } else { inside.addColorStop(0, "#07090f"); inside.addColorStop(1, "#141a26"); }
    pen.fillStyle = inside; pen.beginPath(); pen.arc(...at(0.5, 0.4), size * 0.25, 0, 7); pen.fill();
    pen.lineWidth = size * 0.045; pen.strokeStyle = "#5b4021"; pen.stroke(); pen.lineWidth = size * 0.012; pen.strokeStyle = isEven ? "#ffe2a0" : "#8a6533"; pen.beginPath(); pen.arc(...at(0.5, 0.4), size * 0.268, 3.6, 5.9); pen.stroke();
    // The post and the beam.
    const brass = (x0, x1) => { const g = pen.createLinearGradient(x0 * size, 0, x1 * size, 0); g.addColorStop(0, "#4a3013"); g.addColorStop(0.45, "#c99844"); g.addColorStop(1, "#3a240e"); return g; };
    const post = isArm ? 0.34 : 0.5, left = isArm ? 0.18 : 0.21, right = isArm ? 0.86 : 0.79, top = 0.27, beamAt = (x) => top + (x - post) * -tilt * (isArm ? 0.7 : 1) * 2;
    pen.fillStyle = brass(post - 0.022, post + 0.022); pen.fillRect((post - 0.018) * size, top * size, size * 0.036, size * 0.6); pen.fillStyle = "#3b2611"; pen.beginPath(); pen.ellipse(...at(post, 0.875), size * 0.13, size * 0.032, 0, 0, 7); pen.fill();
    pen.lineCap = "round"; pen.lineWidth = size * 0.03; pen.strokeStyle = "#3a240e"; pen.beginPath(); pen.moveTo(...at(left, beamAt(left) + 0.006)); pen.lineTo(...at(right, beamAt(right) + 0.006)); pen.stroke(); pen.lineWidth = size * 0.014; pen.strokeStyle = "#d2a04a"; pen.beginPath(); pen.moveTo(...at(left, beamAt(left) - 0.003)); pen.lineTo(...at(right, beamAt(right) - 0.003)); pen.stroke();
    pen.fillStyle = "#e3b65e"; pen.beginPath(); pen.arc(...at(post, top), size * 0.026, 0, 7); pen.fill();
    // One gold bar, with a bright top and a dark side.
    const goldBar = (x, y, wide) => { const w = wide * size, h = w * 0.36, X = x * size, Y = y * size, shine = pen.createLinearGradient(0, Y - h, 0, Y); shine.addColorStop(0, "#ffe39a"); shine.addColorStop(0.4, "#d99a2f"); shine.addColorStop(1, "#6d420f"); pen.fillStyle = shine; pen.beginPath(); pen.moveTo(X - w * 0.38, Y - h); pen.lineTo(X + w * 0.38, Y - h); pen.lineTo(X + w * 0.5, Y); pen.lineTo(X - w * 0.5, Y); pen.closePath(); pen.fill(); pen.strokeStyle = "rgba(40,20,4,.6)"; pen.lineWidth = size * 0.003; pen.stroke(); };
    // A pan on three chains.
    const pan = (x, half, drop) => { const from = beamAt(x), y = from + drop; pen.strokeStyle = "#8f6c36"; pen.lineWidth = size * 0.0055; for (const side of [-1, 0.25, 1]) { pen.beginPath(); pen.moveTo(...at(x, from)); pen.lineTo(...at(x + side * half * 0.94, y)); pen.stroke(); } pen.fillStyle = brass(x - half, x + half); pen.beginPath(); pen.ellipse(...at(x, y), half * size, half * size * 0.16, 0, 0, Math.PI); pen.fill(); pen.fillStyle = "#6b4a1f"; pen.beginPath(); pen.ellipse(...at(x, y), half * size, half * size * 0.13, 0, 0, 7); pen.fill(); return y; };
    // The man: coat, hat, face, hands in his pockets. We only see him from behind the light.
    const man = (x, feet, tall) => {
      const X = x * size, Y = feet * size, H = tall * size, rim = isEven ? "#f0b355" : "#7d5a33", dark = "#17100b";
      pen.fillStyle = dark; pen.beginPath(); pen.moveTo(X - H * 0.075, Y); pen.lineTo(X - H * 0.06, Y - H * 0.3); pen.lineTo(X + H * 0.06, Y - H * 0.3); pen.lineTo(X + H * 0.075, Y); pen.lineTo(X + H * 0.012, Y); pen.lineTo(X, Y - H * 0.22); pen.lineTo(X - H * 0.012, Y); pen.fill();
      const coat = pen.createLinearGradient(X - H * 0.17, 0, X + H * 0.17, 0); coat.addColorStop(0, "#1b120c"); coat.addColorStop(0.75, "#4a3220"); coat.addColorStop(1, rim);
      pen.fillStyle = coat; pen.beginPath(); pen.moveTo(X - H * 0.06, Y - H * 0.82); pen.bezierCurveTo(X - H * 0.17, Y - H * 0.79, X - H * 0.16, Y - H * 0.5, X - H * 0.145, Y - H * 0.16); pen.lineTo(X + H * 0.145, Y - H * 0.16); pen.bezierCurveTo(X + H * 0.16, Y - H * 0.5, X + H * 0.17, Y - H * 0.79, X + H * 0.06, Y - H * 0.82); pen.closePath(); pen.fill();
      pen.strokeStyle = "rgba(0,0,0,.55)"; pen.lineWidth = H * 0.012; pen.beginPath(); pen.moveTo(X + H * 0.01, Y - H * 0.8); pen.lineTo(X + H * 0.015, Y - H * 0.17); pen.stroke();
      const face = pen.createLinearGradient(X - H * 0.06, 0, X + H * 0.06, 0); face.addColorStop(0, "#5a3a24"); face.addColorStop(1, "#e2ab78"); pen.fillStyle = face; pen.beginPath(); pen.ellipse(X, Y - H * 0.885, H * 0.05, H * 0.066, 0, 0, 7); pen.fill();
      pen.fillStyle = dark; pen.beginPath(); pen.ellipse(X, Y - H * 0.925, H * 0.105, H * 0.02, 0, 0, 7); pen.fill(); pen.beginPath(); pen.moveTo(X - H * 0.06, Y - H * 0.925); pen.lineTo(X - H * 0.048, Y - H * 1.02); pen.quadraticCurveTo(X, Y - H * 1.045, X + H * 0.048, Y - H * 1.02); pen.lineTo(X + H * 0.06, Y - H * 0.925); pen.fill();
    };
    const his = pan(left, 0.14, isArm ? 0.46 : 0.44); man(left, his + 0.004, 0.33);
    if (isArm) { // a long arm: gold hangs far out, and the farther it is the harder it pulls
      const rings = isEven ? [0.47, 0.6, 0.73, 0.86] : [0.86];
      for (const x of rings) { pen.strokeStyle = "#8f6c36"; pen.lineWidth = size * 0.007; pen.beginPath(); pen.moveTo(...at(x, beamAt(x))); pen.lineTo(...at(x, beamAt(x) + 0.12)); pen.stroke(); goldBar(x, beamAt(x) + 0.16, 0.095); }
    } else {
      const its = pan(right, 0.14, 0.44), rows = isEven ? [3, 2, 1] : [2];
      rows.forEach((many, row) => { for (let i = 0; i < many; i++) goldBar(right + (i - (many - 1) / 2) * 0.08, its - row * 0.029, 0.084); });
    }
    // Brush marks and dirty varnish over everything, so it reads as paint.
    for (let i = 0; i < 900; i++) { const x = Math.random() * size, y = Math.random() * size, long = size * (0.01 + Math.random() * 0.035), a = Math.random() * 7; pen.strokeStyle = `rgba(${Math.random() < 0.5 ? "255,214,150" : "14,8,3"},${Math.random() * 0.11})`; pen.lineWidth = 1 + Math.random() * size * 0.007; pen.beginPath(); pen.moveTo(x, y); pen.lineTo(x + Math.cos(a) * long, y + Math.sin(a) * long); pen.stroke(); }
    const varnish = pen.createRadialGradient(...at(0.5, 0.45), size * 0.3, ...at(0.5, 0.5), size * 0.75); varnish.addColorStop(0, "rgba(60,34,8,.05)"); varnish.addColorStop(1, "rgba(12,6,2,.75)"); pen.fillStyle = varnish; pen.fillRect(0, 0, size, size);
  }

  function paintClues(isArm) {
    const lostOne = Math.floor(Math.random() * 3);
    // Hang an oil painting. Like any painting, it can be moved (places.js says what is behind it).
    const goldFrame = loaded.surfaces.gold.clone(); goldFrame.lightMap = null; goldFrame.envMapIntensity = 1.1;
    // Two paintings of this very hall. In the first the scale hangs crooked and the portal is dark.
    // In the second both sides are level, and the portal is awake. Nobody has to explain it.
    const scene1 = sheetInRoom(1000, 1000, (pen, w) => paintHall(pen, w, { isArm, isEven: false }));
    const scene2 = sheetInRoom(1000, 1000, (pen, w) => paintHall(pen, w, { isArm, isEven: true }));
    const hang = (texture, wide, at, glow) => {
      const group = new THREE.Group(), canvas = new THREE.MeshStandardMaterial({ map: texture, roughness: 0.6, envMapIntensity: 0.7, emissiveMap: texture, emissive: "#ffd9a8", emissiveIntensity: glow });
      const picture = new THREE.Mesh(new THREE.PlaneGeometry(wide, wide), canvas); picture.position.z = 0.03;
      group.add(new THREE.Mesh(new THREE.BoxGeometry(wide + 0.13, wide + 0.13, 0.05), goldFrame), picture);
      group.position.copy(at); group.rotation.y = Math.PI / 2; group.userData.wide = wide + 0.13; scene.add(group);
      return group;
    };
    const DOOR = place(-4.44, 2.53, 1.88), LOCKERS = place(-4.44, 8.52, 1.88);
    puzzle.frames = { person: hang(scene1, 0.86, DOOR, 0.75), even: hang(scene2, 0.72, LOCKERS, 0.3) };
    // Drawings to find, in brown ink on old paper.
    const ink = (draw) => sheet(900, 900, (pen, w, h) => { agedPaper(pen, w, h); pen.fillStyle = pen.strokeStyle = "#3a2411"; draw(pen, w); });
    puzzle.pictures = [ink((pen, size) => {
      if (!isArm) return drawPans(pen, size, (x, y) => drawPerson(pen, x, y, size * 0.4), (x, y) => {
        if (puzzle.level.numbers) return drawPile(pen, x, y, size * 0.22);
        // Simple: the drawing shows which pieces, but one has been scratched out.
        const shown = puzzle.answer.map((i) => puzzle.pieces[i]), wide = size * 0.3 / shown.length;
        shown.forEach(({ outline }, i) => { const at = x + (i - (shown.length - 1) / 2) * wide, big = Math.min(wide, size * 0.12) / 0.29, floor = y + size * 0.03;
          pen.beginPath(); for (const [out, up] of outline) pen.lineTo(at + out * big, floor - up * big); for (const [out, up] of [...outline].reverse()) pen.lineTo(at - out * big, floor - up * big); pen.closePath(); pen.fill();
          if (i === lostOne) { pen.save(); pen.strokeStyle = "#cdbb90"; pen.lineWidth = size * 0.012; for (let k = 0; k < 11; k++) { pen.beginPath(); pen.moveTo(at - wide * 0.6, floor - k * size * 0.014); pen.lineTo(at + wide * 0.6, floor - k * size * 0.014 - size * 0.02); pen.stroke(); } pen.restore(); }
        });
      });
      const { at } = drawArm(pen, size, size * 0.36, -1, 3);
      pen.beginPath(); for (const side of [-1, 1]) { pen.moveTo(at(-1) + side * size * 0.03, size * 0.36); pen.lineTo(at(-1) + side * size * 0.12, size * 0.84); } pen.moveTo(at(-1) - size * 0.15, size * 0.84); pen.lineTo(at(-1) + size * 0.15, size * 0.84); pen.stroke();
      drawPerson(pen, at(-1), size * 0.825, size * 0.4);
      pen.beginPath(); for (const i of [1, 2, 3]) { pen.moveTo(at(i), size * 0.36); pen.lineTo(at(i), size * 0.48); } pen.stroke();
      for (const i of [1, 2, 3]) drawBar(pen, at(i), size * 0.51, size * 0.11);
    }),
    // A dial with both hands lying in the same place.
    ink((pen, size) => {
      const middle = size / 2, r = size * 0.36; pen.lineWidth = size * 0.018; pen.beginPath(); pen.arc(middle, middle, r, 0, 7); pen.stroke();
      for (let i = 0; i <= 10; i++) { const a = -2.2 + i * 0.44; pen.beginPath(); pen.moveTo(middle + Math.sin(a) * r * 0.86, middle - Math.cos(a) * r * 0.86); pen.lineTo(middle + Math.sin(a) * r, middle - Math.cos(a) * r); pen.stroke(); }
      const a = 0.7, hand = (long, width, color) => { pen.strokeStyle = color; pen.lineWidth = size * width; pen.lineCap = "round"; pen.beginPath(); pen.moveTo(middle, middle); pen.lineTo(middle + Math.sin(a) * r * long, middle - Math.cos(a) * r * long); pen.stroke(); };
      hand(0.6, 0.06, "#b07d1e"); hand(0.84, 0.018, "#8e1f10");
    })];
  }

  function setClues() {
    const { isArm } = puzzle;
    puzzle.clues = [
      { name: "1 painting", at: place(-4.44, 2.53, 1.88), words: isArm ? "One bar far out holds up two bars close in." : "A person on one side. Gold on the other.", within: 3.4 },
      { name: "1 shine", at: place(-4.47, 8.52, 1.9), words: "When the two sides are even, the portal wakes.", within: 3.2 },
    ];
  }

  // ----- THE DIALS -----
  const angleOf = (weight, most) => -2.2 + (Math.min(weight, most * 1.03) / most) * 4.4;
  function drawFace(most, hasNumbers) {
    return paint(1024, (pen) => {
      pen.fillStyle = "#cdbb90"; pen.fillRect(0, 0, 1024, 1024);
      for (let i = 0; i < 900; i++) { pen.fillStyle = `rgba(60,34,10,${Math.random() * 0.07})`; pen.beginPath(); pen.arc(Math.random() * 1024, Math.random() * 1024, Math.random() * 30, 0, 7); pen.fill(); }
      pen.strokeStyle = pen.fillStyle = "#170e07";
      pen.textAlign = "center"; pen.textBaseline = "middle";
      pen.font = "700 92px TitleLetters, Georgia, serif";
      const big = most > 30 ? 10 : 5;
      for (let i = 0; i <= most; i++) {
        const across = Math.sin(angleOf(i, most)), up = -Math.cos(angleOf(i, most));
        if (!hasNumbers && i % 3) continue; // Simple: no numbers, just match the two hands
        const length = !hasNumbers ? 40 : i % big === 0 ? 72 : i % 5 === 0 ? 50 : 28;
        pen.lineWidth = i % big === 0 ? 14 : i % 5 === 0 ? 9 : 5;
        pen.beginPath(); pen.moveTo(512 + across * 484, 512 + up * 484); pen.lineTo(512 + across * (484 - length), 512 + up * (484 - length)); pen.stroke();
        if (hasNumbers && i % big === 0) pen.fillText(String(i), 512 + across * 340, 512 + up * 340);
      }
    });
  }
  function makeDial(position, turn, face) {
    const dial = new THREE.Group();
    dial.position.copy(position); dial.rotation.y = turn;
    const paper = new THREE.MeshStandardMaterial({ map: face, roughness: 0.55, envMapIntensity: 0.55, emissiveMap: face, emissive: "#ffcf80", emissiveIntensity: 0.1 });
    dial.add(new THREE.Mesh(new THREE.CircleGeometry(0.335, 48), paper));
    const hand = (color, width, length, depth, glow) => {
      const group = new THREE.Group(), surface = new THREE.MeshStandardMaterial({ color, roughness: 0.35, emissive: color, emissiveIntensity: glow });
      const pointer = new THREE.Mesh(new THREE.BoxGeometry(width, length, 0.006), surface);
      pointer.position.set(0, length / 2 - 0.03, depth);
      group.add(pointer, new THREE.Mesh(new THREE.SphereGeometry(width * 1.4, 16, 12), surface));
      dial.add(group);
      return group;
    };
    const yours = hand("#d89a1c", 0.024, 0.2, 0.01, 0.35); // the gold hand: your weight
    yours.visible = false;
    const needle = hand("#a3160a", 0.01, 0.31, 0.02, 0.25); // the red needle: what is on it now
    scene.add(dial);
    return { dial, paper, yours, needle, now: 0 };
  }
  function turnDial(dial, load, seconds) {
    const most = puzzle.level.dialGoesTo;
    dial.now += (load - dial.now) * Math.min(1, seconds * 3.2);
    // A slipping mind can't hold a needle still.
    const lie = Math.max(0, 1 - player.sanity / METERS.dialsLieBelow), t = performance.now();
    const wander = lie * most * 0.16 * (Math.sin(t / 310) + Math.sin(t / 173) * 0.6);
    dial.needle.rotation.z = -angleOf(Math.max(0, dial.now + wander + (load > 0.1 ? Math.sin(t / 90) * 0.05 : 0)), most);
    dial.yours.visible = puzzle.isWeighed;
    dial.yours.rotation.z = -angleOf(puzzle.yourWeight, most);
  }
  let plateDial = null, scaleDial = null;

  // ----- THE GREAT SCALE -----
  // Simple and Normal: two matching pans.
  // Genius: a short side for you, a long arm for the gold.
  const { beam, panL, panR } = loaded.moving;
  let yourSide = -PAN_REACH, panSize = 1;
  const panFeet = stencil(feet, 0.7, panL, place(-1.8, SCALE.forward, 0.515));
  const arm = new THREE.Mesh(new THREE.BoxGeometry(1.95, 0.085, 0.07), loaded.surfaces.beam.clone());
  arm.material.envMapIntensity = 0.8;
  arm.position.copy(place(2.72, SCALE.forward, SCALE.pivot));
  beam.add(arm);
  arm.visible = false;
  function setUpScale(isArm) {
    if (!isArm) { player.solids.push([1.1, 2.5, 9.85, 11.25]); return; }
    // Move your side in close, make it a little smaller, and swap the gold's pan for the long arm.
    yourSide = -SCALE.step; panSize = 0.8;
    panL.scale.set(panSize, 1, panSize);
    panL.position.set(yourSide + PAN_REACH * panSize, 0, -SCALE.forward * (1 - panSize));
    panR.visible = false; arm.visible = true;
  }

  const chainShape = new THREE.TorusGeometry(0.022, 0.0055, 6, 12), chainMetal = loaded.surfaces.pipe.clone();
  chainMetal.envMapIntensity = 0.7;
  function makeRing(steps, showMarks) {
    const x = steps * SCALE.step, group = new THREE.Group();
    group.position.copy(place(x, SCALE.forward, 0));
    const links = Math.round((SCALE.pivot - RING_HEIGHT - 0.09) / 0.036);
    const chain = new THREE.InstancedMesh(chainShape, chainMetal, links), link = new THREE.Object3D();
    for (let i = 0; i < links; i++) { link.position.set(0, SCALE.pivot - 0.03 - i * 0.036, 0); link.rotation.y = i % 2 ? Math.PI / 2 : 0; link.updateMatrix(); chain.setMatrixAt(i, link.matrix); }
    chain.frustumCulled = false;
    const loop = new THREE.Mesh(new THREE.TorusGeometry(0.085, 0.013, 12, 36), gold.clone());
    loop.position.y = RING_HEIGHT;
    group.add(chain, loop);
    if (showMarks) { // one notch for the first ring, two for the second...
      const tag = new THREE.Mesh(new THREE.PlaneGeometry(0.17, 0.085), new THREE.MeshStandardMaterial({ roughness: 0.5, emissive: "#fff", emissiveIntensity: 0.22, map: paint(256, (pen) => {
        pen.fillStyle = "#b79a5c"; pen.fillRect(0, 0, 256, 256); pen.fillStyle = "#170e07";
        const count = Math.abs(steps); for (let i = 0; i < count; i++) pen.fillRect(128 - count * 26 + i * 52 + 12, 40, 28, 176);
      }) }));
      tag.material.emissiveMap = tag.material.map;
      tag.position.set(0, RING_HEIGHT + 0.17, 0.03);
      group.add(tag);
    }
    scene.add(group);
    return { steps, x, group, loop, piece: null };
  }

  // ----- THE GOLD PIECES: big ones are not always the heavy ones -----
  const SHAPES = [
    ["Bell", 40, [[0, 0], [0.135, 0], [0.14, 0.02], [0.115, 0.06], [0.085, 0.15], [0.06, 0.2], [0, 0.22]]],
    ["Drum", 40, [[0, 0], [0.115, 0], [0.125, 0.012], [0.125, 0.14], [0.115, 0.155], [0.045, 0.16], [0.04, 0.2], [0, 0.205]]],
    ["Cone", 40, [[0, 0], [0.02, 0.0], [0.12, 0.19], [0.115, 0.215], [0.03, 0.225], [0, 0.23]]],
    ["Ball", 40, Array.from({ length: 19 }, (_, i) => [Math.sin((i / 18) * Math.PI) * 0.12, 0.12 - Math.cos((i / 18) * Math.PI) * 0.12])],
    ["Block", 4, [[0, 0], [0.13, 0], [0.145, 0.015], [0.115, 0.19], [0.1, 0.205], [0, 0.205]]],
    ["Jar", 40, [[0, 0], [0.085, 0], [0.1, 0.02], [0.13, 0.09], [0.12, 0.14], [0.07, 0.175], [0.075, 0.2], [0.06, 0.215], [0, 0.216]]],
    ["Nut", 6, [[0, 0], [0.115, 0], [0.13, 0.016], [0.13, 0.115], [0.115, 0.13], [0.04, 0.133], [0.036, 0.17], [0, 0.175]]],
  ];
  function makePiece([name, sides, outline], weight, index) {
    let shape = new THREE.LatheGeometry(outline.map(([x, y]) => new THREE.Vector2(x, y)), sides);
    const grain = shape.attributes.uv; for (let i = 0; i < grain.count; i++) grain.setY(i, grain.getY(i) * 0.35); // keep scratches the right size
    if (sides < 10) { shape = shape.toNonIndexed(); shape.computeVertexNormals(); }
    const mesh = new THREE.Group(), surface = gold.clone(), high = outline.at(-1)[1];
    const loop = new THREE.Mesh(new THREE.TorusGeometry(0.026, 0.0075, 10, 24), surface);
    loop.position.y = high + 0.02;
    mesh.add(new THREE.Mesh(shape, surface), loop);
    const piece = { name, weight, mesh, surface, high: high + 0.04, where: "floor", ring: null, note: null, outline };
    mesh.position.copy(place(-1.72 + (index % 2) * 0.32, 4.5 + index * 0.36, 0));
    mesh.rotation.y = index * 1.3;
    scene.add(mesh);
    light(piece);
    return piece;
  }
  function light(piece) { piece.surface.envMapIntensity = Math.min(3.2, 0.7 + loaded.brightnessAt(piece.mesh.position) * 5); }

  // ----- START A LEVEL -----
  puzzle.begin = (level) => {
    puzzle.level = level;
    const made = inventPuzzle(level);
    puzzle.isArm = level.kind === "arm";
    setUpScale(puzzle.isArm);
    puzzle.yourWeight = made.yourWeight; puzzle.answer = made.answer;
    const shapes = shuffle(SHAPES);
    puzzle.pieces = made.weights.map((weight, i) => makePiece(shapes[i], weight, i));
    paintClues(puzzle.isArm); setClues();
    puzzle.rings = (level.rings ?? []).map((steps) => makeRing(steps, true));
    const face = drawFace(level.dialGoesTo, level.numbers);
    plateDial = makeDial(place(-3.885, PLATE.forward, 1.75), Math.PI / 2, face);
    {
      scaleDial = makeDial(place(0, 10.27, 1.3), 0, face);
      const back = new THREE.Mesh(new THREE.CylinderGeometry(0.345, 0.345, 0.1, 48), iron);
      back.rotation.x = Math.PI / 2; back.position.z = -0.053;
      scaleDial.dial.add(new THREE.Mesh(new THREE.TorusGeometry(0.345, 0.03, 16, 64), gold.clone()), back);
    }
  };

  // ----- WHERE IS THE PLAYER STANDING? -----
  const forwardOf = (position) => -position.z;
  const onPlate = (position) => Math.abs(position.x - PLATE.x) < PLATE.half && Math.abs(forwardOf(position) - PLATE.forward) < PLATE.half;
  const onYourSide = (position) => Math.hypot(position.x - yourSide, forwardOf(position) - SCALE.forward) < 0.72 * panSize - 0.02;
  const drop = (x) => Math.sin(puzzle.tilt) * x; // how far the beam has moved at this spot
  puzzle.isOnPlate = () => onPlate(player.position);
  puzzle.floorHeight = () => (onYourSide(player.position) ? 0.5 + drop(yourSide) : onPlate(player.position) ? 0.12 : -player.position.z > 11.6 ? 0.42 : 0);

  const sum = (list) => list.reduce((total, number) => total + number, 0);
  const onThePlate = () => puzzle.pieces.filter((piece) => piece.where === "plate");
  // How hard the gold pulls. Rings on your side pull against it.
  const inPan = () => puzzle.pieces.filter((piece) => piece.where === "pan");
  puzzle.pull = () => !puzzle.isArm ? sum(inPan().map((piece) => piece.weight)) : sum(puzzle.rings.map((ring) => (ring.piece ? ring.piece.weight * ring.steps : 0)));
  puzzle.isLoaded = () => !puzzle.isArm ? inPan().length > 0 && puzzle.pull() === puzzle.yourWeight : puzzle.everyRingIsFull();
  puzzle.everyRingIsFull = () => puzzle.rings.every((ring) => ring.piece);
  puzzle.stage = () => (puzzle.solved ? "leave" : !puzzle.isWeighed ? "weigh" : puzzle.isLoaded() ? "stand" : "hang");

  // ----- HINTS: they start small and get bigger -----
  puzzle.hints = () => {
    const giveaways = puzzle.isArm
      ? puzzle.answer.map((piece, ring) => `The ${puzzle.pieces[piece].name} belongs on ring ${puzzle.rings[ring].steps}, counting out from the post.`)
      : puzzle.answer.map((piece) => `The ${puzzle.pieces[piece].name} belongs on the scale.`);
    const total = puzzle.isWeighed ? ": " + puzzle.yourWeight : "";
    const lists = {
      weigh: ["Find out how heavy you are.", "Put everything down. Stand on the striped plate."],
      hang: puzzle.isArm
        ? ["Hang gold on the arm. Farther out pulls harder.", "Weigh each piece on the striped plate first.", "Multiply: its weight times its ring number.", `Fill every ring. Add it all up. You need what you weigh${total}.`, ...giveaways.slice(0, 2)]
        : ["Put gold on one side. You are the other side.", puzzle.level.numbers ? "Weigh each piece on the striped plate. The game remembers." : "Add gold until the red needle sits on the gold one.", puzzle.level.numbers ? `Find pieces that add up to what you weigh${total}. You won't need them all.` : "One of the clues shows the right pile. Open things until you find it.", ...giveaways.slice(0, 2)],
      stand: ["Now stand on the empty side. Hold nothing.", "Scale says no? Change the gold.", ...giveaways],
      leave: ["The portal is awake. Walk into it."],
    };
    return lists[puzzle.stage()];
  };
  puzzle.progress = () => puzzle.stage() + puzzle.pull() + puzzle.pieces.filter((piece) => piece.note).length;

  // ----- TAKE, HANG AND PUT DOWN (you can carry one piece) -----
  const aim = new THREE.Vector3(), toIt = new THREE.Vector3();
  function closestToAim(camera, list, spotOf, best, farthest = 2.7) {
    camera.getWorldDirection(aim);
    let found = null;
    for (const one of list) {
      toIt.copy(spotOf(one)).sub(camera.position);
      if (toIt.length() > farthest) continue;
      const score = toIt.normalize().dot(aim);
      if (score > best) { best = score; found = one; }
    }
    return found;
  }
  const middle = new THREE.Vector3();
  puzzle.pieceYouSee = (camera) => (player.carrying.length ? null : closestToAim(camera, puzzle.pieces, (piece) => middle.copy(piece.mesh.position).setY(piece.mesh.position.y + 0.1), 0.95));
  const ringYouSee = (camera) => closestToAim(camera, puzzle.rings, (ring) => middle.set(ring.x, RING_HEIGHT - 0.1 + drop(ring.x), -SCALE.forward), 0.94, 3);
  puzzle.nameOf = (piece) => piece.name + (piece.note ? " · " + piece.note : "");

  puzzle.take = (piece) => {
    if (player.stamina < 8) { say("Too tired to lift. Catch your breath.", 3); return; }
    if (piece.ring) { piece.ring.piece = null; piece.ring = null; puzzle.onNoise(0.5); }
    if (piece.where === "pan") justHung = 0.9;
    piece.where = "hands";
    player.carrying.push(piece);
    sound.clink(true);
  };

  puzzle.whereWouldItGo = (camera) => {
    const ring = ringYouSee(camera);
    if (ring) return { where: "ring", ring, word: ring.piece ? "Swap" : "Hang here" };
    camera.getWorldDirection(aim);
    const reach = Math.min(1.7, aim.y < -0.08 ? camera.position.y / -aim.y : 1.7);
    const spot = camera.position.clone().addScaledVector(aim, Math.max(0.8, reach));
    if (!puzzle.isArm && Math.hypot(spot.x - PAN_REACH, -spot.z - SCALE.forward) < 1.3) return { where: "pan", spot, word: "Put on scale" };
    if (Math.hypot(spot.x - PLATE.x, -spot.z - PLATE.forward) < 1.15) return { where: "plate", spot, word: "Put on plate" };
    return { where: "floor", spot, word: "Put down" };
  };
  function setOnFloor(piece, spot) {
    piece.where = "floor";
    let x = Math.max(-3.7, Math.min(3.7, spot.x)), forward = Math.max(0.6, Math.min(9.2, -spot.z));
    if (Math.abs(x - PLATE.x) < 1.05 && Math.abs(forward - PLATE.forward) < 1.05) x = PLATE.x + 1.1; // not on the plate by accident
    piece.mesh.position.copy(place(x, forward, 0));
    light(piece);
  }
  puzzle.putDown = (camera) => {
    const piece = player.carrying[0];
    if (!piece) return;
    const { where, ring, spot } = puzzle.whereWouldItGo(camera);
    player.carrying.length = 0;
    piece.mesh.scale.setScalar(1);
    if (where === "ring") {
      const other = ring.piece;
      ring.piece = piece; piece.ring = ring; piece.where = "ring";
      if (other) { other.ring = null; other.where = "hands"; player.carrying.push(other); }
      piece.mesh.rotation.set(0, 0, 0);
      piece.mesh.position.set(ring.x, 0, -SCALE.forward); light(piece);
      sound.clang();
      puzzle.onNoise(1);
      justHung = 0.9;
    } else if (where === "pan") {
      piece.where = "pan";
      // Find a free spot in the pan: one in the middle, the rest around it.
      const taken = inPan().filter((other) => other !== piece).map((other) => other.slot);
      piece.slot = [0, 1, 2, 3, 4, 5, 6].find((slot) => !taken.includes(slot));
      const turn = piece.slot * Math.PI / 3, out = piece.slot ? 0.36 : 0;
      piece.mesh.position.copy(place(PAN_REACH + Math.cos(turn) * out, SCALE.forward + Math.sin(turn) * out, 0.5));
      light(piece);
      sound.clang(); puzzle.onNoise(1);
      justHung = 0.9;
    } else if (where === "plate") {
      piece.where = "plate";
      const others = onThePlate().length - 1;
      piece.mesh.position.copy(place(PLATE.x + 0.45 - (others % 3) * 0.32, PLATE.forward - 0.35 + Math.floor(others / 3) * 0.4, 0.12));
      light(piece);
      sound.thud();
    } else { setOnFloor(piece, spot); sound.thud(); }
  };
  // Out of strength, or grabbed: it slips out of your hands.
  puzzle.dropIt = () => {
    const piece = player.carrying.pop();
    if (!piece) return;
    piece.mesh.scale.setScalar(1);
    setOnFloor(piece, player.position);
    sound.thud(); puzzle.onNoise(1);
  };
  puzzle.holdIt = (camera) => {
    const piece = player.carrying[0];
    if (!piece) return;
    piece.mesh.scale.setScalar(camera.aspect > 1 ? 0.4 : 0.5);
    piece.mesh.position.set(camera.aspect > 1 ? -0.21 : -0.12, camera.aspect > 1 ? -0.2 : -0.25 + Math.sin(player.walked * 4.4) * 0.006, -0.42).applyMatrix4(camera.matrixWorld);
    piece.mesh.rotation.set(0, player.turn, 0);
    piece.surface.envMapIntensity = 1;
  };

  // ----- WHAT COMES NEXT? The paint for the next step glows softly -----
  const paintColor = new THREE.Color("#b98a2a");
  function glowNextStep() {
    const pulse = 1.5 + Math.sin(performance.now() / 420) * 0.9;
    for (const [mesh, stage] of [[plateFeet, "weigh"], [panFeet, "stand"]]) mesh.material.color.copy(paintColor).multiplyScalar(puzzle.level?.explains && puzzle.stage() === stage ? pulse : 0.45);
  }

  // ----- EVERY MOMENT -----
  let standing = 0, judged = false, justHung = 0, plateLoad = 0, plateStill = 0, plateSpoke = true;
  const canRead = () => player.sanity >= METERS.dialsLieBelow;
  puzzle.update = (seconds, onWrong, onSolved) => {
    glowNextStep();

    // The plate and its dial
    const you = onPlate(player.position), pieces = onThePlate();
    const trueLoad = sum(pieces.map((piece) => piece.weight)) + (you ? puzzle.yourWeight + sum(player.carrying.map((piece) => piece.weight)) : 0);
    const load = trueLoad;
    turnDial(plateDial, load, seconds);
    if (trueLoad !== plateLoad) { plateLoad = trueLoad; plateStill = 0; plateSpoke = trueLoad === 0; }
    plateStill += seconds;
    if (plateStill > 1.5 && !plateSpoke) {
      plateSpoke = true;
      if (!canRead()) say("The needle won't hold still. Steady your mind.", 4);
      else if (you && !pieces.length && !player.carrying.length) {
        const isNew = !puzzle.isWeighed;
        puzzle.isWeighed = player.knowsItsWeight = true;
        say(!puzzle.level.numbers ? "The gold hand stays where you left it." : `The dial reads ${load}.`, 6);
        if (isNew) sound.supply();
      } else {
        if (puzzle.level.numbers) say(`The dial reads ${load}.`, 4);
        if (puzzle.level.numbers && !you && pieces.length === 1 && canRead()) pieces[0].note = load;
      }
    }

    // The great scale
    puzzle.onYourSide = onYourSide(player.position);
    const pull = puzzle.pull(), yours = puzzle.onYourSide ? puzzle.yourWeight + sum(player.carrying.map((piece) => piece.weight)) : 0;
    if (scaleDial) turnDial(scaleDial, Math.max(0, pull), seconds);
    if (justHung > 0 && (justHung -= seconds) <= 0 && puzzle.level.numbers) say(canRead() ? (puzzle.isArm ? `The gold pulls ${pull}.` : `${pull} on the scale.`) : "The needle won't hold still. Steady your mind.", 3.5);
    // Sinks toward the stronger side, and only a little when it is close.
    const difference = yours - pull;
    const target = (difference / (Math.abs(difference) + 4)) * 0.085;
    puzzle.tilt += (target - puzzle.tilt) * Math.min(1, seconds * 1.9);
    beam.rotation.z = puzzle.tilt;
    beam.position.set(Math.sin(puzzle.tilt) * SCALE.pivot, SCALE.pivot - Math.cos(puzzle.tilt) * SCALE.pivot, 0);
    panL.position.y = drop(yourSide);
    panR.position.y = drop(PAN_REACH);
    for (const piece of inPan()) piece.mesh.position.y = 0.5 + drop(PAN_REACH);
    for (const ring of puzzle.rings) {
      ring.group.position.y = drop(ring.x);
      if (ring.piece) ring.piece.mesh.position.y = RING_HEIGHT - 0.06 - ring.piece.high + drop(ring.x);
    }

    // Stand still on your side and the scale decides.
    if (!puzzle.onYourSide) { standing = 0; judged = false; return; }
    standing += seconds;
    if (standing > 2.6 && !judged && !puzzle.solved) {
      judged = true;
      if (player.carrying.length) say("Only you belong on this side. Leave the gold.", 4);
      else if (!pull) say("The scale waits. The other side is empty.", 5);
      else if (puzzle.isArm && !puzzle.everyRingIsFull()) say("The scale waits. Every ring must carry gold.", 5);
      else if (pull === puzzle.yourWeight) { puzzle.solved = true; onSolved(); }
      else { onWrong(); say(pull < puzzle.yourWeight ? "You are heavier than the gold." : "The gold is heavier than you.", 5); }
    }
  };
  return puzzle;
}
