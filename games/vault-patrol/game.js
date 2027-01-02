// =====================================================================
// PUP QUOIN — three pups rob a vault, and each one moves on his own
// =====================================================================
// Tap a pup to be him. Touch a place and he runs there. Tap him again and he does his move:
//   Cody    the leaper.  He leaps over robots, and off bouncy beds up through the ceiling
//   Dusty   the charger. He charges through cracked walls, and knocks robots out cold
//   Harry   the zoomer.  He zooms past robots, and through gates that snap shut
// Nobody can do it alone.
// When a robot gets one of them, it turns into a cage around him until another pup breaks him out,
// and it takes a photo. Somebody has to eat it: nobody leaves while there's evidence.
// Every treat you get is one more lock off the vault door. When it opens, everybody gets out through it.
//   plan.js   makes the building, and can always solve it
//   art.js    draws it
// Levels, points, endings and buttons are in ../kit/kit.js.
import { begin, say, sound, mix, clamp, oneOf, between, $ } from "../kit/kit.js";
import { WIDE, HOME, PUPS, colOf, floorOf, makePlan, solve, walkFrom, heldDoors, isOpen, lessonAt } from "./plan.js";
import * as art from "./art.js";

// ----- NUMBERS YOU CAN CHANGE -----
// For Cody, Dusty and Harry, in that order:
const WALK = [3.5, 3.1, 4.4]; // rooms in a second
const POWER = [5.6, 8, 12]; // and while he leaps, charges or zooms
const REACH = [2, 3, 6]; // how many rooms his move takes him
const REST_SECONDS = 0.7; // before he can do it again
const CLIMB = 2.1; // floors in a second
const WIND_UP = 0.3; // Dusty paws the ground first
const OUT_SECONDS = 8; // how long a robot is out cold
const HEARTS = [4, 3, 3]; // Simple, Normal, Genius
const SECONDS = [0, 7, 5]; // time for every move it takes. 0 means no clock
const EXTRA_SECONDS = 25;
const GETAWAY = [0, 5, 4]; // once the alarm is on, seconds to get out for every floor
const HELP_AFTER = [30, Infinity, Infinity]; // stand around this long and it shows the next move
const ALARM = 1.6; // how much faster the robots go once the alarm is on
const SEES = [1.8, 2.3, 2.8]; // how far a robot sees, in rooms
const NOTICE = [0.55, 0.36, 0.2]; // seconds in the light before a robot comes after you
const CHASE = [2.1, 2.8, 3.6]; // how fast he comes, in rooms a second. Look at WALK: who can outrun him?
const TOUCH = 0.42; // closer than this and he has you
const TURNS_INTO_CAGE = 0.9; // seconds it takes a robot to do that
const LAST_LESSON = 10; // up to this level the hand shows you how to break somebody out
const BATTERY = 15; // can nobody get to the cage? After this many seconds its battery is empty
const MORE_TIME = 8; // extra seconds when it happens after the alarm
const FREEZE_SECONDS = 9; // Curia's potion
const POINTS = { treat: 100, unseen: 300, second: 5, hint: 50, robot: 50 };

// What they say. Each one is [who, words].
const TALK = {
  start: [[2, "In and out. I have a nine o'clock."], [0, "I smell treats. So many treats."], [1, "Houston, we're going in."], [2, "If anybody asks, we're the cleaners."]],
  treat: [[0, "TREEEATS!"], [1, "Got one!"], [2, "For evidence."]],
  crack: [[1, "CHAAARGE!"], [1, "Ramming speed!"]],
  robot: [[1, "Bonk!"], [1, "Houston, robot down."]],
  lever: [[0, "What does this do?"], [1, "Lasers off!"], [2, "Done. Efficient."]],
  free: [[0, "You came back for me!"], [1, "Houston, we have a prison break!"], [2, "That never happened."]],
  ate: [[0, "Tastes like guilty."], [1, "Evidence? What evidence?"], [2, "I have filed it. In me."]],
  seen: [[0, "It saw me! It SAW me!"], [1, "Abort! Abort!"], [2, "I work here."]],
  all: [[1, "That's all of them! The vault's open!"], [0, "Run away! Run away!"], [2, "Everybody out. Casually. RUN."]],
  win: [[1, "Liftoff!"], [0, "Again! Again!"], [2, "Drive. Casually."]],
};
// Level 2 to 10 each start with one of these. Level 1 is in teach().
const LESSONS = {
  leap: "Cody leaps! Send him to the bouncy bed, then tap him again.",
  crack: "Dusty charges! Touch the room behind the cracked wall.",
  snap: "Harry zooms! Only he gets through the gate that snaps shut.",
  robot: "Robots chase you! Touch one: Dusty smashes it, Cody leaps, Harry zooms.",
  box: "See the box? Stand still in it and no robot can find you.",
  laser: "Somebody has to pull the lever. Then the laser is off for good.",
  heavy: "Two paw prints on the button? It takes two pups.",
  potion: "Curia's purple potion puts every robot to sleep for a while.",
  all: "That's all of it. No more lessons. Good luck, pups.",
};
const SKILL_WORDS = ["Leap!", "Charge!", "Zoom!"];

