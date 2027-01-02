// =====================================================================
// STAR BACKGROUNDS — the sky behind the screens
// =====================================================================
//
// Three backdrop pieces, all pure decoration (screen readers are
// told to ignore them):
//
//   SplashStarfield  — the gold-dusted starfield behind the title
//                      screen, over its black marble.
//   SpaceBackdrop    — the sky behind the game itself: a picture.
//   SymbolWatermark  — Ronald's SGT symbol (Saturn glyph + Au +
//                      monocle) used the way he wants it: strictly
//                      as a faint background watermark, never a logo,
//                      never in the foreground.
//
// The star positions are worked out once from fixed "seeds", so they
// never reshuffle when the screen redraws. Static layers only —
// nothing here repaints per frame, so the orbit roll stays smooth
// over them.

import spacePicture from "../assets/brand/space.webp";
import sgtSymbol from "../assets/brand/sgt-mark.png";

// ----- THE TITLE SCREEN'S STARFIELD -----

// Deterministic starfield: fixed positions so it never reshuffles on
// re-render, a third of them twinkling. Kept sparse and dim — black
// marble and gold carry the look, the stars just dust it.
const SPLASH_STARS = Array.from({ length: 30 }, (_, starIndex) => {
  const seededRandom = (seed: number) => {
    const value = Math.sin(seed * 127.1 + 311.7) * 43758.5453;
    return value - Math.floor(value);
  };
  return {
    leftPercent: seededRandom(starIndex + 1) * 100,
    topPercent: seededRandom(starIndex + 101) * 100,
    size: 1 + seededRandom(starIndex + 201) * 2,
    twinkleDelay: seededRandom(starIndex + 301) * 3.4,
    twinkles: starIndex % 3 === 0,
    isGold: starIndex % 9 === 0,
  };
});

export function SplashStarfield() {
  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
      {/* Painterly warm gold light, drifting slow (shared family touch) */}
      <div
        className="nebula-drift absolute -inset-[12%]"
        style={{
          backgroundImage:
            "radial-gradient(46% 32% at 22% 8%, rgba(255,186,80,0.13), transparent 70%), radial-gradient(42% 30% at 84% 88%, rgba(212,140,32,0.09), transparent 70%)",
        }}
      />
      {SPLASH_STARS.map((star, starIndex) => (
        <span
          key={starIndex}
          className={`absolute rounded-full ${star.twinkles ? "star-twinkle" : ""}`}
          style={{
            left: `${star.leftPercent}%`,
            top: `${star.topPercent}%`,
            width: star.size,
            height: star.size,
            backgroundColor: star.isGold ? "#ffe9a8" : "#d8c690",
            opacity: 0.38,
            animationDelay: `${star.twinkleDelay}s`,
            boxShadow: star.size > 2.4 ? "0 0 6px rgba(255,220,150,0.9)" : undefined,
          }}
        />
      ))}
      {/* Horizon glow along the bottom */}
      <div
        className="absolute right-0 bottom-0 left-0 h-28"
        style={{
          backgroundImage:
            "radial-gradient(90% 100% at 50% 115%, rgba(212,150,40,0.16), transparent 70%)",
        }}
      />
    </div>
  );
}

// ----- THE SKY BEHIND THE GAME -----

// A picture: black and purple space under a big gold Saturn.
export function SpaceBackdrop() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 bg-cover bg-center"
      style={{ backgroundImage: `linear-gradient(rgba(6,2,14,.62), rgba(6,2,14,.3) 22%, rgba(6,2,14,.45)), url(${spacePicture})` }}
    />
  );
}

// ----- THE SYMBOL WATERMARK -----

// The symbol as Ronald wants it used: strictly background/watermark.
// Large, faint, behind everything — the kind of thing most people
// don't catch at first, then ask about. Never a logo, never in the
// foreground.
export function SymbolWatermark({ className = "" }: { className?: string }) {
  return (
    <img
      src={sgtSymbol}
      alt=""
      aria-hidden="true"
      draggable={false}
      className={`pointer-events-none absolute top-1/2 left-1/2 w-[min(780px,135vw)] max-w-none -translate-x-1/2 -translate-y-1/2 -rotate-6 opacity-[0.045] select-none ${className}`}
    />
  );
}
