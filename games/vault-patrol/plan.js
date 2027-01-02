// =====================================================================
// PLAN — makes up a building, and makes sure the three pups can rob it
// =====================================================================
// A building is a grid of rooms: c goes across (0 to 6), f is the floor (0 is the bottom).
// A spot is one number: f * WIDE + c.
//
// gates are in the walls between two rooms next to each other:
//   wall    nobody gets through
//   door    open while somebody stands on the button with the same color
//   laser   off for good once somebody pulls the lever with the same color
//   snap    opens and shuts so fast that only Harry can zoom through
//   crack   a cracked wall. Dusty charges through it, and then it's gone for good
// links go from one room to another:
//   ladder  everybody
//   leap    a bouncy bed under a hole in the ceiling. Only Cody can leap that high
//
// solve() plays the whole building in its head. We only keep buildings it can finish,
// and it also gives the hints. It stops at the last treat: then every door opens.
import { pick, oneOf, shuffled } from "../kit/numbers.js";
import { VAULTS } from "./vaults.js";

export const WIDE = 7;
export const PUPS = ["cody", "dusty", "harrison"];
export const HOME = 0; // the vault door, which is the way out
const BESIDE = 1; // the vault door is wide, so the room next to it stays empty
export const colOf = (spot) => spot % WIDE;
export const floorOf = (spot) => Math.floor(spot / WIDE);

// ----- WHO CAN GO WHERE -----
const TAKES_LINK = { ladder: () => true, leap: (who) => who === 0 };
export function isOpen(gate, who, held, state) {
  if (!gate) return true;
  if (gate.kind === "door") return held.has(gate.color);
  if (gate.kind === "laser") return !!(state.levers & (1 << gate.color));
  if (gate.kind === "snap") return who === 2;
  if (gate.kind === "crack") return !!(state.cracks & (1 << gate.number));
  return false; // a wall
}
// A gate has the number of the room on its left.
// The rooms next door that this pup can walk into right now.
export function nextTo(plan, spot, who, held, state) {
  const list = [];
  const c = colOf(spot);
  if (c < WIDE - 1 && isOpen(plan.gates[spot], who, held, state)) list.push({ to: spot + 1, by: "walk" });
  if (c > 0 && isOpen(plan.gates[spot - 1], who, held, state)) list.push({ to: spot - 1, by: "walk" });
  for (const link of plan.links) {
    if (!TAKES_LINK[link.kind](who)) continue;
    if (link.a === spot) list.push({ to: link.b, by: link.kind });
    if (link.b === spot) list.push({ to: link.a, by: link.kind });
  }
  return list;
}
// Which doors are open because of who is standing where.
export function heldDoors(plan, spots) {
  const held = new Set();
  for (const button of plan.buttons) {
    const on = spots.flatMap((spot, who) => (spot === button.spot ? [who] : []));
    if (on.length > (button.isHeavy ? 1 : 0)) held.add(button.color);
  }
  return held;
}
// Everywhere one pup can get to, and how: a map from each spot to the step before it.
export function walkFrom(plan, spot, who, held, state) {
  const from = new Map([[spot, null]]);
  const line = [spot];
  while (line.length) {
    const here = line.shift();
    for (const { to, by } of nextTo(plan, here, who, held, state))
      if (!from.has(to)) {
        from.set(to, { spot: here, by });
        line.push(to);
      }
  }
  return from;
}