let plan = null;
let pups = []; // { who, spot, x, y, path, way, pose, time }
let robots = [];
let state = { levers: 0, cracks: 0, treats: 0 };
let active = 0;
let hearts = 3, left = 0, timesSeen = 0, points = 0, frozen = 0, hints = 0;
let phase = "play", phaseTime = 0, time = 0, still = 0;
let dragging = null;
let photos = []; // the evidence: { spot }
let flash = 0; // the camera, 1 is bright
let bubble = null, tip = null, mark = null, hasPotion = false, builtFor = "", pops = [];

const game = {
  id: "vault-patrol",
  version: 3,
  title: ["Pup", "Quoin"],
  lead: "Three pups. One vault. All the treats.",
  enter: "Break in",
  ring: "paw", // the marks cut into the gold ring
  hasScore: true,
  help: [
    "Tap a pup to be him. Touch a place and he runs there.",
    "Tap him again and he does his move.",
    "Cody leaps. Over robots, and off bouncy beds to the next floor.",
    "Dusty charges. Through cracked walls, and he knocks robots out cold. Touch a robot and he goes for it.",
    "Harry zooms. Past robots, and through gates that snap shut.",
    "A door stays open while a pup is on the button with the same color.",
    "Robots turn into a cage around you. Touch the cage with another pup to break him out.",
    "They take your photo, too. That's evidence. Somebody has to eat it before you can leave.",
    "Get every treat and the alarm trips: every door opens, and so does the vault. Tap the vault and everybody runs for it.",
    "On a computer: 1, 2 and 3 pick a pup. Arrows or W A S D move him, and Space is his move.",
    "Stuck? Close this page and the next move will be shown.",
  ],
  places: ["The Bank", "The Museum", "The Treat Factory", "The Penthouse", "The Secret Lab", "The Gold Reserve"],
  newRun: () => ({ treats: 0, quiet: 0, solo: 0 }),
  endings: {
    legends: { title: "The perfect crime.", text: "420 vaults. Nobody suspects a thing, because they're dogs.", when: (run) => run.isFinished && run.lost < 60 },
    caught: { title: "Worth it.", text: "420 vaults, and they got caught at a lot of them. Every time, somebody gave them a treat.", when: (run) => run.isFinished && run.lost >= 60 },
    quiet: { title: "Ghosts with tails.", text: "Fifteen vaults in a row and nobody saw them. The robots think the building is haunted by something that sheds.", when: (run) => run.quiet >= 15 },
    full: { title: "Please stop.", text: "They've eaten 200 treats. Harry wrote a memo about it. He ate the memo.", when: (run) => run.treats >= 200 },
    team: { title: "No pup left behind.", text: "Fifty vaults with no hints. They don't even talk anymore. They just look at each other and nod.", when: (run) => run.solo >= 50 },
    jail: { title: "Good boy jail.", text: "Caught 20 times. It's just the kitchen with the gate up. Dusty is looking at the gate.", when: (run) => run.lost >= 20 },
  },

  startLevel() {
    const name = `${kit.skill} ${kit.level}`;
    if (builtFor !== name) plan = makePlan(kit.level, kit.hard, kit.skill);
    builtFor = name;
    setUp();
    const lesson = lessonAt(kit.level);
    if (kit.level === 1) return teach();
    if (!lesson) return chat("start");
    say(LESSONS[lesson], 14);
    const at = lessonSpot(lesson);
    if (at) tip = { ...at, left: 14, isLesson: true };
  },
  clear() {
    builtFor = "";
    plan = null;
  },
  hint() {
    if (kit.level === 1) return;
    hints++;
    showNextMove();
  },

  press(at) {
    if (phase !== "play") return;
    still = 0;
    const who = art.pupButtonAt(at);
    if (who >= 0) return who === active ? usePower(pups[who]) : choose(who);
    const spot = art.spotAt(at, plan);
    if (spot === null) return;
    if (isAllDone() && art.isOnDoor(at)) return everybodyOut();
    // Somebody else on that button? Then the one you are goes there too, if he can. To be the other pup, tap his picture.
    const isButton = plan.buttons.some((button) => button.spot === spot) && pups[active].spot !== spot && route(pups[active], spot);
    const other = !isButton && pups.find((pup) => pup.who !== active && isFree(pup) && !pup.path.length && art.isOnPup(at, pup));
    if (other) return choose(other.who);
    if (art.isOnPup(at, pups[active])) return usePower(pups[active]);
    // Touch a robot, and he goes for it with his move.
    const robot = robots.find((one) => !one.holds && !(one.out > 0) && art.isOnRobot(at, one));
    if (robot && robotNear(pups[active]) === robot) return usePower(pups[active]);
    dragging = spot;
    send(pups[active], spot);
  },
  // Keep your finger down and he follows it.
  move(at) {
    if (phase !== "play" || dragging === null) return;
    const spot = art.spotAt(at, plan);
    if (spot === null || spot === dragging) return;
    dragging = spot;
    send(pups[active], spot, true);
  },
  lift() {
    dragging = null;
  },

  update(seconds) {
    time += seconds;
    phaseTime += seconds;
    if (bubble && (bubble.left -= seconds) <= 0) bubble = null;
    if (tip && (tip.left -= seconds) <= 0) tip = null;
    for (const pop of pops) pop.time += seconds;
    pops = pops.filter((pop) => pop.time < 0.9);
    if (phase !== "play") return finish();
    readKeys();
    for (const pup of pups) movePup(pup, seconds);
    frozen = Math.max(0, frozen - seconds);
    flash = Math.max(0, flash - seconds * 2.5);
    for (const robot of robots) if (robot.holds) checkCage(robot, seconds);
    const eaten = photos.find(({ spot }) => standing().includes(spot));
    if (eaten) eat(eaten);
    for (const robot of robots) moveRobot(robot, seconds);
    still += seconds;
    const isResting = pups.every((pup) => !pup.path.length && !pup.riding && !(pup.scared > 0));
    if (kit.level === 1) teach();
    else if (!tip && isResting && still > HELP_AFTER[kit.skill]) showNextMove(); // somebody looks stuck
    if (isResting && still > 3 && still - seconds <= 3) regroupIfStuck();
    if (SECONDS[kit.skill]) {
      left -= seconds;
      if (left <= 0) return lose("time");
    }
    showBar();
    if (isAllDone() && pups.every((pup) => pup.cage || (pup.spot === HOME && !pup.path.length && isFree(pup)))) {
      if (!photos.length && pups.every(isFree)) win();
      else if (!tip) showNextMove(); // they can't leave yet
    }
  },

  draw(pen, wide, high, isOn) {
    if (!plan) return;
    const held = heldNow();
    art.drawGame(pen, wide, high, { plan, pups, robots, state, held, active, time, tip, mark, bubble, frozen, hasPotion, pops, photos, flash, turnsIntoCage: TURNS_INTO_CAGE, phase, phaseTime, place: kit.place, level: kit.level, isOpen: isAllDone(), words: SKILL_WORDS, sees: SEES[kit.skill], notice: NOTICE[kit.skill] });
  },
};

