// =====================================================================
// BUSINESS — everything about money, jobs and what you can buy
// =====================================================================
// run is what the game remembers between deliveries:
//   run.credits   your money
//   run.parts     how good each part of your ship is, 0 to 6
//   run.ships     how many ships you own, 1 to 10
//   run.ports     how many ports you own, 0 to 6
import { oneOf, shuffled } from "../kit/numbers.js";

// THE RULES FOR MONEY, kept simple on purpose:
//   - The job board says what you get. The cargo and the road decide it, nothing else.
//   - Only buying things takes money away from you. Nobody can touch your savings.
//   - Each one costs the same amount more than the last: $300, $600, $900...
// A plain box on Mid Lane pays this much at each level.
export const payAt = (level) => 100 + 2 * level;
export const CRATE = 20; // every loose crate is worth this
const toTen = (much) => Math.round(much / 10) * 10; // no fussy numbers

// ----- CARGO: every kind makes the trip different. The easier it breaks, the more it pays -----
// pays: times the normal pay. from: the first level it shows up.
export const CARGO = {
  parcels: { name: "Parcels", pays: 1, from: 1, note: "They just sit there." },
  ore: { name: "Ore", pays: 1.5, from: 2, note: "Heavy. You steer like a couch." },
  box: { name: "Do Not Open", pays: 1.7, from: 12, note: "You're going to open it." },
  goat: { name: "A goat", pays: 2, from: 4, note: "It walks around in the back." },
  glass: { name: "Glass", pays: 2.5, from: 6, note: "Every bump breaks a third." },
  fireworks: { name: "Fireworks", pays: 3, from: 9, note: "One bump sets them all off." },
};
// ----- HOW DANGEROUS THE ROAD IS -----
export const ROADS = [
  { name: "Easy Street", pays: 1, danger: 0.55 },
  { name: "Mid Lane", pays: 1.4, danger: 1 },
  { name: "Hard Road", pays: 2, danger: 1.5 },
];
// Three jobs on the board: always one of each road, with different cargo.
export function makeJobs(level, place = 0) {
  const stops = shuffled(STOPS[place]);
  const kinds = shuffled(Object.keys(CARGO).filter((kind) => CARGO[kind].from <= level));
  const isNew = Object.keys(CARGO).find((kind) => CARGO[kind].from === level);
  if (isNew) kinds.unshift(...kinds.splice(kinds.indexOf(isNew), 1)); // try new cargo on the easy road first
  return ROADS.map((road, i) => {
    const kind = kinds[i] ?? oneOf(kinds);
    return { kind, road, to: stops[i], pay: toTen(payAt(level) * CARGO[kind].pays * road.pays) };
  });
}

// ----- WHAT YOU CAN BUY, and who sells it to you -----
// most: how many times you can buy it.
// costs: the first one costs this, the second costs twice this, the third three times, and so on.
export const PARTS = {
  laser: { name: "Laser", most: 6, does: "Shoots faster, then wider", from: "cody", costs: 300 },
  engine: { name: "Engine", most: 6, does: "Quicker to steer", from: "cody", costs: 200 },
  magnet: { name: "Magnet", most: 4, does: "Crates come to you", from: "cody", costs: 200 },
  hull: { name: "Hull", most: 3, does: "Take one more hit", from: "cody", costs: 400 },
  heal: { name: "Healing", most: 3, does: "Curia flies with you. One more heal", from: "curia", costs: 300 },
  shield: { name: "Charm", most: 4, does: "Blocks a hit, then comes back", from: "curia", costs: 400 },
  hold: { name: "Better deals", most: 6, does: "Every job pays 10% more", from: "harrison", costs: 1000 },
};
export const partPrice = (id, have) => PARTS[id].costs * (have + 1);
export const withDeals = (pay, run) => toTen(pay * (1 + run.parts.hold * 0.1)); // Harrison's better deals

// ----- THE COMPANY: every ship and port you own pays you the same amount after every trip -----
export const COMPANY = {
  ships: { name: "Another ship", most: 10, earns: 20, price: (have) => 1000 * have }, // you start with one
  ports: { name: "Buy a port", most: 6, earns: 100, price: (have) => 10000 * (have + 1) },
};
export const companyEarns = (run) => (run.ships - 1) * COMPANY.ships.earns + run.ports * COMPANY.ports.earns;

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
// He shows up every five deliveries, in a new ship each time, and wants half of what this trip pays.
// Beat him and the trip pays double. He never touches your savings.
// The pictures are in tax-ships.png, in this order. How each ship fights is in flight.js.
export const TAX_SHIPS = [
  { name: "THE AUDIT", warns: "It's the Tax Man! Stay out of his mail." },
  { name: "THE REPO RIG", warns: "The Tax Man got a tow rig. See the dots? That's where the hook drops." },
  { name: "THE COLD CALL", warns: "He's got an icebreaker now. He leaves one gap. Get in it." },
  { name: "THE LATE FEE", warns: "The Tax Man brought lightning. Watch the dots." },
  { name: "THE LOOPHOLE", warns: "There's a hole in that ship. He's proud of it. He brought pirates." },
  { name: "OFFSHORE", warns: "That one's all gold. It shakes, then it charges." },
];
export const taxesOn = (pay) => Math.round(pay / 2);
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