// =====================================================================
// SOLVING IT
// =====================================================================
// state: { spots: [cody, dusty, harrison], levers, cracks, treats } — the last three are bits.
// Returns the shortest list of moves { who, to, why }. null means it can't be done, and undefined means it's too much to work out.
// It looks at every place the pups could be after one move, then two, and so on.
export function solve(plan, start, most = 24000) {
  const allTreats = (1 << plan.treats.length) - 1;
  const size = plan.floors * WIDE;
  const numberOf = (a, b, c, levers, cracks, treats) =>
    ((((a * size + b) * size + c) * 16 + levers) * 64 + cracks) * 32 + treats;
  const seen = new Set();
  // Where can this pup go? The same question comes up a lot, so we write the answers down.
  const known = new Map();
  const reachable = (who, spot, held, levers, cracks) => {
    const name = (((held * 16 + levers) * 64 + cracks) * 3 + who) * size + spot;
    let list = known.get(name);
    if (!list) {
      const doors = { has: (color) => !!(held & (1 << color)) };
      list = [...walkFrom(plan, spot, who, doors, { levers, cracks }).keys()].filter(
        (to) => to === HOME || plan.things.has(to) || (who === 1 && crackAt(plan, to, cracks) >= 0),
      );
      known.set(name, list);
    }
    return list;
  };
  const heldBits = (spots, but) => {
    let bits = 0;
    for (const { spot, color, isHeavy } of plan.buttons) {
      let weight = 0;
      for (let who = 0; who < 3; who++) if (who !== but && spots[who] === spot) weight++;
      if (weight >= (isHeavy ? 2 : 1)) bits |= 1 << color;
    }
    return bits;
  };
  let next = [];
  // One pup goes to one spot. If that finishes the whole thing, we get the list of moves back.
  const tryMove = (s, who, spot, reason, cracks) => {
    let { levers, treats } = s;
    let why = reason;
    const thing = plan.things.get(spot);
    if (spot === HOME) why ??= "home";
    if (thing?.kind === "button") why ??= "button";
    if (thing?.kind === "lever" && !(levers & (1 << thing.color)))
      [levers, why] = [levers | (1 << thing.color), why ?? "lever"];
    if (thing?.kind === "treat" && !(treats & (1 << thing.number)))
      [treats, why] = [treats | (1 << thing.number), why ?? "treat"];
    if (!why) return null;
    const spots = s.spots.slice();
    spots[who] = spot;
    const number = numberOf(...spots, levers, cracks, treats);
    if (seen.has(number)) return null;
    seen.add(number);
    const after = { spots, levers, cracks, treats, before: s, move: { who, to: spot, why } };
    next.push(after);
    if (treats !== allTreats) return null; // with the last treat every door opens, so the rest is just running
    const moves = [];
    for (let at = after; at.move; at = at.before) moves.unshift(at.move);
    return moves;
  };
  if (start.treats === allTreats) return [];
  const first = { ...start, before: null, move: null };
  seen.add(numberOf(...start.spots, start.levers, start.cracks, start.treats));
  let line = [first];
  while (line.length) {
    next = [];
    for (const s of line) {
      for (let who = 0; who < 3; who++) {
        const held = heldBits(s.spots, who);
        for (const spot of reachable(who, s.spots[who], held, s.levers, s.cracks)) {
          // Dusty can also charge a cracked wall. Then he ends up on the other side of it.
          const crate = who === 1 ? crackAt(plan, spot, s.cracks) : -1;
          if (crate >= 0) {
            const gate = plan.cracks[crate];
            const end = tryMove(s, who, spot === gate ? gate + 1 : gate, "crack", s.cracks | (1 << crate));
            if (end) return end;
          }
          const end = tryMove(s, who, spot, null, s.cracks);
          if (end) return end;
        }
      }
    }
    if (seen.size > most) return undefined;
    line = next;
  }
  return null;
}
// The number of the cracked wall next to this spot that is still up, or -1.
export const crackAt = (plan, spot, cracks) =>
  plan.cracks.findIndex((one, i) => !(cracks & (1 << i)) && (one === spot || one + 1 === spot));

// =====================================================================
// MAKING ONE UP
// =====================================================================
// The first ten levels each teach one new thing. After that they all show up together.
export const LESSONS = { door: 1, leap: 2, crack: 3, snap: 4, robot: 5, box: 6, laser: 7, heavy: 8, potion: 9, all: 10 };
export const lessonAt = (level) => Object.keys(LESSONS).find((name) => LESSONS[name] === level);

