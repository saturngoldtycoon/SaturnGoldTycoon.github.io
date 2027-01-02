// =====================================================================
// SATURN TYCOON — one battered ship, a lot of rocks
// =====================================================================
// Pick a job. Fly it there. Spend the money. Own Saturn.
//   business.js   money, jobs, and what you can buy
//   port.js       the buttons you see between flights
//   flight.js     flying, shooting, and everything that hits you
//   art.js        all the drawing
// Levels, points, endings and buttons are in ../kit/kit.js.
import { begin, sound, drawHand, between, oneOf, $ } from "../kit/kit.js";
import { screen, fitScreen, showScreen } from "../kit/pixels.js";
import { CARGO, PLACES, TAX_SHIPS, taxesOn, CRATE, withDeals, COMPANY, makeJobs, companyEarns } from "./business.js";
import { openPort, closePort, picture, portrait, money } from "./port.js";
import * as flying from "./flight.js";
import * as art from "./art.js";

const NO_PARTS = { laser: 0, hull: 0, engine: 0, magnet: 0, shield: 0, hold: 0, heal: 0 };
let notes = []; // words that float up
let crates = 0; // money from loose crates on this trip
let points = 0;
let shake = 0;
let finger = null;
let waitFor = null; // { seconds, then }
let painted = null; // the sky, so it's only painted once
let hasSteered = false;

const game = {
  id: "saturn-tycoon",
  title: ["Saturn", "Tycoon"],
  version: 2, // the money works differently now, so old saves start over
  way: "upright",
  lead: "One battered ship. A lot of rocks.",
  enter: "Take off",
  ring: "planet", // the marks cut into the gold ring
  hasScore: true,
  help: [
    "Pick a job. A harder road pays more, and so does cargo that breaks easily.",
    "Slide your finger anywhere to fly. Your ship shoots by itself.",
    "Grab the crates. They're money nobody is using.",
    "Your cargo is the little box behind you. Hit something and some of it breaks.",
    "Moons pull on you. A dotted line means lightning is about to hit there.",
    "Green money is what you get. Red money is what it costs. Only buying things takes your money.",
    "See Cody about your ship, Curia about healing, and Harrison about the company.",
    "Hurt? Tap Curia while you fly.",
    "Every five deliveries the Tax Man wants half your pay. Beat him and the trip pays double.",
    "Every ship you buy flies with you and shoots.",
  ],
  places: PLACES,
  newRun: () => ({
    credits: 0,
    ships: 1,
    ports: 0,
    parts: { ...NO_PARTS },
    goats: 0,
    boxes: 0,
    taxes: 0, // times you beat the Tax Man
    taxShip: 0, // which ship he brings next
    gotAway: 0, // times in a row he got away with it
  }),
  endings: {
    empire: {
      title: "It's all yours.",
      text: "Six ports, ten ships, 420 deliveries. You own the whole Saturn run. Somebody still has to mop it.",
      when: (run) => run.isFinished && run.ports >= COMPANY.ports.most,
    },
    driver: {
      title: "Just the driver.",
      text: "420 deliveries and you never bought the place. You know every rock out here by name. The big one is Linda.",
      when: (run) => run.isFinished && run.ports < COMPANY.ports.most,
    },
    broke: {
      title: "The tow truck guy.",
      text: "You've been towed 20 times. He has a key to your ship now. He came to your birthday.",
      when: (run) => run.lost >= 20,
    },
    goat: {
      title: "Goat Freight, Ltd.",
      text: "You got 15 goats there in one piece. They talked. They bought half the company, and they vote together.",
      when: (run) => run.goats >= 15,
    },
    box: {
      title: "You opened it.",
      text: "You opened it 12 times. It says do not open on the front. It says it on the back. It says it on the inside.",
      when: (run) => run.boxes >= 12,
    },
    taxes: {
      title: "Paid in full.",
      text: "You've beaten the Tax Man 10 times. He's out of ships. He sent a card. It had a bill in it.",
      when: (run) => run.taxes >= 10,
    },
  },

  startLevel() {
    fit();
    flying.endFlight();
    notes = [];
    finger = waitFor = null;
    points = crates = shake = 0;
    kit.run.parts = { ...NO_PARTS, ...kit.run.parts };
    hangUp();
    openPort(kit, makeJobs(kit.level, kit.place), takeOff, LESSONS[kit.level]);
  },
  clear() {
    closePort();
    hangUp();
    flying.endFlight();
  },

  update(seconds) {
    shake = Math.max(0, shake - seconds);
    for (const note of notes) note.time += seconds;
    notes = notes.filter((note) => note.time < note.lasts);
    if (waitFor && (waitFor.seconds -= seconds) <= 0) {
      const { then } = waitFor;
      waitFor = null;
      return then();
    }
    if (!flying.flightNow()) return;
    useKeys(seconds);
    flying.moveFlight(seconds);
    if (kit.level === 1) teach(seconds);
    else watchTheSky();
    if (!flying.flightNow()) return;
    showPay();
    showHurt();
    if (kit.level > 1) chatter(seconds);
  },

  press(at) {
    finger = at;
    if (!flying.flightNow()) sound.tap();
  },
  move(at) {
    if (!finger || !flying.flightNow()) return;
    const right = ((at.x - finger.x) / screen.zoom) * 1.25;
    const up = (-(at.y - finger.y) / screen.zoom) * 1.25;
    finger = at;
    hasSteered = true;
    if (art.isSide()) flying.steer(-up, right);
    else flying.steer(right, up);
  },
  lift() {
    finger = null;
  },
  draw,
  get flight() {
    return flying.flightNow();
  }, // for testing
  steer: flying.steer, // for testing
};
function useKeys(seconds) {
  const held = (...names) => (names.some((name) => kit.keys.has(name)) ? 1 : 0); // the arrows, or W A S D
  const right = (held("ArrowRight", "d") - held("ArrowLeft", "a")) * 130 * seconds;
  const up = (held("ArrowUp", "w") - held("ArrowDown", "s")) * 130 * seconds;
  if (!right && !up) return;
  hasSteered = true;
  if (art.isSide()) flying.steer(-up, right);
  else flying.steer(right, up);
}

