// =====================================================================
// THE KIT — what every small SGT game shares
// =====================================================================
// RONALD'S RULES FOR EVERY GAME:
//   - 420 levels at most, and 6 endings. It gets harder as you go.
//   - Simple, Normal and Genius.
//   - The screen shows you what to do. The ? button is only a backup.
//   - It is different every time you play.
//   - You can always see what is hurting you.
//   - Things you touch do something. What opens also shuts.
//   - Every game has its own world and its own lettering.
//   - Every game opens on the same title page: the gold ring turning around its name (opening.js, ring.js).
//   - Level 1 explains how to play, and the next levels each teach one new thing.
//   - It fits the screen, upright and sideways.
//   - No AI pictures. Code a beginner can read.
//
// HOW A GAME USES THIS
//   const kit = begin(game);
// The game gives:
//   id, title, lead     its name, and one line for the opening
//   enter               what the button on the title page says
//   ring                the marks cut into the gold ring: see MARKS in ring.js
//   name.webp           a picture of its name, next to game.js
//   help                what the ? button says (a list of lines)
//   places              the six places it goes to, 70 levels each
//   hasScore            true if it counts points (see kit.points)
//   looks               (can be left out) two ways to draw it: [["arcade", "Arcade"], ...]
//   endings             six endings: { key: { title, text, when(run) } }
//   newRun()            what to remember between levels
//   startLevel()        get a level ready
//   update(seconds)     move everything
//   draw(pen, wide, high, isPlaying)
//   press, move, lift   what a finger does (you can leave these out)
// The game calls:
//   kit.won({ heading, lines, points }) or kit.lost({ heading, lines })
//   kit.showScore(points)   points so far in this level. They only count if you win it
// =====================================================================
import { clamp, oneOf } from "./numbers.js";
import { sound } from "./sound.js";
import { titlePage, startTitlePage } from "./opening.js";
export * from "./numbers.js";
export * from "./sound.js";

export const LEVELS = 420;
const LEVELS_PER_PLACE = 70;
const SKILLS = ["Simple", "Normal", "Genius"];
const ASK_TO_WIPE = ["Clear my levels and scores", "Erase everything? Tap again"];

export const $ = (id) => document.getElementById(id);

// ----- REMEMBERING, on this phone or computer only -----
const memory = {
  read(name, otherwise) {
    try {
      return JSON.parse(localStorage.getItem(name)) ?? otherwise;
    } catch {
      return otherwise; // private browsing
    }
  },
  write(name, what) {
    try {
      localStorage.setItem(name, JSON.stringify(what));
    } catch {
      // Private browsing can't save. You can still play.
    }
  },
};

// ----- ONE LINE OF TEXT over the game -----
let sayTimer = null;
export function say(words, seconds = 2.5) {
  clearTimeout(sayTimer);
  if (words) $("say").textContent = words;
  $("say").classList.toggle("on", !!words);
  if (words) sayTimer = setTimeout(() => $("say").classList.remove("on"), seconds * 1000);
}

// ----- THE HAND that shows you what to do -----
// It only shows up when something is new. what is "slide", "tap" or "hold".
// "slideUp" only draws the hand: the game moves it.
export function drawHand(pen, x, y, what, time) {
  const beat = (time * 0.8) % 1;
  const slide = what === "slide" ? Math.sin(time * 2.4) * 60 : 0;
  const push = what.startsWith("slide") ? 0 : Math.max(0, Math.sin(beat * Math.PI * 2)) * 10;
  pen.save();
  pen.translate(x + slide, y + 14 - push);
  if (!what.startsWith("slide")) {
    pen.strokeStyle = `rgba(255,255,255,${0.9 - beat * 0.9})`;
    pen.lineWidth = 3;
    pen.beginPath();
    pen.arc(0, -14, 10 + beat * 26, 0, 7);
    pen.stroke();
  }
  pen.fillStyle = "#fff";
  pen.strokeStyle = "#17141c";
  pen.lineWidth = 2.5;
  pen.lineJoin = "round";
  pen.beginPath();
  pen.roundRect(-6, -14, 12, 34, 6); // the finger
  pen.roundRect(-7, 8, 36, 27, 10); // the hand, with the pointing finger on its left side
  pen.fill();
  pen.stroke();
  pen.fillRect(-4.5, 4, 9, 18);
  pen.beginPath(); // the other fingers, curled up
  for (const x of [9, 16, 23]) {
    pen.moveTo(x, 9);
    pen.lineTo(x, 19);
  }
  pen.stroke();
  pen.restore();
}

