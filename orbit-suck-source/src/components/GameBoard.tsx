// =====================================================================
// GAME BOARD — the five lanes the planets stack in
// =====================================================================
//
// The board is open space: five soft gravity beams of light the
// planets stack inside — no frame, no columns, no lines drawn inside
// a lane, just a faint shaft of light (the .lane-beam styles in
// theme.css) that brightens gold where a planet would clear or drop,
// and red when a stack is one planet from the line.
//
// Each lane is a big button: tap it to launch the picked planet (or
// the front planet) into that lane. Inside a lane, planets stack
// from the TOP downward, one per row. A translucent "ghost" planet
// previews where the active planet would land. Score popups float
// up over the lane they were earned in.
//
// Before a game starts, the difficulty panel floats over the empty
// beams — so the board is exactly the same size before, during, and
// after a run. Under the lanes: the dashed red line no stack may
// cross, and the lane numbers 1–5 (the keyboard keys that place
// into them).
//
// This component displays the board it is handed and reports taps
// and hovers back up. All the rules — what clears, what scores, what
// loses — live in game/gameRules.ts.

import type { RefObject } from "react";
import {
  NUMBER_OF_ROWS,
  type DifficultyChoice,
  type GamePhase,
  type PlanetDrag,
  type PlanetOnBoard,
  type PlanetOnOrbit,
  type ScorePopup,
} from "../game/gameRules";
import { appearanceForColor } from "../game/planetTypes";
import { DifficultyBlurbLine, DifficultyPicker } from "./DifficultyPicker";
import { PlanetPicture } from "./PlanetArtwork";
import sgtAvatar from "../assets/brand/sgt-avatar.jpg";