// =====================================================================
// ONE DELIVERY
// =====================================================================
function takeOff(job) {
  const { run, level, place, hard, skill } = kit;
  const helpers = run.ships - 1;
  const tax = {
    ship: (run.taxShip ?? 0) % TAX_SHIPS.length,
    isGold: run.gotAway > 0,
    money: taxesOn(withDeals(job.pay, run)),
  };
  taxTaken = bonus = 0;
  flying.startFlight(
    { job, parts: run.parts, helpers, level, place, hard, skill, tax },
    {
      note,
      earn,
      hit,
      foundCrate,
      arriving,
      crate: handOver,
      caught,
      paid,
      arrived,
      towed,
      because,
      beatBoss,
      taxed,
      leaving,
      gotAway,
    },
  );
  showPay();
  [196, 262, 392].forEach((pitch, i) => sound.tone(pitch, pitch * 1.5, 0.3, 0.12, "sawtooth", i * 0.12));
  if (job.kind === "box") addBoxButton();
  addCuria();
  seen = new Set();
  nextTalk = 7;
  step = -1;
  if (kit.level === 1) hasSteered = false;
  if (kit.level > 1) radio("dusty", `${CARGO_TALK[job.kind]} It goes to ${job.to}.`, 4);
}

// ----- THE FIRST TEN LEVELS -----
// Every level has one new thing. Dusty tells you about it before you pick a job.
const LESSONS = {
  1: "Welcome aboard! Pick a job. The harder the road, the more it pays. Start with Easy Street.",
  2: "New cargo: ore. It's heavy, so the ship turns slowly. Heavy pays more.",
  3: "You've got money! Tap Cody for a better ship, or Curia so she can heal you.",
  4: "New cargo: a goat. It walks around and the ship leans with it. Steer against it.",
  5: "Every fifth trip the Tax Man shows up for half your pay. Beat him and you get double.",
  6: "New cargo: glass. Every bump breaks a third. It pays a lot, if you can fly.",
  7: "There's ice out there now. Shoot it and it breaks in two.",
  8: "Pirates! They aim at you, so keep moving. Shoot back.",
  9: "New cargo: fireworks. One bump and they all go off. Best pay there is.",
  10: "Big moons ahead. They pull you in. Stay wide.",
};
// Level 1: the crew talks you through flying. Each step waits until you've done it, or for so many seconds.
const STEPS = [
  { who: "dusty", says: "Slide your finger anywhere. The ship goes with it.", isDone: () => hasSteered, wait: 20 },
  { who: "cody", says: "She shoots by herself! Get in front of a rock. Pew pew!", isDone: () => points > 0, wait: 9 },
  { who: "cody", says: "Crates! Fly through them. They're free money!", isDone: () => crates > 0, wait: 9 },
  { who: "dusty", says: "See the box behind you? That's your cargo. Hit something and it breaks.", wait: 5 },
  { who: "harrison", says: "Less cargo, less pay. So don't hit anything. That's the job.", wait: 5 },
];
let step = -1;
let stepTime = 0;
function teach(seconds) {
  stepTime += seconds;
  const now = STEPS[step];
  if (now && stepTime < 3) return; // long enough to read it
  if (now && stepTime < now.wait && !now.isDone?.()) return;
  const next = STEPS[step + 1];
  if (!next || flying.flightNow().arriving) return;
  step++;
  stepTime = 0;
  radio(next.who, next.says, next.isDone ? Math.min(next.wait, 9) : next.wait);
}

