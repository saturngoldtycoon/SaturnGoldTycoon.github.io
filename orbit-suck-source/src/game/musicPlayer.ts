// =====================================================================
// MUSIC PLAYER — Ronald's songs, kept playing no matter what
// =====================================================================
//
// This file runs the background music: one of Ronald's own songs
// (see game/musicTracks.ts), looping. It is written as a "hook" — a
// reusable bundle of React logic. A component that calls
// useMusicPlayer() gets back the current song choices and the
// buttons' handlers, and this file handles everything else.
//
// Why so much machinery for one song? Phones and webviews love
// pausing audio behind your back: the loop attribute gets ignored, a
// call or lock screen interrupts playback, the element stalls. So
// the song is kept alive actively — an "ended" restart, a watchdog
// that checks every second and a half and resumes it whenever it
// should be playing but isn't, and a resume on returning to the page
// or touching it. It only stays silent when the Music toggle is off.

import { useCallback, useEffect, useRef, useState } from "react";
import { MUSIC_TRACKS, type MusicTrackId } from "./musicTracks";
import {
  loadOnOffSetting,
  loadSavedMusicTrack,
  MUSIC_SETTING_KEY,
  saveMusicTrackChoice,
  saveOnOffSetting,
} from "./savedSettings";
import { resumeSoundEngineIfSuspended } from "./soundEffects";
import sgtAvatar from "../assets/brand/sgt-avatar.jpg";

