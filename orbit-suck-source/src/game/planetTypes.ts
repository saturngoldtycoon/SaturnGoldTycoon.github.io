// =====================================================================
// PLANET TYPES — what each planet is called and what colors it wears
// =====================================================================
//
// This file is just a list: the eight planets that can appear in the
// game, in the order they unlock as your level rises, plus the rare
// gold Saturn. Every planet is drawn to look like the real thing, so
// each entry carries three colors:
//
//   lightColor — the bright side, where the "sun" hits it
//   bodyColor  — the main color of the planet's face
//   darkColor  — the shadowed side
//
// The drawing code lives in components/PlanetArtwork.tsx; this file
// only holds the names and colors it paints with. Planets are referred
// to everywhere else in the code by a number: 0 is Mercury, 1 is
// Venus, and so on down this list. The gold Saturn is number -1,
// because it is not a normal planet — it is a bomb that clears the
// planets around it (see game/gameRules.ts).

// The shape of one planet's entry in the list below.
export type PlanetAppearance = {
  name: string; // the planet's real name, e.g. "Mars"
  colorName: string; // a plain-words description, e.g. "rusty red"
  bodyColor: string; // the main face color
  lightColor: string; // the lit side
  darkColor: string; // the shadow side
};

// Mercury is named on its own because the lookup function at the
// bottom of this file uses it as the safe fallback answer.
const MERCURY_APPEARANCE: PlanetAppearance = {
  name: "Mercury",
  colorName: "grey",
  bodyColor: "#8d8a84",
  lightColor: "#d8d5ce",
  darkColor: "#3f3d3a",
};

// Ronald's planet set, in unlock order: the inner planets first,
// Pluto at level 5, then Jupiter, Uranus and Neptune as levels rise.
// All drawn the same size, colored like the real planets so every
// piece reads at a glance: grey Mercury, pale-cream Venus, blue-and-
// green Earth, rusty-red Mars (the only red — no orange anywhere),
// icy tan-brown Pluto, banded tan Jupiter, pale-cyan Uranus and
// deep-blue Neptune. No two share a hue family at the same lightness.
// Each planet is identified by its own real surface first (see
// PlanetArtwork); its astronomical symbol is hidden inside that
// surface art, never shown as a label.
export const PLANET_APPEARANCES: readonly PlanetAppearance[] = [
  MERCURY_APPEARANCE,
  { name: "Venus", colorName: "pale cream", bodyColor: "#ecd9a8", lightColor: "#fff8e1", darkColor: "#b89b5e" },
  { name: "Earth", colorName: "blue and green", bodyColor: "#1479d6", lightColor: "#7fd4ff", darkColor: "#0a3d75" },
  { name: "Mars", colorName: "rusty red", bodyColor: "#b83a1f", lightColor: "#f08a5d", darkColor: "#5e1a0c" },
  { name: "Pluto", colorName: "icy tan", bodyColor: "#9a7a56", lightColor: "#e6cfa3", darkColor: "#4a3421" },
  { name: "Jupiter", colorName: "banded tan", bodyColor: "#d9b47c", lightColor: "#f7e3ba", darkColor: "#8a5a30" },
  { name: "Uranus", colorName: "pale cyan", bodyColor: "#8fd8dd", lightColor: "#e6fbff", darkColor: "#3a8a96" },
  { name: "Neptune", colorName: "deep blue", bodyColor: "#1b3596", lightColor: "#5f8dff", darkColor: "#060f3d" },
];

// The gold Saturn's planet number. It is kept apart from the list
// above because it never rolls in as a normal planet — it only shows
// up rarely from level 5 on, and placing it clears the 8 planets
// around where it lands.
export const GOLD_SATURN_COLOR = -1;

// The gold Saturn's colors, in the same shape as the list above.
export const GOLD_SATURN_APPEARANCE: PlanetAppearance = {
  name: "gold Saturn",
  colorName: "gold",
  bodyColor: "#e8b10e",
  lightColor: "#ffe98a",
  darkColor: "#8a6408",
};

// Look up a planet's name and colors from its number. Ask for the gold
// Saturn's number and you get the gold Saturn; ask for any normal
// number and you get that planet (falling back to Mercury if the
// number is somehow out of range, so the game can never crash here).
export function appearanceForColor(color: number): PlanetAppearance {
  if (color === GOLD_SATURN_COLOR) {
    return GOLD_SATURN_APPEARANCE;
  }
  const appearance = PLANET_APPEARANCES[color];
  if (appearance) {
    return appearance;
  }
  return MERCURY_APPEARANCE;
}
