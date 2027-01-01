// =====================================================================
// SCHOOL — one classroom, one blackboard, and a bell
// =====================================================================
// How it is solved (stop here if you want to solve it yourself!):
//   The blackboard is full of brass pegs, and the chalk runs from peg to
//   peg. Draw the right thing, then ring the bell. The blackboard sinks
//   into the floor, and the portal was behind it all along.
//   Simple: each picture shows some of the lines of one drawing. Put them
//     together in your head, then draw all of it in one go: the chalk never
//     lifts, and no line is drawn twice. Where you start matters.
//   Normal: draw a triangle. Its area has to be the number in lights, and
//     the blue pegs have to be inside it. Nothing else may be inside.
//     (Draw a box around it, then take away the corners.)
//   Genius: the small board shows how hard something is pushed, second by
//     second. Draw where it goes. The arrow is how fast it starts.
import * as THREE from "three";
import { GLTFLoader } from "../lib/GLTFLoader.js";
import { place } from "./room.js";
import { paper, lettering, createNumbers } from "./papers.js";
import { createPhotographer, blankPhoto, writeBelow } from "./photos.js";

const pick = (low, high) => low + Math.floor(Math.random() * (high - low + 1));
const oneOf = (list) => list[pick(0, list.length - 1)];
const mixed = (list) => list.map((one) => [Math.random(), one]).sort((a, b) => a[0] - b[0]).map(([, one]) => one);

// A peg is [column, row], counting from the bottom left corner.
const same = (a, b) => a[0] === b[0] && a[1] === b[1];
const areNeighbors = (a, b) => !same(a, b) && Math.abs(a[0] - b[0]) < 2 && Math.abs(a[1] - b[1]) < 2;
const lineName = (a, b) => [a, b].map((peg) => peg.join()).sort().join(" "); // the same from both ends
const pairs = (path) => path.slice(1).map((peg, i) => [path[i], peg]);

const BOARD = { forward: 13.343, middle: 1.92 }; // [how far in], [height of the middle]
const GRIDS = { trace: { columns: 4, rows: 4, across: 0.52, up: 0.52 }, area: { columns: 6, rows: 6, across: 0.35, up: 0.35 }, push: { columns: 7, rows: 7, across: 0.46, up: 0.295 } };
const CHALK = { white: "#f1efe4", faint: "#6d7670", gold: "#ffb84a", green: "#4dff8a", red: "#ff4a30", blue: "#4aa8ff" };

// ----- SIMPLE: a drawing you can make without lifting the chalk -----
export function makeDrawing({ columns, rows }) {
  for (;;) {
    const path = [[pick(0, columns - 1), pick(0, rows - 1)]], used = new Set(), crossed = new Set(), meets = {}, wanted = pick(10, 11);
    while (path.length <= wanted) {
      const from = path.at(-1), next = [];
      for (let column = 0; column < columns; column++) for (let row = 0; row < rows; row++) {
        const to = [column, row], middle = `${from[0] + column},${from[1] + row}`;
        if (areNeighbors(from, to) && !used.has(lineName(from, to)) && !(from[0] !== column && from[1] !== row && crossed.has(middle))) next.push([to, middle]);
      }
      if (!next.length) break;
      const [to, middle] = oneOf(next);
      used.add(lineName(from, to)); if (from[0] !== to[0] && from[1] !== to[1]) crossed.add(middle); // two slanted lines never cross
      for (const peg of [from, to]) meets[peg] = (meets[peg] ?? 0) + 1;
      path.push(to);
    }
    const busy = Object.values(meets).filter((count) => count > 2).length;
    if (path.length > wanted && !same(path[0], path.at(-1)) && busy >= 3) return path; // it has to have places to go wrong
  }
}

// ----- NORMAL: a triangle -----
const twiceArea = ([a, b], [c, d], [e, f]) => (c - a) * (f - b) - (e - a) * (d - b);
export const areaOf = (corners) => Math.abs(twiceArea(...corners)) / 2;
export const isInside = (peg, [a, b, c]) => { const sides = [twiceArea(a, b, peg), twiceArea(b, c, peg), twiceArea(c, a, peg)]; return sides.every((side) => side > 0) || sides.every((side) => side < 0); };
const everyPeg = ({ columns, rows }) => Array.from({ length: columns * rows }, (_, i) => [i % columns, Math.floor(i / columns)]);

