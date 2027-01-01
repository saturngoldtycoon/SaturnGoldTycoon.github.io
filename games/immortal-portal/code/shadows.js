// =====================================================================
// SHADOWS — the Theater's puzzle
// =====================================================================
// How it is solved (stop here if you want to solve it yourself!):
//   A lamp sits at the front of the stage. Things close to it throw big
//   shadows on the cloth, things far from it throw small ones.
//   The poster in the lobby shows a scene. Put the right wooden shapes
//   on the right marks, and stand on the last mark yourself: one of the
//   shadows in the scene is a person.
//   Simple: match the poster by eye. Only your own shadow is painted on
//     the cloth, to show you how big things should be.
//   Normal: measure. The cloth has lines, and the poster has the same ones.
//   Genius: you can't see the shadows until you commit. Work them out:
//     shadow height = height x (lamp to cloth) / (lamp to thing)
import * as THREE from "three";
import { place } from "./room.js";
import { METERS } from "./settings.js";
import { sheet, agedPaper } from "./papers.js";

const STAGE = 0.9; // height of the stage floor
const LAMP = 17.2, CLOTH = 23.2; // how far forward they are
const REACH = CLOTH - LAMP; // 6 meters from the lamp to the cloth
const YOU = 1.75; // how tall you are
const ROWS = [2, 3, 4], COLUMNS = [-1.2, 0, 1.2];
const shuffle = (list) => { const copy = [...list]; for (let i = copy.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [copy[i], copy[j]] = [copy[j], copy[i]]; } return copy; };

// ----- THE WOODEN SHAPES: drawn one unit tall, feet at the bottom -----
const circle = (pen, x, y, r) => { pen.moveTo(x + r, y); pen.absarc(x, y, r, 0, Math.PI * 2, false); };
const SHAPES = {
  Tree: [0.62, (p) => { p.moveTo(-0.06, 0); p.lineTo(-0.05, 0.3); p.lineTo(-0.26, 0.33); p.quadraticCurveTo(-0.36, 0.45, -0.24, 0.55); p.quadraticCurveTo(-0.3, 0.75, -0.12, 0.8); p.quadraticCurveTo(-0.05, 1, 0.08, 0.98); p.quadraticCurveTo(0.2, 0.92, 0.18, 0.78); p.quadraticCurveTo(0.34, 0.72, 0.28, 0.54); p.quadraticCurveTo(0.34, 0.38, 0.2, 0.33); p.lineTo(0.05, 0.3); p.lineTo(0.07, 0); }],
  Crown: [0.9, (p) => { p.moveTo(-0.32, 0); p.lineTo(-0.36, 0.5); p.lineTo(-0.44, 1); p.lineTo(-0.2, 0.62); p.lineTo(0, 1); p.lineTo(0.2, 0.62); p.lineTo(0.44, 1); p.lineTo(0.36, 0.5); p.lineTo(0.32, 0); }],
  Raven: [0.8, (p) => { p.moveTo(-0.03, 0); p.lineTo(-0.02, 0.24); p.quadraticCurveTo(-0.22, 0.28, -0.4, 0.12); p.lineTo(-0.34, 0.34); p.quadraticCurveTo(-0.22, 0.7, 0.04, 0.78); p.quadraticCurveTo(0.06, 0.98, 0.2, 1); p.quadraticCurveTo(0.3, 0.98, 0.3, 0.9); p.lineTo(0.42, 0.84); p.lineTo(0.3, 0.8); p.quadraticCurveTo(0.26, 0.4, 0.05, 0.26); p.lineTo(0.05, 0); }],
  Moon: [0.7, (p) => { p.moveTo(-0.03, 0); p.lineTo(-0.03, 0.16); p.quadraticCurveTo(-0.38, 0.26, -0.34, 0.6); p.quadraticCurveTo(-0.28, 0.98, 0.14, 1); p.quadraticCurveTo(-0.08, 0.84, -0.06, 0.6); p.quadraticCurveTo(-0.04, 0.34, 0.26, 0.28); p.quadraticCurveTo(0.16, 0.18, 0.04, 0.16); p.lineTo(0.04, 0); }],
  House: [0.8, (p) => { p.moveTo(-0.3, 0); p.lineTo(-0.3, 0.52); p.lineTo(-0.4, 0.52); p.lineTo(0, 0.92); p.lineTo(0.14, 0.78); p.lineTo(0.14, 1); p.lineTo(0.26, 1); p.lineTo(0.26, 0.66); p.lineTo(0.4, 0.52); p.lineTo(0.3, 0.52); p.lineTo(0.3, 0); }],
  Key: [0.45, (p) => { p.moveTo(-0.05, 0); p.lineTo(-0.05, 0.56); p.quadraticCurveTo(-0.24, 0.62, -0.22, 0.8); p.quadraticCurveTo(-0.18, 1, 0, 1); p.quadraticCurveTo(0.18, 1, 0.22, 0.8); p.quadraticCurveTo(0.24, 0.62, 0.05, 0.56); p.lineTo(0.05, 0.24); p.lineTo(0.2, 0.24); p.lineTo(0.2, 0.15); p.lineTo(0.05, 0.15); p.lineTo(0.05, 0.1); p.lineTo(0.2, 0.1); p.lineTo(0.2, 0); }],
};
const PERSON = [0.34, (p) => { p.moveTo(-0.1, 0); p.lineTo(-0.1, 0.45); p.lineTo(-0.16, 0.5); p.lineTo(-0.15, 0.78); p.quadraticCurveTo(-0.13, 0.83, -0.04, 0.84); p.quadraticCurveTo(-0.08, 0.99, 0, 1); p.quadraticCurveTo(0.08, 0.99, 0.04, 0.84); p.quadraticCurveTo(0.13, 0.83, 0.15, 0.78); p.lineTo(0.16, 0.5); p.lineTo(0.1, 0.45); p.lineTo(0.1, 0); p.lineTo(0.015, 0); p.lineTo(0, 0.42); p.lineTo(-0.015, 0); }];
const VISITOR = [0.42, (p) => { p.moveTo(-0.07, 0); p.lineTo(-0.06, 0.5); p.lineTo(-0.19, 0.3); p.lineTo(-0.2, 0.26); p.lineTo(-0.12, 0.8); p.quadraticCurveTo(-0.03, 0.86, -0.03, 0.88); p.quadraticCurveTo(-0.06, 1, 0, 1); p.quadraticCurveTo(0.06, 1, 0.03, 0.88); p.quadraticCurveTo(0.03, 0.86, 0.12, 0.8); p.lineTo(0.2, 0.26); p.lineTo(0.19, 0.3); p.lineTo(0.06, 0.5); p.lineTo(0.07, 0); p.lineTo(0.02, 0); p.lineTo(0, 0.45); p.lineTo(-0.02, 0); }];
const shapeOf = (draw) => { const shape = new THREE.Shape(); draw(shape); shape.closePath(); return shape; };

