// =====================================================================
// SOUND EFFECTS — short, soft retro space sounds
// =====================================================================
//
// Each sound is one small MP3 file in src/assets/sounds/.
//
// TO CHANGE A SOUND: replace its MP3 file and keep the same file name.
// TO CHANGE HOW LOUD THEY ALL ARE: change EFFECTS_VOLUME below.
//
// HOW IT WORKS: the player's first tap turns the sound on and loads all
// nine files. After that, playSoundEffect("pick") plays one right away.

import pickUpSound from "../assets/sounds/sound-pick-up.mp3";
import landSound from "../assets/sounds/sound-land.mp3";
import clearSound from "../assets/sounds/sound-clear.mp3";
import chainSound from "../assets/sounds/sound-chain.mp3";
import explosionSound from "../assets/sounds/sound-explosion.mp3";
import portalSound from "../assets/sounds/sound-portal.mp3";
import levelUpSound from "../assets/sounds/sound-level-up.mp3";
import newBestSound from "../assets/sounds/sound-new-best.mp3";
import gameOverSound from "../assets/sounds/sound-game-over.mp3";

// 1 is normal, 0.5 is half as loud, 0 is silent.
const EFFECTS_VOLUME = 1;

// Which file plays for each moment in the game.
const SOUND_FILES = {
  pick: pickUpSound, // you pick up a planet
  place: landSound, // a planet lands in a lane
  clear: clearSound, // a group of planets vanishes
  chain: chainSound, // one clear sets off another
  blast: explosionSound, // a gold Saturn explodes
  gate: portalSound, // the portal takes a planet
  level: levelUpSound, // you reach a new level
  win: newBestSound, // a run ends with a new best score
  lose: gameOverSound, // any other run ends
};

export type SoundEffectName = keyof typeof SOUND_FILES;

type SoundEngine = {
  context: AudioContext; // the browser's sound system
  effectsVolume: GainNode; // the volume knob for every effect
  loadedSounds: Map<SoundEffectName, AudioBuffer>; // ready to play
};

// Empty until the first tap. Browsers block sound before a tap.
let soundEngine: SoundEngine | null = null;

// Turn the sound on. The first call builds the engine and loads the
// files. Later calls just make sure it is awake. Gives back null if
// this browser cannot play sound.
export function unlockSoundEngine(): SoundEngine | null {
  if (!soundEngine) {
    try {
      soundEngine = buildSoundEngine();
      void loadAllSounds(soundEngine);
    } catch {
      return null;
    }
  }
  void soundEngine.context.resume().catch(() => {});
  return soundEngine;
}

// Wake the sound after an interruption, such as a phone call.
// The music player calls this.
export function resumeSoundEngineIfSuspended(): void {
  if (soundEngine && soundEngine.context.state !== "running") {
    void soundEngine.context.resume().catch(() => {});
  }
}

function buildSoundEngine(): SoundEngine {
  playEvenInSilentMode();

  // Older iPhones use a different name for the same tool.
  const olderBrowser = window as unknown as { webkitAudioContext: typeof AudioContext };
  const BrowserAudio = window.AudioContext ?? olderBrowser.webkitAudioContext;
  const context = new BrowserAudio();

  const effectsVolume = context.createGain();
  effectsVolume.gain.value = EFFECTS_VOLUME;
  effectsVolume.connect(context.destination);

  return { context, effectsVolume, loadedSounds: new Map() };
}

// iPhones mute this kind of sound in silent mode, even though the
// game's music still plays. This asks newer iPhones to treat the
// effects like music. Other browsers skip it.
function playEvenInSilentMode(): void {
  const browser = navigator as Navigator & { audioSession?: { type: string } };
  if (browser.audioSession) {
    browser.audioSession.type = "playback";
  }
}

// Load every sound file, so each one can play the moment it's needed.
async function loadAllSounds(engine: SoundEngine): Promise<void> {
  const names = Object.keys(SOUND_FILES) as SoundEffectName[];
  await Promise.all(names.map((name) => loadOneSound(engine, name)));
}

async function loadOneSound(engine: SoundEngine, name: SoundEffectName): Promise<void> {
  try {
    const response = await fetch(SOUND_FILES[name]);
    const fileContents = await response.arrayBuffer();
    const sound = await engine.context.decodeAudioData(fileContents);
    engine.loadedSounds.set(name, sound);
  } catch {
    // This file did not load. The game plays on without this sound.
  }
}

// Play one sound. Example: playSoundEffect("pick")
export function playSoundEffect(name: SoundEffectName): void {
  const engine = unlockSoundEngine();
  const sound = engine?.loadedSounds.get(name);
  if (!engine || !sound) {
    return; // sound is off, or this file is still loading
  }
  const player = engine.context.createBufferSource();
  player.buffer = sound;
  player.connect(engine.effectsVolume);
  player.start();
}
