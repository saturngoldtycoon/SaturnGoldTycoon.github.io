// =====================================================================
// ORBIT TRACK — the planets' road to the portal gate
// =====================================================================
//
// The strip at the bottom of the board where new planets roll in:
// a dotted orbital path through open space, running from the entry
// star on the left to the glowing portal gate at the right end.
//
// The planets themselves are NOT positioned by this component's
// layout. The animation loop in App.tsx writes each planet's
// position straight onto its element, sixty times a second, using
// the same curve math that draws the dotted line (see
// game/orbitPath.ts) — that directness is what keeps the roll
// butter-smooth. This component draws the stage, the path, the
// gate, and the planet buttons; App.tsx moves them.
//
// THE GATE is the one element Orbit Suck shares with Immortal
// Portal: a polished gold ring turning slowly one way around a
// swirling golden spiral disc turning the other, a bright breathing
// core, and the SGT symbol faint at its heart. The gate's centre is
// the path's exact end point, 13px in from the stage's right edge.

import type { PointerEvent as ReactPointerEvent, RefObject } from "react";
import {
  type GamePhase,
  type PlanetDrag,
  type PlanetOnOrbit,
} from "../game/gameRules";
import {
  ORBIT_PEAK_HEIGHT,
  ORBIT_STAGE_HEIGHT,
  pointOnOrbitPath,
  PORTAL_SPIRAL_DOTS,
  transformForOrbitPlanet,
} from "../game/orbitPath";
import { appearanceForColor, GOLD_SATURN_COLOR } from "../game/planetTypes";
import { PlanetPicture } from "./PlanetArtwork";
import sgtSymbol from "../assets/brand/sgt-mark.png";

