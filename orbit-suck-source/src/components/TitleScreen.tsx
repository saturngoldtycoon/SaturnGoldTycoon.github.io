// =====================================================================
// TITLE SCREEN — "Saturn Gold Tycoon presents" and the ring hero
// =====================================================================
//
// The title screen is the one place the full name appears: "Saturn
// Gold Tycoon presents" over one hero lockup — Ronald's own gold
// ring video circling the ORBIT SUCK title — the SGT symbol only as
// a faint background watermark, and one button. One tap in, and that
// tap is the gesture that starts the music.
//
// This file holds two pieces:
//
//   TitleWithRing — the hero: the ring video playing BEHIND the
//     words, and a second, synced copy of the same video faded into
//     its lower half playing IN FRONT, so the ring's front arc
//     crosses in front of the letters the way Saturn's rings cross
//     the planet. The lettering keeps its Saved by the Bell–style
//     wild shape — chunky block letters, tilted and staggered letter
//     by letter, thick outlines, hard offset shadows — recolored
//     black & gold: ORBIT in polished gold, SUCK bigger in black
//     with a gold outline. (The lettering styles live in theme.css.)
//
//   TitleScreen — the whole overlay around the hero: the marble
//     backdrop, the starfield, the double gold frame, the tagline,
//     the "Enter the orbit" button and the footer credit.
//
// ABOUT THE RING VIDEO (motion fix, round three, 2026-12-29 —
// Ronald: "Ring doesn't move at all"): earlier versions kept adding
// playback machinery — key filters, sync timers, crossfading decks —
// and one version gated the start on ALL copies reporting a full
// buffer before anything was allowed to play. Desktop browsers
// buffer paused videos happily, so it passed every test there; iOS
// Safari does not buffer a non-playing video to the end, so on
// Ronald's iPhone the gate never opened, play() was never called,
// and the ring sat on the poster frame forever. The machinery is
// gone. What plays now is a seamless-loop derivative of his clip,
// baked at build time (gold-ring-loop-smooth.mp4 and
// gold-ring-loop-smooth-alpha.webm; his originals untouched — as of
// 2026-12-29 these are the SMOOTHED 60 fps versions Ronald approved:
// the original clip's baked-in duplicate frame every 5th frame
// removed and the gaps filled by motion interpolation from his own
// frames): the clip's tail is blended into its head at the loop
// point and the result trimmed to 7 seconds, so the first and last
// frames coincide and a plain native `loop` has no seam, no freeze
// and no jump back. Playback is two ordinary autoplaying videos —
// one behind the words, one in front — that start the moment they
// can, with nothing gating them. The front copy stays glued to the
// back ring with gentle playback-rate nudges (never a seek while
// visible), and a copy the system pauses is resumed on return or on
// the next tap.
//
// WHICH VIDEO FILE? Browsers that can play the pre-keyed WebM file
// (VP9 with a baked-in transparent channel) get it. Safari is
// excluded on purpose: it accepts VP9 in some builds but drops the
// transparency, which would show the video's black box — it gets
// the MP4 with "screen" blending instead (the clip is gold on pure
// black, so screen blending drops the black exactly). See
// browserCanPlayTransparentVideo below and the .ring-video styles
// in theme.css.

import { useEffect, useRef, useState, type RefObject } from "react";
import { SplashStarfield, SymbolWatermark } from "./StarBackgrounds";
import sgtAvatar from "../assets/brand/sgt-avatar.jpg";
import goldRingVideo from "../assets/brand/gold-ring-loop-smooth.mp4";
import goldRingTransparentVideo from "../assets/brand/gold-ring-loop-smooth-alpha.webm";
import goldRingPoster from "../assets/brand/gold-ring-poster.png";

// True when this browser can play the pre-keyed VP9 file with its
// baked-in transparency. Safari returns false here on purpose (see
// the note at the top of this file).
function browserCanPlayTransparentVideo(): boolean {
  if (typeof document === "undefined") {
    return false;
  }
  const probeVideo = document.createElement("video");
  if (probeVideo.canPlayType('video/webm; codecs="vp9"') === "") {
    return false;
  }
  if ((navigator.vendor ?? "").includes("Apple")) {
    return false;
  }
  return true;
}

// ----- THE HERO: THE TITLE INSIDE THE SPINNING RING -----

