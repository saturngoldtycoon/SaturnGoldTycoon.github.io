// =====================================================================
// PLANET ARTWORK — how every planet is drawn
// =====================================================================
//
// Each planet is an SVG drawing: a picture built from shapes (circles,
// ellipses, paths) instead of pixels, so it stays sharp at any size.
// This file holds:
//
//   SharedPlanetGradients — the shared shading recipes (a lit sphere,
//     an atmosphere glow, a clip circle), defined once and used by
//     every planet, so the file stays small and the shading matches.
//   planetSymbolPaths     — each planet's astronomical symbol, drawn
//     as strokes. These are NOT shown as labels: each planet's
//     surface forms its own symbol out of its own artwork (see the
//     big comment above PlanetPicture).
//   PlanetPicture         — one planet, drawn to look like the real
//     thing: Mercury grey and cratered, Venus a creamy swirl, Earth
//     blue with continents and clouds, Mars rust-red, Jupiter banded
//     with the Great Red Spot, Uranus pale cyan, Neptune deep blue,
//     Pluto tan with its heart-shaped ice plain, and the gold Saturn
//     with its wide grooved ring.
//
// The colors themselves live in game/planetTypes.ts.

import { memo } from "react";
import {
  GOLD_SATURN_APPEARANCE,
  GOLD_SATURN_COLOR,
  PLANET_APPEARANCES,
  appearanceForColor,
} from "../game/planetTypes";

// ----- SHARED SHADING (DEFINED ONCE, USED BY EVERY PLANET) -----

// Shared SVG gradients for every planet, rendered once: a lit sphere
// (light top-left, terminator bottom-right), an atmosphere halo, and
// a clip circle for surface features. Planets reference these by id.
export function SharedPlanetGradients() {
  const allAppearances = [...PLANET_APPEARANCES, GOLD_SATURN_APPEARANCE];
  return (
    <svg width="0" height="0" className="absolute" aria-hidden="true">
      <defs>
        <clipPath id="planet-clip">
          <circle cx="32" cy="22" r="18" />
        </clipPath>
        <radialGradient id="planet-shade" cx="72%" cy="78%" r="75%">
          <stop offset="55%" stopColor="#000000" stopOpacity="0" />
          <stop offset="88%" stopColor="#000000" stopOpacity="0.38" />
          <stop offset="100%" stopColor="#000000" stopOpacity="0.62" />
        </radialGradient>
        <radialGradient id="planet-spec" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#ffffff" stopOpacity="0.85" />
          <stop offset="100%" stopColor="#ffffff" stopOpacity="0" />
        </radialGradient>
        {allAppearances.map((appearance, appearanceIndex) => {
          const gradientKey =
            appearanceIndex === allAppearances.length - 1 ? "bomb" : appearanceIndex;
          return (
            <g key={String(gradientKey)}>
              <radialGradient id={`planet-body-${gradientKey}`} cx="34%" cy="28%" r="82%">
                <stop offset="0%" stopColor={appearance.lightColor} />
                <stop offset="42%" stopColor={appearance.bodyColor} />
                <stop offset="82%" stopColor={appearance.darkColor} />
                <stop offset="100%" stopColor={appearance.darkColor} />
              </radialGradient>
              <radialGradient id={`planet-halo-${gradientKey}`} cx="50%" cy="50%" r="50%">
                <stop offset="62%" stopColor={appearance.bodyColor} stopOpacity="0.2" />
                <stop offset="100%" stopColor={appearance.bodyColor} stopOpacity="0" />
              </radialGradient>
            </g>
          );
        })}
      </defs>
    </svg>
  );
}

// ----- EACH PLANET'S SYMBOL, AS DRAWING STROKES -----

