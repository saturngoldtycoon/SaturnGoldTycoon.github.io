// =====================================================================
// PUP QUOIN: VAULT PATROL — three pups, one vault, all the treats
// =====================================================================
// Pick a pup, then tap where he should go. Each one gets past something the
// other two can't, and once he has, it's open for everybody.
//   Harrison  zooms through lasers, and that shuts them off
//   Dusty     charges through gates, and hides from cameras in a box
//   Cody      leaps over gaps, and knows the best way in
// Get all three to the vault.
//   plan.js    makes the building, and knows the best way through it
//   board.js   everything you see
// Levels, points, endings and buttons are in ../kit/kit.js.
import { begin, sound, drawHand, mix, clamp, pick, oneOf, $ } from "../kit/kit.js";
import { PUPS, BLOCKS, makePlan, bestWay, roomAt, tilesIn, middleOf, robotLoop } from "./plan.js";
import * as board from "./board.js";

// ----- NUMBERS YOU CAN CHANGE -----
const ALARMS = [5, 4, 3]; // the last one is the end. Simple, Normal, Genius
const SPEED = { harrison: 3.6, dusty: 2.9, cody: 3.3 }; // tiles in a second
const ZOOMIES = { seconds: 3.5, times: 2.3, rest: 5 };
const SNIFF = { seconds: 5, rest: [3, 8, 14] };
const CLOCK_FROM = 12; // the first level with a guard on the way
const POINTS = { treat: 100, open: 50, vault: 500, quiet: 300, second: 5 };
const GIFTS = {
  toy: { says: "Squeaky toy! The robots love it.", seconds: 8 },
  coffee: { says: "Coffee! Everybody's fast.", seconds: 8 },
  badge: { says: "A badge. That's one alarm off." },
};
// What they say. Every pup has his own way of talking.
const TALK = {
  harrison: {
    hello: ["Point me at it.", "Fine. But I want it in writing.", "I'm on the clock."],
    does: ["ZOOMIES!", "ZOOM ZOOM ZOOM", "CAN'T CATCH THIS"],
    done: ["Laser's off. You're welcome.", "That's going on my invoice."],
    no: {
      gate: "That's a gate. Dusty likes gates.",
      gap: "I don't jump. Get Cody.",
      camera: "It's looking at me. Send Dusty.",
    },
  },
  dusty: {
    hello: ["Houston, I'm going in.", "Ready for launch.", "Which wall?"],
    does: ["CHAAARGE!", "LIFTOFF!", "COMING THROUGH!"],
    done: ["Was that locked?", "One small step for me. Bad day for that gate."],
    no: { laser: "Lasers? That's Harrison's thing.", gap: "That's a hole. Cody does holes." },
  },
  cody: {
    hello: ["I know a way.", "Is there popcorn?", "I can smell the vault."],
    does: ["WHEEE!", "PARKOUR!", "BYE, FLOOR!"],
    done: ["I found a bridge. It was heavy.", "Ta-da."],
    no: {
      laser: "Nope. Hot lights. Get Harrison.",
      gate: "It's shut. Dusty can open it. Loudly.",
      camera: "I'm too cute for cameras. Send Dusty.",
    },
  },
};
const SHUT = {
  door: "Somebody has to push the button that color.",
  plate: "Somebody has to stand on the plate that color.",
};

let plan = null,
  made = null; // the plan, and its 3D parts
let builtFor = "";
let pups = {},
  chosen = "harrison";
let ways = []; // one for each way: { isOpen, part }. part moves from 0 to 1 as it opens
let things = [],
  robots = [];
let alarms = 0,
  left = 0,
  points = 0,
  treats = 0,
  moves = 0;
let time = 0,
  powers = {},
  rests = {},
  trail = [],
  trailSeconds = 0;
let ending = null; // { kind, seconds }
let red = 0; // the lights go red for a moment

