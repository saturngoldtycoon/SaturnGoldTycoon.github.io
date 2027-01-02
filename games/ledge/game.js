// =====================================================================
// GOLD CLIFF CATCH — two rescuers, one blanket
// =====================================================================
// One thumb on each rescuer. People fall, and you catch them.
//   Pull the two apart and the blanket gets tight.
//   Bring them together and it gets loose.
//   Too tight, and people bounce off. Too loose, and they hit the ground.
//   The trick: meet them tight, then give a little as they land.
// How it looks is in two other files, and you pick one on the start page:
//   arcade.js and places.js   the old arcade machine
//   stick.js                  stick figures on paper
// Levels, endings and buttons are in ../kit/kit.js.
import { begin, say, sound, drawHand, clamp, mix, between, oneOf, $ } from "../kit/kit.js";
import { C, screen, fitScreen, newPerson } from "../kit/pixels.js";
import { PLACES, clockSpin } from "./places.js";
import { POWERS, powersAt } from "./powers.js";
import { drawArcade } from "./arcade.js";
import { drawStick } from "./stick.js";

// ----- NUMBERS YOU CAN CHANGE -----
// Lengths are in people: 1 is as tall as one person.
const TALL = 24; // a person, in dots
const BLANKET = { shortest: 1.0, longest: 3.1 };
const HOLD = 0.85; // how high the rescuers hold it
const LOOSE = 4; // how hard a loose blanket pushes back
const TIGHT = 50; // how hard a tight one does
const SOFT = 8.5; // a push this small feels soft
const OUCH = 12.5; // a push this big throws people off
const SLOWEST = 2.0; // how fast people arrive at level 1
// Each list is for Simple, Normal and Genius.
const FASTEST = [2.4, 2.5, 2.55]; // how fast they arrive at level 420
const BEDS = [3, 2, 1]; // how many may hit the ground
const SHOWS_SPOT = [9, 0.9, 0]; // how many seconds early you see where they will land
// POINTS
const POINTS = {
  soft: 100,
  rough: 40,
  middle: 50, // extra, for catching somebody right in the middle
  gold: 50, // extra, for somebody heavy
  two: 200, // extra, for two people in the blanket at once
  rock: 50, // a rock bounces off your hard hats
  popcorn: 40, // for landing in the popcorn
  dusty: 60, // for everybody Dusty catches
  power: 25, // for catching a power-up
  bed: 100, // for every bed you didn't need
  allSoft: 500, // for a level without one rough catch
};
const MOST_COMBO = 5; // every soft catch in a row counts for more, up to 5 times
// Who can fall, and from which level.
const KINDS = {
  plain: { from: 1, heavy: 1 },
  gold: { from: 3, heavy: 1.5 }, // carries a sack of gold: pull tighter
  kid: { from: 7, heavy: 0.65 }, // light: keep it looser
};
const ROCKS_FROM = 9; // the first level with falling rocks
const PAIRS_FROM = 5; // the first level where two can fall close together
// Level 2 to 10 each start with one of these. Level 1 is in teach().
const LESSONS = {
  2: "Catch the parachute! Cody brings popcorn.",
  3: "Gold is heavy. Pull the blanket TIGHTER!",
  4: "Catch Curia. She brings another bed.",
  5: "Two at once! One blanket fits them both.",
  6: "Catch Harrison. Double points!",
  7: "Kids are light. Keep it LOOSER.",
  8: "Catch Dusty. He gets the ones you miss.",
  9: "Falling rocks! Keep the blanket away.",
  10: "Catch the feather. Nobody bounces off.",
};
const WALK = 1.7; // how many people-lengths they walk in a second
const UH_OH = 0.5; // how long they look down before they fall

let rescuers,
  people,
  plan,
  drops,
  powers,
  holes,
  rocks,
  dust,
  fingers,
  count,
  clock,
  rockWait,
  ending,
  notes,
  numb,
  wind,
  shake;

const placeNow = () => PLACES[kit?.place ?? 0];
const isAt = (name) => placeNow().name === name;

