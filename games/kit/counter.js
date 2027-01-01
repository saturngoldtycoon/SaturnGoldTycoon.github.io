// =====================================================================
// COUNTER — "visitors: 000123", like websites used to have
// =====================================================================
// On a game's page:   <script src="../kit/counter.js" data-game="ledge" defer></script>
//   adds one visitor, once each time somebody opens the game in a new tab.
// On any page:        <span data-visitors="ledge"></span>
//   shows that game's number.
// The numbers are kept by Abacus, a free counting service. It only gets the
// game's name, and it gives back a number. If it ever stops working, the
// counters simply don't show, and the games play on.
(() => {
  const SERVICE = "https://abacus.jasoncameron.dev",
    SITE = "saturngoldtycoon.com",
    DIGITS = 6;
  const isRealSite = location.hostname.replace("www.", "") === SITE; // testing at home doesn't count

  const style = document.createElement("style");
  style.textContent = `
    [data-visitors]:not(:empty) { display: inline-flex; align-items: center; gap: 8px; font: 600 14px/1 Inter, system-ui, sans-serif; color: #b9b6ad; }
    [data-visitors] b { display: inline-flex; gap: 1px; padding: 3px; background: #000; border: 2px solid; border-color: #55534c #8d8a80 #8d8a80 #55534c; }
    [data-visitors] i { width: 15px; padding: 4px 0; text-align: center; font: 700 16px/1 ui-monospace, Menlo, Consolas, monospace; color: #f4f2ec; background: linear-gradient(#050505, #3a3a3a 48%, #1b1b1b 52%, #050505); }`;
  document.head.append(style);

  const ask = async (what, game) => {
    const answer = await fetch(`${SERVICE}/${what}/${SITE}/${game}`, {
      cache: "no-store",
      referrerPolicy: "no-referrer",
    });
    return answer.status === 404 ? 0 : (await answer.json()).value;
  };
  function show(game, number) {
    if (!Number.isFinite(number)) return;
    for (const spot of document.querySelectorAll(`[data-visitors="${game}"]`)) {
      const digits = String(number).padStart(DIGITS, "0");
      spot.innerHTML = `Visitors <b aria-hidden="true">${[...digits].map((digit) => `<i>${digit}</i>`).join("")}</b>`;
      spot.setAttribute("role", "img");
      spot.setAttribute("aria-label", `${number} visitors`);
    }
  }

  const played = document.currentScript.dataset.game,
    names = new Set([...document.querySelectorAll("[data-visitors]")].map((spot) => spot.dataset.visitors));
  if (played) {
    let isNew = true;
    try {
      isNew = !sessionStorage.getItem("counted-" + played);
      sessionStorage.setItem("counted-" + played, "yes");
    } catch {
      /* private browsing */
    }
    names.delete(played);
    ask(isNew && isRealSite ? "hit" : "get", played)
      .then((number) => show(played, number))
      .catch(() => {});
  }
  for (const game of names)
    ask("get", game)
      .then((number) => show(game, number))
      .catch(() => {});
})();
