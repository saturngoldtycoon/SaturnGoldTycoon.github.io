// =====================================================================
// SOUND — the music, and noises built live by the browser
// =====================================================================
// The songs, and when each one plays, are in music.js.
import { createMusic } from "./music.js";

export function createSound() {
  let audio = null, master = null, humTone = null, humVolume = null, echo = null;
  const music = createMusic();

  const sound = {};
  sound.start = () => {
    if (audio) return;
    if (navigator.audioSession) navigator.audioSession.type = "playback"; // play even in silent mode
    audio = new (window.AudioContext || window.webkitAudioContext)();
    void audio.resume();
    master = audio.createGain(); master.gain.value = 0.8; master.connect(audio.destination);
    // A big, wet, empty room.
    echo = audio.createConvolver();
    const seconds = 3.2, samples = audio.createBuffer(2, audio.sampleRate * seconds, audio.sampleRate);
    for (const side of [0, 1]) { const data = samples.getChannelData(side); for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / data.length) ** 3.2; }
    echo.buffer = samples;
    const echoVolume = audio.createGain(); echoVolume.gain.value = 0.3; echo.connect(echoVolume); echoVolume.connect(master);
    // The buzz of the lights, always there.
    for (const [pitch, volume] of [[120, 0.010], [240, 0.005], [58, 0.03]]) { const tone = audio.createOscillator(), v = audio.createGain(); tone.frequency.value = pitch; tone.type = pitch > 100 ? "sawtooth" : "sine"; v.gain.value = volume; const soft = filter("lowpass", 700); tone.connect(soft); soft.connect(v); v.connect(master); tone.start(); }
    // The Ring's hum.
    humTone = audio.createOscillator(); humTone.type = "triangle"; humTone.frequency.value = 82; humVolume = audio.createGain(); humVolume.gain.value = 0; humTone.connect(humVolume); humVolume.connect(master); humVolume.connect(echo); humTone.start();
    music.start(audio);
    drip();
  };
  document.addEventListener("visibilitychange", () => { if (!audio) return; if (document.hidden) { music.rest(); void audio.suspend(); } else { void audio.resume(); music.wake(); } });

  function filter(type, pitch, sharp = 1) { const f = audio.createBiquadFilter(); f.type = type; f.frequency.value = pitch; f.Q.value = sharp; return f; }
  function fade(volume, seconds, attack = 0.005, wait = 0) {
    const v = audio.createGain(), t = audio.currentTime + wait;
    v.gain.setValueAtTime(0.0001, t); v.gain.exponentialRampToValueAtTime(volume, t + attack); v.gain.exponentialRampToValueAtTime(0.0001, t + seconds);
    v.connect(master); v.connect(echo); return v;
  }
  function tone(from, to, seconds, volume, type = "sine", attack = 0.005, wait = 0) {
    if (!audio) return;
    const o = audio.createOscillator(), t = audio.currentTime + wait;
    o.type = type; o.frequency.setValueAtTime(from, t); o.frequency.exponentialRampToValueAtTime(to, t + seconds);
    o.connect(fade(volume, seconds, attack, wait)); o.start(t); o.stop(t + seconds + 0.05);
  }
  function hiss(pitch, seconds, volume, sharp = 1, attack = 0.005, wait = 0, endPitch = pitch) {
    if (!audio) return;
    const size = Math.ceil(audio.sampleRate * seconds), buffer = audio.createBuffer(1, size, audio.sampleRate), data = buffer.getChannelData(0);
    for (let i = 0; i < size; i++) data[i] = Math.random() * 2 - 1;
    const s = audio.createBufferSource(); s.buffer = buffer;
    const f = filter("bandpass", pitch, sharp), t = audio.currentTime + wait;
    f.frequency.setValueAtTime(pitch, t); f.frequency.exponentialRampToValueAtTime(endPitch, t + seconds);
    s.connect(f); f.connect(fade(volume, seconds, attack, wait)); s.start(t);
  }
  function drip() { if (audio && !document.hidden) { const p = 900 + Math.random() * 900; tone(p, p * 1.7, 0.07, 0.03); } setTimeout(drip, 1500 + Math.random() * 5200); }

  sound.step = (isWet) => { if (isWet) hiss(900 + Math.random() * 500, 0.2, 0.09, 0.8, 0.01, 0, 400); hiss(170 + Math.random() * 60, 0.13, 0.3, 1.2); };
  sound.clink = (isReal) => { if (isReal) { tone(1240, 1225, 0.7, 0.05); tone(2790, 2770, 0.4, 0.02); tone(190, 120, 0.12, 0.2); } else { tone(310, 260, 0.22, 0.14, "triangle"); tone(860, 840, 0.12, 0.03); } }; // hollow gold sounds hollow
  sound.thud = () => { tone(150, 60, 0.22, 0.4); hiss(500, 0.09, 0.12); tone(1180, 1170, 0.4, 0.02); };
  sound.woodUp = () => { hiss(700, 0.1, 0.14, 1.2, 0.01, 0, 380); tone(210, 260, 0.1, 0.08, "triangle"); };
  sound.woodDown = () => { tone(140, 78, 0.16, 0.34); hiss(420, 0.1, 0.24, 0.9); };
  sound.lampOn = () => { hiss(1800, 0.05, 0.3, 1, 0.002); tone(110, 118, 1.6, 0.10, "sawtooth", 0.4, 0.05); tone(480, 700, 1.2, 0.02, "sine", 0.6, 0.1); };
  // Slow clapping from the seats. A few hands, then many.
  sound.applause = () => { for (let i = 0; i < 110; i++) { const when = 0.4 + (Math.random() ** 0.6) * 5.2; hiss(900 + Math.random() * 1500, 0.045, 0.02 + Math.random() * 0.05, 1.3, 0.002, when); } };
  sound.tick = () => { tone(1900, 1500, 0.03, 0.05, "triangle"); hiss(2400, 0.02, 0.08); };
  sound.crank = () => { for (let i = 0; i < 7; i++) { hiss(1300, 0.03, 0.12, 2, 0.002, i * 0.12); tone(420 + i * 12, 380, 0.04, 0.05, "triangle", 0.002, i * 0.12); } tone(92, 84, 0.9, 0.16, "sawtooth", 0.1); };
  // The whole machine: a rising motor, then a chime as it stops.
  sound.machine = (lasts) => { tone(46, 118, lasts, 0.22, "sawtooth", 0.6); tone(92, 236, lasts, 0.07, "triangle", 0.6); hiss(240, lasts, 0.2, 1.2, 0.8, 0, 900); for (let i = 0, when = 0; when < lasts; i++) { hiss(1500, 0.02, 0.09, 3, 0.002, when); when += Math.max(0.045, 0.24 - i * 0.012); } tone(330, 326, 1.8, 0.10, "triangle", 0.01, lasts); };
  sound.windBack = () => { tone(110, 44, 2.6, 0.2, "sawtooth", 0.2, 1.2); for (let i = 0; i < 26; i++) hiss(1100, 0.02, 0.07, 3, 0.002, 1.2 + i * 0.1); };
  sound.aligned = () => { [131, 196, 262, 330, 392, 523].forEach((p, i) => tone(p, p, 5 - i * 0.4, 0.09, "triangle", 0.5 + i * 0.1, i * 0.42)); hiss(300, 4, 0.18, 1, 2, 0, 3000); };
  sound.clang = () => { tone(196, 190, 1.6, 0.16, "triangle"); tone(523, 517, 1.1, 0.06); tone(1370, 1350, 0.6, 0.03); hiss(900, 0.06, 0.12); };
  sound.push = () => { hiss(420, 0.18, 0.4, 0.9, 0.004, 0, 160); tone(130, 70, 0.16, 0.35); };
  sound.grab = () => { hiss(700, 0.5, 0.5, 0.8, 0.01, 0, 140); tone(92, 46, 1.1, 0.55, "sawtooth", 0.02); tone(622, 587, 1.0, 0.07, "sawtooth", 0.05); };
  sound.breath = (nearness) => { hiss(520, 0.9, 0.13 * nearness, 1.4, 0.35, 0, 300); };
  sound.heavyStep = (nearness) => { tone(74, 38, 0.2, 0.5 * nearness); hiss(150, 0.14, 0.3 * nearness); };
  sound.creak = (nearness) => { tone(95 + Math.random() * 40, 60, 0.9, 0.05 * nearness, "sawtooth", 0.2); hiss(260, 0.3, 0.16 * nearness, 3, 0.05); };
  sound.wrong = () => { tone(70, 32, 1.9, 0.6, "sawtooth"); hiss(220, 1.4, 0.4, 0.8, 0.01, 0, 70); tone(233, 220, 1.6, 0.07, "sawtooth", 0.3); };
  sound.ring = () => { tone(60, 420, 0.32, 0.3, "triangle", 0.1); hiss(300, 0.5, 0.3, 2, 0.25, 0, 3000); tone(320, 38, 0.9, 0.5, "sine", 0.01, 0.3); hiss(1800, 0.7, 0.25, 1, 0.01, 0.3, 120); };
  sound.empty = () => { tone(120, 90, 0.18, 0.2, "triangle"); };
  sound.hit = () => { hiss(1400, 0.35, 0.7, 0.6, 0.003, 0, 150); tone(180, 36, 0.8, 0.7, "sawtooth"); tone(740, 698, 0.9, 0.1, "sawtooth"); };
  sound.supply = () => { hiss(2600, 0.12, 0.08); tone(330, 494, 0.35, 0.09, "triangle"); };
  sound.open = () => { tone(41, 82, 4, 0.6, "sawtooth", 1.2); hiss(200, 4, 0.35, 1.5, 2, 0, 2400); [147, 220, 294, 440].forEach((p, i) => tone(p, p, 4.5, 0.09, "triangle", 1.5, 0.8 + i * 0.35)); };
  sound.madness = () => { hiss(500, 2.5, 0.3, 6, 1, 0, 2400); tone(466, 440, 2.5, 0.08, "sawtooth", 1); tone(311, 330, 2.5, 0.08, "sawtooth", 1); };
  // Touching things. size is 0 for small and 1 for big: big things sound lower.
  sound.touch = (kind, size) => {
    const low = 1.5 - 0.7 * Math.min(1.4, size) + Math.random() * 0.12;
    if (kind === "wood") { tone(230 * low, 120 * low, 0.13, 0.3, "triangle"); hiss(620 * low, 0.06, 0.2, 1.2); }
    if (kind === "metal") { tone(410 * low, 402 * low, 0.9, 0.09, "triangle"); tone(1130 * low, 1118 * low, 0.6, 0.035); tone(2710 * low, 2690 * low, 0.3, 0.012); hiss(1500, 0.03, 0.1); }
    if (kind === "cloth") hiss(900, 0.26, 0.14, 0.7, 0.07, 0, 480);
    if (kind === "stone") { tone(120 * low, 62, 0.11, 0.3); hiss(320, 0.12, 0.2, 0.9); hiss(2100, 0.25, 0.018, 1, 0.05, 0.08); }
    if (kind === "glass") { tone(1720 * low, 1710 * low, 0.8, 0.05); tone(3310 * low, 3290 * low, 0.5, 0.02); }
    if (kind === "water") { tone(620, 1240, 0.09, 0.08); hiss(1100, 0.3, 0.12, 0.8, 0.01, 0, 420); }
  };
  sound.hinge = (isMetal) => { hiss(isMetal ? 1300 : 760, 0.1, 0.16, 1.4); tone(isMetal ? 300 : 170, isMetal ? 420 : 236, 0.55, 0.05, "sawtooth", 0.12, 0.04); tone(isMetal ? 340 : 96, isMetal ? 330 : 60, 0.3, 0.16, "triangle", 0.005, 0.5); };
  sound.knob = () => { tone(900, 700, 0.04, 0.09, "triangle"); hiss(1900, 0.03, 0.16, 1.5, 0.002); hiss(1200, 0.04, 0.1, 1.5, 0.002, 0.06); };
  sound.static = (lasts) => { hiss(3600, lasts, 0.16, 0.4, 0.3, 0, 2400); tone(62, 58, lasts, 0.1, "sawtooth", 0.3); };
  sound.knock = (loud, wait) => { for (let i = 0; i < 3; i++) { tone(150, 88, 0.12, 0.42 * loud, "triangle", 0.003, wait + i * 0.2); hiss(420, 0.05, 0.2 * loud, 1.2, 0.002, wait + i * 0.2); } };
  // Fuel running into a glass: a rising gurgle.
  sound.pour = (lasts) => { hiss(620, lasts, 0.16, 1.6, 0.08, 0, 1300); for (let i = 0; i < lasts * 11; i++) { const p = 260 + i * 16 + Math.random() * 160; tone(p, p * 1.5, 0.07, 0.05, "sine", 0.01, i * 0.09); } };
  // An old engine. It turns over, then it runs, or it dies.
  sound.engine = (runs) => { for (let i = 0; i < 9; i++) { tone(74, 52, 0.13, 0.3, "sawtooth", 0.01, 0.1 + i * 0.17); hiss(300, 0.1, 0.2, 1, 0.01, 0.1 + i * 0.17); } if (runs) { tone(48, 62, 5.5, 0.34, "sawtooth", 0.2, 1.7); tone(97, 124, 5.5, 0.12, "triangle", 0.2, 1.7); hiss(220, 5, 0.22, 0.8, 0.2, 1.7, 160); } else { tone(70, 24, 0.9, 0.3, "sawtooth", 0.01, 1.65); hiss(900, 0.7, 0.2, 0.7, 0.02, 1.7, 200); } };
  // The blackboard: chalk, the eraser, and the bell beside it.
  sound.chalk = () => { hiss(2900, 0.05, 0.22, 1.6, 0.002); hiss(3400, 0.32, 0.12, 2.4, 0.03, 0.04, 2300); tone(2100, 2380, 0.16, 0.012, "triangle", 0.03, 0.08); hiss(1500, 0.03, 0.2, 1.4, 0.002, 0.36); };
  sound.wipe = () => { hiss(760, 0.24, 0.2, 0.7, 0.06, 0, 1200); hiss(1100, 0.24, 0.16, 0.7, 0.06, 0.22, 640); };
  sound.schoolBell = () => { for (let i = 0; i < 4; i++) { const when = i * 0.33, volume = 0.15 - i * 0.022; tone(932, 928, 1.7, volume, "triangle", 0.002, when); tone(2510, 2500, 0.9, volume * 0.36, "sine", 0.002, when); tone(4170, 4150, 0.4, volume * 0.14, "sine", 0.002, when); hiss(3600, 0.02, 0.16, 1, 0.002, when); } };
  sound.steam = () => { hiss(3200, 1.9, 0.2, 0.7, 0.15, 0.2, 1500); for (let i = 0; i < 5; i++) tone(280 + i * 9, 240, 0.12, 0.05, "sawtooth", 0.02, i * 0.24); };
  sound.page = () => { hiss(2600, 0.16, 0.13, 0.8, 0.04, 0, 1400); hiss(1900, 0.2, 0.09, 0.8, 0.06, 0.13, 3200); };
  // Each moon has its own bell. Together they make a chord.
  sound.bell = (i) => { const p = [392, 494, 587, 784][i]; tone(p, p * 0.998, 0.9, 0.09, "triangle"); tone(p * 2.76, p * 2.75, 0.35, 0.02); };
  sound.hum = (danger, isMad) => {
    if (!audio) return;
    humVolume.gain.setTargetAtTime(0.012 + danger * 0.11 + (isMad ? 0.05 : 0), audio.currentTime, 0.2);
    humTone.frequency.setTargetAtTime(82 + danger * 34 + (isMad ? 40 : 0), audio.currentTime, 0.3);
  };
  sound.playMusicFor = music.update; // the game tells the music what is happening
  sound.music = music;
  return sound;
}