// =====================================================================
// WHERE THINGS ARE, in dots
// =====================================================================
// As parts of how high the screen is.
// Upright, the ledge is never so high that somebody's head is behind the score.
const HEAD_ROOM = 76; // dots
const UPRIGHT = { ledge: 0.235, ground: 0.865, thick: 26 };
const SIDEWAYS = { ledge: 0.34, ground: 0.9, thick: 20 };
// Everything happens in a strip in the middle, so it plays the same on every screen.
function view() {
  const { wide, high } = screen;
  const isSideways = wide > high;
  const part = isSideways ? SIDEWAYS : UPRIGHT;
  const strip = Math.round(Math.min(wide, high * 1.5));
  const left = Math.round((wide - strip) / 2);
  const ground = Math.round(high * part.ground);
  let ledgeY = Math.round(high * part.ledge); // the top of the ledge
  if (!isSideways) ledgeY = Math.max(HEAD_ROOM, ledgeY);
  const ledgeLow = ledgeY + part.thick; // the bottom of the ledge
  return { wide, high, strip, left, ground, ledgeY, ledgeLow, blanketY: ground - Math.round(TALL * HOLD) };
}
const X = (x) => view().left + x * view().strip; // 0 is the left of the strip, 1 is the right
const onePerson = () => TALL / view().strip;

// 0 is as loose as it gets, 1 is as tight as it gets.
const longest = () => BLANKET.longest;
const tightness = () =>
  numb > 0
    ? 0
    : clamp(
        ((rescuers[1].x - rescuers[0].x) / onePerson() - BLANKET.shortest) / (longest() - BLANKET.shortest),
      );
const sagOf = (tight) => (numb > 0 ? 0.97 : 0.62 * (1 - tight) ** 1.5); // how low an empty blanket hangs. 1 is the ground

const game = {
  id: "ledge",
  title: ["Gold Cliff", "Catch"],
  lead: "People are falling. You have a blanket.",
  enter: "To the cliff",
  ring: "rocks", // the marks cut into the gold ring
  hasScore: true,
  help: [
    "Put one thumb on each rescuer.",
    "Apart makes the blanket tight. Together makes it loose.",
    "Too tight, and they bounce off. Too loose, and they hit the ground.",
    "Meet them tight, then give a little as they land.",
    "Somebody with gold is heavy. A kid is light.",
    "Keep away from falling rocks. They knock the blanket down.",
    "Soft catches in a row are worth more and more. A rough one starts you over.",
    "Catch the little parachutes. They carry power-ups.",
  ],
  looks: [
    ["arcade", "Old arcade"],
    ["stick", "Stick figures"],
  ],
  places: PLACES.map((place) => place.name),
  newRun: () => ({ saved: 0, hurt: 0, soft: 0, allSoft: 0, still: 0 }),
  endings: {
    everybody: {
      title: "Everybody.",
      text: "420 levels, and almost nobody hit the ground. They still send you socks.",
      when: (run) => run.isFinished && run.hurt <= run.saved * 0.04,
    },
    dust: {
      title: "The dust settles.",
      text: "There's nothing left that can fall down. You both checked.",
      when: (run) => run.isFinished && run.hurt > run.saved * 0.04,
    },
    feather: {
      title: "Hands like a feather.",
      text: "Ten levels in a row without one hard landing. A mattress company calls. You let it ring.",
      when: (run) => run.allSoft >= 10,
    },
    stairs: {
      title: "They built stairs.",
      text: "After 25 bad days, somebody asked why there were no stairs. Now there are stairs. The two of you don't talk about it.",
      when: (run) => run.lost >= 25,
    },
    ambulance: {
      title: "The ambulance knows the way.",
      text: "A hundred rides. The driver has your birthday written down.",
      when: (run) => run.hurt >= 100,
    },
    watched: {
      title: "You watched.",
      text: "You never moved. Neither of you. They talk about it on the way to the hospital.",
      when: (run) => run.still >= 1,
    },
  },

  startLevel() {
    fit();
    const half = onePerson() * 1.0;
    rescuers = [0.52 - half, 0.52 + half].map((x) => ({ x, goal: x, speed: 0, hasMoved: false }));
    people = [];
    holes = [];
    rocks = [];
    dust = [];
    notes = [];
    fingers = new Map();
    count = {
      total: kit.level === 1 ? 4 : Math.round(mix(5, 12, kit.hard)),
      sent: 0,
      saved: 0,
      soft: 0,
      hurt: 0,
      points: 0,
      combo: 0,
      beds: BEDS[kit.skill],
    };
    powers = {}; // what is switched on, and for how many more seconds
    plan = planLevel(count.total);
    drops = planDrops();
    clock = numb = shake = 0;

    rockWait = 4;
    wind = { now: 0, goal: 0, wait: 2 };
    ending = null;
    showCount();
    lastWords = "";
    howWasIt = "";
    const lesson = LESSONS[kit.level];
    if (lesson) say(lesson, 7);
  },

  update(realSeconds) {
    for (const kind of Object.keys(powers)) if ((powers[kind] -= realSeconds) <= 0) delete powers[kind];
    numb = Math.max(0, numb - realSeconds);
    shake = Math.max(0, shake - realSeconds);
    moveRescuers(realSeconds);
    // In slow motion, everything is slow except the two of you.
    const seconds = realSeconds * (powers.gamer ? 0.45 : kit.level === 1 ? 0.75 : 1);
    if (kit.level === 1) teach();
    clock += seconds;
    for (const drop of drops) moveDrop(drop, seconds);
    sendPeople();
    for (const one of people) movePerson(one, seconds);
    people = people.filter((one) => one.doing !== "gone");
    dropRocks(seconds);
    if (isAt("The Clock Tower")) blowWind(seconds);
    for (const grain of dust) {
      grain.x += grain.across * seconds;
      grain.y += grain.down * seconds;
      grain.down += 70 * seconds;
      grain.left -= seconds;
    }
    dust = dust.filter((grain) => grain.left > 0);
    for (const note of notes) note.time += seconds;
    notes = notes.filter((note) => note.time < 1);
    checkOver(seconds);
  },
  draw,
  get state() {
    return {
      rescuers,
      people,
      plan,
      drops,
      powers,
      rocks,
      count,
      tight: tightness(),
      one: onePerson(),
      X,
      zoom: screen.zoom,
      ground: view().ground,
    };
  }, // for testing
};