// =====================================================================
// SETTING UP
// =====================================================================
function setUp() {
  state = { levers: 0, cracks: 0, treats: 0 };
  pups = PUPS.map((_, who) => ({ who, spot: HOME, x: 0, y: 0, path: [], way: 1, pose: "idle", time: who * 3, push: 0, scared: 0, power: false, rest: 0, after: 0, cage: false }));
  robots = plan.robots.map(({ from, to }) => ({ from: colOf(from), to: colOf(to), floor: floorOf(from), x: between(colOf(from) + 1, colOf(to)), way: Math.random() < 0.5 ? 1 : -1, wait: 0, sees: 0, out: 0, isChasing: false }));
  active = plan.moves[0].who;
  lastWords = "";
  hearts = HEARTS[kit.skill];
  left = EXTRA_SECONDS + SECONDS[kit.skill] * plan.moves.length;
  timesSeen = points = frozen = hints = still = 0;
  hasPotion = plan.potion !== null;
  phase = "play";
  phaseTime = 0;
  bubble = tip = mark = null;
  pops = [];
  photos = [];
  flash = 0;
  showBar();
}
let shown = "";
function showBar() {
  const many = plan.treats.length;
  let got = 0;
  for (let i = 0; i < many; i++) if (state.treats & (1 << i)) got++;
  const clock = SECONDS[kit.skill] ? `<span class="clock ${left < 10 ? "late" : ""}">${Math.floor(left / 60)}:${String(Math.floor(left % 60)).padStart(2, "0")}</span>` : "";
  const html = `<span class="got">${got}/${many}</span>${clock}<span class="hearts">${"<u class='on'></u>".repeat(hearts)}${"<u></u>".repeat(HEARTS[kit.skill] - hearts)}</span>`;
  if (html !== shown || !$("right").firstChild) $("right").innerHTML = shown = html;
  kit.showScore(points);
}
function chat(about) {
  const [who, words] = oneOf(TALK[about]);
  bubble = { who, words, left: 2.6 };
}
const isAllDone = () => state.treats === (1 << plan.treats.length) - 1;

