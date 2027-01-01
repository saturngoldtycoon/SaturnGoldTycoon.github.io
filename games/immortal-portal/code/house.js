// =====================================================================
// HOUSE — an ordinary living room where something is wrong
// =====================================================================
// How it is solved (stop here if you want to solve it yourself!):
//   The television shows this same room, from places nobody could stand.
//   In the picture, a few things are different. Change the room until it
//   matches the picture, then sit down and watch.
//   Simple: match it by eye. The snow on the screen thins out every time
//     something becomes right.
//   Normal: the picture is a mirror image, so left is right, and a clock
//     that seems to say 9 really says 3.
//   Genius: also a mirror. And the tall clock's weight is out of the
//     picture. Time its swing to find how far down it hangs:
//       one swing = 2 pi x square root of (length / 9.8)
import * as THREE from "three";
import { GLTFLoader } from "../lib/GLTFLoader.js";
import { place } from "./room.js";
import { paper, lettering } from "./papers.js";
import { createPhotographer, blankPhoto } from "./photos.js";

const pick = (low, high) => low + Math.floor(Math.random() * (high - low + 1));
const QUARTER = Math.PI / 2;
export const CHAIR_FACES = ["the television", "the window", "the front hall", "the fireplace"];
export const WEIGHT_AT = [0.35, 0.45, 0.55, 0.65, 0.75, 0.85]; // meters below the top
const swingTime = (length) => 2 * Math.PI * Math.sqrt(length / 9.8);

// Where the television looks from: [where it stands], [what it looks at], how wide
const CHANNELS = [
  { from: [-0.5, 5.4, 1.95], to: [3.6, 5.4, 1.5], wide: 41, shows: ["painting", "ornament"] },
  { from: [2.9, 7.0, 2.4], to: [-3.8, 7.0, 0.95], wide: 53, shows: ["curtains", "chair", "lamp"] },
  { from: [1.55, 6.7, 2.2], to: [2.15, 3.5, 1.75], wide: 24, shows: ["clock"] },
  { from: [3.3, 9.7, 2.3], to: [-0.15, 6.0, 0.82], wide: 40, shows: ["books", "phone", "closet"] },
];
const CLOCK_TOP_ONLY = { from: [1.95, 6.7, 1.95], to: [2.15, 3.5, 1.86], wide: 14, shows: ["clock", "weight"] };

export async function loadHouse() { return (await new GLTFLoader().loadAsync("./house/things.glb")).scene; }