// ----- THE CREW ON THE RADIO -----
// Dusty tells you about anything new as soon as it shows up.
const WARNINGS = {
  ice: "Ice ahead. It breaks in two when you shoot it.",
  moon: "Big moon. It's going to pull on you.",
  pirate: "Pirates! Keep moving, they aim.",
  bolt: "See the dots? Lightning hits right there.",
};
let seen = new Set();
function watchTheSky() {
  const flight = flying.flightNow();
  for (const { kind, v, what } of flight?.things ?? []) {
    const warning = kind === "boss" ? TAX_SHIPS[flight.boss.number].warns : WARNINGS[kind];
    const pickUp = PICK_UP[what ?? kind];
    if (pickUp && v < art.alongSize() - 10 && !seen.has(what ?? kind) && !$("radio")) {
      seen.add(what ?? kind);
      nextTalk = Math.max(nextTalk, 5);
      return radio("cody", pickUp);
    }
    if (!warning || seen.has(kind) || v > art.alongSize() + 16) continue;
    seen.add(kind);
    return radio("dusty", warning);
  }
}
// Before you leave, Dusty explains what you're carrying.
const CARGO_TALK = {
  parcels: "It's parcels. Just get them there.",
  ore: "You've got ore. It's heavy, so turn early.",
  glass: "That's glass. Every bump breaks a third of it.",
  goat: "You have a goat. It walks around. Steer against it.",
  fireworks: "Fireworks! One bump and they all go off.",
  box: "The box says do not open. I didn't say anything.",
};
// Cody points at things you should pick up.
const PICK_UP = {
  shield: "Blue thing! That's a shield! Get it!",
  wrench: "A wrench! Grab it, I can fix us!",
  double: "Get that one! Double points!",
  bomb: "Ooh, a bomb! Get it! It's OUR bomb!",
  crate: "Crates! Those are free money. Get them!",
};
// In between, everybody talks. Mjolnir and Fenrir only if you own them.
const CHATTER = {
  dusty: [
    "Two minutes out. I made that up.",
    "You're doing great. I have a chart.",
    "Houston says hi.",
    "Mission control could use a snack.",
  ],
  cody: [
    "I'm your copilot. I touched a button.",
    "Is that light supposed to blink?",
    "I see popcorn! No. It's a rock.",
    "Left! Your other left!",
    "I licked the window. Better now.",
  ],
  curia: [
    "I'm right next to you. Try not to bleed.",
    "I've seen worse flying. Not today.",
    "That rock had it coming.",
    "I brought the lightning. You bring the ship.",
  ],
  mjolnir: [
    "THUNDER IS AT 100 PERCENT.",
    "TO A HAMMER, EVERYTHING IS A ROCK.",
    "I DO NOT GET TIRED. I GET LOUDER.",
    "I HAVE COUNTED THE ROCKS. THERE ARE FEWER NOW.",
  ],
  fenrir: [
    "I SMELL PIRATES.",
    "I ATE ONE. IT WAS FINE.",
    "WHO IS A GOOD BOY? SCANNING.",
    "THEY TIED ME UP ONCE. ONCE.",
  ],
};
const SPEAKERS = {
  dusty: "Dusty",
  cody: "Cody, copilot",
  curia: "Curia",
  harrison: "Harrison, CFO",
  mjolnir: "MJOLNIR",
  fenrir: "FENRIR",
};
// Everybody also has things they can't keep to themselves. Each one is said once a trip.
const REASONS = {
  gift: ["cody", "That was awesome!"],
  thrown: ["cody", "Heads up! I threw you something."],
  shield: ["curia", "There goes your charm. Give me a minute."],
  pirate: ["fenrir", "THAT PIRATE WAS MINE."],
  combo: ["mjolnir", "KEEP GOING. I CAN HEAR IT FROM HERE."],
  half: ["cody", "He's smoking! Keep hitting him! This is awesome!"],
  perfect: ["harrison", "Not one dent. I might cry. Don't tell anybody."],
};
const isHere = (who) => (who === "mjolnir" ? kit.run.ships > 1 : who === "fenrir" ? kit.run.ships > 2 : who === "curia" ? kit.run.parts.heal > 0 : true);
function because(reason) {
  const [who, words] = REASONS[reason];
  if (seen.has(reason) || !isHere(who) || $("radio")) return;
  seen.add(reason);
  nextTalk = 6;
  radio(who, words);
}
let nextTalk = 6;
let saidLast = "";
function chatter(seconds) {
  if (flying.flightNow().arriving || (nextTalk -= seconds) > 0) return;
  nextTalk = between(6, 9);
  if ($("radio")) return;
  const crew = Object.keys(CHATTER).filter((who) => isHere(who) && who !== saidLast);
  saidLast = oneOf(crew);
  radio(saidLast, oneOf(CHATTER[saidLast]));
}
// Somebody calls you. It comes up in the middle of the screen, where you're already looking,
// and you can see right through it. When the Tax Man is there it moves down out of his way.
let radioTimer = null;
function radio(who, words, seconds = 3) {
  $("radio")?.remove();
  clearInterval(radioTimer);
  const box = document.createElement("div");
  box.id = "radio";
  box.className = `${who} ${flying.flightNow()?.boss ? "low" : ""}`;
  const name = who === "cody" && kit.run.ships > 4 ? "Cody, ship five" : SPEAKERS[who];
  box.innerHTML = `<span class="call">${portrait(who)}</span><p><b>${name}</b><span></span></p>`;
  document.body.append(box);
  const line = box.querySelector("p span");
  let shown = 0,
    left = seconds;
  // The words come in one letter at a time, with a little beep.
  radioTimer = setInterval(() => {
    left -= 0.03;
    if (shown < words.length) {
      shown = Math.min(words.length, shown + 2);
      line.textContent = words.slice(0, shown);
      box.classList.toggle("talking", shown % 8 < 4);
      if (shown % 6 === 0) sound.tone(who === "harrison" ? 190 : who === "dusty" ? 420 : 320, 260, 0.03, 0.03, "square");
    } else box.classList.remove("talking");
    if (left <= 0) {
      clearInterval(radioTimer);
      box.remove();
    }
  }, 30);
}
function addCuria() {
  $("curia")?.remove();
  const button = document.createElement("button");
  button.id = "curia";
  document.body.append(button);
  const show = () => {
    const { heals } = flying.flightNow();
    button.innerHTML = `${portrait("curia")}<b>Heal</b><i>${heals}</i>`;
    button.disabled = heals <= 0;
  };
  // Not "click": a phone doesn't send one while your other thumb is flying the ship.
  button.addEventListener("pointerdown", () => {
    if (flying.callCuria()) {
      radio("curia", oneOf(["Hold still.", "There. Good as you were.", "I said duck."]));
      show();
    } else {
      sound.tap();
      radio("curia", "You're fine. Save me for later.", 1.6);
    }
  });
  show();
}
// It jumps up and down when you need it.
function showHurt() {
  const { hull, mostHull, heals } = flying.flightNow();
  $("curia")?.classList.toggle("hurt", heals > 0 && hull <= Math.ceil(mostHull / 2));
}
// Takes the radio and the flying buttons off the screen.
function hangUp() {
  clearInterval(radioTimer);
  for (const id of ["radio", "curia", "open-box"]) $(id)?.remove();
}
function addBoxButton() {
  const button = document.createElement("button");
  button.id = "open-box";
  button.innerHTML = `${picture("box")}<span>Open it?</span>`;
  button.addEventListener("pointerdown", () => {
    kit.run.boxes++;
    flying.openBox();
    if (flying.flightNow()?.boxIsOpen) button.remove();
  });
  document.body.append(button);
}
// Top right: what this trip is worth right now. It goes down when cargo breaks and up with crates.
let shownPay = "";
function showPay() {
  const worth = money(Math.max(0, payFor(flying.flightNow()) - taxTaken) + crates + bonus);
  if (worth === shownPay && $("right").textContent.includes(worth)) return;
  shownPay = worth;
  $("right").innerHTML = `<small>Pays</small> ${worth}`;
}
function note(text, color, lasts = 1.2, y = screen.high * 0.36) {
  notes = notes.filter((one) => one.y !== y); // one at a time, so they never pile up
  notes.push({ text, color, x: screen.wide / 2, y, time: 0, lasts });
}
function floatUp(text, color, at) {
  const [x, y] = art.toScreen(at.a, at.v);
  notes.push({ text, color, x, y, time: 0, lasts: 0.7 });
}
function earn(much, at) {
  points += much;
  kit.showScore(points);
  if (much >= 50 && at.kind !== "crate") floatUp(`${much}`, "lime", at);
}
function foundCrate(at) {
  crates += CRATE;
  floatUp(`+${money(CRATE)}`, "lemon", { a: at.a, v: at.v + 12 });
}
function hit() {
  shake = 0.35;
  const { hull, mostHull, heals, hits, job, cargo } = flying.flightNow();
  const isHalf = hull <= Math.ceil(mostHull / 2);
  if (hull === 1)
    radio(
      "harrison",
      oneOf([
        "Don't destroy my ship!",
        "That's MY ship! Be careful!",
        "One more hit and it comes out of your pay!",
      ]),
    );
  else if (isHalf && heals > 0)
    radio(
      "curia",
      oneOf(["Let me heal you!", "Tap me. I can fix that.", "You're bleeding. Let me heal you."]),
    );
  // Harrison doesn't fly. He counts the damage.
  else if (hits % 3 === 0)
    radio(
      "harrison",
      oneOf([
        `That's ${hits} dents. I'm billing the pilot.`,
        "Do you know what a wing costs? I do.",
        "I can hear the repair bill from my desk.",
      ]),
    );
  else if (cargo < 0.5 && Math.random() < 0.6)
    radio("harrison", `That was ${money(Math.round(withDeals(job.pay, kit.run) * (1 - cargo)))}. I felt it.`);
  else if (Math.random() < 0.35)
    radio("cody", oneOf(["That was a wing.", "I just fixed that.", "We hit it. I saw it. I waved."]));
}

