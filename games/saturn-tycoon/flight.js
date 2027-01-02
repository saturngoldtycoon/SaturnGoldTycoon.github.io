// =====================================================================
// FLIGHT — everything that happens between two ports
// =====================================================================
// Places in space are a and v: a goes across, v goes along (see art.js).
// Every thing out there is { kind, a, v, da, dv, size, hp }, where da and dv
// are how fast it moves. HOW_IT_WORKS says what each kind does.
import { sound, clamp, mix, between, pick, oneOf } from "../kit/kit.js";
import { acrossSize, alongSize, isSide } from "./art.js";
import { BOSS_EVERY, TAX_SHIPS } from "./business.js";

// ----- NUMBERS YOU CAN CHANGE -----
// Each list is for Simple, Normal and Genius.
const HULL = [5, 4, 3]; // hits you can take
const CROWDED = [0.9, 1.1, 1.3]; // how much is out there
const CLIMB = 0.85; // below 1, it gets hard sooner
const FIGHT_SECONDS = [34, 28, 25]; // how long the Tax Man stays before he gets away
const SAFE_SECONDS = 1.3; // after a hit, nothing can hurt you for this long
const POINTS = { rock: 10, pirate: 60, crate: 25, bullet: 0, boss: 1000, gift: 20 };
const MOST_COMBO = 9;
// How much of the cargo breaks when you get hit.
const BREAKS = { parcels: 0.12, ore: 0.08, glass: 0.34, goat: 0.15, fireworks: 1, box: 0.1 };
// What is out there in each place. Bigger numbers show up more.
const OUT_THERE = [
  { rock: 10 },
  { rock: 9, ice: 5 },
  { rock: 8, ice: 2, moon: 2.2 },
  { rock: 7, moon: 0.8, pirate: 4 },
  { rock: 7, pirate: 2, bolt: 3, ice: 1 },
  { rock: 8, pirate: 2.6, bolt: 1.6, moon: 1, ice: 2 },
];
// ...and from these levels on, they can show up anywhere.
const ANYWHERE = { ice: 7, pirate: 8, moon: 10, bolt: 14 };
export const GIFT_NAMES = { shield: "SHIELD", wrench: "FIXED", double: "DOUBLE POINTS", bomb: "BOOM" };

let f = null; // this flight
let tell = {}; // what the game wants to hear about: note, earn, hit, arrived, towed

// Upright, you start above the radio, with room behind you for the other ships.
const startsAt = () => (isSide() ? 52 : 74);
export const flightNow = () => f;
export function startFlight({ job, parts, helpers, level, place, hard: hardness, skill, tax }, listeners) {
  const hard = hardness ** CLIMB;
  tell = listeners;
  const A = acrossSize();
  const hull = HULL[skill] + parts.hull;
  f = {
    job,
    parts,
    level,
    skill,
    tax, // { ship, isGold, money }: what the Tax Man brings, and what he takes
    place,
    hard,
    helpers,
    ship: { a: A / 2, v: startsAt(), goA: A / 2, goV: startsAt(), tilt: 0 },
    hull,
    mostHull: hull,
    safe: 0,
    cargo: 1, // 1 is perfect, 0 is a box of crumbs
    time: 0,
    far: 0,
    seconds: mix(36, 56, hard),
    things: [],
    shots: [],
    booms: [],
    nextThing: 1.2,
    nextCrate: 3,
    nextGift: between(3, 5),
    nextShot: 0,
    danger: job.road.danger * CROWDED[skill] * mix(0.8, 1.95, hard),
    combo: 0,
    double: 0,
    sparkle: 0,
    shield: parts.shield > 0,
    shieldWait: 0,
    heals: 1 + parts.heal, // times Curia can heal you on this trip
    pull: { a: 0, v: 0 },
    isBossLevel: level % BOSS_EVERY === 0,
    arriving: 0, // seconds since you got there
    boss: null,
    hits: 0,
    zaps: [], // lightning you can see right now
    curia: { a: A * 0.8, v: startsAt(), wait: 3 },
    popcorn: 9, // seconds until Cody throws you something
    hammer: 5, // seconds until Mjolnir throws again
    wolf: { wait: 4, target: null, part: 0 }, // Fenrir jumps on things
    isOver: false,
  };
}
export const endFlight = () => (f = null);
// Your finger moved this much. The ship follows, so your thumb never covers it.
export function steer(da, dv) {
  const edge = isSide() ? 36 : 10; // sideways, the hearts are up there
  f.ship.goA = clamp(f.ship.goA + da, edge, acrossSize() - 10);
  f.ship.goV = clamp(f.ship.goV + dv, isSide() ? 24 : startsAt() - 8, alongSize() * 0.72);
}