// =====================================================================
// TWO THUMBS
// =====================================================================
// A finger takes the rescuer closest to it. He moves as far as the finger does.
addEventListener("pointerdown", (event) => {
  if (!kit.isPlaying || event.target.id !== "view") return;
  const taken = [...fingers.values()].map((one) => one.who);
  const free = [0, 1].filter((who) => !taken.includes(who));
  if (!free.length) return;
  const at = kit.point(event);
  const howFar = (who) => Math.abs(X(rescuers[who].x) * screen.zoom - at.x);
  const who = free.sort((a, b) => howFar(a) - howFar(b))[0];
  fingers.set(event.pointerId, { who, from: at.x, start: rescuers[who].x, far: 0 });
  rescuers[who].goal = rescuers[who].x;
});
addEventListener("pointermove", (event) => {
  const finger = fingers?.get(event.pointerId);
  if (!finger || !kit.isPlaying) return;
  const moved = kit.point(event).x - finger.from;
  finger.far = Math.max(finger.far, Math.abs(moved));
  rescuers[finger.who].goal = finger.start + moved / screen.zoom / view().strip;
  if (finger.far > 6) rescuers[finger.who].hasMoved = true;
});
for (const end of ["pointerup", "pointercancel"]) {
  addEventListener(end, (event) => {
    const finger = fingers?.get(event.pointerId);
    fingers?.delete(event.pointerId);
    const at = kit.point(event);
    if (finger && finger.far < 6 && kit.isPlaying) touchThings(at.x / screen.zoom, at.y / screen.zoom);
  });
}
// On a keyboard: A and D for one, the arrows for the other.
const KEYS = { a: [0, -1], d: [0, 1], ArrowLeft: [1, -1], ArrowRight: [1, 1] };

function moveRescuers(seconds) {
  for (const [key, [who, way]] of Object.entries(KEYS)) {
    if (!kit.keys.has(key)) continue;
    rescuers[who].goal += way * seconds * 2.6 * onePerson();
    rescuers[who].hasMoved = true;
  }
  const fastest = (numb > 0 ? 2 : 7) * onePerson();
  // The ground at the dam is wet, so it takes longer to stop. On Genius, all ground does.
  const grip = isAt("The Dam") ? 9 : kit.skill === 2 ? 15 : 24;
  for (const one of rescuers) {
    one.goal = clamp(one.goal, 0.06, 0.94);
    const want = clamp((one.goal - one.x) * 26, -fastest, fastest);
    one.speed += (want - one.speed) * Math.min(1, seconds * grip);
    one.x += one.speed * seconds;
  }
  // The blanket is only so long, and they can't walk through each other.
  const [left, right] = rescuers;
  const apart = clamp(right.x - left.x, BLANKET.shortest * onePerson(), longest() * onePerson());
  const middle = clamp((left.x + right.x) / 2, 0.05 + apart / 2, 0.95 - apart / 2);
  left.x = middle - apart / 2;
  right.x = middle + apart / 2;
}

