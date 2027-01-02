// =====================================================================
// GAME OVER SCREEN — "Board full", your score, and Play again
// =====================================================================
//
// The panel that covers the screen when a column crosses the line.
// It shows the Tycoon's reaction (celebrating if you just set a new
// best, dizzy if not), your final score in big numbers, the level
// and clear count, how you did against Ronald's mark, a Play again
// button, and the difficulty picker for the next run.

import { TARGET_SCORE, type DifficultyChoice } from "../game/gameRules";
import { DifficultyBlurbLine, DifficultyPicker } from "./DifficultyPicker";
import { TellUs } from "./TellUs";
import emoteDizzy from "../assets/brand/emote-dizzy.png";
import emoteHype from "../assets/brand/emote-hype.png";
import sgtAvatar from "../assets/brand/sgt-avatar.jpg";

export function GameOverScreen({
  score,
  currentLevel,
  clearedGroups,
  isNewBestScore,
  difficulty,
  onDifficultyChange,
  onPlayAgain,
}: {
  score: number;
  currentLevel: number;
  clearedGroups: number;
  isNewBestScore: boolean;
  difficulty: DifficultyChoice;
  onDifficultyChange: (difficulty: DifficultyChoice) => void;
  onPlayAgain: () => void;
}) {
  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center bg-black/75 px-4">
      <div className="space-panel max-h-[94dvh] w-full max-w-sm overflow-y-auto rounded-[28px] p-6 text-center text-[var(--text)]">
        <img
          src={isNewBestScore ? emoteHype : emoteDizzy}
          alt=""
          aria-hidden="true"
          className="mx-auto -mt-1 mb-1 h-20 object-contain [filter:drop-shadow(0_6px_14px_rgba(0,0,0,0.6))]"
        />
        <p className="font-display gold-text text-[28px] [filter:drop-shadow(0_2px_10px_rgba(0,0,0,0.8))]">Board full</p>
        <p className="mt-2 text-[64px] leading-none font-black text-white tabular-nums [text-shadow:0_0_26px_rgba(190,120,255,0.55)]">
          {score.toLocaleString()}
        </p>
        <p className="mt-1.5 text-[15px] font-bold text-[var(--dim)]">
          Level {currentLevel} · {clearedGroups} clears
        </p>
        {isNewBestScore && (
          <p className="space-primary mt-3 rounded-full px-3 py-2 font-black tracking-[0.14em] uppercase">
            New best score!
          </p>
        )}
        <p className="mt-3 text-sm font-semibold text-[var(--dim)]">
          {score >= TARGET_SCORE
            ? `You beat your car wash mark of ${TARGET_SCORE.toLocaleString()}!`
            : `${(TARGET_SCORE - score).toLocaleString()} points short of your ${TARGET_SCORE.toLocaleString()} mark.`}
        </p>
        <button
          type="button"
          onClick={onPlayAgain}
          aria-label="Play again"
          className="space-primary font-display mt-5 w-full rounded-full px-4 py-3.5 text-[19px]"
        >
          Play again
        </button>
        <TellUs level={currentLevel} />
        <div className="mt-5">
          <p className="pb-1 text-center text-[11px] font-black tracking-[0.34em] text-[var(--dim)] uppercase">
            Difficulty
          </p>
          <p className="pb-3 text-center text-[16px] font-bold text-[#ffe9a8]" aria-live="polite">
            <DifficultyBlurbLine difficulty={difficulty} />
          </p>
          <DifficultyPicker value={difficulty} onChange={onDifficultyChange} />
        </div>
        <p className="mt-4 text-center text-xs font-black tracking-wide text-[#e8c766] uppercase">
          <img src={sgtAvatar} alt="" aria-hidden="true" className="mr-1.5 inline-block h-3.5 w-3.5 rounded-full object-cover align-[-2px] ring-1 ring-[#e8c766]/60" />
          Free game from SGT Ecosystems · saturngoldtycoon.com
        </p>
      </div>
    </div>
  );
}
