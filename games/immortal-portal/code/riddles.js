// =====================================================================
// RIDDLES — the clues the crew left behind
// =====================================================================
// A clue is a note to read, or a picture to look at. They are hidden in
// the things you open, somewhere new every game. Only the first one has a
// place of its own (plans.js). The bottom of a note points to where the
// next note is (those lines live in places.js).
//
// RULES FOR A GOOD CLUE:
//   - Show it if you can. Write it only if you have to.
//   - It is about THIS room, with this game's real numbers.
//     Never a made-up example. That just looks like a mistake.
//   - Say it sideways, but never lie.
//   - Four or five short lines.
//   - Somebody in the crew wrote it, and it sounds like them: Harrison counts,
//     Dusty is on a mission, Cody is thinking about snacks, Curia knows more than
//     she says, and Ronald was here first. by() puts their name on top.
import { MOON_NAMES, sharedDays } from "./planets.js";

// Puts a name on top of a note.
const by = (who, words) => `${NAMES[who]}\n\n${words}`;
const NAMES = {
  harrison: "FROM THE DESK OF HARRISON, CFO",
  dusty: "DUSTY, MISSION LOG",
  cody: "CODY. DO NOT EAT THIS NOTE.",
  curia: "CURIA CHARM",
  ronald: "RONALD WAS HERE",
};
const HOW_MANY = ["none", "one", "two", "three", "four", "five", "six"];

// ----- ROOM 1: THE SCALE -----
function scalePages(puzzle, level) {
  const first = by("harrison", "I audited this scale.\nGold goes on one side. You go on the other.\nStand on the striped plate first.\nI can't balance a number I don't have.");
  const last = by("ronald", "It doesn't want the gold.\nIt doesn't want me either.\nIt wants us to weigh the same.\nEmpty your hands, then get on the empty side.");
  const nameOf = (i) => puzzle.pieces[puzzle.answer[i]].name;
  if (level.kind === "arm") {
    return [
      by("harrison", "I don't care for this. All the gold in here\nweighs less than you do.\nIt lifts you anyway.\nThe far end of a long arm\nis worth more than it weighs."),
      by("cody", "Ring one: a bar is one bar.\nRing two: same bar. Counts as two.\nRing three: three!\nI didn't get to ring four. Snack."),
      by("dusty", "The stripes told the truth about you.\nSo I put the bars on the stripes.\nOne at a time.\nThey told the truth about those, too."),
      by("curia", `No ring goes empty.\nThe second one wears the ${nameOf(1)}.\nIt told me so.\nWhen the pulls add up to you,\nstep into the other hand.`),
    ];
  }
  if (!level.numbers) {
    return [first,
      by("cody", "I sat on the scale. Here's what I know.\nRed needle too low: needs more gold.\nRed needle too high: too much gold.\nRed on top of gold: don't touch ANYTHING."),
      last];
  }
  return [first,
    by("dusty", "The stripes told the truth about you.\nSo I put the bars on the stripes.\nOne at a time.\nThey told the truth about those, too."),
    by("harrison", `Not all of this gold is on the payroll.\nThe ${nameOf(0)} is. Start with that one.\nIt works with ${HOW_MANY[puzzle.answer.length - 1]} ${puzzle.answer.length === 2 ? "other" : "others"}.\nTogether they weigh what you weigh.`),
    last];
}

// ----- ROOM 2: THE THEATER -----
function theaterPages(puzzle, level) {
  const actors = puzzle.cast.filter((one) => one.piece !== "you"), one = actors[0], rowWord = { 2: "nearest the lamp", 3: "in the middle", 4: "nearest the cloth" };
  return [
    "My actors never forget a line.\nThey never had one.\nThey are made of wood, and they wait\nbehind the door to the left of the stage.\nThe handbill says who goes on tonight.",
    level.shadows.sizes
      ? "Six steps from the lamp to the cloth.\nShare the six by the steps an actor takes.\nThat is how many times taller\nhis shadow stands than he does."
      : level.shadows.numbers
        ? "Two steps from the lamp, I am three of you.\nThree steps, I am two.\nFour steps, one and a half.\nI do everything you do,\nand I have never had a face."
        : "I do everything you do,\nand I have never had a face.\nClose to the lamp, I am a giant.\nClose to the cloth, I am a child.",
    "Count the shapes on the poster.\nCount the actors made of wood.\nYou come up one short.\nOne of those shadows has a heartbeat.",
    `The ${puzzle.pieces[one.piece].name} knows its place:\nthe row ${rowWord[one.mark.row]}.\nThe others stand where their shadows fit.\nWhen everyone is ready but one,\ngo and stand on the empty X.`,
  ];
}