// =====================================================================
// LEVEL 1: it talks you through a catch
// =====================================================================
let lastWords = "";
let howWasIt = ""; // what to say about the last catch
function teach() {
  const [left, right] = rescuers;
  const next = people.filter((one) => ["land", "fall", "uhoh", "walk"].includes(one.doing)).sort((a, b) => (b.fell ?? 0) - (a.fell ?? 0))[0];
  const isUnder = next && next.x > left.x && next.x < right.x;
  let words = howWasIt;
  if (!left.hasMoved || !right.hasMoved) words = "One thumb on each rescuer. Slide them!";
  else if (next?.doing === "land") words = "NOW! Bring them together!";
  else if (next?.doing === "fall" && !isUnder) words = "Get under him!";
  else if (next?.doing === "fall") words = tightness() < 0.55 ? "Pull them APART. Make it tight!" : "Good! Hold it there...";
  else if (next && !howWasIt) words = "Somebody's coming. Get ready!";
  if (words && words !== lastWords) say((lastWords = words), 600);
}

// =====================================================================
// PEOPLE
// =====================================================================
function newKind() {
  for (const kind of ["gold", "kid"]) if (kit.level === KINDS[kind].from && count.sent === 1) return kind; // you always meet a new one right away
  const chance = Math.random();
  if (kit.level > KINDS.gold.from && chance < 0.24) return "gold";
  if (kit.level > KINDS.kid.from && chance > 0.8) return "kid";
  return "plain";
}
// Everybody in the level, planned before it starts: when they land, and where.
// It is random, but the rescuers can always get there in time.
function planLevel(total) {
  const one = onePerson();
  const isFloaty = isAt("The Space Station"); // hardly any gravity up there
  const fallFor = (kit.level === 1 ? 2.8 : mix(2.0, 1.35, kit.hard)) * (isFloaty ? 1.45 : 1);
  const pairs = kit.level < PAIRS_FROM ? 0 : mix(0.1, 0.26, kit.hard) + (isAt("The Long Bridge") ? 0.15 : 0);
  const list = [];
  let landsAt = 0;
  let spot = 0.5;
  let wasPair = false;
  for (let i = 0; i < total; i++) {
    const isNew = kit.level === PAIRS_FROM && i === 1; // the first two come right away
    const isPair = isNew || (i > 0 && !wasPair && Math.random() < pairs);
    let gap = kit.level === 1 ? 5.5 : between(mix(2.7, 2.15, kit.hard), mix(4.4, 3.5, kit.hard));
    let reach = (gap - 1.1) * 4 * one; // how far the rescuers can run between two catches
    if (isPair) {
      gap = between(0.15, 0.4);
      reach = one; // so close that one blanket fits them both
    }
    landsAt += gap;
    spot = between(Math.max(0.15, spot - reach), Math.min(0.85, spot + reach));
    wasPair = isPair;
    const isFromRight = Math.random() < 0.5;
    const start = ((isFromRight ? screen.wide + 10 : -10) - view().left) / view().strip;
    const walkFor = Math.abs(spot - start) / (WALK * one);
    list.push({ spot, landsAt, fallFor, isFromRight, start, leavesAt: landsAt - fallFor - UH_OH - walkFor });
  }
  const early = Math.min(...list.map((each) => each.leavesAt)) - 0.4;
  for (const each of list) each.leavesAt -= early;
  return list;
}
function sendPeople() {
  for (const each of plan) {
    if (each.isSent || clock < each.leavesAt) continue;
    each.isSent = true;
    count.sent++;
    const arrives = mix(SLOWEST, FASTEST[kit.skill], kit.hard) * (isAt("The Space Station") ? 1.05 : 1);
    people.push({
      ...each,
      name: count.sent,
      kind: newKind(),
      look: newPerson(),
      x: each.start,
      arrives,
      doing: "walk",
      time: 0,
    });
  }
}
function movePerson(one, seconds) {
  one.time += seconds;
  const way = one.isFromRight ? -1 : 1;
  if (one.doing === "walk") {
    one.x += way * WALK * onePerson() * seconds;
    if ((one.x - one.spot) * way < 0) return;
    Object.assign(one, { doing: "uhoh", time: 0, x: one.spot });
    sound.hiss(300, 0.4, 0.25);
  } else if (one.doing === "uhoh") {
    if (Math.random() < 0.35) puff(X(one.x) + between(-7, 7), view().ledgeLow - 4, 1, C.tan);
    if (one.time < UH_OH) return;
    Object.assign(one, { doing: "fall", time: 0, fell: 0 });
    breakOff(one.x); // the piece under their feet
    puff(X(one.x), view().ledgeLow, 9, C.tan);
    sound.tone(900, 420, 0.5, 0.05, "square");
  } else if (one.doing === "fall") {
    const part = one.time / one.fallFor;
    if (powers.magnet) {
      const middle = (rescuers[0].x + rescuers[1].x) / 2;
      one.spot += clamp(middle - one.spot, -1.6 * onePerson() * seconds, 1.6 * onePerson() * seconds);
    }
    one.spot = clamp(one.spot + wind.now * seconds, 0.1, 0.9);
    one.x = one.spot;
    one.fell = part * part; // 0 is the ledge, 1 is the blanket
    if (one.fell >= 1) arrive(one);
  } else if (one.doing === "land") {
    land(one, seconds);
  } else if (one.doing === "flung") {
    one.up -= 7 * seconds;
    one.depth -= one.up * seconds;
    one.x += one.across * seconds;
    if (one.depth >= 1 && one.up < 0) hitGround(one);
  } else if (one.doing === "miss") {
    one.depth += one.arrives * 1.6 * seconds;
    if (one.depth >= 1) hitGround(one);
  } else if (one.doing === "off") {
    one.depth = Math.min(1, one.depth + seconds * 1.6); // they climb down and run
    one.x += one.runs * 2.2 * onePerson() * seconds;
  } else if (one.doing === "carried") {
    one.x += one.runs * 1.6 * onePerson() * seconds;
    if (one.time > 1.7) one.doing = "gone";
  } else if (one.doing === "dizzy" && one.time > 1.6) {
    one.x += one.runs * 0.9 * onePerson() * seconds;
  }
  const isOutside = X(one.x) > screen.wide + 14 || X(one.x) < -14;
  if (isOutside && ["off", "dizzy"].includes(one.doing)) one.doing = "gone";
}
// A piece of the ledge breaks off. If only a sliver is left next to another hole, that goes too.
function breakOff(x) {
  const inDots = (each) => X(each.x);
  let left = X(x) - 8;
  let right = X(x) + 8;
  const near = holes.filter(
    (each) => inDots(each) - each.half < right + 9 && inDots(each) + each.half > left - 9,
  );
  for (const each of near) {
    left = Math.min(left, inDots(each) - each.half);
    right = Math.max(right, inDots(each) + each.half);
  }
  holes = holes.filter((each) => !near.includes(each));
  holes.push({ x: ((left + right) / 2 - view().left) / view().strip, half: Math.round((right - left) / 2) });
}
// Above a hole they jump. The wider it is, the higher.
function hopOver(one) {
  const hole = holes.find((each) => Math.abs(X(one.x) - X(each.x)) < each.half + 5);
  if (!hole) return 0;
  const along = (X(one.x) - X(hole.x)) / (hole.half + 5); // -1 and 1 are the edges
  return Math.round(Math.min(16, 7 + hole.half * 0.3) * Math.cos(along * 1.57));
}
function arrive(one) {
  const [left, right] = rescuers;
  one.along = (one.x - left.x) / (right.x - left.x); // 0 is the left rescuer, 1 is the right one
  one.doing = one.along > 0.04 && one.along < 0.96 ? "land" : "miss";
  Object.assign(one, {
    landedAt: one.along,
    depth: 0,
    down: one.arrives,
    hardest: 0,
    time: 0,
    runs: one.x < 0.5 ? -1 : 1,
  });
}
// The blanket pushes back like a spring. How hard depends on how tight you hold it, right now.
function land(one, seconds) {
  const [left, right] = rescuers;
  const tight = tightness();
  one.along += (0.5 - one.along) * seconds * 1.2; // they slide toward the middle
  one.x = mix(left.x, right.x, one.along);
  const room = 4 * one.along * (1 - one.along); // near an edge there is less blanket to sink into
  const pressed = Math.max(0, one.depth - sagOf(tight) * room);
  const push = (mix(LOOSE, TIGHT, tight) * pressed) / KINDS[one.kind].heavy / Math.max(0.35, room);
  if (pressed && !one.hasTouched) {
    one.hasTouched = true;
    sound.tone(mix(90, 260, tight), mix(70, 180, tight), 0.25, 0.25, "square");
  }
  if (one.down > 0) one.hardest = Math.max(one.hardest, push);
  if (powers.feather) {
    one.hardest = Math.min(one.hardest, SOFT); // soft hands: nothing hurts
    if (one.depth > 0.75) one.down = 0;
  }
  one.down -= (push + one.down * 0.5) * seconds;
  one.depth += one.down * seconds;
  if (one.hardest > OUCH) {
    Object.assign(one, { doing: "flung", up: 2.6, across: (one.along < 0.5 ? -1 : 1) * 0.18, time: 0 });
    note(one.x, "TOO TIGHT", "rose");
    howWasIt = "He bounced off! Let them come together as he lands.";
    sound.tone(300, 900, 0.25, 0.15, "square");
  } else if (one.depth >= 1) {
    note(one.x, "TOO LOOSE", "rose");
    howWasIt = "Too loose! Pull them apart before he lands.";
    hitGround(one);
  } else if (one.down <= 0) {
    caught(one);
  }
}
function caught(one) {
  one.isSoft = one.hardest <= SOFT;
  howWasIt = one.isSoft ? "SOFT! That's the whole game." : "A bit rough. Give more as he lands.";
  one.doing = "off";
  one.time = 0;
  count.saved++;
  if (one.isSoft) {
    count.soft++;
    sound.tone(660, 660, 0.08, 0.14, "square");
    sound.tone(880, 880, 0.16, 0.14, "square", 0.08);
    puff(X(one.x), view().blanketY, 6, C.lemon);
  } else {
    sound.tone(240, 180, 0.16, 0.15, "square");
  }
  scoreCatch(one);
  navigator.vibrate?.(one.isSoft ? 12 : 40);
  showCount();
}
function hitGround(one) {
  if (powers.dusty) return flyAway(one);
  if (powers.cody) return landInPopcorn(one);
  Object.assign(one, { doing: "dizzy", depth: 1, time: 0 });
  count.hurt++;
  count.combo = 0;
  shake = 0.3;
  puff(X(one.x), view().ground, 12, C.fog);
  sound.bad();
  navigator.vibrate?.([60, 40, 60]);
  showCount();
}

