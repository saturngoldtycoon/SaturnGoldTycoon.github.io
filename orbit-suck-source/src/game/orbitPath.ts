// =====================================================================
// ORBIT PATH — the curve the planets ride, and the portal's face
// =====================================================================
//
// The orbit at the bottom of the screen is one smooth curve (a
// "quadratic Bézier" — a curve defined by a start point, an end
// point, and one middle point that bends it). The important idea:
// the drawn dotted line and the moving planets use THIS SAME math,
// so a planet sits exactly ON the line it appears to follow. (An old
// version drew one curve but moved the planets on a different one,
// so they floated off the path and arrived beside the gate instead
// of into it.)
//
// Coordinates here are "stage pixels": the orbit strip is 92 pixels
// tall, and heights are measured UP from the bottom of the strip.
// The curve starts at the entry star on the left and ends at the
// gate's centre on the right; the gate on screen is positioned so
// its centre is that exact end point.

// The orbit strip's height, in pixels.
export const ORBIT_STAGE_HEIGHT = 92;

// A planet's centre height at the entry point (the planet sits 6px
// above the strip's bottom edge, and the planet box is 60px tall, so
// its centre is 6 + 30 = 36px up).
const ORBIT_ENTRY_HEIGHT = 36;

// The height of the curve's bending point: a gentle arc, never a kink.
export const ORBIT_PEAK_HEIGHT = 80;

// Where is a planet that has travelled "progress" of the way along
// the orbit (0 = entry, 1 = the gate), on a stage "stageWidth"
// pixels wide? Returns the point in stage pixels.
export function pointOnOrbitPath(
  progress: number,
  stageWidth: number,
): { x: number; y: number } {
  const startX = stageWidth * 0.055;
  const bendX = stageWidth * 0.5;
  const gateX = stageWidth - 13; // the gate's centre
  const startY = ORBIT_ENTRY_HEIGHT;
  const bendY = ORBIT_PEAK_HEIGHT;
  const gateY = ORBIT_STAGE_HEIGHT / 2; // the gate's centre
  const remaining = 1 - progress;
  return {
    x:
      remaining * remaining * startX +
      2 * remaining * progress * bendX +
      progress * progress * gateX,
    y:
      remaining * remaining * startY +
      2 * remaining * progress * bendY +
      progress * progress * gateY,
  };
}

// The full on-screen position ("transform") for a planet on the
// orbit: on the curve, centred, lifted slightly when it is the picked
// planet, and shrinking into the gate over the last stretch so it is
// sucked into the portal instead of vanishing beside it.
export function transformForOrbitPlanet(
  progress: number,
  stageWidth: number,
  isPicked: boolean,
): string {
  const point = pointOnOrbitPath(progress, stageWidth);
  const suckScale =
    progress > 0.9 ? Math.max(0.16, 1 - ((progress - 0.9) / 0.1) * 0.84) : 1;
  const upwardShift = -(point.y - ORBIT_ENTRY_HEIGHT) - (isPicked ? 8 : 0);
  return `translate3d(${point.x}px, ${upwardShift}px, 0) translateX(-50%) scale(${suckScale})`;
}

// ----- THE PORTAL'S SWIRLING FACE -----

// The gate's swirling disc, generated once when the game loads:
// three spiral arms of gold sparks winding into the centre — the
// same portal face Immortal Portal uses, drawn here as dots. Each
// dot knows its position, size, color and brightness.
export type PortalSpiralDot = {
  centerX: number;
  centerY: number;
  radius: number;
  fillColor: string;
  opacity: number;
};

export const PORTAL_SPIRAL_DOTS: PortalSpiralDot[] = (() => {
  const dots: PortalSpiralDot[] = [];
  for (let arm = 0; arm < 3; arm++) {
    for (let step = 0; step < 30; step++) {
      const angle = arm * 2.094 + step * 0.155;
      const distanceFromCenter = 3.5 + step * 1.5;
      dots.push({
        centerX: 50 + Math.cos(angle) * distanceFromCenter,
        centerY: 50 + Math.sin(angle) * distanceFromCenter,
        radius: Math.max(0.7, 3.6 - step * 0.095),
        fillColor: `rgb(255, ${205 + (step % 5) * 8}, ${80 + (step % 4) * 22})`,
        opacity: Math.max(0.12, 0.95 - step / 32),
      });
    }
  }
  return dots;
})();
