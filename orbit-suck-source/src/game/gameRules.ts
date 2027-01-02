// =====================================================================
// GAME RULES — how Orbit Suck works, as plain logic
// =====================================================================
//
// This file holds the game's rules and nothing else: no drawing, no
// sound, no screen layout. Every function here takes the current game
// state in and hands a new state back, without changing the old one —
// that style is called "pure" logic, and it is what makes the game
// easy to follow: the rules can be read (and checked) on their own,
// and the screen code in App.tsx only has to display what these
// functions decide.
//
// The game in one paragraph: the board is a grid of 5 columns by 7
// rows. Planets stack from the TOP of each column downward. New
// planets roll in one at a time along an orbit path at the bottom,
// left to right toward the gate. Pick ANY planet on the orbit, then
// tap ANY column to launch it up into that column (tapping a column
// with nothing picked launches the front planet). A planet that
// reaches the gate goes into a random lane. Groups of 3
// or more matching planets touching each other clear, columns compact
// upward, and chains score generously. A gold Saturn clears the 8
// planets around where it lands. If a column stacks past the line
// below the grid, the game is over.
//
// It is a solo score-chase: one player, a score and a level, best
// score saved. Difficulty (Simple / Normal / Genius) only changes the
// orbit's speed. Selecting or dragging a planet never pauses the
// orbit — planets keep rolling, and one that reaches the gate while
// picked or dragged still auto-places.

import { GOLD_SATURN_COLOR } from "./planetTypes";

// ----- THE BOARD'S SHAPE -----

export const NUMBER_OF_COLUMNS = 5;
export const NUMBER_OF_ROWS = 7;

// ----- THE ORBIT'S SHAPE -----

// How many planets ride the orbit at once, rolling in a line.
export const PLANETS_ON_ORBIT_AT_ONCE = 4;

// The smallest gap allowed between two planets on the orbit, measured
// as a fraction of the whole trip (0 = the entry point, 1 = the gate).
export const MINIMUM_ORBIT_GAP = 0.165;

// ----- THE GOAL -----

// Ronald's personal mark to beat, shown under the score.
export const TARGET_SCORE = 3040;
export const TARGET_LEVEL = 21;

// ----- PACE: HOW FAST THE ORBIT ROLLS -----

// A planet crosses the whole orbit in 9.5 seconds at level 1,
// quickening by a small 0.3-second step every level, down to a floor
// of 4.2 seconds. (An earlier version took 16 seconds — too slow.)
export function orbitCrossingTimeForLevel(level: number): number {
  return Math.max(4200, 9500 - (level - 1) * 300);
}

// New planets appear one at a time every 1.5 seconds at level 1,
// stepping down as levels rise, to a floor of 0.7 seconds.
export function spawnIntervalForLevel(level: number): number {
  return Math.max(700, 1500 - (level - 1) * 55);
}

// ----- THE SHAPES OF THE GAME'S DATA -----
//
// These "types" are descriptions of the data the game passes around.
// They don't do anything by themselves — they are labels that let the
// code (and the reader) know what each bundle of values holds.

// One planet sitting on the board. "id" is a unique number so the
// screen can tell two same-colored planets apart; "color" is the
// planet number from game/planetTypes.ts (or the gold Saturn's -1).
export type PlanetOnBoard = {
  id: number;
  color: number;
};

// Everything about one player's board.
export type PlayerBoard = {
  columns: PlanetOnBoard[][]; // each column stacks from the top (index 0) downward
  score: number;
  clearedGroups: number; // groups cleared so far — drives nothing but the records
  planetsPlaced: number; // planets placed so far
};

// One planet rolling along the orbit. "progress" is how far along the
// trip it is: 0 at the entry point, 1 at the gate. Planets keep their
// spacing, so they travel in a line.
export type PlanetOnOrbit = {
  uniqueId: number;
  color: number;
  progress: number;
};

// The three moments a game can be in: waiting to start, being played,
// and finished.
export type GamePhase = "ready" | "playing" | "over";

// The difficulty choices. Difficulty is orbit speed only — no
// opponent, no other change.
export type DifficultyChoice = "easy" | "normal" | "hard";