// =====================================================================
// WHAT EACH KIND DOES
// =====================================================================
const HOW_IT_WORKS = {
  rock: { hurts: true, canShoot: true },
  ice: { hurts: true, canShoot: true }, // splits in two
  pirate: {
    hurts: true,
    canShoot: true,
    move(one, seconds) {
      one.a = clamp(one.middle + Math.sin(one.time * 1.7) * 26, 10, acrossSize() - 10);
      one.reload -= seconds;
      if (one.reload > 0 || one.v < f.ship.v + 60) return;
      one.reload = mix(2.2, 0.9, f.hard);
      shootAt(one, 0);
    },
  },
  bullet: { hurts: true },
  crate: { helps: true, isLight: true },
  gift: { helps: true, isLight: true },
  moon: {
    hurts: true,
    stays: true,
    // It pulls on you. Closer pulls harder.
    move(one, seconds) {
      const da = one.a - f.ship.goA,
        dv = one.v - f.ship.goV;
      const far = Math.hypot(da, dv);
      if (far > one.reach) return;
      const pull = mix(38, 6, far / one.reach) * seconds;
      steer((da / far) * pull, (dv / far) * pull * 0.5);
    },
  },
  bolt: {
    // lightning: a dotted line, then the real thing
    stays: true,
    move(one) {
      one.v = alongSize();
      const isOn = one.time > one.warns;
      if (isOn && !one.isOn) sound.hiss(1800, 0.35, 0.35);
      one.isOn = isOn;
      if (isOn && Math.abs(one.a - f.ship.a) < 8) hurt();
      if (one.time > one.warns + 0.4) one.isGone = true;
    },
  },
  boss: { hurts: true, canShoot: true, stays: true, move: moveBoss },
};

