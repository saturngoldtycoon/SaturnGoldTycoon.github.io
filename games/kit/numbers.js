// =====================================================================
// NUMBERS — small helpers every game uses
// =====================================================================
export const clamp = (n, low = 0, high = 1) => Math.max(low, Math.min(high, n));
export const mix = (a, b, part) => a + (b - a) * part; // part 0 gives a, part 1 gives b
export const between = (low, high) => low + Math.random() * (high - low);
export const pick = (low, high) => low + Math.floor(Math.random() * (high - low + 1)); // a whole number
export const oneOf = (list) => list[pick(0, list.length - 1)];
export const shuffled = (list) =>
  list
    .map((one) => [Math.random(), one])
    .sort((a, b) => a[0] - b[0])
    .map(([, one]) => one);
export const loadPicture = (file) => {
  const picture = new Image();
  picture.src = file;
  return picture;
};