// What each difficulty means. "paceMultiplier" stretches or shrinks
// the orbit's timing: above 1 means MORE time before the gate
// (easier), below 1 means less (harder). Normal is the original pace.
export const DIFFICULTY_OPTIONS: Record<
  DifficultyChoice,
  { label: string; blurb: string; paceMultiplier: number }
> = {
  easy: { label: "Simple", blurb: "Slower orbit", paceMultiplier: 1.3 },
  normal: { label: "Normal", blurb: "Standard pace", paceMultiplier: 1 },
  hard: { label: "Genius", blurb: "Faster orbit", paceMultiplier: 0.78 },
};

// The whole game at one moment: which moment it is in, the board, and
// everything about the orbit line.
export type GameState = {
  phase: GamePhase;
  difficulty: DifficultyChoice; // orbit speed for this run
  playerBoard: PlayerBoard;
  upcomingColors: number[]; // planet colors, generated ahead as needed
  nextColorIndex: number; // next index of upcomingColors to roll onto the orbit
  orbitPlanets: PlanetOnOrbit[]; // the planets on the orbit, in no fixed order
  lastSpawnTime: number; // when the last planet rolled in (a clock reading)
  nextPlanetId: number; // the id the next new planet will get
};

// A little "+120" (or similar) that floats up over a column when
// points are scored there.
export type ScorePopup = {
  id: number;
  column: number;
  text: string;
};

// Dragging a planet off the orbit with finger, mouse, or pen (Pointer
// Events cover all three). Until it moves past a small threshold it
// is still just a tap that picks the planet.
export type PlanetDrag = {
  planetUniqueId: number;
  color: number;
  pointerId: number;
  startClientX: number;
  startClientY: number;
  clientX: number;
  clientY: number;
  columnUnderPointer: number | null; // column under the pointer, if over the grid
  hasMoved: boolean;
  wasPickedBeforeDrag: boolean;
};

// ----- LEVELS AND PLANET UNLOCKS -----

// How many different planet colors are in play at a level: the first
// four from level 1, then one more joins at levels 5, 7, 10 and 14.
export function numberOfPlanetColorsForLevel(level: number): number {
  return (
    4 +
    (level >= 5 ? 1 : 0) +
    (level >= 7 ? 1 : 0) +
    (level >= 10 ? 1 : 0) +
    (level >= 14 ? 1 : 0)
  );
}

// Your level comes straight from your score: one level per 150 points.
export function levelForScore(score: number): number {
  return 1 + Math.floor(score / 150);
}

// The level a whole game state is currently at.
export function currentLevelOf(gameState: GameState): number {
  return levelForScore(gameState.playerBoard.score);
}

// ----- MAKING BOARDS AND GAMES -----

// A fresh, empty board: five empty columns, no score.
export function createEmptyBoard(): PlayerBoard {
  return {
    columns: Array.from({ length: NUMBER_OF_COLUMNS }, () => []),
    score: 0,
    clearedGroups: 0,
    planetsPlaced: 0,
  };
}

// How tall the tallest column on a board is.
export function tallestColumnHeight(board: PlayerBoard): number {
  return Math.max(0, ...board.columns.map((column) => column.length));
}

// Somebody reached the gate. It throws him into any of the five lanes,
// full or not, so there is no way to steer it.
export const laneForGate = (): number => Math.floor(Math.random() * NUMBER_OF_COLUMNS);

// ----- ROLLING THE NEXT PLANET COLORS -----

// New planets lean toward colors already on the boards, so groups
// stay reachable. From level 5 there is also a small chance of the
// gold Saturn.
export function rollNextPlanetColor(boards: PlayerBoard[], level: number): number {
  const colorCount = numberOfPlanetColorsForLevel(level);
  if (level >= 5 && Math.random() < 0.05) {
    return GOLD_SATURN_COLOR; // gold Saturns join at level 5
  }
  if (Math.random() < 0.35) {
    const colorsAlreadyInPlay: number[] = [];
    for (const board of boards) {
      for (const column of board.columns) {
        for (const planet of column) {
          if (planet.color < colorCount) {
            colorsAlreadyInPlay.push(planet.color);
          }
        }
      }
    }
    const chosenColor =
      colorsAlreadyInPlay[Math.floor(Math.random() * colorsAlreadyInPlay.length)];
    if (chosenColor !== undefined) {
      return chosenColor;
    }
  }
  return Math.floor(Math.random() * colorCount);
}