// Look at every triangle there is, and choose one that only the number can settle.
export function chooseTriangle(grid) {
  const pegs = everyPeg(grid), families = new Map(); // all the triangles around the same pegs
  for (let i = 0; i < pegs.length; i++) for (let j = i + 1; j < pegs.length; j++) for (let k = j + 1; k < pegs.length; k++) {
    const corners = [pegs[i], pegs[j], pegs[k]], area = areaOf(corners);
    if (area < 3 || area > 12) continue;
    const inside = pegs.filter((peg) => isInside(peg, corners));
    if (inside.length < 2 || inside.length > 6) continue;
    const name = inside.join(" "), isSlanted = corners.every(([x, y], n) => { const [x2, y2] = corners[(n + 1) % 3]; return x !== x2 && y !== y2; });
    if (!families.has(name)) families.set(name, []);
    families.get(name).push({ corners, area, inside, isSlanted });
  }
  const good = [];
  for (const family of families.values()) for (const one of family) {
    const sameArea = family.filter(({ area }) => area === one.area);
    if (family.length >= 4 && sameArea.length <= 2 && sameArea.every(({ isSlanted }) => isSlanted)) good.push(one);
  }
  return oneOf(good);
}

// ----- GENIUS: where a push takes you -----
// In one second you move your speed, plus half the push. Then your speed grows by the push.
export function ride(pushes, speed, height) {
  const heights = [height];
  for (const push of pushes) { height += speed + push / 2; speed += push; heights.push(height); }
  return heights;
}
export function choosePushes() {
  for (;;) {
    const pushes = Array.from({ length: 6 }, () => oneOf([-4, -2, -2, 0, 2, 2, 4])), speed = pick(-2, 3), start = pick(0, 5), heights = ride(pushes, speed, start);
    const turns = heights.filter((height, i) => i && i < 6 && (height - heights[i - 1]) * (heights[i + 1] - height) < 0).length;
    if (speed && heights.every((height) => height >= 0 && height <= 6) && start + speed >= 0 && start + speed <= 6 && turns >= 2 && new Set(pushes).size >= 4) return { pushes, speed, heights };
  }
}

export async function loadSchool() { return (await new GLTFLoader().loadAsync("./school/things.glb")).scene; }