const game = {
  id: "vault-patrol",
  title: ["Pup Quoin", "Vault Patrol"],
  lead: "Three good boys. One vault. All the treats.",
  enter: "Break in",
  hasScore: true,
  help: [
    "Pick a pup at the bottom, then tap where he should go.",
    "Red lasers: Harrison. Gold gates and cameras: Dusty. Holes in the floor: Cody.",
    "Once one pup gets past something, it's open for everybody.",
    "Tap a pup who's already picked and he does his trick. Zoomies, hide, or sniff.",
    "When the yellow light comes around, hide Dusty in his box.",
    "Robots only notice a pup who's moving. Wait for a gap, then go.",
    "Stuck? Cody can sniff out the best way.",
    "All three have to make it to the vault.",
  ],
  places: board.PLACES.map((place) => place.name),
  newRun: () => ({ quiet: 0, treats: 0, zoomies: 0, boxes: 0 }),
  endings: {
    legends: {
      title: "The perfect crime.",
      text: "420 vaults. Nobody suspects a thing, because they're dogs.",
      when: (run) => run.isFinished && run.lost < 60,
    },
    caught: {
      title: "Worth it.",
      text: "420 vaults, and they've been caught at a lot of them. Every time, somebody gave them a treat.",
      when: (run) => run.isFinished && run.lost >= 60,
    },
    quiet: {
      title: "Ghosts with tails.",
      text: "Fifteen vaults in a row without one alarm. The guard thinks the building is haunted by something that sheds.",
      when: (run) => run.quiet >= 15,
    },
    full: {
      title: "Please stop.",
      text: "They've eaten 200 treats. Harrison wrote a memo about it. He ate the memo.",
      when: (run) => run.treats >= 200,
    },
    box: {
      title: "Nobody suspects the box.",
      text: "Dusty has hidden in that box 100 times. The cameras wave at it now.",
      when: (run) => run.boxes >= 100,
    },
    jail: {
      title: "Good boy jail.",
      text: "Caught 20 times. It's just the kitchen with the gate up. Dusty is looking at the gate.",
      when: (run) => run.lost >= 20,
    },
  },

  startLevel() {
    const name = `${kit.skill} ${kit.level}`;
    if (builtFor !== name) {
      plan = makePlan(kit.level, kit.hard, kit.skill);
      builtFor = name;
    }
    made = board.buildBoard(plan, kit.place);
    board.holdPups();
    ways = plan.ways.map((way) => ({ isOpen: way.kind === "open", part: way.kind === "open" ? 1 : 0 }));
    things = plan.things.map((thing, i) => ({ ...thing, mesh: made.things[i], isGone: false }));
    robots = plan.robots.map((robot, i) => ({
      ...robot,
      loop: robotLoop(robot.room),
      at: robot.step,
      mesh: made.robots[i],
    }));
    pups = {};
    PUPS.forEach((who, i) => {
      const [x, y] = middleOf(plan.start[i]);
      pups[who] = {
        name: who,
        x: x - 1 + i,
        y,
        path: [],
        safe: 0,
        hop: 0,
        lean: 0,
        flip: 1,
        room: plan.start[i],
      };
    });
    chosen = plan.ways.some((way) => way.kind === "laser") ? "harrison" : "dusty";
    alarms = points = treats = moves = red = trailSeconds = 0;
    powers = {};
    rests = {};
    trail = [];
    ending = null;
    left =
      kit.level >= CLOCK_FROM ? Math.round((plan.moves * 4.2 + 26) * [1.7, 1.3, 1.05][kit.skill]) : Infinity;
    showPups();
    showDials();
  },
  clear() {
    $("pups")?.remove();
    hush();
    makeStartBoard();
  },
  update,
  press(at) {
    if (ending) return;
    const near = PUPS.map((who) => ({ who, ...board.spotOf(pups[who].x, pups[who].y, 0.45) }))
      .map((one) => ({ ...one, far: Math.hypot(one.x - at.x, one.y - at.y) }))
      .sort((a, b) => a.far - b.far)[0];
    const tile = board.tileAt(at.x, at.y, kit.size.wide, kit.size.high);
    if (near.far < 24) return choose(near.who);
    if (tile) send(chosen, tile);
  },
  draw,
  get state() {
    return {
      time,
      plan,
      pups,
      ways,
      robots,
      alarms,
      left,
      ending,
      chosen,
      spot: (x, y) => board.spotOf(x, y),
    };
  }, // for testing
  send: (who, tile) => {
    chosen = who;
    return send(who, tile);
  },
  trick: (who) => trick(who),
};