// Make sure the list of upcoming colors is at least "minimumLength"
// long, rolling new colors onto the end as needed. If it is already
// long enough, it is handed back untouched.
export function ensureUpcomingColors(
  upcomingColors: number[],
  minimumLength: number,
  boards: PlayerBoard[],
  level: number,
): number[] {
  if (upcomingColors.length >= minimumLength) {
    return upcomingColors;
  }
  const extendedColors = [...upcomingColors];
  while (extendedColors.length < minimumLength) {
    extendedColors.push(rollNextPlanetColor(boards, level));
  }
  return extendedColors;
}

// ----- FINDING GROUPS THAT CLEAR -----

// One square of the board, named by its column and row.
type BoardCell = {
  column: number;
  row: number;
};

// Find every connected group (touching up/down/left/right, never
// diagonal) of 3 or more same-color planets. The gold Saturn never
// forms a group — it clears by blasting instead.
export function findMatchingGroups(columns: PlanetOnBoard[][]): BoardCell[][] {
  const visitedCells = new Set<string>();
  const groups: BoardCell[][] = [];
  for (let column = 0; column < NUMBER_OF_COLUMNS; column++) {
    const columnPlanets = columns[column] ?? [];
    for (let row = 0; row < columnPlanets.length; row++) {
      const cellKey = `${column},${row}`;
      if (visitedCells.has(cellKey)) {
        continue;
      }
      const color = columnPlanets[row]?.color;
      if (color === undefined || color === GOLD_SATURN_COLOR) {
        continue;
      }
      // Walk outward from this planet, collecting every touching
      // planet of the same color — a "flood fill".
      const group: BoardCell[] = [];
      const cellsToVisit: BoardCell[] = [{ column, row }];
      visitedCells.add(cellKey);
      while (cellsToVisit.length > 0) {
        const cell = cellsToVisit.pop();
        if (!cell) {
          break;
        }
        group.push(cell);
        const neighbors = [
          { column: cell.column + 1, row: cell.row },
          { column: cell.column - 1, row: cell.row },
          { column: cell.column, row: cell.row + 1 },
          { column: cell.column, row: cell.row - 1 },
        ];
        for (const neighbor of neighbors) {
          const neighborKey = `${neighbor.column},${neighbor.row}`;
          if (visitedCells.has(neighborKey)) {
            continue;
          }
          if (columns[neighbor.column]?.[neighbor.row]?.color !== color) {
            continue;
          }
          visitedCells.add(neighborKey);
          cellsToVisit.push(neighbor);
        }
      }
      if (group.length >= 3) {
        groups.push(group);
      }
    }
  }
  return groups;
}

// ----- PLACING A PLANET: THE HEART OF THE GAME -----

// What placing one planet did: the new board, how many points it
// earned, how many clear "waves" (chains) it set off, how many
// planets it cleared in total, and whether the board is now lost.
export type PlacementResult = {
  board: PlayerBoard;
  pointsEarned: number;
  chainCount: number;
  planetsCleared: number;
  boardLost: boolean;
};

