// =====================================================================
// PLANET ARTWORK — shows one planet
// =====================================================================
// "memo" means: don't draw it again unless it changed. That keeps the
// orbit rolling smoothly. fitsInCell: on the board they are a bit bigger.
import { memo } from "react";
import { appearanceForColor } from "../game/planetTypes";

export const PlanetPicture = memo(function PlanetPicture({ color, fitsInCell = false }: { color: number; fitsInCell?: boolean }) {
  const { name, colorName, picture } = appearanceForColor(color);
  return <img src={picture} alt={`${colorName} ${name}`} draggable={false} className={`block h-full w-full object-contain select-none ${fitsInCell ? "scale-112" : ""}`} />;
});
