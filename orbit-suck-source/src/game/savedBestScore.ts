// =====================================================================
// SAVED BEST SCORE — each player's best, remembered on their own device
// =====================================================================
//
// The website has no server to keep scores, so the game writes the best
// score in the browser's "local storage", a small notebook that each
// website gets on the player's own phone or computer.
//
// Good to know:
//   - Every player has their own best score. Nobody else can see it.
//   - A different phone or browser starts from zero.
//   - Clearing the browser's website data erases it.

export type SavedBest = {
  bestScore: number;
  bestLevel: number;
};

// The name this is saved under. Do not change it, or everyone's best
// score will be forgotten.
const BEST_SCORE_KEY = "orbit-suck-best-score";

// Read the saved best. A new player starts with zeros.
export function loadSavedBest(): SavedBest {
  try {
    const savedText = window.localStorage.getItem(BEST_SCORE_KEY);
    const saved = JSON.parse(savedText ?? "{}");
    return {
      bestScore: Number(saved.bestScore) || 0,
      bestLevel: Number(saved.bestLevel) || 0,
    };
  } catch {
    // Storage is blocked or unreadable. Start from zero, don't crash.
    return { bestScore: 0, bestLevel: 0 };
  }
}

// Write the best to the notebook.
export function saveBest(best: SavedBest): void {
  try {
    window.localStorage.setItem(BEST_SCORE_KEY, JSON.stringify(best));
  } catch {
    // Storage is blocked. The best still counts until the page closes.
  }
}
