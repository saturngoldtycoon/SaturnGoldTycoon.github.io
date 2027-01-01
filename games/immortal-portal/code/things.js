// =====================================================================
// THINGS — makes the whole room answer when you touch it
// =====================================================================
// Every room is one big 3D model, but each lid, book, stool and lantern in
// it carries a number (a "piece"). This file can move any one of them.
//   openers  places that open: lids, doors, drawers, vents, pictures
//   touch()  everything else: it knocks, rings, rattles, swings or spins
import * as THREE from "three";
import { place } from "./room.js";
import { PLACES, TOYS } from "./places.js";

const UP = new THREE.Vector3(0, 1, 0);
const smooth = (n) => { const t = Math.max(0, Math.min(1, n)); return t * t * (3 - 2 * t); };
const HINGES = new Set(["lid", "door", "vent", "frame", "seat"]);

// What each surface sounds like.
const SOUND_OF = {
  wood: "wood", planks: "wood", boards: "wood", gold: "metal", beam: "metal", rust: "metal", pipe: "metal", grate: "metal", haz: "metal", ceil: "metal",
  velvet: "cloth", carpet: "cloth", linen: "cloth", labels: "wood", goods: "cloth", asphalt: "stone", sand: "cloth", parquet: "wood", slate: "stone", mint: "stone", pump: "metal", car: "metal", shell: "metal", ice: "glass", paper: "stone", paint: "stone", tile: "stone", marble: "stone", plaster: "stone", night: "stone", wall: "stone", dark: "metal", floor: "water",
  tube: "glass", bulb: "glass", cold: "glass", red: "glass", dead: "glass", black: "metal",
};

