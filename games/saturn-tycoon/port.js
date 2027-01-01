// =====================================================================
// PORT — pick a job, and see your crew about the rest
// =====================================================================
// Every page belongs to somebody: Dusty has the jobs, Cody has the ship,
// Curia heals you, and Harrison has the money.
// Money you GET is a green tag that says PAYS. Money you SPEND is a red one that says COSTS.
import { sound, oneOf, $ } from "../kit/kit.js";
import { pictureOf } from "../kit/pixels.js";
import { CARGO, PARTS, partPrice, COMPANY, companyEarns, CREW } from "./business.js";
import { ICONS, ICON_COLORS, CREW_ORDER, NAMED } from "./art.js";

const money = (credits) => credits.toLocaleString("en-US");
const pictures = {};
export const picture = (name) => (pictures[name] ??= pictureOf(ICONS[name], ICON_COLORS));
// Somebody from the crew. The picture is one long strip, so we slide it to the right face.
// Mjolnir and Fenrir don't have a face, so you get their ship.
export const portrait = (who) =>
  CREW_ORDER.includes(who)
    ? `<s class="face" style="--at:${CREW_ORDER.indexOf(who)}"></s>`
    : `<span class="face robot">${pictureOf(NAMED[who].rows, NAMED[who].key)}</span>`;
const pays = (much) => `<em class="pays"><small>Pays</small>+${money(much)}</em>`;
const costs = (much) => `<em class="costs"><small>Costs</small>${money(much)}</em>`;
const steps = (have, most) =>
  `<i class="steps">${Array.from({ length: most }, (_, i) => `<u class="${i < have ? "on" : ""}"></u>`).join("")}</i>`;

// The first two ships you buy fly themselves.
const NEXT_SHIP = {
  1: { name: "Mjolnir", does: "An AI ship. Throws lightning. Loud." },
  2: { name: "Fenrir", does: "An AI ship. Bites rocks." },
  4: { name: "Cody's ship", does: "He flies it. He throws things you can use." },
};
// ----- THE FOUR PAGES -----
const PAGES = { dusty: "Jobs", cody: "Ship", curia: "Nurse", harrison: "Money" };
const partsFrom = (who, run) =>
  Object.entries(PARTS)
    .filter(([, part]) => part.from === who)
    .map(([id, part]) => shopButton(id, part, run.parts[id], partPrice(run.parts[id]), run.credits))
    .join("");
const SHOWS = {
  dusty: (run, jobs) =>
    jobs
      .map(
        ({ kind, road, pay }, i) =>
          `<button data-job="${i}" class="job road${i}">${picture(kind)}<b>${CARGO[kind].name}</b><span>${CARGO[kind].note}</span>${pays(pay)}<strong>${road.name}</strong></button>`,
      )
      .join(""),
  cody: (run) => partsFrom("cody", run),
  curia: (run) =>
    partsFrom("curia", run) + `<p>Curia flies next to you on every trip. Tap her and she heals you.</p>`,
  harrison: (run) =>
    Object.entries(COMPANY)
      .map(([id, one]) =>
        shopButton(
          id,
          {
            ...one,
            ...(id === "ports"
              ? { does: "Earns while you fly" }
              : (NEXT_SHIP[run.ships] ?? { does: "Flies with you, shoots, and earns" })),
          },
          run[id],
          one.price(run[id]),
          run.credits,
        ),
      )
      .join("") +
    partsFrom("harrison", run) +
    `<p>Your company earns you <b class="get">+${money(companyEarns(run))}</b> on every delivery.</p>`,
};
function shopButton(id, { name, does, most }, have, price, credits) {
  const isFull = have >= most;
  return `<button data-buy="${id}" class="part" ${isFull || price > credits ? "disabled" : ""}>${picture(id)}<b>${name}</b><span>${does}</span>${steps(have, most)}${isFull ? "<em class='full'>All of it</em>" : costs(price)}</button>`;
}

// ----- BUYING -----
function buy(run, id) {
  const isPart = id in PARTS;
  const have = isPart ? run.parts[id] : run[id];
  const price = isPart ? partPrice(have) : COMPANY[id].price(have);
  if (price > run.credits) return;
  run.credits -= price;
  if (isPart) run.parts[id]++;
  else run[id]++;
  sound.good();
}
// True if this person has something you can pay for right now.
function hasDeal(who, run) {
  const parts = Object.entries(PARTS).some(
    ([id, part]) => part.from === who && run.parts[id] < part.most && partPrice(run.parts[id]) <= run.credits,
  );
  const company =
    who === "harrison" &&
    Object.entries(COMPANY).some(([id, one]) => run[id] < one.most && one.price(run[id]) <= run.credits);
  return parts || company;
}

// ----- SHOWING IT -----
export function openPort(kit, jobs, onPick) {
  closePort();
  const port = document.createElement("div");
  port.id = "port";
  document.body.append(port);
  let who = "dusty";
  let line = oneOf(CREW.dusty.says);
  const show = () => {
    const { run } = kit;
    $("right").innerHTML = `<small>You have</small> ${money(run.credits)}`;
    port.innerHTML =
      `<nav>${Object.entries(PAGES)
        .map(
          ([id, name]) =>
            `<button data-who="${id}" aria-pressed="${id === who}" class="${hasDeal(id, run) ? "news" : ""}">${portrait(id)}${name}</button>`,
        )
        .join("")}</nav>` +
      `<div class="page ${who}"><p class="says"><b>${CREW[who].name}, ${CREW[who].job}:</b> ${line}</p>${SHOWS[who](run, jobs)}</div>`;
  };
  port.addEventListener("click", (event) => {
    const button = event.target.closest("button");
    if (!button) return;
    const { who: to, buy: id, job } = button.dataset;
    if (to) {
      who = to;
      line = oneOf(CREW[who].says);
      sound.tap();
    }
    if (id) {
      buy(kit.run, id);
      kit.save();
    }
    if (job) {
      closePort();
      return onPick(jobs[job]);
    }
    show();
  });
  show();
}
export const closePort = () => $("port")?.remove();
