// =====================================================================
// SCREEN — plays sideways, even when the phone or app won't turn
// =====================================================================
// If you hold the phone sideways and the picture doesn't follow, the game
// turns itself. Everything is inside one box, #stage, and this file turns
// that box. Other files ask here how big the screen is and where a finger is.
const stage = document.getElementById("stage");
const isPhone = matchMedia("(pointer:coarse)").matches;
let wantsSideways = true;
try { wantsSideways = localStorage.getItem("holds") !== "upright"; } catch { /* private browsing: just start sideways */ }

export const view = { width: innerWidth, height: innerHeight, isTurned: false, isPhone };

export function measure() {
  const isTall = innerHeight > innerWidth;
  view.isTurned = isPhone && isTall && wantsSideways;
  view.width = view.isTurned ? innerHeight : innerWidth;
  view.height = view.isTurned ? innerWidth : innerHeight;
  stage.style.width = view.width + "px"; stage.style.height = view.height + "px";
  stage.style.transform = view.isTurned ? `translateX(${innerWidth}px) rotate(90deg)` : "none";
  stage.classList.toggle("turned", view.isTurned);
  for (const button of document.querySelectorAll(".turn")) {
    button.hidden = !isPhone || !isTall; // the phone is already turning things by itself
    button.lastElementChild.textContent = wantsSideways ? "Play upright" : "Play sideways";
  }
  dispatchEvent(new Event("viewchange"));
}
// Where a finger is, counted the way the player sees the screen.
export const fingerAt = (e) => (view.isTurned ? [e.clientY, innerWidth - e.clientX] : [e.clientX, e.clientY]);

for (const button of document.querySelectorAll(".turn")) button.addEventListener("click", () => {
  wantsSideways = !wantsSideways;
  try { localStorage.setItem("holds", wantsSideways ? "sideways" : "upright"); } catch { /* fine, it just won't be remembered */ }
  measure();
});
addEventListener("resize", measure);
addEventListener("orientationchange", () => setTimeout(measure, 250));
measure();

// The Ring in your hand sits inside the circle of meters. Where is that?
const vitals = document.getElementById("vitals");
export function ringSpot() {
  const size = vitals.offsetWidth;
  return size ? [vitals.offsetLeft + size / 2, vitals.offsetTop + size / 2] : [view.width - 104, view.height - 104];
}
