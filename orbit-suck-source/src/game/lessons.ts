// =====================================================================
// LESSONS — Dusty teaches you the game while you play it
// =====================================================================
//
// Level 1 goes one step at a time. Each step waits until you have done
// it. After that, every level up to 10 brings one new thing.
// They show up on the board: see components/LessonBubble.tsx.

import type { GameState } from "./gameRules";

type Moment = { game: GameState; hasPicked: boolean };
export const FIRST_STEPS: { text: string; isDone: (moment: Moment) => boolean; seconds?: number }[] = [
  { text: "Here comes the crew! Tap somebody on the orbit.", isDone: ({ game, hasPicked }) => hasPicked || game.playerBoard.planetsPlaced > 0 },
  { text: "Now tap one of the five lanes. Up he goes!", isDone: ({ game }) => game.playerBoard.planetsPlaced > 0 },
  { text: "Put three of the same next to each other. Side by side or on top, both count.", isDone: ({ game }) => game.playerBoard.clearedGroups > 0 },
  { text: "That's the game! Don't let anybody reach the gold gate, or it throws them in any lane, and you get nothing.", isDone: () => false, seconds: 9 },
  { text: "And never stack past the red line. One over, and it's done.", isDone: () => false, seconds: 9 },
];

export const LEVEL_LESSONS: Record<number, string> = {
  2: "You can pick anybody on the orbit, not just the first one. Save a good one for later.",
  3: "A lane glows gold when your pick would clear something there.",
  4: "When they clear, the rest slide up. If that makes another three, it's a chain. Chains pay double.",
  5: "New: the gold Saturn. He blows up everybody around him. Drop him in the middle of a mess!",
  6: "Six or more at once is worth double. Build it up before you set it off.",
  7: "Lanes glow red when they're nearly full. Work on those first.",
  8: "Two different pairs side by side? One planet can finish both.",
  9: "The orbit gets a little faster every level. Keep two lanes short, just in case.",
  10: "That's all I've got. You're the captain now. Houston out.",
};