export function createHouse(scene, loaded, player, sound, say) {
  const puzzle = { solved: false, pieces: [], isWeighed: true, level: null, onNoise: () => {}, frames: {}, handles: [], room: {}, tv: {} };
  const S = loaded.surfaces, parts = {};

  // ----- SURFACES -----
  const skin = (from, shine) => { const one = from.clone(); one.lightMap = null; one.envMapIntensity = shine; return one; };
  const skins = {
    gold: skin(S.gold, 1.7), wood: skin(S.wood, 1.5), velvet: skin(S.velvet, 1.5), linen: skin(S.linen, 1.5), carpet: skin(S.carpet, 1.5), dark: skin(S.dark, 1.3), beam: skin(S.beam, 1.4),
    black: new THREE.MeshStandardMaterial({ color: "#0b0a09", roughness: 0.6 }), white: new THREE.MeshStandardMaterial({ color: "#d8cdb0", roughness: 0.95, envMapIntensity: 1.5 }),
    shade: new THREE.MeshStandardMaterial({ color: "#cdb88a", roughness: 0.9, envMapIntensity: 1.3, side: THREE.DoubleSide, emissive: "#ffab55", emissiveIntensity: 0 }),
  };
  for (const part of [...loaded.extra.children]) parts[part.name] = part;
  loaded.extra.traverse((part) => { if (part.isMesh) part.material = skins[part.material.name] ?? skins.wood; });
  // The red chair and the swinging rod have to be easy to see, even in the dark.
  const brighter = (name, by) => parts[name].traverse((part) => { if (part.isMesh) { part.material = part.material.clone(); part.material.color.multiplyScalar(by); part.material.envMapIntensity *= by; } });
  brighter("chair", 1.7); brighter("rod", 2.2);
  scene.add(loaded.extra);
  const start = Object.fromEntries(Object.entries(parts).map(([name, part]) => [name, part.position.clone()]));

  // The painting: a little boat, and something far too big behind it.
  const boat = paper(700, 700, (pen, w, h) => {
    const sky = pen.createLinearGradient(0, 0, 0, h * 0.62); sky.addColorStop(0, "#1d2a44"); sky.addColorStop(1, "#c98a4a"); pen.fillStyle = sky; pen.fillRect(0, 0, w, h);
    pen.fillStyle = "#e0b56a"; pen.beginPath(); pen.arc(w * 0.68, h * 0.36, w * 0.17, 0, 7); pen.fill(); pen.strokeStyle = "#f3d9a0"; pen.lineWidth = 12; pen.beginPath(); pen.ellipse(w * 0.68, h * 0.36, w * 0.3, w * 0.06, -0.35, 0, 7); pen.stroke();
    const sea = pen.createLinearGradient(0, h * 0.6, 0, h); sea.addColorStop(0, "#7a5a3a"); sea.addColorStop(1, "#101a26"); pen.fillStyle = sea; pen.fillRect(0, h * 0.6, w, h * 0.4);
    for (let i = 0; i < 260; i++) { pen.strokeStyle = `rgba(${Math.random() < 0.5 ? "240,200,140" : "10,20,34"},${Math.random() * 0.25})`; pen.lineWidth = 2 + Math.random() * 4; const y = h * (0.61 + Math.random() * 0.39), x = Math.random() * w; pen.beginPath(); pen.moveTo(x, y); pen.lineTo(x + 20 + Math.random() * 70, y); pen.stroke(); }
    pen.fillStyle = "#1a1210"; pen.beginPath(); pen.moveTo(w * 0.16, h * 0.66); pen.lineTo(w * 0.42, h * 0.66); pen.lineTo(w * 0.37, h * 0.73); pen.lineTo(w * 0.2, h * 0.73); pen.fill(); pen.fillStyle = "#efe4c8"; pen.beginPath(); pen.moveTo(w * 0.29, h * 0.36); pen.lineTo(w * 0.29, h * 0.64); pen.lineTo(w * 0.41, h * 0.64); pen.fill(); pen.fillStyle = "#b8452c"; pen.beginPath(); pen.moveTo(w * 0.275, h * 0.4); pen.lineTo(w * 0.275, h * 0.64); pen.lineTo(w * 0.18, h * 0.64); pen.fill();
  });
  const canvasSkin = (map, glow = 0.1) => new THREE.MeshStandardMaterial({ map, roughness: 0.7, envMapIntensity: 1.2, emissiveMap: map, emissive: "#ffd9a8", emissiveIntensity: glow });
  const canvas = new THREE.Mesh(new THREE.PlaneGeometry(0.78, 0.78), canvasSkin(boat)); canvas.rotation.y = -QUARTER; canvas.position.x = -0.006; parts.painting.add(canvas);

  // A family picture in the front hall. Nobody is home in it.
  const family = paper(520, 640, (pen, w, h) => {
    pen.fillStyle = "#b59a6c"; pen.fillRect(0, 0, w, h); const dim = pen.createRadialGradient(w / 2, h * 0.45, 40, w / 2, h * 0.45, h * 0.7); dim.addColorStop(0, "rgba(255,235,190,.5)"); dim.addColorStop(1, "rgba(30,16,6,.8)"); pen.fillStyle = dim; pen.fillRect(0, 0, w, h);
    pen.fillStyle = "#33231a"; pen.fillRect(w * 0.18, h * 0.42, w * 0.64, h * 0.38); pen.beginPath(); pen.moveTo(w * 0.1, h * 0.44); pen.lineTo(w * 0.5, h * 0.18); pen.lineTo(w * 0.9, h * 0.44); pen.fill(); pen.fillStyle = "#e6c98e"; [[0.26, 0.5], [0.62, 0.5]].forEach(([x, y]) => pen.fillRect(w * x, h * y, w * 0.13, h * 0.1)); pen.fillStyle = "#0c0705"; pen.fillRect(w * 0.45, h * 0.6, w * 0.11, h * 0.2);
    for (let i = 0; i < 90; i++) { pen.fillStyle = `rgba(20,10,4,${Math.random() * 0.12})`; pen.beginPath(); pen.arc(Math.random() * w, Math.random() * h, Math.random() * 40, 0, 7); pen.fill(); }
  });
  const hung = new THREE.Group(); hung.add(new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.76, 0.04), skins.gold)); const photo = new THREE.Mesh(new THREE.PlaneGeometry(0.52, 0.66), canvasSkin(family, 0.16)); photo.position.z = 0.022; hung.add(photo);
  hung.position.copy(place(1.275, 1.75, 1.5)); hung.rotation.y = -QUARTER; hung.userData.wide = 0.62; scene.add(hung); puzzle.frames.family = hung;

  // How far down the weight hangs, painted on the side of the tall clock.
  const marks = new THREE.Mesh(new THREE.PlaneGeometry(0.09, 0.66), new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, color: "#e0c284", map: paper(90, 660, (pen, w, h) => { pen.clearRect(0, 0, w, h); pen.fillStyle = "#fff"; pen.textAlign = "right"; pen.textBaseline = "middle"; pen.font = lettering(44); WEIGHT_AT.forEach((length, i) => pen.fillText(String(Math.round(length * 100)), w - 6, 80 + i * 100)); }) }));
  marks.rotation.y = Math.PI; marks.position.copy(place(2.15 + 0.155, 3.335, 1.1)); marks.visible = false; scene.add(marks);

  // A floor for the closet.
  const closetFloor = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 1.2), new THREE.MeshBasicMaterial({ color: "#0a0403" })); closetFloor.rotation.x = -QUARTER; closetFloor.position.copy(place(-2.3, 2.5, 0.004)); scene.add(closetFloor);

  // The floor lamp's own light, and soft shadows under loose furniture.
  const glow = new THREE.PointLight("#ffb066", 0, 6, 1.6); glow.position.copy(place(-3.4, 9.5, 1.5)); scene.add(glow);
  const smudge = paper(128, 128, (pen) => { pen.clearRect(0, 0, 128, 128); const g = pen.createRadialGradient(64, 64, 8, 64, 64, 64); g.addColorStop(0, "rgba(0,0,0,.85)"); g.addColorStop(1, "rgba(0,0,0,0)"); pen.fillStyle = g; pen.fillRect(0, 0, 128, 128); });
  for (const [x, forward, size, height] of [[-2.35, 7.4, 1.35, 0.006], [-3.5, 9.72, 0.5, 0.006], [0, 7.7, 0.5, 0.437]]) { const dark = new THREE.Mesh(new THREE.PlaneGeometry(size, size), new THREE.MeshBasicMaterial({ map: smudge, transparent: true, depthWrite: false })); dark.rotation.x = -QUARTER; dark.position.copy(place(x, forward, height)); scene.add(dark); }

  // ----- WHAT CAN BE CHANGED -----
  // pose(n) puts a thing in position n. Halfway numbers are fine: that is how it moves.
  const spot = ([x0, y0, z0], [x1, y1, z1]) => new THREE.Box3().setFromPoints([place(x0, y0, z0), place(x1, y1, z1)]);
  const CHANGES = {
    painting: { ways: 4, word: () => "Turn painting", box: spot([3.4, 4.95, 1.42], [3.6, 5.85, 2.3]), pose: (n) => { parts.painting.rotation.x = n * QUARTER; } },
    ornament: { ways: 3, word: () => "Move ornament", box: spot([3.25, 4.4, 1.17], [3.55, 6.4, 1.42]), pose: (n) => { const near = n > 2 ? (3 - n) * 2 : n; parts.ornament.position.z = start.ornament.z + 0.78 - near * 0.78; } },
    curtains: { ways: 2, word: (n) => (n ? "Open curtains" : "Close curtains"), box: spot([-4.1, 4.05, 0.5], [-3.7, 7.15, 2.35]), pose: (n) => { const shut = n > 1 ? 2 - n : n; parts.curtainShut.visible = shut > 0.5; parts.curtainOpen.visible = shut <= 0.5; } },
    chair: { ways: 4, word: () => "Turn chair", box: spot([-2.85, 6.95, 0], [-1.85, 7.85, 1.05]), pose: (n) => { parts.chair.rotation.y = n * QUARTER; } },
    lamp: { ways: 2, word: (n) => (n ? "Turn lamp off" : "Turn lamp on"), box: spot([-3.8, 9.4, 0.9], [-3.2, 10.0, 1.75]), pose: (n) => { const on = n > 0.5 && n < 1.5; skins.shade.emissiveIntensity = on ? 2.6 : 0; glow.intensity = on ? 7 : 0; } },
    clock: { ways: 12, word: () => "Turn the clock", box: spot([1.88, 3.4, 1.68], [2.42, 3.7, 2.25]), pose: (n) => { parts.hourHand.rotation.z = (n * Math.PI) / 6; parts.minuteHand.rotation.z = n * Math.PI * 2; } }, // seen from the front, clockwise
    books: { ways: 4, word: (n) => (n === 3 ? "Take books away" : "Stack a book"), box: spot([-0.25, 7.5, 0.42], [0.25, 7.9, 0.75]), pose: (n) => { const count = (Math.round(n) % 4) + 1; for (let i = 0; i < 4; i++) parts["book" + i].visible = i < count; } },
    phone: { ways: 2, word: (n) => (n ? "Hang up" : "Lift phone"), box: spot([1.25, 6.1, 0.55], [1.78, 6.6, 0.85]), pose: (n) => { const off = n > 1 ? 2 - n : n; parts.handset.position.set(start.handset.x + off * 0.02, start.handset.y - off * 0.115 + Math.sin(off * Math.PI) * 0.16, start.handset.z - off * 0.2); parts.handset.rotation.y = off * 0.9; } },
    closet: { ways: 2, word: (n) => (n ? "Shut closet" : "Open closet"), box: spot([-2.75, 3.05, 0.1], [-1.85, 3.35, 2.0]), pose: (n) => { const open = n > 1 ? 2 - n : n; parts.closet.rotation.y = open * 1.55; } },
    weight: { ways: 6, word: () => "Slide the weight", box: spot([1.95, 3.3, 0.55], [2.35, 3.65, 1.5]), pose: () => {} },
  };
  const NAMES = Object.keys(CHANGES);
  const shown = Object.fromEntries(NAMES.map((name) => [name, 0])); // what you see right now, on its way to puzzle.room
  const poseAll = (state) => NAMES.forEach((name) => CHANGES[name].pose(state[name]));
  // The weight swings in real time, so you can time it with any watch.
  function swing(notch) {
    const length = WEIGHT_AT[0] + (WEIGHT_AT[1] - WEIGHT_AT[0]) * notch, angle = 0.17 * Math.sin((performance.now() / 1000 / swingTime(length)) * Math.PI * 2);
    parts.rod.rotation.z = angle; parts.bob.rotation.z = angle;
    parts.bob.position.set(start.bob.x + Math.sin(angle) * length, start.bob.y - Math.cos(angle) * length, start.bob.z);
  }

  // ----- THE TELEVISION -----
  const picture = new THREE.WebGLRenderTarget(448, 336, { type: THREE.HalfFloatType });
  const digits = [1, 2, 3, 4].map((n) => paper(128, 128, (pen) => { pen.fillStyle = "#000"; pen.fillRect(0, 0, 128, 128); pen.fillStyle = "#fff"; pen.font = "900 108px ui-monospace, Menlo, monospace"; pen.textAlign = "center"; pen.textBaseline = "middle"; pen.fillText(String(n), 64, 70); }));
  const glass = new THREE.ShaderMaterial({
    uniforms: { picture: { value: picture.texture }, digit: { value: digits[0] }, time: { value: 0 }, snow: { value: 0.3 }, mirror: { value: 0 }, power: { value: 1 }, bright: { value: 1 } },
    vertexShader: "varying vec2 v; void main(){ v = uv; vec3 p = position; p.z += 0.03 * (1.0 - dot(uv - 0.5, uv - 0.5) * 2.2); gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0); }",
    fragmentShader: `varying vec2 v; uniform sampler2D picture, digit; uniform float time, snow, mirror, power, bright;
      float grain(vec2 p){ return fract(sin(dot(p, vec2(12.98, 78.23))) * 43758.5); }
      void main(){
        vec2 c = v - 0.5, p = 0.5 + c * (1.0 + dot(c, c) * 0.18);
        float tear = step(0.985, grain(vec2(floor(time * 9.0), 3.0))) * 0.05 + snow * 0.012;
        p.x += (grain(vec2(floor(p.y * 90.0), floor(time * 24.0))) - 0.5) * tear;
        vec2 q = vec2(mix(p.x, 1.0 - p.x, mirror), p.y);
        vec3 color = texture2D(picture, q).rgb * 5.0; color = color / (color + 0.9); color *= color * 1.5 + 0.35;
        float gray = dot(color, vec3(0.3, 0.59, 0.11)); color = mix(vec3(gray) * vec3(0.92, 1.0, 1.06), color, 0.62);
        vec2 d = (q - vec2(0.80, 0.78)) / vec2(0.13, 0.17);
        if (d.x > 0.0 && d.x < 1.0 && d.y > 0.0 && d.y < 1.0) color += texture2D(digit, d).r * vec3(0.25, 1.0, 0.4) * 0.8;
        float speck = grain(floor(p * vec2(224.0, 168.0)) + fract(time) * 91.0);
        color = mix(color, vec3(speck * speck * 0.4), snow);
        color *= 0.82 + 0.18 * sin(p.y * 168.0 * 6.283); color *= 0.94 + 0.1 * smoothstep(0.0, 0.08, abs(fract(p.y - time * 0.13) - 0.5));
        float edge = smoothstep(0.0, 0.03, min(min(p.x, 1.0 - p.x), min(p.y, 1.0 - p.y)));
        gl_FragColor = vec4(color * edge * power * bright * (1.0 - dot(c, c) * 0.7), 1.0); }`,
  });
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(0.88, 0.66, 20, 16), glass); screen.rotation.y = 0; screen.position.copy(place(-0.14, 9.468, 0.80)); scene.add(screen);
  const shine = new THREE.PointLight("#a9c4dc", 2.2, 4.2, 1.5); shine.position.copy(place(-0.1, 9.0, 0.95)); scene.add(shine);
  const eye = new THREE.PerspectiveCamera(50, 4 / 3, 0.05, 60);
  let channel = 0, untilNext = 0, thingOnScreen = null;
  const channels = () => (puzzle.level?.house.weight ? CHANNELS.map((one, i) => (i === 2 ? CLOCK_TOP_ONLY : one)) : CHANNELS);
  // Lean in: your eyes go right up to the glass until you walk away.
  const lean = { on: false, amount: 0, changes: 0, from: new THREE.Vector3(), aim: screen.position.clone(), near: place(-0.14, 8.86, 0.83), turn: new THREE.Quaternion() };
  puzzle.leanIn = (camera, seconds, isHeld) => {
    if (isHeld || puzzle.solved || lean.from.distanceTo(player.position) > 0.12) lean.on = false;
    lean.amount = Math.max(0, Math.min(1, lean.amount + (lean.on ? 3 : -3) * seconds));
    if (!lean.amount) return;
    const eased = lean.amount * lean.amount * (3 - 2 * lean.amount);
    camera.position.lerp(lean.near, eased); lean.turn.copy(camera.quaternion); camera.lookAt(lean.aim); lean.turn.slerp(camera.quaternion, eased); camera.quaternion.copy(lean.turn); camera.updateMatrixWorld();
  };
  function tune(n) { channel = n % CHANNELS.length; glass.uniforms.digit.value = digits[channel]; untilNext = 0; }
  // Draw the other room, twelve times a second, only while you could be watching.
  puzzle.beforeDraw = (renderer, seconds) => {
    if (toPhotograph.length) takePhotos(renderer);
    untilNext -= seconds;
    if (untilNext > 0 || puzzle.solved || !puzzle.level || Math.hypot(player.position.x, player.position.z + 9.5) > 6.6 || Math.abs(player.position.x) > 4.2) return;
    untilNext = 1 / 12;
    const { from, to, wide } = channels()[channel];
    eye.position.copy(place(...from)); eye.fov = wide; eye.updateProjectionMatrix(); eye.lookAt(place(...to)); eye.updateMatrixWorld();
    poseAll(puzzle.tv); swing(puzzle.tv.weight);
    // On the television, somebody is standing exactly where you are.
    const body = thingOnScreen?.body, was = body && { at: body.position.clone(), turn: body.rotation.y, seen: body.visible };
    if (body) { body.visible = true; body.position.set(player.position.x, 0, player.position.z); body.rotation.y = player.turn + Math.PI; }
    screen.visible = false; renderer.setRenderTarget(picture); renderer.render(scene, eye); renderer.setRenderTarget(null); screen.visible = true;
    if (body) { body.position.copy(was.at); body.rotation.y = was.turn; body.visible = was.seen; }
    poseAll(shown); swing(shown.weight);
  };

  // ----- PHOTOGRAPHS: pictures of this room from before anything was moved -----
  // Each one is a real photo, taken inside the game. You find them in drawers and cupboards.
  // [where the camera stands], [what it looks at], how wide it sees
  const PHOTOS = {
    painting: [[1.1, 5.4, 1.75], [3.5, 5.4, 1.8], 40], ornament: [[1.0, 5.4, 1.65], [3.4, 5.4, 1.35], 40], curtains: [[0.9, 5.6, 1.6], [-3.9, 5.6, 1.45], 44],
    chair: [[0.4, 6.4, 1.7], [-2.4, 7.4, 0.55], 40], lamp: [[-1.3, 7.9, 1.5], [-3.5, 9.7, 1.15], 40], clock: [[2.1, 5.3, 1.95], [2.15, 3.6, 1.95], 26],
    books: [[1.3, 8.7, 1.45], [0, 7.7, 0.55], 32], phone: [[0.3, 7.6, 1.4], [1.5, 6.35, 0.65], 28], closet: [[-1.0, 5.4, 1.6], [-2.3, 3.2, 1.1], 46],
  };
  let toPhotograph = [];
  function takePhotos(renderer) {
    const photographer = createPhotographer(renderer), body = thingOnScreen?.body, wasSeen = body?.visible;
    if (body) body.visible = false;
    poseAll(puzzle.tv); swing(puzzle.tv.weight); screen.visible = false;
    for (const { name, canvas } of toPhotograph) { const [from, to, wide] = PHOTOS[name]; photographer.take(scene, canvas, place(...from), place(...to), wide); }
    screen.visible = true; if (body) body.visible = wasSeen; poseAll(shown); swing(shown.weight);
    photographer.finish(); toPhotograph = [];
  }

  // ----- START A LEVEL -----
  puzzle.begin = (level) => {
    puzzle.level = level; const { wrong, alreadyRight, mirror, weight } = level.house;
    for (const name of NAMES) puzzle.tv[name] = puzzle.room[name] = pick(0, CHANGES[name].ways - 1);
    const changed = [...wrong].sort(() => Math.random() - 0.5).slice(alreadyRight); // the first few match already
    if (weight) changed.push("weight");
    for (const name of changed) puzzle.room[name] = (puzzle.tv[name] + pick(1, CHANGES[name].ways - 1)) % CHANGES[name].ways;
    Object.assign(shown, puzzle.room); poseAll(shown); swing(shown.weight);
    // Photos of things that are out of place now. Simple has one of everything. The others leave some out.
    toPhotograph = changed.filter((name) => PHOTOS[name]).sort(() => Math.random() - 0.5).slice(0, weight ? 3 : mirror ? 4 : 5).map((name) => ({ name, canvas: blankPhoto() }));
    puzzle.pictures = toPhotograph.map(({ canvas }) => canvas);
    marks.visible = weight; glass.uniforms.mirror.value = mirror ? 1 : 0; tune(0);
    puzzle.handles = NAMES.filter((name) => name !== "weight" || weight).map((name) => ({ box: CHANGES[name].box, get word() { return CHANGES[name].word(puzzle.room[name]); }, use: () => change(name) }));
    puzzle.handles.push({ box: spot([0.38, 9.35, 0.72], [0.68, 9.55, 1.12]), word: "Change channel", use: () => { tune(channel + 1); glass.uniforms.snow.value = 0.9; sound.knob(); } });
    puzzle.handles.push({ box: spot([-0.58, 9.4, 0.46], [0.3, 9.5, 1.14]), get word() { return puzzle.solved ? "" : lean.on ? (lean.changes < 3 ? "Change channel" : "\u00a0") : "Look closer"; }, use: () => { if (!lean.on) { lean.on = true; lean.from.copy(player.position); } else { lean.changes++; tune(channel + 1); glass.uniforms.snow.value = 0.9; sound.knob(); } } });
    puzzle.handles.push({ box: spot([-1.05, 5.95, 0.2], [-0.03, 6.8, 0.95]), get word() { return puzzle.solved ? "Stay" : "Sit down"; }, use: () => (puzzle.solved ? puzzle.onStay() : sit()) });
    puzzle.clues = []; // nothing here gives it away. One note does, in a drawer.
  };

  const isSame = (name) => puzzle.room[name] === puzzle.tv[name];
  const differences = () => NAMES.filter((name) => !isSame(name));
  function change(name) {
    if (puzzle.solved || verdict) return;
    puzzle.room[name] = (puzzle.room[name] + 1) % CHANGES[name].ways;
    if (shown[name] > puzzle.room[name] + 0.5) shown[name] -= CHANGES[name].ways; // carry on the same way around
    name === "lamp" || name === "phone" ? sound.tick() : name === "clock" || name === "weight" ? sound.knob() : name === "ornament" || name === "books" ? sound.woodDown() : sound.hinge(false);
    if (name === "curtains" || name === "chair") puzzle.onNoise(0.2);
    if (puzzle.level.house.tellsYou && isSame(name)) sound.bell(1);
  }

  // ----- SIT DOWN AND WATCH -----
  let verdict = null, sinking = 0;
  function sit() { if (!puzzle.solved && !verdict) { verdict = { time: 0 }; sound.static(1.7); } }

  // ----- WHAT THE GAME ASKS EVERY PUZZLE -----
  puzzle.pieceYouSee = () => null; puzzle.nameOf = () => ""; puzzle.take = () => {}; puzzle.putDown = () => {}; puzzle.holdIt = () => {};
  puzzle.dropIt = () => { player.carrying.length = 0; };
  puzzle.whereWouldItGo = () => ({ word: "" }); puzzle.floorHeight = () => 0;
  puzzle.isLit = (x, forward) => puzzle.room.lamp === 1 && Math.hypot(x + 3.5, forward - 9.7) < 1.7; // turned on, the floor lamp steadies you
  puzzle.stage = () => (puzzle.solved ? "leave" : differences().length ? "match" : "sit");
  puzzle.progress = () => puzzle.stage() + NAMES.map((name) => puzzle.room[name]).join();
  puzzle.throwAway = () => picture.dispose();
  const WHAT = { painting: "the painting over the fire", ornament: "the ornament on the mantel", curtains: "the curtains", chair: "the red chair", lamp: "the floor lamp", clock: "the tall clock's hands", books: "the books on the low table", phone: "the phone", closet: "the closet door", weight: "the weight inside the tall clock" };
  puzzle.hints = () => {
    const { mirror, weight } = puzzle.level.house, left = differences();
    return {
      match: ["Things in the living room have moved. Put them back.", "Read the note in the drawer by the bed.",
        ...(puzzle.hasReadNote?.() ? ["Turn the top knob on the television. It has four channels.", "Make this room look like the room on the screen.",
          ...(mirror ? ["The screen is a mirror. Left is right.", "So a clock that looks like 9 is really 3."] : []),
          ...(weight ? ["Time ten swings of the clock on the screen.", "Divide by 10. Divide by 2. Multiply it by itself. That is how low the weight hangs, in meters."] : [])] : []),
        ...left.map((name) => `Look again at ${WHAT[name]}.`)],
      sit: ["Everything matches. Sit on the sofa."],
      leave: ["Look at the far wall. There is a way through."],
    }[puzzle.stage()];
  };

  // ----- EVERY MOMENT -----
  let clock = 0, hasOpened = false;
  puzzle.update = (seconds, onWrong, onSolved, camera, thing) => {
    clock += seconds; thingOnScreen = thing;
    for (const name of NAMES) {
      const goal = puzzle.room[name];
      if (shown[name] !== goal) { shown[name] += Math.sign(goal - shown[name]) * Math.min(Math.abs(goal - shown[name]), seconds * 4.5); CHANGES[name].pose(shown[name]); }
    }
    swing(shown.weight);
    const total = differences().length, calm = puzzle.level.house.tellsYou ? 0.012 + 0.026 * total : 0.03;
    if (verdict || (puzzle.solved && sinking < 0.35)) { // you sit, and turn to the screen
      const across = -0.14 - player.position.x, away = 9.47 + player.position.z;
      let turn = Math.atan2(-across, away) - player.turn; turn = Math.atan2(Math.sin(turn), Math.cos(turn));
      player.turn += turn * Math.min(1, seconds * 5); player.tilt += (-0.12 - player.tilt) * Math.min(1, seconds * 5);
    }
    if (verdict) {
      verdict.time += seconds; glass.uniforms.snow.value = Math.min(1, verdict.time * 2.4);
      if (verdict.time > 1.7) {
        verdict = null;
        if (!total) { puzzle.solved = true; sound.aligned(); onSolved(); }
        else { // it shows you where to look next
          onWrong(); say(total === 1 ? "The picture jumps. One thing is still different." : "The picture jumps. Something is still different.", 5);
          const wrong = differences(), where = channels().findIndex((one) => one.shows.some((name) => wrong.includes(name))); tune(Math.max(0, where));
        }
      }
    } else glass.uniforms.snow.value += (calm - glass.uniforms.snow.value) * Math.min(1, seconds * 4);
    glass.uniforms.time.value = clock % 60; shine.intensity = (puzzle.solved ? 0 : 2.2) * (0.85 + Math.sin(clock * 21) * 0.05 + Math.sin(clock * 7.3) * 0.1);
    // Solved: the wall with the television sinks into the floor.
    if (puzzle.solved && sinking < 1) {
      if (!hasOpened) { hasOpened = true; const television = player.solids.findIndex(([left, right, near]) => left < 0 && right > 0 && near > 9); if (television >= 0) player.solids.splice(television, 1); }
      sinking = Math.min(1, sinking + seconds / 4.5); const down = -2.75 * sinking * sinking, matrix = new THREE.Matrix4().makeTranslation(0, down, 0);
      for (const name of ["farWall", "tvSet"]) puzzle.things.named(name).pose(matrix);
      screen.position.y = 0.8 + down; glass.uniforms.power.value = 1 - sinking;
    }
  };
  return puzzle;
}