export function createThings(scene, loaded, plan, sound, frames = {}) {
  const things = { openers: [], toys: [], extras: new Set() }, S = loaded.surfaces;
  const moving = new Set(); // whatever is in motion right now

  // ----- PIECES OF THE ROOM MODEL -----
  const parts = [], nameOf = new Map(Object.entries(S).map(([name, skin]) => [skin, name]));
  loaded.room.traverse((mesh) => { if (mesh.isMesh && mesh.geometry.attributes._piece) parts.push(mesh); });
  const made = new Map();
  function pieceNumber(id) {
    if (made.has(id)) return made.get(id);
    const slices = [], box = new THREE.Box3(), spot = new THREE.Vector3();
    for (const mesh of parts) { // each piece's points sit side by side in the list
      const tags = mesh.geometry.attributes._piece.array; let low = 0, high = tags.length;
      while (low < high) { const middle = (low + high) >> 1; if (tags[middle] < id) low = middle + 1; else high = middle; }
      let end = low; while (end < tags.length && tags[end] === id) end++;
      if (end === low) continue;
      const points = mesh.geometry.attributes.position, start = points.array.slice(low * 3, end * 3);
      points.setUsage(THREE.DynamicDrawUsage); mesh.frustumCulled = false;
      slices.push({ points, low, start }); for (let i = 0; i < start.length; i += 3) box.expandByPoint(spot.fromArray(start, i));
    }
    const piece = { id, box, size: box.getSize(new THREE.Vector3()), middle: box.getCenter(new THREE.Vector3()) };
    piece.pose = (matrix) => {
      for (const { points, low, start } of slices) {
        for (let i = 0; i < start.length; i += 3) spot.fromArray(start, i).applyMatrix4(matrix).toArray(points.array, low * 3 + i);
        points.addUpdateRange(low * 3, start.length); points.needsUpdate = true;
      }
    };
    made.set(id, piece);
    return piece;
  }
  const named = (name) => pieceNumber(loaded.names[name]);

  // ----- SMALL BUILT PARTS -----
  const lightAt = (x, forward) => 0.55 + 2.2 * Math.min(0.5, loaded.brightnessAt(place(x, forward)));
  const skin = (name, x, forward) => { const one = S[name].clone(); one.lightMap = null; one.envMapIntensity = lightAt(x, forward); return one; };
  const black = new THREE.MeshBasicMaterial({ color: "#010101" });
  const block = (group, w, h, d, x, y, z, surface) => { const one = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), surface); one.position.set(x, y, z); group.add(one); return one; };
  const holder = ([x, forward, height], faces) => { const group = new THREE.Group(); group.position.copy(place(x, forward, height)); group.rotation.y = (faces * Math.PI) / 180; scene.add(group); return group; };
  const hole = ({ at, faces, wide, high }) => { const dark = new THREE.Mesh(new THREE.PlaneGeometry(wide, high), black); const group = holder(at, faces); group.add(dark); return group; };

  // Each kind gives back a function: pose(0) is shut, pose(1) is open.
  const turnAbout = (point, axis, angle, target = new THREE.Matrix4()) => target.makeTranslation(point).multiply(new THREE.Matrix4().makeRotationAxis(axis, angle)).multiply(new THREE.Matrix4().makeTranslation(point.clone().negate()));
  const KINDS = {
    lid(it) {
      const piece = named(it.piece), across = new THREE.Vector3(-Math.sin(it.turn), 0, -Math.cos(it.turn)).multiplyScalar(it.depth * it.hinge), axis = new THREE.Vector3(Math.cos(it.turn), 0, -Math.sin(it.turn));
      const middle = place(...it.at, it.opensAt), hinge = middle.clone().add(across);
      const lifts = Math.sign(axis.clone().cross(across.clone().negate()).y); // turn whichever way goes up
      const dark = new THREE.Mesh(undefined, black); // the inside
      const long = it.piece.startsWith("trunk") || it.wide; dark.geometry = new THREE.PlaneGeometry(it.wide ?? (long ? 0.94 : it.depth * 2.02), it.depth * 1.86).rotateX(-Math.PI / 2);
      dark.rotation.y = it.turn; dark.position.copy(middle).y -= 0.012; dark.position.y += long ? 0.018 : 0; dark.visible = false; scene.add(dark);
      // The underside of the lid.
      const under = new THREE.Mesh(new THREE.BoxGeometry(it.wide ?? (long ? 0.96 : it.depth * 1.96), 0.02, long && !it.wide ? 0.56 : it.depth * 1.96), skin("wood", ...it.at)), rest = new THREE.Matrix4().makeRotationY(it.turn).setPosition(middle.x, middle.y + 0.03, middle.z), swung = new THREE.Matrix4();
      under.matrixAutoUpdate = false; under.visible = false; scene.add(under);
      return (open) => { dark.visible = under.visible = open > 0.02; turnAbout(hinge, axis, 1.25 * open * lifts, swung); piece.pose(swung); under.matrix.multiplyMatrices(swung, rest); };
    },
    door(it) { const piece = named(it.piece), hinge = place(...it.hingeAt), dark = hole(it.behind); return (open) => { dark.visible = open > 0.02; piece.pose(turnAbout(hinge, UP, it.angle * open)); }; },
    // A glass door in a steel frame. at is the hinge side, halfway up.
    glass(it) {
      const group = holder(it.at, it.faces), steel = skin("beam", it.at[0], it.at[1]), { wide: w, high: h } = it;
      for (const x of [0.03, w - 0.03]) block(group, 0.06, h, 0.04, x, 0, 0, steel);
      for (const y of [-1, 1]) block(group, w, 0.07, 0.04, w / 2, y * (h / 2 - 0.035), 0, steel);
      block(group, 0.025, 0.4, 0.03, w - 0.05, 0, 0.045, skin("gold", it.at[0], it.at[1]));
      const pane = new THREE.Mesh(new THREE.PlaneGeometry(w - 0.12, h - 0.14), new THREE.MeshStandardMaterial({ color: "#0e1614", roughness: 0.08, metalness: 0.2, envMapIntensity: 1.2, transparent: true, opacity: 0.22, depthWrite: false, side: THREE.DoubleSide })); pane.position.x = w / 2; group.add(pane);
      const shut = group.rotation.y; return (open) => { group.rotation.y = shut - 1.75 * open; };
    },
    // A door that drops forward, like an oven's.
    flap(it) { const piece = named(it.piece), hinge = place(...it.hingeAt), dark = hole(it.behind); return (open) => { dark.visible = open > 0.02; piece.pose(turnAbout(hinge, new THREE.Vector3(0, 0, 1), it.angle * open)); }; },
    seat(it) { const piece = named(it.piece), hinge = piece.middle.clone(); hinge.z = piece.box.max.z; return (open) => piece.pose(turnAbout(hinge, new THREE.Vector3(1, 0, 0), 0.62 * open)); },
    drawer(it) {
      const group = holder(it.at, it.faces), wood = skin("wood", it.at[0], it.at[1]), gold = skin("gold", it.at[0], it.at[1]), slide = new THREE.Group(); group.add(slide);
      const { wide: w, high: h } = it;
      block(slide, w, h, 0.03, 0, 0, 0.012, wood); block(slide, w - 0.07, h - 0.05, 0.012, 0, 0, 0.031, wood);
      const knob = new THREE.Mesh(new THREE.SphereGeometry(0.022, 20, 14), gold); knob.position.z = 0.062; slide.add(knob); const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.009, 0.013, 0.03, 12).rotateX(Math.PI / 2), gold); neck.position.z = 0.044; slide.add(neck);
      for (const side of [-1, 1]) block(slide, 0.014, h * 0.7, 0.34, side * (w / 2 - 0.035), -h * 0.06, -0.17, wood);
      block(slide, w - 0.07, 0.01, 0.34, 0, -h * 0.4, -0.17, wood); block(slide, w - 0.07, h * 0.5, 0.01, 0, -h * 0.1, -0.335, wood);
      it.from ??= [it.at[0] - w / 2 - 0.05, it.at[1] - w / 2, it.at[2] - h / 2 - 0.06]; it.to ??= [it.at[0] + w / 2 + 0.05, it.at[1] + w / 2, it.at[2] + h / 2 + 0.06];
      if (Math.abs(it.faces) === 90) { it.from[0] = it.at[0] - 0.1; it.to[0] = it.at[0] + 0.1; }
      return (open) => { slide.position.z = open * 0.27; };
    },
    vent(it) {
      const group = holder(it.at, it.faces), steel = skin("beam", it.at[0], it.at[1]), rust = skin("rust", it.at[0], it.at[1]), flap = new THREE.Group(), { wide: w, high: h } = it;
      const dark = new THREE.Mesh(new THREE.PlaneGeometry(w - 0.05, h - 0.05), black); dark.position.z = 0.004; group.add(dark, flap);
      for (const side of [-1, 1]) { block(group, 0.045, h + 0.045, 0.03, side * w / 2, 0, 0.012, rust); block(group, w + 0.045, 0.045, 0.03, 0, side * h / 2, 0.012, rust); }
      for (let i = 0; i < 6; i++) { const slat = block(flap, w - 0.06, 0.05, 0.008, 0, h * (0.92 - i * 0.165) - 0.004, 0.02, steel); slat.rotation.x = -0.7; }
      for (const side of [-1, 1]) block(flap, 0.025, h - 0.05, 0.014, side * (w / 2 - 0.035), h / 2, 0.024, steel);
      flap.position.y = -h / 2; // hinged at the bottom
      const tall = [h / 2 + 0.05, w / 2 + 0.05], isSide = Math.abs(it.faces) === 90;
      it.from ??= [it.at[0] - (isSide ? 0.12 : tall[1]), it.at[1] - (isSide ? tall[1] : 0.12), it.at[2] - tall[0]]; it.to ??= [it.at[0] + (isSide ? 0.12 : tall[1]), it.at[1] + (isSide ? tall[1] : 0.12), it.at[2] + tall[0]];
      return (open) => { flap.rotation.x = open * 1.9; };
    },
    cap(it) { const lid = new THREE.Mesh(new THREE.CylinderGeometry(it.wide, it.wide, 0.03, 40), skin("wood", it.at[0], it.at[1])); const start = place(...it.at); lid.position.copy(start); scene.add(lid); const dark = new THREE.Mesh(new THREE.CircleGeometry(it.wide - 0.03, 32).rotateX(-Math.PI / 2), black); dark.position.copy(start).y -= 0.012; scene.add(dark); return (open) => { lid.position.set(start.x - open * 0.3, start.y + Math.sin(Math.min(1, open) * Math.PI) * 0.07 + open * 0.012, start.z - open * 0.12); lid.rotation.set(0, open * 0.8, open * 0.2); }; },
    frame(it) { const group = frames[it.frame], dark = hole(it.behind), start = group.matrix.clone(); group.updateMatrix(); start.copy(group.matrix); const wide = group.userData.wide / 2, sideways = new THREE.Vector3(-wide, 0, 0).applyMatrix4(start); return (open) => { dark.visible = open > 0.02; turnAbout(sideways, UP, -1.15 * open).multiply(start).decompose(group.position, group.quaternion, group.scale); }; },
    book(it) { const group = holder(it.at, it.faces), [x, forward] = it.at, cover = skin("velvet", x, forward), gold = skin("gold", x, forward); cover.color.set("#a33a2c"); gold.envMapIntensity *= 1.6; block(group, 0.07, 0.36, 0.24, 0, 0, 0, cover); block(group, 0.074, 0.364, 0.014, 0, 0, 0.118, gold); for (const y of [-0.12, 0.12]) block(group, 0.08, 0.016, 0.03, 0, y, 0.115, gold); const start = group.position.clone(), out = new THREE.Vector3(0, 0, 1).applyAxisAngle(UP, group.rotation.y); return (open) => { group.position.copy(start).addScaledVector(out, open * 0.15); group.rotation.x = open * -0.16; }; },
    telescope() { return () => {}; },
  };
  for (const line of PLACES[plan.number]) {
    const it = { ...line, holds: [], page: null, isSearched: false, open: 0, goal: 0 };
    // What the button says once it is open: "Open locker" becomes "Close locker".
    it.shut ??= it.word.startsWith("Open ") ? it.word.replace("Open", "Close") : it.word.startsWith("Move ") ? "Put it back" : it.word === "Pull book" ? "Push book in" : it.word.startsWith("Look under") ? "Put it back" : it.word;
    it.pose = KINDS[it.kind](it);
    it.box = new THREE.Box3().setFromPoints([place(...it.from), place(...it.to)]);
    things.openers.push(it);
  }
  things.named = named;
  things.swing = (it, goal = 1) => { it.goal = goal; moving.add(it); it.kind === "vent" || it.kind === "door" ? sound.hinge(true) : sound.hinge(false); };

  // ----- SWITCHES: things you turn on, or slide, and they stay that way -----
  // Each one gives back a function: pose(0) is off, pose(1) is on.
  const SWITCHES = {
    slide(toy) { const piece = toy.piece ? named(toy.piece) : pieceNumber(toy.pieceId), [across, forward] = toy.by; return (open) => piece.pose(new THREE.Matrix4().makeTranslation(across * open, 0, -forward * open)); },
    light(toy) {
      const { at, color, power, reach, flames } = toy.glow, lamp = new THREE.PointLight(color, 0, reach, 1.6); lamp.position.copy(place(...at)); scene.add(lamp);
      const fire = flames ? makeFire(place(at[0], at[1], at[2] - 0.24)) : null;
      return (on) => { lamp.intensity = power * on; if (fire) fire.strength = on; };
    },
    water(toy) {
      const { at, long } = toy.stream, water = new THREE.Mesh(new THREE.CylinderGeometry(0.007, 0.005, long, 12), new THREE.MeshBasicMaterial({ color: "#a9c6d6", transparent: true, opacity: 0.55, depthWrite: false }));
      water.position.copy(place(...at)); water.visible = false; scene.add(water);
      return (on) => { water.visible = on > 0.05; water.scale.set(on, 1, on); };
    },
    burner(toy) {
      const { at, size } = toy.ring, ring = new THREE.Mesh(new THREE.TorusGeometry(size, 0.006, 8, 40).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: "#000", transparent: true, blending: THREE.AdditiveBlending, depthWrite: false })), hot = new THREE.Color("#3f8dff");
      ring.position.copy(place(...at)); scene.add(ring);
      return (on) => ring.material.color.copy(hot).multiplyScalar(on * 1.6);
    },
  };
  // A small fire: a few soft flames that never hold still.
  let fires = [];
  function makeFire(at) {
    const picture = document.createElement("canvas"); picture.width = 64; picture.height = 128; const pen = picture.getContext("2d");
    for (let i = 0; i < 16; i++) { // many faint flames, each smaller than the last, so the edge is soft
      const thin = 1 - i / 16, half = 27 * thin, top = 6 + i * 4.6; pen.fillStyle = `rgba(255,${70 + i * 11},${10 + i * 8},.13)`;
      pen.beginPath(); pen.moveTo(32, top); pen.bezierCurveTo(32 + half * 0.35, top + 34, 32 + half * 1.25, 88, 32 + half * 0.7, 120); pen.quadraticCurveTo(32, 128, 32 - half * 0.7, 120); pen.bezierCurveTo(32 - half * 1.25, 88, 32 - half * 0.35, top + 34, 32, top); pen.fill();
    }
    const map = new THREE.CanvasTexture(picture), fire = { strength: 0, tongues: [] };
    for (let i = 0; i < 7; i++) { const tongue = new THREE.Sprite(new THREE.SpriteMaterial({ map, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0 })); tongue.center.set(0.5, 0); tongue.position.copy(at); tongue.position.z += (i - 3) * 0.062; tongue.position.x += (i % 2) * 0.05; tongue.raycast = () => {}; tongue.visible = false; scene.add(tongue); fire.tongues.push(tongue); }
    fires.push(fire); return fire;
  }
  function burn() {
    const t = performance.now() / 1000;
    for (const { strength, tongues } of fires) tongues.forEach((tongue, i) => { const high = 0.2 + 0.09 * Math.sin(t * (7 + i) + i * 2) + 0.05 * Math.sin(t * 13 + i); tongue.visible = strength > 0.02; tongue.scale.set(0.16, high * strength + 0.01, 1); tongue.material.opacity = 0.85 * strength; });
  }

  // ----- TOYS -----
  const dust = makeDust(scene);
  for (const line of TOYS[plan.number]) {
    const toy = { ...line };
    if (SWITCHES[toy.how]) { // it stays the way you leave it, until you touch it again
      const pose = SWITCHES[toy.how](toy), on = toy.word, off = toy.off ?? toy.word;
      toy.box = new THREE.Box3().setFromPoints([place(...toy.from), place(...toy.to)]);
      Object.assign(toy, { open: 0, goal: 0, pose });
      toy.use = () => { toy.goal = toy.goal ? 0 : 1; toy.word = toy.goal ? off : on; moving.add(toy); toy.how === "slide" ? sound.hinge(false) : toy.how === "water" ? sound.steam() : sound.tick(); };
      things.toys.push(toy); continue;
    }
    if (toy.how === "air") { // it only makes a noise
      const noise = { static: () => sound.static(2.6), bell: () => sound.bell(3) }[toy.sound] ?? sound.steam;
      toy.box = new THREE.Box3().setFromPoints([place(...toy.from), place(...toy.to)]); toy.use = noise;
      things.toys.push(toy); continue;
    }
    toy.thing = toy.piece ? named(toy.piece) : toy.pieceId ? pieceNumber(toy.pieceId) : null;
    if (toy.how === "knock") { // you knock. Something knocks back.
      toy.box = new THREE.Box3().setFromPoints([place(...toy.from), place(...toy.to)]);
      toy.use = () => { sound.knock(1, 0); if (Math.random() < 0.6) sound.knock(0.55, 1.1 + Math.random()); };
      things.toys.push(toy); continue;
    }
    if (!toy.thing) { const point = place(...toy.point); let best = null; const seen = new Set(); for (const mesh of parts) { const tags = mesh.geometry.attributes._piece.array, spots = mesh.geometry.attributes.position.array; for (let i = 0; i < tags.length; i++) if (tags[i] > 0 && !seen.has(tags[i]) && Math.hypot(spots[i * 3] - point.x, spots[i * 3 + 1] - point.y, spots[i * 3 + 2] - point.z) < 0.24) { seen.add(tags[i]); const piece = pieceNumber(tags[i]); if (piece.box.containsPoint(point) && (!best || piece.size.lengthSq() < best.size.lengthSq())) best = piece; } } toy.thing = best; }
    if (!toy.thing) continue;
    toy.box = toy.from ? new THREE.Box3().setFromPoints([place(...toy.from), place(...toy.to)]) : toy.thing.box.clone().expandByScalar(0.04);
    toy.use = () => {
      if (toy.how === "steam") { sound.steam(); wobble(toy.thing, "spinX", 2.4); for (let i = 0; i < 3; i++) dust(toy.thing.middle, new THREE.Vector3(1, 0.3, 0), "#c9d4da", 2.2); }
      else if (toy.how === "sway") { sound.touch("metal", 0.5); wobble(toy.thing, "shake", 3.4, new THREE.Vector3(0.7, 0, 0.7)); }
      else { sound.creak(1); wobble(toy.thing, "spin", 3.2); }
    };
    things.toys.push(toy);
  }

  // ----- SHAKE, SWING, SLIDE AND SPIN -----
  const matrix = new THREE.Matrix4(), axis = new THREE.Vector3();
  function wobble(piece, how, lasts, push = null) { const old = [...moving].find((one) => one.piece === piece); moving.add(Object.assign(old ?? { piece }, { how, lasts, time: 0, push })); }
  function moveWobble(one, seconds) {
    one.time += seconds; const left = Math.max(0, 1 - one.time / one.lasts), { piece, how } = one, { size, middle, box } = piece;
    if (how === "slide") matrix.makeTranslation(one.push.x * 0.09 * Math.sin(smooth(one.time / one.lasts) * Math.PI), 0, one.push.z * 0.09 * Math.sin(smooth(one.time / one.lasts) * Math.PI));
    else if (how === "spin") turnAbout(middle, UP, (1 - left ** 2.4) * Math.PI * 4, matrix);
    else if (how === "spinX") turnAbout(middle, axis.set(1, 0, 0), smooth(1 - left) * Math.PI * 2, matrix);
    else { // hanging things swing from the top, standing things rock on their base
      const hangs = box.min.y > plan.heightAt(middle.x, -middle.z) + 1.9, pivot = middle.clone().setY(hangs ? box.max.y : box.min.y), most = Math.min(0.16, 0.03 / Math.max(0.12, size.y)) * (hangs ? 2 : 1);
      turnAbout(pivot, axis.crossVectors(UP, one.push).normalize(), Math.sin(one.time * (hangs ? 3.2 : 26)) * most * left ** (hangs ? 1.2 : 2), matrix);
    }
    if (one.time >= one.lasts) { matrix.identity(); moving.delete(one); }
    piece.pose(matrix);
  }

  // ----- TOUCHING ANYTHING AT ALL -----
  const caster = new THREE.Raycaster(); caster.far = 2.7;
  const canTouch = (part) => { for (let up = part; up; up = up.parent) if (!up.visible || things.extras.has(up)) return false; return part.isMesh && !part.isSkinnedMesh && part.material.depthWrite !== false; };
  things.touch = (ray) => {
    caster.ray.copy(ray);
    const targets = []; scene.traverse((part) => { if (canTouch(part) && part !== loaded.saturn) targets.push(part); });
    const hit = caster.intersectObjects(targets, false)[0];
    if (!hit) return null;
    const { object, face } = hit, skinName = nameOf.get(object.material), tags = object.geometry.attributes._piece;
    const kind = SOUND_OF[skinName] ?? (object.material.metalness > 0.5 ? "metal" : "wood"), push = ray.direction.clone().setY(0).normalize();
    const id = tags ? tags.getX(face.a) : 0, away = face.normal.clone().transformDirection(object.matrixWorld);
    if (away.dot(ray.direction) > 0) away.negate();
    let big = 1;
    const isOpener = id && Object.values(loaded.names).includes(id);
    if (id && !isOpener) {
      const piece = pieceNumber(id), { size } = piece; big = Math.min(1, Math.max(size.x, size.y, size.z) / 1.2);
      const isBook = Math.min(size.x, size.z) < 0.11 && size.y > 0.2 && size.y < 0.46 && Math.max(size.x, size.z) < 0.32;
      wobble(piece, isBook ? "slide" : "shake", isBook ? 0.9 : kind === "glass" || piece.box.min.y > 1.9 ? 3.4 : 0.7, isBook ? push.clone().negate() : push);
    }
    sound.touch(kind, id ? big : 1.4);
    dust(hit.point, away, kind === "water" ? "#9fb4c4" : kind === "metal" ? "#8d6a4c" : "#b7a990", 1);
    return kind;
  };

  things.update = (seconds) => {
    for (const one of moving) {
      if (one.piece?.pose && one.how) { moveWobble(one, seconds); continue; }
      const step = seconds / 0.55; one.open += Math.sign(one.goal - one.open) * Math.min(step, Math.abs(one.goal - one.open)); one.pose(smooth(one.open));
      if (one.open === one.goal) moving.delete(one);
    }
    burn(); dust.update(seconds);
  };
  return things;
}

