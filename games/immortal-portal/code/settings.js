// =====================================================================
// SETTINGS — the numbers that change how the game feels
// =====================================================================
// Change a number, save, reload, and see what happens.
// Distances are in meters. Times are in seconds.

// ----- THE DEMO -----
// The demo on the website is this same game with only these rooms, in this order.
// null means the whole game.
export const DEMO_ROOMS = [1, 6, 7];

// ----- THE THREE LEVELS -----
// Simple needs no math. Normal goes up to algebra and geometry.
// Genius goes on to physics and calculus.
export const LEVELS = {
  simple: {
    name: "Simple", explains: true, noticesClues: true,
    // The puzzle. kind "pan": pile gold on the other side of the scale.
    kind: "pan", pieces: 6, weights: [2, 3, 4, 5, 6, 7, 8, 9], piecesInAnswer: [3], mostAnswers: 2,
    numbers: false, dialGoesTo: 30,
    // The Theater
    shadows: { props: 5, inScene: 3, outlines: "you", numbers: false, sizes: false, blind: false },
    // The Planets
    planets: { kind: "cranks", moons: 3, studs: [8] },
    // The House. wrong: what can start out different. alreadyRight: how many of those match after all.
    house: { wrong: ["painting", "ornament", "curtains", "chair", "books"], alreadyRight: 0, mirror: false, weight: false, tellsYou: true },
    // The Market. order: put five things in the right order
    market: { kind: "order" },
    // The Station. sort: give every color its own glass
    station: { kind: "sort" },
    // The School. trace: draw it all in one line
    school: { kind: "trace" },
    // The thing
    secondsUntilAwake: 180, noiseWakesItBy: 0, unseenSpeed: 0.8, watchedSpeed: 0, grabsAfter: 1.5, hurtsPerSecond: 6, pushesToBreakFree: 2, secondsAwayAfterRing: 150, secondsAwayAfterPush: 75,
    // Help
    supplies: ["sanity", "sanity", "health", "health", "stamina", "stamina"], hintCosts: 0, speaksUpWhenStuck: 60,
  },
  normal: {
    name: "Normal", explains: false, noticesClues: true,
    kind: "pan", pieces: 7, weights: [2, 3, 4, 5, 6, 7, 8, 9, 10, 11], piecesInAnswer: [3, 4], mostAnswers: 3,
    numbers: true, dialGoesTo: 60,
    shadows: { props: 5, inScene: 3, outlines: false, numbers: true, sizes: false, blind: false },
    planets: { kind: "days", moons: 3, studs: [3, 4, 5] },
    house: { wrong: ["painting", "ornament", "curtains", "chair", "books", "lamp", "phone", "closet", "clock"], alreadyRight: 2, mirror: true, weight: false, tellsYou: false },
    // The Market. total: work out the prices
    market: { kind: "total" },
    // The Station. measure: pour until it is exactly right
    station: { kind: "measure" },
    // The School. area: a triangle of exactly the right size
    school: { kind: "area" },
    secondsUntilAwake: 130, noiseWakesItBy: 0, unseenSpeed: 1, watchedSpeed: 0, grabsAfter: 1.1, hurtsPerSecond: 9, pushesToBreakFree: 2, secondsAwayAfterRing: 110, secondsAwayAfterPush: 55,
    supplies: ["sanity", "sanity", "health", "health", "stamina", "stamina"], hintCosts: 0, speaksUpWhenStuck: 0,
  },
  genius: {
    name: "Genius", explains: false, noticesClues: false,
    // kind "arm": a long arm with rings. The farther out, the harder it pulls.
    kind: "arm", pieces: 5, rings: [1, 2, 3, 4], weights: [1, 2, 3, 4, 5, 6, 7], mostAnswers: 3,
    numbers: true, dialGoesTo: 60,
    shadows: { props: 6, inScene: 4, outlines: false, numbers: true, sizes: true, blind: true },
    planets: { kind: "hours", moons: 4, studs: [3, 4, 5, 7] },
    house: { wrong: ["painting", "ornament", "curtains", "chair", "books", "lamp", "phone", "closet", "clock"], alreadyRight: 2, mirror: true, weight: true, tellsYou: false },
    // The Market. belt: lose as little as you can
    market: { kind: "belt" },
    // The Station. drain: shut each pump at the right second
    station: { kind: "drain" },
    // The School. push: draw where a push takes you
    school: { kind: "push" },
    secondsUntilAwake: 80, noiseWakesItBy: 5, unseenSpeed: 1.3, watchedSpeed: 0.25, grabsAfter: 0.8, hurtsPerSecond: 14, pushesToBreakFree: 3, secondsAwayAfterRing: 60, secondsAwayAfterPush: 30,
    supplies: ["sanity", "health", "stamina", "stamina"], hintCosts: 15, speaksUpWhenStuck: 0,
  },
};

export const PLAYER = {
  eyeHeight: 1.62,
  walkSpeed: 2.3,
  runSpeed: 3.9,
  slowerPerWeight: 0.055, // carrying 5 takes away about a quarter of your speed
};

export const METERS = {
  // Sanity: Ring shots, clear dials, and keeping the demons out
  sanityLostPerSecond: 0.04, // just from being here
  sanityLostLookingAtIt: 0.8, // each second you stare at the thing
  sanityLostWrongWeight: 8,
  sanityLostWhenGrabbed: 5,
  sanityPerRingShot: 15, // the Ring runs on your mind
  dialsLieBelow: 30, // under this, you can't trust what you read
  sanityWarning: 40, // the lamps start calling to you
  sanityFromLight: 9, // each second, standing under a working lamp
  // Stamina: running, hauling gold, and shoving the thing off you
  staminaPerSecondRunning: 12,
  staminaPerWeightCarried: 0.5, // each second you walk with it
  staminaPerPush: 14,
  staminaBackPerSecond: 3, // slower when you are hurt
  staminaComesBackTo: 50, // rest only gets you halfway. The rest comes from a canteen
};

// A light pill keeps you sane for a while. If your mind runs out while
// one is in your pocket, it burns by itself and saves you, once.
export const LIGHT_PILL = { lasts: 60, savesYouTo: 50, youStartWith: 1 };
// A canteen also keeps you from tiring for a while.
export const CANTEEN = { lasts: 30 };

export const MADNESS = { // losing your mind is close to a death sentence
  magicPerShot: 20,
  demonSpeed: 1.7,
  demonHurts: 30,
  mostDemons: 4,
  secondsBetweenDemons: 3,
  sanityFromLight: 4, // only light brings you back, and slowly
  sanityToEscape: 40,
};

export const SUPPLIES = {
  sanity: { gives: 100, name: "a light pill", use: "Light pill" },
  health: { gives: 50, name: "a bandage tin", use: "Bandage" },
  stamina: { gives: 100, name: "a canteen", use: "Drink" },
};
