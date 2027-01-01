// =====================================================================
// THE GOLD STANDARD — you're the director
// =====================================================================
// A client hires you and tells you what they want, in their own words.
// Pick the star, the way it's played, and the effect, then call action.
// While the camera rolls, the crowd yells about what's wrong, things break,
// and the client changes their mind. Get the whole scene on film.
//   words.js   who hires you, what they say, what the crowd yells
//   set.js     the six sets and everything on them, in 3D
// Levels, points, endings and buttons are in ../kit/kit.js.
import { begin, sound, drawHand, clamp, mix, between, oneOf, shuffled, $ } from "../kit/kit.js";
import {
  ROWS,
  CHOICES,
  CHANGES,
  HAPPY,
  GRUMPY,
  PLACES,
  TITLES,
  REVIEWS,
  CROWDS,
  ASK_THE_CROWD,
  NO_IDEA,
} from "./words.js";
import * as set from "./set.js";

// ----- NUMBERS YOU CAN CHANGE -----
// Each list is for Simple, Normal and Genius.
const START_LOVE = 62; // how much the crowd likes it, from 0 to 100. At 0 they walk out
const LOVE = [2.6, -1.3, -2.8, -4.2]; // what happens every second with 0, 1, 2 or 3 things wrong
const TOUGH = [0.65, 1, 1.25];
const FIXED = 3,
  BROKE = [-7, -10, -12],
  VIKING = 8,
  SHOOED = -9;
const YELL_EVERY = [2, 3, 4.4]; // seconds between two yells from the crowd
const RING_SECONDS = [4.4, 3.6, 3];
const HOLD_SECONDS = 0.8;
const CROWD_FROM = 12; // the first level where you have to look at who's in the seats
const CHANGES_FROM = 7; // the first level where the client changes their mind
const TROUBLE_FROM = 2;
const VIKING_FROM = 9;
const GIFTS_FROM = 4;
const POINTS = { scene: 500, oneTake: 300, fix: 50, viking: 100, gift: 25, love: 5 };
const MOST_COMBO = 5;

// What can go wrong, and how to fix it. from: the first place it happens in.
const TROUBLES = {
  light: { how: "tap", from: 0, says: "The light fell asleep." },
  boom: { how: "tap", from: 0, says: "The microphone's in the movie now." },
  phone: { how: "tap", from: 0, says: "They took the call. They're still talking." },
  flat: { how: "twice", from: 1, says: "The set fell over." },
  leak: { how: "hold", from: 2, says: "Everybody's shoes are wet." },
  sandbag: { how: "tap", from: 3, says: "The sandbag landed on somebody." },
  thor: { how: "leave" }, // a Viking who's on the wrong set. Everybody loves him
};
const HOW_TO = { tap: "Tap", twice: "Tap twice", hold: "Hold", leave: "Leave him" };
const GIFTS = { rose: "A ROSE", coffee: "CREW'S AWAKE", star: "DOUBLE POINTS" };

let show, scene, love, shownLove, phase, clock; // phase: "brief", "roll" or "cut"
let troubles = [],
  gifts = [],
  powers = {},
  notes = [],
  finger = null,
  waitFor = null,
  time = 0,
  slate = 0, // the clapperboard is on the screen
  zoom = 0,
  before = 0;

const client = () => PLACES[kit?.place ?? 0];
const rowsNow = () => Object.keys(ROWS).filter((row) => ROWS[row].from <= kit.level);
const wrongRows = () => scene.rows.filter((row) => scene.picked[row] !== scene.want[row]);
const trayWide = () => ($("tray") && kit.size.isSideways ? $("tray").offsetWidth : 0);

