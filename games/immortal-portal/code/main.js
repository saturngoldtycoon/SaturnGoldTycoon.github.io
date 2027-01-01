// =====================================================================
// IMMORTAL PORTAL — start here
// =====================================================================
// This file brings the pieces together and runs the game.
//   settings.js  the numbers you can change
//   journey.js   the endless rooms, the six endings, and saving your place
//   plans.js     what is where in each room
//   room.js      loads a 3D room and its light
//   player.js    walking, looking, sanity, health and stamina
//   screen.js    playing sideways or upright
//   controls.js  thumbs, keyboard and mouse
//   puzzle.js    room 1: the gold, the dial and the scale
//   shadows.js   room 2: the lamp, the shapes and the cloth
//   planets.js   room 3: the moons and the machine
//   house.js     room 4: the television that shows the wrong room
//   market.js    room 5: the checkout that still works
//   station.js   room 6: the pumps, the car and the closed door
//   school.js    room 7: the blackboard, the chalk and the bell
//   photos.js    takes the pictures you find
//   places.js    every place that opens
//   things.js    makes the whole room answer when you touch it
//   riddles.js   the clues in each room
//   pages.js     looking at clues and keeping them
//   thing.js     what is following you
//   pickups.js   the light pill, bandage tin and canteen
//   ring.js      your weapon
//   portal.js    the way out
//   sound.js     noises
//   music.js     which song plays, and when
//   picture.js   puddle mirrors, glow and film grain
import * as THREE from "three";
import { view } from "./screen.js";
import { loadRoom, place, roomLight } from "./room.js";
import { createPlayer } from "./player.js";
import { createControls } from "./controls.js";
import { createThing } from "./thing.js";
import { createRing } from "./ring.js";
import { createPickups } from "./pickups.js";
import { createPortal } from "./portal.js";
import { createSound } from "./sound.js";
import { createPicture } from "./picture.js";
import { PLANS } from "./plans.js";
import { createThings } from "./things.js";
import { createPages } from "./pages.js";
import { writePages } from "./riddles.js";
import { createJourney, levelAt, ENDINGS, DEMO_END, TWISTS, LAST_ROOM } from "./journey.js";
import { DEMO_ROOMS, LEVELS, METERS, MADNESS, SUPPLIES, LIGHT_PILL, CANTEEN } from "./settings.js";

const $ = (id) => document.getElementById(id);
const canvas = $("view"), enter = $("enter");
const showProblem = (error) => { enter.hidden = false; $("levels").hidden = true; $("title").hidden = false; enter.textContent = "It would not load"; const note = document.createElement("p"); note.textContent = String(error?.message ?? error).slice(0, 160); enter.after(note); console.error(error); };
const { isPhone } = view;

const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: "high-performance" });
renderer.toneMapping = THREE.NoToneMapping;
renderer.outputColorSpace = THREE.LinearSRGBColorSpace; // picture.js does the final colors
const camera = new THREE.PerspectiveCamera(70, 1, 0.05, 90);
const sound = createSound(), player = createPlayer(camera);
const pockets = { sanity: LIGHT_PILL.youStartWith, health: 0, stamina: 0 }; // you keep these from room to room
const taught = new Set(); // lessons you have already had
let endThisRoom = () => {};

// Three curved meters, plus one for magic, drawn once.
let arcsDrawn = null;
function drawArcs() {
  if (arcsDrawn) return arcsDrawn;
  const group = $("arcs"), make = (name, values) => { const one = document.createElementNS("http://www.w3.org/2000/svg", name); for (const [key, value] of Object.entries(values)) one.setAttribute(key, value); group.append(one); return one; };
  const at = (degrees, r) => { const a = ((degrees - 90) * Math.PI) / 180; return [92 + Math.cos(a) * r, 92 + Math.sin(a) * r]; }; // 0 is the top, going clockwise
  const curve = (from, to, r) => { const [x1, y1] = at(from, r), [x2, y2] = at(to, r); return `M${x1} ${y1}A${r} ${r} 0 0 ${to > from ? 1 : 0} ${x2} ${y2}`; };
  const arc = (id, from, to, r) => { const d = curve(from, to, r), track = make("path", { class: "track", d }), fill = make("path", { class: "fill", id: "v-" + id, d, pathLength: 100 }); return [track, fill]; };
  const parts = { signs: {} };
  for (const [id, from, to, middle, color] of [["health", 183, 297, 241, "#e8705f"], ["sanity", -57, 57, 0, "#f7d57a"], ["stamina", 177, 63, 119, "#9fd6bd"]]) {
    parts[id] = arc(id, from, to, 62)[1];
    const [x, y] = at(middle, 79);
    parts.signs[id] = make("use", { href: "#i-" + id, x: x - 9, y: y - 9, width: 18, height: 18, class: "sign", stroke: color });
  }
  const magic = arc("magic", -57, 57, 71); parts.magic = magic[1];
  const [x1, y1] = at(-57 + 1.14 * MADNESS.sanityToEscape, 56), [x2, y2] = at(-57 + 1.14 * MADNESS.sanityToEscape, 68); // climb past this to wake up
  const mark = make("path", { d: `M${x1} ${y1}L${x2} ${y2}`, stroke: "#fff", "stroke-width": 3 });
  parts.magicParts = [...magic, mark];
  return (arcsDrawn = parts);
}