// Level 1 is always the same, because the game talks you through it. See STEPS in game.js.
function firstPlan() {
  const things = [
    { spot: 2, kind: "button", color: 0, isHeavy: false },
    { spot: 6, kind: "treat", number: 0, look: 0 },
    { spot: 12, kind: "treat", number: 1, look: 1 },
  ];
  return build({ floors: 2, gates: { 4: { kind: "door", color: 0 } }, links: [{ kind: "ladder", a: 3, b: 10 }], things });
}
// Fills in the lists that the rest of the game wants.
function build({ floors, gates, links, things }) {
  const of = (kind) => things.filter((one) => one.kind === kind);
  return {
    floors, gates, links,
    things: new Map(things.map((one) => [one.spot, one])),
    buttons: of("button"),
    levers: of("lever").sort((a, b) => a.color - b.color).map(({ spot }) => spot),
    treats: of("treat").sort((a, b) => a.number - b.number).map(({ spot }) => spot),
    cracks: Object.entries(gates).filter(([, gate]) => gate.kind === "crack").sort(([, a], [, b]) => a.number - b.number).map(([spot]) => Number(spot)),
    robots: [], boxes: [], potion: null,
  };
}
// A hard building from vaults.js.
// There, gates are [room, kind, color or number], links are [kind, room below] and things are [room, kind, color or number, needs two pups].
function unpack([floors, gates, links, things]) {
  return build({
    floors,
    gates: Object.fromEntries(gates.map(([spot, kind, number]) => [spot, { kind, color: number, number }])),
    links: links.map(([kind, a]) => ({ kind, a, b: a + WIDE })),
    things: things.map(([spot, kind, number, isHeavy]) => ({ spot, kind, color: number, number, look: number % 3, isHeavy: !!isHeavy })),
  });
}

function sketch(level, size, colors) {
  const has = (name) => level >= LESSONS[name];
  const floors = size;
  const plan = { floors, gates: {}, links: [], buttons: [], levers: [], treats: [], cracks: [], robots: [], boxes: [], things: new Map(), potion: null };
  const taken = new Set([HOME, BESIDE]);
  // ladders and other ways up
  for (let f = 0; f < floors - 1; f++) {
    const kinds = ["ladder", "ladder"];
    if (has("leap")) kinds.push("leap", "leap");
    const many = Math.random() < 0.3 ? 2 : 1;
    const used = new Set();
    for (let i = 0; i < many; i++) {
      const kind = i === 0 && (f === 0 || Math.random() < 0.6) ? "ladder" : oneOf(kinds);
      const c = pick(f === 0 ? 2 : 0, WIDE - 1);
      const d = c;
      const a = f * WIDE + c,
        b = (f + 1) * WIDE + d;
      if (used.has(c) || taken.has(a) || taken.has(b)) continue;
      used.add(c);
      taken.add(a).add(b);
      plan.links.push({ kind, a, b });
    }
  }
  // gates
  const spots = [];
  for (let f = 0; f < floors; f++) {
    const many = pick(1, level < 3 ? 1 : 2);
    const places = shuffled([1, 2, 3, 4]).slice(0, many);
    for (const c of places) spots.push(f * WIDE + c);
  }
  let doors = 0,
    lasers = 0;
  for (const spot of shuffled(spots)) {
    const kinds = ["door", "door"];
    for (const name of ["snap", "crack", "laser"]) if (has(name)) kinds.push(name);
    if (level > 20) kinds.push("wall");
    let kind = oneOf(kinds);
    if (kind === "crack" && plan.cracks.length >= 4) kind = "door";
    if (kind === "door" && doors >= colors) kind = has("crack") && plan.cracks.length < 4 ? "crack" : has("snap") ? "snap" : "wall";
    if (kind === "laser" && lasers >= 2) kind = "door";
    if (kind === "door" && doors >= colors) continue;
    if (kind === "crack") {
      plan.gates[spot] = { kind, number: plan.cracks.length };
      plan.cracks.push(spot);
    } else if (kind === "door") plan.gates[spot] = { kind, color: doors++ };
    else if (kind === "laser") plan.gates[spot] = { kind, color: lasers++ };
    else plan.gates[spot] = { kind };
  }
  // things to find
  const free = shuffled(Array.from({ length: floors * WIDE }, (_, i) => i).filter((spot) => !taken.has(spot)));
  const put = (kind, more) => {
    const spot = free.pop();
    if (spot === undefined) return null;
    plan.things.set(spot, { kind, spot, ...more });
    return spot;
  };
  for (let i = 0; i < doors; i++) {
    const many = Math.random() < 0.3 ? 2 : 1; // sometimes there is a button on the other side too
    for (let k = 0; k < many; k++) {
      const isHeavy = has("heavy") && Math.random() < 0.3;
      const spot = put("button", { color: i, isHeavy });
      if (spot !== null) plan.buttons.push({ spot, color: i, isHeavy });
    }
  }
  for (let i = 0; i < lasers; i++) plan.levers.push(put("lever", { color: i }));
  const treats = Math.min(5, 2 + Math.floor(floors / 2) - (level < 3 ? 1 : 0));
  for (let i = 0; i < treats; i++) {
    const spot = put("treat", { number: i, look: i % 3 });
    if (spot !== null) plan.treats.push(spot);
  }
  return plan;
}
// The same building with one small thing different.
function change(old, level) {
  const plan = { ...old, gates: { ...old.gates }, links: old.links.map((link) => ({ ...link })), things: new Map(old.things) };
  const busy = (spot) => spot === HOME || spot === BESIDE || plan.things.has(spot) || plan.links.some(({ a, b }) => a === spot || b === spot);
  const size = plan.floors * WIDE;
  const what = Math.random();
  if (what < 0.5) {
    // move something
    const [spot, thing] = oneOf([...plan.things]);
    const to = pick(1, size - 1);
    if (!busy(to)) {
      plan.things.delete(spot);
      plan.things.set(to, { ...thing, spot: to });
    }
  } else if (what < 0.75) {
    // move a gate to another wall
    const spot = Number(oneOf(Object.keys(plan.gates)));
    const to = pick(0, size - 1);
    if (!plan.gates[to] && colOf(to) < WIDE - 1 && colOf(to) > 0) {
      plan.gates[to] = plan.gates[spot];
      delete plan.gates[spot];
    }
  } else {
    // move a ladder or a bouncy bed, or swap one for the other
    const link = oneOf(plan.links);
    const f = floorOf(link.a);
    const c = pick(f ? 0 : 2, WIDE - 1);
    const a = f * WIDE + c,
      b = (f + 1) * WIDE + c;
    if (!busy(a) && !busy(b)) Object.assign(link, { a, b });
    else if (level >= LESSONS.leap) link.kind = link.kind === "ladder" ? "leap" : "ladder";
  }
  const all = [...plan.things.values()];
  plan.buttons = all.filter(({ kind }) => kind === "button");
  plan.levers = all.filter(({ kind }) => kind === "lever").map(({ spot }) => spot);
  plan.treats = all.filter(({ kind }) => kind === "treat").map(({ spot }) => spot);
  plan.cracks = [];
  for (const [spot, gate] of Object.entries(plan.gates))
    if (gate.kind === "crack") {
      plan.gates[spot] = { ...gate, number: plan.cracks.length };
      plan.cracks.push(Number(spot));
    }
  return plan;
}
// How much teamwork it takes: how often you go from one pup to another.
const swaps = (moves) => moves.reduce((many, move, i) => many + (i && move.who !== moves[i - 1].who ? 1 : 0), 0);

