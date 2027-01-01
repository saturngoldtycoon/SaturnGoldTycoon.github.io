// =====================================================================
// PAPERS — drawing on paper and canvas
// =====================================================================
import * as THREE from "three";

export const lettering = (size) => `700 ${size}px TitleLetters, Georgia, serif`;

// Make a sheet of any size and draw on it.
export function sheet(wide, high, draw) {
  const canvas = document.createElement("canvas"); canvas.width = wide; canvas.height = high;
  draw(canvas.getContext("2d"), wide, high);
  return canvas;
}
// The same sheet, ready to go on something in the 3D room.
export const paper = (wide, high, draw) => {
  const texture = new THREE.CanvasTexture(sheet(wide, high, draw)); texture.colorSpace = THREE.SRGBColorSpace; texture.anisotropy = 8;
  return texture;
};
// Old, stained paper to draw on.
export function agedPaper(pen, w, h) {
  pen.fillStyle = "#cfbf95"; pen.fillRect(0, 0, w, h);
  for (let i = 0; i < 260; i++) { pen.fillStyle = `rgba(${Math.random() < 0.5 ? "96,62,22" : "255,244,210"},${Math.random() * 0.045})`; pen.beginPath(); pen.arc(Math.random() * w, Math.random() * h, 10 + Math.random() * w * 0.13, 0, 7); pen.fill(); }
  const edge = pen.createRadialGradient(w / 2, h / 2, h * 0.36, w / 2, h / 2, h * 0.75); edge.addColorStop(0, "rgba(70,40,12,0)"); edge.addColorStop(1, "rgba(60,32,8,.55)"); pen.fillStyle = edge; pen.fillRect(0, 0, w, h);
}
// Dark, cracked oil paint, for the background of a painting.
export function oilPaint(pen, w, h) {
  const light = pen.createRadialGradient(w / 2, h * 0.42, w * 0.05, w / 2, h * 0.5, w * 0.8); light.addColorStop(0, "#6d4a26"); light.addColorStop(0.5, "#33210f"); light.addColorStop(1, "#0f0905"); pen.fillStyle = light; pen.fillRect(0, 0, w, h);
  for (let i = 0; i < 420; i++) { const x = Math.random() * w, y = Math.random() * h, long = w * (0.02 + Math.random() * 0.07), a = Math.random() * 7; pen.strokeStyle = `rgba(${Math.random() < 0.5 ? "210,150,80" : "8,4,2"},${Math.random() * 0.13})`; pen.lineWidth = 2 + Math.random() * w * 0.012; pen.beginPath(); pen.moveTo(x, y); pen.lineTo(x + Math.cos(a) * long, y + Math.sin(a) * long); pen.stroke(); }
}

// Glowing numbers. show("42") changes them everywhere they are used.
export function createNumbers() {
  const digits = document.createElement("canvas"); digits.width = 256; digits.height = 88;
  const pen = digits.getContext("2d"), picture = new THREE.CanvasTexture(digits); picture.colorSpace = THREE.SRGBColorSpace;
  let showing = null;
  return {
    surface: new THREE.MeshBasicMaterial({ map: picture, color: new THREE.Color(1.5, 1.5, 1.5) }),
    show(words) {
      if (words === showing) return; showing = words;
      pen.shadowBlur = 0; pen.fillStyle = "#120603"; pen.fillRect(0, 0, 256, 88); pen.fillStyle = "#ff7a2a"; pen.shadowColor = "#ff4a10"; pen.shadowBlur = 14;
      pen.font = "700 72px ui-monospace, Menlo, monospace"; pen.textAlign = "center"; pen.textBaseline = "middle"; pen.fillText(words, 128, 48); picture.needsUpdate = true;
    },
  };
}
