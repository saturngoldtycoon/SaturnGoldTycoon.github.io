// =====================================================================
// POWER-UPS — your crew comes down on parachutes. Catch them and they help!
// =====================================================================
// from: the first level you can get it. lasts: seconds (0 means it works once).
// icon: the ones without a face get a little picture. Every letter is a color (ICON_COLORS in arcade.js).
// says: what shows up on the screen, so you know what just happened.
export const POWERS = {
  cody: { from: 2, lasts: 14, says: "CODY: Popcorn! Nobody gets hurt when they land on it." },
  curia: { from: 4, lasts: 0, says: "CURIA: I brought another bed." },
  harrison: { from: 6, lasts: 16, says: "HARRISON: Double points. I checked the math." },
  dusty: { from: 8, lasts: 16, says: "DUSTY: I'll catch the ones you miss." },
  gamer: { from: 12, lasts: 10, says: "YOU: Everybody slow down." },
  feather: {
    from: 10,
    lasts: 12,
    says: "SOFT HANDS: Nobody bounces off, however tight you pull.",
    icon: [
      "........cc.",
      "......ccwc.",
      "....ccwwcc.",
      "...cwwkcc..",
      "..cwwkwcc..",
      "..cwkwcc...",
      ".ccksccc...",
      "..kccc.....",
      ".k.........",
      "k..........",
    ],
  },
  magnet: {
    from: 16,
    lasts: 12,
    says: "MAGNET: They fall right to your blanket.",
    icon: [
      "..rrr.rrr..",
      ".rrr...rrr.",
      ".rr.....rr.",
      ".rr.....rr.",
      ".rr.....rr.",
      ".rrr...rrr.",
      "..rrrrrrr..",
      "...rrrrr...",
      "...........",
      "...........",
    ].reverse(),
  },
  helmet: {
    from: 26,
    lasts: 16,
    says: "HARD HATS: Rocks bounce off your heads.",
    icon: [
      "...........",
      "...yyyyy...",
      "..yywwyyy..",
      ".yywyyyyyy.",
      ".yyyyyyyyy.",
      ".yyyyyyyyy.",
      "yyyyyyyyyyy",
      "kkkkkkkkkkk",
      "...........",
      "...........",
    ],
  },
};
export const powersAt = (level) => Object.keys(POWERS).filter((kind) => POWERS[kind].from <= level);
