// =====================================================================
// STAND — little cardboard people on a real 3D table
// =====================================================================
// Pup Quoin and The Gold Standard both use this. The pictures are Ronald's own
// crew, cut out like stickers, with a white edge and a wooden foot, standing in
// a room with real lights and real shadows.
import * as THREE from "three";

const PORTAL = "../immortal-portal/room/materials/"; // the same wood, stone and cloth as Immortal Portal
const loader = new THREE.TextureLoader();
const textures = new Map();
// One picture of a material: part is "color", "bumps" or "shine". It repeats `many` times.
function texture(name, part, many) {
  const id = `${name}-${part}-${many}`;
  if (!textures.has(id)) {
    const one = loader.load(`${PORTAL}${name}-${part}.webp`);
    one.wrapS = one.wrapT = THREE.RepeatWrapping;
    one.repeat.set(many, many);
    one.anisotropy = 8;
    if (part === "color") one.colorSpace = THREE.SRGBColorSpace;
    textures.set(id, one);
  }
  return textures.get(id);
}
// material("wood") is wood. material("marble", 2, { color: "#aac" }) is bluish marble, repeated twice.
export const material = (name, many = 1, more = {}) =>
  new THREE.MeshStandardMaterial({
    map: texture(name, "color", many),
    normalMap: texture(name, "bumps", many),
    roughnessMap: texture(name, "shine", many),
    ...more,
  });
export const plain = (color, more = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.6, ...more });
export const glow = (color, strength = 1) =>
  new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(strength), toneMapped: false });

// ----- THE STAGE: a canvas under the kit's own canvas -----
export function createStage() {
  const canvas = document.createElement("canvas");
  canvas.id = "stage";
  document.body.prepend(canvas);
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance" });
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(30, 1, 0.5, 200);
  const size = { wide: 0, high: 0 };
  return {
    renderer,
    scene,
    camera,
    fit(wide, high) {
      if (size.wide === wide && size.high === high) return false;
      Object.assign(size, { wide, high });
      renderer.setPixelRatio(Math.min(2, devicePixelRatio || 1));
      renderer.setSize(wide, high);
      camera.aspect = wide / high;
      camera.updateProjectionMatrix();
      return true;
    },
    show: () => renderer.render(scene, camera),
    // From a place in the room to a place on the screen.
    toScreen(x, y, z) {
      const at = new THREE.Vector3(x, y, z).project(camera);
      return { x: ((at.x + 1) / 2) * size.wide, y: ((1 - at.y) / 2) * size.high };
    },
  };
}

// ----- CUTOUTS -----
// Loads one of the crew and draws it with a white sticker edge.
const EDGE = 6;
export function cutout(name, { edge = "#fffdf6" } = {}) {
  const paper = document.createElement("canvas");
  paper.width = paper.height = 512;
  const picture = new THREE.CanvasTexture(paper);
  picture.colorSpace = THREE.SRGBColorSpace;
  picture.anisotropy = 8;
  const image = new Image();
  image.onload = () => {
    const pen = paper.getContext("2d");
    const zoom = Math.min((512 - EDGE * 2) / image.width, (512 - EDGE * 2) / image.height);
    const w = image.width * zoom,
      h = image.height * zoom,
      x = (512 - w) / 2,
      y = 512 - h - 2;
    // Draw it all around itself, paint that white, then put the real one on top.
    for (let i = 0; i < 28; i++)
      pen.drawImage(image, x + Math.cos(i * 0.2244) * EDGE, y + Math.sin(i * 0.2244) * EDGE, w, h);
    pen.globalCompositeOperation = "source-in";
    pen.fillStyle = edge;
    pen.fillRect(0, 0, 512, 512);
    pen.globalCompositeOperation = "source-over";
    pen.drawImage(image, x, y, w, h);
    picture.needsUpdate = true;
  };
  image.src = `../kit/crew/${name}.webp`;
  return picture;
}
const card = new THREE.PlaneGeometry(1, 1).translate(0, 0.5, 0);
// A standing cutout. group is what you move. lean tips the picture back, toward the camera.
export function createStandee(name, { size = 1, foot = "#8a5a33" } = {}) {
  const group = new THREE.Group();
  const tilt = new THREE.Group(); // wobbles when it walks
  const looks = {};
  const skin = new THREE.MeshStandardMaterial({
    alphaTest: 0.5,
    alphaToCoverage: true, // smooth edges
    roughness: 0.55,
    side: THREE.DoubleSide,
    emissiveIntensity: 0.42,
    emissive: "#ffffff",
  });
  const picture = new THREE.Mesh(card, skin);
  picture.castShadow = true;
  picture.scale.setScalar(size);
  const standee = {
    group,
    tilt,
    picture,
    // Changes which picture it shows, like another emoji.
    wear(which) {
      looks[which] ??= cutout(which);
      skin.map = skin.emissiveMap = looks[which];
      picture.customDepthMaterial = new THREE.MeshDepthMaterial({
        depthPacking: THREE.RGBADepthPacking,
        map: looks[which],
        alphaTest: 0.5,
      });
      skin.needsUpdate = true;
    },
  };
  standee.wear(name);
  tilt.add(picture);
  group.add(tilt);
  if (foot) {
    const wood = new THREE.Mesh(
      new THREE.CylinderGeometry(size * 0.3, size * 0.34, size * 0.09, 28),
      plain(foot),
    );
    wood.position.y = size * 0.045;
    wood.castShadow = wood.receiveShadow = true;
    group.add(wood);
    picture.position.y = size * 0.06;
  }
  return standee;
}
export { THREE };