// =====================================================================
// PICKING A PUP AND SENDING HIM
// =====================================================================
function choose(who) {
  if (chosen === who) return trick(who);
  chosen = who;
  sound.tone({ harrison: 190, dusty: 300, cody: 420 }[who], 150, 0.13, 0.2, "sawtooth"); // woof
  talk(who, oneOf(TALK[who].hello), 1.3);
  showPups();
}
const wayAt = (x, y) => plan.ways.findIndex(({ tile }) => tile[0] === x && tile[1] === y);
const isFloor = (x, y) =>
  x >= 0 && y >= 0 && roomAt(x, y) !== null && roomAt(x, y) < plan.rooms && y <= plan.rows * 3 - 1;
const canPass = (who, i) => ways[i].isOpen || BLOCKS[plan.ways[i].kind].who === who;
// The shortest way there. blocked says what to do about something in the way.
function findPath(who, from, to, canGo) {
  const key = ([x, y]) => `${x},${y}`;
  const seen = new Map([[key(from), null]]);
  const line = [from];
  while (line.length) {
    const tile = line.shift();
    if (key(tile) === key(to)) {
      const path = [];
      for (let at = tile; at; at = seen.get(key(at))) path.unshift(at);
      return path.slice(1);
    }
    for (const [dx, dy] of [
      [0, 1],
      [1, 0],
      [-1, 0],
      [0, -1],
    ]) {
      const next = [tile[0] + dx, tile[1] + dy];
      if (seen.has(key(next))) continue;
      const i = wayAt(...next);
      if (i < 0 ? !isFloor(...next) : !canGo(i)) continue;
      seen.set(key(next), tile);
      line.push(next);
    }
  }
  return null;
}
function send(who, [x, y]) {
  const pup = pups[who];
  const i = wayAt(x, y);
  if (i < 0 && !isFloor(x, y)) return knock();
  if (pup.isHiding) hide(pup, false);
  const from = pup.path[0] ?? [Math.round(pup.x), Math.round(pup.y)];
  const path = findPath(who, from, [x, y], (way) => canPass(who, way));
  if (path) {
    pup.path = pup.path.length ? [from, ...path] : path;
    moves++;
    return sound.tone(520, 640, 0.06, 0.1);
  }
  // He can't. Walk up to whatever is in the way, and say who can.
  const through = findPath(who, from, [x, y], () => true);
  if (!through) return knock();
  const stop = through.findIndex((tile) => {
    const way = wayAt(...tile);
    return way >= 0 && !canPass(who, way);
  });
  pup.path = [...(pup.path.length ? [from] : []), ...through.slice(0, stop)];
  const { kind } = plan.ways[wayAt(...through[stop])];
  talk(who, TALK[who].no[kind] ?? SHUT[kind], 2.4);
  sound.tone(240, 170, 0.2, 0.16, "sawtooth");
}
const knock = () => sound.tap();

// ----- TRICKS -----
const TRICKS = { harrison: "Zoomies", dusty: "Hide", cody: "Sniff" };
function trick(who) {
  if (rests[who] > 0 || ending) return knock();
  const pup = pups[who];
  if (who === "harrison") {
    pup.zoom = ZOOMIES.seconds;
    rests[who] = ZOOMIES.seconds + ZOOMIES.rest;
    kit.run.zoomies++;
    talk(who, oneOf(TALK.harrison.does), 1.2);
    sound.tone(300, 1300, 0.45, 0.16, "sawtooth");
  } else if (who === "dusty") hide(pup, !pup.isHiding);
  else sniff();
  showPups();
}
function hide(pup, isHiding) {
  pup.isHiding = isHiding;
  if (isHiding) kit.run.boxes++;
  sound.hiss(isHiding ? 300 : 600, 0.12, 0.3);
}
// Cody works out the next move from where everybody is right now.
function sniff() {
  const where = PUPS.map((who) => pups[who].room);
  const [next, ...rest] =
    bestWay(
      plan,
      where,
      ways.map((way, i) => way.isOpen && plan.ways[i].kind !== "plate"),
    ) ?? [];
  if (!next) return;
  rests.cody = SNIFF.rest[kit.skill] + SNIFF.seconds;
  trailSeconds = SNIFF.seconds;
  const pup = pups[next.pup];
  // Keep going while it's the same pup's turn.
  let last = next;
  for (const move of rest) {
    if (move.pup !== next.pup) break;
    last = move;
  }
  const button = plan.ways.find((way, i) => way.button === last.to && !ways[i].isOpen)?.buttonTile;
  trail =
    findPath(next.pup, [Math.round(pup.x), Math.round(pup.y)], button ?? middleOf(last.to), () => true) ?? [];
  const names = { harrison: "Harrison", dusty: "Dusty", cody: "Me" };
  talk(
    "cody",
    next.pup === "cody" ? "Me first. I smell it." : `${names[next.pup]} goes next. That way.`,
    2.6,
  );
  [700, 900, 700, 1000].forEach((pitch, i) => sound.hiss(pitch * 2, 0.07, 0.25, i * 0.12));
}

