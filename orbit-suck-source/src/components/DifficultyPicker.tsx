// =====================================================================
// DIFFICULTY PICKER — three small planets to choose the orbit's speed
// =====================================================================
//
// Difficulty is chosen before a run (and again on the game-over
// screen): three small ringed planets — teal for Easy, blue for
// Normal, red for Hard — and the picked one wears a gold ring like
// Saturn's and swells a little. The choice is remembered between
// visits (see game/savedSettings.ts).
//
// This component only shows the choice and reports taps; what the
// difficulty MEANS (orbit speed only) lives in game/gameRules.ts.

import { DIFFICULTY_OPTIONS, type DifficultyChoice } from "../game/gameRules";

// Each difficulty planet's colors: a lit glass marble.
const DIFFICULTY_ORB_STYLES: Record<DifficultyChoice, string> = {
  easy: "radial-gradient(circle at 34% 28%, #a7f3ea, #14b8a6 46%, #0b4f4a 100%)",
  normal: "radial-gradient(circle at 34% 28%, #c7d8ff, #4f6fe0 46%, #16235c 100%)",
  hard: "radial-gradient(circle at 34% 28%, #ffb59d, #c1442e 48%, #571d10 100%)",
};

// The "Normal — Standard pace"-style line that names the current
// choice, shown above the picker on the start and game-over panels.
export function DifficultyBlurbLine({ difficulty }: { difficulty: DifficultyChoice }) {
  const option = DIFFICULTY_OPTIONS[difficulty];
  return (
    <>
      {option.label} — {option.blurb.toLowerCase()}
    </>
  );
}

export function DifficultyPicker({
  value,
  onChange,
}: {
  value: DifficultyChoice;
  onChange: (difficulty: DifficultyChoice) => void;
}) {
  return (
    <div role="group" aria-label="Choose difficulty" className="flex items-start justify-center gap-4 sm:gap-6">
      {(["easy", "normal", "hard"] as const).map((difficulty) => (
        <button
          key={difficulty}
          type="button"
          onClick={() => onChange(difficulty)}
          aria-pressed={value === difficulty}
          aria-label={`${DIFFICULTY_OPTIONS[difficulty].label} — ${DIFFICULTY_OPTIONS[difficulty].blurb}`}
          className="group flex w-[76px] flex-col items-center gap-1.5"
        >
          <span className="relative flex h-[62px] w-[62px] items-center justify-center" aria-hidden="true">
            <span
              className={`absolute inset-x-[-9px] top-1/2 h-[24px] -translate-y-1/2 -rotate-[14deg] rounded-[50%] border-2 transition-colors ${
                value === difficulty
                  ? "border-[#e9c558] shadow-[0_0_14px_rgba(240,188,46,0.55)]"
                  : "border-white/15"
              }`}
            />
            <span
              className={`flex h-[52px] w-[52px] items-center justify-center rounded-full text-[19px] font-black text-white transition-transform [text-shadow:0_1px_4px_rgba(0,0,0,0.7)] ${
                value === difficulty ? "scale-110" : "opacity-75 group-active:scale-105"
              }`}
              style={{
                backgroundImage: DIFFICULTY_ORB_STYLES[difficulty],
                boxShadow: "inset -8px -10px 18px rgba(0,0,0,0.55), 0 8px 22px rgba(0,0,0,0.6)",
              }}
            >
              {difficulty === "easy" ? "I" : difficulty === "normal" ? "II" : "III"}
            </span>
          </span>
          <span
            className={`text-[13px] font-black tracking-[0.18em] uppercase ${
              value === difficulty ? "text-[#ffe9a8]" : "text-[var(--dim)]"
            }`}
          >
            {DIFFICULTY_OPTIONS[difficulty].label}
          </span>
        </button>
      ))}
    </div>
  );
}