// ===== ONE ROOM, from walking in to walking out ======================
async function buildRoom(next, onProgress) {
  endThisRoom();
  const plan = PLANS[next.number], twists = next.twists.map((name) => TWISTS[name]), page = new AbortController(), signal = page.signal;
  await document.fonts.load("700 104px TitleLetters").catch(() => {}); // painted numbers use it
  const loaded = await loadRoom(renderer, onProgress, plan);
  const scene = new THREE.Scene();
  scene.background = loaded.space;
  scene.backgroundIntensity = 0.9;
  scene.environment = loaded.environment;
  scene.add(loaded.room);
  // The deeper you go, the more the rooms go wrong. (journey.js)
  const isMirror = twists.some((twist) => twist.isMirror), roomIsDim = twists.find((twist) => twist.light)?.light ?? 1;
  if (twists.some((twist) => twist.isFoggy)) scene.fog = new THREE.FogExp2("#07090b", plan.fog);
  loaded.saturn.material.fog = false;
  player.enter(plan);

  const puzzle = plan.createPuzzle(scene, loaded, player, sound, (words, seconds) => say(words, seconds), plan);
  const thing = createThing(scene, loaded, player, sound, plan);
  const ring = createRing(scene, camera, loaded, player, thing, sound);
  const portal = await createPortal(scene, plan);
  const picture = createPicture(renderer, scene, camera);
  picture.hasPuddles = plan.hasFloorMap;
  picture.values.tint.value.set(...(twists.find((twist) => twist.tint)?.tint ?? [1, 1, 1])); picture.values.isMirror.value = isMirror ? 1 : 0;
  picture.hideFromMirror.push(ring.holder);
  if (loaded.room.userData.floor) picture.hideFromMirror.push(loaded.room.userData.floor);
  picture.resize();
  addEventListener("viewchange", picture.resize, { signal });

  // A soft glint from the working lamps, so metal shines as you move.
  const lampLights = plan.lamps.map(([x, forward, height, color]) => {
    const lamp = new THREE.PointLight(color, 1.5, 7, 1.8);
    lamp.position.copy(place(x, forward, height)); scene.add(lamp);
    return lamp;
  });

  // ----- SUPPLIES: hidden around the room. You keep them until you need them -----
  let things = null; // everything you can open or touch (made when the level starts)
  const later = []; // things that happen a moment from now: [seconds, what]
  const after = (seconds, what) => later.push([seconds, what]);
  const pages = createPages(signal, () => { if (state === "reading") state = "playing"; }, isMirror);
  function readPage(number) { state = "reading"; document.exitPointerLock?.(); puzzle.closePanel?.(); sound.page(); pages.find(number); }
  const lens = { left: 0, usual: 0 }; // looking through a telescope
  const pickups = await createPickups(scene, camera, loaded);
  // Open a hiding place, then see what is inside.
  function search(it) {
    if (it.isSearched && it.kind !== "telescope") return things.swing(it, it.goal ? 0 : 1); // shut it, or open it again
    const isFirstTime = !it.isSearched;
    it.isSearched = true;
    if (it.kind === "telescope") { lens.left = 6; $("lens").hidden = false; sound.tick(); if (portal.isOpen) return after(5, () => finish("far")); if (isFirstTime) after(5.6, () => showInside(it)); return; }
    things.swing(it); puzzle.onNoise(0.2);
    after(0.5, () => showInside(it));
  }
  function showInside(it) {
    const words = [], hadSomething = it.holds.length || it.page !== null;
    for (const meter of it.holds) {
      pickups.show(meter, it.box.getCenter(new THREE.Vector3()).setY(it.box.max.y - 0.1));
      pockets[meter]++;
      words.push(SUPPLIES[meter].name);
    }
    it.holds.length = 0;
    if (words.length) { sound.supply(); say(`Found ${words.join(" and ")}. It is by the Ring if you need it.`, 5); }
    if (it.page !== null) { const number = it.page; it.page = null; after(words.length ? 2.6 : 0.15, () => readPage(number)); }
    if (!hadSomething && it.kind !== "telescope") say(["Empty.", "Nothing but dust.", "Somebody got here first.", "Nothing in here."][Math.floor(Math.random() * 4)], 2.5);
  }
  function useSupply(meter) {
    if (state !== "playing" || !pockets[meter]) return;
    if (player[meter] >= 100 && meter === "health") return say("You don't need that yet.", 2.5);
    pockets[meter]--;
    player.change(meter, SUPPLIES[meter].gives);
    if (meter === "sanity") { player.litFor = LIGHT_PILL.lasts; say("Light fills you. Nothing can touch your mind for a while.", 5); }
    if (meter === "stamina") { player.freshFor = CANTEEN.lasts; say("You feel tireless for a while.", 4); }
    sound.supply();
  }

  // ----- THE THEATER: curtains come down as your mind goes -----
  const curtains = plan.curtains.map(([x, forward, width, turn]) => {
    const cloth = new THREE.PlaneGeometry(width, 4.5, Math.round(width * 14), 1), points = cloth.attributes.position, uv = cloth.attributes.uv;
    for (let i = 0; i < points.count; i++) { points.setZ(i, Math.sin(points.getX(i) * 11) * 0.075 + Math.sin(points.getX(i) * 4.3) * 0.05); uv.setXY(i, points.getX(i) * 0.9, points.getY(i) * 0.9); }
    // Folds: dark in the creases, brighter near the floor, like footlights.
    const shade = new Float32Array(points.count * 3);
    for (let i = 0; i < points.count; i++) shade.fill((0.12 + 0.88 * Math.max(0, points.getZ(i) / 0.125 * 0.5 + 0.5) ** 1.8) * (points.getY(i) < 0 ? 1 : 0.3), i * 3, i * 3 + 3);
    cloth.setAttribute("color", new THREE.BufferAttribute(shade, 3));
    const curtain = new THREE.Mesh(cloth, loaded.velvet);
    curtain.position.copy(place(x, forward, 7 + plan.heightAt(x, forward))); curtain.rotation.y = (turn * Math.PI) / 180; curtain.visible = false;
    scene.add(curtain);
    return curtain;
  });

  // ----- WHAT IS HAPPENING NOW -----
  let state = "title", isOver = false, clock = 0, isMad = false, isSafeInLight = false, hurt = 0, flicker = 0, nextDemon = 0, lastStep = 0, target = null, whiteOut = 0, fadeIn = 0, emptySpoke = false, hasWarned = false;
  const hint = $("hint");
  let hintTimer = 0;
  const say = (words, seconds = 5) => { hint.textContent = words; hint.style.opacity = 1; hintLeft = seconds; clearTimeout(hintTimer); hintTimer = setTimeout(() => { hint.style.opacity = 0; }, seconds * 1000); };

  // Teach each thing once, at the moment you meet it. Lessons wait their turn.
  const lessons = [];
  const noticing = new THREE.Vector3();
  let noticedFor = 0, lastClue = null, hintLeft = 0, stuckFor = 0, lastProgress = "", madeAMistake = false, level = LEVELS.simple;
  function teach(name, words, seconds = 5, isOld = null) { if (!taught.has(name)) { taught.add(name); lessons.push([words, seconds, isOld]); } }
  function guide(seconds) {
    hintLeft -= seconds;
    if (hintLeft <= -0.8 && lessons.length) {
      const [words, howLong, isOld] = lessons.shift();
      if (!isOld?.()) say(words, howLong); // skip advice you no longer need
    }
    // Look at a clue for a moment and you notice something about it.
    if (level.noticesClues && hintLeft < -0.5) {
      let near = null;
      for (const clue of puzzle.clues ?? []) {
        if (taught.has(clue.name) || clue.isOld?.()) continue;
        noticing.copy(clue.at).sub(camera.position); const far = noticing.length();
        camera.getWorldDirection(lookingAt.direction);
        if (far < (clue.within ?? 3.4) && noticing.normalize().dot(lookingAt.direction) > (clue.aim ?? 0.93)) { near = clue; break; }
      }
      noticedFor = near && near === lastClue ? noticedFor + seconds : 0; lastClue = near;
      if (near && noticedFor > 0.7) { taught.add(near.name); say(near.words, near.seconds ?? 6); }
    }
    if (target?.kind === "opener") teach("crate", "Open everything. Some places are empty.");
    if (player.carrying.length) teach("heavy", "Hauling things wears you out. Rest when you need to.");
    if (level.explains && puzzle.pull?.()) teach("pile", "The two sides have to match.", 5);
    if (thing.awake && thing.isSeen) teach("it", level.watchedSpeed ? "It slows down when you watch it. It does not stop." : "It only moves when you look away.");
    if (thing.danger && thing.distance < 5) teach("close", "It is close. Look for it, and fire the Ring.");
    if (player.stamina < 30) teach("tired", "You are worn out. Rest gets you halfway back. A canteen does the rest.");
    if (player.sanity < 55 && !isMad) teach("slipping", "Your mind is slipping. Lamps bring it back. A light pill keeps it safe.");
    if (player.health < 60) teach("hurt", pockets.health ? "You are hurt. Use a bandage." : "You are hurt. Search for bandages.");
    // Simple speaks up when nothing has changed for a while.
    const progress = puzzle.progress();
    stuckFor = progress === lastProgress && !isMad ? stuckFor + seconds : 0;
    lastProgress = progress;
    if (level.speaksUpWhenStuck && stuckFor > level.speaksUpWhenStuck && hintLeft < -3) { stuckFor = 0; say(nextHint(), 9); }
  }

  function useIt() {
    if (state === "reading") return pages.close();
    if (state === "playing" && thing.isHolding) return thing.push();
    if (state !== "playing") return;
    if (!target) { aimWithEyes(); return touchIt(); }
    if (target.kind === "piece") puzzle.take(target.item);
    else doIt(target);
    target = null;
  }
  const aimWithEyes = () => { lookingAt.origin.copy(camera.position); camera.getWorldDirection(lookingAt.direction); };
  function doIt({ kind, item }) { kind === "opener" ? search(item) : item.use(); }
  let lastTouch = 0;
  function touchIt() { // nothing special there, so just touch it
    if (clock - lastTouch < 0.18 || lens.left > 0) return;
    lastTouch = clock;
    if (things.touch(lookingAt)) puzzle.onNoise(0.08);
  }
  // A quick tap on the screen touches whatever is under your finger.
  const spotOnScreen = new THREE.Vector2(), caster = new THREE.Raycaster();
  function tap([x, y]) {
    if (state !== "playing" || !things) return;
    if (lens.left > 0) { lens.left = Math.min(lens.left, 0.3); return; }
    if (thing.isHolding) return thing.push();
    spotOnScreen.set(((x / view.width) * 2 - 1) * (isMirror ? -1 : 1), 1 - (y / view.height) * 2); caster.setFromCamera(spotOnScreen, camera); lookingAt.copy(caster.ray);
    const special = player.carrying.length ? null : specialThing();
    special ? doIt(special) : touchIt();
  }
  const putDown = () => { if (state === "playing" && !thing.isHolding) puzzle.putDown(camera); };
  const fire = () => {
    if (state !== "playing") return;
    if (ring.fire(isMad) === "hit") flicker = 1.2;
  };
  const face = new THREE.Vector3();
  const input = createControls(canvas, (across, down) => { if (state === "playing" && !thing.faceInYourFace(face)) player.look(isMirror ? -across : across, down); }, useIt, putDown, fire, tap, signal);

  const lookingAt = new THREE.Ray(), touched = new THREE.Vector3();
  function whatYouSee() {
    const piece = puzzle.pieceYouSee(camera);
    if (piece) return { kind: "piece", item: piece, word: "Take " + puzzle.nameOf(piece) };
    if (player.carrying.length) return null;
    const other = puzzle.otherThing?.(camera);
    if (other) return { kind: "other", item: other, word: other.word };
    aimWithEyes();
    return specialThing();
  }
  // Whatever opens, spins or can be read along the line you are looking.
  function specialThing() {
    let best = null, nearest = 9;
    const check = (kind, item, word, box, reach = 2.3) => { if (lookingAt.intersectBox(box, touched) && touched.distanceTo(camera.position) < Math.min(nearest, reach)) { nearest = touched.distanceTo(camera.position); best = { kind, item, word }; } };
    for (const it of things.openers) check("opener", it, it.kind === "telescope" && portal.isOpen ? "Go there" : it.goal ? it.shut : it.word, it.box, it.reach);
    for (const toy of things.toys) check("toy", toy, toy.word, toy.box, toy.reach);
    for (const handle of puzzle.handles ?? []) if (handle.word) check("toy", handle, handle.word, handle.box, handle.reach);
    return best;
  }

  // ----- HELP: the game waits while this is open -----
  // Hints start small and get bigger. The last ones give a piece away.
  const hintsGiven = {};
  function nextHint() {
    const stage = puzzle.stage(), list = puzzle.hints(), number = hintsGiven[stage] ?? 0;
    hintsGiven[stage] = number + 1;
    return list[Math.min(number, list.length - 1)];
  }
  const openHelp = () => { if (state !== "playing") return; puzzle.closePanel?.(); state = "waiting"; document.exitPointerLock?.(); $("hintNow").hidden = true; $("showHint").textContent = "Give me a hint" + (level.hintCosts ? ` (costs ${level.hintCosts} sanity)` : ""); $("help").hidden = false; };
  const closeHelp = () => { if (state !== "waiting") return; $("help").hidden = true; state = "playing"; };
  $("helpButton").addEventListener("click", openHelp, { signal });
  $("pagesButton").addEventListener("click", () => { if (state === "playing") { state = "reading"; document.exitPointerLock?.(); puzzle.closePanel?.(); sound.page(); pages.open(); } }, { signal });
  $("closeHelp").addEventListener("click", closeHelp, { signal });
  $("showHint").addEventListener("click", () => { if (level.hintCosts) player.sanity = Math.max(1, player.sanity - level.hintCosts); $("hintNow").textContent = nextHint(); $("hintNow").hidden = false; $("showHint").textContent = "A bigger hint"; if (level.hintCosts) $("showHint").textContent += ` (costs ${level.hintCosts} sanity)`; }, { signal });
  for (const meter of Object.keys(SUPPLIES)) $("use-" + meter).addEventListener("click", () => useSupply(meter), { signal });
  addEventListener("keydown", (e) => {
    if (e.code === "KeyR" || (e.code === "Escape" && state === "reading")) state === "reading" ? pages.close() : $("pagesButton").hidden || $("pagesButton").click();
    if (e.code === "KeyH") state === "waiting" ? closeHelp() : openHelp();
    const meter = { Digit1: "sanity", Digit2: "health", Digit3: "stamina" }[e.code];
    if (meter) useSupply(meter);
  }, { signal });

  // One of the six endings (journey.js).
  function finish(id) {
    state = "over";
    document.exitPointerLock?.();
    const { depth } = level; if (!visit) journey.end(id);
    const { name, note } = id === "demo" ? DEMO_END : ENDINGS[id];
    $("endingWords").textContent = name;
    $("endingNote").textContent = id === "demo" ? note : `${note} You reached Room ${depth}.`;
    $("ending").hidden = false; $("playing").hidden = true;
    $("again").textContent = visit ? "Back to the title" : !journey.run ? "Begin again" : journey.run.depth === depth ? "Try this room again" : `Go back to Room ${journey.run.depth}`;
  }
  function leave() { // through the portal
    if (level.depth === LAST_ROOM) return finish("immortal");
    if (plan.number === 1 && player.carrying.length) return finish("rich");
    if (DEMO_ROOMS && level.depth === DEMO_ROOMS.length) return finish("demo");
    state = "over"; if (visit) return showTitle(); // just looking
    journey.goDeeper(); walkIn();
  }

  // ----- START PLAYING -----
  function begin(chosenLevel) {
    level = chosenLevel; room.wasUsed = true;
    puzzle.begin(level); thing.begin(level);
    thing.awake = twists.some((twist) => twist.isAwake);
    puzzle.onStay = () => finish("home");
    puzzle.onNoise = (loudness) => thing.hearNoise(loudness);
    things = createThings(scene, loaded, plan, sound, puzzle.frames);
    puzzle.things = things;
    things.extras.add(thing.body).add(ring.holder);
    // Hide the clues and the supplies somewhere new each time.
    const mix = (list) => { const copy = [...list]; for (let i = copy.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [copy[i], copy[j]] = [copy[j], copy[i]]; } return copy; };
    const clues = writePages(plan.number, puzzle, level), first = things.openers[plan.firstClue];
    // The first clue is always in the same place. The rest move around.
    const spots = [first, ...mix(things.openers.filter((it) => it !== first))], clueSpots = spots.slice(0, clues.length);
    clueSpots.forEach((it, i) => { it.page = i; });
    // Some places are always left with nothing in them. Small rooms get two supplies to a place.
    const free = mix(spots.slice(clues.length).filter((it) => !it.onlyPages));
    if (free.length < 3) free.push(...mix(clueSpots.filter((it) => !it.onlyPages)));
    const perPlace = free.length >= level.supplies.length + 4 ? 1 : 2;
    mix(level.supplies).forEach((meter, i) => free[Math.floor(i / perPlace) % free.length].holds.push(meter));
    // The bottom of a note points to where the next note is.
    const facing = (words) => (isMirror ? words?.replace(/\b(left|right)(?= side)/g, (side) => (side === "left" ? "right" : "left")) : words); // left is right in a backwards room
    const nextNote = (i) => clues.findIndex((clue, j) => j > i && clue.text);
    puzzle.hasReadNote = () => pages.found.includes(pages.all[0]);
    pages.begin(clues.map((clue, i) => ({ ...clue, text: facing(clue.text), next: clue.text && nextNote(i) > 0 ? facing(clueSpots[nextNote(i)].where) : null })));
    sound.start();
    $("playing").hidden = false; state = "playing"; fadeIn = 0;
    shown = "";
    if (taught.has("walk")) say(`Room ${level.depth}`, 3);
    else { taught.add("walk"); say(isPhone ? "Left thumb walks. Right thumb looks. Tap the Ring to fire." : "WASD to walk, Shift to run. Mouse to look. E takes or pushes, Q puts down, click fires the Ring.", 5); }
    if (isPhone) teach("run", "Push your left thumb further to run.", 4);
    if (level.explains) teach("goal" + plan.number, ["The portal is asleep. Something in this room wakes it.", "The show is waiting to start.", "The machine stopped at the wrong moment.", "This was somebody's home. Something in it is out of place.", "Nobody has shopped here for a long time. One checkout is still on.", "The road ends here. So did that car, by the look of it.", "Everybody left in a hurry. Nobody finished what was on the blackboard."][plan.number - 1], 6);
    teach("touch", isPhone ? "Tap anything to touch it. Some things open." : "Press E on anything to touch it. Some things open.", 5);
    teach("help", "Stuck? The ? in the corner has hints.", 4);
  }

  // ----- THE TELESCOPE: your eye goes to the glass for a few seconds -----
  function lookThroughLens(seconds) {
    const isLooking = lens.left > 0;
    if (isLooking !== !!lens.usual) { // going in, or coming back out
      if (isLooking) { lens.usual = camera.fov; camera.fov = 52; } else { camera.fov = lens.usual; lens.usual = 0; }
      camera.updateProjectionMatrix(); ring.holder.visible = !isLooking; $("lens").hidden = !isLooking;
    }
    if (!isLooking) return;
    lens.left -= seconds; if (thing.isHolding) lens.left = 0;
    camera.position.set(0, 15, -16); // out through the open slot, past the roof
    camera.up.set(0, 1, 0); const drift = clock * 0.5;
    lens.aim ??= new THREE.Vector3(); loaded.saturn.getWorldPosition(lens.aim); lens.aim.x += Math.sin(drift) * 3.5; lens.aim.y += Math.cos(drift * 0.8) * 2.5; camera.lookAt(lens.aim);
  }

  // ----- EVERY FRAME -----
  function moment(seconds) {
    clock += seconds;
    things?.update(seconds);
    if (state === "playing") {
      for (const one of [...later]) { one[0] -= seconds; if (one[0] <= 0) { later.splice(later.indexOf(one), 1); one[1](); } }
      const { x: stickX, y, run } = input.read(), x = isMirror ? -stickX : stickX; // in a backwards room, so are you
      const isCaught = thing.faceInYourFace(face);
      if (isCaught) puzzle.closePanel?.();
      if (isCaught) { // your head turns to what has you
        const across = face.x - player.position.x, away = face.z - player.position.z;
        let turn = Math.atan2(-across, -away) - player.turn; turn = Math.atan2(Math.sin(turn), Math.cos(turn));
        player.turn += turn * Math.min(1, seconds * 9);
        player.tilt += (Math.atan2(face.y - camera.position.y, Math.hypot(across, away)) - player.tilt) * Math.min(1, seconds * 9);
        if (player.carrying.length) puzzle.dropIt();
      }
      player.update(seconds, isCaught ? 0 : x, isCaught ? 0 : y, run, puzzle.floorHeight());
      puzzle.leanIn?.(camera, seconds, thing.isHolding); lookThroughLens(seconds);
      if (player.carrying.length && player.stamina <= 0) { puzzle.dropIt(); say("Too heavy. Catch your breath.", 3); }
      if (player.walked - lastStep > 0.78) { lastStep = player.walked; sound.step(plan.isWet(player.position.x, -player.position.z)); }
      player.change("sanity", -METERS.sanityLostPerSecond * seconds);

      // The working lamps steady you.
      const isInLight = plan.lamps.some(([x, forward, , , reach]) => Math.hypot(player.position.x - x, -player.position.z - forward) < reach) || puzzle.isLit?.(player.position.x, -player.position.z);
      isSafeInLight = isInLight || player.litFor > 0; // a light pill counts too
      if (isInLight && (isMad || player.sanity > 0) && player.sanity < 100) {
        player.change("sanity", (isMad ? MADNESS.sanityFromLight : METERS.sanityFromLight) * seconds);
      }

      puzzle.update(seconds,
        () => {
          flicker = 2.4; sound.wrong();
          if (!madeAMistake) { madeAMistake = true; return; } // the first mistake only teaches
          player.change("sanity", -METERS.sanityLostWrongWeight); thing.awake = true;
        },
        () => { portal.isOpen = true; player.areas.push(plan.opens); flicker = 3; sound.open(); thing.goHome(25); }, camera, thing);
      const event = thing.update(seconds, camera, clock);
      if (event === "hit") { hurt = 1; flicker = 1.6; sound.hit(); }
      if (event === "grab") { hurt = 0.5; flicker = 0.5; say("Push it off!", 2.5); taught.add("close"); teach("push", "Pushing takes stamina. The Ring works too."); }
      if (thing.isHolding) hurt = Math.max(hurt, 0.09 + 0.06 * Math.sin(clock * 8));
      puzzle.holdIt(camera);

      // The lamps call to you when your mind is slipping.
      const isCalling = player.sanity < METERS.sanityWarning;
      for (const lamp of lampLights) lamp.intensity = isCalling ? 5 + Math.sin(clock * 4) * 3.5 : 1.5;
      if (isCalling && !isMad && !hasWarned) { hasWarned = true; say("Your mind is going. Get under a lamp.", 5); }
      if (player.sanity > 60) hasWarned = false;

      // Forgot about your sanity? A pill in your pocket burns by itself.
      if (!isMad && player.sanity <= 0 && pockets.sanity) {
        pockets.sanity--; player.sanity = LIGHT_PILL.savesYouTo; player.litFor = 5; flicker = 1; sound.supply();
        say(pockets.sanity ? "A light pill burned up to save you." : "Your last light pill burned up to save you. Next time, nothing will.", 7);
      }
      // Losing your mind, and getting it back
      if (!isMad && player.sanity <= 0) { isMad = true; player.magic = 100; nextDemon = 1.5; emptySpoke = false; sound.madness();
        say("Your mind is gone. The Ring is magic now.", 4.5);
        setTimeout(() => { if (isMad && state === "playing") say("Only light can bring you back. Get under a lamp and stay alive.", 6); }, 5000);
      }
      if (isMad) {
        nextDemon -= seconds;
        if (player.magic < MADNESS.magicPerShot && !emptySpoke) { emptySpoke = true; say("No magic left. Get to the light.", 6); }
        if (nextDemon <= 0 && thing.demons.length < MADNESS.mostDemons) { thing.addDemon(); nextDemon = MADNESS.secondsBetweenDemons; }
        if (player.sanity >= MADNESS.sanityToEscape) { isMad = false; thing.removeAllDemons(); say("You are back.", 3); }
      }
      if (player.health <= 0) finish(isMad ? "lost" : "gone");
      if (portal.isOpen && plan.leaveAt(player.position.x, -player.position.z)) { state = "leaving"; sound.ring(); }

      target = whatYouSee();
      guide(seconds);
      showWhatYouHave(seconds);
    }
    if (state === "leaving") { whiteOut += seconds * 0.7; if (whiteOut >= 1.1) leave(); }
    if (state === "title") { player.turn = Math.sin(clock * 0.1) * 0.12; player.update(0, 0, 0, false, 0); }

    pickups.update(seconds);
    ring.update(seconds, isMad, clock);
    if (isMirror) { const { position, rotation, scale } = ring.holder; position.x *= -1; rotation.y *= -1; rotation.z *= -1; scale.x *= -1; } // the Ring stays by your right thumb
    portal.update(seconds, clock);

    // Lights: a small tremble, and a hard flicker when something goes wrong
    flicker = Math.max(0, flicker - seconds);
    roomLight.value = (0.97 + Math.sin(clock * 47) * 0.012) * (flicker > 0 ? 0.25 + 0.75 * Math.round(Math.random() * 0.8) : 1) * roomIsDim + portal.amount * 0.25;
    const slip = Math.max(0, 1 - player.sanity / 50);
    for (const curtain of curtains) { const height = 7 - Math.min(1, slip * 1.6) * 4.75; curtain.position.y += (height - curtain.position.y) * Math.min(1, seconds * 0.8); curtain.visible = curtain.position.y < 6.6; }
    hurt = Math.max(0, hurt - seconds * 1.1);
    fadeIn = Math.min(1, fadeIn + seconds * 0.7);
    const show = picture.values;
    show.slip.value += (slip - show.slip.value) * Math.min(1, seconds * 2);
    show.mad.value += ((isMad ? 1 : 0) - show.mad.value) * Math.min(1, seconds * 1.5);
    show.hurt.value = hurt; show.burst.value = Math.sin(Math.min(1, ring.burst) * Math.PI) * 0.8; show.white.value = Math.min(1, whiteOut); show.fadeIn.value = state === "title" ? 1 : fadeIn;
    // Tell the music what is happening, so it can pick the song that fits.
    sound.playMusicFor(seconds, {
      portalIsOpen: portal.isOpen, isHeld: thing.isHolding, danger: thing.danger?.strength ?? 0,
      isMad, isInLight: isSafeInLight, sanity: player.sanity,
    });
  }

  // ----- THE METERS: one circle around the Ring -----
  const arcs = drawArcs();
  let shown = "", restless = 3, lastTotal = 0;
  function showWhatYouHave(seconds = 0) {
    for (const meter of ["sanity", "health", "stamina", "magic"]) { arcs[meter].style.strokeDashoffset = 100 - player[meter]; arcs[meter].style.opacity = player[meter] < 0.5 ? 0 : 1; }
    for (const [meter, sign] of Object.entries(arcs.signs)) sign.classList.toggle("low", player[meter] < 30);
    // It fades back when nothing is changing, and wakes up when something is.
    const total = Math.round(player.sanity / 3) + Math.round(player.health) * 1000 + Math.round(player.stamina / 2) * 1e6;
    restless = total !== lastTotal || isMad || thing.isHolding || player.health < 45 || player.sanity < 40 ? 2.5 : restless - seconds; lastTotal = total;
    $("vitals").classList.toggle("busy", restless > 0);
    // The edge of the screen darkens on the side it is coming from.
    const from = thing.danger;
    const side = from ? from.side * (isMirror ? -1 : 1) : 0;
    $("dangerLeft").style.opacity = from ? Math.max(0, -side) * from.strength : 0;
    $("dangerRight").style.opacity = from ? Math.max(0, side) * from.strength : 0;
    $("dangerBehind").style.opacity = from ? from.behind * from.strength : 0;
    const held = player.carrying[0], putWord = held ? puzzle.whereWouldItGo(camera).word : "";
    arcs.sanity.parentNode.classList.toggle("glow", player.litFor > 0); arcs.stamina.classList.toggle("glow", player.freshFor > 0);
    const needs = { sanity: player.sanity < 45, health: player.health < 50, stamina: player.stamina < 22 };
    const now = [isMad, thing.isHolding, target?.word, held && puzzle.nameOf(held), putWord, ...Object.values(pockets), ...Object.values(needs)].join();
    if (now === shown) return;
    shown = now;
    $("arcs").classList.toggle("mad", isMad); arcs.magicParts.forEach((part) => { part.style.display = isMad ? "" : "none"; });
    for (const meter of Object.keys(SUPPLIES)) { const button = $("use-" + meter); button.hidden = !pockets[meter]; button.lastElementChild.textContent = pockets[meter] > 1 ? pockets[meter] : ""; button.lastElementChild.hidden = pockets[meter] < 2; button.classList.toggle("need", needs[meter]); }
    $("dot").classList.toggle("near", !!target);
    $("use").hidden = !target && !thing.isHolding; $("use").classList.toggle("shove", thing.isHolding);
    $("drop").hidden = !held || thing.isHolding;
    // Under the dot: what your hands would do right now, and what is in them.
    const label = $("label"); label.textContent = thing.isHolding ? "" : target?.word ?? (putWord === "Put down" ? "" : putWord);
    if (held && !thing.isHolding) { const small = document.createElement("small"); small.textContent = puzzle.nameOf(held); label.append(small); }
  }

  let before = performance.now();
  function frame(now) {
    if (isOver) return;
    const seconds = Math.min(0.05, (now - before) / 1000);
    picture.watchSpeed((now - before) / 1000);
    before = now;
    moment(seconds);
    if (state !== "over") { puzzle.beforeDraw?.(renderer, seconds); picture.draw(clock); }
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);

  // Clean up, so the next room has the whole phone to itself.
  endThisRoom = () => {
    isOver = true; page.abort(); puzzle.throwAway?.(); picture.throwAway(); clearTimeout(hintTimer); hint.style.opacity = 0;
    for (const skin of Object.values(loaded.surfaces)) for (const drawing of Object.values(skin)) if (drawing?.isTexture) drawing.dispose();
    loaded.glossy.dispose(); loaded.space.dispose();
    const cleanUp = (part) => { part.geometry?.dispose(); for (const skin of [part.material].flat()) if (skin) { const drawings = [...Object.values(skin), ...Object.values(skin.uniforms ?? {}).map((one) => one?.value)]; for (const drawing of drawings) if (drawing?.isTexture) drawing.dispose(); skin.dispose(); } };
    scene.traverse(cleanUp); camera.traverse(cleanUp); camera.clear();
    endThisRoom = () => {};
  };

  // For testing from the browser's console.
  window.game = { next, journey, twists, renderer, finish, music: sound.music, plan, begin, nextHint, player, puzzle, thing, ring, portal, moment, picture, camera, useIt, putDown, fire, useSupply, pockets, pages, tap, search, get things() { return things; }, openHelp, closeHelp, get state() { return state; }, get isMad() { return isMad; }, get clock() { return clock; } };
  return { begin, key: JSON.stringify(next) };
}

