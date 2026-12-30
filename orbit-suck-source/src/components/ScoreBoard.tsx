// =====================================================================
// SCORE BOARD — level, score and best, floating over the starfield
// =====================================================================
//
// Three glass readouts in a row: your level on the left, the big gold
// score in the middle, your saved best on the right. Under them, a
// thin progress line fills toward Ronald's mark (3,040 points), with
// a caption naming the mark and your best level.
//
// This component only displays numbers it is handed — it does no
// math of its own beyond the progress line's percentage.

import { TARGET_LEVEL, TARGET_SCORE } from "../game/gameRules";

export function ScoreBoard({
  score,
  currentLevel,
  bestScore,
  bestLevel,
}: {
  score: number;
  currentLevel: number;
  bestScore: number;
  bestLevel: number;
}) {
  // How far along the progress line is, as a percentage (never
  // past the end, even when the mark is beaten).
  const progressPercent = Math.min(100, (score / TARGET_SCORE) * 100);
  return (
    <section aria-label="Scoreboard" className="shrink-0 pt-1">
      <div className="flex items-stretch justify-center gap-3 sm:gap-5">
        <div className="space-panel flex w-[84px] flex-col items-center justify-center rounded-3xl px-1 py-1.5">
          <span className="text-[10px] font-black tracking-[0.3em] text-[#9fb6dd] uppercase">Level</span>
          <span className="text-[26px] leading-tight font-black text-white tabular-nums [text-shadow:0_0_16px_rgba(125,211,252,0.55)]">{currentLevel}</span>
        </div>
        <div className="space-panel flex w-[148px] flex-col items-center justify-center rounded-3xl px-2 py-1.5">
          <span className="text-[10px] font-black tracking-[0.3em] text-[#e8c766] uppercase">Score</span>
          <span className="gold-text text-[34px] leading-tight font-black whitespace-nowrap tabular-nums [filter:drop-shadow(0_2px_12px_rgba(0,0,0,0.75))]">
            {score.toLocaleString()}
          </span>
        </div>
        <div className="space-panel flex w-[84px] flex-col items-center justify-center rounded-3xl px-1 py-1.5">
          <span className="text-[10px] font-black tracking-[0.3em] text-[#9fb6dd] uppercase">Best</span>
          <span className="text-[19px] leading-tight font-black whitespace-nowrap text-white tabular-nums [text-shadow:0_0_16px_rgba(125,211,252,0.45)]">
            {Math.max(bestScore, score).toLocaleString()}
          </span>
        </div>
      </div>
      <div className="mx-auto mt-2 max-w-md">
        <div
          className="relative h-[3px] rounded-full bg-white/15"
          role="progressbar"
          aria-label={`Progress toward your mark of ${TARGET_SCORE.toLocaleString()} points`}
          aria-valuenow={Math.min(score, TARGET_SCORE)}
          aria-valuemax={TARGET_SCORE}
        >
          <div
            className="absolute inset-y-0 left-0 rounded-full bg-gradient-to-r from-[#8a6408] via-[#e9c558] to-[#ffe9a8] transition-[width] duration-300"
            style={{ width: `${progressPercent}%` }}
          />
          <span
            aria-hidden="true"
            className="absolute top-1/2 h-2.5 w-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#ffe9a8] shadow-[0_0_10px_rgba(240,188,46,0.95)] transition-[left] duration-300"
            style={{ left: `${progressPercent}%` }}
          />
        </div>
        <p className="mt-1 h-[18px] truncate text-center text-[12px] leading-[18px] font-bold tracking-wide text-[var(--dim)]">
          {score >= TARGET_SCORE
            ? `Mark beaten: ${TARGET_SCORE.toLocaleString()} pts · level ${TARGET_LEVEL}`
            : `Mark to beat: ${TARGET_SCORE.toLocaleString()} pts · level ${TARGET_LEVEL}`}
          {bestLevel > 0 && ` · Best level: ${Math.max(bestLevel, currentLevel)}`}
        </p>
      </div>
    </section>
  );
}