// ----- TELL US: every page asks players what's broken and what would be better -----
const ASKS = ["Found a bug? Tell us.", "Got a better idea? Tell us.", "Too hard? Too easy? Tell us."];
const tellUs = (words) => `<a class="tell-us" href="../../help.html#tell-us" target="_blank" rel="noopener">${words}</a>`;
// The form already knows which game and which level. It opens beside the game, so nobody loses their place.
function fillTellUs(game, level) {
  const about = new URLSearchParams({ game: game.title.join(" "), ...(level && { level }) });
  for (const link of document.querySelectorAll(".tell-us")) link.href = `../../help.html?${about}#tell-us`;
}

// ----- THE PAGES: start, level over, ending and help -----
function buildPages(game) {
  const pages = document.createElement("div");
  pages.innerHTML = `
    <div id="bar" hidden>
      <span id="left"></span><span id="right"></span>
      <button id="ask" aria-label="Help">?</button>
      <span id="score"></span>
    </div>
    <div id="say" role="status"></div>
    <div id="title" class="title-page">${titlePage({
      title: game.title,
      lead: game.lead,
      enter: game.enter,
      buttons: `<div id="skills">${SKILLS.map((name, i) => `<button class="main" data-skill="${i}">${name}<small></small></button>`).join("")}</div>
        <div id="looks"></div>
        <p id="found"></p>
        <button class="quiet" id="wipe" hidden></button>
        ${tellUs("Found a bug? Got an idea? Tell us.")}
        <span data-visitors="${game.id}"></span>`,
    })}</div>
    <div class="screen middle" id="over" hidden><div>
      <p class="presents" id="kicker"></p>
      <h2 id="heading"></h2>
      <p id="lines"></p>
      <p id="total"></p>
      <button class="main" id="next"></button>
      <button class="quiet" id="leave">Start page</button>
      ${tellUs(ASKS[0])}
    </div></div>
    <div class="screen middle" id="help" hidden><div>
      <h2>How it works</h2>
      <ul>${game.help.map((line) => `<li>${line}</li>`).join("")}</ul>
      <button class="main" id="back">Back to the game</button>
      <button class="quiet" id="restart">Start again from level 1</button>
      <button class="quiet" id="quit">Start page</button>
      ${tellUs("Something not working? Tell us.")}
    </div></div>`;
  document.body.append(...pages.children);
}