const game = {
  id: "gold-standard",
  title: ["The Gold", "Standard"],
  way: "sideways",
  lead: "Everybody has notes. You're the director.",
  enter: "Quiet on set",
  hasScore: true,
  help: [
    "Hold your phone sideways. It works even if your screen is locked.",
    "The client tells you what they want. They don't always say it straight.",
    "Pick a star, how to play it, and an effect. Then tap Action.",
    "The crowd yells when something's wrong. Change it while the camera rolls.",
    "Clients change their minds. Watch for the yellow bubble.",
    "If the client doesn't know how to play it, look at who's in the seats.",
    "Something broke? The ring says how to fix it.",
    "If a Viking walks through, let him.",
  ],
  places: PLACES.map((place) => place.name),
  newRun: () => ({ great: 0, vikings: 0, changes: 0 }),
  endings: {
    statue: {
      title: "They made a statue.",
      text: "420 shows. They put up a statue of you out front. It's pointing at something. Nobody knows what.",
      when: (run) => run.isFinished && run.lost < 60,
    },
    back: {
      title: "They'll be back.",
      text: "420 shows, and a lot of people walked out. They bought tickets again. They wanted to see it go wrong.",
      when: (run) => run.isFinished && run.lost >= 60,
    },
    cut: {
      title: "Final cut.",
      text: "Ten great shows in a row. Nobody gives you notes anymore. You kind of miss it.",
      when: (run) => run.great >= 10,
    },
    viking: {
      title: "Starring the Viking.",
      text: "He's walked through 15 of your shots. He's on the poster now. You're not.",
      when: (run) => run.vikings >= 15,
    },
    notes: {
      title: "Yes, boss.",
      text: "Clients changed their minds on you 100 times, and you said fine every time. You said it with your teeth.",
      when: (run) => run.changes >= 100,
    },
    fired: {
      title: "Student film.",
      text: "20 crowds walked out. You're back to making movies in your mom's garage. She has notes.",
      when: (run) => run.lost >= 20,
    },
  },

  startLevel() {
    const { level, hard } = kit;
    set.buildSet(kit.place);
    show = {
      scenes: level < 3 ? 2 : Math.round(mix(2, 5, hard)),
      number: 0,
      points: 0,
      combo: 0,
      fixed: 0,
      missed: 0,
      oneTakes: 0,
      title: TITLES.map(oneOf).join(" "),
    };
    love = shownLove = START_LOVE;
    powers = {};
    notes = [];
    waitFor = null;
    scene = null;
    buildTray();
    nextScene();
  },
  clear() {
    for (const id of ["tray", "client"]) $(id)?.remove();
    hush();
    set.buildSet(0);
    troubles = [];
    gifts = [];
  },
  update,
  press(at) {
    finger = at;
    if (phase !== "roll") return sound.tap();
    const near = (spot) => Math.hypot(at.x - spot.x, at.y - spot.y);
    const gift = gifts.find((one) => near(set.giftSpot(one)) < 44);
    if (gift) return openGift(gift);
    const [closest] = troubles
      .map((one) => ({ one, far: near(set.troubleSpot(one)) }))
      .sort((a, b) => a.far - b.far);
    if (closest && closest.far < 62) return touch(closest.one);
    sound.tap();
  },
  move(at) {
    if (finger) finger = at;
  },
  lift() {
    finger = null;
  },
  draw,
  get state() {
    return {
      show,
      scene,
      love,
      phase,
      troubles,
      gifts,
      waitFor: !!waitFor,
      spot: set.troubleSpot,
      giftSpot: set.giftSpot,
    };
  }, // for testing
};

// =====================================================================
// BEFORE THE TAKE: the client tells you what they want
// =====================================================================
function nextScene() {
  const rows = rowsNow();
  const { level, hard, skill } = kit;
  const last = scene?.want ?? {};
  const want = {};
  for (const row of rows) want[row] = oneOf(Object.keys(CHOICES[row]).filter((one) => one !== last[row]));
  scene = {
    rows,
    want,
    picked: {},
    film: 0, // 0 to 1. At 1 you have the whole scene
    wrongSeconds: 0,
    changesAt:
      level < CHANGES_FROM
        ? []
        : splitUp(Math.max(1, Math.round(mix(1, 3.3, hard) - (skill === 0 ? 0.5 : 0)))),
    seats: null,
  };
  // The crowd can be the clue for How. Later on, one thing can have no clue at all.
  const asksCrowd = level >= CROWD_FROM && Math.random() < 0.45;
  const noIdea = !asksCrowd && level > 60 && Math.random() < mix(0.15, 0.5, hard) ? oneOf(rows) : null;
  scene.seats = asksCrowd ? oneOf(CROWDS[want.how]) : null;
  scene.lines = shuffled(
    rows.map((row) =>
      row === noIdea ? NO_IDEA[row] : row === "how" && asksCrowd ? oneOf(ASK_THE_CROWD) : clueFor(row),
    ),
  );
  phase = "brief";
  troubles = [];
  gifts = [];
  $("right").textContent = `Scene ${show.number + 1}/${show.scenes}`;
  showTray();
  showBrief();
}
const splitUp = (many) => Array.from({ length: many }, (_, i) => (i + 1) / (many + 1));
// Plain clues at the start, sly ones later. Genius only gets sly ones.
function clueFor(row) {
  const { level, skill } = kit;
  const sly = skill === 2 ? 1 : clamp((level - 10) / 70) * [0.45, 0.9][skill];
  const { plain, sly: hard } = CHOICES[row][scene.want[row]];
  return oneOf(Math.random() < sly ? hard : plain);
}
function clientBox(className) {
  $("client")?.remove();
  const box = Object.assign(document.createElement(className === "small" ? "button" : "div"), {
    id: "client",
    className,
  });
  document.body.append(box);
  return box;
}
const portrait = () => `<img src="../kit/crew/${client().face}.webp" alt="">`;
function showBrief() {
  const { client: name, job, hello } = client();
  const box = clientBox("brief");
  const lines =
    show.number === 0 && kit.run.tries === 1 && (kit.level - 1) % 5 === 0
      ? [hello, ...scene.lines]
      : scene.lines;
  box.innerHTML = `${portrait()}<div><p class="who">${name}</p><p class="who"><small style="margin:0">${job}</small></p></div>
    <div class="sheet"><h2>${show.title}</h2>${lines.map((line) => `<q>${line}</q>`).join("")}
    ${scene.seats ? `<p class="seats"><b>In the seats:</b> ${scene.seats}</p>` : ""}</div>
    <button class="main" id="action">Action!</button>`;
  $("action").addEventListener("click", roll);
  showAction();
}
function showAction() {
  const button = $("action");
  if (!button) return;
  const missing = scene.rows.filter((row) => !scene.picked[row]);
  button.disabled = missing.length > 0;
  button.textContent = missing.length
    ? `Pick ${missing.map((row) => ({ who: "a star", how: "how to play it", what: "an effect" })[row]).join(", ")}`
    : "Action!";
}
function showWords(words, { isNew = false, title = "" } = {}) {
  const box = clientBox("small");
  box.innerHTML = `${portrait()}<span class="words ${isNew ? "new" : ""}">${title ? `<b>${title}</b>` : ""}${words}</span>`;
  box.addEventListener("click", () => showWords(lastBrief(), {})); // tap to hear it again
  clearTimeout(showWords.timer);
  // On Genius you have to remember it, or ask again.
  if (kit.skill === 2)
    showWords.timer = setTimeout(() => $("client")?.querySelector(".words")?.remove(), 6000);
}
const lastBrief = () => scene.lines.join(" ") + (scene.seats ? ` (${scene.seats})` : "");

