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
// Under the lanes: the dashed red line no stack may
// cross, and the lane numbers 1–5 (the keyboard keys that place
// into them).
//
// This component displays the board it is handed and reports taps
// and hovers back up. All the rules — what clears, what scores, what
// loses — live in game/gameRules.ts.

import type { RefObject } from "react";
import {
  NUMBER_OF_ROWS,
  type GamePhase,
  type PlanetDrag,
  type PlanetOnBoard,
  type PlanetOnOrbit,
  type ScorePopup,
} from "../game/gameRules";
import { appearanceForColor } from "../game/planetTypes";
import { LessonBubble } from "./LessonBubble";
import { PlanetPicture } from "./PlanetArtwork";

export function GameBoard({
  columns,
  phase,
  centerBanner,
  lesson,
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
}: {
  lesson: string | null;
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
      {lesson && phase === "playing" && <LessonBubble text={lesson} />}
      {/* The level-up banner, popping up high on the board */}
      {centerBanner && (
        <div className="pointer-events-none absolute inset-0 z-20 flex items-start justify-center pt-24">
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

      {/* The line no stack may cross, and the lane numbers */}
      <div aria-hidden="true" className="mt-2 shrink-0 border-t-2 border-dashed border-red-500/80 [filter:drop-shadow(0_0_5px_rgba(239,68,68,0.8))]" />
      <div aria-hidden="true" className="flex gap-1.5 px-[2px] pt-1">
        {[1, 2, 3, 4, 5].map((laneNumber) => (
          <span key={laneNumber} className="h-5 flex-1 text-center text-[13px] leading-5 font-black text-[#cdb0ee]">
            {laneNumber}
          </span>
        ))}
      </div>
    </section>
  );
}
