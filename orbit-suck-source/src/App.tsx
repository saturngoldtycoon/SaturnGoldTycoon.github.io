// =====================================================================
// ORBIT SUCK — the main file
// =====================================================================
//
// Orbit Suck is Ronald's planet game for Saturn Gold Tycoon / SGT
// Ecosystems: planets roll along an orbit into a portal gate, you
// stack them in five lanes, matching groups of 3+ clear and chain,
// and the rare gold Saturn blasts the planets around it. Solo
// score-chase — your best score and best level are saved.
//
// ----- HOW THIS GAME IS PUT TOGETHER -----
//
// This file (App.tsx) is the conductor: it holds the game's current
// state, runs the orbit's animation loop, answers taps, drags and
// keys, and lays out the screen from the pieces below. Everything
// with a job of its own lives in its own file:
//
//   game/gameRules.ts        — the rules as pure logic: the board,
//                              placing planets, finding groups,
//                              scoring, chains, levels, difficulty.
//   game/planetTypes.ts      — the planets' names and colors.
//   game/proofFacts.ts       — the Mission Control proof facts.
//   game/orbitPath.ts        — the curve the planets ride, and the
//                              portal gate's swirling face.
//   game/soundEffects.ts     — every sound effect, synthesized live.
//   game/musicPlayer.ts      — Ronald's songs, kept playing.
//   game/musicTracks.ts      — the song list.
//   game/savedSettings.ts    — the choices remembered between visits.
//   components/PlanetArtwork.tsx — how each planet is drawn.
//   components/StarBackgrounds.tsx — the starfields and watermark.
//   components/TitleScreen.tsx   — the "Saturn Gold Tycoon presents"
//                              splash and the ring hero.
//   components/ScoreBoard.tsx    — level / score / best readouts.
//   components/GameBoard.tsx     — the five lanes and their planets.
//   components/OrbitTrack.tsx    — the orbit strip and the gate.
//   components/MissionControlStrip.tsx — the fact transmissions.
//   components/DifficultyPicker.tsx  — the difficulty planets.
//   components/GameOverScreen.tsx, SettingsScreen.tsx,
//   components/HelpScreen.tsx    — the three overlay panels.
//   components/icons.tsx         — the small button drawings.
//   theme.css                    — the colors, fonts and animations
//                              every screen shares.
//
// A note on vocabulary, for first-time readers:
//   A "component" is a function that returns a piece of screen.
//   "State" is a value the screen shows that can change — when it
//   changes, React (the screen library) redraws what uses it.
//   A "ref" is a note the code keeps for itself that does NOT cause
//   a redraw; the fast animation loop uses refs so it can move
//   planets sixty times a second without redrawing the screen.
//   "Props" are the inputs handed to a component, like arguments
//   handed to a function.

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent,
} from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { SafeAreaTopScrim } from "@hatch/space-sdk/client";
import { api } from "./api";

// ----- THE GAME'S OWN FILES -----
import {
  createNewGame,
  currentLevelOf,
  DIFFICULTY_OPTIONS,
  ensureUpcomingColors,
  levelForScore,
  MINIMUM_ORBIT_GAP,
  NUMBER_OF_COLUMNS,
  NUMBER_OF_ROWS,
  numberOfPlanetColorsForLevel,
  orbitCrossingTimeForLevel,
  placePlanetOnBoard,
  PLANETS_ON_ORBIT_AT_ONCE,
  spawnIntervalForLevel,
  START_SCREEN_GAME,
  type DifficultyChoice,
  type GameState,
  type PlanetDrag,
  type PlanetOnOrbit,
  type ScorePopup,
} from "./game/gameRules";
import { GOLD_SATURN_COLOR, PLANET_APPEARANCES } from "./game/planetTypes";
import { PROOF_FACTS } from "./game/proofFacts";
import { transformForOrbitPlanet } from "./game/orbitPath";
import {
  playSoundEffect,
  unlockSoundEngine,
  type SoundEffectName,
} from "./game/soundEffects";
import { useMusicPlayer } from "./game/musicPlayer";
import {
  loadOnOffSetting,
  loadSavedDifficulty,
  saveDifficultyChoice,
  saveOnOffSetting,
  SOUND_EFFECTS_SETTING_KEY,
} from "./game/savedSettings";

// ----- THE SCREEN PIECES -----
import { PlanetPicture, SharedPlanetGradients } from "./components/PlanetArtwork";
import { SpaceBackdrop } from "./components/StarBackgrounds";
import { TitleScreen } from "./components/TitleScreen";
import { ScoreBoard } from "./components/ScoreBoard";
import { GameBoard } from "./components/GameBoard";
import { OrbitTrack } from "./components/OrbitTrack";
import {
  MissionControlStrip,
  type MissionControlFact,
} from "./components/MissionControlStrip";
import { GameOverScreen } from "./components/GameOverScreen";
import { SettingsScreen } from "./components/SettingsScreen";
import { HelpScreen } from "./components/HelpScreen";
import { FullscreenIcon, GearIcon } from "./components/icons";

// ----- RONALD'S OWN BRAND FILES -----
import sgtAvatar from "./assets/brand/sgt-avatar.jpg";
import emoteAngry from "./assets/brand/emote-angry.png";
import emoteDizzy from "./assets/brand/emote-dizzy.png";
import emoteHype from "./assets/brand/emote-hype.png";

// ----- THE TYCOON'S REACTIONS -----

// The Tycoon reacts only on the big moments — a chain, the gold
// Saturn, a gate steal — so when he pops in, it pops.
type TycoonReaction = "hype" | "angry" | "dizzy";

const REACTION_EMOTE_IMAGES: Record<TycoonReaction, string> = {
  hype: emoteHype,
  angry: emoteAngry,
  dizzy: emoteDizzy,
};

// =====================================================================
// THE APP — the conductor
// =====================================================================