// =====================================================================
// THE PUPS
// =====================================================================
// ----- LEVEL 1 -----
// It talks you through the whole game, one tap at a time. It looks at where everybody is,
// so it still makes sense when you try something else first. firstPlan() in plan.js is the building.
const BUTTON = 2, LOW_TREAT = 6, HIGH_TREAT = 12;
let lastWords = "";
function teach() {
  const has = (number) => !!(state.treats & (1 << number));
  const go = (who, spot, pickWords, goWords) => {
    tip = { who, spot, left: 1, isLesson: true };
    return active === who ? goWords : pickWords;
  };
  const isHolding = pups[0].spot === BUTTON && !pups[0].path.length;
  let words;
  if (isAllDone()) {
    tip = { who: active, spot: HOME, left: 1, isLesson: true };
    words = "ALARM! Tap the vault and everybody runs for it!";
  } else if (!has(0) && !isHolding) words = go(0, BUTTON, "Tap Cody's picture to be him.", "You are Cody. Touch the red button and he runs to it.");
  else if (!has(0)) words = go(1, LOW_TREAT, "He holds the door open! Now tap Dusty's picture.", "You are Dusty. Touch the treat behind the door.");
  else words = go(2, HIGH_TREAT, "Got one! One more upstairs. Tap Harry's picture.", "You are Harry. Touch the treat and he climbs up.");
  if (words !== lastWords) say((lastWords = words), 600);
}
// Where the new thing is, and which pup should go there first.
function lessonSpot(lesson) {
  const gate = Object.keys(plan.gates).find((spot) => plan.gates[spot].kind === lesson);
  const heavy = plan.buttons.find((button) => button.isHeavy);
  const first = plan.moves[0].who;
  const places = {
    leap: () => ({ who: 0, spot: plan.links.find((link) => link.kind === "leap").a }),
    crack: () => ({ who: 1, spot: Number(gate) + 1 }),
    snap: () => ({ who: 2, spot: Number(gate) + 1 }),
    box: () => plan.boxes.length && { who: first, spot: plan.boxes[0] },
    laser: () => ({ who: first, spot: plan.levers[0] }),
    heavy: () => ({ who: first, spot: heavy.spot }),
    potion: () => ({ who: first, spot: plan.potion }),
  };
  return places[lesson]?.();
}
// The vault is open, and so is every door. One tap and they all run for it.
function everybodyOut() {
  for (const pup of pups) if (isFree(pup) && !pup.riding) send(pup, HOME, true);
  tip = null;
  still = 0;
  sound.tap();
  say("RUN!", 1.5);
}
const NAMES = ["Cody", "Dusty", "Harry"];
function choose(who) {
  if (!isFree(pups[who])) return send(pups[who], HOME); // he only asks for help
  if (active === who) return;
  active = who;
  sound.tap();
}
// Where everybody is standing. A pup on a ladder, in a bubble or in the air isn't standing anywhere.
const standing = () => pups.map((pup) => (pup.riding || !isFree(pup) ? -1 : Math.round(pup.y) * WIDE + Math.round(pup.x)));
// With the last treat, every door in the building opens.
const heldNow = () => (isAllDone() ? new Set([0, 1, 2, 3]) : heldDoors(plan, standing()));
// For Dusty a cracked wall isn't a wall.
const asSeenBy = (who) => (who === 1 ? { ...state, cracks: 63 } : state);

// Not in the cage, and not on his way there.
const isFree = (pup) => !pup.cage && !(pup.scared > 0);

function send(pup, spot, isQuiet = false) {
  if (!isFree(pup)) {
    if (!isQuiet) bubble = { who: pup.who, words: "Little help? Send somebody to the cage!", left: 2.5 };
    return;
  }
  const held = heldNow();
  const here = pup.path.length ? pup.path[0].to : pup.spot;
  const from = walkFrom(plan, here, pup.who, held, asSeenBy(pup.who));
  if (from.has(spot)) {
    const path = [];
    for (let at = spot; from.get(at); at = from.get(at).spot) path.unshift({ to: at, by: from.get(at).by });
    pup.path = pup.path.length ? [pup.path[0], ...path] : path;
    mark = { spot, time: 0, isGood: true };
    if (!isQuiet) sound.tap();
    return;
  }
  if (isQuiet) return;
  // No way there. Say what's in the way.
  mark = { spot, time: 0, isGood: false };
  sound.tone(190, 150, 0.14, 0.14, "square");
  bubble = { who: pup.who, words: whyNot(pup, here, spot), left: 2.8 };
}
function whyNot(pup, here, spot) {
  const everything = { levers: 15, cracks: 63 };
  const allDoors = new Set([0, 1, 2, 3]);
  if (!walkFrom(plan, here, pup.who, allDoors, everything).has(spot))
    return ["Too fast or too solid for me.", "Cody could leap up there. Or Harry could zoom.", "That one's for Cody. Or Dusty's head."][pup.who];
  const held = heldNow();
  const withLevers = walkFrom(plan, here, pup.who, allDoors, asSeenBy(pup.who)).has(spot);
  if (withLevers) return "The door! Somebody stand on the button.";
  if (walkFrom(plan, here, pup.who, held, { ...asSeenBy(pup.who), levers: 15 }).has(spot)) return "Ow, lasers. Who's got the lever?";
  return pup.who === 1 ? "Not yet. Something's shut." : "That wall is cracked. Dusty! Charge!";
}