// Draw a shape's outline on paper. size is pixels per unit.
function trace(pen, draw, x, floor, size) {
  const points = shapeOf(draw).getPoints(10);
  pen.beginPath(); points.forEach((p, i) => pen[i ? "lineTo" : "moveTo"](x + p.x * size, floor - p.y * size)); pen.closePath();
}

// ----- MAKING UP A NEW SCENE -----
export function inventScene(level) {
  const { props, inScene, numbers } = level.shadows, heights = [0.8, 1, 1.2, 1.4, 1.1, 0.9];
  for (;;) {
    const names = shuffle(Object.keys(SHAPES)).slice(0, props), tall = shuffle(heights);
    const pieces = names.map((name, i) => ({ name, tall: numbers ? tall[i] : 1.1 }));
    const marks = shuffle(ROWS.flatMap((row) => COLUMNS.map((x) => ({ row, x })))).slice(0, inScene + 1);
    const cast = marks.map((mark, i) => ({ mark, piece: i < inScene ? i : "you", tall: i < inScene ? pieces[i].tall : YOU }));
    const middles = cast.map(({ mark }) => (mark.x * REACH) / mark.row).sort((a, b) => a - b);
    const isClear = middles.every((x, i) => !i || x - middles[i - 1] > 1.15);
    const fits = cast.every(({ mark, tall: high, piece }) => (high * REACH) / mark.row < 4.3 && (piece !== "you" || mark.row > 2));
    if (isClear && fits) return { pieces, cast };
  }
}