// =====================================================================
// PUTTING THINGS OUT THERE
// =====================================================================
const speed = () => mix(66, 116, f.hard) * mix(0.85, 1.1, f.danger / 1.8);
function add(kind, more) {
  const one = {
    kind,
    a: between(10, acrossSize() - 10),
    v: alongSize() + 20,
    da: 0,
    dv: -speed(),
    size: 6,
    hp: 1,
    time: 0,
    flash: 0,
    ...more,
  };
  f.things.push(one);
  return one;
}
const tough = (hp) => Math.ceil(hp * mix(1, 3.5, f.hard)); // things get tougher, and so does your laser
const MAKE = {
  rock() {
    const size = oneOf([4, 4, 6, 6, 6, 9, 9, 13]);
    // Half the rocks come right at you, so you can't just sit in a corner.
    const a =
      Math.random() < 0.5
        ? clamp(f.ship.a + between(-14, 14), 8, acrossSize() - 8)
        : between(8, acrossSize() - 8);
    add("rock", {
      a,
      size,
      look: pick(0, 2),
      hp: tough({ 4: 1, 6: 2, 9: 4, 13: 7 }[size]),
      da: between(-9, 9),
      dv: -speed() * between(0.8, 1.25),
    });
  },
  ice: () => add("ice", { size: 11, look: pick(0, 2), hp: tough(3), da: between(-7, 7) }),
  pirate() {
    const middle = between(30, acrossSize() - 30);
    add("pirate", { middle, size: 6, hp: tough(3), dv: -speed() * 0.55, reload: 1 });
  },
  moon() {
    if (f.things.some((one) => one.kind === "moon")) return MAKE.rock();
    const size = pick(13, 18);
    add("moon", {
      a: oneOf([between(8, 30), acrossSize() - between(8, 30)]),
      v: alongSize() + 50,
      size,
      reach: size * 3.6,
      dv: -speed() * 0.7,
      hp: 1,
    });
  },
  bolt() {
    sound.tone(1400, 900, 0.15, 0.06, "square");
    add("bolt", {
      a: clamp(f.ship.a + between(-20, 20), 8, acrossSize() - 8),
      dv: 0,
      size: 0,
      warns: mix(1.3, 0.85, f.hard),
    });
  },
};
function byWeight(list) {
  let left = Math.random() * Object.values(list).reduce((a, b) => a + b, 0);
  return Object.keys(list).find((kind) => (left -= list[kind]) <= 0) ?? "rock";
}
function fillSpace(seconds) {
  const isNearlyThere = f.time > f.seconds - 3;
  if (f.boss || isNearlyThere) return;
  if ((f.nextThing -= seconds) <= 0) {
    f.nextThing = (mix(f.level === 1 ? 1.5 : 0.9, 0.29, f.hard) / f.danger) * between(0.6, 1.4);
    const list = { ...OUT_THERE[f.place] };
    for (const [kind, from] of Object.entries(ANYWHERE))
      if (f.level >= from) list[kind] = Math.max(list[kind] ?? 0, f.level === from ? 5 : kind === "ice" ? 3 : 1.3); // a new one shows up a lot
    MAKE[byWeight(list)]();
  }
  if ((f.nextCrate -= seconds) <= 0) {
    f.nextCrate = between(2.2, 4.5);
    const a = between(16, acrossSize() - 16);
    for (let i = 0; i < pick(1, 3); i++)
      add("crate", { a: a + Math.sin(i) * 9, v: alongSize() + 10 + i * 16, dv: -speed() * 0.8 });
  }
  if ((f.nextGift -= seconds) <= 0) {
    f.nextGift = between(7, 11);
    addGift();
  }
}
const addGift = (more) =>
  add("gift", {
    what: f.hull < f.mostHull && Math.random() < 0.45 ? "wrench" : oneOf(Object.keys(GIFT_NAMES)),
    size: 9,
    dv: -speed() * 0.6,
    ...more,
  });
function shootAt(one, turn) {
  const angle = Math.atan2(f.ship.a - one.a, f.ship.v - one.v) + turn;
  const fast = mix(64, 118, f.hard);
  f.things.push({
    kind: "bullet",
    a: one.a,
    v: one.v - (one.kind === "boss" ? 26 : 8),
    da: Math.sin(angle) * fast,
    dv: Math.cos(angle) * fast,
    size: 2,
    hp: 1,
    time: 0,
    flash: 0,
  });
  sound.tone(500, 250, 0.1, 0.06, "square");
}

