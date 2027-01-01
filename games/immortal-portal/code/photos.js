// =====================================================================
// PHOTOS — real pictures of the room, taken inside the game
// =====================================================================
// Found photographs and paintings are not drawings. The game puts things
// where they need to be, takes a picture, and hands you the print.
import * as THREE from "three";
import { sheet, lettering } from "./papers.js";

const SIZE = 512, EDGE = 34; // the picture, and the white edge around it

// An empty instant photo, waiting for its picture.
export const blankPhoto = (paperColor = "#e9e1cc") => sheet(580, 680, (pen, w, h) => {
  pen.fillStyle = paperColor; pen.fillRect(0, 0, w, h);
  for (let i = 0; i < 60; i++) { pen.fillStyle = `rgba(110,80,40,${Math.random() * 0.05})`; pen.beginPath(); pen.arc(Math.random() * w, Math.random() * h, Math.random() * 70, 0, 7); pen.fill(); }
  pen.fillStyle = "#1a130c"; pen.fillRect(EDGE, EDGE, SIZE, SIZE);
});

// Take one picture after another, then call finish() to put the film away.
export function createPhotographer(renderer) {
  const film = new THREE.WebGLRenderTarget(SIZE, SIZE, { type: THREE.HalfFloatType }), print = new THREE.WebGLRenderTarget(SIZE, SIZE), dots = new Uint8Array(SIZE * SIZE * 4);
  // Warm, faded colors, like an old instant photo.
  const faded = new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms: { film: { value: film.texture } }, vertexShader: "varying vec2 v; void main(){ v = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }",
    fragmentShader: "varying vec2 v; uniform sampler2D film; void main(){ vec3 c = texture2D(film, v).rgb * 7.0; c = c / (c + 0.75); c = pow(c, vec3(0.78)); float gray = dot(c, vec3(0.3, 0.59, 0.11)); c = mix(vec3(gray), c, 0.72) * vec3(1.06, 0.98, 0.84) + vec3(0.05, 0.035, 0.02); vec2 d = v - 0.5; gl_FragColor = vec4(c * (1.0 - dot(d, d) * 0.9), 1.0); }" });
  const stage = new THREE.Scene(), flat = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), camera = new THREE.PerspectiveCamera(40, 1, 0.05, 60), glass = new THREE.PlaneGeometry(2, 2);
  stage.add(new THREE.Mesh(glass, faded));
  return {
    // from and to are 3D positions. wide is how much the camera sees, in degrees.
    take(scene, canvas, from, to, wide) {
      camera.position.copy(from); camera.fov = wide; camera.updateProjectionMatrix(); camera.lookAt(to); camera.updateMatrixWorld();
      renderer.setRenderTarget(film); renderer.render(scene, camera); renderer.setRenderTarget(print); renderer.render(stage, flat); renderer.readRenderTargetPixels(print, 0, 0, SIZE, SIZE, dots);
      const pen = canvas.getContext("2d"), photo = pen.createImageData(SIZE, SIZE);
      for (let y = 0; y < SIZE; y++) photo.data.set(dots.subarray((SIZE - 1 - y) * SIZE * 4, (SIZE - y) * SIZE * 4), y * SIZE * 4); // photos come out upside down
      pen.putImageData(photo, EDGE, EDGE); renderer.setRenderTarget(null);
    },
    finish() { film.dispose(); print.dispose(); faded.dispose(); glass.dispose(); },
  };
}

// A dark table with one warm lamp, for painting things on.
export function setTable(environment, wood) {
  const studio = new THREE.Scene(), top = wood.clone(), table = new THREE.Mesh(new THREE.BoxGeometry(3, 0.04, 1.1), top);
  top.lightMap = null; top.envMapIntensity = 0.12; table.position.y = -0.02; studio.environment = environment; studio.environmentIntensity = 0.35; studio.add(table);
  const lamp = new THREE.PointLight("#ffd9a0", 1.5, 5, 1.6); lamp.position.set(-0.7, 0.95, 0.75); studio.add(lamp);
  return { studio, finish: () => { table.geometry.dispose(); top.dispose(); } };
}

// The number under a picture.
export function writeBelow(canvas, words, color = "#4a1f12") {
  const ink = canvas.getContext("2d"); ink.fillStyle = color; ink.font = lettering(84); ink.textAlign = "center"; ink.textBaseline = "middle"; ink.fillText(words, 290, 616);
}
