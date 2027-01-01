// =====================================================================
// BUSINESS — everything about money, jobs and what you can buy
// =====================================================================
// run is what the game remembers between deliveries:
//   run.credits   your money
//   run.parts     how good each part of your ship is, 0 to 6
//   run.ships     how many ships you own, 1 to 10
//   run.ports     how many ports you own, 0 to 6
import { oneOf, shuffled } from "../kit/numbers.js";

// What a normal job pays at each level.
export const payAt = (level) => 50 + 10 * level;
export const TOW = 0.25; // being towed costs this much of what you have

// ----- CARGO: every kind makes the trip different -----
// pays: times the normal pay. from: the first level it shows up.
export const CARGO = {
  parcels: { name: "Parcels", pays: 1, from: 1, note: "They just sit there." },
  ore: { name: "Ore", pays: 1.3, from: 2, note: "Heavy. You steer like a couch." },
  glass: { name: "Glass", pays: 1.6, from: 4, note: "Every bump breaks a third." },
  goat: { name: "A goat", pays: 1.5, from: 6, note: "It walks around in the back." },
  fireworks: { name: "Fireworks", pays: 1.9, from: 10, note: "One bump sets them all off." },
  box: { name: "Do Not Open", pays: 1.4, from: 15, note: "You're going to open it." },
};
// ----- HOW DANGEROUS THE ROAD IS -----
export const ROADS = [
  { name: "Quiet road", pays: 0.7, danger: 0.55 },
  { name: "Busy road", pays: 1, danger: 1 },
  { name: "Stupid road", pays: 1.7, danger: 1.5 },
];
// Three jobs on the board: always one of each road.
export function makeJobs(level, place = 0) {
  const stops = shuffled(STOPS[place]);
  const kinds = shuffled(Object.keys(CARGO).filter((kind) => CARGO[kind].from <= level));
  const isNew = Object.keys(CARGO).find((kind) => CARGO[kind].from === level);
  return ROADS.map((road, i) => {
    const kind = i === 1 && isNew ? isNew : (kinds[i] ?? oneOf(kinds));
    return { kind, road, to: stops[i], pay: Math.round(payAt(level) * CARGO[kind].pays * road.pays) };
  });
}

// ----- WHAT YOU CAN BUY, and who sells it to you -----
// most: how many times you can buy it.
export const PARTS = {
  laser: { name: "Laser", most: 6, does: "Shoots faster, then wider", from: "cody" },
  engine: { name: "Engine", most: 6, does: "Quicker to steer", from: "cody" },
  magnet: { name: "Magnet", most: 4, does: "Crates come to you", from: "cody" },
  hull: { name: "Hull", most: 3, does: "Take one more hit", from: "cody" },
  heal: { name: "Healing", most: 3, does: "One more heal on every trip", from: "curia" },
  shield: { name: "Charm", most: 4, does: "Blocks a hit, then comes back", from: "curia" },
  hold: { name: "Better deals", most: 6, does: "Every job pays 10% more", from: "harrison" },
};
export const partPrice = (step) => Math.round((150 * 2.6 ** step) / 10) * 10;

// ----- THE COMPANY: earns money on every delivery, even while you fly -----
export const COMPANY = {
  ships: {
    name: "Another ship",
    most: 10,
    earns: 0.08,
    price: (have) => Math.round((300 * 2.2 ** (have - 1)) / 10) * 10,
  },
  ports: {
    name: "Buy a port",
    most: 6,
    earns: 0.15,
    price: (have) => Math.round((2000 * 2.6 ** have) / 100) * 100,
  },
};
// What the company makes on one delivery, without you.
export const companyEarns = (run) =>
  Math.round(payAt(run.level) * ((run.ships - 1) * COMPANY.ships.earns + run.ports * COMPANY.ports.earns));

export const PLACES = [
  "The Ring Road",
  "The Ice Moons",
  "The Big Pull",
  "Pirate Lane",
  "The Storm",
  "The Gold Rings",
];
// Where the deliveries go, in each place.
const STOPS = [
  ["Ring Mall", "The Gas Giant Gas Station", "Uncle Titan's"],
  ["Cold Storage", "The Ice Rink", "Snow Cone Seven"],
  ["Heavy Town", "The Slow Elevator", "Moon Over Moon"],
  ["Pirate Pete's Returns", "The Hideout", "Plank Street"],
  ["Umbrella Depot", "The Lightning Rod", "Flat Nine"],
  ["The Gold Dock", "Saturn Heights", "The Penthouse"],
];
export const BOSS_EVERY = 5;
// ----- THE TAX MAN -----
// He shows up every five deliveries, in a new ship each time, and takes your taxes.
// Beat him and you get it all back, and more. If he gets away, he buys gold plates with it.
// The pictures are in tax-ships.png, in this order. How each ship fights is in flight.js.
export const TAX_SHIPS = [
  { name: "THE AUDIT", warns: "It's the Tax Man! Stay out of his mail." },
  { name: "THE REPO RIG", warns: "The Tax Man got a tow rig. See the dots? That's where the hook drops." },
  { name: "THE COLD CALL", warns: "He's got an icebreaker now. He leaves one gap. Get in it." },
  { name: "THE LATE FEE", warns: "The Tax Man brought lightning. Watch the dots." },
  { name: "THE LOOPHOLE", warns: "There's a hole in that ship. He's proud of it. He brought pirates." },
  { name: "OFFSHORE", warns: "That one's all gold. It shakes, then it charges." },
];
export const taxesOn = (credits, pay) => Math.round(credits * 0.12 + pay * 0.4);
// ----- THE CREW: who runs what, and what they say about it -----
export const CREW = {
  dusty: {
    name: "Dusty",
    job: "Mission control",
    says: [
      "Pick one, pilot.",
      "I can see all of it from here. It's mostly rocks.",
      "Three jobs. One of them is stupid.",
    ],
  },
  cody: {
    name: "Cody",
    job: "Mechanic",
    says: [
      "I fixed it. I also licked it.",
      "It had a wing left over. It's fine.",
      "Hand me the popcorn. No, the other wrench.",
    ],
  },
  curia: {
    name: "Curia Charm",
    job: "Nurse",
    says: [
      "Sit down. Show me where the rock hit you.",
      "You can't walk off space.",
      "I can heal that. I can't heal why you did it.",
    ],
  },
  harrison: {
    name: "Harrison",
    job: "CFO",
    says: [
      "We have money. I would like more.",
      "I have a chart. It goes up if you stop crashing.",
      "I counted it twice. Then I ate the receipt.",
    ],
  },
};
