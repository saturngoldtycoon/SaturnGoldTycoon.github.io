// =====================================================================
// THE OPENING — the first thing you see in every SGT game
// =====================================================================
// Ronald's gold ring turning on black marble, with the game's name inside it.
// It's the same page in every game. Only the name's lettering changes.
// Tap the button and you go to the game's own start page.
//
// The ring video plays twice: once behind the name, and once in front of it
// with the top half faded out. That's how the ring goes around the letters.
// The video is gold on black. The "screen" blend in opening.css hides the black.
const RING = "../orbit-suck/assets/gold-ring-smooth.mp4";
const STILL = "../orbit-suck/assets/gold-ring-poster.png";

const ring = (which) =>
  `<video class="ring ${which}" src="${RING}" poster="${STILL}" autoplay loop muted playsinline preload="auto" aria-hidden="true" tabindex="-1"></video>`;

// title: one or two lines. lead: one sentence. enter: what the button says.
// way: "sideways" or "upright" if the game only plays one way. Then it tells you to turn your phone.
// onEnter runs when the button is tapped. inside: which part of the page to fill.
export function showOpening({ title, lead, enter, onEnter, way, inside = document.body }) {
  if (way) askToTurn(way);
  const page = document.createElement("div");
  page.id = "opening";
  page.innerHTML = `<div class="opening-page">
    <p class="presents">Saturn Gold Tycoon presents</p>
    <div class="ring-and-name">
      ${ring("back")}
      <h1 class="name">${title.map((line) => `<span>${line}</span>`).join(" ")}</h1>
      ${ring("front")}
    </div>
    <div class="opening-words">
      <i class="diamond"></i>
      <p>${lead}</p>
      <button id="enter">${enter}</button>
      <p class="from">Free game from SGT Ecosystems</p>
    </div></div>`;
  inside.append(page);
  const [back, front] = page.querySelectorAll("video");

  // Phones sometimes stop a video by themselves. This starts it again.
  const spin = () => {
    for (const video of [back, front]) if (video.paused) video.play().catch(() => {});
  };
  // Keeps the two rings together by playing the front one a tiny bit faster or slower.
  const keepTogether = () => {
    const ahead = front.currentTime - back.currentTime;
    front.playbackRate = Math.abs(ahead) < 1 / 30 ? 1 : ahead > 0 ? 0.92 : 1.08;
  };
  const wantsStill = matchMedia("(prefers-reduced-motion: reduce)").matches;
  let timer = null;
  if (wantsStill) {
    for (const video of [back, front]) video.autoplay = false;
  } else {
    spin();
    timer = setInterval(keepTogether, 120);
    addEventListener("pointerdown", spin);
    document.addEventListener("visibilitychange", spin);
  }

  page.querySelector("#enter").addEventListener("click", () => {
    clearInterval(timer);
    removeEventListener("pointerdown", spin);
    document.removeEventListener("visibilitychange", spin);
    page.remove();
    onEnter?.();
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