export function OrbitTrack({
  phase,
  orbitPlanetsFrontFirst,
  frontPlanet,
  pickedPlanet,
  pickedPlanetUniqueId,
  secondsUntilGate,
  activeDrag,
  orbitStageWidth,
  orbitStageElementRef,
  orbitPlanetElementsRef,
  onPlanetClick,
  onPlanetPointerDown,
  onPlanetPointerMove,
  onPlanetPointerUp,
  onPlanetPointerCancel,
}: {
  phase: GamePhase;
  orbitPlanetsFrontFirst: PlanetOnOrbit[];
  frontPlanet: PlanetOnOrbit | null;
  pickedPlanet: PlanetOnOrbit | null;
  pickedPlanetUniqueId: number | null;
  secondsUntilGate: number | null;
  activeDrag: PlanetDrag | null;
  orbitStageWidth: number;
  orbitStageElementRef: RefObject<HTMLDivElement | null>;
  orbitPlanetElementsRef: RefObject<Map<number, HTMLElement>>;
  onPlanetClick: (planet: PlanetOnOrbit) => void;
  onPlanetPointerDown: (event: ReactPointerEvent<HTMLButtonElement>, planet: PlanetOnOrbit) => void;
  onPlanetPointerMove: (event: ReactPointerEvent<HTMLButtonElement>) => void;
  onPlanetPointerUp: (event: ReactPointerEvent<HTMLButtonElement>) => void;
  onPlanetPointerCancel: (event: ReactPointerEvent<HTMLButtonElement>) => void;
}) {
  // The drawn orbit path: the same curve the planets ride (see
  // game/orbitPath.ts), in the stage's own pixels, top-left origin.
  const safeStageWidth = Math.max(orbitStageWidth, 1);
  const pathStart = pointOnOrbitPath(0, safeStageWidth);
  const pathEnd = pointOnOrbitPath(1, safeStageWidth);
  const orbitPathData = `M ${pathStart.x} ${ORBIT_STAGE_HEIGHT - pathStart.y} Q ${safeStageWidth * 0.5} ${ORBIT_STAGE_HEIGHT - ORBIT_PEAK_HEIGHT} ${pathEnd.x} ${ORBIT_STAGE_HEIGHT - pathEnd.y}`;

  // The status line over the orbit: what is happening, and what to
  // do next. It also counts down the seconds until the front planet
  // reaches the gate.
  const frontPlanetSeconds = frontPlanet ? secondsUntilGate : null;
  const statusMessage =
    phase === "playing"
      ? activeDrag?.hasMoved
        ? activeDrag.columnUnderPointer !== null
          ? `Drop ${appearanceForColor(activeDrag.color).name} in column ${activeDrag.columnUnderPointer + 1}`
          : `Drag ${appearanceForColor(activeDrag.color).name} to a column`
        : pickedPlanet
          ? `${appearanceForColor(pickedPlanet.color).name} picked — tap a column`
          : frontPlanet
            ? `Tap or drag a planet · gate in ${frontPlanetSeconds !== null ? frontPlanetSeconds : "–"}s`
            : "Next planet rolling in…"
      : "Planets roll in one at a time";

  // Remember a planet's element (or forget it when it leaves), so
  // the animation loop in App.tsx can move it directly.
  const rememberPlanetElement =
    (planetUniqueId: number) => (element: HTMLElement | null) => {
      if (element) {
        orbitPlanetElementsRef.current.set(planetUniqueId, element);
      } else {
        orbitPlanetElementsRef.current.delete(planetUniqueId);
      }
    };

  return (
    <section aria-label="Your orbit of planets" className="mt-1 shrink-0 px-1">
      <div className="flex h-[26px] items-center justify-between gap-3">
        <p className="flex shrink-0 items-center gap-2 text-[11px] font-black tracking-[0.34em] text-[#e8c766] uppercase">
          <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-[#e9c558] shadow-[0_0_8px_rgba(240,188,46,0.9)]" />
          Your orbit
        </p>
        <p className="line-clamp-2 text-right text-[13px] leading-[16px] font-semibold text-[var(--dim)]" aria-live="polite">
          {statusMessage}
        </p>
      </div>
      <div ref={orbitStageElementRef} className="relative h-[92px] overflow-hidden [contain:layout_paint]">
        {/* Two faint tilted ellipses: distant orbital rings */}
        <svg
          className="absolute inset-0 h-full w-full"
          viewBox="0 0 100 40"
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          <g fill="none" stroke="#7dd3fc">
            <ellipse cx="50" cy="24" rx="52" ry="17" strokeWidth="0.18" opacity="0.20" transform="rotate(-4 50 24)" />
            <ellipse cx="50" cy="24" rx="56" ry="20" strokeWidth="0.15" opacity="0.12" transform="rotate(3 50 24)" />
          </g>
        </svg>
        {/* The orbital path the planets roll: a dotted arc of
            starlight drawn from the very curve the planets ride, so
            the line and the ride never disagree */}
        {orbitStageWidth > 1 && (
          <svg
            className="absolute inset-0 h-full w-full"
            viewBox={`0 0 ${orbitStageWidth} ${ORBIT_STAGE_HEIGHT}`}
            preserveAspectRatio="none"
            aria-hidden="true"
          >
            <path d={orbitPathData} fill="none" stroke="#e9c558" strokeWidth="3" opacity="0.16" />
            <path d={orbitPathData} fill="none" stroke="#bfdbfe" strokeWidth="2" strokeLinecap="round" strokeDasharray="0.1 7" opacity="0.9" />
          </svg>
        )}
        {/* Entry star, at the path's exact starting point */}
        <span aria-hidden="true" className="absolute bottom-8 left-[5.5%] h-2 w-2 -translate-x-1/2 rounded-full bg-[#bfdbfe] shadow-[0_0_10px_rgba(125,211,252,0.95)]" />

        {/* ----- THE GATE ----- */}
        <div aria-hidden="true" className="absolute top-1/2 right-0 h-[88px] w-[88px]" style={{ transform: "translate(31px, -50%)" }}>
          <div
            className="absolute inset-0 rounded-full"
            style={{ backgroundImage: "radial-gradient(circle, transparent 52%, rgba(233,197,88,0.32) 76%, transparent 92%)" }}
          />
          {/* The swirling disc, turning one way */}
          <div className="portal-spin absolute inset-[7px] overflow-hidden rounded-full">
            <svg viewBox="0 0 100 100" className="block h-full w-full">
              <circle cx="50" cy="50" r="50" fill="#0a0602" />
              {PORTAL_SPIRAL_DOTS.map((dot, dotIndex) => (
                <circle key={dotIndex} cx={dot.centerX} cy={dot.centerY} r={dot.radius} fill={dot.fillColor} opacity={dot.opacity} />
              ))}
            </svg>
          </div>
          <div className="absolute inset-[7px] rounded-full shadow-[inset_0_0_16px_rgba(0,0,0,0.85)]" />
          {/* The bright breathing core */}
          <div
            className="portal-breathe absolute top-1/2 left-1/2 h-[34px] w-[34px] -translate-x-1/2 -translate-y-1/2 rounded-full"
            style={{ backgroundImage: "radial-gradient(circle, rgba(255,252,240,0.95) 0%, rgba(247,224,138,0.5) 45%, transparent 72%)" }}
          />
          {/* The SGT symbol, faint at the portal's heart */}
          <img
            src={sgtSymbol}
            alt=""
            className="portal-sym-sway absolute top-1/2 left-1/2 w-[36px] opacity-55 [filter:drop-shadow(0_0_6px_rgba(0,0,0,0.65))]"
          />
          {/* The polished gold ring, turning slowly the other way */}
          <div
            className="portal-spin-slow absolute inset-0 rounded-full"
            style={{
              backgroundImage:
                "conic-gradient(from 210deg, #8a6408, #f5c542 12%, #fff0b8 22%, #c9971c 38%, #8a6408 55%, #e9c558 72%, #fff0b8 82%, #8a6408 100%)",
              WebkitMaskImage: "radial-gradient(closest-side, transparent 79%, black 80%)",
              maskImage: "radial-gradient(closest-side, transparent 79%, black 80%)",
            }}
          />
        </div>

        {/* ----- THE PLANETS ON THE ORBIT ----- */}
        {orbitPlanetsFrontFirst.map((planet, planetIndex) => {
          const isPicked = pickedPlanetUniqueId === planet.uniqueId;
          const isFront = frontPlanet?.uniqueId === planet.uniqueId;
          const showsDangerGlow =
            isFront && frontPlanetSeconds !== null && frontPlanetSeconds <= 2 && phase === "playing";
          // The planet's starting position on the curve. After this
          // first draw, the animation loop in App.tsx rewrites the
          // transform directly, sixty times a second.
          const planetStyle = {
            transform: transformForOrbitPlanet(planet.progress, orbitStageWidth, isPicked),
            zIndex: isPicked ? 3 : isFront ? 2 : 1,
          } as const;
          const planetArtwork = (
            <span className={`orbit-in relative block h-[60px] ${planet.color === GOLD_SATURN_COLOR ? "w-[86px]" : "w-[72px]"}`}>
              {(isPicked || showsDangerGlow) && (
                <span
                  aria-hidden="true"
                  className="halo-breathe absolute top-1/2 left-1/2 h-[62px] w-[62px] -translate-x-1/2 -translate-y-1/2 rounded-full"
                  style={{
                    backgroundImage:
                      showsDangerGlow && !isPicked
                        ? "radial-gradient(circle, rgba(239,68,68,0.5) 0%, transparent 68%)"
                        : "radial-gradient(circle, rgba(240,188,46,0.55) 0%, transparent 68%)",
                  }}
                />
              )}
              <PlanetPicture color={planet.color} />
              {isPicked && (
                <span aria-hidden="true" className="absolute top-1/2 left-1/2 h-16 w-16 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-[#ffe9a8]" />
              )}
            </span>
          );
          if (phase !== "playing") {
            // Before the game starts (and after it ends) the planets
            // are just scenery — no buttons, nothing to tap.
            return (
              <div
                key={planet.uniqueId}
                ref={rememberPlanetElement(planet.uniqueId)}
                aria-hidden="true"
                className="orbit-planet absolute bottom-1.5 left-0"
                style={planetStyle}
              >
                {planetArtwork}
              </div>
            );
          }
          const isBeingDragged = activeDrag?.hasMoved === true && activeDrag.planetUniqueId === planet.uniqueId;
          return (
            <button
              key={planet.uniqueId}
              ref={rememberPlanetElement(planet.uniqueId)}
              type="button"
              onClick={() => onPlanetClick(planet)}
              onPointerDown={(event) => onPlanetPointerDown(event, planet)}
              onPointerMove={onPlanetPointerMove}
              onPointerUp={onPlanetPointerUp}
              onPointerCancel={onPlanetPointerCancel}
              onContextMenu={(event) => event.preventDefault()}
              aria-pressed={isPicked}
              aria-label={`${isPicked ? "Unpick" : "Pick"} ${appearanceForColor(planet.color).colorName} ${appearanceForColor(planet.color).name}, ${planetIndex + 1} of ${orbitPlanetsFrontFirst.length} on the orbit${isFront ? ", nearest the gate" : ""}. Drag it into a column, or pick it and tap a column.`}
              className={`orbit-planet absolute bottom-1.5 left-0 cursor-grab touch-none rounded-full active:cursor-grabbing ${isBeingDragged ? "opacity-30" : ""}`}
              style={planetStyle}
            >
              {planetArtwork}
            </button>
          );
        })}
      </div>
    </section>
  );
}
