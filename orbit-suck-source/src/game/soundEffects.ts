// =====================================================================
// SOUND EFFECTS — every blip and whoosh, made from scratch
// =====================================================================
//
// The sound effects are not recordings. They are synthesized — built
// live by the browser's audio system (the "Web Audio API") out of
// simple tones and filtered noise, the moment each one is needed.
// This file is the whole sound kitchen:
//
//   unlockSoundEngine()  — builds the audio setup the first time it
//                          is called, and wakes it up after the
//                          browser puts it to sleep.
//   playTone()           — one voice of an effect: a tone with a
//                          pitch, a length and a volume shape.
//   playFilteredNoise()  — a breath of noise (whooshes, rumble).
//   playSoundEffect()    — the menu: pick a named moment ("pick",
//                          "clear", "blast"...) and this plays the
//                          little recipe written for it.
//
// The sound design (Ronald, 2026-12-29): mysterious and spacey.
// Every effect is slow, low and distant — sonar pings that ring into
// an echo, soft shimmering minor-key pads that swell instead of
// striking, airy whooshes, deep rumble. Nothing chirps, nothing
// sparkles bright. A shared echo and reverb stretch every tail off
// into the dark.

// The names of every sound effect the game can ask for.
export type SoundEffectName =
  | "pick"
  | "place"
  | "clear"
  | "chain"
  | "blast"
  | "gate"
  | "level"
  | "win"
  | "lose";

// The built audio setup: the audio context (the browser's sound
// engine) and the volume control every effect flows through.
type SoundEngine = {
  context: AudioContext;
  effectsVolume: GainNode;
};

// The one shared engine. It starts as "nothing" and is built on
// first use, because browsers refuse to start audio before the
// player has tapped something.
let sharedSoundEngine: SoundEngine | null = null;

// Build the audio setup if it doesn't exist yet, wake it if the
// browser suspended it, and hand it back. Returns nothing (null) if
// this browser simply can't do audio.
export function unlockSoundEngine(): SoundEngine | null {
  if (sharedSoundEngine) {
    void sharedSoundEngine.context.resume().catch(() => {});
    return sharedSoundEngine;
  }
  try {
    const AudioContextConstructor =
      window.AudioContext ??
      (window as unknown as { webkitAudioContext?: typeof AudioContext })
        .webkitAudioContext;
    if (!AudioContextConstructor) {
      return null;
    }
    const context = new AudioContextConstructor();
    const effectsVolume = context.createGain();
    effectsVolume.gain.value = 0.6;
    // A gentle compressor glues the layered effects together and
    // keeps stacked notes from clipping on a phone speaker.
    const compressor = context.createDynamicsCompressor();
    compressor.threshold.value = -18;
    compressor.knee.value = 20;
    compressor.ratio.value = 8;
    compressor.attack.value = 0.003;
    compressor.release.value = 0.24;
    effectsVolume.connect(compressor);
    compressor.connect(context.destination);
    // Mysterious, spacey tails: every effect also feeds a feedback
    // echo and a generated-impulse reverb, so pings and pads ring
    // off into the dark instead of stopping dead. Both returns are
    // quiet and dark-filtered — distance, not sparkle.
    const echo = context.createDelay(1);
    echo.delayTime.value = 0.42;
    const echoFeedback = context.createGain();
    echoFeedback.gain.value = 0.34;
    const echoDarken = context.createBiquadFilter();
    echoDarken.type = "lowpass";
    echoDarken.frequency.value = 1400;
    const echoWet = context.createGain();
    echoWet.gain.value = 0.22;
    effectsVolume.connect(echo);
    echo.connect(echoDarken);
    echoDarken.connect(echoFeedback);
    echoFeedback.connect(echo);
    echoDarken.connect(echoWet);
    echoWet.connect(compressor);
    const reverb = context.createConvolver();
    const reverbLength = Math.floor(context.sampleRate * 2.8);
    const impulse = context.createBuffer(2, reverbLength, context.sampleRate);
    for (let channel = 0; channel < 2; channel++) {
      const channelData = impulse.getChannelData(channel);
      for (let i = 0; i < reverbLength; i++) {
        channelData[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / reverbLength, 2.6);
      }
    }
    reverb.buffer = impulse;
    const reverbWet = context.createGain();
    reverbWet.gain.value = 0.3;
    effectsVolume.connect(reverb);
    reverb.connect(reverbWet);
    reverbWet.connect(compressor);
    sharedSoundEngine = { context, effectsVolume };
    return sharedSoundEngine;
  } catch {
    return null;
  }
}

// If the browser suspended the sound engine (a phone call, a lock
// screen), wake it back up. The music player calls this from its
// watchdog, since the same interruption usually hits both.
export function resumeSoundEngineIfSuspended(): void {
  if (sharedSoundEngine?.context.state === "suspended") {
    void sharedSoundEngine.context.resume().catch(() => {});
  }
}