// ===== FROM ROOM TO ROOM =============================================
const journey = createJourney();
for (const name of journey.taught) taught.add(name);
let room = null; // the room that is loaded right now
const { hash } = location, testRoom = /^#room([1-7])([a-z-]*)$/.exec(hash); // for testing: #room3 or #room3-red-thick
let visit = null; // looking at one room from the title page: { number, level }. Your journey stays as it was.
const roomAhead = () => {
  if (visit) return { depth: visit.number, number: visit.number, twists: [] };
  const next = journey.run ? journey.room : { depth: 1, number: DEMO_ROOMS?.[0] ?? 1, twists: [] };
  return testRoom ? { ...next, number: Number(testRoom[1]), twists: testRoom[2].split("-").filter(Boolean) } : next;
};
const isLoaded = (next) => room && !room.wasUsed && room.key === JSON.stringify(next);
async function load(next, onProgress) { if (!isLoaded(next)) room = await buildRoom(next, onProgress); }

// Walk through a door. The name of the room shows while it loads.
async function walkIn() {
  const next = roomAhead(), door = $("door");
  $("title").hidden = $("ending").hidden = $("playing").hidden = true;
  $("doorNumber").textContent = "Room " + next.depth; $("doorName").textContent = PLANS[next.number].name;
  $("doorTwists").textContent = next.twists.map((name) => TWISTS[name].says).join(" ");
  door.hidden = false; $("doorBar").style.width = "0";
  const shownAt = performance.now();
  try { await load(next, (amount) => { $("doorBar").style.width = amount * 100 + "%"; }); } catch (error) { door.hidden = true; return showProblem(error); }
  await new Promise((done) => setTimeout(done, Math.max(0, 1600 - (performance.now() - shownAt)))); // long enough to read
  if (!visit) journey.arrive(pockets, taught);
  door.hidden = true;
  room.begin(visit ? levelAt(visit.level, visit.number) : journey.level);
}