// ----- A PUFF OF DUST where your hand lands -----
function makeDust(scene) {
  const picture = document.createElement("canvas"); picture.width = picture.height = 64; const pen = picture.getContext("2d"), round = pen.createRadialGradient(32, 32, 0, 32, 32, 32); round.addColorStop(0, "rgba(255,255,255,.8)"); round.addColorStop(1, "rgba(255,255,255,0)"); pen.fillStyle = round; pen.fillRect(0, 0, 64, 64);
  const map = new THREE.CanvasTexture(picture), grains = [];
  for (let i = 0; i < 30; i++) { const one = new THREE.Sprite(new THREE.SpriteMaterial({ map, transparent: true, depthWrite: false, opacity: 0 })); one.visible = false; one.raycast = () => {}; scene.add(one); grains.push({ one, left: 0, speed: new THREE.Vector3() }); }
  let next = 0;
  const puff = (from, away, color, strength) => { for (let i = 0; i < 10; i++) { const grain = grains[next++ % grains.length]; grain.left = grain.lasts = 0.5 + Math.random() * 0.7; grain.strength = strength; grain.one.position.copy(from).addScaledVector(away, 0.02); grain.one.material.color.set(color).multiplyScalar(0.35); grain.speed.copy(away).multiplyScalar(0.25 * strength).add(new THREE.Vector3(Math.random() - 0.5, Math.random() * 0.5, Math.random() - 0.5).multiplyScalar(0.35)); grain.one.visible = true; } };
  puff.update = (seconds) => { for (const grain of grains) { if (grain.left <= 0) continue; grain.left -= seconds; const part = Math.max(0, grain.left / grain.lasts); grain.speed.multiplyScalar(1 - seconds * 2.2); grain.speed.y -= seconds * 0.12; grain.one.position.addScaledVector(grain.speed, seconds); grain.one.scale.setScalar((0.03 + (1 - part) * 0.13) * grain.strength); grain.one.material.opacity = part * 0.4; if (part === 0) grain.one.visible = false; } };
  return puff;
}
