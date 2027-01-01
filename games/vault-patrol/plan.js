// =====================================================================
// PLAN — makes a building that can be robbed, and knows the best way in
// =====================================================================
// Nothing here draws. The building is a grid of rooms, two across. Every room
// is 3 tiles wide and 2 deep, with walls one tile thick in between. A way from
// one room to the next is one tile in the wall, and there can be something in it.
import { mix, pick, oneOf, shuffled } from "../kit/numbers.js";

export const ACROSS = 2; // rooms
const ROOM_WIDE = 3,
  ROOM_DEEP = 2;
export const PUPS = ["harrison", "dusty", "cody"];

// ----- WHAT CAN BE IN THE WAY -----
// who: the only pup that can get past it. Once he does, it's open for everybody.
// from: the first level it shows up. often: how likely.
export const BLOCKS = {
  laser: { who: "harrison", from: 1, often: 3 },
  gate: { who: "dusty", from: 2, often: 3 },
  gap: { who: "cody", from: 3, often: 3 },
  camera: { who: "dusty", from: 6, often: 2 },
  door: { from: 9, often: 2 }, // opens with a button somewhere else
  plate: { from: 25, often: 2 }, // only open while somebody stands on its plate
};

// ----- FROM ROOMS TO TILES -----
export const roomOf = (number) => [number % ACROSS, Math.floor(number / ACROSS)];
export const wideOf = () => ACROSS * (ROOM_WIDE + 1) + 1;
export const deepOf = (rows) => rows * (ROOM_DEEP + 1) + 1;
export function middleOf(number) {
  const [col, row] = roomOf(number);
  return [col * (ROOM_WIDE + 1) + 2, row * (ROOM_DEEP + 1) + 1];
}
export function roomAt(x, y) {
  const col = Math.floor(x / (ROOM_WIDE + 1)),
    row = Math.floor(y / (ROOM_DEEP + 1));
  const isInside = x % (ROOM_WIDE + 1) > 0 && y % (ROOM_DEEP + 1) > 0;
  return isInside ? row * ACROSS + col : null;
}
export const tilesIn = (number) => {
  const [col, row] = roomOf(number);
  const tiles = [];
  for (let j = 1; j <= ROOM_DEEP; j++)
    for (let i = 1; i <= ROOM_WIDE; i++) tiles.push([col * (ROOM_WIDE + 1) + i, row * (ROOM_DEEP + 1) + j]);
  return tiles;
};
function wayTile(a, b) {
  const [ax, ay] = roomOf(a),
    [bx] = roomOf(b);
  if (ax !== bx) return [(ax + 1) * (ROOM_WIDE + 1), ay * (ROOM_DEEP + 1) + pick(1, ROOM_DEEP)];
  return [ax * (ROOM_WIDE + 1) + pick(1, ROOM_WIDE), (ay + 1) * (ROOM_DEEP + 1)];
}

// =====================================================================
// THE BEST WAY IN
// =====================================================================
// where: the room each pup is in. open: a list of true or false, one for every way.
// Gives back the moves [{ pup, to, way }], fewest first, or null if it can't be done.
export function bestWay(plan, where, open) {
  const { ways, vault, rooms } = plan;
  const fromRoom = Array.from({ length: rooms }, () => []);
  ways.forEach((way, i) => {
    fromRoom[way.a].push([way.b, i]);
    fromRoom[way.b].push([way.a, i]);
  });
  const bits = open.reduce((sum, isOpen, i) => sum + (isOpen ? 2 ** i : 0), 0);
  const press = (room, now) =>
    ways.reduce(
      (sum, way, i) =>
        way.kind === "door" && way.button === room && !(sum & (1 << i)) ? sum | (1 << i) : sum,
      now,
    );
  const start = [...where, where.reduce((sum, room) => press(room, sum), bits)];
  const seen = new Map([[start.join(), null]]);
  const line = [start];
  for (let at = 0; at < line.length && at < 30000; at++) {
    const state = line[at];
    if (state[0] === vault && state[1] === vault && state[2] === vault) return trace(seen, state);
    for (let p = 0; p < 3; p++) {
      for (const [to, i] of fromRoom[state[p]]) {
        const way = ways[i];
        let now = state[3];
        if (!(now & (1 << i))) {
          const isHeld =
            way.kind === "plate" &&
            state.slice(0, 3).some((room, other) => other !== p && room === way.button);
          if (way.kind === "plate" ? !isHeld : BLOCKS[way.kind]?.who !== PUPS[p]) continue;
          if (way.kind !== "plate") now |= 1 << i;
        }
        const next = [...state];
        next[p] = to;
        next[3] = press(to, now);
        const name = next.join();
        if (seen.has(name)) continue;
        seen.set(name, { before: state, move: { pup: PUPS[p], to, way: i } });
        line.push(next);
      }
    }
  }
  return null;
}
function trace(seen, state) {
  const moves = [];
  for (let step = seen.get(state.join()); step; step = seen.get(step.before.join())) moves.unshift(step.move);
  return moves;
}

