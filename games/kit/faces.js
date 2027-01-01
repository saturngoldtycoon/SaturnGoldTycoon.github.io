// =====================================================================
// FACES — Ronald's real emojis, and the rest of the crew, as dots
// =====================================================================
// The two picture files were made from his own emojis and pictures.
// heads-22.png has small heads, and heads-28.png has bigger ones.
import { loadStrip } from "./pixels.js";

const NAMES = ["smug", "hype", "angry", "dizzy", "sleepy", "gamer", "cody", "dusty", "harrison", "curia"];
const strips = {};
// name is one of NAMES. size is 22 or 28.
export function face(name, size = 22) {
  strips[size] ??= loadStrip(`../kit/crew/heads-${size}.png`, size, NAMES.length);
  return strips[size][NAMES.indexOf(name)];
}