// One voice of an effect: an oscillator (a tone maker) with a pitch
// envelope and a slow swell in — no sharp attacks, deep space has no
// clicks — plus an optional faint octave-up partial, kept low so it
// reads as a distant shimmer rather than a bright sparkle. The echo
// and reverb sends give every voice its long tail.
function playTone(
  engine: SoundEngine,
  frequency: number,
  options: {
    waveShape?: OscillatorType;
    duration?: number;
    delay?: number;
    volume?: number;
    slideDownTo?: number;
    partialVolume?: number;
    attackTime?: number;
  } = {},
): void {
  const { context } = engine;
  const startTime = context.currentTime + (options.delay ?? 0);
  const duration = options.duration ?? 0.25;
  const peakVolume = options.volume ?? 0.12;
  const attackTime = Math.min(options.attackTime ?? 0.09, duration * 0.45);
  const playOneVoice = (pitchMultiplier: number, voiceVolume: number) => {
    const oscillator = context.createOscillator();
    const voiceGain = context.createGain();
    oscillator.type = options.waveShape ?? "sine";
    oscillator.frequency.setValueAtTime(frequency * pitchMultiplier, startTime);
    if (options.slideDownTo) {
      oscillator.frequency.exponentialRampToValueAtTime(
        options.slideDownTo * pitchMultiplier,
        startTime + duration,
      );
    }
    voiceGain.gain.setValueAtTime(0, startTime);
    voiceGain.gain.linearRampToValueAtTime(voiceVolume, startTime + attackTime);
    voiceGain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);
    oscillator.connect(voiceGain);
    voiceGain.connect(engine.effectsVolume);
    oscillator.start(startTime);
    oscillator.stop(startTime + duration + 0.05);
  };
  playOneVoice(1, peakVolume);
  if (options.partialVolume) {
    playOneVoice(2, peakVolume * options.partialVolume);
  }
}

// Filtered noise: the air inside the effects — a slow-breathing
// whoosh into the portal, the haze under a pad, the deep rumble body
// of the blast. Attacks swell in slowly, never a snap.
function playFilteredNoise(
  engine: SoundEngine,
  options: {
    duration?: number;
    delay?: number;
    volume?: number;
    filterType?: BiquadFilterType;
    frequencyFrom?: number;
    frequencyTo?: number;
    attackTime?: number;
  } = {},
): void {
  const { context } = engine;
  const startTime = context.currentTime + (options.delay ?? 0);
  const duration = options.duration ?? 0.2;
  const buffer = context.createBuffer(
    1,
    Math.max(1, Math.floor(context.sampleRate * duration)),
    context.sampleRate,
  );
  const bufferData = buffer.getChannelData(0);
  for (let i = 0; i < bufferData.length; i++) {
    bufferData[i] = Math.random() * 2 - 1;
  }
  const noiseSource = context.createBufferSource();
  noiseSource.buffer = buffer;
  const filter = context.createBiquadFilter();
  filter.type = options.filterType ?? "bandpass";
  filter.Q.value = 1.1;
  filter.frequency.setValueAtTime(options.frequencyFrom ?? 1200, startTime);
  if (options.frequencyTo) {
    filter.frequency.exponentialRampToValueAtTime(options.frequencyTo, startTime + duration);
  }
  const noiseGain = context.createGain();
  noiseGain.gain.setValueAtTime(0, startTime);
  noiseGain.gain.linearRampToValueAtTime(
    options.volume ?? 0.1,
    startTime + Math.min(options.attackTime ?? 0.14, duration * 0.45),
  );
  noiseGain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);
  noiseSource.connect(filter);
  filter.connect(noiseGain);
  noiseGain.connect(engine.effectsVolume);
  noiseSource.start(startTime);
}