// =====================================================================
// EVERY MOMENT
// =====================================================================
function update(seconds) {
  time += seconds;
  red = Math.max(0, red - seconds);
  for (const list of [powers, rests])
    for (const name of Object.keys(list)) list[name] = Math.max(0, list[name] - seconds);
  trailSeconds = Math.max(0, trailSeconds - seconds);
  if (ending) return finishUp(seconds);
  if (left !== Infinity) {
    left -= seconds;
    showDials();
    if (left <= 0) return end("guard", 1.6);
  }
  for (const who of PUPS) movePup(pups[who], seconds);
  openWays(seconds);
  for (const robot of robots) moveRobot(robot, seconds);
  lookAround();
  pickUp();
  if (PUPS.every((who) => pups[who].room === plan.vault && !pups[who].path.length)) end("vault", 2.6);
}
function movePup(pup, seconds) {
  pup.safe = Math.max(0, pup.safe - seconds);
  pup.zoom = Math.max(0, (pup.zoom ?? 0) - seconds);
  if (pup.fly) return leap(pup, seconds);
  if (!pup.path.length || pup.isHiding) {
    pup.walk = 0;
    return;
  }
  const [x, y] = pup.path[0];
  const i = wayAt(x, y);
  const way = plan.ways[i];
  if (i >= 0 && !ways[i].isOpen) {
    if (!canPass(pup.name, i)) return void (pup.path = []); // it shut again
    if (way.kind === "gap") return void startLeap(pup, i);
    if (!pup.isRushing && way.kind !== "camera") {
      pup.isRushing = true;
      talk(pup.name, oneOf(TALK[pup.name].does), 1.1);
      sound.tone(
        pup.name === "harrison" ? 400 : 120,
        pup.name === "harrison" ? 1500 : 320,
        0.3,
        0.2,
        "sawtooth",
      );
    }
  }
  const fast =
    SPEED[pup.name] *
    (pup.zoom > 0 ? ZOOMIES.times : 1) *
    (powers.coffee > 0 ? 1.5 : 1) *
    (pup.isRushing ? 2.4 : 1);
  const far = Math.hypot(x - pup.x, y - pup.y);
  const go = Math.min(far, fast * seconds);
  if (far > 0) {
    if (Math.abs(x - pup.x) > 0.01) pup.flip = Math.sign(x - pup.x);
    pup.x += ((x - pup.x) / far) * go;
    pup.y += ((y - pup.y) / far) * go;
  }
  pup.walk = (pup.walk ?? 0) + go;
  if (far - go > 0.001) return;
  pup.path.shift();
  const room = roomAt(x, y);
  if (room !== null) {
    if (room !== pup.room) leaveWay(pup, room);
    pup.room = room;
  }
  if (i >= 0 && !ways[i].isOpen && way.kind !== "camera") {
    clear(i, pup);
    if (way.kind === "gate") {
      red = 0;
      shake = 0.35;
      sound.hiss(240, 0.4, 0.7);
      sound.tone(180, 60, 0.35, 0.3, "square");
    }
  }
  pup.isRushing = false;
}
// Dusty pulls the plug on a camera once he's through.
function leaveWay(pup, room) {
  plan.ways.forEach((way, i) => {
    if (
      way.kind === "camera" &&
      !ways[i].isOpen &&
      pup.name === "dusty" &&
      [way.a, way.b].includes(room) &&
      [way.a, way.b].includes(pup.room)
    )
      clear(i, pup);
  });
}
function clear(i, pup) {
  ways[i].isOpen = true;
  earn(POINTS.open, pup);
  talk(pup.name, oneOf(TALK[pup.name].done), 1.8);
  sound.good();
}
function startLeap(pup, i) {
  const [x, y] = pup.path[0];
  const to = pup.path[1] ?? [x + Math.sign(x - pup.x), y + Math.sign(y - pup.y)];
  pup.fly = { from: [pup.x, pup.y], to: [Math.round(to[0]), Math.round(to[1])], part: 0, way: i };
  pup.path = pup.path.slice(2);
  talk("cody", oneOf(TALK.cody.does), 1);
  sound.tone(300, 900, 0.35, 0.18, "sine");
}
function leap(pup, seconds) {
  const { from, to, way } = pup.fly;
  pup.fly.part = Math.min(1, pup.fly.part + seconds * 1.9);
  const { part } = pup.fly;
  pup.x = mix(from[0], to[0], part);
  pup.y = mix(from[1], to[1], part);
  pup.hop = Math.sin(part * Math.PI) * 0.9;
  if (part < 1) return;
  pup.fly = null;
  pup.hop = 0;
  pup.room = roomAt(...to) ?? pup.room;
  clear(way, pup);
  sound.hiss(300, 0.12, 0.4);
}
let shake = 0;
function openWays(seconds) {
  shake = Math.max(0, shake - seconds);
  const isOn = ([x, y]) =>
    PUPS.some((who) => !pups[who].fly && Math.hypot(pups[who].x - x, pups[who].y - y) < 0.5);
  plan.ways.forEach((way, i) => {
    const now = ways[i];
    if (way.buttonTile) {
      const isPressed = isOn(way.buttonTile);
      made.buttons[i].press(isPressed || (way.kind === "door" && now.isOpen));
      if (way.kind === "door" && isPressed && !now.isOpen) {
        now.isOpen = true;
        earn(POINTS.open);
        sound.good();
      }
      if (way.kind === "plate") {
        const isOpen = isPressed || isOn(way.tile); // it never shuts on anybody
        if (isOpen !== now.isOpen) sound.tone(isOpen ? 300 : 420, isOpen ? 420 : 260, 0.16, 0.16, "square");
        now.isOpen = isOpen;
      }
    }
    now.part = clamp(now.part + (now.isOpen ? seconds : -seconds) * 3.2);
  });
}
function pickUp() {
  for (const thing of things) {
    if (thing.isGone) continue;
    const pup = PUPS.map((who) => pups[who]).find(
      (one) => !one.isHiding && Math.hypot(one.x - thing.tile[0], one.y - thing.tile[1]) < 0.55,
    );
    if (!pup) continue;
    thing.isGone = true;
    thing.mesh.visible = false;
    if (thing.kind === "treat") {
      treats++;
      kit.run.treats++;
      earn(POINTS.treat, pup);
      sound.tone(700, 1100, 0.1, 0.16);
      continue;
    }
    const { says, seconds } = GIFTS[thing.kind];
    if (seconds) powers[thing.kind] = seconds;
    else alarms = Math.max(0, alarms - 1);
    talk(pup.name, says, 2.2);
    sound.win();
    showDials();
  }
}

