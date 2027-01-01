// =====================================================================
// RIDDLES — the clues somebody left behind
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
//   - Four or five short lines. No story, no explaining who wrote it.
import { MOON_NAMES, sharedDays } from "./planets.js";

const HOW_MANY = ["none", "one", "two", "three", "four", "five", "six"];

// ----- ROOM 1: THE SCALE -----
function scalePages(puzzle, level) {
  const first = "I have two hands, and I never clap.\nGold goes in one.\nYou go in the other.\nBut first, stand on my stripes.\nI have to know what you weigh.";
  const last = "I don't open for gold.\nI don't open for you.\nI open when you are worth each other.\nStand in my empty hand,\nwith nothing in yours.";
  const nameOf = (i) => puzzle.pieces[puzzle.answer[i]].name;
  if (level.kind === "arm") {
    return [
      "All the gold in here\nweighs less than you do.\nIt can still lift you.\nGive a small thing a long arm,\nand it can hold up a giant.",
      "On my first ring, a bar is only itself.\nOn my second, it is twins.\nOn my third, triplets.\nHow heavy is it on my fourth?",
      "My stripes can't lie.\nThey told the truth about you.\nLay the bars on them, one at a time,\nand they will tell on the gold too.",
      `Leave no ring empty.\nMy second ring has only ever worn\nthe ${nameOf(1)}.\nWhen all the pulls add up to you,\ncome and stand in my other hand.`,
    ];
  }
  if (!level.numbers) {
    return [first,
      "Too little gold, and my red needle sulks.\nToo much, and it runs away.\nJust enough, and it lies down\non top of the gold one.",
      last];
  }
  return [first,
    "My stripes can't lie.\nThey told the truth about you.\nLay the bars on them, one at a time,\nand they will tell on the gold too.",
    `Not all of the gold is invited.\nI know one guest who is always welcome:\nthe ${nameOf(0)}.\nHe brings ${HOW_MANY[puzzle.answer.length - 1]} friends.\nTogether they weigh what you weigh.`,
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
    "This car won't run on a mixture.\nEvery color wants a glass of its own.\nIt only pours onto itself,\nor into an empty glass.",
    "One bar, two bars, three bars, four.\nThe pictures know\nwhich pump wants which color.\nTwo of them stand by the road,\nlooking at you.",
  ];
  if (kind === "measure") return [
    `The car wants ${puzzle.total}. Not more, not less.\nIt drinks from the pump with four gold bars.\nThe first two pumps only know\nhow to be full.`,
    "One wide and one tall holds one gallon.\nTwice as tall holds two.\nTwice as wide does not hold two.\nLook at the pictures by the road.",
    "I can only be full or empty.\nSo can my brother.\nBut pour me into him until he spills,\nand what I have left\nis neither.",
  ];
  return [
    "Three pumps. The big number is full.\nThe small one is what to leave.\nThe glass went blind years ago,\nso you will have to know when.\nThey tick once a second.",
    "The more there is, the faster it runs out:\nspeed goes with the square root.\nThe number under each picture\nis how fast that pump runs\nwhen it is full.",
    "Somebody took one picture a second.\nTwenty-five parts, sixteen, nine, four, one.\nIt never takes the same amount twice.\nBut look at the roots.",
  ];
}

// ----- ROOM 7: THE SCHOOL -----
// One picture hangs on each side of the door, and one in the classroom. The last one is hidden.
function schoolPages(puzzle, level) {
  const { kind } = level.school;
  if (kind === "trace") return [
    "Four pictures. One drawing.\nEach of them only remembers\na few of the lines.\nLay one on top of another,\nand they remember everything.",
    "The chalk goes down once\nand comes up once.\nNever twice along the same line.\nIt matters where you begin.",
    "Count the lines at every peg.\nMost of them come in pairs:\none way in, one way out.\nTwo pegs don't.",
  ];
  if (kind === "area") return [
    `Three corners. ${puzzle.area}, exactly.\nThe blue ones stay inside.\nEverybody else stays out,\nor stands on the line.`,
    "I lean, so nobody can measure me.\nPut me in a box.\nMeasure the box.\nThen throw out every corner\nthat isn't me.",
    "One of the pictures has no number.\nIt is the box the answer came in.",
  ];
  return [
    "The small board is not where it is.\nIt is not how fast it goes.\nIt is how hard it was pushed,\none second after another.\nDraw where it went.",
    "The gold arrow is the speed it started with.\nA push doesn't move you.\nIt changes how you are moving.",
    "Add it up twice.\nIn one second you go your speed,\nand half the push.\nAfter that second,\nthe whole push is in your speed.",
  ];
}

const NOTES = { 1: scalePages, 2: theaterPages, 3: planetPages, 4: housePages, 5: marketPages, 6: stationPages, 7: schoolPages };
// The first note, then the pictures, then the rest of the notes.
export function writePages(room, puzzle, level) {
  const [first, ...rest] = NOTES[room](puzzle, level).map((text) => ({ text })), pictures = (puzzle.pictures ?? []).map((picture) => ({ picture }));
  return room === 2 || room === 3 ? [...pictures, first, ...rest] : [first, ...pictures, ...rest]; // two rooms start with a picture
}