function movePup(pup, seconds) {
  pup.time += seconds;
  pup.rest = Math.max(0, pup.rest - seconds);
  pup.after = Math.max(0, pup.after - seconds);
  if (pup.scared > 0) {
    pup.scared -= seconds;
    if (pup.scared <= 0) lockUp(pup);
    return;
  }
  if (pup.cage) return void (pup.pose = "scared");
  const step = pup.path[0];
  if (!step) {
    if (pup.power) {
      pup.power = false;
      pup.after = 0.4;
    }
    pup.pose = pup.after ? "after" : "idle";
    return;
  }
  const c = colOf(step.to),
    f = floorOf(step.to);
  if (step.by === "walk") {
    const way = Math.sign(c - colOf(pup.spot));
    const wall = way > 0 ? pup.spot : pup.spot - 1;
    const gate = plan.gates[wall];
    const isPast = (pup.x - (colOf(wall) + 0.5)) * way > -0.28;
    const isCracked = gate?.kind === "crack" && !(state.cracks & (1 << gate.number));
    if (gate && (!isPast || isCracked)) {
      if (gate.kind === "crack" && pup.who === 1 && isCracked) {
        // paw the ground, then go
        if ((pup.x - (colOf(wall) + 0.5)) * way > (pup.power ? -0.45 : -0.56)) {
          pup.pose = "ready";
          pup.way = way;
          if (!pup.power && (pup.push += seconds) < WIND_UP) return;
          pup.power = true;
          pup.push = 0;
          state.cracks |= 1 << gate.number;
          pops.push({ kind: "crack", x: colOf(wall) + 0.5, y: f, time: 0, way });
          sound.hiss(180, 0.5, 0.5);
          chat("crack");
        }
      } else if (!isOpen(gate, pup.who, heldNow(), state)) {
        if ((pup.x - (colOf(wall) + 0.5)) * way > -0.42) {
          pup.path = [];
          pup.x = clamp(pup.x, colOf(pup.spot) - 0.2, colOf(pup.spot) + 0.2);
          return;
        }
      }
    }
    if (gate?.kind === "snap" && !pup.power) startPower(pup);
    pup.pose = pup.power ? "power" : "walk";
    pup.way = way;
    const before = pup.x;
    pup.x += way * Math.min(Math.abs(c - pup.x), (pup.power ? POWER : WALK)[pup.who] * seconds);
    if (Math.floor(before * 2) !== Math.floor(pup.x * 2)) sound.tone(150 + pup.who * -25, 90, 0.04, 0.05);
    if (Math.abs(pup.x - c) < 0.001) arrive(pup);
    return;
  }
  // up, down or through a pipe
  const a = pup.spot;
  if (!pup.riding) {
    if (Math.abs(pup.x - colOf(a)) > 0.02) {
      pup.x += Math.sign(colOf(a) - pup.x) * Math.min(Math.abs(colOf(a) - pup.x), WALK[pup.who] * seconds);
      return;
    }
    pup.riding = { by: step.by, part: 0 };
    if (step.by === "leap") sound.tone(220, 760, 0.35, 0.16, "sine");
  }
  pup.riding.part = Math.min(1, pup.riding.part + seconds * CLIMB);
  pup.x = mix(colOf(a), c, pup.riding.part);
  pup.y = mix(floorOf(a), f, pup.riding.part);
  pup.pose = step.by === "ladder" ? "walk" : "power";
  if (pup.riding.part >= 1) {
    if (pup.riding.by === "leap") pup.after = 0.35;
    pup.riding = null;
    arrive(pup);
  }
}
function arrive(pup) {
  pup.spot = pup.path.shift().to;
  pup.x = colOf(pup.spot);
  pup.y = floorOf(pup.spot);
  still = 0;
  const thing = plan.things.get(pup.spot);
  if (thing?.kind === "treat" && !(state.treats & (1 << thing.number))) {
    state.treats |= 1 << thing.number;
    points += POINTS.treat;
    pops.push({ kind: "treat", look: thing.look, x: pup.x, y: pup.y, time: 0 });
    sound.good();
    chat(isAllDone() ? "all" : "treat");
    if (isAllDone()) {
      state.levers = 15; // the lasers go off
      state.cracks = 63; // and the cracked walls fall down
      sound.win();
      sound.tone(700, 1100, 0.6, 0.12, "square", 0.5);
      if (SECONDS[kit.skill]) left = Math.min(left, 5 + GETAWAY[kit.skill] * plan.floors); // the vault is swinging shut
      say(SECONDS[kit.skill] ? "ALARM! The vault is closing. Tap it and RUN!" : "ALARM! Every door is open. Tap the vault and RUN!", 5);
    }
    tip = null;
  }
  if (thing?.kind === "lever" && !(state.levers & (1 << thing.color))) {
    state.levers |= 1 << thing.color;
    sound.tone(500, 120, 0.3, 0.2, "square");
    chat("lever");
    tip = null;
  }
  if (thing?.kind === "button" && !pup.path.length) sound.tone(300, 200, 0.12, 0.2, "square");
  if (hasPotion && pup.spot === plan.potion) {
    hasPotion = false;
    frozen = FREEZE_SECONDS;
    sound.win();
    say("Curia's potion! The robots are asleep.", 3);
  }
  if (tip && tip.spot === pup.spot && tip.who === pup.who) tip = null;
}
// ----- HIS MOVE -----
function startPower(pup) {
  pup.power = true;
  pup.leapt = pup.time;
  pup.rest = REST_SECONDS;
  [() => sound.tone(260, 620, 0.25, 0.16, "sine"), () => sound.tone(110, 60, 0.35, 0.22, "sawtooth"), () => sound.tone(300, 1200, 0.25, 0.12, "sawtooth")][pup.who]();
}
const ROBOT_IS_NEAR = 4; // rooms
function robotNear(pup) {
  const far = (robot) => Math.abs(robot.x - pup.x);
  return robots.filter((robot) => !robot.holds && !(robot.out > 0) && robot.floor === Math.round(pup.y) && far(robot) < ROBOT_IS_NEAR).sort((a, b) => far(a) - far(b))[0];
}
function usePower(pup) {
  if (!isFree(pup) || pup.riding || pup.rest || pup.power) return;
  const spot = pup.path[0]?.to ?? pup.spot;
  // He always turns toward a robot that's close. Nobody wants to charge the wrong way.
  const robot = robotNear(pup);
  if (robot) {
    pup.way = Math.sign(robot.x - pup.x) || pup.way;
    pup.path = [];
  }
  // On a bouncy bed, Cody goes up (or back down).
  const link = pup.who === 0 && !pup.path.length && plan.links.find((one) => one.kind === "leap" && (one.a === spot || one.b === spot));
  if (link) return send(pup, link.a === spot ? link.b : link.a);
  const from = robot ? pup.spot : spot;
  const path = pup.path.slice(0, 1);
  const held = heldNow();
  for (let at = from, i = path.length; i < (robot ? REACH[2] : REACH[pup.who]); i++) {
    const next = at + pup.way;
    if (next < 0 || floorOf(next) !== floorOf(at)) break;
    if (!isOpen(plan.gates[pup.way > 0 ? at : next], pup.who, held, asSeenBy(pup.who))) break;
    path.push({ to: next, by: "walk" });
    at = next;
  }
  startPower(pup);
  pup.path = path;
  still = 0;
}
// ----- THE CAGE AND THE EVIDENCE -----
// Which pups can walk to this spot right now.
const whoCanReach = (spot) =>
  pups.filter((pup) => isFree(pup) && walkFrom(plan, pup.spot, pup.who, heldNow(), asSeenBy(pup.who)).has(spot)).map((pup) => pup.who);