// ----- THE TAX MAN -----
let taxTaken = 0; // what he's holding right now
let bonus = 0; // what he drops when you beat him
function taxed(much) {
  taxTaken = much;
  bonus = 0;
  note(`-${money(much)}`, "rose", 1.6, screen.high * 0.44);
}
const leaving = () => radio("harrison", "He's leaving with our money! Hit him!");
function beatBoss() {
  const { run } = kit;
  run.taxes++;
  run.taxShip = (run.taxShip ?? 0) + 1;
  run.gotAway = 0;
  bonus = payFor(flying.flightNow()); // the trip pays double
  taxTaken = 0; // and you keep what he took
  note("DOUBLE PAY!", "lemon", 2, screen.high * 0.44);
  radio("dusty", "I wouldn't believe it if I hadn't seen it with my own eyes!", 3.6);
}
function gotAway() {
  const { run } = kit;
  run.taxShip = (run.taxShip ?? 0) + 1;
  run.gotAway = (run.gotAway ?? 0) + 1;
  note("HE GOT AWAY!", "rose", 2);
  sound.bad();
  radio("harrison", `That was ${money(taxTaken)}. He's going to buy a better ship with it.`);
}

// ----- THE DELIVERY: you dock, they get their cargo, you get your money -----
// What they say. Which one depends on how much of it is left.
const THANKS = {
  perfect: ["PERFECT!", "NOT A SCRATCH!", "MARRY ME."],
  fine: ["CLOSE ENOUGH.", "I'VE HAD WORSE.", "IT STILL ROLLS."],
  bad: ["IT'S IN PIECES.", "I'M KEEPING THE TAPE.", "WHAT WAS IT?"],
  none: ["THIS IS AN EMPTY BOX."],
};
const howItWent = (cargo) => (cargo > 0.99 ? "perfect" : cargo > 0.6 ? "fine" : cargo > 0 ? "bad" : "none");
function arriving() {
  hangUp();
  note(flying.flightNow().job.to.toUpperCase(), "lemon", 1.9, overDock());
  [392, 523].forEach((pitch, i) => sound.tone(pitch, pitch, 0.3, 0.12, "triangle", i * 0.22));
}
// The words go over the roof, so they never cover the face.
const overDock = () => screen.high - art.alongSize() * 0.6 - 40;
function handOver() {
  sound.hiss(500, 0.3, 0.2);
}
function caught() {
  const { cargo } = flying.flightNow();
  notes = [];
  note(oneOf(THANKS[howItWent(cargo)]), cargo > 0.6 ? "lime" : "rose", 2, overDock());
  if (cargo > 0.6) sound.good();
  else sound.bad();
}
function paid() {
  const flight = flying.flightNow();
  const { a, v } = flight.ship;
  floatUp(`+${money(payFor(flight))}`, "lemon", { a, v: v - 34 });
  for (let i = 0; i < 7; i++) sound.tone(900 + i * 90, 1000 + i * 90, 0.06, 0.1, "square", i * 0.07);
}
const payFor = ({ job, cargo }) => Math.round(withDeals(job.pay, kit.run) * cargo);
const arrived = () => landWith(0.05, finish);
const towed = () => landWith(1.3, goHome);
function landWith(seconds, then) {
  hangUp();
  waitFor = { seconds, then };
}
function finish() {
  const { job, cargo } = flying.flightNow();
  const { run } = kit;
  const pay = payFor({ job, cargo });
  const company = companyEarns(run);
  run.credits = Math.max(0, run.credits + Math.max(0, pay - taxTaken) + crates + bonus + company);
  if (job.kind === "goat" && cargo > 0.99) run.goats++;
  const facts = [
    `${CARGO[job.kind].name}: ${Math.round(cargo * 100)}% of it made it. +${money(pay)}`,
    crates && `Crates: +${money(crates)}`,
    bonus && `You beat the Tax Man: +${money(bonus)}`,
    taxTaken && pay && `The Tax Man got away with: -${money(Math.min(pay, taxTaken))}`,
    company && `Your ships and ports: +${money(company)}`,
    `You have ${money(run.credits)}`,
  ];
  bonus = taxTaken = 0;
  flying.endFlight();
  sound.win();
  kit.won({
    heading:
      cargo > 0.99
        ? "Not a scratch"
        : cargo > 0.6
          ? "Close enough"
          : cargo > 0
            ? "Some of it"
            : "An empty box",
    lines: facts.filter(Boolean).join("\n"),
    points: points + Math.round(cargo * 300),
  });
}
function goHome() {
  const { run } = kit;
  run.credits += crates;
  bonus = taxTaken = 0;
  flying.endFlight();
  kit.lost({
    heading: "Towed",
    lines: [
      "The cargo is gone, so nobody pays you. The tow is free. He says hi.",
      crates && `Crates you saved: +${money(crates)}`,
      `You have ${money(run.credits)}`,
    ]
      .filter(Boolean)
      .join("\n"),
  });
}

