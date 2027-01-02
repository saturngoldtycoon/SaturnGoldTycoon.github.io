// =====================================================================
// THE TITLE PAGE — the first thing you see in every SGT game
// =====================================================================
// The name of the game on black marble, with Ronald's gold ring turning around it.
// The page is the same in every game. What changes is:
//   name.webp       the game's own hand made lettering, next to its game.js
//   game.ring       the marks cut into the gold: see MARKS in ring.js
// First there is one big button. Tap it, and the ring stays and the buttons change.
import { turnRing } from "./ring.js";

// title: one or two lines. lead: one sentence. enter: what the button says. ring: which marks.
// buttons: what comes after you tap Enter.
export const titlePage = ({ title, lead, enter, buttons = "" }) => `<div class="opening-page">
    <p class="presents">Saturn Gold Tycoon presents</p>
    <div class="ring-and-name">
      <canvas class="ring"></canvas>
      <h1 class="name" aria-label="${title.join(" ")}"><img src="name.webp" alt=""></h1>
      <canvas class="ring"></canvas>
    </div>
    <div class="opening-words">
      <i class="diamond"></i>
      <p class="lead">${lead}</p>
      <button id="enter">${enter}</button>
      <div class="after-enter">${buttons}</div>
      <a class="from" href="../../games.html">Free game from SGT Ecosystems</a>
    </div></div>`;

// page is the element that titlePage was put into.
export function startTitlePage(page, { ring, way, onEnter }) {
  if (way) askToTurn(way);
  turnRing(...page.querySelectorAll(".ring"), ring);
  page.querySelector("#enter").addEventListener("click", () => {
    page.classList.add("entered");
    onEnter?.();
  });
}
// For a game with its own start page: the title page comes first, and goes away when you tap Enter.
export function showOpening({ onEnter, inside = document.body, ...game }) {
  const page = document.createElement("div");
  page.className = "title-page";
  page.innerHTML = titlePage(game);
  inside.append(page);
  startTitlePage(page, {
    ...game,
    onEnter: () => {
      page.remove();
      onEnter?.();
    },
  });
}

// ----- TURN YOUR PHONE -----
// Only on a phone that's held the wrong way. It goes away when you turn it, or tap it.
// It's outside the game on purpose: the game turns itself, and this has to be readable before you turn.
function askToTurn(way) {
  const isPhone = matchMedia("(pointer: coarse)").matches && Math.min(innerWidth, innerHeight) <= 560;
  const isWrong = () => innerWidth > innerHeight !== (way === "sideways");
  if (!isPhone || !isWrong()) return;
  const page = Object.assign(document.createElement("button"), { id: "turn", className: way });
  page.innerHTML = `<i></i><b>Turn your phone ${way === "sideways" ? "sideways" : "upright"}</b>
    <span>This game plays ${way === "sideways" ? "wide, like a movie" : "tall"}. It works even if your screen is locked.</span>
    <small>Tap to start</small>`;
  const done = () => {
    removeEventListener("resize", look);
    page.remove();
  };
  const look = () => !isWrong() && done();
  addEventListener("resize", look);
  page.addEventListener("click", done);
  document.documentElement.append(page);
}