// Place a planet at the bottom of a column's stack, then resolve
// clears: groups vanish, columns compact back up to the top, and new
// groups formed by the compaction clear again at a multiplied score.
// Returns nothing (null) if the column does not exist or is already
// too full to accept a planet.
export function placePlanetOnBoard(
  board: PlayerBoard,
  columnIndex: number,
  planet: PlanetOnBoard,
): PlacementResult | null {
  const targetColumn = board.columns[columnIndex];
  if (!targetColumn || targetColumn.length > NUMBER_OF_ROWS) {
    return null;
  }

  // Copy the columns, with the new planet added to the chosen one.
  // (The old board is never changed — a new board is built instead.)
  let columns = board.columns.map((column, index) =>
    index === columnIndex ? [...column, planet] : [...column],
  );

  let pointsEarned = 0;
  let planetsClearedByBlast = 0;

  // A gold Saturn clears the 8 planets around where it lands,
  // then it is gone itself.
  if (planet.color === GOLD_SATURN_COLOR) {
    const landingRow = (columns[columnIndex]?.length ?? 1) - 1;
    const cellsToRemove = new Set<string>([`${columnIndex},${landingRow}`]);
    for (let columnOffset = -1; columnOffset <= 1; columnOffset++) {
      for (let rowOffset = -1; rowOffset <= 1; rowOffset++) {
        if (columnOffset === 0 && rowOffset === 0) {
          continue;
        }
        if (columns[columnIndex + columnOffset]?.[landingRow + rowOffset]) {
          cellsToRemove.add(`${columnIndex + columnOffset},${landingRow + rowOffset}`);
          planetsClearedByBlast++;
        }
      }
    }
    pointsEarned += planetsClearedByBlast * 10;
    columns = columns.map((column, columnNumber) =>
      column.filter((_, row) => !cellsToRemove.has(`${columnNumber},${row}`)),
    );
  }

  // Clear waves: find groups, score them, remove them, and repeat —
  // the falling planets can form new groups, and each extra wave
  // multiplies that wave's score (wave 2 scores double, wave 3
  // triple, and so on).
  let chainCount = 0;
  let planetsCleared = planetsClearedByBlast;
  let clearedGroups = board.clearedGroups;
  for (;;) {
    const groups = findMatchingGroups(columns);
    if (groups.length === 0) {
      break;
    }
    chainCount++;
    let wavePoints = 0;
    const cellsToRemove = new Set<string>();
    for (const group of groups) {
      const groupSize = group.length;
      // 10 points per planet, plus a bonus that grows fast for
      // bigger groups; clearing 6 or more at once scores double.
      const groupPoints = groupSize * 10 + (groupSize - 3) * (groupSize - 3) * 10;
      wavePoints += groupSize >= 6 ? groupPoints * 2 : groupPoints;
      planetsCleared += groupSize;
      clearedGroups++;
      for (const cell of group) {
        cellsToRemove.add(`${cell.column},${cell.row}`);
      }
    }
    pointsEarned += wavePoints * chainCount;
    columns = columns.map((column, columnNumber) =>
      column.filter((_, row) => !cellsToRemove.has(`${columnNumber},${row}`)),
    );
  }

  const updatedBoard: PlayerBoard = {
    columns,
    score: board.score + pointsEarned,
    clearedGroups,
    planetsPlaced: board.planetsPlaced + 1,
  };
  return {
    board: updatedBoard,
    pointsEarned,
    chainCount,
    planetsCleared,
    boardLost: tallestColumnHeight(updatedBoard) > NUMBER_OF_ROWS,
  };
}

// ----- STARTING GAMES -----

// A brand-new game at level 1, with the first handful of planet
// colors already rolled.
export function createNewGame(difficulty: DifficultyChoice): GameState {
  const playerBoard = createEmptyBoard();
  const upcomingColors = ensureUpcomingColors(
    [],
    PLANETS_ON_ORBIT_AT_ONCE + 6,
    [playerBoard],
    1,
  );
  return {
    phase: "playing",
    difficulty,
    playerBoard,
    upcomingColors,
    nextColorIndex: 0, // planets roll in one at a time from upcomingColors[0]
    orbitPlanets: [],
    lastSpawnTime: 0,
    nextPlanetId: 1,
  };
}

// The game state behind the start screen, before anyone presses
// Play: an empty board, and a short preview line of planets sitting
// on the orbit so the screen doesn't look empty.
export const START_SCREEN_GAME: GameState = {
  phase: "ready",
  difficulty: "normal",
  playerBoard: createEmptyBoard(),
  upcomingColors: [0, 1, 2, 3, 0, 1],
  nextColorIndex: 0,
  orbitPlanets: [
    { uniqueId: -1, color: 3, progress: 0.78 },
    { uniqueId: -2, color: 1, progress: 0.5 },
    { uniqueId: -3, color: 0, progress: 0.22 },
  ],
  lastSpawnTime: 0,
  nextPlanetId: 1,
};