// =====================================================================
// THE CALL SHEET: the buttons
// =====================================================================
const draw24 = (inside) => `<svg viewBox="0 0 48 48" aria-hidden="true">${inside}</svg>`;
const ICONS = {
  loud: draw24(
    '<path fill="#f09a2e" d="M6 19h9l17-10v30L15 29H6z"/><path fill="#b9671a" d="M12 29h7l3 11h-7z"/><path stroke="#f0c14b" stroke-width="3.4" stroke-linecap="round" d="M37 16l6-4M38 24h7M37 32l6 4"/>',
  ),
  funny: draw24(
    '<circle cx="24" cy="24" r="18" fill="#ffd23a"/><path stroke="#3a2204" stroke-width="3" stroke-linecap="round" fill="none" d="M13 20l6-3M35 20l-6-3"/><path fill="#3a2204" d="M12 26h24a12 12 0 01-24 0z"/><path fill="#ff6a6a" d="M17 34a12 12 0 0014 0 8 8 0 00-14 0z"/>',
  ),
  tender: draw24(
    '<path fill="#ff6f91" d="M24 42C8 30 5 23 5 17a9.500 9.500 0 0119-3 9.500 9.500 0 0119 3c0 6-3 13-19 25z"/><path fill="#ffc2d1" d="M12 14a5 5 0 016-2c-4 1-5 4-5 7z"/>',
  ),
  scary: draw24(
    '<path fill="#b9f5c9" d="M9 42V22a15 15 0 0130 0v20l-5-4-5 4-5-4-5 4-5-4z"/><ellipse cx="18.500" cy="21" rx="3" ry="4.500" fill="#17141a"/><ellipse cx="29.500" cy="21" rx="3" ry="4.500" fill="#17141a"/><ellipse cx="24" cy="31" rx="3.500" ry="4.500" fill="#17141a"/>',
  ),
  fog: draw24(
    '<path fill="#dfe6f5" d="M13 27a8 8 0 01.500-16 11 11 0 0120-1A9 9 0 0137 27z"/><path stroke="#a9b6d0" stroke-width="3.600" stroke-linecap="round" d="M7 33h28M14 40h28"/>',
  ),
  confetti: draw24(
    '<path fill="#f0c14b" d="M6 42l9-24 15 15z"/><path fill="#b9671a" d="M12 26l10 11-5 2-7-8z"/><g stroke-width="4" stroke-linecap="round"><path stroke="#ff4f6d" d="M25 14l2-7"/><path stroke="#3fa9ff" d="M33 21l8-5"/><path stroke="#4fd67a" d="M35 29l8 2"/><path stroke="#b56bff" d="M37 7l2 2"/><path stroke="#ffd23a" d="M17 9l1 1"/></g>',
  ),
  fire: draw24(
    '<path fill="#ff6a1e" d="M25 3c2 9 14 14 14 27a15 15 0 01-30 0c0-7 4-10 6-16 3 2 4 5 4 8 4-5 6-11 6-19z"/><path fill="#ffd23a" d="M24 22c1 5 7 7 7 13a7.500 7.500 0 01-15 0c0-4 3-5 4-8 2 1 3 2 3 4 1-3 1-6 1-9z"/>',
  ),
  rain: draw24(
    '<path fill="#8d9ab8" d="M13 25a8 8 0 01.500-16 11 11 0 0120-1A9 9 0 0137 25z"/><path stroke="#3fa9ff" stroke-width="4" stroke-linecap="round" d="M14 32l-3 8M25 32l-3 8M36 32l-3 8"/>',
  ),
};
function buildTray() {
  $("tray")?.remove();
  const tray = Object.assign(document.createElement("div"), { id: "tray" });
  tray.innerHTML = rowsNow()
    .map(
      (row) =>
        `<div class="row"><h3>${ROWS[row].title}</h3>${Object.entries(CHOICES[row])
          .map(
            ([id, { name }]) =>
              `<button data-row="${row}" data-pick="${id}">${ICONS[id] ?? `<img src="../kit/crew/${id === "dusty" ? "dusty-walks" : id}.webp" alt="">`}${name}</button>`,
          )
          .join("")}</div>`,
    )
    .join("");
  document.body.append(tray);
  for (const button of tray.querySelectorAll("button"))
    button.addEventListener("click", () => choose(button.dataset.row, button.dataset.pick));
}
function choose(row, one) {
  if (phase === "cut" || scene.picked[row] === one) return sound.tap();
  scene.picked[row] = one;
  sound.tone(420, 620, 0.08, 0.16, "triangle");
  if (phase === "roll") {
    // The crowd says what they think about it right away.
    scene.nextYell = 0.5;
    scene.yellAbout = row;
    if (one !== scene.want[row]) love = Math.max(1, love - 2);
  }
  showTray();
  showAction();
}
function showTray() {
  // Simple shows you what's right and what isn't.
  const isMarked = phase === "roll" && kit.skill === 0;
  for (const button of $("tray").querySelectorAll("button")) {
    const { row, pick } = button.dataset;
    const isPicked = scene.picked[row] === pick;
    button.setAttribute("aria-pressed", isPicked);
    button.className = isPicked && isMarked ? (scene.want[row] === pick ? "good" : "bad") : "";
  }
}