// ----- ROBOTS, CAMERAS AND THE ALARM -----
function moveRobot(robot, seconds) {
  const isBusy = powers.toy > 0;
  if (!isBusy) robot.at += robot.way * seconds * mix(0.9, 1.9, kit.hard);
  const many = robot.loop.length;
  const at = ((robot.at % many) + many) % many;
  const [a, b] = [robot.loop[Math.floor(at)], robot.loop[Math.ceil(at) % many]];
  robot.x = mix(a[0], b[0], at % 1);
  robot.y = mix(a[1], b[1], at % 1);
  robot.mesh.position.set(robot.x, 0, -robot.y);
  robot.mesh.rotation.y = isBusy
    ? time * 9
    : Math.atan2((b[0] - a[0]) * robot.way, -(b[1] - a[1]) * robot.way);
  for (const who of PUPS) {
    const pup = pups[who];
    if (isBusy || pup.fly || Math.hypot(pup.x - robot.x, pup.y - robot.y) > 0.62) continue;
    // Robots only notice something that moves. Stand still and they drive right past you.
    if (!pup.path.length && !pup.isHiding) continue;
    if (pup.isHiding) {
      // It bumps into the box and turns around.
      if (!(robot.bump > time)) {
        robot.way *= -1;
        sound.tone(160, 120, 0.1, 0.2, "square");
      }
      robot.bump = time + 0.8;
    } else if (!(pup.zoom > 0)) catchPup(pup, "It bit my tail!");
  }
}
// Where each camera is looking. It swings from one side of the way to the other.
function lookAround() {
  plan.ways.forEach((way, i) => {
    if (way.kind !== "camera" || ways[i].isOpen) return;
    const swing = Math.sin(time * mix(1, 1.7, kit.hard) + i * 2) * 1.3; // the middle of a room is always safe
    const x = way.tile[0] + (way.isSideways ? swing : 0),
      y = way.tile[1] + (way.isSideways ? 0 : swing);
    const reach = 0.72;
    const seen = PUPS.map((who) => pups[who]).filter(
      (pup) => Math.hypot(pup.x - x, pup.y - y) < reach - 0.12,
    );
    made.ways[i].look(
      x,
      y,
      reach,
      seen.some((pup) => !pup.isHiding),
    );
    for (const pup of seen) if (!pup.isHiding) catchPup(pup, "It saw me!");
  });
}
function catchPup(pup, says) {
  if (pup.safe > 0 || ending) return;
  alarms++;
  red = 1.2;
  shake = 0.3;
  for (const wait of [0, 0.25, 0.5]) sound.tone(880, 620, 0.22, 0.2, "square", wait);
  showDials();
  if (alarms >= ALARMS[kit.skill]) return end("caught", 1.6);
  talk(pup.name, says, 1.8);
  pup.safe = 2;
  pup.isRushing = false;
  // Back to the middle of the room he was in.
  const from = [Math.round(pup.x), Math.round(pup.y)];
  pup.path = [];
  const way = wayAt(...from);
  const start = way >= 0 ? middleOf(pup.room) : from;
  pup.path =
    findPath(
      pup.name,
      from,
      tilesIn(pup.room).sort((a, b) => farFromTrouble(b) - farFromTrouble(a))[0] ?? start,
      (i) => canPass(pup.name, i),
    ) ?? [];
}
const farFromTrouble = ([x, y]) =>
  Math.min(
    ...robots.map((one) => Math.hypot(one.x - x, one.y - y)),
    ...plan.ways
      .filter((way, i) => way.kind === "camera" && !ways[i].isOpen)
      .map(({ tile }) => Math.hypot(tile[0] - x, tile[1] - y)),
    9,
  );