export function createShadows(scene, loaded, player, sound, say, plan) {
  const puzzle = { solved: false, pieces: [], level: null, isWeighed: true, isOn: false, onNoise: () => {}, marks: [], cast: [] };
  const wood = loaded.surfaces.wood;
  const paper = (wide, high, draw) => {
    const canvas = document.createElement("canvas"); canvas.width = wide; canvas.height = high;
    draw(canvas.getContext("2d"), wide, high);
    const texture = new THREE.CanvasTexture(canvas); texture.colorSpace = THREE.SRGBColorSpace; texture.anisotropy = 8;
    return texture;
  };
  const speckle = (pen, w, h, color, count) => { for (let i = 0; i < count; i++) { pen.fillStyle = `rgba(${color},${Math.random() * 0.09})`; pen.beginPath(); pen.arc(Math.random() * w, Math.random() * h, Math.random() * w * 0.05, 0, 7); pen.fill(); } };

  // ----- THE CLOTH AT THE BACK OF THE STAGE -----
  const WIDE = 9.4, HIGH = 5.2, SCALE = 1536 / WIDE; // pixels per meter
  const cloth = new THREE.Group();
  cloth.position.copy(place(0, CLOTH, STAGE));
  scene.add(cloth);
  let clothSkin = null;
  const castX = (mark) => (mark.x * REACH) / mark.row, castSize = (one) => (one.tall * REACH) / one.mark.row;
  const drawOf = (one) => (one.piece === "you" ? PERSON[1] : SHAPES[puzzle.pieces[one.piece].name][1]);
  function hangCloth(level) {
    const skin = paper(1536, Math.round(HIGH * SCALE), (pen, w, h) => {
      pen.fillStyle = "#d6cbb2"; pen.fillRect(0, 0, w, h);
      for (let i = 0; i < 42; i++) { // old water stains, soft at the edges
        const x = Math.random() * w, y = Math.random() * h, r = 60 + Math.random() * 260, stain = pen.createRadialGradient(x, y, 0, x, y, r);
        stain.addColorStop(0, "rgba(92,62,28,0.10)"); stain.addColorStop(0.8, "rgba(92,62,28,0.07)"); stain.addColorStop(1, "rgba(92,62,28,0)"); pen.fillStyle = stain; pen.fillRect(x - r, y - r, r * 2, r * 2);
      }
      for (let i = 0; i < 26; i++) { const x = Math.random() * w; pen.fillStyle = `rgba(60,38,16,${Math.random() * 0.07})`; pen.fillRect(x, 0, 2 + Math.random() * 14, h); }
      const glow = pen.createRadialGradient(w / 2, h * 0.8, h * 0.1, w / 2, h * 0.7, w * 0.62);
      glow.addColorStop(0, "rgba(0,0,0,0)"); glow.addColorStop(1, "rgba(30,14,4,0.72)"); pen.fillStyle = glow; pen.fillRect(0, 0, w, h);
      if (level.shadows.numbers) { // a line for every meter
        pen.strokeStyle = "rgba(60,30,16,0.5)"; pen.fillStyle = "rgba(60,30,16,0.75)"; pen.lineWidth = 3; pen.font = "700 46px TitleLetters, Georgia, serif";
        for (let i = 1; i < HIGH; i++) { pen.beginPath(); pen.moveTo(0, h - i * SCALE); pen.lineTo(w, h - i * SCALE); pen.stroke(); for (const x of [150, w - 190]) pen.fillText(String(i), x, h - i * SCALE - 8); }
      }
      if (level.shadows.outlines) { // one shape, painted long ago: yours
        pen.lineWidth = 7; pen.setLineDash([26, 15]); pen.strokeStyle = "rgba(120,24,14,0.75)";
        for (const one of puzzle.cast.filter((one) => one.piece === "you")) { trace(pen, drawOf(one), w / 2 + castX(one.mark) * SCALE, h, castSize(one) * SCALE); pen.stroke(); }
      }
    });
    clothSkin = new THREE.MeshBasicMaterial({ map: skin });
    const sheet = new THREE.Mesh(new THREE.PlaneGeometry(WIDE, HIGH, 60, 1), clothSkin), points = sheet.geometry.attributes.position;
    for (let i = 0; i < points.count; i++) points.setZ(i, Math.sin(points.getX(i) * 5) * 0.012);
    sheet.position.y = HIGH / 2;
    cloth.add(sheet);
  }

  // A soft black picture of a shape. It grows and slides like a real shadow.
  function makeShadow([wide, draw]) {
    const high = 256, w = Math.ceil((wide + 0.2) * high);
    const canvas = document.createElement("canvas"); canvas.width = w; canvas.height = high + 24;
    const pen = canvas.getContext("2d"); pen.filter = "blur(2px)"; pen.fillStyle = "#fff"; trace(pen, draw, w / 2, high + 22, high); pen.fill();
    const skin = new THREE.CanvasTexture(canvas);
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w / high, (high + 24) / high).translate(0, (high + 24) / high / 2 - 2 / high, 0), new THREE.MeshBasicMaterial({ color: "#060302", alphaMap: skin, transparent: true, opacity: 0, depthWrite: false }));
    mesh.visible = false;
    cloth.add(mesh);
    return mesh;
  }
  let order = 0;
  function castShadow(mesh, x, forward, tall, strength) {
    const away = forward - LAMP;
    mesh.visible = strength > 0.01 && away > 0.35 && away < REACH - 0.05;
    if (!mesh.visible) return;
    const size = REACH / away;
    mesh.position.set(x * size, 0, 0.03 + (order++ % 12) * 0.003);
    mesh.scale.set(tall * size, tall * size, 1);
    mesh.material.opacity = strength * Math.min(1, 0.75 + away * 0.1);
  }
  const yourShadow = makeShadow(PERSON), itsShadow = makeShadow(VISITOR);

  // ----- THE LAMP -----
  const lamp = new THREE.Group();
  lamp.position.copy(place(0, LAMP, 0));
  const iron = loaded.surfaces.beam.clone(); iron.envMapIntensity = 0.5;
  const part = (shape, x, y, z, surface = iron) => { const mesh = new THREE.Mesh(shape, surface); mesh.position.set(x, y, z); lamp.add(mesh); return mesh; };
  part(new THREE.CylinderGeometry(0.03, 0.04, 0.8, 16), 0, 0.42, 0); part(new THREE.CylinderGeometry(0.24, 0.27, 0.04, 28), 0, 0.02, 0);
  part(new THREE.CylinderGeometry(0.13, 0.15, 0.3, 28, 1, true), 0, 0.95, -0.02).rotation.x = Math.PI / 2;
  part(new THREE.SphereGeometry(0.15, 24, 16, 0, Math.PI * 2, 0, Math.PI / 2), 0, 0.95, 0.12).rotation.x = Math.PI / 2;
  part(new THREE.TorusGeometry(0.145, 0.018, 12, 36), 0, 0.95, -0.17, loaded.surfaces.gold.clone());
  const glass = new THREE.MeshBasicMaterial({ color: "#1a120a" });
  part(new THREE.CircleGeometry(0.135, 32), 0, 0.95, -0.16, glass).rotation.y = Math.PI;
  scene.add(lamp);
  const beam = new THREE.SpotLight("#ffd9a0", 0, 14, 0.92, 0.5, 0.15);
  beam.position.copy(place(0, LAMP + 0.3, 1.5)); beam.target.position.copy(place(0, CLOTH, 2.2));
  scene.add(beam, beam.target);
  // Dust in the beam.
  const dust = new THREE.Mesh(new THREE.ConeGeometry(3.6, 5.6, 48, 1, true).translate(0, -2.8, 0).rotateX(Math.PI / 2), new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { on: { value: 0 }, time: { value: 0 } },
    vertexShader: "varying vec3 p; varying vec3 n; varying vec3 e; void main(){ p = position; vec4 s = modelViewMatrix * vec4(position, 1.0); e = -s.xyz; n = normalMatrix * normal; gl_Position = projectionMatrix * s; }",
    fragmentShader: "varying vec3 p; varying vec3 n; varying vec3 e; uniform float on, time; void main(){ float far = -p.z / 5.6; float side = pow(abs(dot(normalize(n), normalize(e))), 1.5); float haze = 0.75 + 0.25 * sin(p.x * 3.0 + time * 0.4) * sin(p.y * 4.0 - time * 0.3); gl_FragColor = vec4(vec3(1.0, 0.78, 0.48) * on * side * haze * (1.0 - far) * 0.055, 1.0); }",
  }));
  dust.position.copy(place(0, LAMP + 0.2, 0.95)); dust.rotation.x = 0.16;
  scene.add(dust);

  // Trim beside the lobby doors.
  for (const side of [-1, 1]) { const trim = new THREE.Mesh(new THREE.BoxGeometry(0.24, 1.0, 0.36), loaded.surfaces.wood.clone()); trim.material.envMapIntensity = 0.35; trim.position.copy(place(side * 1.075, 5.6, 3.16)); scene.add(trim); }

  // ----- PAINTING THE SCENERY: old brush work on wooden boards -----
  function paintShape(name) {
    const [, draw] = SHAPES[name], points = shapeOf(draw).getPoints(12), wide = Math.max(...points.map((p) => Math.abs(p.x))) * 2 + 0.02;
    const high = 768, w = Math.round(wide * high), random = Math.random;
    const front = paper(w, high, (pen) => {
      pen.drawImage(wood.map.image, 0, 0, w, high);
      const layer = document.createElement("canvas"); layer.width = w; layer.height = high;
      const brush = layer.getContext("2d"), X = (x) => (x / wide + 0.5) * w, Y = (y) => (1 - y) * high, between = (a, b) => a + random() * (b - a);
      const fill = (color) => { brush.fillStyle = color; brush.fillRect(0, 0, w, high); };
      // Short strokes of paint. Each one is [color, how many, long, thick, slant].
      const strokes = (colors, count, long, thick, slant, spot = () => [between(0, w), between(0, high)]) => { for (let i = 0; i < count; i++) { const [x, y] = spot(), a = slant + between(-0.35, 0.35), l = long * between(0.5, 1.2); brush.strokeStyle = colors[Math.floor(random() * colors.length)]; brush.globalAlpha = between(0.35, 0.9); brush.lineWidth = thick * between(0.4, 1.2); brush.lineCap = "round"; brush.beginPath(); brush.moveTo(x, y); brush.quadraticCurveTo(x + Math.cos(a) * l * 0.5 + between(-6, 6), y + Math.sin(a) * l * 0.5, x + Math.cos(a) * l, y + Math.sin(a) * l); brush.stroke(); } brush.globalAlpha = 1; };
      const gem = (x, y, r, color) => { const shine = brush.createRadialGradient(X(x) - r * 0.3, Y(y) - r * 0.3, 1, X(x), Y(y), r); shine.addColorStop(0, "#fff4dc"); shine.addColorStop(0.25, color); shine.addColorStop(1, "#1a0c08"); brush.fillStyle = "#4a2a0a"; brush.beginPath(); brush.arc(X(x), Y(y), r * 1.25, 0, 7); brush.fill(); brush.fillStyle = shine; brush.beginPath(); brush.arc(X(x), Y(y), r, 0, 7); brush.fill(); };
      if (name === "Tree") {
        fill("#26361f"); strokes(["#1a2716", "#31482a", "#42592f", "#566b35"], 900, 26, 9, -0.9);
        strokes(["#7c8a3f", "#94984a"], 190, 18, 6, -0.9, () => [between(0, w * 0.55), between(0, high * 0.55)]); // light from the left
        brush.fillStyle = "#3a2616"; brush.fillRect(X(-0.09), Y(0.36), X(0.09) - X(-0.09), high); strokes(["#22140a", "#5a3d22", "#6f4d2c"], 90, 70, 5, 1.57, () => [between(X(-0.07), X(0.07)), between(Y(0.36), high)]);
      } else if (name === "Crown") {
        fill("#a87418"); strokes(["#7a4d0e", "#c08a22", "#dcae3c", "#8f5f14"], 620, 60, 9, 1.4); strokes(["#f0d070"], 80, 50, 5, 1.5, () => [between(0, w * 0.6), between(0, high)]);
        brush.fillStyle = "#5a3408"; brush.fillRect(0, Y(0.27), w, 7); brush.fillRect(0, Y(0.06), w, 7);
        for (let i = 0; i < 5; i++) gem(-0.27 + i * 0.135, 0.165, i % 2 ? 17 : 25, i % 2 ? "#1f5a4a" : "#8a1a18");
        for (const x of [-0.4, 0, 0.4]) gem(x, 0.89, 15, "#d8d0c0");
      } else if (name === "Raven") {
        fill("#14161c"); strokes(["#0a0b0f", "#1d222c", "#2a3342"], 700, 46, 8, 0.7); strokes(["#46566e", "#38425a"], 120, 60, 4, 0.75, () => [between(w * 0.1, w * 0.6), between(high * 0.3, high * 0.8)]);
        brush.strokeStyle = "#07080b"; brush.lineWidth = 5; for (let i = 0; i < 7; i++) { brush.beginPath(); brush.moveTo(X(0.02 - i * 0.03), Y(0.62 - i * 0.03)); brush.quadraticCurveTo(X(-0.12 - i * 0.03), Y(0.42 - i * 0.02), X(-0.32 - i * 0.012), Y(0.2)); brush.stroke(); }
        brush.fillStyle = "#4a4034"; brush.beginPath(); brush.moveTo(X(0.27), Y(0.93)); brush.lineTo(X(0.45), Y(0.84)); brush.lineTo(X(0.27), Y(0.78)); brush.fill(); gem(0.21, 0.905, 13, "#c98a1c");
      } else if (name === "Moon") {
        fill("#c9bd98"); strokes(["#e6dcb8", "#b5a67e", "#f2ead0", "#a08f66"], 560, 40, 10, 1.2);
        for (let i = 0; i < 16; i++) { const x = between(X(-0.32), X(-0.02)), y = between(Y(0.95), Y(0.25)), r = between(7, 30); brush.fillStyle = "rgba(110,94,62,0.5)"; brush.beginPath(); brush.arc(x, y, r, 0, 7); brush.fill(); brush.strokeStyle = "rgba(250,244,220,0.7)"; brush.lineWidth = 3; brush.beginPath(); brush.arc(x, y, r, 0.6, 2.8); brush.stroke(); }
      } else if (name === "House") {
        fill("#6b5a4a"); strokes(["#56483a", "#7c6a56", "#8a7862"], 420, 60, 8, 0); brush.strokeStyle = "rgba(30,20,14,0.6)"; brush.lineWidth = 3; for (let y = 0; y < 0.52; y += 0.045) { brush.beginPath(); brush.moveTo(0, Y(y)); brush.lineTo(w, Y(y) + between(-3, 3)); brush.stroke(); }
        brush.save(); brush.beginPath(); brush.moveTo(X(-0.45), Y(0.5)); brush.lineTo(X(0), Y(0.95)); brush.lineTo(X(0.45), Y(0.5)); brush.closePath(); brush.clip(); fill("#4a1f1a"); strokes(["#2c110e", "#642a22", "#7a372b"], 420, 34, 11, 1.57); brush.restore();
        for (const [x, y] of [[-0.17, 0.32], [0.17, 0.32], [0, 0.64]]) { brush.fillStyle = "#1c120a"; brush.fillRect(X(x - 0.07), Y(y + 0.075), X(0.14) - X(0), 0.15 * high); brush.fillStyle = y > 0.5 ? "#231c1c" : "#e0a03a"; brush.fillRect(X(x - 0.058), Y(y + 0.063), X(0.116) - X(0), 0.126 * high); brush.fillStyle = "#1c120a"; brush.fillRect(X(x) - 3, Y(y + 0.07), 6, 0.14 * high); brush.fillRect(X(x - 0.06), Y(y) - 3, X(0.12) - X(0), 6); }
        brush.fillStyle = "#20130c"; brush.fillRect(X(-0.06), Y(0.2), X(0.12) - X(0), high); gem(0.035, 0.1, 6, "#c98a1c");
      } else {
        fill("#7a5a22"); strokes(["#5a3f14", "#94702c", "#b38a3c"], 420, 40, 7, 1.5); strokes(["#d9b860"], 60, 60, 4, 1.57, () => [between(0, w * 0.45), between(0, high)]);
        brush.fillStyle = "#120a06"; brush.beginPath(); brush.arc(X(0), Y(0.79), 0.095 * high, 0, 7); brush.fill(); brush.strokeStyle = "#d9b860"; brush.lineWidth = 5; brush.beginPath(); brush.arc(X(0), Y(0.79), 0.11 * high, 2.4, 5.4); brush.stroke();
      }
      // Darker toward the edge, the way old scene painters did it.
      brush.save(); brush.lineJoin = "round"; for (const [thick, alpha] of [[46, 0.16], [26, 0.25], [9, 0.55]]) { brush.strokeStyle = `rgba(14,7,3,${alpha})`; brush.lineWidth = thick; brush.beginPath(); points.forEach((p, i) => brush[i ? "lineTo" : "moveTo"](X(p.x), Y(p.y))); brush.closePath(); brush.stroke(); } brush.restore();
      // Years of being carried around: scratches and flakes down to the wood.
      brush.globalCompositeOperation = "destination-out";
      for (let i = 0; i < 60; i++) { brush.strokeStyle = `rgba(0,0,0,${between(0.2, 0.9)})`; brush.lineWidth = between(0.6, 3); const x = between(0, w), y = between(0, high); brush.beginPath(); brush.moveTo(x, y); brush.lineTo(x + between(-50, 50), y + between(-90, 90)); brush.stroke(); }
      for (let i = 0; i < 70; i++) { const x = between(0, w), y = high - (random() ** 1.6) * high, r = between(2, 15); brush.fillStyle = `rgba(0,0,0,${between(0.5, 1)})`; brush.beginPath(); for (let a = 0; a < 6.3; a += 0.7) brush.lineTo(x + Math.cos(a) * r * between(0.4, 1.3), y + Math.sin(a) * r * between(0.4, 1.3)); brush.fill(); }
      pen.globalAlpha = 0.95; pen.drawImage(layer, 0, 0);
    });
    return { wide, front };
  }

  // ----- MARKS ON THE STAGE -----
  const flat = (texture, wide, high, x, forward, y, color) => {
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(wide, high), new THREE.MeshBasicMaterial({ map: texture, transparent: true, depthWrite: false, color, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 }));
    mesh.rotation.x = -Math.PI / 2; mesh.position.copy(place(x, forward, y)); scene.add(mesh);
    return mesh;
  };
  const cross = paper(128, 128, (pen) => { pen.strokeStyle = "#fff"; pen.lineWidth = 17; pen.beginPath(); pen.moveTo(16, 16); pen.lineTo(112, 112); pen.moveTo(112, 16); pen.lineTo(16, 112); pen.stroke(); });
  const number = (text) => paper(128, 128, (pen) => { pen.fillStyle = "#fff"; pen.font = "700 104px TitleLetters, Georgia, serif"; pen.textAlign = "center"; pen.textBaseline = "middle"; pen.fillText(text, 64, 70); });
  for (const row of ROWS) for (const x of COLUMNS) puzzle.marks.push({ row, x, forward: LAMP + row, paint: flat(cross, 0.32, 0.32, x, LAMP + row, STAGE + 0.012, "#8a7a52") });

  // ----- START A LEVEL -----
  puzzle.begin = (level) => {
    puzzle.level = level;
    const made = inventScene(level);
    puzzle.cast = made.cast;
    puzzle.pieces = made.pieces.map(({ name, tall }, i) => {
      const surface = wood.clone(); surface.lightMap = null; surface.envMapIntensity = 0.7;
      const { wide, front } = paintShape(name), depth = 0.03 / tall;
      const board = new THREE.ExtrudeGeometry(shapeOf(SHAPES[name][1]), { depth, bevelEnabled: true, bevelSize: 0.004, bevelThickness: 0.004, bevelSegments: 2, curveSegments: 18 });
      // Paint on the side you see from the seats, bare boards on the back.
      const caps = board.groups[0].count, sides = board.groups[1], spots = board.attributes.position, uv = board.attributes.uv;
      board.clearGroups(); board.addGroup(0, caps / 2, 1); board.addGroup(caps / 2, caps / 2, 0); board.addGroup(sides.start, sides.count, 1);
      for (let k = 0; k < uv.count; k++) k >= caps / 2 && k < caps ? uv.setXY(k, spots.getX(k) / wide + 0.5, spots.getY(k)) : uv.setXY(k, (spots.getX(k) + spots.getZ(k)) * tall * 1.1 + i * 0.37, spots.getY(k) * tall * 0.9);
      const painted = new THREE.MeshStandardMaterial({ map: front, normalMap: wood.normalMap, roughness: 0.72, envMapIntensity: 0.7 });
      const mesh = new THREE.Group(), cut = new THREE.Mesh(board, [painted, surface]);
      const plank = (w, h, d, x, y, z, lean = 0) => { const shape = new THREE.BoxGeometry(w / tall, h / tall, d / tall), turnUv = shape.attributes.uv; for (let k = 0; k < turnUv.count; k++) turnUv.setXY(k, turnUv.getX(k) * Math.max(w, d) * 1.2 + x, turnUv.getY(k) * Math.max(h, d) * 1.2); const one = new THREE.Mesh(shape, surface); one.position.set(x / tall, y / tall, z / tall); one.rotation.x = lean; mesh.add(one); return one; };
      // Two feet, a crossbar and a leaning brace, like real stage scenery.
      const spread = Math.min(0.17, wide * tall * 0.24);
      plank(0.045, 0.04, 0.42, -spread, 0.02, -0.06); plank(0.045, 0.04, 0.42, spread, 0.02, -0.06); plank(spread * 2 + 0.045, 0.045, 0.03, 0, 0.055, -0.02);
      plank(0.035, tall * 0.5, 0.022, 0, tall * 0.24, -0.13, 0.42);
      mesh.add(cut); mesh.scale.setScalar(tall);
      scene.add(mesh);
      const piece = { name, tall, weight: 6, mesh, skins: [painted, surface], where: "floor", mark: null, note: level.shadows.numbers ? tall.toFixed(1) + " m" : null, shadow: makeShadow(SHAPES[name]) };
      setDown(piece, [-9.9, -9.4, -9.9, -9.4, -10.2, -8.9][i], [19.5, 20.35, 21.2, 22.05, 22.0, 23.0][i]);
      return piece;
    });
    hangCloth(level); hangPosters(level);
    if (level.shadows.numbers) { // meters from the lamp, painted beside each row
      for (const row of ROWS) flat(number(String(row)), 0.34, 0.34, 1.95, LAMP + row, STAGE + 0.012, "#8a7a52");
      flat(number(String(REACH)), 0.34, 0.34, 1.95, CLOTH - 0.35, STAGE + 0.012, "#8a7a52");
    }
  };
  function setDown(piece, x, forward) {
    piece.mesh.position.copy(place(x, forward, plan.heightAt(x, forward))); piece.mesh.rotation.set(0, x < -6.6 ? Math.PI / 2 - 0.15 - (forward - 21) * 0.35 : 0, 0); // on the stage they face the seats
    piece.skins.forEach((skin) => { skin.envMapIntensity = x < -6.6 ? 3.2 : 0.9 + loaded.brightnessAt(piece.mesh.position) * 8; });
  }

  // ----- POSTERS IN THE LOBBY -----
  function poster(texture, x, forward, turn, wide = 1.5, high = 1.15) {
    const skin = new THREE.MeshStandardMaterial({ map: texture, roughness: 0.8, envMapIntensity: 0.5, emissiveMap: texture, emissive: "#ffb978", emissiveIntensity: 0.16 });
    const frame = new THREE.Mesh(new THREE.BoxGeometry(wide + 0.12, high + 0.12, 0.05), wood.clone()), sheet = new THREE.Mesh(new THREE.PlaneGeometry(wide, high), skin), group = new THREE.Group();
    sheet.position.z = 0.028; group.add(frame, sheet); group.position.copy(place(x, forward, 1.85)); group.rotation.y = turn; group.userData.wide = wide + 0.12; scene.add(group);
    return group;
  }
  function hangPosters(level) {
    const old = (pen, w, h) => { pen.fillStyle = "#c9b78f"; pen.fillRect(0, 0, w, h); speckle(pen, w, h, "80,40,14", 160); };
    // Poster one: the scene.
    const theScene = paper(1024, 785, (pen, w, h) => {
      old(pen, w, h);
      const m = 92, floor = h - 150, left = w / 2 - 4.7 * m, top = floor - HIGH * m;
      pen.fillStyle = "#4a130d"; pen.fillRect(left - 46, top - 30, 9.4 * m + 92, HIGH * m + 62);
      pen.fillStyle = "#eee0bd"; pen.fillRect(left, top, 9.4 * m, HIGH * m);
      if (level.shadows.numbers) { pen.strokeStyle = "rgba(60,30,16,.45)"; pen.fillStyle = "rgba(60,30,16,.8)"; pen.lineWidth = 2; pen.font = "700 26px TitleLetters, Georgia, serif"; for (let i = 1; i < HIGH; i++) { pen.beginPath(); pen.moveTo(left, floor - i * m); pen.lineTo(left + 9.4 * m, floor - i * m); pen.stroke(); pen.fillText(String(i), left + 8, floor - i * m - 5); } }
      pen.save(); pen.beginPath(); pen.rect(left, top, 9.4 * m, HIGH * m); pen.clip(); pen.fillStyle = "#140a07";
      for (const one of puzzle.cast) { trace(pen, drawOf(one), w / 2 + castX(one.mark) * m, floor, castSize(one) * m); pen.fill(); }
      pen.restore();
      pen.fillStyle = "#4a130d"; pen.textAlign = "center";
      if (level.shadows.sizes) { pen.font = "700 34px TitleLetters, Georgia, serif"; for (const one of puzzle.cast) pen.fillText(castSize(one).toFixed(1).replace(".0", ""), w / 2 + castX(one.mark) * m, h - 74); }
    });
    puzzle.frames = {}; // things.js lets you move these
    puzzle.frames.show = poster(theScene, 3.93, 3.0, -Math.PI / 2, 1.75, 1.34);
    // Poster two: near the lamp is big, far from it is small.
    const howItWorks = paper(1024, 785, (pen, w, h) => {
      old(pen, w, h); pen.fillStyle = "#140a07"; pen.strokeStyle = "#4a130d"; pen.lineWidth = 5;
      for (const [floor, near] of [[350, 0.3], [700, 0.7]]) {
        const lampX = 110, clothX = 880, x = lampX + (clothX - lampX) * near, high = 88, big = Math.min(300, high / near);
        pen.beginPath(); pen.arc(lampX, floor - 6, 20, 0, 7); pen.fill();
        pen.beginPath(); pen.moveTo(lampX, floor - 6); pen.lineTo(clothX, floor - big); pen.moveTo(lampX, floor); pen.lineTo(clothX, floor); pen.stroke();
        trace(pen, PERSON[1], x, floor, high); pen.fill();
        pen.fillStyle = "#eee0bd"; pen.fillRect(clothX, floor - 320, 60, 320); pen.fillStyle = "#140a07"; trace(pen, PERSON[1], clothX + 30, floor, big); pen.save(); pen.clip(); pen.fillRect(clothX, floor - 320, 60, 320); pen.restore();
      }
    });
    puzzle.frames.how = poster(howItWorks, -2.6, 5.4, 0);
    // Pictures to find: a handbill of tonight's show, how a shadow grows, and one of the actors.
    const copyOf = (texture) => sheet(texture.image.width, texture.image.height, (pen) => pen.drawImage(texture.image, 0, 0));
    const actor = puzzle.cast.find((one) => one.piece !== "you");
    puzzle.pictures = [copyOf(theScene), copyOf(howItWorks), sheet(700, 900, (pen, w, h) => { agedPaper(pen, w, h); pen.fillStyle = "#140a07"; trace(pen, drawOf(actor), w / 2, h * 0.86, h * 0.62); pen.fill(); })];
    puzzle.clues = [
      { name: "2 scene", at: place(3.93, 3.0, 1.85), words: "Tonight's show. One of the shadows is a person.", within: 3.6 },
      { name: "2 how", at: place(-2.6, 5.4, 1.85), words: "Close to the lamp, a shadow grows. Far from it, it shrinks.", within: 3.6 },
      { name: "2 cloth", at: place(0, CLOTH, 3), words: "The shadows have to look like the poster.", within: 9, aim: 0.95, isOld: () => !puzzle.isOn },
      { name: "2 shapes", at: place(-9.7, 20.8, 1.5), words: "Actors, made of wood. Not all of them are in tonight's show.", within: 4.2, aim: 0.85 },
    ];
    if (level.shadows.numbers) { // your height, by the dressing room door
      const chart = paper(256, 1024, (pen, w, h) => { old(pen, w, h); pen.strokeStyle = pen.fillStyle = "#4a130d"; pen.lineWidth = 4; pen.font = "700 44px TitleLetters, Georgia, serif"; for (let i = 0; i <= 20; i++) { const y = h - (i / 20) * h; pen.beginPath(); pen.moveTo(0, y); pen.lineTo(i % 5 ? 50 : 100, y); pen.stroke(); if (i % 5 === 0 && i) pen.fillText((i / 10).toFixed(1), 110, y + 40); } pen.lineWidth = 10; pen.strokeStyle = "#a3160a"; const y = h - (YOU / 2) * h; pen.beginPath(); pen.moveTo(0, y); pen.lineTo(w, y); pen.stroke(); pen.fillStyle = "#a3160a"; pen.font = "700 54px TitleLetters, Georgia, serif"; });
      const mesh = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 2), new THREE.MeshStandardMaterial({ map: chart, roughness: 0.8, emissiveMap: chart, emissive: "#ffb978", emissiveIntensity: 0.2 }));
      mesh.position.copy(place(6.82, 22.2, STAGE + 1)); mesh.rotation.y = Math.PI / 2; scene.add(mesh);
    }
  }

  // ----- THE AUDIENCE: they turn their heads when you look away -----
  const cloak = new THREE.MeshStandardMaterial({ color: "#0c0a0b", roughness: 0.75, envMapIntensity: 0.25 });
  const bust = new THREE.LatheGeometry([[0, 0], [0.2, 0], [0.23, 0.2], [0.21, 0.34], [0.1, 0.42], [0.05, 0.45], [0.052, 0.5]].map(([x, y]) => new THREE.Vector2(x, y)), 24);
  const seats = shuffle([-1, 1].flatMap((side) => [0, 1, 2, 3, 4, 5].flatMap((row) => [0, 1, 2, 3, 4, 5, 6].filter((seat) => !(side === 1 && (row === 2 || row === 3) && seat < 3)).map((seat) => [side * (1.12 + seat * 0.59), 8.4 + row * 1.2]))));
  const audience = seats.slice(0, 15).map(([x, forward]) => {
    const one = new THREE.Group(), body = new THREE.Mesh(bust, cloak), head = new THREE.Group();
    body.scale.set(1, 1, 0.62);
    const skull = new THREE.Mesh(new THREE.SphereGeometry(0.1, 24, 18), cloak); skull.scale.set(0.82, 1.16, 0.95); skull.position.y = 0.09;
    const nose = new THREE.Mesh(new THREE.ConeGeometry(0.018, 0.05, 8), cloak); nose.position.set(0, 0.08, -0.1); nose.rotation.x = -1.9;
    head.add(skull, nose); head.position.y = 0.52; one.add(body, head);
    one.position.copy(place(x, forward - 0.03, 0.5)); scene.add(one);
    return { head, x, z: -forward };
  });
  const looking = new THREE.Vector3(), toOne = new THREE.Vector3();
  function watchYou(camera) {
    camera.getWorldDirection(looking);
    for (const one of audience) {
      toOne.set(one.x - player.position.x, 0, one.z - player.position.z);
      if (toOne.normalize().dot(looking.clone().setY(0).normalize()) > 0.35) continue; // you'd see it move
      one.head.rotation.y = Math.atan2(-(player.position.x - one.x), -(player.position.z - one.z));
    }
  }

  // ----- TAKE AND PUT DOWN -----
  const aim = new THREE.Vector3(), toIt = new THREE.Vector3(), middle = new THREE.Vector3();
  puzzle.nameOf = (piece) => piece.name + (piece.note ? " · " + piece.note : "");
  puzzle.pieceYouSee = (camera) => {
    if (player.carrying.length) return null;
    camera.getWorldDirection(aim);
    let best = 0.93, found = null;
    for (const piece of puzzle.pieces) {
      toIt.copy(piece.mesh.position).setY(piece.mesh.position.y + piece.tall * 0.55).sub(camera.position);
      if (toIt.length() > 2.5) continue;
      const score = toIt.normalize().dot(aim);
      if (score > best) { best = score; found = piece; }
    }
    return found;
  };
  // Other things to use: the lamp.
  puzzle.otherThing = (camera) => {
    if (puzzle.isOn || player.carrying.length) return null;
    camera.getWorldDirection(aim); middle.copy(lamp.position).setY(0.95).sub(camera.position);
    return middle.length() < 2.4 && middle.normalize().dot(aim) > 0.9 ? { word: "Light the lamp", use: () => { puzzle.isOn = true; sound.lampOn(); puzzle.onNoise(1); } } : null;
  };
  puzzle.take = (piece) => {
    if (player.stamina < 8) { say("Too tired to lift. Catch your breath.", 3); return; }
    piece.where = "hands"; piece.mark = null; player.carrying.push(piece); sound.woodUp();
  };
  puzzle.whereWouldItGo = (camera) => {
    camera.getWorldDirection(aim);
    const high = camera.position.y - player.height, reach = Math.min(1.6, aim.y < -0.08 ? high / -aim.y : 1.6), spot = camera.position.clone().addScaledVector(aim, Math.max(0.75, reach));
    let mark = null, closest = 0.62;
    for (const one of puzzle.marks) { const away = Math.hypot(spot.x - one.x, -spot.z - one.forward); if (away < closest && !puzzle.pieces.some((piece) => piece.mark === one)) { closest = away; mark = one; } }
    return mark ? { where: "mark", mark, word: "Put on the X" } : { where: "floor", spot, word: "Put down" };
  };
  puzzle.putDown = (camera) => {
    const piece = player.carrying[0];
    if (!piece) return;
    const { where, mark, spot } = puzzle.whereWouldItGo(camera);
    player.carrying.length = 0;
    if (where === "mark") { piece.where = "mark"; piece.mark = mark; setDown(piece, mark.x, mark.forward); }
    else { piece.where = "floor"; const isFine = player.canStand(spot.x, -spot.z); setDown(piece, isFine ? spot.x : player.position.x, isFine ? -spot.z : -player.position.z); }
    piece.mesh.scale.setScalar(piece.tall);
    sound.woodDown(); puzzle.onNoise(1);
  };
  puzzle.dropIt = () => {
    const piece = player.carrying.pop();
    if (!piece) return;
    piece.where = "floor"; piece.mesh.scale.setScalar(piece.tall); setDown(piece, player.position.x, -player.position.z); sound.woodDown(); puzzle.onNoise(1);
  };
  puzzle.holdIt = (camera) => {
    const piece = player.carrying[0];
    if (!piece) return;
    piece.mesh.scale.setScalar(piece.tall * (camera.aspect > 1 ? 0.2 : 0.23));
    piece.skins.forEach((skin) => { skin.envMapIntensity = 4; });
    piece.mesh.position.set(camera.aspect > 1 ? -0.3 : -0.16, camera.aspect > 1 ? -0.27 : -0.32 + Math.sin(player.walked * 4.4) * 0.006, -0.55).applyMatrix4(camera.matrixWorld);
    piece.mesh.rotation.set(0, player.turn + 0.25, 0);
  };

  // ----- HINTS -----
  puzzle.floorHeight = () => plan.heightAt(player.position.x, -player.position.z);
  puzzle.isLit = (x, forward) => puzzle.isOn && forward > 18.3 && Math.abs(x) < 2.6;
  const rightOnes = () => puzzle.cast.filter((one) => one.piece !== "you" && puzzle.pieces[one.piece].mark?.row === one.mark.row && puzzle.pieces[one.piece].mark?.x === one.mark.x).length;
  const propsOnMarks = () => puzzle.pieces.filter((piece) => piece.mark).length;
  puzzle.sceneIsSet = () => rightOnes() === puzzle.cast.length - 1 && propsOnMarks() === puzzle.cast.length - 1;
  puzzle.stage = () => (puzzle.solved ? "leave" : !puzzle.isOn ? "dark" : puzzle.sceneIsSet() ? "stand" : "set");
  puzzle.progress = () => puzzle.stage() + rightOnes() + propsOnMarks();
  const rowWord = { 2: "closest to the lamp", 3: "in the middle", 4: "closest to the cloth" };
  const placeWord = (x) => (x < 0 ? "left" : x > 0 ? "right" : "middle");
  puzzle.hints = () => {
    const you = puzzle.cast.find((one) => one.piece === "you").mark, sizes = puzzle.level.shadows.numbers;
    const giveaways = puzzle.cast.filter((one) => one.piece !== "you").map((one) => `The ${puzzle.pieces[one.piece].name} goes in the row ${rowWord[one.mark.row]}, on the ${placeWord(one.mark.x)} X.`);
    return {
      dark: ["Turn on the lamp in front of the stage."],
      set: ["Make the shadows look like the poster in the lobby.", "The wooden shapes are behind the stage, to the left.", "Near the lamp makes a big shadow. Near the cloth makes a small one.",
        ...(sizes ? ["The stage has numbers. Divide 6 by the number you stand on.", "At 2, a shadow is 3 times as big. At 3, twice. At 4, one and a half."] : ["Shadow too small? Move the shape toward the lamp. Too big? Move it away."]),
        "One shadow is a person. That one is you.", ...giveaways],
      stand: ["Only you are missing.", `Stand on the ${placeWord(you.x)} X in the row ${rowWord[you.row]}.`],
      leave: ["The portal was behind the cloth. Walk in."],
    }[puzzle.stage()];
  };

  // ----- EVERY MOMENT -----
  let light = 0, onMark = 0, judged = false, show = 1, rise = 0, clock = 0;
  puzzle.update = (seconds, onWrong, onSolved, camera, thing) => {
    clock += seconds; order = 0;
    watchYou(camera);
    light += ((puzzle.isOn ? 1 : 0) - light) * Math.min(1, seconds * 3);
    const shiver = light * (0.97 + Math.sin(clock * 31) * 0.015 + Math.sin(clock * 7.3) * 0.015);
    beam.intensity = shiver * 3.4; dust.material.uniforms.on.value = shiver; dust.material.uniforms.time.value = clock;
    glass.color.setRGB(0.1 + shiver * 9, 0.07 + shiver * 6.5, 0.04 + shiver * 3.6);
    clothSkin.color.setScalar(0.03 + shiver * 0.52);

    // Shadows. On Genius the cloth stays blank until you commit.
    const yourForward = -player.position.z, isOnStage = yourForward > 18.3 && Math.abs(player.position.x) < 6;
    const near = puzzle.marks.find((mark) => Math.hypot(mark.x - player.position.x, mark.forward - yourForward) < 0.42);
    const isBlind = puzzle.level.shadows.blind && !puzzle.solved;
    show += ((isBlind ? (onMark > 1.6 ? 1 : 0) : 1) - show) * Math.min(1, seconds * 6);
    for (const piece of puzzle.pieces) castShadow(piece.shadow, piece.mesh.position.x, -piece.mesh.position.z, piece.tall, piece.where !== "hands" && Math.abs(piece.mesh.position.x) < 5 && -piece.mesh.position.z > 18 ? shiver * show * 0.94 : 0);
    castShadow(yourShadow, player.position.x, yourForward, YOU, isOnStage ? shiver * show * 0.94 : 0);
    const it = thing.body.position; // it has a shadow too
    castShadow(itsShadow, it.x, -it.z, 2.27, thing.body.visible && -it.z > 18.3 && Math.abs(it.x) < 6 ? shiver * 0.94 : 0);

    // Everyone in place, and you standing on a mark: does the scene match?
    const isFull = propsOnMarks() === puzzle.cast.length - 1, isReady = puzzle.isOn && near && isFull && !player.carrying.length && !puzzle.solved;
    if (!isReady) { onMark = 0; judged = false; }
    else {
      onMark += seconds;
      if (onMark > 2.6 && !judged) {
        judged = true;
        const you = puzzle.cast.find((one) => one.piece === "you").mark;
        if (puzzle.sceneIsSet() && you.row === near.row && you.x === near.x) { puzzle.solved = true; sound.applause(); onSolved(); }
        else if (isBlind) { onWrong(); say("That is not the scene.", 4); }
      }
    }
    if (puzzle.solved) { rise = Math.min(1, rise + seconds * 0.28); cloth.position.y = STAGE + rise * rise * 5.6; }
  };
  return puzzle;
}