// =====================================================================
// THE TAKE
// =====================================================================
function roll() {
  phase = "roll";
  slate = 0.9;
  clock = 0;
  before = -1;
  Object.assign(scene, {
    nextYell: 1.6,
    nextTrouble: between(2.5, 4),
    nextGift: between(6, 10),
    yellAbout: null,
    happyFor: 0,
  });
  sound.hiss(1500, 0.06, 0.6); // clack
  showWords(lastBrief());
  showTray();
}
function update(seconds) {
  time += seconds;
  shownLove += (love - shownLove) * Math.min(1, seconds * 4);
  slate = Math.max(0, slate - seconds);
  for (const note of notes) note.time += seconds;
  notes = notes.filter((note) => note.time < 1.2);
  for (const kind of Object.keys(powers)) if ((powers[kind] -= seconds) <= 0) delete powers[kind];
  for (const yell of yells) if ((yell.left -= seconds) <= 0) yell.box.remove();
  yells = yells.filter((yell) => yell.left > 0);
  if (waitFor) {
    if ((waitFor.seconds -= seconds) > 0) return;
    const { then } = waitFor;
    waitFor = null;
    return then();
  }
  zoom = clamp(zoom + (phase === "roll" ? seconds * 0.12 : -seconds));
  if (phase !== "roll") return;
  clock += seconds;
  playMusic();
  const wrong = wrongRows().length;
  scene.wrongSeconds += wrong ? seconds : 0;
  const pull = LOVE[wrong];
  love = clamp(love + pull * (pull < 0 ? TOUGH[kit.skill] * mix(0.8, 1.7, kit.hard) : 1) * seconds, 0, 100);
  // One thing wrong is slow film. Two things wrong is no film.
  scene.film +=
    ((wrong === 0 ? 1 : wrong === 1 && scene.rows.length > 1 ? 0.25 : 0) * seconds) / mix(6.5, 10, kit.hard);
  if (scene.film >= scene.changesAt[0] && !wrong) changeMind();
  crowdYells(seconds);
  makeTrouble(seconds);
  for (const one of troubles) moveTrouble(one, seconds);
  troubles = troubles.filter((one) => !one.isDone);
  for (const gift of gifts) moveGift(gift, seconds);
  gifts = gifts.filter((gift) => !gift.isDone);
  if (love <= 0) return walkOut();
  if (scene.film >= 1) cut();
}
// The client wants something else now.
function changeMind() {
  scene.changesAt.shift();
  const row = oneOf(scene.rows);
  scene.want[row] = oneOf(Object.keys(CHOICES[row]).filter((one) => one !== scene.want[row]));
  kit.run.changes++;
  const words = clueFor(row);
  scene.lines = [words];
  scene.seats = null;
  scene.nextYell = 2.4;
  scene.yellAbout = null;
  showWords(words, { isNew: true, title: oneOf(CHANGES) });
  showTray();
  for (const [i, pitch] of [660, 520, 660].entries())
    sound.tone(pitch, pitch, 0.12, 0.16, "square", i * 0.13);
}
function cut() {
  phase = "cut";
  show.number++;
  const isOneTake = scene.wrongSeconds < 1;
  if (isOneTake) show.oneTakes++;
  love = clamp(love + 8, 0, 100);
  troubles = [];
  gifts = [];
  $("client")?.remove();
  hush();
  sound.clap(Math.round(love / 2), 1.7);
  earn(POINTS.scene + (isOneTake ? POINTS.oneTake : 0), isOneTake ? "ONE TAKE!" : "CUT! GOT IT.");
  waitFor = { seconds: 1.8, then: show.number >= show.scenes ? finish : nextScene };
}
function walkOut() {
  phase = "cut";
  troubles = [];
  gifts = [];
  $("client")?.remove();
  hush();
  sound.bad();
  say("THEY'RE LEAVING!");
  waitFor = {
    seconds: 1.8,
    then() {
      kit.run.great = 0;
      kit.lost({
        heading: "They walked out",
        lines: `${show.title} closed in the middle of scene ${show.number + 1}. ${client().client} wants to talk to you in the hallway.`,
      });
    },
  };
}
function finish() {
  const isGreat = love >= 70;
  kit.run.great = isGreat ? kit.run.great + 1 : 0;
  earn(Math.round(love) * POINTS.love, "");
  sound.win();
  kit.won({
    heading: isGreat ? "Standing ovation" : love >= 35 ? "It's a hit" : "It's finished",
    lines: `"${oneOf(REVIEWS[isGreat ? "great" : "fine"])}"  ${show.title}. ${show.oneTakes} of ${show.scenes} scenes in one take.`,
    points: show.points,
  });
}