// =====================================================================
// MAKING A BUILDING
// =====================================================================
export function makePlan(level, hard, skill) {
  const rows = level < 4 ? 2 : Math.min(5, 3 + Math.floor(hard * 3.4));
  const wanted = Math.round(mix(5, 24, hard) + skill * 2); // how many moves the best way should take
  const kinds = Object.keys(BLOCKS).filter((kind) => BLOCKS[kind].from <= level);
  const newest = kinds.find((kind) => BLOCKS[kind].from === level);
  const stopAt = performance.now() + 220;
  let best = null;
  for (let i = 0; i < 400 && performance.now() < stopAt; i++) {
    const plan = drawPlan(rows, kinds, hard);
    if (newest && !plan.ways.some((way) => way.kind === newest)) continue;
    const moves = bestWay(
      plan,
      plan.start,
      plan.ways.map((way) => way.kind === "open"),
    );
    if (!moves) continue;
    const used = new Set(moves.map(({ way }) => plan.ways[way].kind)).size;
    const score = -Math.abs(moves.length - wanted) + used * 1.5;
    if (!best || score > best.score) best = { ...plan, moves: moves.length, score };
  }
  return addThings(best ?? makePlan(level, hard, skill), level, hard, skill);
}
function drawPlan(rows, kinds, hard) {
  const rooms = rows * ACROSS;
  const next = [];
  for (let a = 0; a < rooms; a++) {
    if (a % ACROSS < ACROSS - 1) next.push([a, a + 1]);
    if (a + ACROSS < rooms) next.push([a, a + ACROSS]);
  }
  // Every room gets connected. After that, a few more ways around.
  const group = Array.from({ length: rooms }, (_, i) => i);
  const find = (a) => (group[a] === a ? a : (group[a] = find(group[a])));
  const ways = [];
  for (const [a, b] of shuffled(next)) {
    const isNeeded = find(a) !== find(b);
    if (!isNeeded && Math.random() > 0.35) continue;
    group[find(a)] = find(b);
    const isOpen = Math.random() < mix(0.25, 0.08, hard);
    const kind = isOpen ? "open" : oneOf(kinds.flatMap((one) => Array(BLOCKS[one].often).fill(one)));
    ways.push({ a, b, kind, tile: wayTile(a, b), isSideways: a % ACROSS !== b % ACROSS });
  }
  const first = pick(0, ACROSS - 1);
  const vault = rooms - 1 - pick(0, ACROSS - 1);
  let color = 0;
  for (const way of ways)
    if (way.kind === "door" || way.kind === "plate")
      Object.assign(way, { button: pick(0, rooms - 1), color: color++ % 4 });
  return { rows, rooms, ways, start: [first, first, first], vault };
}
// Buttons, treats, toys and robots go on tiles nobody needs for anything else.
function addThings(plan, level, hard, skill) {
  if (plan.things) return plan;
  const taken = new Set();
  const key = ([x, y]) => `${x},${y}`;
  for (const way of plan.ways)
    for (const [dx, dy] of [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
    ])
      taken.add(key([way.tile[0] + dx, way.tile[1] + dy])); // keep the ways clear
  const freeIn = (room) => {
    const tiles = shuffled(tilesIn(room).filter((tile) => !taken.has(key(tile))));
    const tile = tiles[0] ?? oneOf(tilesIn(room));
    taken.add(key(tile));
    return tile;
  };
  for (const way of plan.ways) if (way.button !== undefined) way.buttonTile = freeIn(way.button);
  const others = shuffled(
    Array.from({ length: plan.rooms }, (_, i) => i).filter((room) => room !== plan.start[0]),
  );
  const things = [];
  for (const room of others) if (Math.random() < 0.7) things.push({ kind: "treat", tile: freeIn(room) });
  if (level >= 5) things.push({ kind: oneOf(["toy", "coffee", "badge"]), tile: freeIn(oneOf(others)) });
  const many = level < 14 ? 0 : Math.min(3, Math.floor(mix(1, 3.6, hard)) + (skill === 2 ? 1 : 0));
  const robots = others
    .filter((room) => room !== plan.vault)
    .slice(0, many)
    .map((room) => ({ room, step: pick(0, 9), way: oneOf([-1, 1]) }));
  return { ...plan, things, robots };
}
// The loop a robot drives: once around its room.
export function robotLoop(room) {
  const [x, y] = middleOf(room);
  return [
    [x - 1, y],
    [x, y],
    [x + 1, y],
    [x + 1, y + 1],
    [x, y + 1],
    [x - 1, y + 1],
  ];
}