// ----- THE END -----
function end(kind, seconds) {
  ending = { kind, seconds, all: seconds };
  hush();
  $("pups")?.remove();
  if (kind === "vault") {
    sound.win();
    sound.hiss(200, 0.8, 0.4);
  } else sound.bad();
}
function finishUp(seconds) {
  ending.seconds -= seconds;
  if (ending.seconds > 0) return;
  const { kind } = ending;
  ending = null;
  if (kind !== "vault") {
    kit.run.quiet = 0;
    return kit.lost(
      kind === "guard"
        ? {
            heading: "The guard's here",
            lines: "He gave them each a biscuit and walked them out. Same building. Be quicker.",
          }
        : { heading: "Busted", lines: "That's too many alarms. Same building, same traps. Go again." },
    );
  }
  const isQuiet = alarms === 0;
  kit.run.quiet = isQuiet ? kit.run.quiet + 1 : 0;
  earn(
    POINTS.vault + (isQuiet ? POINTS.quiet : 0) + (left === Infinity ? 0 : Math.round(left) * POINTS.second),
  );
  builtFor = "";
  kit.won({
    heading: isQuiet ? "Not a sound" : alarms > 2 ? "That was loud" : "They're in",
    lines: `${treats} ${treats === 1 ? "treat" : "treats"} on the way in, and a vault full after that.${alarms ? ` ${alarms} ${alarms === 1 ? "alarm" : "alarms"}.` : ""}`,
    points,
  });
}

