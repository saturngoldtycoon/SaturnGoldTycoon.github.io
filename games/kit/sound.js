// =====================================================================
// SOUND — every sound is made here, from scratch. No files.
// =====================================================================
import { between } from "./numbers.js";

let audio = null,
  loud = null;
export const sound = {
  isQuiet: false, // true while a game plays by itself on its start page

  start() {
    if (audio) return void audio.resume();
    try {
      audio = new (window.AudioContext || window.webkitAudioContext)();
      loud = audio.createGain();
      loud.gain.value = 0.5;
      loud.connect(audio.destination);
      void audio.resume();
    } catch {
      audio = null;
    }
  },
  // A note that slides from one pitch to another.
  tone(from, to, seconds, volume = 0.2, type = "triangle", wait = 0) {
    if (!audio || sound.isQuiet) return;
    const note = audio.createOscillator(),
      knob = audio.createGain(),
      t = audio.currentTime + wait;
    note.type = type;
    note.frequency.setValueAtTime(from, t);
    note.frequency.exponentialRampToValueAtTime(to, t + seconds);
    knob.gain.setValueAtTime(0.0001, t);
    knob.gain.exponentialRampToValueAtTime(volume, t + 0.01);
    knob.gain.exponentialRampToValueAtTime(0.0001, t + seconds);
    note.connect(knob).connect(loud);
    note.start(t);
    note.stop(t + seconds + 0.05);
  },
  // Air: wind, rocks, clapping.
  hiss(pitch, seconds, volume = 0.2, wait = 0) {
    if (!audio || sound.isQuiet) return;
    const many = Math.ceil(audio.sampleRate * seconds),
      noise = audio.createBuffer(1, many, audio.sampleRate),
      data = noise.getChannelData(0);
    for (let i = 0; i < many; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / many) ** 2;
    const source = audio.createBufferSource(),
      tube = audio.createBiquadFilter(),
      knob = audio.createGain();
    source.buffer = noise;
    tube.type = "bandpass";
    tube.frequency.value = pitch;
    knob.gain.value = volume;
    source.connect(tube).connect(knob).connect(loud);
    source.start(audio.currentTime + wait);
  },
  good() {
    [523, 659, 784].forEach((pitch, i) => sound.tone(pitch, pitch, 0.25, 0.14, "triangle", i * 0.07));
  },
  bad() {
    sound.tone(220, 110, 0.4, 0.2, "sawtooth");
    sound.hiss(300, 0.25, 0.3);
  },
  tap() {
    sound.tone(700, 560, 0.06, 0.12);
  },
  win() {
    [392, 523, 659, 784, 1047].forEach((pitch, i) =>
      sound.tone(pitch, pitch, 0.5, 0.14, "triangle", i * 0.12),
    );
  },
  clap(people = 40, seconds = 2) {
    for (let i = 0; i < people; i++)
      sound.hiss(between(900, 2300), 0.05, between(0.05, 0.16), Math.random() ** 0.7 * seconds);
  },
};
