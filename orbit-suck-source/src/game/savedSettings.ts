// =====================================================================
// SAVED SETTINGS — the choices the game remembers between visits
// =====================================================================
//
// The game remembers a few choices in the browser's "local storage" —
// a small notebook each website gets on the visitor's device. The
// choices are: music on or off, sound effects on or off, which song,
// and which difficulty. They are ON unless turned off, and the
// difficulty is Normal unless changed.
//
// Every read and write is wrapped in a "try / catch": if storage is
// unavailable (a private window, a locked-down browser), the game
// shrugs and the choice simply holds for this visit instead of
// crashing anything.

import type { DifficultyChoice } from "./gameRules";
import type { MusicTrackId } from "./musicTracks";

// The notebook keys. These exact words are what past versions of the
// game saved under, so they must not change — changing one would
// forget everyone's saved choices.
export const MUSIC_SETTING_KEY = "sgt-planet-music";
export const SOUND_EFFECTS_SETTING_KEY = "sgt-planet-sfx";
const MUSIC_TRACK_SETTING_KEY = "sgt-planet-track";
const DIFFICULTY_SETTING_KEY = "sgt-planet-difficulty";

// ----- ON / OFF SETTINGS (MUSIC, SOUND EFFECTS) -----

// Read an on/off setting: on, unless the notebook says "off".
export function loadOnOffSetting(settingKey: string): boolean {
  try {
    return window.localStorage.getItem(settingKey) !== "off";
  } catch {
    return true;
  }
}

// Write an on/off setting.
export function saveOnOffSetting(settingKey: string, isOn: boolean): void {
  try {
    window.localStorage.setItem(settingKey, isOn ? "on" : "off");
  } catch {
    // Storage unavailable; the choice still holds for this session.
  }
}

// ----- THE MUSIC TRACK CHOICE -----

// Which song was chosen last time: the theme only if it was picked,
// otherwise "Bombs Over Saturn".
export function loadSavedMusicTrack(): MusicTrackId {
  try {
    return window.localStorage.getItem(MUSIC_TRACK_SETTING_KEY) === "theme"
      ? "theme"
      : "bombs";
  } catch {
    return "bombs";
  }
}

// Remember the chosen song.
export function saveMusicTrackChoice(track: MusicTrackId): void {
  try {
    window.localStorage.setItem(MUSIC_TRACK_SETTING_KEY, track);
  } catch {
    // Storage unavailable; the choice still holds for this session.
  }
}

// ----- THE DIFFICULTY CHOICE -----

// Which difficulty was chosen last time: the saved one if it is a
// real choice, otherwise Normal.
export function loadSavedDifficulty(): DifficultyChoice {
  try {
    const saved = window.localStorage.getItem(DIFFICULTY_SETTING_KEY)?.toLowerCase();
    if (saved === "easy" || saved === "normal" || saved === "hard") {
      return saved;
    }
  } catch {
    // Storage unavailable; Normal it is.
  }
  return "normal";
}

// Remember the chosen difficulty.
export function saveDifficultyChoice(difficulty: DifficultyChoice): void {
  try {
    window.localStorage.setItem(DIFFICULTY_SETTING_KEY, difficulty);
  } catch {
    // Storage unavailable; the choice still holds for this session.
  }
}