export function GameBoard({
  columns,
  phase,
  centerBanner,
  scorePopups,
  justPlacedPlanetId,
  shakingColumn,
  activeDrag,
  activePlanet,
  hoveredColumn,
  columnWouldClear,
  onColumnPressed,
  onColumnHoverChange,
  boardElementRef,
  difficulty,
  onDifficultyChange,
}: {
  columns: PlanetOnBoard[][];
  phase: GamePhase;
  centerBanner: string | null;
  scorePopups: ScorePopup[];
  justPlacedPlanetId: number | null;
  shakingColumn: number | null;
  activeDrag: PlanetDrag | null;
  activePlanet: PlanetOnOrbit | null;
  hoveredColumn: number | null;
  columnWouldClear: (columnIndex: number) => boolean;
  onColumnPressed: (columnIndex: number) => void;
  onColumnHoverChange: (columnIndex: number | null) => void;
  boardElementRef: RefObject<HTMLDivElement | null>;
  difficulty: DifficultyChoice;
  onDifficultyChange: (difficulty: DifficultyChoice) => void;
}) {
  // Where the picked/dragged planet would land: a ghost preview
  // there. While dragging, the ghost follows the drag; otherwise it
  // follows the mouse's hovered column.
  const ghostColumn = activeDrag?.hasMoved
    ? activeDrag.columnUnderPointer
    : activePlanet
      ? hoveredColumn
      : null;
  const ghostColor = activeDrag?.hasMoved
    ? activeDrag.color
    : (activePlanet?.color ?? null);

  return (
    <section aria-label="Your grid" className="relative mt-1.5 flex min-h-0 flex-1 flex-col">
      {/* The level-up banner, popping in the middle of the board */}
      {centerBanner && (
        <div className="pointer-events-none absolute inset-0 z-20 flex items-center justify-center">
          <p className="banner-pop space-primary font-display rounded-full px-7 py-3 text-center text-[20px] sm:text-2xl">
            {centerBanner}
          </p>
        </div>
      )}
      <div className="flex min-h-0 flex-1 flex-col px-[2px]">
        <div ref={boardElementRef} className="flex min-h-0 flex-1 gap-1.5">
          {columns.map((column, columnIndex) => {
            const isDangerColumn = column.length >= NUMBER_OF_ROWS - 1;
            const wouldClearHere = columnWouldClear(columnIndex);
            const isDropTarget =
              activeDrag?.hasMoved === true && activeDrag.columnUnderPointer === columnIndex;
            const activePlanetName = activePlanet
              ? appearanceForColor(activePlanet.color).name
              : "";
            return (
              <button
                key={columnIndex}
                type="button"
                onClick={() => onColumnPressed(columnIndex)}
                onPointerEnter={(event) => {
                  if (event.pointerType === "mouse") {
                    onColumnHoverChange(columnIndex);
                  }
                }}
                onPointerLeave={(event) => {
                  if (event.pointerType === "mouse") {
                    onColumnHoverChange(null);
                  }
                }}
                aria-label={
                  activePlanet
                    ? `Place ${activePlanetName} in column ${columnIndex + 1}, ${column.length} of ${NUMBER_OF_ROWS} high${wouldClearHere ? " (clears a group)" : ""}${isDangerColumn ? " (one from the line)" : ""}`
                    : `Column ${columnIndex + 1}, ${column.length} of ${NUMBER_OF_ROWS} high, waiting for a planet`
                }
                disabled={phase !== "playing"}
                className={`lane-beam relative flex min-h-0 min-w-0 flex-1 flex-col rounded-[26px] px-[3px] py-1 transition-[background-color,box-shadow] ${
                  isDropTarget
                    ? "lane-beam-drop"
                    : wouldClearHere
                      ? "lane-beam-hint"
                      : isDangerColumn && phase === "playing"
                        ? "lane-beam-danger"
                        : ""
                } ${shakingColumn === columnIndex ? "shake-x" : ""}`}
              >
                {Array.from({ length: NUMBER_OF_ROWS }, (_, rowIndex) => {
                  const planetInCell = column[rowIndex];
                  return (
                    <span key={rowIndex} className="relative min-h-0 flex-1">
                      {planetInCell ? (
                        <span
                          className={`absolute inset-0 block ${
                            planetInCell.id === justPlacedPlanetId ? "launch-up" : ""
                          }`}
                        >
                          <PlanetPicture color={planetInCell.color} fitsInCell />
                        </span>
                      ) : ghostColumn === columnIndex &&
                        ghostColor !== null &&
                        rowIndex === column.length &&
                        phase === "playing" ? (
                        <span aria-hidden="true" className="absolute inset-0 block opacity-50">
                          <PlanetPicture color={ghostColor} fitsInCell />
                        </span>
                      ) : null}
                    </span>
                  );
                })}
                {scorePopups
                  .filter((popup) => popup.column === columnIndex)
                  .map((popup) => (
                    <span
                      key={popup.id}
                      className="float-up popup-text pointer-events-none absolute top-1 left-1/2 z-10 -translate-x-1/2 text-[24px] font-black whitespace-nowrap"
                      aria-hidden="true"
                    >
                      {popup.text}
                    </span>
                  ))}
              </button>
            );
          })}
        </div>
      </div>

      {/* Ready screen: the difficulty panel floats over the empty
          beams, so the board is exactly the same size before,
          during, and after a run. */}
      {phase === "ready" && (
        <div className="absolute inset-x-0 bottom-12 z-10 flex justify-center px-3">
          <section
            aria-label="Choose difficulty"
            className="space-panel max-h-full w-full max-w-[400px] overflow-y-auto rounded-[28px] p-5"
          >
            <p className="text-center text-[11px] font-black tracking-[0.34em] text-[var(--dim)] uppercase">
              Difficulty
            </p>
            <p className="pt-1 pb-3 text-center text-[17px] font-bold text-[#ffe9a8]" aria-live="polite">
              <DifficultyBlurbLine difficulty={difficulty} />
            </p>
            <DifficultyPicker value={difficulty} onChange={onDifficultyChange} />
            <p className="pt-4 text-center text-[14px] leading-snug font-semibold text-[var(--dim)]">
              Tap a planet then tap a column, or drag it in — the orbit never stops.
            </p>
            <p className="pt-3 text-center text-[11px] font-black tracking-[0.18em] text-[#e8c766] uppercase">
              <img src={sgtAvatar} alt="" aria-hidden="true" className="mr-1.5 inline-block h-4 w-4 rounded-full object-cover align-[-3px] ring-1 ring-[#e8c766]/60" />
              Free game from SGT Ecosystems · saturngoldtycoon.com
            </p>
          </section>
        </div>
      )}

      {/* The line no stack may cross, and the lane numbers */}
      <div aria-hidden="true" className="mt-2 shrink-0 border-t-2 border-dashed border-red-500/80 [filter:drop-shadow(0_0_5px_rgba(239,68,68,0.8))]" />
      <div aria-hidden="true" className="flex gap-1.5 px-[2px] pt-1">
        {[1, 2, 3, 4, 5].map((laneNumber) => (
          <span key={laneNumber} className="h-5 flex-1 text-center text-[13px] leading-5 font-black text-[#8fa8cf]">
            {laneNumber}
          </span>
        ))}
      </div>
    </section>
  );
}