export function createSchool(scene, loaded, player, sound, say) {
  const puzzle = { solved: false, pieces: [], isWeighed: true, level: null, onNoise: () => {}, frames: {}, handles: [], clues: [], pictures: [], path: [], isClosed: false };
  const S = loaded.surfaces, parts = {};

  // ----- SURFACES -----
  const skin = (name) => { const one = S[name].clone(); one.lightMap = null; one.envMapIntensity = name === "slate" ? 0.9 : 1.5; return one; };
  const skins = Object.fromEntries(["gold", "wood", "planks", "slate", "paint", "pump", "velvet", "dark"].map((name) => [name, skin(name)]));
  for (const part of [...loaded.extra.children]) parts[part.name] = part;
  loaded.extra.traverse((part) => { if (part.isMesh) part.material = skins[part.material.name] ?? skins.wood; });
  scene.add(loaded.extra);

  // ----- THE BLACKBOARD -----
  // Everything drawn on it lives in one group, so it can sink together.
  const face = new THREE.Group(); face.position.copy(place(0, BOARD.forward, BOARD.middle)); scene.add(face);
  let kind = "trace", grid = GRIDS.trace;
  const spotOf = ([column, row]) => [(column - (grid.columns - 1) / 2) * grid.across, (row - (grid.rows - 1) / 2) * grid.up]; // from the middle of the board

  // Pegs: brass ones, and ones that glow.
  const pegShape = new THREE.SphereGeometry(0.028, 16, 12), noTurn = new THREE.Quaternion();
  const brass = new THREE.InstancedMesh(pegShape, skins.gold, 49), glowing = new THREE.InstancedMesh(pegShape, new THREE.MeshBasicMaterial({ color: "#ffffff" }), 49);
  for (const pegs of [brass, glowing]) { pegs.frustumCulled = false; face.add(pegs); }
  function showPegs(colorOf) { // colorOf(peg) gives a color, or nothing for plain brass
    const pegs = everyPeg(grid); let plain = 0, lit = 0;
    for (const peg of pegs) {
      const [x, y] = spotOf(peg), color = colorOf(peg), size = color ? 1.5 : 1, matrix = new THREE.Matrix4().compose(new THREE.Vector3(x, y, 0.012), noTurn, new THREE.Vector3(size, size, size));
      if (!color) { brass.setMatrixAt(plain++, matrix); continue; }
      glowing.setMatrixAt(lit, matrix); glowing.setColorAt(lit++, new THREE.Color(color).multiplyScalar(1.5));
    }
    brass.count = plain; glowing.count = lit; brass.instanceMatrix.needsUpdate = glowing.instanceMatrix.needsUpdate = true; if (glowing.instanceColor) glowing.instanceColor.needsUpdate = true;
  }

  // Chalk: every line on the board is one long, thin, dusty strip.
  const dust = paper(256, 32, (pen, w, h) => { pen.clearRect(0, 0, w, h); for (let i = 0; i < 2600; i++) { const edge = Math.abs(Math.random() + Math.random() - 1); pen.fillStyle = `rgba(255,255,255,${0.25 + Math.random() * 0.6})`; pen.fillRect(Math.random() * w, h / 2 + (Math.random() < 0.5 ? -1 : 1) * edge * h * 0.5, 2 + Math.random() * 4, 1.6); } });
  dust.wrapS = THREE.RepeatWrapping;
  const chalk = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshBasicMaterial({ map: dust, vertexColors: true, transparent: true, depthWrite: false, side: THREE.DoubleSide })); chalk.frustumCulled = false; chalk.raycast = () => {}; chalk.renderOrder = 1; face.add(chalk);
  function drawLines(lines) { // lines: [{ from, to, color, thick }], in pegs. Halves are allowed.
    const points = [], uvs = [], colors = [], corners = [];
    lines.forEach(({ from, to, color = CHALK.white, thick = 1 }, i) => {
      const [x1, y1] = spotOf(from), [x2, y2] = spotOf(to), long = Math.hypot(x2 - x1, y2 - y1) || 1, half = 0.011 * thick, sideX = (-(y2 - y1) / long) * half, sideY = ((x2 - x1) / long) * half, { r, g, b } = new THREE.Color(color);
      points.push(x1 + sideX, y1 + sideY, 0.004, x1 - sideX, y1 - sideY, 0.004, x2 - sideX, y2 - sideY, 0.004, x2 + sideX, y2 + sideY, 0.004);
      const slide = i * 0.37, end = slide + long * 3; uvs.push(slide, 1, slide, 0, end, 0, end, 1);
      for (let n = 0; n < 4; n++) colors.push(r, g, b);
      const at = i * 4; corners.push(at, at + 1, at + 2, at, at + 2, at + 3);
    });
    chalk.geometry.dispose(); const shape = (chalk.geometry = new THREE.BufferGeometry());
    shape.setAttribute("position", new THREE.Float32BufferAttribute(points, 3)); shape.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2)); shape.setAttribute("color", new THREE.Float32BufferAttribute(colors, 3)); shape.setIndex(corners);
    chalk.visible = lines.length > 0;
  }
  const loop = (corners, color, thick) => corners.map((peg, i) => ({ from: peg, to: corners[(i + 1) % corners.length], color, thick }));
  const boxAround = (pegs) => { const xs = pegs.map(([x]) => x), ys = pegs.map(([, y]) => y), [l, r, b, t] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)]; return [[l, b], [r, b], [r, t], [l, t]]; };
  function arrow(from, to, color) { // a line with a point on it
    const [x1, y1] = from, [x2, y2] = to, along = Math.atan2((y2 - y1) * grid.up, (x2 - x1) * grid.across);
    return [{ from, to, color }, ...[2.6, -2.6].map((turn) => ({ from: to, to: [x2 + (Math.cos(along + turn) * 0.09) / grid.across, y2 + (Math.sin(along + turn) * 0.09) / grid.up], color }))];
  }
  function curve(pushes, speed, start, color) { // the real path, smooth between the seconds
    const lines = [], steps = 8; let height = start, before = [0, start];
    pushes.forEach((push, second) => {
      for (let i = 1; i <= steps; i++) { const t = i / steps, now = [second + t, height + speed * t + (push * t * t) / 2]; lines.push({ from: before, to: now, color }); before = now; }
      height += speed + push / 2; speed += push;
    });
    return lines;
  }

  // ----- THE SMALL BOARD (Genius): how hard it is pushed, every second -----
  const small = document.createElement("canvas"); small.width = 900; small.height = 488;
  const smallPicture = new THREE.CanvasTexture(small); smallPicture.colorSpace = THREE.SRGBColorSpace; smallPicture.anisotropy = 8;
  const smallBoard = new THREE.Mesh(new THREE.PlaneGeometry(2.25, 1.22), new THREE.MeshBasicMaterial({ map: smallPicture, transparent: true, depthWrite: false })); smallBoard.position.copy(place(-3.35, 13.266, 1.95)); smallBoard.visible = false; scene.add(smallBoard);
  function drawPushes(pushes) {
    const pen = small.getContext("2d"), left = 120, wide = 120, zero = 244, one = 48; // one second across, and a push of one up
    pen.clearRect(0, 0, 900, 488); pen.lineCap = "round"; pen.textAlign = "center"; pen.textBaseline = "middle";
    const line = (x1, y1, x2, y2, color, thick) => { for (let i = 0; i < 3; i++) { const shake = () => Math.random() * 2 - 1; pen.strokeStyle = color; pen.globalAlpha = 0.5; pen.lineWidth = thick; pen.beginPath(); pen.moveTo(x1 + shake(), y1 + shake()); pen.lineTo(x2 + shake(), y2 + shake()); pen.stroke(); } pen.globalAlpha = 1; };
    for (const push of [-4, -3, -2, -1, 1, 2, 3, 4]) line(left, zero - push * one, left + wide * 6, zero - push * one, "#39443f", push % 2 ? 1 : 3);
    for (let second = 0; second <= 6; second++) line(left + second * wide, zero - 4 * one, left + second * wide, zero + 4 * one, "#39443f", 2);
    line(left, zero, left + wide * 6, zero, CHALK.white, 4); line(left, zero - 4 * one, left, zero + 4 * one, CHALK.white, 4);
    pen.fillStyle = CHALK.white; pen.font = lettering(38); for (const push of [-4, -2, 0, 2, 4]) pen.fillText(String(push).replace("-", "\u2212"), 68, zero - push * one);
    pushes.forEach((push, i) => {
      const x = left + i * wide, y = zero - push * one;
      pen.fillStyle = "rgba(255,184,74,.22)"; pen.fillRect(x, Math.min(y, zero), wide, Math.abs(push) * one);
      line(x, y, x + wide, y, CHALK.gold, 9); if (i) line(x, zero - pushes[i - 1] * one, x, y, CHALK.gold, 9);
    });
    smallPicture.needsUpdate = true;
  }

  // ----- NUMBERS IN LIGHTS (Normal) -----
  const numbers = createNumbers(), lights = new THREE.Group();
  const glass = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.309), numbers.surface), box = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.41, 0.06), skins.dark); glass.position.z = 0.034; lights.add(glass, box);
  lights.position.copy(place(0, 13.10, 3.13)); lights.visible = false; scene.add(lights);

  // ----- PICTURES: one on each side of the door, one in the classroom, one hidden -----
  const hang = (name, at, turn) => {
    const frame = new THREE.Group(); frame.add(new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.99, 0.04), skins.gold)); frame.position.copy(place(...at)); frame.rotation.y = turn; frame.userData.wide = 0.86; scene.add(frame); puzzle.frames[name] = frame;
    return (canvas) => { const map = new THREE.CanvasTexture(canvas); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8; const one = new THREE.Mesh(new THREE.PlaneGeometry(0.74, 0.868), new THREE.MeshStandardMaterial({ map, roughness: 0.75, emissiveMap: map, emissive: "#ffe9c8", emissiveIntensity: 0.26 })); one.position.z = 0.022; frame.add(one); return map; };
  };
  const nails = [hang("left", [-1.95, 3.175, 1.88], 0), hang("right", [1.95, 3.175, 1.88], 0), hang("class", [-4.725, 7.6, 1.88], Math.PI / 2)];
  let toDraw = [];
  puzzle.beforeDraw = (renderer) => {
    if (!toDraw.length) return;
    const photographer = createPhotographer(renderer); lights.visible = false;
    for (const { canvas, map, lines, blue = [], words, pushes } of toDraw) {
      showPegs((peg) => (blue.some((one) => same(one, peg)) ? CHALK.blue : null)); drawLines(lines);
      if (pushes) { // two halves: the push on top, and where it went below
        const photo = blankPhoto(), pen = canvas.getContext("2d"); drawPushes(pushes); photographer.take(scene, photo, place(-0.6, 10.6, 1.66), place(-0.6, BOARD.forward, 1.66), 40);
        pen.fillStyle = "#171411"; pen.fillRect(34, 34, 512, 512); pen.drawImage(small, 40, 120, 480, 248, 68, 42, 445, 230); pen.drawImage(photo, 34, 117, 512, 346, 82, 262, 417, 282);
      }
      else photographer.take(scene, canvas, place(0, 10.6, BOARD.middle), place(0, BOARD.forward, BOARD.middle), 42);
      if (words) writeBelow(canvas, words);
      if (map) map.needsUpdate = true;
    }
    photographer.finish(); toDraw = []; lights.visible = kind === "area"; if (kind === "push") drawPushes(puzzle.pushes); show();
  };

  // ----- START A LEVEL -----
  const spot = ([x0, y0, z0], [x1, y1, z1]) => new THREE.Box3().setFromPoints([place(x0, y0, z0), place(x1, y1, z1)]);
  puzzle.begin = (level) => {
    puzzle.level = level; ({ kind } = level.school); grid = GRIDS[kind]; puzzle.path = []; puzzle.isClosed = false;
    if (kind === "trace") {
      puzzle.answer = makeDrawing(grid); puzzle.wanted = new Set(pairs(puzzle.answer).map(([a, b]) => lineName(a, b)));
      const lines = mixed(pairs(puzzle.answer)); // deal them out to the four pictures, like cards
      toDraw = [0, 1, 2, 3].map((n) => ({ lines: lines.filter((_, i) => i % 4 === n).map(([from, to]) => ({ from, to, thick: 1.5 })) }));
    }
    if (kind === "area") {
      Object.assign(puzzle, chooseTriangle(grid));
      const halfBox = [[1, 1], [4, 1], [4, 3]], slanted = [[0, 1], [4, 2], [1, 4]], inBox = (corners) => [...loop(boxAround(corners), CHALK.faint), ...loop(corners, CHALK.white, 1.5)];
      toDraw = [
        { lines: loop([[2, 2], [3, 2], [3, 3], [2, 3]], CHALK.white, 1.5), words: "1" },
        { lines: inBox(halfBox), words: String(areaOf(halfBox)) },
        { lines: inBox(slanted), blue: everyPeg(grid).filter((peg) => isInside(peg, slanted)), words: String(areaOf(slanted)) },
        { lines: loop(boxAround(puzzle.corners), CHALK.faint, 1.5), blue: puzzle.inside }, // the box the answer just fits in
      ];
      numbers.show(String(puzzle.area));
    }
    if (kind === "push") {
      Object.assign(puzzle, choosePushes()); puzzle.path = [[0, puzzle.heights[0]]]; smallBoard.visible = true;
      // Four short rides, with the push that made them. No push at all comes first.
      toDraw = [{ pushes: [0, 0, 0], speed: 1, start: 0 }, { pushes: [2, 2], speed: 0, start: 0 }, { pushes: [2, -2, 0], speed: 0, start: 1 }, { pushes: [-2, -2], speed: 2, start: 1 }]
        .map(({ pushes, speed, start }) => ({ pushes, lines: [...curve(pushes, speed, start, CHALK.white), ...(speed ? arrow([0, start], [1, start + speed], CHALK.gold) : [])] }));
    }
    for (const one of toDraw) one.canvas = blankPhoto();
    nails.forEach((nail, i) => { toDraw[i].map = nail(toDraw[i].canvas); });
    puzzle.pictures = [toDraw[3].canvas];
    show();

    puzzle.handles = everyPeg(grid).map((peg) => {
      const [x, y] = spotOf(peg), z = BOARD.middle + y, wide = grid.across * 0.48, tall = grid.up * 0.48;
      return { peg, reach: 4, box: spot([x - wide, 13.28, z - tall], [x + wide, 13.36, z + tall]), get word() { return wordForPeg(peg); }, use: () => usePeg(peg) };
    });
    puzzle.handles.push(
      { reach: 3.2, box: spot([-1.3, 13.16, 0.82], [-0.9, 13.32, 0.985]), get word() { return isBusy() || !hasDrawn() ? "" : "Wipe it clean"; }, use: wipe },
      { reach: 3, box: spot([2.06, 12.85, 1.2], [2.5, 13.2, 2.0]), get word() { return isBusy() ? "" : "Ring the bell"; }, use: ringBell },
    );
    puzzle.clues = [
      { name: "schoolPegs", at: place(0, 13.3, 1.9), within: 4.5, words: "Brass pegs, and chalk that runs from one to the next." },
      { name: "schoolBell", at: place(2.28, 13.0, 1.7), within: 3, words: "A bell. Ring it when the drawing is done." },
      { name: "schoolPicture", at: place(-1.95, 3.17, 1.88), within: 2.6, words: { trace: "That is the blackboard in there. But only some of the lines.", area: "A little square, and the number one. That is how big one is.", push: "No push, and it goes straight. The arrow is how fast it starts." }[kind] },
      ...(kind === "area" ? [{ name: "schoolNumber", at: place(0, 13.1, 3.13), within: 6, words: "That is how big the triangle has to be. The blue pegs belong inside it." }] : []),
      ...(kind === "push" ? [{ name: "schoolPushes", at: place(-3.35, 13.27, 1.95), within: 4, words: "Six seconds. Up is a push forward, down is a push back." }] : []),
    ];
  };

  // ----- WHAT YOU SEE ON THE BOARD -----
  let marks = null; // after the bell: which lines and pegs were right
  const hasDrawn = () => puzzle.path.length > (kind === "push" ? 1 : 0);
  const inOrder = () => [...puzzle.path].sort((a, b) => a[0] - b[0]);
  function show() {
    const { path } = puzzle, last = path.at(-1), colorOfLine = (a, b) => marks?.lines?.(a, b) ?? CHALK.white;
    let lines = [];
    if (kind === "trace") lines = pairs(path).map(([from, to]) => ({ from, to, color: colorOfLine(from, to), thick: 1.5 }));
    if (kind === "area") lines = (puzzle.isClosed ? loop(path, marks?.all ?? CHALK.white, 1.5) : pairs(path).map(([from, to]) => ({ from, to, thick: 1.5 })));
    if (kind === "push" && puzzle.heights) {
      const { heights, speed, pushes } = puzzle;
      lines = puzzle.solved ? curve(pushes, speed, heights[0], CHALK.green) : pairs(inOrder()).filter(([a, b]) => b[0] - a[0] === 1).map(([from, to]) => ({ from, to, thick: 1.3 }));
      if (!puzzle.solved) lines.push(...arrow([0, heights[0]], [1, heights[0] + speed], CHALK.gold));
    }
    drawLines(lines);
    showPegs((peg) => {
      const mark = marks?.peg?.(peg); if (mark) return mark;
      if (kind === "area" && puzzle.inside?.some((one) => same(one, peg))) return CHALK.blue;
      if (kind === "push") return path.some((one) => same(one, peg)) ? (peg[0] ? CHALK.white : CHALK.gold) : null;
      return last && !puzzle.isClosed && same(last, peg) ? CHALK.gold : path.some((one) => same(one, peg)) ? CHALK.white : null;
    });
  }

  // ----- DRAW -----
  let ringing = null, sinking = 0;
  const isBusy = () => ringing || puzzle.solved;
  function wordForPeg(peg) {
    const { path, isClosed } = puzzle, last = path.at(-1);
    if (isBusy()) return "";
    if (kind === "push") return !peg[0] ? "" : path.some((one) => same(one, peg)) ? "Take it back" : "It is here";
    if (!last) return "Start here";
    if (isClosed) return path.some((one) => same(one, peg)) ? "Open it again" : "";
    if (same(last, peg)) return "Take it back";
    if (kind === "trace") return areNeighbors(last, peg) ? "Draw to here" : "";
    if (path.length === 3) return same(path[0], peg) ? "Close it" : "";
    return path.some((one) => same(one, peg)) || (path.length === 2 && !twiceArea(...path, peg)) ? "" : "Draw to here"; // three in a row is not a triangle
  }
  function usePeg(peg) {
    const word = wordForPeg(peg), { path } = puzzle; if (!word) return;
    if (word === "Draw to here" && kind === "trace" && pairs(path).some(([a, b]) => lineName(a, b) === lineName(path.at(-1), peg))) { sound.touch("stone", 0.3); return say("There is already a line there.", 3); }
    marks = null;
    if (word === "Take it back") { kind === "push" ? path.splice(path.findIndex((one) => same(one, peg)), 1) : path.pop(); sound.wipe(); }
    else if (word === "Open it again") { puzzle.isClosed = false; sound.wipe(); }
    else if (word === "Close it") { puzzle.isClosed = true; sound.chalk(); }
    else { if (kind === "push") { const old = path.findIndex(([column]) => column === peg[0]); if (old >= 0) path.splice(old, 1); } path.push(peg); sound.chalk(); }
    show();
  }
  function wipe() { puzzle.path = kind === "push" ? [[0, puzzle.heights[0]]] : []; puzzle.isClosed = false; marks = null; sound.wipe(); show(); }

  // ----- RING THE BELL -----
  function isRight() {
    const { path, wanted, heights, inside, area, isClosed } = puzzle;
    if (kind === "trace") return pairs(path).length === wanted?.size && pairs(path).every(([a, b]) => wanted.has(lineName(a, b)));
    if (kind === "area") return isClosed && areaOf(path) === area && everyPeg(grid).every((peg) => isInside(peg, path) === inside.some((one) => same(one, peg)));
    return path.length === grid.columns && path.every(([second, height]) => heights[second] === height);
  }
  function ringBell() { ringing = { time: 0 }; marks = null; sound.schoolBell(); puzzle.onNoise(1); show(); }
  function answer(onWrong, onSolved) {
    ringing = null; const { path, wanted, inside, heights } = puzzle;
    if (isRight()) { puzzle.solved = true; marks = { all: CHALK.green, lines: () => CHALK.green, peg: () => null }; show(); sound.aligned(); onSolved(); return say("The blackboard is moving.", 5); }
    onWrong();
    if (kind === "trace") {
      const good = pairs(path).filter(([a, b]) => wanted.has(lineName(a, b))).length; marks = { lines: (a, b) => (wanted.has(lineName(a, b)) ? CHALK.green : CHALK.red) };
      say(!path.length ? "There is nothing on the blackboard." : good < pairs(path).length ? "The red lines don't belong." : "So far so good. But there is more to draw.", 5);
    }
    if (kind === "area" && !puzzle.isClosed) say("It wants a triangle. Three corners, and closed.", 5);
    if (kind === "area" && puzzle.isClosed) {
      const isBlue = (peg) => inside.some((one) => same(one, peg)), isOff = (peg) => isInside(peg, path) !== isBlue(peg), off = everyPeg(grid).some(isOff);
      marks = { all: CHALK.red, peg: (peg) => (isOff(peg) ? CHALK.red : null) }; numbers.show(String(areaOf(path))); setTimeout(() => { if (!puzzle.solved) numbers.show(String(puzzle.area)); }, 4000);
      say(off ? "Only the blue pegs belong inside. The red ones are wrong." : "The right pegs, but the wrong size. That is how big yours is.", 6);
    }
    if (kind === "push") {
      const wrong = inOrder().find(([second, height]) => heights[second] !== height); marks = { peg: (peg) => (wrong && same(wrong, peg) ? CHALK.red : null) };
      say(wrong ? "It was never there. The red one is where it goes wrong." : "So far so good. But it takes six seconds.", 6);
    }
    show();
  }

  // ----- WHAT THE GAME ASKS EVERY PUZZLE -----
  puzzle.pieceYouSee = () => null; puzzle.nameOf = () => ""; puzzle.take = () => {}; puzzle.putDown = () => {}; puzzle.holdIt = () => {};
  puzzle.dropIt = () => { player.carrying.length = 0; };
  puzzle.whereWouldItGo = () => ({ word: "" }); puzzle.floorHeight = () => 0; puzzle.isLit = () => false;
  puzzle.stage = () => (puzzle.solved ? "leave" : isRight() ? "bell" : "draw");
  puzzle.progress = () => puzzle.stage() + JSON.stringify(puzzle.path) + puzzle.isClosed;
  const ROWS = ["bottom row", "second row", "third row", "fourth row", "fifth row", "sixth row", "top row"], COUNT = ["first", "second", "third", "fourth", "fifth", "sixth"];
  const say2 = ([column, row]) => `${COUNT[column]} from the left, ${row === grid.rows - 1 ? "top row" : ROWS[row]}`;
  puzzle.hints = () => {
    const { answer: drawing, corners, area, pushes, speed, heights } = puzzle;
    return {
      draw: {
        trace: ["Draw every line from all four pictures.", "Two pictures are by the door. One is in the classroom. One is hidden.", "You can't draw the same line twice. So where you start matters.", "Start at a peg where 1, 3 or 5 lines meet.",
          ...(drawing ? [`One place to start: ${say2(drawing[0])}.`, `Then go to: ${say2(drawing[1])}.`, `It ends here: ${say2(drawing.at(-1))}.`] : [])],
        area: ["Draw a triangle around the blue pegs, and no others.", "Its size has to be the number in lights.", "For the size, draw a box around it. Then take away the corners.",
          ...(corners ? [`It has to be ${area}. One corner: ${say2(corners[0])}.`, `Another corner: ${say2(corners[1])}.`, `The last corner: ${say2(corners[2])}.`] : [])],
        push: ["The small board shows the push, second by second. Draw where it goes.", "The gold arrow is the speed at the start.", "Each second: go up by the speed plus half the push.", "Then add the whole push to the speed. Do that six times.",
          ...(pushes ? [`It starts at ${heights[0]}, going ${speed} a second. The first push is ${pushes[0]}, so it gets to ${heights[1]}.`, `Now its speed is ${speed + pushes[0]}. After two seconds it is at ${heights[2]}.`, `All of it, counting rows from zero: ${heights.join(", ")}.`] : [])],
      }[kind],
      bell: ["That looks right. Ring the bell, to the right of the blackboard."],
      leave: ["The way out was behind the blackboard. Go in."],
    }[puzzle.stage()];
  };

  // ----- EVERY MOMENT -----
  const ropeTop = parts.rope.position.y;
  puzzle.update = (seconds, onWrong, onSolved) => {
    if (ringing) {
      ringing.time += seconds; parts.rope.position.y = ropeTop - 0.10 * Math.abs(Math.sin(ringing.time * 7.5)) * Math.max(0, 1 - ringing.time / 1.3);
      if (ringing.time > 1.5) { parts.rope.position.y = ropeTop; answer(onWrong, onSolved); }
    }
    if (puzzle.solved && sinking < 1) { // the blackboard goes down into the floor
      if (!sinking) { sound.crank(); sound.machine(4.5); }
      sinking = Math.min(1, sinking + seconds / 5); const down = sinking * sinking * (3 - 2 * sinking) * 3.05;
      parts.board.position.y = -down; face.position.y = BOARD.middle - down; parts.eraser.position.y = eraserHigh - down; lights.visible = false;
      if (sinking === 1) parts.board.visible = parts.eraser.visible = face.visible = false;
    }
  };
  const eraserHigh = parts.eraser.position.y;
  return puzzle;
}
