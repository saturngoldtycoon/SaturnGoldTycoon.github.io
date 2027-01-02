// =====================================================================
// TITLE SCREEN — the gold ring turning around the name
// =====================================================================
//
// It works like the title page of every SGT game. First there is one
// button. Tap it (that also lets the music start), and the ring stays
// while the button turns into three: Simple, Normal and Genius. Those
// start the game.
//
// The ring is the same one every SGT game has. It is a real 3D ring
// that turns around the letters: see games/kit/ring.js. The back half
// is on a canvas behind the words, the front half on one in front.

import { TellUs } from "./TellUs";
import { useEffect, useRef, useState } from "react";
import { DIFFICULTY_OPTIONS, type DifficultyChoice } from "../game/gameRules";
import { turnRing } from "../../../games/kit/ring.js";
import { SplashStarfield, SymbolWatermark } from "./StarBackgrounds";
import namePicture from "../assets/brand/orbit-suck-name.webp";
import sgtAvatar from "../assets/brand/sgt-avatar.jpg";

// ----- THE HERO: THE TITLE INSIDE THE SPINNING RING -----

function TitleWithRing() {
  const backRef = useRef<HTMLCanvasElement | null>(null);
  const frontRef = useRef<HTMLCanvasElement | null>(null);
  useEffect(() => {
    if (backRef.current && frontRef.current) turnRing(backRef.current, frontRef.current, "planet");
  }, []);

  return (
    <div className="relative aspect-[16/11] w-[min(760px,100vw)] shrink-0">
      <canvas ref={backRef} aria-hidden="true" className="pointer-events-none absolute inset-0 h-full w-full" />
      {/* The name, hand made, sitting inside the ring */}
      <h1 className="title-name absolute bottom-[38%] left-1/2 z-10 w-[58%]">
        <img src={namePicture} alt="Orbit Suck" className="block w-full" />
      </h1>
      <canvas ref={frontRef} aria-hidden="true" className="pointer-events-none absolute inset-0 z-20 h-full w-full" />
    </div>
  );
}

// ----- THE WHOLE TITLE SCREEN -----

// hasEntered: true if you come back here from a game. Then the first button is skipped.
export function TitleScreen({
  hasEntered,
  onEnter,
  onPlay,
}: {
  hasEntered: boolean;
  onEnter: () => void;
  onPlay: (difficulty: DifficultyChoice) => void;
}) {
  const [isChoosing, setIsChoosing] = useState(hasEntered);
  const goldButton =
    "font-display brushed-gold min-h-[62px] rounded-[var(--radius)] text-[var(--on-accent)] shadow-[0_0_32px_rgba(240,188,46,0.55)] ring-1 ring-[#ffe9a8]/70 outline-1 outline-offset-4 outline-[#d4af37]/50 active:translate-y-0.5";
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
            The crew is stuck in orbit. Match three before the line gets you.
          </p>
        </div>
        <div className="mb-8 flex w-full flex-col items-center sm:mb-10">
          {isChoosing ? (
            <div role="group" aria-label="How hard?" className="speech-in grid w-full max-w-sm grid-cols-3 gap-4">
              {(["easy", "normal", "hard"] as const).map((difficulty) => (
                <button key={difficulty} type="button" onClick={() => onPlay(difficulty)} className={`${goldButton} px-1 text-[15px]`}>
                  {DIFFICULTY_OPTIONS[difficulty].label}
                </button>
              ))}
            </div>
          ) : (
            <button
              type="button"
              autoFocus
              onClick={() => {
                setIsChoosing(true);
                onEnter();
              }}
              className={`${goldButton} w-full max-w-sm px-4 text-xl`}
            >
              Enter the orbit
            </button>
          )}
          {isChoosing && <TellUs />}
          <p className="mt-5 text-center text-xs font-black tracking-wide text-[#e8c766] uppercase">
            <img src={sgtAvatar} alt="" aria-hidden="true" className="mr-1.5 inline-block h-4 w-4 rounded-full object-cover align-[-3px] ring-1 ring-[#e8c766]/60" />
            Free game from SGT Ecosystems · saturngoldtycoon.com
          </p>
        </div>
      </div>
    </div>
  );
}