export function App() {
  // ----- SAVED SCORES (THE SERVER'S NOTEBOOK) -----

  // The best score, best level and games played, saved on the server
  // so they survive between visits and devices.
  const queryClient = useQueryClient();
  const savedStats = useQuery({ queryKey: ["stats"], queryFn: () => api.getStats({}) });

  // Sending a finished game's score to be saved. When it succeeds we
  // learn whether it set a new best, and refresh the saved numbers.
  const [isNewBestScore, setIsNewBestScore] = useState(false);
  const submitScore = useMutation({
    mutationFn: (result: { score: number; level: number; clears: number }) =>
      api.submitScore(result),
    onSuccess: (response) => {
      setIsNewBestScore(response.isNewBest);
      void queryClient.invalidateQueries({ queryKey: ["stats"] });
    },
    onError: () => {},
  });

  // ----- WHICH SCREEN IS SHOWING -----

  // The branded title screen comes first; one tap leaves it.
  const [titleScreenVisible, setTitleScreenVisible] = useState(true);
  const [helpVisible, setHelpVisible] = useState(false);
  const [settingsVisible, setSettingsVisible] = useState(false);

  // ----- THE GAME STATE -----

  // The whole game at this moment (see game/gameRules.ts for its
  // shape). Every change goes through updateGameState, which keeps
  // the ref below in step — the animation loop and the tap handlers
  // read the ref so they never act on a stale board.
  const [gameState, setGameState] = useState<GameState>(START_SCREEN_GAME);
  const gameStateRef = useRef(gameState);
  const updateGameState = useCallback((nextGameState: GameState) => {
    gameStateRef.current = nextGameState;
    setGameState(nextGameState);
  }, []);

  // Which planet on the orbit is picked (if any), by its unique id.
  const [pickedPlanetUniqueId, setPickedPlanetUniqueIdState] = useState<number | null>(null);
  const pickedPlanetIdRef = useRef<number | null>(null);
  const setPickedPlanetId = useCallback((planetUniqueId: number | null) => {
    pickedPlanetIdRef.current = planetUniqueId;
    setPickedPlanetUniqueIdState(planetUniqueId);
  }, []);

  // A drag in progress (finger, mouse or pen holding a planet).
  const [activeDrag, setActiveDragState] = useState<PlanetDrag | null>(null);
  const activeDragRef = useRef<PlanetDrag | null>(null);
  const setActiveDrag = useCallback((nextDrag: PlanetDrag | null) => {
    activeDragRef.current = nextDrag;
    setActiveDragState(nextDrag);
  }, []);

  // The column the mouse is hovering over (for the ghost preview).
  const [hoveredColumn, setHoveredColumn] = useState<number | null>(null);

  // ----- SMALL PIECES OF SCREEN STATE -----

  const [scorePopups, setScorePopups] = useState<ScorePopup[]>([]);
  const [centerBanner, setCenterBanner] = useState<string | null>(null);
  const [shakingColumn, setShakingColumn] = useState<number | null>(null);
  const [justPlacedPlanetId, setJustPlacedPlanetId] = useState<number | null>(null);
  // Whole seconds until the front planet reaches the gate. Updated
  // by the animation loop only when the whole second changes, so the
  // countdown never forces a redraw mid-roll.
  const [secondsUntilGate, setSecondsUntilGate] = useState<number | null>(null);
  const nextPopupIdRef = useRef(1);
  const scoreSubmittedRef = useRef(false);
  const previousLevelRef = useRef(1);
  // Set for a moment after a tap/drop is handled on pointer-up, so
  // the click event that follows it doesn't immediately unpick or
  // re-pick the planet.
  const ignoreNextClickRef = useRef(false);

  // ----- THE TYCOON'S REACTION POP-UP -----

  const [tycoonReaction, setTycoonReaction] = useState<{
    kind: TycoonReaction;
    id: number;
  } | null>(null);
  const reactionTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const showTycoonReaction = useCallback((kind: TycoonReaction) => {
    if (reactionTimeoutRef.current) {
      clearTimeout(reactionTimeoutRef.current);
    }
    setTycoonReaction({ kind, id: Date.now() });
    reactionTimeoutRef.current = setTimeout(() => setTycoonReaction(null), 1500);
  }, []);

  // ----- MISSION CONTROL FACTS -----
  //
  // A random proof fact pops in on game moments — a planet entering
  // the portal, a clear or chain, a level-up, a gold Saturn — each
  // with its own chance, so they feel random rather than constant.
  // The Mission Control pup delivers them as transmissions in the
  // reserved strip at the bottom of the screen. Ronald asked for
  // them rarer but longer: the chances at the call sites are roughly
  // half what they were in the first version, and each one stays
  // about twice as long (~13 seconds; the .fact-pop animation in
  // theme.css matches the timeout). One at a time; it fades on its
  // own.

  const [currentFact, setCurrentFact] = useState<MissionControlFact | null>(null);
  const factTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const lastFactIndexRef = useRef(-1);
  const showFactWithChance = useCallback((chance: number) => {
    if (Math.random() > chance) {
      return;
    }
    let factIndex = Math.floor(Math.random() * PROOF_FACTS.length);
    if (PROOF_FACTS.length > 1 && factIndex === lastFactIndexRef.current) {
      factIndex = (factIndex + 1) % PROOF_FACTS.length;
    }
    lastFactIndexRef.current = factIndex;
    const fact = PROOF_FACTS[factIndex];
    if (!fact) {
      return;
    }
    if (factTimeoutRef.current) {
      clearTimeout(factTimeoutRef.current);
    }
    setCurrentFact({ tag: fact.tag, text: fact.text, id: Date.now() });
    factTimeoutRef.current = setTimeout(() => setCurrentFact(null), 13000);
  }, []);
  const clearCurrentFact = useCallback(() => {
    if (factTimeoutRef.current) {
      clearTimeout(factTimeoutRef.current);
    }
    setCurrentFact(null);
  }, []);

  // ----- SETTINGS: DIFFICULTY AND SOUND EFFECTS -----
  // (The music settings live in game/musicPlayer.ts.)

  const [difficulty, setDifficulty] = useState<DifficultyChoice>(() => loadSavedDifficulty());
  const chooseDifficulty = useCallback((nextDifficulty: DifficultyChoice) => {
    setDifficulty(nextDifficulty);
    saveDifficultyChoice(nextDifficulty);
  }, []);

  const [soundEffectsOn, setSoundEffectsOn] = useState<boolean>(() =>
    loadOnOffSetting(SOUND_EFFECTS_SETTING_KEY),
  );
  const soundEffectsOnRef = useRef(soundEffectsOn);
  soundEffectsOnRef.current = soundEffectsOn;

  // Play a sound effect, but only if effects are switched on.
  const playSoundEffectIfEnabled = useCallback((name: SoundEffectName) => {
    if (!soundEffectsOnRef.current) {
      return;
    }
    playSoundEffect(name);
  }, []);

  const toggleSoundEffects = useCallback(() => {
    const nextSoundEffectsOn = !soundEffectsOnRef.current;
    soundEffectsOnRef.current = nextSoundEffectsOn;
    setSoundEffectsOn(nextSoundEffectsOn);
    saveOnOffSetting(SOUND_EFFECTS_SETTING_KEY, nextSoundEffectsOn);
    // A confirming blip when switching effects back on.
    if (nextSoundEffectsOn) {
      setTimeout(() => playSoundEffectIfEnabled("pick"), 0);
    }
  }, [playSoundEffectIfEnabled]);

  // ----- MUSIC -----
  // The whole music player — the song, its watchdog, the toggles —
  // lives in game/musicPlayer.ts. This is the handle to it.
  const music = useMusicPlayer();

  // ----- THE PAGE ICON -----

  // The SGT initials as the page icon — an avatar slot, wherever the
  // browser shows one.
  useEffect(() => {
    const linkElement =
      document.querySelector<HTMLLinkElement>('link[rel="icon"]') ??
      document.head.appendChild(document.createElement("link"));
    linkElement.rel = "icon";
    linkElement.type = "image/jpeg";
    linkElement.href = sgtAvatar;
  }, []);

  // ----- FULLSCREEN -----

  const [fullscreenSupported] = useState(() => {
    if (typeof document === "undefined") {
      return false;
    }
    const documentWithWebkit = document as Document & { webkitFullscreenEnabled?: boolean };
    return Boolean(documentWithWebkit.fullscreenEnabled || documentWithWebkit.webkitFullscreenEnabled);
  });
  const [isFullscreen, setIsFullscreen] = useState(false);

  const toggleFullscreen = useCallback(() => {
    try {
      const documentWithWebkit = document as Document & {
        webkitFullscreenElement?: Element | null;
        webkitExitFullscreen?: () => void;
      };
      const rootElement = document.documentElement as HTMLElement & {
        webkitRequestFullscreen?: () => void;
      };
      if (documentWithWebkit.fullscreenElement || documentWithWebkit.webkitFullscreenElement) {
        if (documentWithWebkit.exitFullscreen) {
          void documentWithWebkit.exitFullscreen().catch(() => {});
        } else {
          documentWithWebkit.webkitExitFullscreen?.();
        }
      } else if (rootElement.requestFullscreen) {
        void rootElement.requestFullscreen().catch(() => {});
      } else {
        rootElement.webkitRequestFullscreen?.();
      }
    } catch {
      // Fullscreen unavailable in this frame; the button simply does nothing.
    }
  }, []);

  useEffect(() => {
    const onFullscreenChange = () => {
      const documentWithWebkit = document as Document & {
        webkitFullscreenElement?: Element | null;
      };
      setIsFullscreen(
        Boolean(documentWithWebkit.fullscreenElement || documentWithWebkit.webkitFullscreenElement),
      );
    };
    document.addEventListener("fullscreenchange", onFullscreenChange);
    document.addEventListener("webkitfullscreenchange", onFullscreenChange);
    return () => {
      document.removeEventListener("fullscreenchange", onFullscreenChange);
      document.removeEventListener("webkitfullscreenchange", onFullscreenChange);
    };
  }, []);

  // ----- SMOOTH-MOTION PLUMBING -----
  //
  // The orbit rolls on requestAnimationFrame (the browser's "draw
  // the next frame now" callback) and writes each planet's position
  // straight to its element. React state only changes when the
  // line's membership changes (spawn / place / gate), never per
  // frame — an earlier version re-rendered the whole board on a
  // timer with a CSS transition, and that was the stutter Ronald
  // felt. These refs are the loop's address book: the stage element,
  // its measured width, and every planet's element by id.

  const boardElementRef = useRef<HTMLDivElement | null>(null);
  const orbitStageElementRef = useRef<HTMLDivElement | null>(null);
  const orbitStageWidthRef = useRef(0);
  const [orbitStageWidth, setOrbitStageWidth] = useState(0);
  const orbitPlanetElementsRef = useRef(new Map<number, HTMLElement>());
  const dragGhostElementRef = useRef<HTMLDivElement | null>(null);

  // Place every orbit planet from its logical progress: transform
  // only, in pixels, exactly on the drawn curve to the gate's
  // centre. Called by the animation loop and whenever the stage
  // resizes.
  const positionOrbitPlanets = useCallback(() => {
    const stageWidth = orbitStageWidthRef.current;
    if (stageWidth <= 0) {
      return;
    }
    for (const planet of gameStateRef.current.orbitPlanets) {
      const element = orbitPlanetElementsRef.current.get(planet.uniqueId);
      if (!element) {
        continue;
      }
      element.style.transform = transformForOrbitPlanet(
        planet.progress,
        stageWidth,
        pickedPlanetIdRef.current === planet.uniqueId,
      );
    }
  }, []);

  // Measure the orbit stage, now and whenever it changes size.
  useEffect(() => {
    const stageElement = orbitStageElementRef.current;
    if (!stageElement) {
      return;
    }
    const measureStage = () => {
      const width = stageElement.clientWidth;
      orbitStageWidthRef.current = width;
      setOrbitStageWidth((previousWidth) =>
        Math.abs(previousWidth - width) > 0.5 ? width : previousWidth,
      );
      positionOrbitPlanets();
    };
    measureStage();
    const resizeObserver = new ResizeObserver(measureStage);
    resizeObserver.observe(stageElement);
    return () => resizeObserver.disconnect();
  }, [positionOrbitPlanets]);

  // After any render that adds/removes/picks a planet, snap the
  // positions from the logical progress before paint, so nothing
  // flashes at a stale spot.
  useEffect(() => {
    positionOrbitPlanets();
  });

  // ----- SCORE POPUPS -----

  const addScorePopup = useCallback((columnIndex: number, text: string) => {
    const popupId = nextPopupIdRef.current++;
    setScorePopups((currentPopups) => [...currentPopups, { id: popupId, column: columnIndex, text }]);
    setTimeout(() => {
      setScorePopups((currentPopups) => currentPopups.filter((popup) => popup.id !== popupId));
    }, 1100);
  }, []);

  // ----- STARTING, RESTARTING, GOING HOME -----

  const startGame = useCallback(() => {
    scoreSubmittedRef.current = false;
    previousLevelRef.current = 1;
    setIsNewBestScore(false);
    setJustPlacedPlanetId(null);
    setScorePopups([]);
    setCenterBanner(null);
    setTycoonReaction(null);
    clearCurrentFact();
    setHelpVisible(false);
    setPickedPlanetId(null);
    setActiveDrag(null);
    setHoveredColumn(null);
    setSettingsVisible(false);
    unlockSoundEngine();
    music.startMusic();
    updateGameState(createNewGame(difficulty));
  }, [updateGameState, setPickedPlanetId, setActiveDrag, music, difficulty, clearCurrentFact]);

  // Home: quit back to the start screen without recording the game.
  const goHome = useCallback(() => {
    scoreSubmittedRef.current = true;
    previousLevelRef.current = 1;
    setPickedPlanetId(null);
    setActiveDrag(null);
    setSettingsVisible(false);
    setHelpVisible(false);
    setScorePopups([]);
    setCenterBanner(null);
    setTycoonReaction(null);
    clearCurrentFact();
    updateGameState(START_SCREEN_GAME);
  }, [updateGameState, setPickedPlanetId, setActiveDrag, clearCurrentFact]);

  // Leaving the title screen: that tap is the user gesture the
  // browser requires before any audio may start.
  const enterGameFromTitleScreen = useCallback(() => {
    setTitleScreenVisible(false);
    unlockSoundEngine();
    music.startMusic();
  }, [music]);

  // ----- PLACING PLANETS -----

  // Place one specific orbit planet into a column. Shared by your
  // taps and drags and by the gate auto-placing the front planet.
  // Returns true if it placed.
  const placeOrbitPlanetInColumn = useCallback(
    (orbitPlanet: PlanetOnOrbit, columnIndex: number, wasAutoPlaced: boolean): boolean => {
      const currentGame = gameStateRef.current;
      if (currentGame.phase !== "playing") {
        return false;
      }
      const targetColumn = currentGame.playerBoard.columns[columnIndex];
      if (!targetColumn) {
        return false;
      }
      if (targetColumn.length > NUMBER_OF_ROWS) {
        // Too full to accept it: shake the column and refuse.
        setShakingColumn(columnIndex);
        setTimeout(() => setShakingColumn(null), 240);
        return false;
      }
      const placement = placePlanetOnBoard(currentGame.playerBoard, columnIndex, {
        id: currentGame.nextPlanetId,
        color: orbitPlanet.color,
      });
      if (!placement) {
        return false;
      }
      const upcomingColors = ensureUpcomingColors(
        currentGame.upcomingColors,
        currentGame.nextColorIndex + PLANETS_ON_ORBIT_AT_ONCE + 4,
        [placement.board],
        levelForScore(placement.board.score),
      );
      setJustPlacedPlanetId(currentGame.nextPlanetId);
      setTimeout(() => setJustPlacedPlanetId(null), 500);
      if (pickedPlanetIdRef.current === orbitPlanet.uniqueId) {
        setPickedPlanetId(null);
      }
      // The orbit never stops for a pick or a drag, so this planet
      // may have reached the gate mid-drag and auto-placed: end that
      // drag.
      if (activeDragRef.current?.planetUniqueId === orbitPlanet.uniqueId) {
        setActiveDrag(null);
      }
      updateGameState({
        ...currentGame,
        playerBoard: placement.board,
        upcomingColors,
        orbitPlanets: currentGame.orbitPlanets.filter(
          (planet) => planet.uniqueId !== orbitPlanet.uniqueId,
        ),
        nextPlanetId: currentGame.nextPlanetId + 1,
        phase: placement.boardLost ? "over" : "playing",
      });

      // The sound for what just happened.
      if (orbitPlanet.color === GOLD_SATURN_COLOR) {
        playSoundEffectIfEnabled("blast");
      } else if (placement.chainCount > 1) {
        playSoundEffectIfEnabled("chain");
      } else if (placement.pointsEarned > 0) {
        playSoundEffectIfEnabled("clear");
      } else {
        playSoundEffectIfEnabled(wasAutoPlaced ? "gate" : "place");
      }

      if (wasAutoPlaced) {
        // No label floating over the board for a gate placement —
        // just the points, when there are any.
        if (placement.pointsEarned > 0) {
          addScorePopup(columnIndex, `+${placement.pointsEarned}`);
        } else {
          // The gate got one past you with nothing to show — dizzy Tycoon.
          showTycoonReaction("dizzy");
        }
        // A planet slipped through the portal — sometimes a fact follows it.
        showFactWithChance(0.18);
      } else if (placement.pointsEarned > 0) {
        if (
          orbitPlanet.color === GOLD_SATURN_COLOR ||
          placement.chainCount > 1 ||
          placement.pointsEarned >= 60
        ) {
          showTycoonReaction("hype");
        }
        addScorePopup(
          columnIndex,
          placement.chainCount > 1
            ? `+${placement.pointsEarned} chain x${placement.chainCount}!`
            : `+${placement.pointsEarned}`,
        );
        navigator.vibrate?.(30);
        // Clears earn facts too — the gold Saturn and chains most often.
        showFactWithChance(
          orbitPlanet.color === GOLD_SATURN_COLOR
            ? 0.45
            : placement.chainCount > 1
              ? 0.35
              : 0.2,
        );
      }
      return true;
    },
    [
      addScorePopup,
      updateGameState,
      setPickedPlanetId,
      setActiveDrag,
      playSoundEffectIfEnabled,
      showTycoonReaction,
      showFactWithChance,
    ],
  );

  // Tap a column: launches your picked planet there — or the front
  // planet if you haven't picked one. Any planet, any column.
  const placePickedPlanetInColumn = useCallback(
    (columnIndex: number) => {
      const currentGame = gameStateRef.current;
      if (currentGame.phase !== "playing" || helpVisible || settingsVisible) {
        return;
      }
      const planetsFrontFirst = [...currentGame.orbitPlanets].sort(
        (planetA, planetB) => planetB.progress - planetA.progress,
      );
      const planetToPlace =
        planetsFrontFirst.find((planet) => planet.uniqueId === pickedPlanetIdRef.current) ??
        planetsFrontFirst[0];
      if (!planetToPlace) {
        return;
      }
      placeOrbitPlanetInColumn(planetToPlace, columnIndex, false);
    },
    [helpVisible, settingsVisible, placeOrbitPlanetInColumn],
  );

  // Pick a planet on the orbit (or unpick it if it was picked).
  const pickOrbitPlanet = useCallback(
    (planetUniqueId: number) => {
      if (gameStateRef.current.phase !== "playing") {
        return;
      }
      playSoundEffectIfEnabled("pick");
      setPickedPlanetId(pickedPlanetIdRef.current === planetUniqueId ? null : planetUniqueId);
    },
    [setPickedPlanetId, playSoundEffectIfEnabled],
  );

  // A click on an orbit planet. Pointer taps and drops are handled
  // on pointer-up (below); this click path is for keyboard
  // (Enter/Space) only, and ignores the click that follows a
  // pointer-up we already handled.
  const handleOrbitPlanetClick = useCallback(
    (planet: PlanetOnOrbit) => {
      if (ignoreNextClickRef.current) {
        return;
      }
      pickOrbitPlanet(planet.uniqueId);
    },
    [pickOrbitPlanet],
  );

  // ----- DRAGGING PLANETS -----

  // Which column is under a point, with a little slack above and
  // below the grid so a drop near the edge still counts.
  const columnIndexAtPoint = useCallback((clientX: number, clientY: number): number | null => {
    const boardRectangle = boardElementRef.current?.getBoundingClientRect();
    if (!boardRectangle) {
      return null;
    }
    if (clientX < boardRectangle.left || clientX > boardRectangle.right) {
      return null;
    }
    if (clientY < boardRectangle.top - 36 || clientY > boardRectangle.bottom + 48) {
      return null;
    }
    const columnIndex = Math.floor(
      ((clientX - boardRectangle.left) / boardRectangle.width) * NUMBER_OF_COLUMNS,
    );
    return Math.min(NUMBER_OF_COLUMNS - 1, Math.max(0, columnIndex));
  }, []);

  const onOrbitPlanetPointerDown = useCallback(
    (event: ReactPointerEvent<HTMLButtonElement>, planet: PlanetOnOrbit) => {
      if (gameStateRef.current.phase !== "playing" || helpVisible || settingsVisible) {
        return;
      }
      if (event.pointerType === "mouse" && event.button !== 0) {
        return;
      }
      event.preventDefault();
      try {
        event.currentTarget.setPointerCapture(event.pointerId);
      } catch {
        // Capture is a nicety; move/up still land on the planet mostly.
      }
      setActiveDrag({
        planetUniqueId: planet.uniqueId,
        color: planet.color,
        pointerId: event.pointerId,
        startClientX: event.clientX,
        startClientY: event.clientY,
        clientX: event.clientX,
        clientY: event.clientY,
        columnUnderPointer: null,
        hasMoved: false,
        wasPickedBeforeDrag: pickedPlanetIdRef.current === planet.uniqueId,
      });
      setPickedPlanetId(planet.uniqueId);
    },
    [setPickedPlanetId, setActiveDrag, helpVisible, settingsVisible],
  );

  const onOrbitPlanetPointerMove = useCallback(
    (event: ReactPointerEvent<HTMLButtonElement>) => {
      const currentDrag = activeDragRef.current;
      if (!currentDrag || currentDrag.pointerId !== event.pointerId) {
        return;
      }
      const hasMoved =
        currentDrag.hasMoved ||
        Math.hypot(
          event.clientX - currentDrag.startClientX,
          event.clientY - currentDrag.startClientY,
        ) > 9;
      const columnUnderPointer = hasMoved
        ? columnIndexAtPoint(event.clientX, event.clientY)
        : null;
      // The dragged planet follows the finger by direct transform;
      // React state only changes when the drop column or moved flag
      // changes, so dragging never re-renders the board per move.
      if (dragGhostElementRef.current) {
        dragGhostElementRef.current.style.transform =
          `translate3d(${event.clientX}px, ${event.clientY}px, 0) translate(-50%, -72%)`;
      }
      if (hasMoved !== currentDrag.hasMoved || columnUnderPointer !== currentDrag.columnUnderPointer) {
        setActiveDrag({
          ...currentDrag,
          clientX: event.clientX,
          clientY: event.clientY,
          hasMoved,
          columnUnderPointer,
        });
      } else {
        activeDragRef.current = {
          ...currentDrag,
          clientX: event.clientX,
          clientY: event.clientY,
          hasMoved,
          columnUnderPointer,
        };
      }
    },
    [columnIndexAtPoint, setActiveDrag],
  );

  const onOrbitPlanetPointerUp = useCallback(
    (event: ReactPointerEvent<HTMLButtonElement>) => {
      const currentDrag = activeDragRef.current;
      if (!currentDrag || currentDrag.pointerId !== event.pointerId) {
        return;
      }
      setActiveDrag(null);
      // The tap/drop is handled here; swallow the click that follows
      // so it doesn't immediately unpick or re-pick the planet.
      ignoreNextClickRef.current = true;
      setTimeout(() => {
        ignoreNextClickRef.current = false;
      }, 400);
      if (!currentDrag.hasMoved) {
        // A plain tap: pick it, or unpick it if it was already picked.
        playSoundEffectIfEnabled("pick");
        setPickedPlanetId(currentDrag.wasPickedBeforeDrag ? null : currentDrag.planetUniqueId);
        return;
      }
      const columnIndex = columnIndexAtPoint(event.clientX, event.clientY);
      if (columnIndex === null) {
        return; // dropped off the grid: stays picked
      }
      const planet = gameStateRef.current.orbitPlanets.find(
        (candidate) => candidate.uniqueId === currentDrag.planetUniqueId,
      );
      if (planet) {
        placeOrbitPlanetInColumn(planet, columnIndex, false);
      }
    },
    [columnIndexAtPoint, placeOrbitPlanetInColumn, playSoundEffectIfEnabled, setPickedPlanetId, setActiveDrag],
  );

  const onOrbitPlanetPointerCancel = useCallback(
    (event: ReactPointerEvent<HTMLButtonElement>) => {
      if (activeDragRef.current?.pointerId === event.pointerId) {
        setActiveDrag(null);
      }
    },
    [setActiveDrag],
  );

  // ----- THE ORBIT LOOP -----
  //
  // Planets roll left to right in a line toward the gate, new ones
  // appear one at a time at the left when there's room, and the
  // front planet auto-places into the roomiest column at the gate.
  // The orbit NEVER stops for a selection: a picked or dragged
  // planet keeps rolling with the rest, and if it reaches the gate
  // it auto-places (placeOrbitPlanetInColumn clears the pick/drag).
  //
  // Motion runs on requestAnimationFrame, synced to the display, and
  // writes transforms directly to the planet elements. Logical
  // progress lives in the game state and is mutated in place; React
  // re-renders only when the line changes membership. The time step
  // is clamped to 50ms so a dropped frame slows the roll for an
  // instant instead of teleporting a planet forward to catch up —
  // that jump was the visible skip.

  useEffect(() => {
    if (gameState.phase !== "playing" || helpVisible || settingsVisible) {
      return;
    }
    let animationFrame = 0;
    let lastFrameTime = performance.now();
    const runOrbitFrame = (now: number) => {
      const elapsedMilliseconds = Math.min(50, Math.max(0, now - lastFrameTime));
      lastFrameTime = now;
      const currentGame = gameStateRef.current;
      if (currentGame.phase !== "playing") {
        return;
      }
      const level = currentLevelOf(currentGame);
      const crossingTime =
        orbitCrossingTimeForLevel(level) * DIFFICULTY_OPTIONS[currentGame.difficulty].paceMultiplier;
      const progressStep = elapsedMilliseconds / crossingTime;

      // Roll forward in place, keeping the line's spacing. Picked
      // and dragged planets roll too — selecting one never freezes
      // the orbit.
      const planetsFrontFirst = [...currentGame.orbitPlanets].sort(
        (planetA, planetB) => planetB.progress - planetA.progress,
      );
      let progressOfPlanetAhead = Infinity;
      for (const planet of planetsFrontFirst) {
        planet.progress = Math.min(
          planet.progress + progressStep,
          progressOfPlanetAhead - MINIMUM_ORBIT_GAP,
        );
        progressOfPlanetAhead = planet.progress;
      }
      const frontPlanet = planetsFrontFirst[0];
      if (frontPlanet) {
        const seconds = Math.ceil(Math.max(0, (1 - frontPlanet.progress) * crossingTime) / 1000);
        setSecondsUntilGate((previousSeconds) => (previousSeconds === seconds ? previousSeconds : seconds));
      } else {
        setSecondsUntilGate((previousSeconds) => (previousSeconds === null ? previousSeconds : null));
      }

      // Gate: the front planet reached the end — auto-place it, even
      // if it's the one picked or being dragged.
      if (frontPlanet && frontPlanet.progress >= 1) {
        let roomiestColumnIndex = 0;
        let smallestColumnHeight = Infinity;
        currentGame.playerBoard.columns.forEach((column, columnIndex) => {
          if (column.length < smallestColumnHeight) {
            smallestColumnHeight = column.length;
            roomiestColumnIndex = columnIndex;
          }
        });
        placeOrbitPlanetInColumn(frontPlanet, roomiestColumnIndex, true);
        animationFrame = requestAnimationFrame(runOrbitFrame);
        return;
      }

      // Spawn: one at a time at the left edge, when the entry is clear.
      const entryIsClear = currentGame.orbitPlanets.every(
        (planet) => planet.progress >= MINIMUM_ORBIT_GAP,
      );
      if (
        currentGame.orbitPlanets.length < PLANETS_ON_ORBIT_AT_ONCE &&
        entryIsClear &&
        now - currentGame.lastSpawnTime >=
          spawnIntervalForLevel(level) * DIFFICULTY_OPTIONS[currentGame.difficulty].paceMultiplier
      ) {
        const upcomingColors = ensureUpcomingColors(
          currentGame.upcomingColors,
          currentGame.nextColorIndex + PLANETS_ON_ORBIT_AT_ONCE + 4,
          [currentGame.playerBoard],
          level,
        );
        const nextColor = upcomingColors[currentGame.nextColorIndex];
        if (nextColor !== undefined) {
          updateGameState({
            ...currentGame,
            orbitPlanets: [
              ...currentGame.orbitPlanets,
              { uniqueId: currentGame.nextPlanetId, color: nextColor, progress: 0 },
            ],
            nextColorIndex: currentGame.nextColorIndex + 1,
            upcomingColors,
            nextPlanetId: currentGame.nextPlanetId + 1,
            lastSpawnTime: now,
          });
        }
      }

      positionOrbitPlanets();
      animationFrame = requestAnimationFrame(runOrbitFrame);
    };
    animationFrame = requestAnimationFrame(runOrbitFrame);
    return () => cancelAnimationFrame(animationFrame);
  }, [gameState.phase, helpVisible, settingsVisible, updateGameState, placeOrbitPlanetInColumn, positionOrbitPlanets]);

  // ----- NUMBERS THE SCREEN SHOWS -----

  const currentLevel = levelForScore(gameState.playerBoard.score);
  const savedBestScore = savedStats.data?.bestScore ?? 0;
  const savedBestLevel = savedStats.data?.bestLevel ?? 0;

  // Your orbit: planets in a line, front (nearest the gate) first.
  // You may pick any of them; with nothing picked, a column tap
  // launches the front one.
  const orbitPlanetsFrontFirst = [...gameState.orbitPlanets].sort(
    (planetA, planetB) => planetB.progress - planetA.progress,
  );
  const frontPlanet = orbitPlanetsFrontFirst[0] ?? null;
  const pickedPlanet =
    orbitPlanetsFrontFirst.find((planet) => planet.uniqueId === pickedPlanetUniqueId) ?? null;
  const activePlanet = pickedPlanet ?? frontPlanet;

  // ----- RECORDING THE RESULT -----

  // Record the result once when the game ends.
  useEffect(() => {
    if (gameState.phase === "over" && !scoreSubmittedRef.current) {
      scoreSubmittedRef.current = true;
      submitScore.mutate({
        score: gameState.playerBoard.score,
        level: currentLevel,
        clears: gameState.playerBoard.clearedGroups,
      });
      playSoundEffectIfEnabled("win");
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [gameState.phase]);

  // ----- LEVEL-UP BANNER -----

  useEffect(() => {
    if (gameState.phase === "playing" && currentLevel > previousLevelRef.current) {
      const aNewPlanetJoined =
        numberOfPlanetColorsForLevel(currentLevel) >
        numberOfPlanetColorsForLevel(previousLevelRef.current);
      const newPlanetName =
        PLANET_APPEARANCES[numberOfPlanetColorsForLevel(currentLevel) - 1]?.name ?? "";
      setCenterBanner(
        currentLevel === 5
          ? "Level 5 — Pluto and gold Saturns join!"
          : aNewPlanetJoined
            ? `Level ${currentLevel} — ${newPlanetName} joins the orbit!`
            : `Level ${currentLevel}`,
      );
      playSoundEffectIfEnabled("level");
      setTimeout(() => setCenterBanner(null), 1450);
      // A new level often brings a fact with it.
      showFactWithChance(0.4);
    }
    previousLevelRef.current = currentLevel;
  }, [currentLevel, gameState.phase, playSoundEffectIfEnabled, showFactWithChance]);

  // ----- KEYBOARD -----
  //
  // Keys 1–5 place into columns; arrow keys / A,D cycle your pick
  // along the orbit; Esc clears the pick.

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      const numberKey = Number(event.key);
      if (numberKey >= 1 && numberKey <= NUMBER_OF_COLUMNS) {
        placePickedPlanetInColumn(numberKey - 1);
        return;
      }
      const currentGame = gameStateRef.current;
      if (currentGame.phase !== "playing") {
        return;
      }
      if (event.key === "Escape") {
        setPickedPlanetId(null);
        return;
      }
      const direction =
        event.key === "ArrowRight" || event.key === "d" || event.key === "D"
          ? 1
          : event.key === "ArrowLeft" || event.key === "a" || event.key === "A"
            ? -1
            : 0;
      if (direction !== 0 && currentGame.orbitPlanets.length > 0) {
        // Cycle in display order: leftmost planet to rightmost.
        const displayOrder = [...currentGame.orbitPlanets].sort(
          (planetA, planetB) => planetA.progress - planetB.progress,
        );
        const pickedIndex = displayOrder.findIndex(
          (planet) => planet.uniqueId === pickedPlanetIdRef.current,
        );
        const nextPlanet =
          displayOrder[
            (pickedIndex + direction + displayOrder.length) % displayOrder.length
          ] ?? displayOrder[0];
        if (nextPlanet) {
          setPickedPlanetId(nextPlanet.uniqueId);
        }
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [placePickedPlanetInColumn, setPickedPlanetId]);

  // Would the active planet clear a group if it landed in this
  // column? The board uses this to light the lane's beam gold.
  // (It runs the real placement on a copy and looks at the points.)
  const columnWouldClearWithActivePlanet = (columnIndex: number): boolean => {
    if (!activePlanet || gameState.phase !== "playing") {
      return false;
    }
    const placement = placePlanetOnBoard(gameState.playerBoard, columnIndex, {
      id: -1,
      color: activePlanet.color,
    });
    return placement !== null && placement.pointsEarned > 0;
  };

  // =====================================================================
  // THE SCREEN
  // =====================================================================
  //
  // Top to bottom: the header, the scoreboard, the board, the orbit,
  // the controls, and the Mission Control strip — then the overlays
  // (title screen, game over, settings, help) floating above it all.

  return (
    <div
      // svh, not dvh: the small-viewport height doesn't change when a
      // phone browser's chrome collapses mid-drag, so the board never
      // resizes under the player's finger.
      className="relative flex h-svh-safe flex-col overflow-hidden bg-[#02040d] text-[var(--text)]"
    >
      <SharedPlanetGradients />
      <SpaceBackdrop />
      <SafeAreaTopScrim backgroundColor="var(--bg)" />
      <main className="relative z-10 mx-auto flex min-h-0 w-full max-w-4xl flex-1 flex-col px-2 pb-safe sm:px-4">
        {/* ----- HEADER -----
            Floating in space: small SGT avatar, the game's name in
            its display type with a gold accent, glass round buttons */}
        <div className="flex h-14 shrink-0 items-center gap-3 pt-3">
          {fullscreenSupported && (
            <button
              type="button"
              onClick={toggleFullscreen}
              aria-label={isFullscreen ? "Exit fullscreen" : "Enter fullscreen"}
              aria-pressed={isFullscreen}
              className="space-dial flex h-10 w-10 shrink-0 items-center justify-center"
            >
              <FullscreenIcon isFullscreen={isFullscreen} />
            </button>
          )}
          <img
            src={sgtAvatar}
            alt=""
            aria-hidden="true"
            className="h-10 w-10 shrink-0 rounded-full object-cover ring-2 ring-[#e9c558]/80"
          />
          <div className="min-w-0 flex-1 text-center">
            <h1 aria-label="Orbit Suck" className="font-display gold-text truncate text-[21px] leading-tight [filter:drop-shadow(0_2px_10px_rgba(0,0,0,0.8))]">
              Orbit&nbsp;Suck
            </h1>
            <p className="truncate text-[10px] font-black tracking-[0.34em] whitespace-nowrap text-[#9fb6dd] uppercase">
              SGT Ecosystems
            </p>
          </div>
          <button
            type="button"
            onClick={() => setSettingsVisible(true)}
            aria-label="Settings"
            className="space-dial flex h-10 w-10 shrink-0 items-center justify-center"
          >
            <GearIcon />
          </button>
        </div>

        {/* ----- SCOREBOARD ----- */}
        <ScoreBoard
          score={gameState.playerBoard.score}
          currentLevel={currentLevel}
          bestScore={savedBestScore}
          bestLevel={savedBestLevel}
        />

        {/* ----- THE BOARD ----- */}
        <GameBoard
          columns={gameState.playerBoard.columns}
          phase={gameState.phase}
          centerBanner={centerBanner}
          scorePopups={scorePopups}
          justPlacedPlanetId={justPlacedPlanetId}
          shakingColumn={shakingColumn}
          activeDrag={activeDrag}
          activePlanet={activePlanet}
          hoveredColumn={hoveredColumn}
          columnWouldClear={columnWouldClearWithActivePlanet}
          onColumnPressed={placePickedPlanetInColumn}
          onColumnHoverChange={setHoveredColumn}
          boardElementRef={boardElementRef}
          difficulty={difficulty}
          onDifficultyChange={chooseDifficulty}
        />

        {/* ----- THE ORBIT ----- */}
        <OrbitTrack
          phase={gameState.phase}
          orbitPlanetsFrontFirst={orbitPlanetsFrontFirst}
          frontPlanet={frontPlanet}
          pickedPlanet={pickedPlanet}
          pickedPlanetUniqueId={pickedPlanetUniqueId}
          secondsUntilGate={secondsUntilGate}
          activeDrag={activeDrag}
          orbitStageWidth={orbitStageWidth}
          orbitStageElementRef={orbitStageElementRef}
          orbitPlanetElementsRef={orbitPlanetElementsRef}
          onPlanetClick={handleOrbitPlanetClick}
          onPlanetPointerDown={onOrbitPlanetPointerDown}
          onPlanetPointerMove={onOrbitPlanetPointerMove}
          onPlanetPointerUp={onOrbitPlanetPointerUp}
          onPlanetPointerCancel={onOrbitPlanetPointerCancel}
        />

        {/* ----- CONTROLS ----- */}
        <section aria-label="Game controls" className="flex h-20 shrink-0 gap-2 py-3">
          {gameState.phase === "playing" ? (
            <button
              type="button"
              onClick={() => startGame()}
              aria-label="Restart game"
              className="space-ghost h-14 flex-1 rounded-full px-3 text-[15px] font-black tracking-[0.22em] whitespace-nowrap uppercase sm:text-base"
            >
              ↻ Restart
            </button>
          ) : gameState.phase === "ready" ? (
            <button
              type="button"
              onClick={() => startGame()}
              aria-label="Play Orbit Suck"
              className="space-primary font-display h-14 flex-[2] rounded-full px-3 text-[22px] whitespace-nowrap"
            >
              Play
            </button>
          ) : (
            <div className="flex-1" />
          )}
          <button
            type="button"
            onClick={() => setHelpVisible(true)}
            aria-label="How to play"
            className="space-ghost h-14 shrink-0 rounded-full px-5 text-[15px] font-black tracking-[0.22em] whitespace-nowrap uppercase sm:text-base"
          >
            ? Help
          </button>
        </section>

        {/* ----- MISSION CONTROL STRIP ----- */}
        <MissionControlStrip
          currentFact={currentFact}
          isPlaying={gameState.phase === "playing"}
        />
      </main>

      {/* The Tycoon pops in on the big moments only. Its offset
          clears the controls AND the Mission Control strip below
          them, keeping it at the board's lower-right corner where
          it has always sat. */}
      {tycoonReaction && gameState.phase === "playing" && (
        <img
          key={tycoonReaction.id}
          src={REACTION_EMOTE_IMAGES[tycoonReaction.kind]}
          alt=""
          aria-hidden="true"
          className="emote-pop pointer-events-none fixed right-2 bottom-[276px] z-20 w-16 sm:right-5 sm:w-20"
        />
      )}

      {/* ----- TITLE SCREEN ----- */}
      {titleScreenVisible && <TitleScreen onEnterGame={enterGameFromTitleScreen} />}

      {/* The planet being dragged, following finger/mouse/pen */}
      {activeDrag?.hasMoved && (
        <div
          ref={dragGhostElementRef}
          aria-hidden="true"
          // Exactly the orbit planet's size — no scale jump on pickup.
          // Follows the finger by transform, written directly on move.
          className={`orbit-planet pointer-events-none fixed top-0 left-0 z-50 h-[60px] ${
            activeDrag.color === GOLD_SATURN_COLOR ? "w-[86px]" : "w-[72px]"
          }`}
          style={{
            transform: `translate3d(${activeDrag.clientX}px, ${activeDrag.clientY}px, 0) translate(-50%, -72%)`,
          }}
        >
          <PlanetPicture color={activeDrag.color} />
        </div>
      )}

      {/* ----- GAME OVER ----- */}
      {gameState.phase === "over" && (
        <GameOverScreen
          score={gameState.playerBoard.score}
          currentLevel={currentLevel}
          clearedGroups={gameState.playerBoard.clearedGroups}
          isNewBestScore={isNewBestScore}
          difficulty={difficulty}
          onDifficultyChange={chooseDifficulty}
          onPlayAgain={() => startGame()}
        />
      )}

      {/* ----- SETTINGS ----- */}
      {settingsVisible && (
        <SettingsScreen
          musicOn={music.musicOn}
          onToggleMusic={music.toggleMusic}
          musicTrack={music.musicTrack}
          onChooseMusicTrack={music.chooseMusicTrack}
          soundEffectsOn={soundEffectsOn}
          onToggleSoundEffects={toggleSoundEffects}
          onGoHome={goHome}
          onClose={() => setSettingsVisible(false)}
        />
      )}

      {/* ----- HELP ----- */}
      {helpVisible && <HelpScreen onClose={() => setHelpVisible(false)} />}
    </div>
  );
}