const cageOf = (pup) => robots.find((robot) => robot.holds === pup);
// The cage shuts. FLASH! The photo lands at the far end of the floor.
function lockUp(pup) {
  const { from, to, floor } = cageOf(pup);
  Object.assign(pup, { cage: true, scared: 0 });
  const spot = floor * WIDE + (pup.x - from > to - pup.x ? from : to);
  if (!photos.some((photo) => photo.spot === spot)) photos.push({ spot });
  flash = 1;
  const [helper] = whoCanReach(pup.spot);
  if (kit.level <= LAST_LESSON && helper !== undefined) tip = { who: helper, spot: pup.spot, left: 12, isLesson: true };
  sound.tone(180, 70, 0.25, 0.25, "square");
  sound.hiss(4000, 0.25, 0.4);
  if (active === pup.who) active = pups.find(isFree)?.who ?? active;
  still = 0;
}
function setFree(pup) {
  const robot = cageOf(pup);
  robot.holds = null;
  robot.out = OUT_SECONDS;
  robot.sees = 0;
  robot.isChasing = false;
  pup.cage = false;
  pup.pose = "joy";
  pup.after = 0;
  pops.push({ kind: "cage", x: pup.x, y: pup.y, time: 0 });
  sound.good();
  const [, words] = TALK.free[pup.who];
  bubble = { who: pup.who, words, left: 2.4 };
  tip = null;
  still = 0;
  if (pups.every(isFree)) regroupIfStuck();
}
// Somebody next to the cage breaks it open. If nobody can get there, it runs out of battery.
function checkCage(robot, seconds) {
  const pup = robot.holds;
  if (!pup.cage) return;
  robot.shutFor += seconds;
  if (robot.shutFor > 0.6 && pups.some((one) => isFree(one) && !one.riding && one.spot === pup.spot)) return setFree(pup);
  if ( whoCanReach(pup.spot).length) return;
  if ((robot.held += seconds) < BATTERY) return;
  setFree(pup);
  say("Its battery ran out! The cage is open.", 3);
}
// A dog's way of destroying evidence. You get the heart back, too.
function eat(photo) {
  photos = photos.filter((one) => one !== photo);
  hearts = Math.min(HEARTS[kit.skill], hearts + 1);
  pops.push({ kind: "photo", x: colOf(photo.spot), y: floorOf(photo.spot), time: 0 });
  sound.hiss(1600, 0.12, 0.3);
  sound.good();
  chat("ate");
  tip = null;
}
// If nothing anybody does can work anymore, they all start again from the vault door.
function regroupIfStuck() {
  if (isAllDone() || !pups.every(isFree) || nextMoves() !== null) return;
  for (const one of pups) Object.assign(one, { spot: HOME, x: 0, y: 0, path: [], push: 0 });
  say("Dead end! Everybody back to the vault door.", 3);
}

