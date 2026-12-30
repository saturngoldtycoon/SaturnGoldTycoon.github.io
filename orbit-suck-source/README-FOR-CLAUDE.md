# Orbit Suck — readable source

This folder is the full, human-readable source code of Orbit Suck, Ronald's
free planet game for Saturn Gold Tycoon / SGT Ecosystems. It is here so the
code can be reviewed and improved (including by Claude connected to this
repo) and then rebuilt and shipped to the live game at
`games/orbit-suck/` on saturngoldtycoon.com.

Start with `src/App.tsx` — its top comment maps every file to its job.

## The rules for working on this game

- **Keep what Ronald approved.** Change only what he criticized. The title
  screen, gameplay, scoring, music and the approved sound effects (the
  mysterious/spacey set he signed off on 2026-12-29) are settled.
- **Human friendly, always.** File names and code stay beginner-readable:
  plain descriptive names, comments that explain what each part does.
- **His files are his.** The music ("Bombs Over Saturn") and his artwork
  are never altered. No AI-generated imagery, ever.
- The live game is built from this source; media files (ring video, music,
  images) live in the game folder under human-readable names such as
  `gold-ring-smooth.mp4`.

## Open faults on the LIVE site (measured 2026-12-29, phone viewport)

These were measured on the deployed game at phone size (402×874 CSS px) and
are the current fix list:

1. **Title screen is split and the ring is missing/stuttering.** The top
   frame ends around y=230, then ~263 px of dead black space, with the
   tagline and ENTER button pushed to the very bottom. In the phone in-app
   browser the hero area renders pure black — no ring video, and the
   ORBIT SUCK heading is not visible. On iPhone Safari the ring plays but
   lags/stutters.
2. **Gameplay board's middle rows are invisible.** The board spans the full
   width and its cells are ~55 px, but only the top and bottom rows render;
   the middle five rows show as pure black with no cell outlines, which
   makes the game unplayable. A planet placed in a column appeared in the
   top row instead of stacking from the bottom.
3. **Sound effects** were reported by Ronald as not matching the set he
   approved. The recipes in `src/game/soundEffects.ts` should be checked
   against that approved set before anything audio is changed.

Fixes should be verified by rendering the live page at phone size, not
only by comparing code.