// Play the sound effect written for one named game moment. The
// recipes are the game's original sound design, note for note.
export function playSoundEffect(name: SoundEffectName): void {
  const engine = unlockSoundEngine();
  if (!engine) {
    return;
  }
  switch (name) {
    case "pick":
      // A distant sonar ping as the planet lifts, with a fainter
      // answer a fifth below, both ringing off into the dark.
      playTone(engine, 523.25, { duration: 1.3, volume: 0.065, attackTime: 0.015, partialVolume: 0.12 });
      playTone(engine, 349.23, { duration: 1.5, volume: 0.04, delay: 0.09, attackTime: 0.02, partialVolume: 0.1 });
      break;
    case "place":
      // A soft gravity settle: a deep tone sinking as it lands,
      // under a slow breath of low air, and one faint ping above.
      playTone(engine, 98, { waveShape: "triangle", duration: 0.9, volume: 0.15, slideDownTo: 61.74, attackTime: 0.05 });
      playFilteredNoise(engine, { duration: 0.7, volume: 0.045, filterType: "lowpass", frequencyFrom: 620, frequencyTo: 190, attackTime: 0.12 });
      playTone(engine, 783.99, { duration: 0.9, volume: 0.018, delay: 0.05, attackTime: 0.03, partialVolume: 0.1 });
      break;
    case "gate":
      // Drawn into the portal: a long airy whoosh rising then
      // falling away, a deep tone sinking beneath it, and a lone
      // ping swallowed at the end.
      playFilteredNoise(engine, { duration: 1.15, volume: 0.075, frequencyFrom: 240, frequencyTo: 980, attackTime: 0.4 });
      playFilteredNoise(engine, { duration: 0.9, volume: 0.05, delay: 0.45, frequencyFrom: 980, frequencyTo: 260, attackTime: 0.3 });
      playTone(engine, 196, { duration: 1.1, volume: 0.055, slideDownTo: 92.5, attackTime: 0.25, partialVolume: 0.12 });
      playTone(engine, 659.25, { duration: 1.2, delay: 0.55, volume: 0.03, attackTime: 0.02, partialVolume: 0.1 });
      break;
    case "clear":
      // A shimmering D-minor pad: notes bloom one by one, low
      // and slow, and hang in the reverb — no bells, no sparkle.
      [293.66, 349.23, 440, 523.25].forEach((frequency, noteIndex) =>
        playTone(engine, frequency, { duration: 1.9, volume: 0.052, delay: noteIndex * 0.16, attackTime: 0.3, partialVolume: 0.14 }),
      );
      playFilteredNoise(engine, { duration: 1.6, volume: 0.016, filterType: "lowpass", frequencyFrom: 900, frequencyTo: 500, attackTime: 0.5 });
      break;
    case "chain":
      // The clear's pad, opening wider: the same slow bloom
      // reaching two notes further into the dark.
      [293.66, 349.23, 440, 523.25, 587.33, 698.46].forEach((frequency, noteIndex) =>
        playTone(engine, frequency, { duration: 2.2, volume: 0.052, delay: noteIndex * 0.13, attackTime: 0.28, partialVolume: 0.14 }),
      );
      playTone(engine, 146.83, { waveShape: "triangle", duration: 2.2, volume: 0.04, attackTime: 0.35 });
      playFilteredNoise(engine, { duration: 1.9, volume: 0.018, filterType: "lowpass", frequencyFrom: 1000, frequencyTo: 520, attackTime: 0.55 });
      break;
    case "blast":
      // A deep-space detonation: sub rumble swelling up and
      // rolling away into the void, no crack, no snap — and a
      // single low ping lost somewhere inside it.
      playTone(engine, 68, { duration: 1.7, volume: 0.26, slideDownTo: 30, attackTime: 0.07 });
      playFilteredNoise(engine, { duration: 1.5, volume: 0.17, filterType: "lowpass", frequencyFrom: 760, frequencyTo: 110, attackTime: 0.1 });
      playTone(engine, 220, { duration: 1.4, volume: 0.028, delay: 0.18, attackTime: 0.04, partialVolume: 0.1 });
      break;
    case "level":
      // A slow A-minor swell rising through the dark, landing on
      // a chord that simply hangs there, breathing.
      [220, 261.63, 329.63, 392].forEach((frequency, noteIndex) =>
        playTone(engine, frequency, { waveShape: "triangle", duration: 1.6, volume: 0.075, delay: noteIndex * 0.19, attackTime: 0.3, partialVolume: 0.16 }),
      );
      [220, 261.63, 329.63].forEach((frequency) =>
        playTone(engine, frequency, { duration: 2.1, delay: 0.8, volume: 0.038, attackTime: 0.45, partialVolume: 0.12 }),
      );
      playFilteredNoise(engine, { duration: 1.8, delay: 0.2, volume: 0.014, filterType: "lowpass", frequencyFrom: 800, frequencyTo: 460, attackTime: 0.6 });
      break;
    case "win":
      // The level swell, opened all the way: a wide F-major-9
      // pad blooming note by note over a deep root, left ringing
      // in the echo with air moving through it.
      [174.61, 220, 261.63, 329.63, 392].forEach((frequency, noteIndex) =>
        playTone(engine, frequency, { waveShape: "triangle", duration: 2.4, volume: 0.07, delay: noteIndex * 0.22, attackTime: 0.38, partialVolume: 0.15 }),
      );
      [174.61, 261.63, 329.63, 392].forEach((frequency) =>
        playTone(engine, frequency, { duration: 2.9, delay: 1.05, volume: 0.04, attackTime: 0.55, partialVolume: 0.12 }),
      );
      playTone(engine, 87.31, { duration: 3, volume: 0.06, attackTime: 0.5 });
      playFilteredNoise(engine, { duration: 2.4, delay: 0.9, volume: 0.016, filterType: "lowpass", frequencyFrom: 950, frequencyTo: 540, attackTime: 0.8 });
      break;
    case "lose":
      // A slow descent into the deep: three tones sinking one
      // after another, settling on a low drone that fades out
      // rather than ending.
      [196, 164.81, 130.81].forEach((frequency, noteIndex) =>
        playTone(engine, frequency, { waveShape: "triangle", duration: 1.7, volume: 0.085, delay: noteIndex * 0.34, attackTime: 0.22, partialVolume: 0.1 }),
      );
      playTone(engine, 65.41, { duration: 2.4, delay: 0.7, volume: 0.075, attackTime: 0.4 });
      playFilteredNoise(engine, { duration: 2, volume: 0.02, filterType: "lowpass", frequencyFrom: 520, frequencyTo: 160, attackTime: 0.5 });
      break;
  }
}