function TitleWithRing() {
  const backVideoRef = useRef<HTMLVideoElement | null>(null);
  const frontVideoRef = useRef<HTMLVideoElement | null>(null);
  const [transparentVideoSupported] = useState<boolean>(browserCanPlayTransparentVideo);

  // Play both copies the moment they can play, keep the front arc
  // glued to the back ring, and pick the spin back up if the system
  // pauses it. No buffer gates, no decks, no seeking timers.
  useEffect(() => {
    const backVideo = backVideoRef.current;
    const frontVideo = frontVideoRef.current;
    if (!backVideo || !frontVideo) {
      return;
    }
    const videoPair = [backVideo, frontVideo];

    // Reduced motion: hold one still frame of the ring, no spin.
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      const holdStill = (video: HTMLVideoElement) => {
        const hold = () => {
          video.pause();
          try {
            video.currentTime = 2;
          } catch {
            // Metadata not ready yet; the poster frame stands in.
          }
        };
        if (video.readyState >= 1) {
          hold();
        } else {
          video.addEventListener("loadedmetadata", hold, { once: true });
        }
      };
      holdStill(backVideo);
      holdStill(frontVideo);
      return;
    }

    let isDisposed = false;
    let animationFrame = 0;
    let lastNudgeTime = 0;

    const playBothCopies = () => {
      for (const video of videoPair) {
        if (video.paused) {
          void video.play().catch(() => {});
        }
      }
    };
    playBothCopies();
    for (const video of videoPair) {
      video.addEventListener("canplay", playBothCopies);
    }

    // If the system pauses a copy anyway (an interruption, a
    // backgrounded tab), resume it when the player returns or taps
    // anywhere — the spin should never just sit stopped.
    const onVisibilityChange = () => {
      if (!document.hidden) {
        playBothCopies();
      }
    };
    document.addEventListener("visibilitychange", onVisibilityChange);
    window.addEventListener("pointerdown", playBothCopies);

    // Glue the front arc to the back ring with gentle playback-rate
    // nudges only — never a seek while the ring is visible.
    const keepCopiesInSync = (now: number) => {
      animationFrame = window.requestAnimationFrame(keepCopiesInSync);
      if (isDisposed) {
        return;
      }
      if (
        backVideo.paused ||
        frontVideo.paused ||
        backVideo.readyState < 2 ||
        frontVideo.readyState < 2
      ) {
        return;
      }
      const drift = frontVideo.currentTime - backVideo.currentTime;
      const driftSize = Math.abs(drift);
      if (driftSize > 1 / 30) {
        if (now - lastNudgeTime > 120) {
          frontVideo.playbackRate = drift > 0 ? 0.92 : 1.08;
          lastNudgeTime = now;
        }
      } else if (frontVideo.playbackRate !== 1) {
        frontVideo.playbackRate = 1;
      }
    };
    animationFrame = window.requestAnimationFrame(keepCopiesInSync);

    return () => {
      isDisposed = true;
      window.cancelAnimationFrame(animationFrame);
      for (const video of videoPair) {
        video.removeEventListener("canplay", playBothCopies);
      }
      document.removeEventListener("visibilitychange", onVisibilityChange);
      window.removeEventListener("pointerdown", playBothCopies);
    };
  }, []);

  // One copy of the ring video. "isFrontCopy" picks the copy that
  // crosses in front of the letters (it gets the extra fade mask).
  const ringVideoElement = (
    videoRef: RefObject<HTMLVideoElement | null>,
    isFrontCopy: boolean,
  ) => (
    <video
      ref={videoRef}
      src={transparentVideoSupported ? goldRingTransparentVideo : goldRingVideo}
      poster={goldRingPoster}
      autoPlay
      loop
      muted
      playsInline
      preload="auto"
      aria-hidden="true"
      tabIndex={-1}
      className={`ring-video pointer-events-none absolute inset-0 h-full w-full object-cover ${
        transparentVideoSupported ? "" : "ring-video-screen"
      } ${isFrontCopy ? "ring-video-front" : ""}`}
    />
  );

  // Letter-by-letter tilt and stagger, the 90s logo bounce. Each
  // letter of ORBIT and SUCK gets its own little tilt and lift.
  const orbitLetters = [
    { letter: "O", transform: "rotate(-7deg) translateY(0.02em)" },
    { letter: "R", transform: "rotate(4deg) translateY(-0.045em) scale(0.96)" },
    { letter: "B", transform: "rotate(-3deg) translateY(0.01em) scale(1.04)" },
    { letter: "I", transform: "rotate(6deg) translateY(-0.05em) scale(0.94)" },
    { letter: "T", transform: "rotate(-5deg) translateY(0.015em)" },
  ];
  const suckLetters = [
    { letter: "S", transform: "rotate(5deg) translateY(-0.03em)" },
    { letter: "U", transform: "rotate(-6deg) translateY(0.025em) scale(0.97)" },
    { letter: "C", transform: "rotate(4deg) translateY(-0.045em) scale(1.03)" },
    { letter: "K", transform: "rotate(-7deg) translateY(0.01em)" },
  ];

  // One line of the title (ORBIT or SUCK), letter by letter.
  const titleLine = (letters: typeof orbitLetters, lineClassName: string) => (
    <span className={`game-title-line ${lineClassName}`} aria-hidden="true">
      {letters.map(({ letter, transform }) => (
        <span key={letter} className="game-title-letter" style={{ transform }}>
          {letter}
        </span>
      ))}
    </span>
  );

  return (
    <div className="relative aspect-video w-[min(760px,100vw)] shrink-0">
      {/* His ring, spinning behind the words (see the note above). */}
      <div className="pointer-events-none absolute inset-0">
        {ringVideoElement(backVideoRef, false)}
      </div>
      {/* The title, centered inside the ring */}
      <h2 aria-label="Orbit Suck" className="game-title absolute top-[46%] left-1/2 z-10 text-center">
        {titleLine(orbitLetters, "text-[clamp(2.5rem,11.5vw,5.1rem)]")}
        {titleLine(suckLetters, "game-title-line-suck text-[clamp(3.1rem,14.5vw,6.4rem)]")}
      </h2>
      {/* The ring's front arc, crossing in front of the letters */}
      <div className="pointer-events-none absolute inset-0 z-20">
        {ringVideoElement(frontVideoRef, true)}
      </div>
    </div>
  );
}