// =====================================================================
// DRAWING
// =====================================================================
// Upright it's about 156 dots wide, so there is plenty of sky around the ships.
const fit = () => {
  const { wide, high, isSideways } = kit.size;
  return fitScreen(wide, high, isSideways ? 150 : (high / wide) * 156);
};

function draw(pen, wide, high, isPlaying) {
  if (!kit) return;
  fit();
  const time = performance.now() / 1000;
  const { place } = kit;
  const size = `${place} ${screen.wide} ${screen.high}`;
  if (painted?.size !== size) {
    art.paintSpace(place);
    painted = { size, dots: screen.dots.slice() };
  }
  screen.dots.set(painted.dots);
  const flight = flying.flightNow();
  if (flight) drawFlight(flight, time);
  else art.drawPort(place, kit.run, time, portFloor());
  const words = notes.map((one) => ({
    text: one.text,
    color: one.color,
    x: keepIn(one),
    y: one.y - one.time * 10,
  }));
  const jolt = () => (shake > 0 ? Math.round(between(-1, 1)) * screen.zoom : 0);
  pen.save();
  pen.translate(jolt(), jolt());
  showScreen(pen, words, '8px "Silkscreen"');
  pen.restore();
  if (flight && !hasSteered && flight.time < 6) {
    const [x, y] = art.toScreen(flight.ship.a, flight.ship.v);
    drawHand(pen, x * screen.zoom, (y + 20) * screen.zoom, "slide", time);
  }
}
const keepIn = ({ x, text }) => Math.max(text.length * 3, Math.min(screen.wide - text.length * 3, x));
// The dock sits right on top of the buttons.
const portFloor = () => Math.round(($("port")?.offsetTop ?? kit.size.high * 0.5) / screen.zoom) - 12;