// =====================================================================
// WORDS AND BUTTONS
// =====================================================================
function earn(much, pup) {
  points += much;
  kit.showScore(points);
  if (pup) floats.push({ text: `+${much}`, x: pup.x, y: pup.y, time: 0 });
}
let floats = [];
function showDials() {
  const clock =
    left === Infinity
      ? ""
      : `${Math.floor(Math.max(0, left) / 60)}:${String(Math.floor(Math.max(0, left) % 60)).padStart(2, "0")}`;
  const lights = Array.from(
    { length: ALARMS[kit.skill] },
    (_, i) => `<u class="${i < alarms ? "on" : ""}"></u>`,
  ).join("");
  const words = `<span class="clock ${left < 15 ? "late" : ""}">${clock}</span><span class="alarms" aria-label="Alarms">${lights}</span>`;
  if ($("right").innerHTML !== words) $("right").innerHTML = words;
}
let bubble = null;
function talk(who, words, seconds) {
  bubble = { who, until: time + seconds };
  const box =
    $("bubble") ?? document.body.appendChild(Object.assign(document.createElement("div"), { id: "bubble" }));
  box.textContent = words;
  box.hidden = false;
}
const hush = () => {
  bubble = null;
  $("bubble")?.remove();
};
const FACES = { harrison: "harrison", dusty: "dusty", cody: "cody" };
function showPups() {
  const box =
    $("pups") ?? document.body.appendChild(Object.assign(document.createElement("div"), { id: "pups" }));
  if (!box.children.length) {
    box.innerHTML = PUPS.map(
      (who) =>
        `<button data-pup="${who}" class="${who}"><img src="../kit/crew/${FACES[who]}.webp" alt=""><b>${who}</b><span>${TRICKS[who]}</span><i></i></button>`,
    ).join("");
    for (const button of box.children) button.addEventListener("click", () => choose(button.dataset.pup));
  }
  for (const button of box.children) button.setAttribute("aria-pressed", button.dataset.pup === chosen);
}
function restButtons() {
  for (const button of $("pups")?.children ?? []) {
    const who = button.dataset.pup;
    const all = who === "cody" ? SNIFF.rest[kit.skill] + SNIFF.seconds : ZOOMIES.seconds + ZOOMIES.rest;
    button.querySelector("i").style.width = `${Math.round(((rests[who] ?? 0) / all) * 100)}%`;
  }
}