export function useMusicPlayer() {
  // ----- THE CHOICES (STATE) -----
  // "State" is what React calls values a screen shows and can
  // change: when state changes, React redraws whatever uses it.
  const [musicOn, setMusicOn] = useState<boolean>(() => loadOnOffSetting(MUSIC_SETTING_KEY));
  const [musicTrack, setMusicTrack] = useState<MusicTrackId>(() => loadSavedMusicTrack());

  // ----- THE WORKING NOTES (REFS) -----
  // A "ref" is a note the code keeps for itself that does NOT cause
  // a redraw when it changes. The timers and listeners below need to
  // read the latest choices long after they were set up, so they
  // read these refs, which are refreshed on every redraw.
  const musicOnRef = useRef(musicOn);
  const musicTrackRef = useRef(musicTrack);
  musicOnRef.current = musicOn;
  musicTrackRef.current = musicTrack;

  const musicAudioRef = useRef<HTMLAudioElement | null>(null);
  const musicWantedRef = useRef(false); // true once a tap has started the song
  const lastMusicReloadAtRef = useRef(0);

  // Tell the phone's lock screen / media controls what is playing:
  // the song title, and Ronald's avatar as the artwork.
  const setMediaSessionMetadata = useCallback((track: MusicTrackId) => {
    try {
      if ("mediaSession" in navigator) {
        navigator.mediaSession.metadata = new MediaMetadata({
          title: MUSIC_TRACKS[track].title,
          artist: "Saturn Gold Tycoon · SGT Ecosystems",
          artwork: [{ src: sgtAvatar, sizes: "320x320", type: "image/jpeg" }],
        });
      }
    } catch {
      // Media session is a nicety, not a requirement.
    }
  }, []);

  // Build the audio element once and keep it. It carries its own
  // rescue listeners: restart by hand if a webview ignores "loop",
  // and reload the file if a load stalls (at most once every 10
  // seconds, so a dead network can't spin it).
  const getOrCreateMusicAudio = useCallback((): HTMLAudioElement => {
    if (musicAudioRef.current) {
      return musicAudioRef.current;
    }
    const audioElement = new Audio(MUSIC_TRACKS[musicTrackRef.current].source);
    audioElement.loop = true;
    audioElement.preload = "auto";
    audioElement.volume = 0.45;
    audioElement.setAttribute("playsinline", "");
    audioElement.addEventListener("ended", () => {
      // Some webviews ignore `loop`; restart by hand.
      if (musicWantedRef.current && musicOnRef.current) {
        audioElement.currentTime = 0;
        void audioElement.play().catch(() => {});
      }
    });
    audioElement.addEventListener("error", () => {
      // A stalled load: reload the file, at most once every 10 seconds.
      const now = Date.now();
      if (now - lastMusicReloadAtRef.current < 10_000) {
        return;
      }
      lastMusicReloadAtRef.current = now;
      audioElement.load();
      if (musicWantedRef.current && musicOnRef.current) {
        void audioElement.play().catch(() => {});
      }
    });
    musicAudioRef.current = audioElement;
    setMediaSessionMetadata(musicTrackRef.current);
    return audioElement;
  }, [setMediaSessionMetadata]);

  // Start (or keep) the song playing. Called on the taps that are
  // allowed to start audio: entering from the title screen, pressing
  // Play, and flipping the Music toggle on.
  const startMusic = useCallback(() => {
    if (!musicOnRef.current) {
      return;
    }
    musicWantedRef.current = true;
    const audioElement = getOrCreateMusicAudio();
    if (audioElement.ended) {
      audioElement.currentTime = 0;
    }
    if (audioElement.paused) {
      void audioElement.play().catch(() => {});
    }
  }, [getOrCreateMusicAudio]);

  // Stop the song and mean it — the watchdog will leave it alone.
  const stopMusic = useCallback(() => {
    musicWantedRef.current = false;
    musicAudioRef.current?.pause();
  }, []);

  // The watchdog: every second and a half, and whenever the player
  // returns to the page or touches it, check whether the song should
  // be playing but has gone quiet — and bring it back without a trip
  // to settings. Any touch is a user gesture, so it also counts as
  // permission to (re)start the song.
  useEffect(() => {
    const resumeEverything = () => {
      if (!musicWantedRef.current || !musicOnRef.current) {
        return;
      }
      if (document.hidden) {
        return;
      }
      const audioElement = musicAudioRef.current;
      if (audioElement && audioElement.paused) {
        if (audioElement.ended) {
          audioElement.currentTime = 0;
        }
        void audioElement.play().catch(() => {});
      }
      // The sound effects engine can be suspended by the same
      // interruption; wake it too.
      resumeSoundEngineIfSuspended();
    };
    const interval = setInterval(resumeEverything, 1500);
    const onVisibilityChange = () => {
      if (!document.hidden) {
        resumeEverything();
      }
    };
    const onPointerDown = () => {
      if (musicOnRef.current) {
        startMusic();
      }
    };
    document.addEventListener("visibilitychange", onVisibilityChange);
    window.addEventListener("focus", resumeEverything);
    window.addEventListener("pointerdown", onPointerDown, true);
    return () => {
      clearInterval(interval);
      document.removeEventListener("visibilitychange", onVisibilityChange);
      window.removeEventListener("focus", resumeEverything);
      window.removeEventListener("pointerdown", onPointerDown, true);
    };
  }, [startMusic]);

  // Silence the song only when the game itself goes away.
  useEffect(
    () => () => {
      musicAudioRef.current?.pause();
    },
    [],
  );

  // The Music toggle in Settings. Turning it on starts the song
  // right away — this click is the user gesture audio needs.
  const toggleMusic = useCallback(() => {
    const nextMusicOn = !musicOnRef.current;
    musicOnRef.current = nextMusicOn;
    setMusicOn(nextMusicOn);
    saveOnOffSetting(MUSIC_SETTING_KEY, nextMusicOn);
    if (nextMusicOn) {
      startMusic();
    } else {
      stopMusic();
    }
  }, [startMusic, stopMusic]);

  // Switch songs in Settings: swap the source on the same audio
  // element, so the watchdog and wake-up resumes keep working
  // exactly as before.
  const chooseMusicTrack = useCallback(
    (track: MusicTrackId) => {
      musicTrackRef.current = track;
      setMusicTrack(track);
      saveMusicTrackChoice(track);
      setMediaSessionMetadata(track);
      const audioElement = musicAudioRef.current;
      if (audioElement) {
        audioElement.src = MUSIC_TRACKS[track].source;
        audioElement.load();
        if (musicOnRef.current) {
          musicWantedRef.current = true;
          void audioElement.play().catch(() => {});
        }
      } else if (musicOnRef.current) {
        startMusic();
      }
    },
    [setMediaSessionMetadata, startMusic],
  );

  return { musicOn, musicTrack, startMusic, toggleMusic, chooseMusicTrack };
}