// ----- ROOM 3: THE PLANETS -----
function planetPages(puzzle) {
  const { sky } = puzzle, names = sky.studs.map((_, i) => MOON_NAMES[i]), count = HOW_MANY[names.length];
  if (!sky.days) {
    const turns = (((sky.target[0] - sky.at[0]) % 8) + 8) % 8;
    return [
      "Three sisters hold hands.\nMove Gold, and Ice comes too.\nMove Ice, and Rust comes too.\nMove Rust, and nobody follows.\nWho goes to bed first?",
      "I am the sky on the only night\nthe ring was awake.\nMake the moons stand where mine stand.\nThe ring is always at the top.",
      "I can't take you back one step.\nI can take you forward seven.\nAfter eight, you never left.",
      `When you came in, Gold was\n${HOW_MANY[turns] ?? turns} ${turns === 1 ? "turn" : "turns"} from home.\nAfter that, don't touch her.\nThen Ice. Then Rust.`,
    ];
  }
  const { slow, nights, meet, every } = sharedDays(sky);
  const pages = [
    `${count[0].toUpperCase() + count.slice(1)} sisters left home on different nights.\n${sky.studs.map((n, i) => `${names[i]} comes home every ${n}.`).join("\n")}\nThe ring wakes on the one night\nthey are all home together.`,
    "Look down.\nEach sister leaves lamps burning on the floor,\none for every night until she is home.\nAfter that, she walks\nher whole circle again.",
    `Don't chase them all.\nFollow the slowest, ${names[slow[0]]}.\nShe is home on night ${nights[0]}, then ${nights[1]}, then ${nights[2]}.\nOn one of her nights,\nthe others are home too.`,
    `${names[slow[0]]} and ${names[slow[1]]} meet at home on night ${meet},\nand every ${every} nights after that.\nWalk from meeting to meeting.\nAt one of them, nobody is missing.`,
  ];
  if (sky.motor) pages.push("The lever doesn't count nights.\nIt counts hours, and the motor\nruns faster every hour.\nI drew it, and it came out as a hill.\nEvery night it has run is under that hill.");
  return pages;
}

// ----- ROOM 4: THE HOUSE -----
// Only one note, in the drawer by the bed, ever mentions the television.
// Everything else you find in this house is a photograph.
function housePages(puzzle, level) {
  const { mirror, weight } = level.house;
  const pages = ["One window in this house\nlooks at yesterday.\nIt is the television.\nIt shows the living room\nbefore things moved."
    + (mirror ? "\nIt sees us the way a mirror does." : "") + "\nPut everything back. Then sit down."];
  if (weight) pages.push("The tall clock's weight\nhangs lower than you can see.\nBut you can watch it swing.\nTime ten swings. Take a tenth.\nHalve it, then multiply it by itself.\nThat is how many meters down it is.");
  return pages;
}

// ----- ROOM 5: THE MARKET -----
// The pictures do most of the talking. Two hang on the walls. The rest are hidden.
function marketPages(puzzle, level) {
  const { kind } = level.market;
  if (kind === "order") return [
    "I take five things, one behind another,\nand only in my own order.\nPeople took pictures of who stood\nnext to whom.\nThe one nearer the dark went first.",
    "Five stood in a line.\nFour of them could see somebody's back.\nThe fifth one went first.",
  ];
  if (kind === "total") return [
    "I take five things.\nI don't care which, or who goes first.\nTogether they have to cost\nthe number in my window.\nNot one more. Not one less.",
    "Nobody put prices on anything.\nBut every picture has a number under it,\nand it is what all of it cost together.\nFind two pictures that are almost the same.",
    "Take the same thing twice if you like.\nI would.",
  ];
  return [
    `Everything here is going bad.\nThe pictures show how fast,\none second at a time.\nWhat lies under the line is gone.\nThe number in my window, ${puzzle.total},\nis all I will forgive.`,
    "My belt starts from nothing\nand gains two every second.\nThe numbers beside the places\nare how far they have to ride.\nSo when does each one arrive?",
    "Some go bad fast, then slow down.\nSome start slow, then fall apart.\nWho can you leave waiting?",
  ];
}