// =====================================================================
// THE TAX MAN
// =====================================================================
function callBoss() {
  const { ship, isGold, money } = f.tax;
  const hp = Math.round(mix(16, 480, f.hard) * (isGold ? 1.2 : 1));
  f.boss = add("boss", {
    a: acrossSize() / 2,
    v: alongSize() + 34,
    size: 20,
    hp,
    mostHp: hp,
    dv: 0,
    reload: 2,
    turn: 0,
    number: ship,
    isGold,
    stays: FIGHT_SECONDS[f.skill],
  });
  tell.note(TAX_SHIPS[ship].name, "rose", 2);
  tell.taxed(money);
  [110, 104, 98].forEach((pitch, i) => sound.tone(pitch, pitch, 0.3, 0.2, "sawtooth", i * 0.3));
}
const bossHome = () => alongSize() * (isSide() ? 0.84 : 0.69);
// Every ship has its own fight. Each of these runs when its reload is over.
const FIGHTS = [
  // The Audit sends letters, in fans.
  function audit(one) {
    one.reload = mix(1.8, 0.8, f.hard);
    const fans = one.turn % 3 === 0 ? Math.round(mix(1, 3, f.hard)) : one.turn % 2 ? 0 : 1;
    for (let i = -fans; i <= fans; i++) shootAt(one, i * 0.34);
  },
  // The Repo Rig lines up with you, then drops the hook.
  function repoRig(one) {
    one.reload = mix(3, 2, f.hard);
    one.hook = { a: f.ship.a, time: 0, warns: mix(1.1, 0.7, f.hard) };
    sound.tone(700, 500, 0.15, 0.08, "square");
  },
  // The Cold Call pushes a wall of ice with one gap in it.
  function coldCall(one) {
    one.reload = mix(3.2, 1.9, f.hard);
    const gap = clamp(f.ship.a + between(-36, 36), 22, acrossSize() - 22);
    for (let a = 6; a < acrossSize(); a += 13)
      if (Math.abs(a - gap) > mix(22, 17, f.hard))
        add("rock", {
          a,
          v: one.v - 16,
          size: 6,
          isIce: true,
          look: pick(0, 2),
          hp: tough(3),
          da: 0,
          dv: -speed() * 0.75,
        });
    sound.hiss(300, 0.4, 0.3);
  },
  // The Late Fee calls the lightning down. You see the dots first.
  function lateFee(one) {
    one.reload = mix(2.4, 1.3, f.hard);
    for (let i = 0; i < Math.round(mix(1, 3, f.hard)); i++) MAKE.bolt();
    if (one.turn % 2) shootAt(one, 0);
  },
  // The Loophole lets pirates in.
  function loophole(one) {
    one.reload = mix(1.7, 0.9, f.hard);
    const friends = f.things.filter((other) => other.kind === "pirate").length;
    if (one.turn % 4 === 1 && friends < 2) MAKE.pirate();
    else for (const turn of [-0.14, 0.14]) shootAt(one, turn);
  },
  // Offshore shakes, then charges.
  function offshore(one) {
    one.reload = mix(4.2, 2.9, f.hard);
    one.charge = { time: 0, warns: mix(1, 0.6, f.hard) };
    sound.tone(330, 250, 0.5, 0.2, "sawtooth"); // baaa
  },
];
function moveBoss(one, seconds) {
  const home = bossHome();
  one.stays -= seconds;
  if (one.stays < 0 && !one.charge && !one.hook) return getAway(one, seconds);
  if (one.stays < 8 && !one.isLeaving) {
    one.isLeaving = true;
    tell.leaving();
  }
  if (one.charge) return charge(one, seconds, home);
  one.v += (home - one.v) * Math.min(1, seconds * 1.6);
  if (one.hook) dropHook(one, seconds);
  else
    one.a =
      acrossSize() / 2 +
      Math.sin((one.swing = (one.swing ?? 0) + seconds) * mix(0.7, 1.15, f.hard)) * (acrossSize() / 2 - 30);
  if ((one.reload -= seconds) > 0) return;
  one.turn++;
  FIGHTS[one.number](one);
}
// He leaves with your money.
function getAway(one, seconds) {
  one.v += (40 + (one.hurry = (one.hurry ?? 0) + seconds * 160)) * seconds;
  if (one.v < alongSize() + 40) return;
  one.isGone = true;
  f.boss = null;
  f.isBossBeaten = true; // he won't be back on this trip
  f.seconds = Math.max(f.seconds, f.time + 2);
  tell.gotAway();
}
// The hook: first a dotted line, then it comes down and goes back up.
function dropHook(one, seconds) {
  const { hook } = one;
  hook.time += seconds;
  one.a += (hook.a - one.a) * Math.min(1, seconds * 6);
  const falling = (hook.time - hook.warns) / 0.9; // 0 to 1, down and back up
  hook.v = one.v - 30 - Math.sin(clamp(falling) * Math.PI) * (one.v - 46);
  hook.isOut = falling > 0;
  if (hook.isOut && Math.abs(one.a - f.ship.a) < 9 && hook.v < f.ship.v + 8) hurt();
  if (falling < 1) return;
  one.hook = null;
}
function charge(one, seconds, home) {
  const { charge } = one;
  charge.time += seconds;
  if (charge.time < charge.warns) {
    one.a += (f.ship.a - one.a) * Math.min(1, seconds * 3);
    return;
  }
  const falling = (charge.time - charge.warns) / mix(1.5, 1, f.hard);
  one.v = home - Math.sin(clamp(falling) * Math.PI) * (home - 20);
  if (falling >= 1) one.charge = null;
}

