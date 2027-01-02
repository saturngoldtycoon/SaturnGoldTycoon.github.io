// =====================================================================
// PLANET TYPES — the crew, as planets
// =====================================================================
//
// Every planet in the game is somebody from Ronald's crew. This list
// says who they are, in the order they join as your level goes up.
// Each one has his own color, so you can tell them apart at a glance.
// The pictures are in assets/planets, with the same names.
//
// Everywhere else in the code a planet is just a number: 0 is Cody,
// 1 is Dusty, and so on down the list. The gold Saturn is number -1,
// because it is not a normal planet: it blows up the planets around it.

export type PlanetAppearance = {
  name: string;
  colorName: string; // for people who can't see the picture
  picture: string;
};

import angry from "../assets/planets/angry.webp";
import cody from "../assets/planets/cody.webp";
import curia from "../assets/planets/curia.webp";
import dusty from "../assets/planets/dusty.webp";
import fenrir from "../assets/planets/fenrir.webp";
import gamer from "../assets/planets/gamer.webp";
import goldSaturn from "../assets/planets/gold-saturn.webp";
import harrison from "../assets/planets/harrison.webp";
import mjolnir from "../assets/planets/mjolnir.webp";

const CODY: PlanetAppearance = { name: "Cody", colorName: "orange", picture: cody };
export const PLANET_APPEARANCES: readonly PlanetAppearance[] = [
  CODY,
  { name: "Dusty", colorName: "white", picture: dusty },
  { name: "Curia", colorName: "pink", picture: curia },
  { name: "Harrison", colorName: "brown", picture: harrison },
  { name: "the Tycoon", colorName: "red", picture: angry },
  { name: "Mjolnir", colorName: "ice blue", picture: mjolnir },
  { name: "Gamer Tycoon", colorName: "purple", picture: gamer },
  { name: "Fenrir", colorName: "gray", picture: fenrir },
];

export const GOLD_SATURN_COLOR = -1;
export const GOLD_SATURN_APPEARANCE: PlanetAppearance = { name: "gold Saturn", colorName: "gold", picture: goldSaturn };

// Who is this? If the number is ever wrong you get Cody, so the game can't crash here.
export const appearanceForColor = (color: number): PlanetAppearance =>
  color === GOLD_SATURN_COLOR ? GOLD_SATURN_APPEARANCE : (PLANET_APPEARANCES[color] ?? CODY);