// Robots roll up and down a stretch of floor. Never where somebody has to stand on a button.
// With moves, only the floors somebody has to do something on: a robot nobody meets is no fun.
function robotFloors(plan, moves) {
  const stretches = [];
  for (let f = 0; f < plan.floors; f++) {
    let row = [];
    for (let c = 0; c < WIDE; c++) {
      const spot = f * WIDE + c;
      const isBad = spot === HOME || spot === HOME + 1 || plan.things.get(spot)?.kind === "button";
      if (!isBad) row.push(spot);
      if (isBad || plan.gates[spot] || c === WIDE - 1) {
        if (row.length >= 3) stretches.push(row);
        row = [];
      }
    }
  }
  return moves ? stretches.filter((row) => moves.some(({ to }) => row.includes(to)) || plan.links.some(({ a, b }) => row.includes(a) || row.includes(b))) : stretches;
}
function addRobots(plan, many) {
  for (const row of shuffled(robotFloors(plan, plan.moves)).slice(0, many)) {
    plan.robots.push({ from: row[0], to: row.at(-1) });
    const middle = row.slice(1, -1).find((spot) => !plan.things.has(spot) && !plan.links.some(({ a, b }) => a === spot || b === spot));
    if (middle !== undefined) plan.boxes.push(middle);
  }
}