// =====================================================================
// THE CROWD
// =====================================================================
let yells = []; // { box, left }
function hush() {
  for (const { box } of yells) box.remove();
  yells = [];
}
// Every few seconds somebody yells about one of your choices. They're always right.
function crowdYells(seconds) {
  if ((scene.nextYell -= seconds) > 0) return;
  scene.nextYell = YELL_EVERY[kit.skill] * between(0.8, 1.2);
  const wrong = wrongRows();
  const row = scene.yellAbout ?? (wrong.length && Math.random() < 0.8 ? oneOf(wrong) : oneOf(scene.rows));
  scene.yellAbout = null;
  const isRight = !wrong.includes(row);
  yell(oneOf(CHOICES[row][scene.picked[row]][isRight ? "good" : "bad"]), isRight ? "good" : "bad");
  if (!wrong.length && Math.random() < 0.25) showWords(oneOf(HAPPY));
  else if (wrong.length && clock > 5 && Math.random() < 0.15)
    showWords(lastBrief(), { title: oneOf(GRUMPY) });
}
function yell(words, kind) {
  hush();
  const box = Object.assign(document.createElement("div"), {
    className: `shout ${kind}`,
    textContent: words,
  });
  document.body.append(box);
  const wide = kit.size.wide - trayWide();
  const half = box.offsetWidth / 2 + 10;
  box.style.left = `${clamp(between(0.15, 0.85) * wide, half, wide - half)}px`;
  box.style.top = `${kit.size.high - headsHigh() - 22}px`;
  yells.push({ box, left: 2 });
  if (kind === "good") sound.tone(500, 760, 0.12, 0.12, "triangle");
  else sound.tone(260, 190, 0.18, 0.14, "sawtooth");
}