// Cody's popcorn is as good as a bed.
function landInPopcorn(one) {
  Object.assign(one, { doing: "off", depth: 1, time: 1, isSoft: true });
  count.saved++;
  note(one.x, `POPCORN +${earn(POINTS.popcorn)}`, "lemon");
  puff(X(one.x), view().ground - 4, 16, C.cream);
  sound.hiss(1500, 0.3, 0.4);
  showCount();
}
// Dusty grabs them just before they hit the ground.
function flyAway(one) {
  Object.assign(one, { doing: "carried", time: 0 });
  powers.dusty = Math.max(0.1, powers.dusty - 4); // everybody he carries makes him tired
  count.saved++;
  note(one.x, `GOT ONE +${earn(POINTS.dusty)}`, "ice");
  sound.tone(300, 1100, 0.5, 0.16, "sawtooth");
  showCount();
}

// =====================================================================
// POINTS AND POWER-UPS
// =====================================================================
function earn(points) {
  const won = points * (powers.harrison ? 2 : 1);
  count.points += won;
  kit.showScore(count.points);
  return won;
}
function scoreCatch(one) {
  const isMiddle = Math.abs(one.landedAt - 0.5) < 0.12;
  // Somebody else is in the blanket too. The two of them count once.
  const other = people.find(
    (each) =>
      each !== one && !each.isPaired && (each.doing === "land" || (each.doing === "off" && each.time < 0.5)),
  );
  const isTwo = !!other && !one.isPaired;
  if (isTwo) one.isPaired = other.isPaired = true;
  count.combo = one.isSoft ? Math.min(MOST_COMBO, count.combo + 1) : 0;
  let points = one.isSoft ? POINTS.soft * count.combo : POINTS.rough;
  if (isMiddle) points += POINTS.middle;
  if (one.kind === "gold") points += POINTS.gold;
  const won = earn(points);
  note(one.x, `${one.isSoft ? "SOFT" : "OOF"} +${won}`, one.isSoft ? "lime" : "gold");
  if (isTwo) note(one.x, `TWO! +${earn(POINTS.two)}`, "lemon", 1);
  else if (count.combo > 1) note(one.x, `COMBO x${count.combo}`, "lemon", 1);
}
// Somebody from the crew drops in on every level from level 2, and always in the first half.
function planDrops() {
  const kinds = powersAt(kit.level);
  if (!kinds.length) return [];
  const ends = Math.max(...plan.map((each) => each.leavesAt)) + 4;
  const many = Math.round(mix(1.3, 4, kit.hard) + Math.random() * 0.6);
  return Array.from({ length: many }, (_, i) => {
    const isNew = (one) => POWERS[one].from === kit.level;
    const kind = (i === 0 && kinds.find(isNew)) || oneOf(kinds); // a new one always shows up right away
    return {
      kind,
      x: between(0.15, 0.85),
      startsAt: mix(1.2, ends * 0.72, (i + between(0, 0.5)) / many),
      fell: 0,
      sway: between(0, 6),
    };
  });
}
function moveDrop(drop, seconds) {
  if (clock < drop.startsAt || drop.isDone) return;
  drop.isOut = true;
  drop.fell += seconds / 4.2;
  drop.x += Math.sin(clock * 2.2 + drop.sway) * 0.05 * seconds;
  const [left, right] = rescuers;
  const isOverBlanket = numb <= 0 && drop.x > left.x && drop.x < right.x;
  if (drop.fell > 0.97 && drop.fell < 1.06 && isOverBlanket) return getPower(drop);
  if (drop.fell > 1.25) drop.isDone = true;
}
function getPower(drop) {
  const { says, lasts } = POWERS[drop.kind];
  drop.isDone = true;
  if (lasts) powers[drop.kind] = lasts;
  else count.beds++;
  earn(POINTS.power);
  say(says, 2.6);
  puff(X(drop.x), view().blanketY, 10, C.ice);
  [523, 659, 784, 1047].forEach((pitch, i) => sound.tone(pitch, pitch, 0.1, 0.13, "square", i * 0.06));
  showCount();
}