// On a computer. Each press goes one room over.
let wasDown = new Set();
function readKeys() {
  const { keys } = kit;
  const isNew = (...names) => names.some((name) => keys.has(name) && !wasDown.has(name));
  for (const i of [0, 1, 2]) if (isNew(String(i + 1))) choose(i);
  const pup = pups[active];
  if (isNew(" ", "Shift")) usePower(pup);
  const press = (c, f) => {
    still = 0;
    const c2 = colOf(pup.spot) + c;
    if (c2 >= 0 && c2 < WIDE) send(pup, pup.spot + c + f * WIDE);
  };
  const isHeld = (...names) => names.some((name) => keys.has(name));
  if (!pup.path.length && isFree(pup)) {
    if (isHeld("ArrowLeft", "a")) isWayFree(pup, -1) ? press(-1, 0) : isNew("ArrowLeft", "a") && press(-1, 0);
    else if (isHeld("ArrowRight", "d")) isWayFree(pup, 1) ? press(1, 0) : isNew("ArrowRight", "d") && press(1, 0);
    else if (isNew("ArrowUp", "w")) useLink(pup, 1);
    else if (isNew("ArrowDown", "s")) useLink(pup, -1);
  }
  wasDown = new Set(keys);
}
const isWayFree = (pup, way) => {
  const gate = plan.gates[way > 0 ? pup.spot : pup.spot - 1];
  return isOpen(gate, pup.who, heldNow(), asSeenBy(pup.who));
};
function useLink(pup, way) {
  const link = plan.links.find(({ a, b }) => (way > 0 ? a : b) === pup.spot);
  if (link) send(pup, way > 0 ? link.b : link.a);
}

// =====================================================================
// THE ROBOTS
// =====================================================================
function moveRobot(robot, seconds) {
  if (robot.holds) return; // it is a cage right now
  if (frozen > 0) return void (robot.sees = 0);
  if (robot.out > 0) return void (robot.out -= seconds);
  const rammer = pups[1];
  if (isFree(rammer) && rammer.power && Math.round(rammer.y) === robot.floor && Math.abs(rammer.x - robot.x) < 0.6) {
    robot.out = OUT_SECONDS;
    robot.sees = 0;
    points += POINTS.robot;
    sound.hiss(300, 0.3, 0.4);
    return chat("robot");
  }
  if (robot.isChasing || (!robot.sees && robot.wait <= 0)) {
    robot.x += robot.way * seconds * (robot.isChasing ? CHASE[kit.skill] : mix(0.9, 1.4, kit.hard) * (isAllDone() ? ALARM : 1));
    if (robot.x > robot.to || robot.x < robot.from) {
      robot.isChasing = false;
      robot.x = clamp(robot.x, robot.from, robot.to);
      robot.way *= -1;
      robot.wait = 0.6;
    }
  } else if (!robot.sees) robot.wait -= seconds;
  let who = null;
  for (const pup of pups) {
    if (!isFree(pup) || pup.riding || pup.power || Math.round(pup.y) !== robot.floor) continue;
    // Bump into him and he has you, even from behind. Only a box is safe.
    if (Math.abs(pup.x - robot.x) < TOUCH && !isHidden(pup)) {
      robot.sees = 0;
      robot.isChasing = false;
      robot.wait = 0.8;
      return caught(pup, robot);
    }
    const ahead = (pup.x - robot.x) * robot.way;
    if (ahead < 0 || ahead > SEES[kit.skill]) continue;
    if (pup.x < robot.from - 0.45 || pup.x > robot.to + 0.45) continue; // there's a wall between
    if (isHidden(pup)) continue;
    who = pup;
  }
  if (!who) {
    robot.sees = Math.max(0, robot.sees - seconds * 2);
    if (!robot.sees) robot.isChasing = false; // lost you
    return;
  }
  if (!robot.sees) sound.tone(620, 940, 0.16, 0.16, "square");
  robot.sees = Math.min(NOTICE[kit.skill], robot.sees + seconds);
  if (robot.sees < NOTICE[kit.skill] || robot.isChasing) return;
  robot.isChasing = true;
  sound.tone(300, 900, 0.25, 0.18, "sawtooth");
}
export const isHiddenIn = (plan, pup) => !pup.path.length && plan.boxes.includes(pup.spot);
const isHidden = (pup) => isHiddenIn(plan, pup);
// The robot folds open into a cage around him, and takes his picture.
function caught(pup, robot) {
  const spot = robot.floor * WIDE + clamp(Math.round(pup.x), robot.from, robot.to);
  Object.assign(pup, { spot, x: colOf(spot), y: robot.floor, path: [], push: 0, power: false, riding: null, pose: "scared", scared: TURNS_INTO_CAGE });
  Object.assign(robot, { x: colOf(spot), holds: pup, held: 0, shutFor: 0 });
  tip = null;
  hearts--;
  timesSeen++;
  const [, words] = TALK.seen[pup.who];
  bubble = { who: pup.who, words, left: 2 };
  sound.tone(880, 440, 0.5, 0.2, "square");
  sound.tone(880, 440, 0.5, 0.2, "square", 0.3);
  if (isAllDone() && SECONDS[kit.skill]) left += MORE_TIME;
  if (hearts <= 0 || !pups.some(isFree)) return lose("robot");
  say(`${NAMES[pup.who]} got caught! Break him out, and eat that photo.`, 5);
}