// =====================================================================
// YOUR GUN
// =====================================================================
function shoot(seconds) {
  if ((f.nextShot -= seconds) > 0) return;
  const { laser } = f.parts;
  f.nextShot = 0.34 - laser * 0.025;
  const { a, v } = f.ship;
  const guns = laser >= 5 ? [-6, 0, 6] : laser >= 2 ? [-4, 4] : [0];
  for (const side of guns) f.shots.push({ a: a + side, v: v + 10, power: 1 });
  // The others take turns, so ten ships hit harder than two, but not five times as hard.
  f.volley = (f.volley ?? 0) + 1;
  helperSpots().forEach(
    (spot, i) => (f.volley + i) % 3 === 0 && f.shots.push({ a: spot.a, v: spot.v + 6, power: 1 }),
  );
  sound.tone(900, 500, 0.05, 0.03, "square");
}
// Every other ship you own flies with you, in a V.
// The first one is Mjolnir, the second one is Fenrir, and the fourth one is Cody.
const V_SHAPE = [
  [-17, -8],
  [17, -8],
  [-30, -17],
  [30, -17],
  [-43, -26],
  [43, -26],
  [-16, -27],
  [16, -27],
  [0, -38],
];
export const helperSpots = () =>
  V_SHAPE.slice(0, f.helpers).map(([a, v], i) => ({
    a: f.ship.a + a - f.ship.tilt * i * 0.6,
    v: f.ship.v + v + Math.sin(f.time * 3 + i * 1.3) * 2,
  }));

// ----- WHAT THE NAMED SHIPS DO -----
const REST = { mjolnir: 7, fenrir: 5.5, curia: 1.2 };
const canHit = (one) =>
  HOW_IT_WORKS[one.kind].canShoot && !one.isGone && one.v < alongSize() - 4 && one.v > f.ship.v;
const closest = (to, list) =>
  list.sort((x, y) => Math.hypot(x.a - to.a, x.v - to.v) - Math.hypot(y.a - to.a, y.v - to.v))[0];
function hitHard(one, hp) {
  one.hp -= tough(hp);
  one.flash = 0.1;
  if (one.hp <= 0) breakUp(one);
}
// Curia flies with you once you buy healing. Before that, she comes when you call her.
export const isCuriaHere = () => f.parts.heal > 0 || f.sparkle > 0;
function moveCrew(seconds) {
  const { curia, wolf, ship } = f;
  for (const zap of f.zaps) zap.age += seconds;
  f.zaps = f.zaps.filter((zap) => zap.age < 0.22);
  // Curia stays on the side with more room. She comes closer to heal you.
  const side = f.sparkle > 0 ? 12 : 31;
  const goal = {
    a: ship.a + (ship.a > acrossSize() / 2 ? -side : side),
    v: ship.v + 15 + Math.sin(f.time * 2) * 2,
  };
  curia.a += (goal.a - curia.a) * Math.min(1, seconds * 4);
  curia.v += (goal.v - curia.v) * Math.min(1, seconds * 4);
  // She zaps bullets that get too close to you.
  if (f.parts.heal > 0 && (curia.wait -= seconds) <= 0) {
    const bullet = f.things.find(
      (one) => one.kind === "bullet" && !one.isGone && Math.hypot(one.a - ship.a, one.v - ship.v) < 30,
    );
    if (bullet) {
      bullet.isGone = true;
      curia.wait = REST.curia * mix(1, 2.2, f.hard);
      f.zaps.push({ from: [curia.a, curia.v + 5], to: [bullet.a, bullet.v], age: 0, color: "rose" });
      sound.tone(1200, 700, 0.12, 0.08, "sawtooth");
    }
  }
  const spots = helperSpots();
  // Mjolnir throws lightning at the closest thing.
  if (f.helpers >= 1 && (f.hammer -= seconds) <= 0) {
    const one = closest(ship, f.things.filter(canHit));
    if (one) {
      f.hammer = REST.mjolnir;
      f.zaps.push({ from: [spots[0].a, spots[0].v + 6], to: [one.a, one.v], age: 0, color: "sky" });
      hitHard(one, 6);
      sound.hiss(900, 0.25, 0.25);
    }
  }
  // Cody throws you something useful, from wherever he is.
  if (f.helpers >= 4 && (f.popcorn -= seconds) <= 0 && !f.boss?.isLeaving) {
    f.popcorn = between(12, 16);
    addGift({ a: spots[3].a, v: ship.v + 70, dv: -24 });
    tell.because("thrown");
  }
  // Fenrir jumps on something, bites it, and comes back.
  if (f.helpers < 2) return;
  if (wolf.target) {
    wolf.part += seconds * 2.6;
    if (wolf.part >= 0.5 && !wolf.hasBitten) {
      wolf.hasBitten = true;
      if (!wolf.target.isGone) hitHard(wolf.target, 5);
      sound.tone(160, 90, 0.16, 0.2, "sawtooth");
    }
    if (wolf.part >= 1) Object.assign(wolf, { target: null, part: 0, wait: REST.fenrir, hasBitten: false });
  } else if ((wolf.wait -= seconds) <= 0) wolf.target = closest(ship, f.things.filter(canHit)) ?? null;
}
// Where Fenrir is: next to you, or on top of something.
export function wolfSpot(home) {
  const { target, part } = f.wolf;
  if (!target) return home;
  const out = Math.sin(part * Math.PI);
  return { a: mix(home.a, target.a, out), v: mix(home.v, Math.max(target.v, home.v), out) };
}

