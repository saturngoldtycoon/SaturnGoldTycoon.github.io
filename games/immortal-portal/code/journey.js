// =====================================================================
// JOURNEY — the endless rooms: how deep you are, and what changes
// =====================================================================
// Every portal leads one room deeper. The game never tells you how deep
// it goes. (Room 420 is the last one.)
//
// The deeper you are:
//   - the sooner the thing wakes, and the faster it moves
//   - the fewer supplies there are
//   - the more the rooms themselves go wrong. Those are the TWISTS below.
//
// Everything is worked out from one secret number, the seed. The same seed
// always makes the same journey, so saving your place only takes a few words.
import { LEVELS, DEMO_ROOMS } from "./settings.js";

export const LAST_ROOM = 420;
const ROOMS = DEMO_ROOMS ?? [1, 2, 3, 4, 5, 6, 7]; // the numbers in plans.js. A new room joins the journey as soon as it is added here

// ----- THE TWISTS -----
// from: the first room it can show up in. never: rooms where it would spoil the puzzle.
export const TWISTS = {
  red: { from: 5, says: "Red.", tint: [1.5, 0.62, 0.5] },
  cold: { from: 5, says: "Cold.", tint: [0.6, 0.92, 1.45] },
  sick: { from: 9, says: "Something in the air.", tint: [0.8, 1.2, 0.55] },
  thick: { from: 5, says: "You can't see far.", isFoggy: true },
  dim: { from: 7, says: "The lights are giving up.", light: 0.42 },
  awake: { from: 6, says: "It heard you coming.", isAwake: true },
  backwards: { from: 8, says: "You have been here. It went the other way.", isMirror: true, never: [4, 5, 6, 7] },
};
const COLORS = ["red", "cold", "sick"]; // only one of these at a time
const howMany = (depth) => (depth < 5 ? 0 : depth < 15 ? 1 : depth < 40 ? 2 : 3);

// Numbers that look random but come out the same every time for the same words.
function dice(...words) {
  let n = 2166136261;
  for (const letter of words.join("/")) n = Math.imul(n ^ letter.charCodeAt(0), 16777619);
  return () => { n = Math.imul(n ^ (n >>> 15), 2246822507) + 0x9e3779b9 | 0; return ((n ^ (n >>> 13)) >>> 0) / 4294967296; };
}
const shuffle = (list, roll) => { const copy = [...list]; for (let i = copy.length - 1; i > 0; i--) { const j = Math.floor(roll() * (i + 1)); [copy[i], copy[j]] = [copy[j], copy[i]]; } return copy; };

// The rooms come in rounds. You see every room once before any comes back.
function roundOf(seed, round) {
  if (round === 0) return ROOMS; // the first time through, they come in order
  const order = shuffle(ROOMS, dice(seed, "round", round)), before = round === 1 ? ROOMS.at(-1) : roundOf(seed, round - 1).at(-1);
  if (order[0] === before) order.push(order.shift()); // never the same room twice in a row
  return order;
}

// What is behind this door?
export function roomAt(seed, depth) {
  const at = depth - 1, number = roundOf(seed, Math.floor(at / ROOMS.length))[at % ROOMS.length], twists = [];
  for (const name of shuffle(Object.keys(TWISTS), dice(seed, "twists", depth))) {
    const twist = TWISTS[name];
    if (twists.length >= howMany(depth) || depth < twist.from || twist.never?.includes(number)) continue;
    if (COLORS.includes(name) && twists.some((other) => COLORS.includes(other))) continue;
    twists.push(name);
  }
  return { depth, number, twists };
}

// The level you picked, a little harder with every room. It climbs fast at first, then slowly.
export function levelAt(name, depth) {
  const level = LEVELS[name], deep = 1 - Math.exp(-(depth - 1) / 25); // 0 in the first room, close to 1 far down
  return {
    ...level, id: name, depth,
    secondsUntilAwake: level.secondsUntilAwake * (1 - 0.6 * deep),
    unseenSpeed: level.unseenSpeed * (1 + 0.45 * deep),
    hurtsPerSecond: level.hurtsPerSecond * (1 + 0.5 * deep),
    secondsAwayAfterRing: level.secondsAwayAfterRing * (1 - 0.4 * deep),
    secondsAwayAfterPush: level.secondsAwayAfterPush * (1 - 0.4 * deep),
    supplies: level.supplies.slice(0, Math.max(3, Math.round(level.supplies.length - 3 * deep))),
    house: { ...level.house, alreadyRight: Math.round(level.house.alreadyRight * (1 - deep)) },
  };
}

// ----- THE SIX ENDINGS -----
// Two are easy to find. Three are hidden in rooms you know. One is very far away.
export const ENDINGS = {
  gone: { name: "Gone", note: "It never let go.", isDeath: true },
  lost: { name: "Lost", note: "Your mind went first.", isDeath: true },
  home: { name: "Home", note: "The television is on. It is always on." },
  far: { name: "Far", note: "From out here, the rooms look like stars." },
  rich: { name: "Rich", note: "You wouldn't put it down." },
  immortal: { name: "Immortal", note: "There was never a last room." },
};
export const DEMO_END = { name: "That was the demo", note: "The rooms go on. The rest are on the way." }; // not one of the six
// After you die: Simple tries the same room again. Normal falls back. Genius starts over.
const FALLS_BACK = { simple: 0, normal: 3, genius: Infinity };

// ----- SAVING -----
// Kept on this phone only. If the browser won't let us save, the game still plays.
const SAVE = "immortal-portal";
const read = () => { try { return JSON.parse(localStorage.getItem(SAVE)) ?? {}; } catch { return {}; } };
const write = (book) => { try { localStorage.setItem(SAVE, JSON.stringify(book)); } catch { /* private browsing */ } };

export function createJourney() {
  const book = { run: null, best: 0, endings: [], taught: [], ...read() };
  const journey = {
    get run() { return book.run; }, get best() { return book.best; }, get endings() { return book.endings; }, get taught() { return book.taught; },
    get room() { return roomAt(book.run.seed, book.run.depth); },
    get level() { return levelAt(book.run.level, book.run.depth); },
  };
  journey.start = (level, pockets) => { book.run = { seed: Math.random().toString(36).slice(2, 8), level, depth: 1, pockets: { ...pockets } }; journey.arrive(book.run.pockets); };
  journey.goDeeper = () => { book.run.depth++; };
  // Called as you walk in, so closing the game brings you back to this door.
  journey.arrive = (pockets, taught) => { book.run.pockets = { ...pockets }; if (taught) book.taught = [...taught]; book.best = Math.max(book.best, book.run.depth); write(book); };
  journey.end = (id) => {
    if (id === "demo") { book.run = null; return write(book); }
    if (!book.endings.includes(id)) book.endings.push(id);
    if (ENDINGS[id].isDeath) book.run.depth = Math.max(1, book.run.depth - FALLS_BACK[book.run.level]);
    else book.run = null; // the journey is over
    write(book);
  };
  return journey;
}