export function begin(game) {
  buildPages(game);
  const canvas = $("view");
  const pen = canvas.getContext("2d");
  const size = { wide: 0, high: 0, isSideways: false };
  const saved = `sgt-${game.id}${game.version ? `-v${game.version}` : ""}`; // a new version starts everybody over
  const foundName = `${saved}-endings`;
  let isPlaying = false; // a level is on
  let isPaused = false; // the help page is open
  let skill = 0; // 0 Simple, 1 Normal, 2 Genius
  let run = null; // what we remember between levels

  // ----- THE SCREEN -----
  // Some games only work one way up: way: "upright" or way: "sideways" in the game.
  // On a phone, those turn themselves, so they stay put however you hold it.
  const PHONE = 560; // the short side of a phone is never longer than this
  let turned = ""; // "", "left" or "right"
  function whichTurn() {
    const isPhone = matchMedia("(pointer: coarse)").matches && Math.min(innerWidth, innerHeight) <= PHONE;
    const isWide = innerWidth > innerHeight;
    if (!isPhone || !game.way || (game.way === "sideways") === isWide) return "";
    if (game.way === "sideways") return "right";
    return (screen.orientation?.angle ?? window.orientation) === 90 ? "left" : "right";
  }
  function fit() {
    const sharp = Math.min(2, devicePixelRatio || 1);
    turned = whichTurn();
    size.wide = turned ? innerHeight : innerWidth;
    size.high = turned ? innerWidth : innerHeight;
    size.isSideways = size.wide > size.high;
    document.body.classList.remove("turned", "left", "right");
    if (turned) document.body.classList.add("turned", turned);
    document.body.style.setProperty("--game-wide", `${size.wide}px`);
    document.body.style.setProperty("--game-high", `${size.high}px`);
    canvas.width = size.wide * sharp;
    canvas.height = size.high * sharp;
    pen.setTransform(sharp, 0, 0, sharp, 0, 0);
  }
  // Where a finger is, in the same numbers the game draws with.
  function point({ clientX: x, clientY: y }) {
    if (turned === "right") return { x: y, y: size.high - x };
    if (turned === "left") return { x: size.wide - y, y: x };
    return { x, y };
  }
  addEventListener("resize", fit);
  fit();

  // ----- WHERE YOU ARE -----
  const saveName = (which) => `${saved}-${which}`;
  const freshRun = () => ({ level: 1, score: 0, tries: 0, lost: 0, streak: 0, ...game.newRun() });
  const loadRun = (which) => ({ ...freshRun(), ...memory.read(saveName(which), {}) });
  const save = () => memory.write(saveName(skill), run);
  // ----- THE SCORE -----
  const bestName = (which) => `${saved}-${which}-best`;
  const best = (which = skill) => memory.read(bestName(which), 0);
  const pretty = (points) => points.toLocaleString("en-US");
  function showScore(points = 0) {
    if (!game.hasScore) return;
    const now = (run?.score ?? 0) + points;
    $("score").textContent =
      `${String(now).padStart(6, "0")}   HI ${String(Math.max(now, best())).padStart(6, "0")}`;
  }
  const showBar = () => ($("left").textContent = `Level ${run.level}`);

  function showStart() {
    isPlaying = isPaused = false;
    for (const id of ["over", "help", "bar"]) $(id).hidden = true;
    game.clear?.();
    say("");
    fillTellUs(game);
    $("title").hidden = false;
    for (const button of $("skills").children) {
      const { level } = loadRun(button.dataset.skill);
      button.querySelector("small").textContent = level > 1 ? `Level ${level}` : "";
    }
    const found = memory.read(foundName, []).length;
    const highest = game.hasScore ? Math.max(...SKILLS.map((_, i) => best(i))) : 0;
    const facts = [highest && `High score ${pretty(highest)}`, found && `Endings ${found} of 6`];
    $("found").textContent = facts.filter(Boolean).join("  \u00B7  ");
    const hasPlayed = facts.some(Boolean) || SKILLS.some((_, i) => memory.read(saveName(i), null));
    $("wipe").hidden = !hasPlayed;
    $("wipe").textContent = ASK_TO_WIPE[0];
  }

  function startLevel() {
    for (const id of ["title", "over", "help"]) $(id).hidden = true;
    $("bar").hidden = false;
    isPlaying = true;
    isPaused = false;
    fillTellUs(game, run.level);
    run.tries++;
    showBar();
    showScore();
    say("");
    if (run.tries === 1 && (run.level - 1) % LEVELS_PER_PLACE === 0) say(game.places[kit.place], 3);
    game.startLevel();
  }

  // ----- A LEVEL IS OVER -----
  function showOver({ kicker, heading, lines, button, then, total = "" }) {
    $("total").textContent = total;
    isPlaying = false;
    $("bar").hidden = true;
    say("");
    $("kicker").textContent = kicker;
    $("heading").textContent = heading;
    $("lines").textContent = lines;
    $("next").textContent = button;
    $("next").onclick = then;
    $("over").querySelector(".tell-us").textContent = oneOf(ASKS);
    $("over").hidden = false;
  }
  function won({ heading, lines, points = 0 }) {
    const isBest = game.hasScore && run.score + points > best();
    run.score += points;
    if (isBest) memory.write(bestName(skill), run.score);
    const total = game.hasScore
      ? `Score ${pretty(run.score)}${isBest ? "  New best!" : `  Best ${pretty(best())}`}`
      : "";
    const kicker = `Level ${run.level} done`;
    run.streak++;
    run.isFinished = run.level >= LEVELS;
    if (!run.isFinished) run.level++;
    run.tries = 0;
    wrapUp({ kicker, heading, lines, total, button: run.isFinished ? "Play on" : `Level ${run.level}` });
  }
  function lost({ heading, lines }) {
    run.lost++;
    run.streak = 0;
    wrapUp({ kicker: `Level ${run.level}`, heading, lines, button: "Try again" });
  }
  // If this was the moment for an ending you haven't seen, show it first.
  function wrapUp(page) {
    const found = memory.read(foundName, []);
    const key = Object.keys(game.endings).find((one) => !found.includes(one) && game.endings[one].when(run));
    save();
    if (!key) return showOver({ ...page, then: startLevel });
    memory.write(foundName, [...found, key]);
    sound.win();
    const { title, text } = game.endings[key];
    showOver({
      kicker: `Ending ${found.length + 1} of 6`,
      heading: title,
      lines: text,
      button: "Keep playing",
      then: () => showOver({ ...page, then: startLevel }),
    });
  }

  // ----- THE LOOK: you pick how the game is drawn -----
  const lookName = `sgt-${game.id}-look`;
  let look = memory.read(lookName, game.looks?.[0][0]);
  function setLook(which) {
    look = which;
    memory.write(lookName, which);
    document.documentElement.dataset.look = which;
    for (const button of $("looks").children)
      button.setAttribute("aria-pressed", button.dataset.look === which);
  }
  if (game.looks) {
    $("looks").innerHTML = game.looks
      .map(([id, name]) => `<button class="quiet" data-look="${id}">${name}</button>`)
      .join("");
    for (const button of $("looks").children)
      button.addEventListener("click", () => setLook(button.dataset.look));
    setLook(look);
  }

  // ----- BUTTONS -----
  for (const button of $("skills").children) {
    button.addEventListener("click", () => {
      sound.start();
      skill = Number(button.dataset.skill);
      run = loadRun(skill);
      run.tries = 0;
      startLevel();
    });
  }
  const openHelp = (isOpen) => {
    isPaused = isOpen;
    $("help").hidden = !isOpen;
    if (isOpen) game.hint?.();
  };
  $("ask").addEventListener("click", () => openHelp(true));
  $("back").addEventListener("click", () => openHelp(false));
  $("quit").addEventListener("click", showStart);
  $("leave").addEventListener("click", showStart);
  $("restart").addEventListener("click", () => {
    run = freshRun();
    save();
    startLevel();
  });

  // Erases every level and score in this game. It asks once before it does.
  $("wipe").addEventListener("click", () => {
    if ($("wipe").textContent === ASK_TO_WIPE[0]) return ($("wipe").textContent = ASK_TO_WIPE[1]);
    for (const i of SKILLS.keys()) for (const name of [saveName(i), bestName(i)]) memory.write(name, null);
    memory.write(foundName, null);
    showStart();
    $("found").textContent = "All clear. Level 1.";
  });

  // ----- YOUR FINGER -----
  const isOn = () => isPlaying && !isPaused;
  canvas.addEventListener("pointerdown", (event) => {
    canvas.setPointerCapture?.(event.pointerId);
    if (isOn()) game.press?.(point(event));
  });
  canvas.addEventListener("pointermove", (event) => isOn() && game.move?.(point(event)));
  for (const end of ["pointerup", "pointercancel"]) {
    canvas.addEventListener(end, (event) => isOn() && game.lift?.(point(event)));
  }
  const keys = new Set();
  const keyName = ({ key }) => (key.length === 1 ? key.toLowerCase() : key); // so Caps Lock doesn't matter
  addEventListener("keydown", (event) => keys.add(keyName(event)));
  addEventListener("keyup", (event) => keys.delete(keyName(event)));
  addEventListener("blur", () => keys.clear()); // nobody keeps running after you leave the window

  // ----- AROUND AND AROUND, about 60 times a second -----
  let before = 0;
  function loop(now) {
    const seconds = Math.min(0.05, (now - before) / 1000);
    before = now;
    if (isOn() && !document.hidden) game.update(seconds);
    if ($("title").hidden) game.draw(pen, size.wide, size.high, isPlaying); // the title page covers the game
    requestAnimationFrame(loop);
  }

  const kit = {
    size,
    point,
    keys,
    game,
    won,
    lost,
    save,
    showScore,
    startLevel,
    get run() {
      return run;
    },
    get level() {
      return run?.level ?? 1;
    },
    get skill() {
      return skill;
    },
    get look() {
      return look;
    },
    get isPlaying() {
      return isPlaying;
    },
    // Which of the six places you are in, 0 to 5.
    get place() {
      return Math.floor(((run?.level ?? 1) - 1) / LEVELS_PER_PLACE);
    },
    // How hard it should be: 0 at level 1, and 1 at level 420. It climbs fastest early on.
    get hard() {
      return clamp(((run?.level ?? 1) - 1) / (LEVELS - 1)) ** 0.6;
    },
  };
  window.game = kit; // for testing
  showStart();
  startTitlePage($("title"), { ring: game.ring, way: game.way, onEnter: () => sound.start() });
  requestAnimationFrame(loop);
  return kit;
}