// =====================================================================
// HINTS
// =====================================================================
function nextMoves() {
  const spots = pups.map((pup) => (pup.path.length ? pup.path.at(-1).to : pup.spot));
  return solve(plan, { spots, ...state }, 90000);
}
function showNextMove() {
  const inCage = pups.find((pup) => pup.cage);
  if (inCage) {
    const [who] = whoCanReach(inCage.spot);
    if (who === undefined) return;
    active = who;
    tip = { who, spot: inCage.spot, left: 9 };
    return say(`${NAMES[who]}: free ${NAMES[inCage.who]}!`, 5);
  }
  if (isAllDone() && photos.length) {
    const [who] = whoCanReach(photos[0].spot);
    if (who === undefined) return void (photos = []);
    active = who;
    tip = { who, spot: photos[0].spot, left: 9 };
    return say(`The evidence! ${NAMES[who]}: eat that photo, then run!`, 5);
  }
  if (isAllDone()) {
    tip = { who: active, spot: HOME, left: 9 };
    return say("The vault is open! Tap it and run", 5);
  }
  const moves = nextMoves();
  if (!moves?.length) return;
  const { who, to, why } = moves[0];
  tip = { who, spot: to, left: 9 };
  active = who;
  still = 0;
  const what = { button: "stand on the button. It opens the door", lever: "pull the lever. It stops the laser", treat: "get the treat", crack: "charge the cracked wall", home: "back to the vault door" }[why];
  say(`${NAMES[who]}: ${what}`, 5);
}

// =====================================================================
// THE END OF A LEVEL
// =====================================================================
let why = "";
function win() {
  phase = "win";
  phaseTime = 0;
  for (const pup of pups) pup.pose = "joy";
  if (!timesSeen) points += POINTS.unseen;
  if (SECONDS[kit.skill]) points += Math.floor(left) * POINTS.second;
  points = Math.max(0, points - hints * POINTS.hint);
  sound.win();
  chat("win");
}
function lose(how) {
  why = how;
  phase = "lost";
  phaseTime = 0;
  for (const pup of pups) pup.pose = "scared";
  sound.bad();
}
function finish() {
  if (phaseTime < 1.7) return;
  const { run } = kit;
  const isWin = phase === "win";
  phase = "over";
  if (isWin) {
    run.treats += plan.treats.length;
    run.quiet = timesSeen ? 0 : run.quiet + 1;
    if (!hints) run.solo++;
    builtFor = "";
    return kit.won({
      heading: timesSeen ? "Got the goods" : "Nobody saw a thing",
      lines: [`${plan.treats.length} treats, and all three pups made it out.`, SECONDS[kit.skill] && `${Math.floor(left)} seconds to spare`, hints && `Hints: ${hints}`].filter(Boolean).join("\n"),
      points,
    });
  }
  if (phase === "over" && why) {
    const words = why === "time" ? (isAllDone() ? "The vault shut with you in it." : "The guard came back from lunch.") : "The robots carried everybody outside. Gently.";
    why = "";
    kit.lost({ heading: "Busted", lines: words });
  }
}

const kit = begin(game);
const route = (pup, spot) => {
  const from = walkFrom(plan, pup.spot, pup.who, heldNow(), asSeenBy(pup.who));
  if (!from.has(spot)) return null;
  const path = [];
  for (let at = spot; from.get(at); at = from.get(at).spot) path.unshift({ to: at, by: from.get(at).by });
  return path;
};
kit.state = () => ({ route, photos, plan, pups, robots, state, phase, hearts, left, active, send, choose, usePower, solve, tip, showNextMove, middleOf: art.middleOf, buttonOf: art.buttonOf }); // for testing