function moveShots(seconds) {
  for (const shot of f.shots) {
    shot.v += 260 * seconds;
    if (shot.v > alongSize() + 6) shot.isGone = true;
    const hit = f.things.find(
      (one) =>
        HOW_IT_WORKS[one.kind].canShoot &&
        !one.isGone &&
        Math.abs(shot.a - one.a) < (one.kind === "boss" ? 30 : one.size + 2) &&
        Math.abs(shot.v - one.v) < one.size + 4,
    );
    if (!hit) continue;
    shot.isGone = true;
    hit.hp -= shot.power;
    hit.flash = hit.kind === "boss" ? 0.03 : 0.07;
    if (hit.hp <= 0) breakUp(hit);
  }
  f.shots = f.shots.filter((shot) => !shot.isGone);
}
function breakUp(one) {
  one.isGone = true;
  boom(one.a, one.v, one.size + 5);
  sound.hiss(one.size > 8 ? 220 : 500, 0.25, 0.22);
  f.combo = Math.min(MOST_COMBO, f.combo + 0.25);
  if (f.combo >= 6) tell.because("combo");
  if (one.kind === "pirate") tell.because("pirate");
  const points = one.kind === "rock" ? one.size * 2 : (POINTS[one.kind] ?? 30);
  earn(points, one);
  if (one.kind === "ice")
    for (const side of [-1, 1])
      add("rock", {
        a: one.a + side * 5,
        v: one.v,
        size: 6,
        look: pick(0, 2),
        hp: tough(1),
        da: side * 24,
        dv: one.dv,
      });
  if (one.kind === "pirate") add("crate", { a: one.a, v: one.v, dv: -speed() * 0.7 });
  if (one.kind === "boss") {
    f.things = f.things.filter((other) => other.kind !== "bullet");
    f.boss = null;
    f.isBossBeaten = true;
    f.seconds = f.time + 3;
    for (let i = 0; i < 6; i++)
      add("crate", {
        a: one.a + between(-26, 26),
        v: one.v + between(-10, 14),
        dv: -speed() * between(0.6, 1),
      });
    tell.note("TAX REFUND!", "lime", 2);
    tell.beatBoss();
  }
}
const earn = (points, at) =>
  tell.earn(Math.round(points * (1 + Math.floor(f.combo))) * (f.double > 0 ? 2 : 1), at);
const boom = (a, v, size) => f.booms.push({ a, v, size, age: 0 });