// =====================================================================
// WHAT MAKES IT HARDER
// =====================================================================
function dropRocks(seconds) {
  const v = view();
  rockWait -= seconds;
  const isOn = kit.level >= ROCKS_FROM && count.sent < count.total;
  if (isOn && rockWait <= 0) {
    rockWait = mix(8, 5.2, kit.hard) * between(0.8, 1.2) * (isAt("The Old Mine") ? 0.7 : 1);
    // It shakes and crumbles first, right above where the rock will fall.
    rocks.push({ x: X(between(0.15, 0.85)), y: v.ledgeLow, speed: 0, warn: 0.9 });
    shake = 0.25;
    sound.hiss(110, 0.7, 0.4);
  }
  for (const rock of rocks) {
    if (rock.warn > 0) {
      rock.warn -= seconds;
      if (Math.random() < 0.4) puff(rock.x + between(-4, 4), v.ledgeLow, 1, C.tan);
      continue;
    }
    rock.speed += v.high * 0.55 * seconds;
    rock.y += rock.speed * seconds;
    const isOverBlanket = rock.x > X(rescuers[0].x) - 6 && rock.x < X(rescuers[1].x) + 6;
    if (rock.y > v.blanketY - 4 && isOverBlanket && !rock.isDone) {
      rock.isDone = true;
      shake = 0.3;
      if (powers.helmet) {
        note((rock.x - v.left) / v.strip, `BONK +${earn(POINTS.rock)}`, "lemon"); // it bounces off
        rock.speed = -v.high * 0.3;
        sound.tone(700, 300, 0.12, 0.2, "square");
      } else {
        numb = 1.3; // they drop it, and need a moment
        sound.bad();
      }
    }
    if (rock.y > v.ground - 3) {
      rock.isDone = true;
      rock.y = 9999;
      puff(rock.x, v.ground, 9, C.bark);
      sound.hiss(200, 0.3, 0.5);
    }
  }
  rocks = rocks.filter((rock) => rock.y < 9999);
}
function blowWind(seconds) {
  wind.wait -= seconds;
  if (wind.wait <= 0) {
    wind.wait = between(1.6, 3.4);
    wind.goal = between(-1, 1) * mix(0.05, 0.09, kit.hard);
    if (Math.abs(wind.goal) > 0.04) sound.hiss(500, 1.4, 0.22);
  }
  wind.now += (wind.goal - wind.now) * Math.min(1, seconds * 2);
}
function touchThings(x, y) {
  const v = view();
  if (isAt("The Clock Tower") && Math.abs(x - v.wide / 2) < 18 && y > v.ledgeLow) {
    clockSpin.extra += 1.6;
    sound.tone(330, 320, 0.7, 0.14, "square");
  } else if (y < v.ledgeY) {
    for (let i = 0; i < 7; i++) puff(x, y, 1, [C.lemon, C.white, C.gold][i % 3]);
    sound.tone(1200, 1600, 0.15, 0.06, "square");
  } else {
    puff(x, y, 5, C.tan);
    sound.tap();
  }
}