// Each planet's astronomical symbol, drawn as vector strokes centred
// on (0,0) at a shared size (about 17 units tall against the planet's
// 36-unit face). These are NOT rendered as labels: each planet's
// surface (see PlanetPicture below) forms its own symbol OUT OF its
// own artwork, big and bold across the face — Earth's ⊕ as a ring of
// cloud with cloud-streak cross, Mars's ♂ branded into the dark
// plain with an ember under-glow, Mercury's ☿ as crater shadow and
// lit rim, Venus's ♀ traced by the cloud swirls, Jupiter's ♃ in the
// band pigment, Uranus's ♅ as an ice sheen, Neptune's ♆ in the
// cirrus streaks, Pluto's ♇ as cracks in the heart ice plain,
// Saturn's ♄ brushed into the gold bands.
// (Prominence pass, 2026-12-29 — Ronald: the symbols should be
// "prominent but hidden into the planets artwork not from sight":
// each mark now spans most of the face at a glance, but it is still
// made of the planet's own clouds, terrain, craters and bands in
// surface colours — never a pasted-on tag or label.)
// Mercury ☿, Venus ♀, Earth ⊕, Mars ♂, Pluto ♇, Jupiter ♃, Uranus ♅,
// Neptune ♆, Saturn ♄.
function planetSymbolPaths(color: number) {
  switch (color) {
    case 0: // Mercury ☿
      return (
        <>
          <path d="M-4.6 -8.2 Q-4.4 -4.2 0 -4.4 Q4.4 -4.2 4.6 -8.2" />
          <circle cx="0" cy="-0.6" r="3.7" />
          <path d="M0 3.1 V8.4 M-3 5.7 H3" />
        </>
      );
    case 1: // Venus ♀
      return (
        <>
          <circle cx="0" cy="-3.4" r="4.7" />
          <path d="M0 1.3 V8.3 M-3.3 4.9 H3.3" />
        </>
      );
    case 2: // Earth ⊕
      return (
        <>
          <circle cx="0" cy="0" r="7.4" />
          <path d="M0 -7.4 V7.4 M-7.4 0 H7.4" />
        </>
      );
    case 3: // Mars ♂
      return (
        <>
          <circle cx="-1.4" cy="2.6" r="5.1" />
          <path d="M2.2 -0.9 L6.9 -6.9 M3.2 -7.1 L6.9 -6.9 L7.1 -3.2" />
        </>
      );
    case 4: // Pluto ♇
      return (
        <>
          <path d="M-4.1 -8.2 V8.2" />
          <path d="M-4.1 -8.2 H0.1 Q4.1 -8.2 4.1 -5.2 Q4.1 -2.2 0.1 -2.2 H-4.1" />
          <path d="M-4.1 8.2 H3.7" />
        </>
      );
    case 5: // Jupiter ♃
      return (
        <>
          <path d="M2.6 -8.2 V8.2" />
          <path d="M2.6 -8.2 C-1.8 -7.4 -4.8 -3.6 -4.4 1.2" />
          <path d="M-5.6 1.2 H5.6" />
        </>
      );
    case 6: // Uranus ♅
      return (
        <>
          <circle cx="0" cy="3.6" r="4.7" />
          <circle cx="0" cy="3.6" r="1.3" fill="currentColor" stroke="none" />
          <path d="M0 3.6 V-8.2 M-3.1 -4.9 L0 -8.2 L3.1 -4.9" />
        </>
      );
    case 7: // Neptune ♆
      return (
        <>
          <path d="M-4.9 -8.2 V-3.8 Q-4.9 0.2 0 0.2 Q4.9 0.2 4.9 -3.8 V-8.2" />
          <path d="M0 -8.2 V8.4 M-3.7 4.2 H3.7" />
        </>
      );
    default: // Saturn ♄
      return (
        <>
          <path d="M-2.6 -8.2 V8.2" />
          <path d="M-2.6 8.2 C2.2 7.6 5.2 2.8 4.6 -2.6" />
          <path d="M-5.6 -2.6 H5.6" />
        </>
      );
  }
}

// ----- ONE PLANET, DRAWN LIKE THE REAL THING -----