// hard goes from 0 to 1. skill is 0 Simple, 1 Normal, 2 Genius.
const START = { spots: [HOME, HOME, HOME], levers: 0, cracks: 0, treats: 0 };
const MOST_WRONG = 2; // how far from the right number of moves is still fine
const SECOND = 1000;

export function makePlan(level, hard, skill) {
  if (level === 1) return furnish({ ...firstPlan(), moves: solve(firstPlan(), START) }, level, 0);
  // How many moves it should take.
  const want = level <= 10 ? Math.round(3.5 + level / 2 + skill) : Math.round(8 + skill + hard * [5, 9, 11][skill]);
  const robots = level < LESSONS.robot ? 0 : level < 10 ? 1 : Math.round([1, 1, 2][skill] + hard * 2);
  const plan = level > 10 ? shuffleVault(want, robots) : makeUp(level, want, robots);
  return furnish(plan, level, robots);
}
// How far a building is from what we want. 0 is perfect. It also writes down the moves.
function judge(plan, want, robots) {
  const moves = solve(plan, START, 60000);
  if (!moves) return Infinity;
  plan.moves = moves;
  const who = new Set(moves.map((move) => move.who)).size;
  return Math.max(0, Math.abs(moves.length - want) - 1) + (3 - who) * 4 + Math.max(0, want * 0.6 - swaps(moves)) + Math.max(0, robots - robotFloors(plan, moves).length) * 2;
}
// Levels 2 to 10: make up a few, keep the best one, change one small thing at a time and keep what helps.
function makeUp(level, want, robots) {
  const floors = level < 4 ? 2 : level < 10 ? 3 : 4;
  const lesson = lessonAt(level);
  let best = null,
    bestMiss = Infinity;
  const end = performance.now() + 0.7 * SECOND;
  for (let tries = 0; !best || (bestMiss >= 1 && performance.now() < end); tries++) {
    const plan = best && tries % 6 ? change(best, level) : sketch(level, floors, 1 + Math.floor(level / 4));
    const miss = judge(plan, want, robots);
    if (miss <= bestMiss && miss < Infinity && needs(plan, lesson)) [best, bestMiss] = [plan, miss];
  }
  return best;
}
// Can't this one be done without the new thing? Then it's a good lesson.
function needs(plan, lesson) {
  const without = { ...plan, gates: { ...plan.gates } };
  if (lesson === "leap") without.links = plan.links.filter(({ kind }) => kind !== "leap");
  else if (lesson === "heavy") without.buttons = plan.buttons.filter(({ isHeavy }) => !isHeavy);
  else if (["snap", "crack", "laser"].includes(lesson)) {
    for (const spot in without.gates) if (without.gates[spot].kind === lesson) without.gates[spot] = { kind: "wall" };
    if (lesson === "crack") without.cracks = [];
  } else return true;
  return !solve(without, START, 20000);
}
// From level 11: take a hard one from vaults.js, and move things around for as long as it stays that hard.
function shuffleVault(want, robots) {
  const close = VAULTS.filter(([moves]) => Math.abs(moves - want) <= 1);
  let plan = unpack(oneOf(close.length ? close : VAULTS)[1]);
  let miss = judge(plan, want, robots);
  const end = performance.now() + 0.4 * SECOND;
  while (performance.now() < end) {
    const next = change(plan, 200);
    const nextMiss = judge(next, want, robots);
    if (nextMiss <= Math.max(miss, MOST_WRONG) && next.moves.length >= Math.min(plan.moves.length, want - 1)) [plan, miss] = [next, nextMiss];
  }
  return plan;
}
// The last touches: robots, boxes to hide in, and Curia's potion.
function furnish(plan, level, robots) {
  addRobots(plan, robots);
  if (level < LESSONS.box) plan.boxes = [];
  const free = [...Array(plan.floors * WIDE).keys()].filter(
    (spot) => spot > 2 && !plan.things.has(spot) && !plan.boxes.includes(spot) && !plan.links.some(({ a, b }) => a === spot || b === spot),
  );
  if (level >= LESSONS.potion && free.length && (level === LESSONS.potion || Math.random() < 0.5)) plan.potion = oneOf(free);
  return plan;
}
