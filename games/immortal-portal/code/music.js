// =====================================================================
// MUSIC — which of Ronald's songs is playing, and when it changes
// =====================================================================
// Five songs. Each one belongs to a moment in the game:
//   explore  "Saturn's Portal ii"  walking around in the dark
//   chill    "Chill Mode"          you are safe in the light
//   hunter   "Hunter Mode"         it is close, or it has you
//   ghost    "Ghost Mode"          your mind is gone
//   epic     "Epic Mode"           the portal is open
//
// Only one song is heard at a time. When the moment changes, the old song
// fades down while the new one fades up. Each song remembers its place.

// ----- NUMBERS YOU CAN CHANGE -----
const FADE_SECONDS = 2;          // how long one song takes to melt into the next
const HUNTER_FADE_SECONDS = 0.7; // danger comes in faster than that
const SHORTEST_PLAY = 7;         // a song plays at least this long before it can change
const LIGHT_BEFORE_CHILL = 2.5;  // stand in the light this long and the calm song starts
const CLOSE_ENOUGH = 0.2;        // how near it must be: 0 is far away, 1 is touching you

const SONGS = {
  explore: { name: "Saturn's Portal ii", file: "./media/saturns-portal-ii.mp3", volume: 0.5 },
  chill: { name: "Chill Mode", file: "./media/chill-mode.mp3", volume: 0.5 },
  hunter: { name: "Hunter Mode", file: "./media/hunter-mode.mp3", volume: 0.6 },
  ghost: { name: "Ghost Mode", file: "./media/ghost-mode.mp3", volume: 0.55 },
  epic: { name: "Epic Mode", file: "./media/epic-mode.mp3", volume: 0.6 },
};

export function createMusic() {
  const music = { playing: null }; // which song is on now
  let audio = null, playedFor = 0, litFor = 0;

  for (const song of Object.values(SONGS)) {
    song.player = new Audio();
    song.player.crossOrigin = "anonymous";
    song.player.preload = "none"; // wait for the first tap, so the title page loads fast
    song.player.src = song.file;
    song.player.loop = true;
    if ("preservesPitch" in song.player) song.player.preservesPitch = false; // slowing down also makes it deeper
  }

  // Phones only let a song play if it was started by a tap. So the first tap
  // starts all five without a sound, and the four we don't need stop again.
  music.start = (audioContext) => {
    audio = audioContext;
    for (const [id, song] of Object.entries(SONGS)) {
      // iPhones ignore the normal volume setting, so each song gets its own volume knob here.
      song.knob = audio.createGain();
      song.knob.gain.value = 0;
      audio.createMediaElementSource(song.player).connect(song.knob);
      song.knob.connect(audio.destination);
      song.player.play().then(() => { if (id !== music.playing) stopSong(song); }).catch(() => {});
    }
    change("explore");
  };

  function stopSong(song) { song.player.pause(); }

  function turnKnob(song, volume, seconds) {
    const now = audio.currentTime, knob = song.knob.gain;
    knob.cancelScheduledValues(now);
    knob.setValueAtTime(knob.value, now);
    knob.linearRampToValueAtTime(volume, now + seconds);
  }

  function change(id) {
    if (id === music.playing) return;
    const seconds = id === "hunter" ? HUNTER_FADE_SECONDS : FADE_SECONDS;
    const old = SONGS[music.playing], next = SONGS[id], oldId = music.playing;
    music.playing = id;
    playedFor = 0;
    clearTimeout(next.stopTimer);
    void next.player.play().catch(() => {});
    turnKnob(next, next.volume, seconds);
    if (old) {
      turnKnob(old, 0, seconds);
      old.stopTimer = setTimeout(() => { if (music.playing !== oldId) stopSong(old); }, seconds * 1000 + 200);
    }
  }

  // Look at what is happening and pick the song that fits. The first true line wins.
  function songForNow(now) {
    if (now.portalIsOpen) return "epic";
    if (now.isHeld || now.danger > CLOSE_ENOUGH) return "hunter";
    if (now.isMad) return "ghost";
    if (litFor > LIGHT_BEFORE_CHILL) return "chill";
    return "explore";
  }

  // The game calls this many times a second.
  music.update = (seconds, now) => {
    if (!audio) return;
    playedFor += seconds;
    litFor = now.isInLight ? litFor + seconds : 0;
    const best = songForNow(now);
    const isUrgent = best === "hunter" || best === "epic"; // these never wait
    if (best !== music.playing && (isUrgent || playedFor > SHORTEST_PLAY)) change(best);
    warp(now.sanity);
  };

  // "Saturn's Portal ii" drags and warps as your sanity slips. The others play straight.
  function warp(sanity) {
    const wobble = Math.sin(performance.now() / 900) * 0.02 * (1 - sanity / 55);
    SONGS.explore.player.playbackRate = sanity > 55 ? 1 : 0.72 + (sanity / 55) * 0.28 + wobble;
  }

  // Quiet when you leave the page. Carry on when you come back.
  music.rest = () => { for (const song of Object.values(SONGS)) stopSong(song); };
  music.wake = () => { if (music.playing) void SONGS[music.playing].player.play().catch(() => {}); };

  music.songs = SONGS;
  return music;
}