// A planet out in space: a sphere drawn to look like the real thing,
// identified by its surface; each planet's symbol is hidden inside
// its own terrain (see planetSymbolPaths above). Mercury is grey and
// pocked with craters, Venus a smooth creamy-yellow swirl of cloud,
// Earth blue oceans with green-brown continents, white cloud wisps
// and polar caps, Mars rust-red with darker plains and a white cap,
// Jupiter cream, tan and orange bands with the Great Red Spot,
// Uranus pale cyan and nearly featureless, Neptune deep blue with
// lighter streaks and a dark spot, Pluto tan and cream with its big
// heart-shaped ice plain, and the gold Saturn gold-banded with its
// wide ring. Layered shading and texture carry the realism: each
// surface is built from overlapping soft shapes under the shared
// terminator shade and specular light.
//
// "memo" is React's way of saying: don't redraw this unless its
// inputs changed. A planet never re-renders while it rolls — that
// is part of what keeps the orbit's motion smooth.
//
// Props (the inputs a component receives):
//   color      — the planet number (see game/planetTypes.ts)
//   fitsInCell — true when the planet sits in a board cell, where
//                the gold Saturn's ring tucks in so its tips stay
//                in frame; the planet itself is the same size.
export const PlanetPicture = memo(function PlanetPicture({
  color,
  fitsInCell = false,
}: {
  color: number;
  fitsInCell?: boolean;
}) {
  const appearance = appearanceForColor(color);
  const gradientKey = color === GOLD_SATURN_COLOR ? "bomb" : color;

  // The surface artwork, chosen per planet. Each case returns the
  // shapes that go INSIDE the planet's circle (they are clipped to
  // the circle by the frame at the bottom of this component).
  const surfaceArtwork = (() => {
    switch (color) {
      case 0: // Mercury — grey rock, mottled plains, craters of every size
        return (
          <g>
            {/* Mottled terrain: overlapping soft dark and light patches */}
            <ellipse cx="24" cy="29" rx="10" ry="6.5" fill="#6e6b66" opacity="0.55" />
            <ellipse cx="42" cy="14" rx="7.5" ry="5" fill="#a8a49c" opacity="0.6" />
            <ellipse cx="38" cy="33" rx="6" ry="4" fill="#78746e" opacity="0.5" />
            <ellipse cx="18" cy="11" rx="5.5" ry="3.6" fill="#9b978f" opacity="0.55" />
            <ellipse cx="30" cy="20" rx="8" ry="5" fill="#83807a" opacity="0.45" />
            <ellipse cx="45" cy="22" rx="4.5" ry="3.4" fill="#5d5a55" opacity="0.5" />
            {/* Big craters: shadowed bowl, lit rim arc on the light side */}
            <g>
              <circle cx="25" cy="16" r="4.2" fill="#4a4844" />
              <circle cx="25" cy="16" r="4.2" fill="none" stroke="#e8e5de" strokeWidth="1" opacity="0.85" />
              <circle cx="25" cy="16" r="1.4" fill="#3a3835" />
              <circle cx="41" cy="27" r="3.6" fill="#4a4844" />
              <circle cx="41" cy="27" r="3.6" fill="none" stroke="#e8e5de" strokeWidth="0.9" opacity="0.8" />
              <circle cx="38.5" cy="11.5" r="2.7" fill="#52504c" />
              <circle cx="38.5" cy="11.5" r="2.7" fill="none" stroke="#dedbd4" strokeWidth="0.8" opacity="0.75" />
            </g>
            {/* Medium and small craters scattered over the face */}
            <g fill="#555350">
              <circle cx="20" cy="24" r="1.9" /><circle cx="30" cy="32" r="2.2" />
              <circle cx="35" cy="20" r="1.6" /><circle cx="46" cy="18" r="1.7" />
              <circle cx="27" cy="9" r="1.5" /><circle cx="17" cy="33" r="1.6" />
              <circle cx="33" cy="26" r="1.2" /><circle cx="22" cy="37" r="1.3" />
              <circle cx="44" cy="35" r="1.4" /><circle cx="15" cy="18" r="1.1" />
            </g>
            <g fill="#63615c">
              <circle cx="29" cy="13" r="0.9" /><circle cx="36" cy="30" r="0.8" />
              <circle cx="19" cy="29" r="0.8" /><circle cx="41" cy="21" r="0.9" />
              <circle cx="24" cy="21" r="0.7" /><circle cx="47" cy="25" r="0.8" />
              <circle cx="31" cy="36" r="0.7" /><circle cx="16" cy="26" r="0.7" />
            </g>
            {/* Bright ejecta rays from one fresh crater */}
            <g stroke="#d8d5ce" strokeWidth="0.7" opacity="0.5" strokeLinecap="round">
              <path d="M41 27 L48 22" /><path d="M41 27 L49 29" />
              <path d="M41 27 L46 33" /><path d="M41 27 L38 33" />
            </g>
            {/* ☿ formed by the crater shadows themselves, big across
                the face: a lit-rim pass offset like a crater's sunlit
                edge under a deep shadow pass */}
            <g transform="translate(32.8 22.8) scale(1.62)" fill="none" stroke="#e8e5de" color="#e8e5de" strokeWidth="3.6" strokeLinecap="round" strokeLinejoin="round" opacity="0.5">
              {planetSymbolPaths(0)}
            </g>
            <g transform="translate(32 22) scale(1.62)" fill="none" stroke="#35332f" color="#35332f" strokeWidth="3.6" strokeLinecap="round" strokeLinejoin="round" opacity="0.95">
              {planetSymbolPaths(0)}
            </g>
          </g>
        );
      case 1: // Venus — smooth creamy-yellow cloud deck, soft chevron swirls
        return (
          <g>
            {/* Butterscotch cloud masses under the cream */}
            <ellipse cx="24" cy="14" rx="11" ry="5" fill="#dcb26a" opacity="0.5" />
            <ellipse cx="40" cy="27" rx="12" ry="6" fill="#dcb26a" opacity="0.45" />
            <ellipse cx="22" cy="34" rx="10" ry="5" fill="#d9ac58" opacity="0.4" />
            <ellipse cx="42" cy="10" rx="7" ry="3.6" fill="#f4e3b2" opacity="0.6" />
            {/* Broad swirling bands, each a soft light and warm pair */}
            <g fill="none" strokeLinecap="round">
              <path d="M13 13 Q32 5 51 14" stroke="#fff6da" strokeWidth="4.6" opacity="0.8" />
              <path d="M13 17 Q32 9 51 18" stroke="#e3ba72" strokeWidth="3" opacity="0.55" />
              <path d="M12 22 Q30 14 52 23" stroke="#fff6da" strokeWidth="4.2" opacity="0.75" />
              <path d="M12 26 Q31 19 52 27" stroke="#e3ba72" strokeWidth="3.2" opacity="0.5" />
              <path d="M14 31 Q32 24 50 32" stroke="#fff6da" strokeWidth="3.8" opacity="0.7" />
              <path d="M18 37 Q33 31 47 37" stroke="#e8c37e" strokeWidth="2.8" opacity="0.5" />
            </g>
            {/* The chevron kink where the swirls meet at the middle */}
            <path d="M26 20 Q32 24 38 20" fill="none" stroke="#fff6da" strokeWidth="2.2" opacity="0.55" strokeLinecap="round" />
            <path d="M27 29 Q32 32.5 37 29" fill="none" stroke="#e3ba72" strokeWidth="1.8" opacity="0.45" strokeLinecap="round" />
            {/* A soft bright haze patch, like sunlit cloud tops */}
            <ellipse cx="25" cy="12" rx="7" ry="3.4" fill="#fffdf2" opacity="0.5" />
            {/* ♀ traced by the cloud swirls, big across the face: a
                warm shadow pass under a cream pass, like cloud over
                cloud */}
            <g transform="translate(32.8 21.8) scale(1.6)" fill="none" stroke="#d9a84e" color="#d9a84e" strokeWidth="4.2" strokeLinecap="round" strokeLinejoin="round" opacity="0.6">
              {planetSymbolPaths(1)}
            </g>
            <g transform="translate(32 21) scale(1.6)" fill="none" stroke="#fff6da" color="#fff6da" strokeWidth="3.4" strokeLinecap="round" strokeLinejoin="round" opacity="0.95">
              {planetSymbolPaths(1)}
            </g>
          </g>
        );
      case 2: // Earth — blue oceans, green-brown continents, cloud wisps, ice caps
        return (
          <g>
            {/* Continents: irregular landmasses, green with dry brown interiors */}
            <path d="M16 14 q3-6 9-5 q6 0 7 4 q4 1 3 5 q-1 3-5 3 q-2 3-6 2 q-5 1-7-2 q-3-3-1-7z" fill="#2f9e57" />
            <path d="M21 12 q5-2 8 1 q-1 4-5 4 q-4-1-3-5z" fill="#8a6b35" opacity="0.75" />
            <path d="M37 21 q6-4 10 0 q3 3 1 7 q-1 5-6 6 q-5 0-6-4 q-2-5 1-9z" fill="#35a862" />
            <path d="M40 25 q3-2 5 0 q0 3-3 4 q-3-1-2-4z" fill="#96753c" opacity="0.7" />
            <path d="M19 28 q4-3 7-1 q3 2 1 6 q-2 4-6 3 q-4-2-2-8z" fill="#2a8a4c" />
            <path d="M42 33 q3-1 4 1 q0 3-3 3 q-2-1-1-4z" fill="#2f9e57" />
            {/* Shallow-water shelves glowing around the coasts */}
            <path d="M33 12 q3 1 2 4" fill="none" stroke="#5fc4e8" strokeWidth="1.6" opacity="0.7" strokeLinecap="round" />
            <path d="M36 30 q2 3 6 3" fill="none" stroke="#5fc4e8" strokeWidth="1.5" opacity="0.6" strokeLinecap="round" />
            {/* Polar caps, top and bottom */}
            <path d="M20 5.5 Q32 2.5 44 5.5 Q38 8.5 32 8.5 Q26 8.5 20 5.5Z" fill="#ffffff" opacity="0.97" />
            <path d="M23 38.8 Q32 41.5 41 38.8 Q37 36.8 32 36.8 Q27 36.8 23 38.8Z" fill="#ffffff" opacity="0.92" />
            {/* Cloud wisps: curved streaks and soft puffs over land and sea */}
            <g fill="none" stroke="#ffffff" strokeLinecap="round">
              <path d="M15 20 Q26 16 37 19" strokeWidth="2.6" opacity="0.9" />
              <path d="M27 25 Q38 22 48 25" strokeWidth="2.2" opacity="0.85" />
              <path d="M17 33 Q28 30 40 33" strokeWidth="2.4" opacity="0.85" />
              <path d="M22 9 Q30 7 38 9" strokeWidth="1.7" opacity="0.8" />
            </g>
            <g fill="#ffffff">
              <ellipse cx="24" cy="23" rx="4.4" ry="1.9" opacity="0.75" />
              <ellipse cx="41" cy="15" rx="3.6" ry="1.6" opacity="0.7" />
              <ellipse cx="30" cy="31" rx="3.8" ry="1.7" opacity="0.65" />
            </g>
            {/* A swirling storm spiral in the southern ocean */}
            <path d="M44 30 a3 3 0 1 1 -3-3 a2 2 0 1 0 2 2" fill="none" stroke="#ffffff" strokeWidth="1.1" opacity="0.75" strokeLinecap="round" />
            {/* ⊕ formed by a ring of cloud over the whole face, its
                cross drawn by two cloud streaks — dashed like puffs,
                big enough to read at a glance */}
            <g transform="translate(32 22) scale(1.85)" fill="none" stroke="#ffffff" color="#ffffff" strokeWidth="2.8" strokeLinecap="round" strokeDasharray="4.4 2.4" opacity="0.95">
              {planetSymbolPaths(2)}
            </g>
          </g>
        );
      case 3: // Mars — rust-red deserts, dark volcanic plains, white polar cap
        return (
          <g>
            {/* Pale dust regions brightening the rust */}
            <ellipse cx="22" cy="14" rx="8" ry="4.6" fill="#d96f45" opacity="0.6" />
            <ellipse cx="42" cy="20" rx="7" ry="4" fill="#cf6240" opacity="0.5" />
            <ellipse cx="26" cy="36" rx="9" ry="3.6" fill="#d96f45" opacity="0.45" />
            {/* The great dark plain across the middle and south */}
            <path d="M13 27 Q24 22 34 25 Q44 28 51 25 L51 41 L13 41 Z" fill="#6e2413" opacity="0.8" />
            <path d="M17 24 Q26 20 35 23 Q30 26 24 26 Q19 26 17 24Z" fill="#7d2c16" opacity="0.8" />
            <ellipse cx="43" cy="31" rx="6" ry="3.6" fill="#5e1e0e" opacity="0.65" />
            {/* Canyons and channels etched into the dark rock */}
            <g fill="none" stroke="#4a1206" strokeLinecap="round">
              <path d="M15 30 Q26 33 38 30" strokeWidth="1.4" opacity="0.7" />
              <path d="M24 35 Q32 37 42 35" strokeWidth="1.2" opacity="0.6" />
              <path d="M20 17 Q26 19 33 17" strokeWidth="1.1" opacity="0.45" />
            </g>
            {/* A few craters in the southern highlands */}
            <g fill="#93391f">
              <circle cx="24" cy="31" r="1.8" /><circle cx="36" cy="34" r="1.4" />
              <circle cx="29" cy="27" r="1.1" />
            </g>
            {/* The white north polar cap, with a soft dusty edge */}
            <path d="M21 6 Q32 3 43 6 Q40 9.5 32 9.5 Q24 9.5 21 6Z" fill="#ffffff" opacity="0.97" />
            <path d="M24 9.5 Q32 11.5 40 9.5" fill="none" stroke="#f0c8b0" strokeWidth="1.3" opacity="0.8" strokeLinecap="round" />
            {/* ♂ smoldering across the face: an ember glow under a
                dark branded mark, like a brand burned into the ground */}
            <g transform="translate(32 23) scale(1.6)" fill="none" stroke="#ff6a2a" color="#ff6a2a" strokeWidth="5.2" strokeLinecap="round" strokeLinejoin="round" opacity="0.45">
              {planetSymbolPaths(3)}
            </g>
            <g transform="translate(32 23) scale(1.6)" fill="none" stroke="#2e0a02" color="#2e0a02" strokeWidth="3.4" strokeLinecap="round" strokeLinejoin="round" opacity="0.95">
              {planetSymbolPaths(3)}
            </g>
          </g>
        );
      case 4: // Pluto — tan and cream, dark mottled highlands, the heart ice plain
        return (
          <g>
            {/* Dark mottled highlands around the heart */}
            <ellipse cx="19" cy="14" rx="7.5" ry="5" fill="#5e4128" opacity="0.8" />
            <ellipse cx="45" cy="30" rx="7" ry="5.5" fill="#5e4128" opacity="0.75" />
            <ellipse cx="24" cy="37" rx="8" ry="4" fill="#6e4f30" opacity="0.7" />
            <ellipse cx="43" cy="13" rx="5" ry="3.6" fill="#6b4a2c" opacity="0.65" />
            <ellipse cx="16" cy="26" rx="4.4" ry="3.4" fill="#654628" opacity="0.6" />
            {/* Reddish-brown bladed terrain patches */}
            <ellipse cx="38" cy="37" rx="6" ry="3" fill="#7d4b32" opacity="0.6" />
            <ellipse cx="21" cy="21" rx="4" ry="2.6" fill="#7d4b32" opacity="0.5" />
            {/* The heart: a big cream ice plain, two lobes and a point,
                with a soft shadow rim so it sits in the surface */}
            <path d="M33 34 C20 26 21.5 11.5 28.5 12.5 C31.3 12.9 33 15.3 33 15.3 C33 15.3 34.7 12.9 37.5 12.5 C44.5 11.5 46 26 33 34Z" fill="#3f2a16" opacity="0.35" transform="translate(0.5 0.9)" />
            <path d="M33 34 C20 26 21.5 11.5 28.5 12.5 C31.3 12.9 33 15.3 33 15.3 C33 15.3 34.7 12.9 37.5 12.5 C44.5 11.5 46 26 33 34Z" fill="#f4e7c8" />
            {/* The heart's smoother, brighter western lobe */}
            <path d="M33 33 C24 27 23.5 16 28.5 13.5 C31 14 33 16 33 16 Z" fill="#fbf2dc" opacity="0.9" />
            {/* Frost speckles and small craters in the dark terrain */}
            <g fill="#e8d5ae">
              <circle cx="18" cy="16" r="0.9" opacity="0.8" /><circle cx="44" cy="33" r="1" opacity="0.75" />
              <circle cx="26" cy="37" r="0.8" opacity="0.7" /><circle cx="42" cy="20" r="0.8" opacity="0.7" />
            </g>
            <g fill="#453019">
              <circle cx="20" cy="30" r="1.3" /><circle cx="46" cy="24" r="1.1" />
            </g>
            {/* ♇ cracked into the heart ice plain and the highlands
                around it, in pale frost-tan crack lines */}
            <g transform="translate(32 22) scale(1.55)" fill="none" stroke="#d9b878" color="#d9b878" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" opacity="0.9">
              {planetSymbolPaths(4)}
            </g>
          </g>
        );
      case 5: // Jupiter — cream, tan and orange bands, wavy edges, Great Red Spot
        return (
          <g>
            {/* The band stack, pole to pole */}
            <rect x="13" y="4" width="38" height="4.4" fill="#b98d54" opacity="0.85" />
            <rect x="13" y="8.4" width="38" height="3.4" fill="#f3e2c2" opacity="0.95" />
            <rect x="13" y="11.8" width="38" height="4.2" fill="#a06a34" opacity="0.9" />
            <rect x="13" y="16" width="38" height="3.2" fill="#fff3da" opacity="0.95" />
            <rect x="13" y="19.2" width="38" height="3" fill="#e8c184" opacity="0.9" />
            <rect x="13" y="22.2" width="38" height="4" fill="#c07f3d" opacity="0.9" />
            <rect x="13" y="26.2" width="38" height="3.2" fill="#fff3da" opacity="0.92" />
            <rect x="13" y="29.4" width="38" height="3.8" fill="#d99e57" opacity="0.9" />
            <rect x="13" y="33.2" width="38" height="3.2" fill="#f3e2c2" opacity="0.9" />
            <rect x="13" y="36.4" width="38" height="3.6" fill="#a87c46" opacity="0.85" />
            {/* Wavy turbulence where the bands rub against each other */}
            <g fill="none" strokeLinecap="round">
              <path d="M14 16 Q21 14.8 28 16 Q35 17.2 42 16 Q47 15.2 50 16" stroke="#c07f3d" strokeWidth="1.3" opacity="0.65" />
              <path d="M14 22.2 Q21 23.4 28 22.2 Q35 21 42 22.2 Q47 23 50 22.2" stroke="#fff3da" strokeWidth="1.3" opacity="0.7" />
              <path d="M14 29.4 Q22 28.4 30 29.4 Q38 30.4 50 29.4" stroke="#b57a3e" strokeWidth="1.2" opacity="0.6" />
              <path d="M14 11.8 Q24 10.8 34 11.8 Q42 12.6 50 11.8" stroke="#f3e2c2" strokeWidth="1.1" opacity="0.65" />
            </g>
            {/* Small white ovals drifting in the southern bands */}
            <g fill="#fff8ea">
              <ellipse cx="22" cy="31" rx="2.4" ry="1.3" opacity="0.85" />
              <ellipse cx="30" cy="34.6" rx="1.9" ry="1.1" opacity="0.8" />
            </g>
            {/* The Great Red Spot: a rust-red oval hollow in its pale
                collar, sitting in the southern cream band */}
            <ellipse cx="38" cy="24.4" rx="7" ry="4.3" fill="#f7e8cd" opacity="0.95" />
            <ellipse cx="38" cy="24.4" rx="5.6" ry="3.3" fill="#c1442e" />
            <ellipse cx="38" cy="24.4" rx="3.4" ry="1.9" fill="#d95f43" />
            <ellipse cx="36.8" cy="23.6" rx="1.5" ry="0.8" fill="#e87a5c" opacity="0.9" />
            {/* ♃ worked into the band turbulence across the whole
                face, in the darker band pigment */}
            <g transform="translate(32 22) scale(1.6)" fill="none" stroke="#7c4a1e" color="#7c4a1e" strokeWidth="3.4" strokeLinecap="round" strokeLinejoin="round" opacity="0.88">
              {planetSymbolPaths(5)}
            </g>
          </g>
        );
      case 6: // Uranus — pale cyan, nearly featureless, one faint band (ring outside clip)
        return (
          <g>
            {/* A whisper of banding and a slightly deeper southern tone */}
            <rect x="13" y="17" width="38" height="3" fill="#ffffff" opacity="0.35" />
            <rect x="13" y="25" width="38" height="2.4" fill="#ffffff" opacity="0.26" />
            <rect x="13" y="30" width="38" height="5" fill="#5fb6c4" opacity="0.28" />
            {/* A small bright polar hood near the top */}
            <ellipse cx="32" cy="7.5" rx="7" ry="2.6" fill="#ffffff" opacity="0.4" />
            {/* One faint wispy cloud, barely there like the real thing */}
            <path d="M20 21 Q30 19 42 21" fill="none" stroke="#ffffff" strokeWidth="1.4" opacity="0.35" strokeLinecap="round" />
            {/* ♅ as a sheen in the ice across the whole face: a
                deeper-cyan ridge pass under a bright ice pass, like
                light catching frozen ridges */}
            <g transform="translate(32.7 22.7) scale(1.6)" fill="none" stroke="#3f96a8" color="#3f96a8" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" opacity="0.5">
              {planetSymbolPaths(6)}
            </g>
            <g transform="translate(32 22) scale(1.6)" fill="none" stroke="#ffffff" color="#ffffff" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" opacity="0.9">
              {planetSymbolPaths(6)}
            </g>
          </g>
        );
      case 7: // Neptune — deep blue, a great dark spot, bright cirrus streaks
        return (
          <g>
            {/* Lighter azure banding under the streaks */}
            <rect x="13" y="13" width="38" height="3" fill="#3f74e8" opacity="0.5" />
            <rect x="13" y="28" width="38" height="3.4" fill="#2b52c4" opacity="0.55" />
            {/* The Great Dark Spot, with its bright companion cloud */}
            <ellipse cx="26" cy="18" rx="7.4" ry="4.6" fill="#08164d" opacity="0.92" />
            <ellipse cx="26" cy="18" rx="7.4" ry="4.6" fill="none" stroke="#5f8dff" strokeWidth="0.9" opacity="0.6" />
            <ellipse cx="30" cy="23.6" rx="3" ry="1.5" fill="#cfe2ff" opacity="0.85" />
            {/* Fast bright cirrus streaks streaming across the face */}
            <g fill="none" stroke="#ffffff" strokeLinecap="round">
              <path d="M15 26 Q32 21.5 49 26" strokeWidth="2.4" opacity="0.92" />
              <path d="M19 33 Q34 28.5 46 32" strokeWidth="1.9" opacity="0.82" />
              <path d="M22 11 Q34 8.5 45 11" strokeWidth="1.6" opacity="0.7" />
              <path d="M36 30 Q42 28.6 47 30" strokeWidth="1.3" opacity="0.65" />
            </g>
            {/* A small white storm puff */}
            <ellipse cx="41" cy="15" rx="2.6" ry="1.3" fill="#ffffff" opacity="0.8" />
            {/* ♆ drawn by the cirrus streaks themselves, streaming
                into the trident across the whole face */}
            <g transform="translate(32 22) scale(1.6)" fill="none" stroke="#eaf3ff" color="#eaf3ff" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" opacity="0.95">
              {planetSymbolPaths(7)}
            </g>
          </g>
        );
      default: // Gold Saturn — brushed-gold bands like the real planet's (ring outside)
        return (
          <g>
            <rect x="13" y="8" width="38" height="3.4" fill="#c9971c" opacity="0.6" />
            <rect x="13" y="12.5" width="38" height="3" fill="#fff0b8" opacity="0.65" />
            <rect x="13" y="17" width="38" height="3.6" fill="#b8860b" opacity="0.55" />
            <rect x="13" y="22" width="38" height="2.8" fill="#ffe98a" opacity="0.6" />
            <rect x="13" y="26" width="38" height="3.2" fill="#b8860b" opacity="0.5" />
            <rect x="13" y="30.5" width="38" height="2.8" fill="#fff0b8" opacity="0.5" />
            <rect x="13" y="34.5" width="38" height="3" fill="#a87c14" opacity="0.55" />
            <path d="M14 20.6 Q32 19.4 50 20.6" fill="none" stroke="#8a6408" strokeWidth="1" opacity="0.45" strokeLinecap="round" />
            {/* ♄ brushed into the gold bands across the face: a
                bright brushed pass under the deep bronze pigment of
                the bands themselves */}
            <g transform="translate(31.4 19.4) scale(1.5)" fill="none" stroke="#ffe98a" color="#ffe98a" strokeWidth="3.4" strokeLinecap="round" strokeLinejoin="round" opacity="0.45">
              {planetSymbolPaths(GOLD_SATURN_COLOR)}
            </g>
            <g transform="translate(32 20) scale(1.5)" fill="none" stroke="#7a5206" color="#7a5206" strokeWidth="3.4" strokeLinecap="round" strokeLinejoin="round" opacity="0.9">
              {planetSymbolPaths(GOLD_SATURN_COLOR)}
            </g>
          </g>
        );
    }
  })();

  // The frame around the surface: the atmosphere halo, the ring
  // (Saturn only — its back half goes behind the planet, its front
  // arc crosses the face at the end), the lit sphere, the surface
  // clipped to the circle, then the shared shading and rim light.
  return (
    <svg
      viewBox={
        color === GOLD_SATURN_COLOR
          ? fitsInCell
            ? "9 0 46 44"
            : "1 0 62 44"
          : "11 1 42 42"
      }
      className="block h-full w-full"
      preserveAspectRatio="xMidYMid meet"
      role="img"
      aria-label={
        color === GOLD_SATURN_COLOR
          ? "gold Saturn"
          : `${appearance.colorName} ${appearance.name}`
      }
    >
      <circle cx="32" cy="22" r="21.5" fill={`url(#planet-halo-${gradientKey})`} />
      {color === GOLD_SATURN_COLOR && (
        // The ring, back half behind the planet: wide grooved gold bands.
        // In a board cell (fitsInCell) it tucks in so the tips stay in
        // frame; the planet itself is the same size either way.
        <g transform="rotate(-16 32 22)" fill="none">
          <ellipse cx="32" cy="22" rx={fitsInCell ? 20 : 28} ry={fitsInCell ? 5.6 : 8} stroke="#8a6410" strokeWidth="5.4" />
          <ellipse cx="32" cy="22" rx={fitsInCell ? 20 : 28} ry={fitsInCell ? 5.6 : 8} stroke="#f5c542" strokeWidth="3" />
          <ellipse cx="32" cy="22" rx={fitsInCell ? 16.8 : 23.5} ry={fitsInCell ? 4.5 : 6.4} stroke="#ffe9a8" strokeWidth="1.3" opacity="0.9" />
          <ellipse cx="32" cy="22" rx={fitsInCell ? 22 : 30} ry={fitsInCell ? 6.4 : 8.8} stroke="#c9971c" strokeWidth="1.1" opacity="0.8" />
        </g>
      )}
      {color === 6 && (
        // Uranus's thin vertical ring.
        <ellipse cx="32" cy="22" rx="7.5" ry="20.5" fill="none" stroke="#e6fbff" strokeWidth="1.7" opacity="0.85" transform="rotate(14 32 22)" />
      )}
      <circle cx="32" cy="22" r="18" fill={`url(#planet-body-${gradientKey})`} />
      <g clipPath="url(#planet-clip)">{surfaceArtwork}</g>
      <circle cx="32" cy="22" r="18" fill="url(#planet-shade)" />
      <ellipse cx="24.5" cy="11.5" rx="6.8" ry="4.2" fill="url(#planet-spec)" transform="rotate(-24 24.5 11.5)" />
      <circle cx="22.8" cy="10" r="1.9" fill="#ffffff" opacity="0.98" />
      {/* No label on the face — each surface above hides the planet's
          own symbol in its terrain. Saturn's ring front arc still
          crosses below. */}
      {/* Rim light only — no bezel around the planet */}
      <circle cx="32" cy="22" r="17.6" fill="none" stroke="rgba(255,240,200,0.55)" strokeWidth="0.9" />
      <circle cx="32" cy="22" r="18" fill="none" stroke="rgba(0,0,0,0.65)" strokeWidth="1" />
      {color === GOLD_SATURN_COLOR && (
        // The ring's front arc crossing the planet's face.
        <g fill="none" transform="rotate(-16 32 22)">
          <path
            d={fitsInCell ? "M12.5 27.5 a19.5 5.8 0 0 0 39 0" : "M6 29 a29 8.6 0 0 0 52 0"}
            stroke="#8a6410" strokeWidth="5"
          />
          <path
            d={fitsInCell ? "M12.5 27.5 a19.5 5.8 0 0 0 39 0" : "M6 29 a29 8.6 0 0 0 52 0"}
            stroke="#f5c542" strokeWidth="3.2"
          />
          <path
            d={fitsInCell ? "M12.5 27.5 a19.5 5.8 0 0 0 39 0" : "M6 29 a29 8.6 0 0 0 52 0"}
            stroke="#ffe9a8" strokeWidth="1.2" opacity="0.9"
          />
        </g>
      )}
      {color === GOLD_SATURN_COLOR && (
        // A little sparkle star at the ring's tip.
        <path d="M55 3 l1.3 3.4 L59.7 7.7 l-3.4 1.3 L55 12.4 l-1.3-3.4 L50.3 7.7 l3.4-1.3 z" fill="#ffe9a8" />
      )}
    </svg>
  );
});