function setOff(level) { // a brand new journey
  sound.start();
  Object.assign(pockets, { sanity: LIGHT_PILL.youStartWith, health: 0, stamina: 0 }); player.wakeUp();
  if (visit) visit.level = level; else journey.start(level, pockets);
  walkIn();
}
function carryOn() { // back to the last door you came through
  sound.start();
  Object.assign(pockets, journey.run.pockets); pockets.sanity = Math.max(1, pockets.sanity); player.wakeUp(); // never without a light pill
  walkIn();
}

// ===== THE TITLE PAGE ================================================
function showTitle() {
  visit = null; $("places").hidden = true; $("visitButton").hidden = !!DEMO_ROOMS;
  const { run, best, endings } = journey;
  for (const id of ["ending", "playing", "door"]) $(id).hidden = true;
  $("title").hidden = false; enter.hidden = true; $("levels").hidden = false;
  $("carryOn").hidden = $("newJourney").hidden = !run; $("choose").hidden = !!run;
  if (run) $("carryOn").textContent = `Continue: Room ${run.depth}`;
  $("record").textContent = DEMO_ROOMS ? "The demo: three rooms." : best > 1 || endings.length ? `Deepest: Room ${best}. Endings: ${endings.length} of 6${endings.length ? ` (${endings.map((id) => ENDINGS[id].name).join(", ")})` : ""}.` : "";
}
$("carryOn").addEventListener("click", carryOn);
$("newJourney").addEventListener("click", () => { $("choose").hidden = false; $("newJourney").hidden = true; });
for (const button of $("choose").querySelectorAll("[data-level]")) button.addEventListener("click", () => setOff(button.dataset.level));
// Visit a room: pick a place, then pick a level.
for (const { number, name } of Object.values(PLANS)) { const button = document.createElement("button"); button.className = "plain"; button.textContent = name; button.addEventListener("click", () => { visit = { number }; $("places").hidden = true; $("choose").hidden = false; }); $("places").append(button); }
$("visitButton").addEventListener("click", () => { $("places").hidden = false; for (const id of ["visitButton", "choose", "carryOn", "newJourney"]) $(id).hidden = true; $("record").textContent = ""; });
$("again").addEventListener("click", () => (visit ? showTitle() : journey.run ? carryOn() : location.reload()));

enter.disabled = true;
load(roomAhead(), (amount) => { enter.textContent = "Loading " + Math.round(amount * 100) + "%"; }).then(showTitle).catch(showProblem);