// =====================================================================
// IS IT OVER?
// =====================================================================
function checkOver(seconds) {
  const isBusy = people.some((one) => !["off", "dizzy", "carried"].includes(one.doing));
  const isOver = count.hurt > count.beds || (count.sent === count.total && !isBusy);
  if (ending === null && isOver) ending = 1.3; // a moment, so you see it happen
  if (ending === null) return;
  ending -= seconds;
  if (ending <= 0) finish();
}
function finish() {
  ending = 99;
  const { run } = kit;
  const { saved, soft, hurt, total } = count;
  run.saved += saved;
  run.hurt += hurt;
  run.soft += soft;
  if (!rescuers.some((one) => one.hasMoved)) run.still++;
  run.allSoft = soft === total ? run.allSoft + 1 : 0;
  if (hurt > count.beds)
    return kit.lost({
      heading: "No beds left",
      lines: saved ? `You caught ${saved}, and ${soft} of them softly.` : "Everybody would like a word.",
    });
  sound.win();
  const bedPoints = (count.beds - hurt) * POINTS.bed;
  const softPoints = soft === total ? POINTS.allSoft : 0;
  const extra = `${bedPoints ? ` Beds left: +${bedPoints}.` : ""}${softPoints ? ` All soft: +${softPoints}!` : ""}`;
  const heading = soft === total ? "Like a feather" : hurt ? "Close enough" : "Got them all";
  kit.won({
    heading,
    lines: `${saved} caught, ${soft} softly.${hurt ? ` ${hurt} in the ambulance.` : ""}${extra}`,
    points: count.points + bedPoints + softPoints,
  });
}
function showCount() {
  const beds = Math.max(0, count.beds - count.hurt);
  $("right").innerHTML = `Saved <b>${count.saved}/${count.total}</b> &nbsp;Beds <b>${beds}</b>`;
}
// row: 1 puts it above another one.
const note = (x, text, color, row = 0) => notes.push({ x, text, color, row, time: 0 });
function puff(x, y, many, color) {
  for (let i = 0; i < many; i++)
    dust.push({ x, y, across: between(-22, 22), down: between(-42, 0), left: between(0.3, 0.8), color });
}