// =====================================================================
// GETTING HIT, AND GETTING HELP
// =====================================================================
function hurt() {
  if (f.safe > 0 || f.isOver) return;
  f.safe = SAFE_SECONDS;
  f.combo = 0;
  if (f.shield) {
    f.shield = false;
    f.shieldWait = 24 - f.parts.shield * 2;
    sound.tone(900, 300, 0.3, 0.2, "sine");
    tell.because("shield");
    return tell.note("SHIELD GONE", "ice");
  }
  f.hull--;
  f.hits++;
  const { kind } = f.job;
  const was = f.cargo;
  f.cargo = Math.max(0, f.cargo - BREAKS[kind]);
  boom(f.ship.a, f.ship.v, 12);
  sound.bad();
  tell.hit();
  if (kind === "fireworks" && was > 0) {
    tell.note("THERE GO THE FIREWORKS", "lemon", 2);
    for (let i = 0; i < 12; i++)
      boom(between(10, acrossSize() - 10), between(40, alongSize() - 20), pick(10, 20));
    clearSpace();
  } else
    tell.note(
      { glass: was > 0 ? "CRASH! TINKLE." : "OUCH", goat: "BAAAA!", box: "IT GROWLED" }[kind] ?? "OUCH",
      "rose",
    );
  if (f.hull > 0) return;
  f.isOver = true;
  boom(f.ship.a, f.ship.v, 22);
  tell.towed();
}
// Blows up everything you could have shot. A boss just gets annoyed.
function clearSpace() {
  for (const one of [...f.things]) {
    if (one.kind === "boss") one.hp = Math.max(1, one.hp - 20);
    else if (HOW_IT_WORKS[one.kind].hurts && one.kind !== "moon") {
      one.isGone = true;
      boom(one.a, one.v, one.size + 5);
      earn(5, one);
    }
  }
}
const OPEN = {
  shield() {
    f.shield = true;
  },
  wrench() {
    f.hull = Math.min(f.mostHull, f.hull + 1);
  },
  double() {
    f.double = 9;
  },
  bomb: clearSpace,
};
function grab(one) {
  one.isGone = true;
  if (one.kind === "crate") {
    f.combo = Math.min(MOST_COMBO, f.combo + 0.5);
    sound.tone(600 + f.combo * 60, 900 + f.combo * 60, 0.08, 0.14, "square");
    tell.foundCrate(one);
    return earn(POINTS.crate, one);
  }
  OPEN[one.what]();
  tell.because("gift");
  sound.good();
  tell.note(GIFT_NAMES[one.what], "lemon");
  earn(POINTS.gift, one);
}

// ----- CURIA CHARM: tap her and she fixes you -----
const HEALS = 2; // hearts
export function callCuria() {
  if (!f || f.isOver || f.heals <= 0 || f.hull >= f.mostHull) return false;
  f.heals--;
  f.hull = Math.min(f.mostHull, f.hull + HEALS);
  f.sparkle = 0.9; // purple lightning around the ship
  [523, 659, 880, 1319].forEach((pitch, i) => sound.tone(pitch, pitch * 1.02, 0.3, 0.14, "sine", i * 0.07));
  return true;
}

// ----- THE BOX THAT SAYS DO NOT OPEN -----
const INSIDE = [
  { says: "A GIFT!", run: () => addGift({ a: f.ship.a, v: f.ship.v + 50, dv: -20 }) },
  { says: "IT'S A BOMB. LUCKY.", run: clearSpace },
  {
    says: "PIRATES?!",
    run: () => {
      for (let i = 0; i < 2; i++) MAKE.pirate();
    },
  },
  {
    says: "ROCKS. WHY ROCKS.",
    run: () => {
      for (let i = 0; i < 5; i++) MAKE.rock();
    },
  },
  {
    says: "A SMALLER BOX",
    run: () => {
      f.boxIsOpen = false;
    },
  },
  {
    says: "CRATES!",
    run: () => {
      for (let i = 0; i < 7; i++) add("crate", { v: alongSize() + i * 9 });
    },
  },
];
export function openBox() {
  if (f.boxIsOpen || f.isOver) return;
  f.boxIsOpen = true;
  const inside = oneOf(INSIDE);
  inside.run();
  tell.note(inside.says, "lilac", 1.6);
  sound.tone(200, 900, 0.3, 0.16, "square");
}