// =====================================================================
// WHEN THINGS BREAK
// =====================================================================
function makeTrouble(seconds) {
  if ((scene.nextGift -= seconds) <= 0) {
    scene.nextGift = between(8, 13);
    if (kit.level >= GIFTS_FROM && !gifts.length) throwGift();
  }
  if ((scene.nextTrouble -= seconds) > 0 || kit.level < TROUBLE_FROM) return;
  scene.nextTrouble = mix(5.2, 2, kit.hard) * between(0.8, 1.25);
  if (kit.level >= VIKING_FROM && !troubles.some((one) => one.kind === "thor") && Math.random() < 0.13)
    return add("thor");
  const kinds = Object.keys(TROUBLES).filter(
    (kind) => TROUBLES[kind].from <= kit.place && !troubles.some((one) => one.kind === kind),
  );
  if (kinds.length) add(oneOf(kinds));
}
function add(kind) {
  const { how } = TROUBLES[kind];
  troubles.push({
    kind,
    how,
    x: kind === "thor" ? -6.4 : set.sides(),
    time: 0,
    part: 0,
    held: 0,
    taps: 0,
    lasts: RING_SECONDS[kit.skill] * mix(1.15, 0.8, kit.hard) * (how === "tap" ? 1 : 1.3),
  });
  if (kind === "phone") for (let i = 0; i < 3; i++) sound.tone(1300, 1500, 0.09, 0.08, "square", i * 0.16);
  else if (kind !== "thor") sound.tone(260, 180, 0.14, 0.12, "square");
}
function moveTrouble(one, seconds) {
  one.time += seconds;
  one.part = clamp(one.time / one.lasts);
  if (one.kind === "thor") {
    one.x += seconds * 1.7;
    if (one.x < 6.4) return;
    one.isDone = true;
    kit.run.vikings++;
    love = clamp(love + VIKING, 0, 100);
    return earn(POINTS.viking, "WHO WAS THAT?");
  }
  if (one.how === "hold" && finger) {
    const spot = set.troubleSpot(one);
    if (Math.hypot(finger.x - spot.x, finger.y - spot.y) < 70) one.held += seconds;
    if (one.held >= HOLD_SECONDS) return fixed(one);
  }
  if (powers.coffee && one.time > 0.6) return fixed(one);
  if (one.part < 1) return;
  one.isDone = true;
  show.missed++;
  show.combo = 0;
  love = clamp(love + BROKE[kit.skill], 0, 100);
  sound.bad();
  say(TROUBLES[one.kind].says);
}
function touch(one) {
  if (one.how === "leave") {
    one.isDone = true;
    love = clamp(love + SHOOED, 0, 100);
    sound.bad();
    return say("They liked the Viking!");
  }
  one.taps++;
  sound.tap();
  if (one.how === "tap" || (one.how === "twice" && one.taps >= 2)) fixed(one);
}
function fixed(one) {
  one.isDone = true;
  show.fixed++;
  show.combo = Math.min(MOST_COMBO, show.combo + 1);
  love = clamp(love + FIXED, 0, 100);
  sound.tone(500 + show.combo * 80, 800 + show.combo * 80, 0.1, 0.16, "triangle");
  earn(POINTS.fix * show.combo, show.combo > 1 ? `FIXED x${show.combo}` : "FIXED", set.troubleSpot(one));
}
// ----- WHAT THE CROWD THROWS -----
function throwGift() {
  gifts.push({ kind: love < 40 ? "rose" : oneOf(Object.keys(GIFTS)), x: between(-2.4, 2.4), y: -1, time: 0 });
  sound.tone(400, 900, 0.3, 0.1, "sine");
}
function moveGift(gift, seconds) {
  gift.time += seconds;
  const part = clamp(gift.time / 0.7);
  gift.y = mix(-1, 1, part) + Math.sin(part * Math.PI) * 1.4 + Math.sin(gift.time * 4) * 0.05;
  if (gift.time > 4.5) gift.isDone = true;
}
function openGift(gift) {
  const at = set.giftSpot(gift);
  gift.isDone = true;
  if (gift.kind === "rose") love = clamp(love + 12, 0, 100);
  else powers[gift.kind] = 9;
  sound.good();
  earn(POINTS.gift, GIFTS[gift.kind], at);
}

// =====================================================================
// POINTS, WORDS AND MUSIC
// =====================================================================
function earn(points, why, at) {
  const won = points * (powers.star ? 2 : 1);
  show.points += won;
  kit.showScore(show.points);
  if (why) notes.push({ text: `${why} +${won}`, ...(at ?? middle()), color: "#ffe58a", time: 0 });
}
const middle = () => ({ x: (kit.size.wide - trayWide()) / 2, y: kit.size.high * 0.45 });
const say = (text) => notes.push({ text, ...middle(), color: "#ff9a90", time: -0.6 });
const TUNES = {
  loud: { notes: [110, 110, 165, 110, 196, 165, 147, 131], every: 0.16, type: "sawtooth" },
  funny: { notes: [262, 330, 277, 349, 294, 370, 311, 392], every: 0.2, type: "triangle" },
  tender: { notes: [262, 330, 392, 494, 392, 330], every: 0.42, type: "sine" },
  scary: { notes: [110, 117, 110, 104, 110, 156], every: 0.48, type: "sine" },
};
function playMusic() {
  const tune = TUNES[scene.picked.how];
  const beat = Math.floor(clock / tune.every);
  if (beat === before) return;
  before = beat;
  const pitch = tune.notes[beat % tune.notes.length];
  sound.tone(pitch, pitch, tune.every * 1.5, 0.07, tune.type);
  if (beat % 2 === 0) sound.tone(pitch / 2, pitch / 2, tune.every * 1.5, 0.07, "triangle");
}