// =====================================================================
// DRAWING
// =====================================================================
const fit = () => {
  // Upright it's always about 156 dots wide, so people are the same size on every phone.
  const { wide, high, isSideways } = kit.size;
  return fitScreen(wide, high, isSideways ? 195 : (high / wide) * 156);
};

function draw(pen, wide, high, isPlaying) {
  if (!kit) return;
  fit();
  const v = view();
  const isOn = !!rescuers;
  // Everything a look needs to know. Lengths are in dots. zoom turns them into screen sizes.
  const now = {
    v,
    X,
    zoom: screen.zoom,
    TALL,
    HOLD,
    KINDS,
    place: placeNow(),
    isOn,
    showsSpot: SHOWS_SPOT[kit.skill],
  };
  if (isOn) {
    const tight = tightness();
    Object.assign(now, {
      rescuers,
      people,
      drops,
      powers,
      holes,
      rocks,
      dust,
      notes,
      numb,
      wind,
      clock,
      shake,
      hopOver,
      tight,
      sag: sagOf(tight),
    });
  }
  if (kit.look === "stick") drawStick(pen, now);
  else drawArcade(pen, now);
  if (!isPlaying || kit.level > 1) return;
  rescuers.forEach((one, i) => {
    if (!one.hasMoved)
      drawHand(
        pen,
        X(one.x) * screen.zoom,
        (v.ground + (kit.size.isSideways ? -8 : 10)) * screen.zoom,
        "slide",
        clock + i * 1.3,
      );
  });
}

const kit = begin(game);