// =====================================================================
// ONE MOMENT OF FLYING
// =====================================================================
export function moveFlight(seconds) {
  f.time += seconds;
  f.far += seconds * speed();
  for (const clock of ["safe", "double", "sparkle"]) f[clock] = Math.max(0, f[clock] - seconds);
  for (const one of f.booms) one.age += seconds;
  f.booms = f.booms.filter((one) => one.age < 0.55);
  if (f.isOver) return;
  if (f.parts.shield && !f.shield && (f.shieldWait -= seconds) <= 0) f.shield = true;
  moveShip(seconds);
  if (f.arriving) return dock(seconds);
  fillSpace(seconds);
  shoot(seconds);
  moveCrew(seconds);
  if (f.boss && f.boss.hp < f.boss.mostHp / 2) tell.because("half");
  if (f.time > f.seconds * 0.75 && f.cargo === 1) tell.because("perfect");
  moveShots(seconds);
  for (const one of f.things) moveThing(one, seconds);
  f.things = f.things.filter((one) => !one.isGone);
  if (f.isOver) return;
  if (f.isBossLevel && !f.boss && !f.isBossBeaten && f.time > f.seconds * 0.6) callBoss();
  if (!f.boss && f.time >= f.seconds) {
    f.arriving = 0.001;
    f.things = [];
    f.shots = [];
    tell.arriving();
  }
}
// ----- GETTING THERE -----
// The ship flies itself to the dock. What happens when, in seconds:
export const DOCK = { inPlace: 1.5, crate: 1.9, caught: 2.6, paid: 3.1, done: 4.6 };
export const dockPlace = () => {
  const slide = 1 - (1 - clamp(f.arriving / DOCK.inPlace)) ** 2;
  return { a: acrossSize() / 2, v: mix(alongSize() + 50, alongSize() * (isSide() ? 0.8 : 0.6), slide) };
};
function dock(seconds) {
  const before = f.arriving;
  f.arriving += seconds;
  f.far -= seconds * speed() * 0.9 * clamp(f.arriving / DOCK.inPlace); // slowing down
  f.ship.goA = acrossSize() / 2;
  f.ship.goV = dockPlace().v - 58;
  for (const moment of ["crate", "caught", "paid"])
    if (before < DOCK[moment] && f.arriving >= DOCK[moment]) tell[moment]?.();
  if (f.arriving < DOCK.done) return;
  f.isOver = true;
  tell.arrived();
}
function moveShip(seconds) {
  const { ship, job, parts } = f;
  // The goat walks around, and the ship leans with it.
  if (job.kind === "goat" && !f.arriving)
    steer(Math.sin(f.time * 0.9) * Math.sin(f.time * 0.37) * 34 * seconds, 0);
  const quick = (job.kind === "ore" ? 3.2 : 9) + parts.engine * 1.5;
  const before = ship.a;
  const part = Math.min(1, seconds * quick);
  ship.a += (ship.goA - ship.a) * part;
  ship.v += (ship.goV - ship.v) * part;
  ship.tilt = clamp((ship.a - before) / seconds / 60, -1, 1);
}
function moveThing(one, seconds) {
  const { ship } = f;
  const how = HOW_IT_WORKS[one.kind];
  one.time += seconds;
  one.flash -= seconds;
  one.a += one.da * seconds;
  one.v += one.dv * seconds;
  how.move?.(one, seconds);
  if (one.kind === "rock" && (one.a < one.size || one.a > acrossSize() - one.size))
    one.da = Math.abs(one.da) * (one.a < one.size ? 1 : -1);
  const da = ship.a - one.a,
    dv = ship.v - one.v;
  const far = Math.hypot(da, dv);
  const reach = 14 + f.parts.magnet * 9;
  if (how.isLight && far < reach + 12) {
    const pull = mix(150, 30, far / (reach + 12)) * seconds;
    one.a += (da / far) * pull;
    one.v += (dv / far) * pull;
  }
  if (how.helps && far < 15) return grab(one);
  // You are a little smaller than you look. That's only fair.
  if (how.hurts && far < one.size + 4) {
    hurt();
    if (one.kind === "bullet") one.isGone = true;
    else if (!how.stays) breakUp(one);
  }
  if (one.v < -30 - one.size || Math.abs(one.a - acrossSize() / 2) > acrossSize()) one.isGone = true;
}