// ----- ROOM 6: THE STATION -----
// Two pictures are on the billboard by the road, and one is in the shop.
function stationPages(puzzle, level) {
  const { kind } = level.station;
  if (kind === "sort") return [
    by("dusty", "Ship won't take mixed fuel. I tried.\nEvery color gets its own glass.\nA color pours onto itself,\nor into an empty glass. Nothing else."),
    by("cody", "Pumps have bars on them. One, two, three, four.\nThe pictures say which bar gets which color.\nTwo of the pictures are by the road.\nThey're big. I still missed them."),
  ];
  if (kind === "measure") return [
    by("harrison", `The car takes ${puzzle.total}. Not ${puzzle.total + 1}. I won't pay for ${puzzle.total + 1}.\nIt drinks from the pump with four gold bars.\nThe first two pumps only know full.`),
    by("dusty", "One wide and one tall holds one gallon.\nTwice as tall holds two.\nTwice as wide does NOT hold two.\nI learned that in the suit.\nCheck the pictures by the road."),
    by("curia", "The little ones are full, or they're empty.\nThey don't know another way to be.\nBut pour one into the other until it spills,\nand look at what stays behind."),
  ];
  return [
    by("harrison", "Three pumps. Big number: what's in it now.\nSmall number: what I want left.\nThe glass is too dirty to read,\nso stop it on time.\nIt ticks once a second. So do I."),
    by("dusty", "The fuller the tank, the faster it drains.\nSpeed goes with the square root.\nThe number under each picture\nis how fast that pump runs when it's full."),
    by("cody", "I took a picture every second.\n25 parts. 16. 9. 4. 1.\nIt never drinks the same amount twice.\nDusty says look at the roots.\nI looked. It's parking lot."),
  ];
}

// ----- ROOM 7: THE SCHOOL -----
// One picture hangs on each side of the door, and one in the classroom. The last one is hidden.
function schoolPages(puzzle, level) {
  const { kind } = level.school;
  if (kind === "trace") return [
    by("cody", "Four pictures, one drawing.\nI tore it up. I'm sorry. It was crunchy.\nEvery piece has some of the lines.\nPut them on top of each other."),
    by("dusty", "One launch. One landing.\nThe chalk goes down once and comes up once.\nDon't fly the same line twice.\nWhere you start matters."),
    by("harrison", "I counted the lines at every peg.\nAlmost all of them come in pairs:\none in, one out. Good bookkeeping.\nTwo pegs don't balance. Look at those."),
  ];
  if (kind === "area") return [
    by("harrison", `Three corners. ${puzzle.area}, exactly. I measured it.\nThe blue ones stay inside.\nEverybody else stays out,\nor stands right on the line.`),
    by("curia", "It leans, so nobody can measure it.\nPut it in a box. Measure the box.\nThen take away every corner\nthat isn't it."),
    by("cody", "One picture has no number on it.\nThat's not a mistake.\nThat's the box the answer came in.\nI checked for snacks."),
  ];
  return [
    by("dusty", "The little board doesn't say where it is.\nIt doesn't say how fast it's going.\nIt says how hard it got pushed,\nsecond by second.\nDraw where it went."),
    by("curia", "The gold arrow is how fast it starts.\nA push doesn't move you.\nIt changes the way you were already going."),
    by("harrison", "Add it up twice.\nIn one second it goes its speed,\nplus half the push.\nAfter that second,\nthe speed has the whole push in it."),
  ];
}

const NOTES = { 1: scalePages, 2: theaterPages, 3: planetPages, 4: housePages, 5: marketPages, 6: stationPages, 7: schoolPages };
// The first note, then the pictures, then the rest of the notes.
export function writePages(room, puzzle, level) {
  const [first, ...rest] = NOTES[room](puzzle, level).map((text) => ({ text })), pictures = (puzzle.pictures ?? []).map((picture) => ({ picture }));
  return room === 2 || room === 3 ? [...pictures, first, ...rest] : [first, ...pictures, ...rest]; // two rooms start with a picture
}
