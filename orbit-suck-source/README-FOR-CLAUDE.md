# Orbit Suck: the readable source

The game that is live at `games/orbit-suck/` is built from this folder:
`npm install` once, then `npm run build`. Start with `src/App.tsx`.

Rules for working on it:

- Every planet is somebody from the crew (`src/game/planetTypes.ts`).
  The pictures are made in ElevenLabs. Colors: black, gold and purple.
- The title page is the same as in every SGT game: the gold ring
  (`games/kit/ring.js`) turning around the name.
- Level 1 explains the game, and levels 2 to 10 each bring one new
  thing (`src/game/lessons.ts`).
- Ronald's music is never changed.
- Code a beginner can read.