// =====================================================================
// DRAWING
// =====================================================================
// The start page shows a small building with the three of them in front.
function makeStartBoard() {
  plan = makePlan(6, 0.1, 0);
  builtFor = "";
  made = board.buildBoard(plan, 0);
  board.holdPups();
  ways = plan.ways.map(() => ({ isOpen: false, part: 0 }));
  things = [];
  robots = [];
  ending = null;
}
function draw(pen, wide, high, isPlaying) {
  if (!made) return;
  const now = performance.now() / 1000;
  const isSide = wide > high;
  const free = isPlaying
    ? isSide
      ? { left: 14, right: wide - 178, top: 54, bottom: high - 10 }
      : { left: 8, right: wide - 8, top: 78, bottom: high - ($("pups")?.offsetHeight ?? 130) - 10 }
    : isSide
      ? { left: 0, right: wide * 0.5, top: 135, bottom: high - 55 }
      : { left: -30, right: wide + 30, top: 150, bottom: high * 0.72 };
  board.aim(wide, high, free, now, !isPlaying);
  plan.ways.forEach((way, i) => {
    made.ways[i].open(ways[i].part, now);
    if (!isPlaying && way.kind === "camera")
      made.ways[i].look(way.tile[0], way.tile[1] + Math.sin(now), 0.8, false);
  });
  made.vault.turn(now);
  made.vault.open(ending?.kind === "vault" ? 1 - ending.seconds / ending.all : 0);
  made.things.forEach((mesh, i) => {
    mesh.position.y = 0.34 + Math.sin(now * 2.5 + i) * 0.06;
    mesh.rotation.y = now * 1.4 + i;
  });
  drawPups(now, isPlaying);
  board.showPaws(isPlaying && trailSeconds > 0 ? trail : [], now);
  board.dimLights(isPlaying ? (red > 0 ? Math.abs(Math.sin(now * 10)) * 0.8 : 0) : 0);
  board.show();
  pen.clearRect(0, 0, wide, high);
  if (red > 0) {
    pen.fillStyle = `rgba(255, 20, 30, ${0.28 * Math.abs(Math.sin(now * 8))})`;
    pen.fillRect(0, 0, wide, high);
  }
  if (!isPlaying) return;
  drawWords(pen);
  restButtons();
  showHand(pen, now);
}
function drawPups(now, isPlaying) {
  PUPS.forEach((who, i) => {
    const toy = board.pup(who);
    if (!isPlaying) {
      const hop = Math.max(0, Math.sin(now * 2.4 + i * 2)) ** 8 * 0.35;
      toy.group.scale.setScalar(1.45);
      toy.group.position.set(4 + (i - 1) * 2.2, hop, 1.6 - (i === 1 ? -0.6 : 0));
      toy.ring.visible = toy.box.visible = false;
      toy.picture.visible = true;
      toy.picture.scale.x = toy.picture.scale.y;
      toy.tilt.rotation.z = Math.sin(now * 1.6 + i) * 0.04;
      return;
    }
    const pup = pups[who];
    const isMoving = pup.path.length > 0 && !pup.isHiding;
    toy.group.scale.setScalar(1);
    const jolt = shake > 0 ? Math.sin(now * 90) * 0.03 : 0;
    toy.group.position.set(
      pup.x + jolt,
      pup.hop + (isMoving ? Math.abs(Math.sin(pup.walk * 5.5)) * 0.09 : 0),
      -pup.y,
    );
    toy.tilt.rotation.z = isMoving ? Math.sin(pup.walk * 5.5) * 0.13 : Math.sin(now * 2 + i) * 0.02;
    if (pup.zoom > 0 || pup.isRushing) toy.tilt.rotation.z -= pup.flip * 0.28; // leaning into it
    toy.box.visible = !!pup.isHiding;
    toy.picture.visible = !pup.isHiding && !(pup.safe > 0 && Math.floor(now * 12) % 2);
    toy.ring.visible = who === chosen && !ending;
    toy.ring.scale.setScalar(1 + Math.sin(now * 5) * 0.07);
    if (ending?.kind === "vault") toy.group.position.y += Math.abs(Math.sin(now * 7 + i)) * 0.4;
  });
}
function drawWords(pen) {
  for (const one of floats) one.time += 1 / 60;
  floats = floats.filter((one) => one.time < 1);
  pen.textAlign = "center";
  pen.font = '26px "Luckiest Guy", sans-serif';
  pen.lineJoin = "round";
  for (const { text, x, y, time: age } of floats) {
    const at = board.spotOf(x, y);
    at.y -= 50 + age * 30;
    pen.globalAlpha = clamp(2 - age * 2);
    pen.lineWidth = 7;
    pen.strokeStyle = "#1a0d2e";
    pen.fillStyle = "#ffe14a";
    pen.strokeText(text, at.x, at.y);
    pen.fillText(text, at.x, at.y);
  }
  pen.globalAlpha = 1;
  const box = $("bubble");
  if (!bubble || !box) return;
  if (time > bubble.until) return hush();
  const pup = pups[bubble.who];
  const at = board.headOf(bubble.who);
  const half = box.offsetWidth / 2 + 8;
  box.style.left = `${clamp(at.x, half, kit.size.wide - half)}px`;
  box.style.top = `${Math.max(84 + box.offsetHeight, at.y - 8)}px`;
}
// On the first levels a hand shows you the first move.
function showHand(pen, now) {
  if (kit.level > 3 || moves > 0 || ending) return;
  const i = plan.ways.findIndex((way) => way.a === plan.start[0] || way.b === plan.start[0]);
  const { kind, tile, a, b } = plan.ways[i];
  const who = BLOCKS[kind]?.who ?? chosen;
  if (who !== chosen) {
    const button = document.querySelector(`[data-pup="${who}"]`).getBoundingClientRect();
    return drawHand(pen, button.left + button.width / 2, button.top + 20, "tap", now);
  }
  const room = a === plan.start[0] ? b : a;
  const [x, y] = middleOf(room);
  const at = board.spotOf(tile[0] === x ? x : x, y);
  drawHand(pen, at.x, at.y, "tap", now);
}

const kit = begin(game);