// =====================================================================
// DRAWING: what you see through the camera
// =====================================================================
const headsHigh = () => Math.min(64, kit.size.high * 0.12);
let last = 0;
function draw(pen, wide, high, isPlaying) {
  if (!kit) return;
  const now = performance.now() / 1000;
  const seconds = Math.min(0.05, now - last);
  last = now;
  pen.clearRect(0, 0, wide, high);
  const right = trayWide();
  const isOn = isPlaying && scene;
  // On the start page everybody takes a turn.
  const turn = Math.floor(now / 4);
  const demo = {
    who: ["harrison", "curia", "cody", "dusty"][turn % 4],
    how: ["loud", "tender", "funny", "scary"][turn % 4],
    what: ["fire", "fog", "confetti", "rain"][turn % 4],
  };
  const { who, how, what } = isOn
    ? {
        who: scene.rows.includes("who")
          ? scene.picked.who
          : ["harrison", "dusty", "cody", "curia"][(show.number + kit.level) % 4],
        ...scene.picked,
      }
    : demo;
  set.drawSet(wide, high, {
    time: now,
    seconds,
    who: isOn && scene.rows.includes("who") ? scene.picked.who : who,
    how,
    what,
    isRolling: !isOn || phase === "roll",
    troubles,
    gifts,
    zoom,
    right: isOn ? right : wide > high ? wide * 0.42 : 0,
  });
  if (!isOn) return;
  const free = wide - right;
  drawCrowd(pen, free, high, now);
  drawFinder(pen, free, high, now);
  drawDials(pen, free, high);
  for (const one of troubles) drawRing(pen, one, now);
  for (const gift of gifts) {
    const { x, y } = set.giftSpot(gift);
    ring(pen, x, y, 32, 1 - gift.time / 4.5, "#8dffa8");
  }
  drawNotes(pen, free);
  if (slate > 0) drawSlate(pen, free, high);
  showHand(pen, now);
}
// The backs of everybody's heads.
function drawCrowd(pen, wide, high, now) {
  const size = headsHigh() * 0.5;
  const many = Math.ceil(wide / (size * 2.5));
  pen.fillStyle = "#08070a";
  pen.fillRect(0, high - size * 0.7, wide, size);
  for (let i = 0; i < many; i++) {
    // When they're bored, they leave. The back row goes first.
    if (((i * 37) % 100) / 100 > shownLove / 38 + 0.15) continue;
    const happy = clamp((shownLove - 55) / 40);
    const hop = Math.abs(Math.sin(now * (5 + (i % 3)) + i * 1.9)) * happy * size * 0.5;
    const x = (i + 0.5) * size * 2.5,
      y = high - size * 1.1 - hop + (i % 2) * size * 0.25;
    pen.beginPath();
    pen.arc(x, y, size * (0.78 + (i % 3) * 0.07), 0, 7);
    pen.fill();
    pen.beginPath();
    pen.ellipse(x, y + size * 1.5, size * 1.15, size, 0, 0, 7);
    pen.fill();
    if (happy > 0.45 && i % 2) {
      pen.lineWidth = size * 0.34;
      pen.lineCap = "round";
      pen.strokeStyle = "#08070a";
      for (const side of [-1, 1]) {
        pen.beginPath();
        pen.moveTo(x + side * size * 0.9, y + size);
        pen.lineTo(x + side * size * 1.15, y - size * (0.6 + Math.sin(now * 8 + i) * 0.2));
        pen.stroke();
      }
    }
  }
}
// The corners, and the red dot.
function drawFinder(pen, wide, high, now) {
  pen.strokeStyle = "rgba(255, 255, 255, .75)";
  pen.lineWidth = 2.5;
  const long = 24,
    edge = { l: 14, r: wide - 20, t: 48, b: high - headsHigh() - 16 };
  for (const [x, y, a, b] of [
    [edge.l, edge.t, 1, 1],
    [edge.r, edge.t, -1, 1],
    [edge.l, edge.b, 1, -1],
    [edge.r, edge.b, -1, -1],
  ]) {
    pen.beginPath();
    pen.moveTo(x + a * long, y);
    pen.lineTo(x, y);
    pen.lineTo(x, y + b * long);
    pen.stroke();
  }
  if (phase !== "roll" || Math.floor(now * 2) % 2) return;
  pen.fillStyle = "#ff2b3a";
  pen.beginPath();
  pen.arc(edge.r - 16, edge.t + 18, 7, 0, 7);
  pen.fill();
}
// Two bars: how much the crowd likes it, and how much of the scene is on film.
function drawDials(pen, wide, high) {
  if (phase === "brief") return;
  const long = Math.min(230, wide * 0.36),
    y = high - 20;
  const bar = (x, part, color, name) => {
    pen.fillStyle = "#000";
    pen.fillRect(x - 3, y - 3, long + 6, 18);
    pen.fillStyle = "#3a3340";
    pen.fillRect(x, y, long, 12);
    pen.fillStyle = color;
    pen.fillRect(x, y, long * clamp(part), 12);
    pen.font = "800 14px Inter, sans-serif";
    pen.textAlign = "left";
    pen.lineWidth = 4;
    pen.strokeStyle = "#000";
    pen.strokeText(name, x, y - 7);
    pen.fillStyle = "#fff";
    pen.fillText(name, x, y - 7);
  };
  bar(20, shownLove / 100, shownLove > 55 ? "#5fd67a" : shownLove > 28 ? "#f0c14b" : "#ff4a4a", "Crowd");
  const x = wide - long - 26;
  bar(x, scene.film, "#f6efdd", "Film");
  pen.fillStyle = "#17141a"; // the holes in the film
  for (let i = 8; i < long; i += 16) pen.fillRect(x + i, y + 4, 5, 4);
}
function ring(pen, x, y, size, left, color) {
  pen.lineWidth = 9;
  pen.strokeStyle = "rgba(0, 0, 0, .6)";
  pen.beginPath();
  pen.arc(x, y, size, 0, 7);
  pen.stroke();
  pen.lineWidth = 5;
  pen.strokeStyle = color;
  pen.beginPath();
  pen.arc(x, y, size, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * clamp(left));
  pen.stroke();
}
function drawRing(pen, one, now) {
  const { x, y } = set.troubleSpot(one);
  if (one.how !== "leave") {
    const left = 1 - one.part;
    ring(pen, x, y, 34, left, left > 0.5 ? "#ffe14a" : Math.floor(now * 8) % 2 ? "#ff4a4a" : "#fff");
    if (one.held > 0) ring(pen, x, y, 24, one.held / HOLD_SECONDS, "#8dffa8");
  } else if (kit.level > 30) return;
  text(pen, HOW_TO[one.how], x, y + (one.how === "leave" ? -70 : 56), 15, "#fff");
}
function text(pen, words, x, y, size, color, letters = "800 SIZEpx Inter, sans-serif") {
  pen.font = letters.replace("SIZE", size);
  pen.textAlign = "center";
  pen.lineJoin = "round";
  pen.lineWidth = size * 0.32;
  pen.strokeStyle = "rgba(0, 0, 0, .85)";
  pen.strokeText(words, x, y);
  pen.fillStyle = color;
  pen.fillText(words, x, y);
}
function drawNotes(pen, wide) {
  for (const note of notes) {
    const size = 27;
    pen.font = `400 ${size}px Limelight, serif`;
    const half = pen.measureText(note.text).width / 2 + 8;
    pen.globalAlpha = clamp(2.2 - note.time * 2);
    text(
      pen,
      note.text,
      clamp(note.x, half, wide - half),
      note.y - Math.max(0, note.time) * 26,
      size,
      note.color,
      "400 SIZEpx Limelight, serif",
    );
  }
  pen.globalAlpha = 1;
}
// The clapperboard.
function drawSlate(pen, wide, high) {
  const big = Math.min(wide * 0.5, high * 0.8),
    x = (wide - big) / 2,
    y = high * 0.34 + (slate < 0.25 ? (0.25 - slate) * high * 4 : 0);
  pen.fillStyle = "#17141a";
  pen.fillRect(x, y, big, big * 0.5);
  pen.strokeStyle = "#f6efdd";
  pen.lineWidth = 3;
  pen.strokeRect(x + 7, y + 7, big - 14, big * 0.5 - 14);
  pen.textAlign = "center";
  pen.fillStyle = "#f6efdd";
  let size = big * 0.11;
  pen.font = `400 ${size}px Limelight, serif`;
  size *= Math.min(1, (big * 0.88) / pen.measureText(show.title).width);
  pen.font = `400 ${size}px Limelight, serif`;
  pen.fillText(show.title, wide / 2, y + big * 0.2);
  pen.font = `800 ${big * 0.075}px Inter, sans-serif`;
  pen.fillText(`Scene ${show.number + 1}`, wide / 2, y + big * 0.37);
  for (const tilt of [0, -clamp((slate - 0.55) * 3) * 0.5]) {
    pen.save();
    pen.translate(x, y);
    pen.rotate(tilt);
    pen.fillStyle = "#f6efdd";
    pen.fillRect(0, tilt === 0 ? -big * 0.06 : -big * 0.13, big, big * 0.065);
    pen.fillStyle = "#17141a";
    for (let i = 0; i < 6; i++) {
      const top = tilt === 0 ? -big * 0.06 : -big * 0.13,
        a = (i * big) / 6 + big * 0.03;
      pen.beginPath();
      pen.moveTo(a, top);
      pen.lineTo(a + big * 0.08, top);
      pen.lineTo(a + big * 0.05, top + big * 0.065);
      pen.lineTo(a - big * 0.03, top + big * 0.065);
      pen.fill();
    }
    pen.restore();
    if (slate < 0.55) break;
  }
}
// On the first level a hand shows you where to start.
function showHand(pen, now) {
  if (kit.level > 1 || show.number > 0 || phase !== "roll" || kit.skill !== 0) return;
  if (!wrongRows().length) return;
  const at = { x: kit.size.wide - trayWide() - 30, y: kit.size.high * 0.45 };
  drawHand(pen, at.x, at.y, "tap", now);
}

const kit = begin(game);