const DRAW = {
  rock: (one, place) => art.drawRock(one, one.isIce ? 1 : place),
  ice: (one) => art.drawRock(one, 1),
  pirate: (one) => art.drawPirate(one.a, one.v),
  crate: (one) => art.drawCrate(one.a, one.v),
  bullet: (one, place, time) => art.drawBullet(one.a, one.v, time),
  gift: (one, place, time) => art.drawGift(one.what, one.a, one.v, time),
  moon: (one, place, time) => art.drawMoon(one.a, one.v, one.size, one.reach, time),
  bolt: (one, place, time) => art.drawLightning(one.a, one.isOn, time),
  boss: (one, place, time) => art.drawBoss(one.a, one.v, { isHit: one.flash > 0, time, ...one }),
};
const BEHIND = ["moon", "crate", "gift", "rock", "ice", "pirate", "boss", "bolt", "bullet"]; // what is drawn first
function drawFlight(flight, time) {
  const { ship, place } = flight;
  art.drawMovingSpace(place, flight.far);
  const things = [...flight.things].sort((a, b) => BEHIND.indexOf(a.kind) - BEHIND.indexOf(b.kind));
  for (const one of things) {
    DRAW[one.kind](one, place, time);
    if (one.flash > 0 && one.kind !== "boss") {
      const [x, y] = art.toScreen(one.a, one.v);
      art.drawSpark(x, y);
    }
  }
  for (const shot of flight.shots) art.drawShot(shot.a, shot.v, flight.parts.laser >= 4);
  const isGone = flight.isOver && flight.hull <= 0;
  const { arriving: here } = flight;
  const { DOCK } = flying;
  const isDelivered = here > DOCK.crate;
  if (here) {
    const at = flying.dockPlace();
    const isHappy = flight.cargo > 0.6;
    art.drawDock(place, at, time, here > DOCK.caught ? (isHappy ? "happy" : "mad") : "waiting");
    if (isDelivered && here < DOCK.caught) {
      const part = Math.min(1, (here - DOCK.crate) / (DOCK.caught - DOCK.crate));
      const from = ship.v + 10;
      const hop = Math.sin(part * Math.PI) * 10;
      art.drawCargo(flight.job.kind, ship.a + hop, from + (at.v - 27 - from) * part, 0);
    }
  }
  if (!isGone) {
    flying.helperSpots().forEach((spot, i) => {
      if (i === 0) art.drawNamed("mjolnir", spot.a, spot.v, time);
      else if (i === 1) {
        const at = flying.wolfSpot(spot);
        art.drawNamed("fenrir", at.a, at.v, time);
      } else if (i === 3) art.drawNamed("cody", spot.a, spot.v, time);
      else art.drawWingman(spot.a, spot.v, time);
    });
    if (flying.isCuriaHere()) art.drawNamed("curia", flight.curia.a, flight.curia.v, time);
    for (const zap of flight.zaps) art.drawZap(zap);
    if (!isDelivered) art.drawCargo(flight.job.kind, ship.a - ship.tilt * 3, ship.v - 21, time);
    art.drawShip(ship.a, ship.v, {
      tilt: ship.tilt,
      isBlinking: flight.safe > 0,
      shield: flight.shield,
      time,
      hasPod: !isDelivered,
    });
  }
  if (flight.sparkle > 0 && !isGone) art.drawCharm(ship.a, ship.v, flight.sparkle, time);
  for (const one of flight.booms) art.drawBoom(...art.toScreen(one.a, one.v), one.age, one.size);
  drawDials(flight);
}
// You, right now.
function faceNow({ hull, safe, boss, combo }) {
  if (hull <= 0 || safe > 0.3) return "dizzy";
  if (boss) return "angry";
  return combo >= 3 ? "hype" : "smug";
}
// Top left: your face, hearts, and how much cargo is left. Top right: how far to go.
function drawDials(flight) {
  const top = Math.ceil((art.isSide() ? 57 : 88) / screen.zoom); // right under the score
  art.drawPilot(faceNow(flight), 2, top - 4);
  art.drawHearts(flight.hull, flight.mostHull, 40, top);
  art.drawBar(
    40,
    top + 9,
    30,
    flight.cargo,
    flight.cargo > 0.6 ? art.GREEN : flight.cargo > 0.3 ? art.YELLOW : art.RED,
  );
  if (flight.arriving) return;
  const wide = 42,
    x = screen.wide - wide - 5;
  const { boss } = flight;
  art.drawBar(
    x,
    top + 1,
    wide,
    boss ? boss.hp / boss.mostHp : flight.time / flight.seconds,
    boss ? art.RED : art.BLUE,
  );
  if (!boss) art.drawTinyShip(x + Math.round((wide * flight.time) / flight.seconds), top + 2);
  if (flight.combo >= 1)
    notes.push({
      text: `x${Math.floor(flight.combo) + 1}`,
      color: "lime",
      x: screen.wide - 14,
      y: top + 25,
      time: 1,
      lasts: 1,
    });
}

const kit = begin(game);
