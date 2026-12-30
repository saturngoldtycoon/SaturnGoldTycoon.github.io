// =====================================================================
// STAR BACKGROUNDS — the sky behind the screens
// =====================================================================
//
// Three backdrop pieces, all pure decoration (screen readers are
// told to ignore them):
//
//   SplashStarfield  — the gold-dusted starfield behind the title
//                      screen, over its black marble.
//   SpaceBackdrop    — the deep-space sky behind the game itself: a
//                      dense starfield, slow violet/teal nebula
//                      clouds, a distant ringed planet.
//   SymbolWatermark  — Ronald's SGT symbol (Saturn glyph + Au +
//                      monocle) used the way he wants it: strictly
//                      as a faint background watermark, never a logo,
//                      never in the foreground.
//
// The star positions are worked out once from fixed "seeds", so they
// never reshuffle when the screen redraws. Static layers only —
// nothing here repaints per frame, so the orbit roll stays smooth
// over them.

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

// ----- THE GAME'S DEEP-SPACE SKY -----

// A denser starfield for the game screens: 130 stars, a quarter of
// them twinkling, a few tinted gold or blue.
const SPACE_STARS = Array.from({ length: 130 }, (_, starIndex) => {
  const seededRandom = (seed: number) => {
    const value = Math.sin(seed * 269.5 + 183.3) * 28001.8384;
    return value - Math.floor(value);
  };
  return {
    leftPercent: seededRandom(starIndex + 7) * 100,
    topPercent: seededRandom(starIndex + 307) * 100,
    size: 0.8 + seededRandom(starIndex + 607) * 2.1,
    twinkleDelay: seededRandom(starIndex + 907) * 3.4,
    twinkles: starIndex % 4 === 0,
    tint: starIndex % 11 === 0 ? "#ffe9a8" : starIndex % 5 === 0 ? "#bcd7ff" : "#ffffff",
  };
});

// In-game backdrop: deep space itself — a dense starfield and slow
// nebula clouds in violet, teal and deep blue, with one small warm
// gold glow (the brand accent, kept subtle) and a distant ringed
// planet hanging far off.
export function SpaceBackdrop() {
  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
      <div
        className="absolute inset-0"
        style={{
          backgroundImage:
            "radial-gradient(90% 55% at 50% -10%, rgba(56,89,199,0.28), transparent 62%), linear-gradient(180deg, #050816 0%, #02040d 48%, #030612 100%)",
        }}
      />
      {/* Nebula clouds, drifting almost imperceptibly */}
      <div
        className="nebula-drift absolute -inset-[14%]"
        style={{
          backgroundImage:
            "radial-gradient(42% 30% at 16% 18%, rgba(124,58,237,0.30), transparent 70%), radial-gradient(38% 28% at 86% 30%, rgba(13,148,136,0.24), transparent 70%), radial-gradient(46% 34% at 72% 86%, rgba(37,99,235,0.26), transparent 72%), radial-gradient(30% 22% at 24% 92%, rgba(219,39,119,0.15), transparent 70%), radial-gradient(26% 18% at 50% 44%, rgba(212,160,40,0.07), transparent 70%)",
        }}
      />
      {/* A faint milky-way band across the dark */}
      <div
        className="absolute inset-0 opacity-60"
        style={{
          backgroundImage:
            "linear-gradient(118deg, transparent 34%, rgba(191,219,254,0.05) 46%, rgba(255,255,255,0.08) 50%, rgba(191,219,254,0.05) 54%, transparent 66%)",
        }}
      />
      {SPACE_STARS.map((star, starIndex) => (
        <span
          key={starIndex}
          className={`absolute rounded-full ${star.twinkles ? "star-twinkle" : ""}`}
          style={{
            left: `${star.leftPercent}%`,
            top: `${star.topPercent}%`,
            width: star.size,
            height: star.size,
            backgroundColor: star.tint,
            opacity: 0.75,
            animationDelay: `${star.twinkleDelay}s`,
            boxShadow: star.size > 2.3 ? `0 0 7px ${star.tint}` : undefined,
          }}
        />
      ))}
      {/* One distant ringed planet, far away and faint */}
      <svg className="absolute top-[6%] right-[4%] w-24 opacity-35 sm:w-32" viewBox="0 0 100 64">
        <ellipse cx="50" cy="32" rx="46" ry="11" fill="none" stroke="#c9b98a" strokeWidth="2.4" transform="rotate(-14 50 32)" opacity="0.7" />
        <circle cx="50" cy="32" r="19" fill="#1e2a52" />
        <circle cx="43" cy="25" r="19" fill="rgba(148,184,255,0.20)" />
        <path d="M6 41 a46 11 0 0 0 88 0" fill="none" stroke="#e8c766" strokeWidth="2.4" transform="rotate(-14 50 32)" opacity="0.85" />
      </svg>
      {/* Vignette so the edges fall away into the dark */}
      <div
        className="absolute inset-0"
        style={{ backgroundImage: "radial-gradient(105% 85% at 50% 42%, transparent 55%, rgba(0,0,0,0.72) 100%)" }}
      />
    </div>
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