// ----- THE WHOLE TITLE SCREEN -----

// The splash overlay. Its one job besides looking right: the Enter
// button's tap calls "onEnterGame", which is the gesture that starts
// the music and unlocks the sound effects.
export function TitleScreen({ onEnterGame }: { onEnterGame: () => void }) {
  return (
    <div className="black-marble fixed inset-0 z-50 overflow-hidden bg-[#030303]">
      <SplashStarfield />
      <SymbolWatermark />
      {/* Warm gold light pooling behind the ring, vignette at the
          edges — black marble and brushed gold, nothing else */}
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-[radial-gradient(72%_46%_at_50%_42%,rgba(255,190,84,0.14),transparent_70%)]"
      />
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-[radial-gradient(95%_75%_at_50%_44%,transparent_52%,rgba(0,0,0,0.9)_100%)]"
      />
      {/* Double gold hairline frame, like the border on a luxury
          watch box */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-3 border border-[#d4af37]/40" />
      <div aria-hidden="true" className="pointer-events-none absolute inset-[18px] border border-[#d4af37]/20" />
      <div className="splash-in relative z-10 mx-auto flex h-full w-full max-w-3xl flex-col items-center justify-between px-6 pt-safe pb-safe text-center">
        <p className="mt-8 flex items-center gap-3 text-[11px] font-black tracking-[0.28em] whitespace-nowrap text-[#e8c766] uppercase sm:mt-10 sm:text-[13px] sm:tracking-[0.36em]">
          <span aria-hidden="true" className="h-px w-7 bg-gradient-to-r from-transparent to-[#e8c766]/80 sm:w-14" />
          <span className="translate-x-[0.14em] sm:translate-x-[0.18em]">Saturn Gold Tycoon presents</span>
          <span aria-hidden="true" className="h-px w-7 bg-gradient-to-l from-transparent to-[#e8c766]/80 sm:w-14" />
        </p>
        <div className="flex flex-col items-center">
          <TitleWithRing />
          <div aria-hidden="true" className="mt-1 flex w-60 items-center gap-3">
            <span className="h-px flex-1 bg-gradient-to-r from-transparent to-[#d4af37]/80" />
            <span className="h-2 w-2 rotate-45 bg-[#e9c558] shadow-[0_0_10px_rgba(240,188,46,0.9)]" />
            <span className="h-px flex-1 bg-gradient-to-l from-transparent to-[#d4af37]/80" />
          </div>
          <p className="mt-4 w-[min(28rem,86vw)] text-lg leading-snug font-bold text-[#f3e9cf] [text-shadow:0_1px_8px_rgba(0,0,0,0.9)] sm:text-xl">
            The orbit never stops. Match 3, chain combos — and chase
            your best score.
          </p>
        </div>
        <div className="mb-8 flex w-full flex-col items-center sm:mb-10">
          <button
            type="button"
            autoFocus
            onClick={onEnterGame}
            aria-label="Enter the orbit — start Orbit Suck"
            className="font-display w-full max-w-sm rounded-[var(--radius)] brushed-gold px-4 py-4 text-xl text-[var(--on-accent)] shadow-[0_0_32px_rgba(240,188,46,0.65)] ring-1 ring-[#ffe9a8]/70 outline-1 outline-offset-4 outline-[#d4af37]/50"
          >
            Enter the orbit
          </button>
          <p className="mt-5 text-center text-xs font-black tracking-wide text-[#e8c766] uppercase">
            <img src={sgtAvatar} alt="" aria-hidden="true" className="mr-1.5 inline-block h-4 w-4 rounded-full object-cover align-[-3px] ring-1 ring-[#e8c766]/60" />
            Free game from SGT Ecosystems · saturngoldtycoon.com
          </p>
        </div>
      </div>
    </div>
  );
}
