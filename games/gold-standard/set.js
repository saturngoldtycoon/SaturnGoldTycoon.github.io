// =====================================================================
// SET — the six sets, the stars, the lights and the effects, in 3D
// =====================================================================
// The star stands at 0, 0, 0. Across is x, up is y, and z comes toward you.
import { THREE, material, plain, glow, createStage, createStandee } from "../kit/stand.js";
import { mix, clamp, between } from "../kit/numbers.js";

const stage = createStage();
const { scene, camera, renderer } = stage;
export const toScreen = stage.toScreen;
scene.background = new THREE.Color("#060509");
const box = new THREE.BoxGeometry(1, 1, 1);
const round = new THREE.CylinderGeometry(1, 1, 1, 32);
const ball = new THREE.SphereGeometry(1, 28, 20);
let set = null; // everything that belongs to this place
let moving = []; // things on the set that move by themselves

const skin = (one) => (typeof one === "string" ? plain(one) : one);
function put(shape, look, [x, y, z], [w, h, d], turn = [0, 0, 0]) {
  const mesh = new THREE.Mesh(shape, skin(look));
  mesh.position.set(x, y, z);
  mesh.scale.set(w, h, d);
  mesh.rotation.set(...turn);
  mesh.castShadow = mesh.receiveShadow = !mesh.material.isMeshBasicMaterial;
  set.add(mesh);
  return mesh;
}
const block = (look, at, size, turn) => put(box, look, at, size, turn);
const pole = (look, at, r, tall, turn) => put(round, look, at, [r, tall, r], turn);
const orb = (look, at, r) => put(ball, look, at, [r, r, r]);
const gold = () => plain("#e0ad3a", { metalness: 0.85, roughness: 0.3 });
const bulb = () => glow("#ffd27a", 1.5);
const repeat = (many, make) => Array.from({ length: many }, (_, i) => make(i, many > 1 ? i / (many - 1) : 0));

// Cloth that hangs in folds.
function curtain(color, x, y, z, wide, high) {
  const cloth = new THREE.PlaneGeometry(wide, high, 60, 1);
  const spots = cloth.attributes.position;
  for (let i = 0; i < spots.count; i++) spots.setZ(i, Math.sin(spots.getX(i) * 9) * 0.11);
  cloth.computeVertexNormals();
  const mesh = new THREE.Mesh(cloth, material("velvet", 2, { color, side: THREE.DoubleSide }));
  mesh.position.set(x, y, z);
  mesh.castShadow = mesh.receiveShadow = true;
  set.add(mesh);
  return mesh;
}
// A big painted cloth at the back. paint draws on a 1024 by 512 page.
function backdrop(paint, { wide = 15, high = 7.5, y = 3.2, z = -4.2, shine = 0.75 } = {}) {
  const page = document.createElement("canvas");
  page.width = 1024;
  page.height = 512;
  paint(page.getContext("2d"));
  const picture = new THREE.CanvasTexture(page);
  picture.colorSpace = THREE.SRGBColorSpace;
  const mesh = new THREE.Mesh(
    new THREE.PlaneGeometry(wide, high),
    new THREE.MeshBasicMaterial({ map: picture, color: new THREE.Color().setScalar(shine) }),
  );
  mesh.position.set(0, y, z);
  set.add(mesh);
  return mesh;
}
function sky(pen, colors) {
  const fade = pen.createLinearGradient(0, 0, 0, 512);
  colors.forEach((color, i) => fade.addColorStop(i / (colors.length - 1), color));
  pen.fillStyle = fade;
  pen.fillRect(0, 0, 1024, 512);
}
const circle = (pen, x, y, r, color) => {
  pen.fillStyle = color;
  pen.beginPath();
  pen.arc(x, y, r, 0, 7);
  pen.fill();
};
function hills(pen, low, bump, color, seed) {
  pen.fillStyle = color;
  pen.beginPath();
  pen.moveTo(0, 512);
  for (let x = 0; x <= 1024; x += 8)
    pen.lineTo(x, low + Math.sin(x / 90 + seed) * bump + Math.sin(x / 37 + seed * 3) * bump * 0.3);
  pen.lineTo(1024, 512);
  pen.fill();
}
const floor = (look) => {
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(22, 16), look);
  mesh.rotation.x = -Math.PI / 2;
  mesh.position.z = 1;
  mesh.receiveShadow = true;
  set.add(mesh);
};

// =====================================================================
// THE SIX SETS
// =====================================================================
const SETS = [
  // The Little Theater: red curtains, a painted moon, footlights
  {
    light: "#ffe2b0",
    fill: "#6a4b6e",
    build() {
      floor(material("planks", 5, { color: "#c79a6b" }));
      backdrop((pen) => {
        sky(pen, ["#141a44", "#3a2f74", "#b0527c"]);
        for (let i = 0; i < 90; i++) circle(pen, (i * 397) % 1024, (i * 211) % 300, 1 + (i % 3), "#fff6d8");
        circle(pen, 690, 150, 74, "#fff0c0");
        circle(pen, 664, 130, 14, "#ecd596");
        circle(pen, 716, 176, 20, "#ecd596");
        hills(pen, 350, 34, "#2c2a5e", 1);
        hills(pen, 410, 26, "#1a1a40", 4);
      });
      for (const side of [-1, 1]) {
        curtain("#c22433", side * 4.3, 2.8, -0.6, 2.6, 6);
        curtain("#a81c2c", side * 5.5, 2.8, 0.2, 2.6, 6);
      }
      curtain("#c22433", 0, 5.05, 0.25, 13, 1.3);
      for (let i = 0; i < 9; i++) put(ball, gold(), [-4.8 + i * 1.2, 4.38, 0.36], [0.09, 0.14, 0.09]);
      repeat(11, (i) => {
        block("#2a1a14", [-4 + i * 0.8, 0.07, 2.3], [0.5, 0.16, 0.22]);
        orb(bulb(), [-4 + i * 0.8, 0.17, 2.2], 0.09);
      });
    },
  },
  // The Sound Stage: a living room with no ceiling
  {
    light: "#fff4e0",
    fill: "#7d8fb0",
    build() {
      floor(material("parquet", 5));
      block(material("paint", 2, { color: "#4fa39a" }), [0, 1.9, -3.1], [9.4, 3.8, 0.16]);
      block("#f4efe2", [0, 0.16, -3], [9.4, 0.32, 0.1]);
      // the window, and a city that's only paint
      block("#f4efe2", [-2.6, 2.3, -3.02], [2, 1.7, 0.1]);
      block(glow("#9fd6ff", 0.9), [-2.6, 2.3, -2.98], [1.8, 1.5, 0.06]);
      repeat(5, (i) =>
        block("#5a7ca8", [-3.3 + i * 0.36, 1.85 + (i % 3) * 0.14, -2.94], [0.28, 0.5 + (i % 3) * 0.3, 0.03]),
      );
      block("#f4efe2", [-2.6, 2.3, -2.91], [0.07, 1.6, 0.05]);
      // the sofa
      block("#d9573f", [2.9, 0.45, -2.1], [2.7, 0.55, 1]);
      block("#c94a34", [2.9, 1, -2.55], [2.7, 0.9, 0.3]);
      for (const side of [-1, 1]) block("#c94a34", [2.9 + side * 1.4, 0.65, -2.1], [0.3, 0.75, 1]);
      for (const side of [-1, 1])
        block("#ffd23a", [2.9 + side * 0.7, 0.95, -2.2], [0.55, 0.5, 0.2], [0.3, 0, side * 0.3]);
      // a lamp and a plant
      pole("#2b2b30", [-4.2, 1, -2.4], 0.04, 2);
      put(new THREE.CylinderGeometry(0.28, 0.5, 0.6, 28), glow("#ffe2a0", 1.2), [-4.2, 2.2, -2.4], [1, 1, 1]);
      pole("#e8e0d0", [-1.1, 0.25, -2.6], 0.26, 0.5);
      repeat(8, (i) =>
        put(
          ball,
          "#3d8a4a",
          [-1.1 + Math.cos(i * 0.8) * 0.26, 0.9 + (i % 3) * 0.18, -2.6 + Math.sin(i * 0.8) * 0.22],
          [0.1, 0.42, 0.06],
          [Math.sin(i) * 0.5, i, Math.cos(i) * 0.5],
        ),
      );
      // where the set stops and the studio starts
      block("#17181d", [0, 4.5, -3.6], [22, 3.2, 0.1]);
      for (const side of [-1, 1]) block("#17181d", [side * 7.8, 2, -3.6], [6, 6, 0.1]);
      pole("#3b3d46", [0, 4.5, -1.2], 0.05, 14, [0, 0, Math.PI / 2]);
      repeat(6, (i) => {
        block("#24262d", [-4.5 + i * 1.8, 4.25, -1.2], [0.5, 0.36, 0.4], [0.5, 0, 0]);
        block(glow("#fff2cc", 1.6), [-4.5 + i * 1.8, 4.14, -1], [0.4, 0.26, 0.05], [0.5, 0, 0]);
      });
      const air = block(glow("#ff2c3c", 1.3), [4.9, 4.2, -3.4], [1.5, 0.46, 0.1]);
      moving.push((time) => (air.material.color.setScalar(0).r = Math.sin(time * 3) > -0.6 ? 1.4 : 0.35));
    },
  },
  // The Film Set: a western street that's one plank thick
  {
    light: "#ffd9a0",
    fill: "#a07a6a",
    build() {
      floor(material("sand", 5, { color: "#e8b982" }));
      backdrop((pen) => {
        sky(pen, ["#3f78b8", "#f0b070", "#ffdc9a"]);
        circle(pen, 250, 330, 52, "#fff4cf");
        pen.fillStyle = "#b8603f";
        for (const [x, w, h] of [
          [470, 120, 150],
          [640, 70, 190],
          [820, 160, 120],
        ])
          pen.fillRect(x, 400 - h, w, h);
        hills(pen, 395, 10, "#d08a55", 2);
      });
      const front = (x, wide, tall, color) => {
        block(material("planks", 1, { color }), [x, tall / 2, -2.6], [wide, tall, 0.12]);
        block("#4a2f1f", [x, tall + 0.05, -2.55], [wide + 0.2, 0.14, 0.24]);
        block("#4a2f1f", [x, tall * 0.56, -2.1], [wide + 0.1, 0.08, 1]);
        for (const side of [-1, 1])
          pole("#4a2f1f", [x + side * (wide / 2 - 0.1), tall * 0.28, -1.66], 0.05, tall * 0.56);
        for (const side of [-1, 1])
          block(glow("#ffcf7a", 0.9), [x + side * wide * 0.28, tall * 0.74, -2.52], [wide * 0.17, 0.5, 0.04]);
        for (const side of [-1, 1]) block("#6b452c", [x + side * 0.2, 0.62, -2.5], [0.36, 0.8, 0.06]);
      };
      front(-3.7, 2.7, 3.1, "#d98a5b");
      front(3.8, 2.9, 3.5, "#8fae9a");
      front(0.4, 1.9, 2.5, "#e5c98a");
      for (const [x, z, tall] of [
        [-5.4, -0.6, 1.7],
        [5.6, 0.2, 1.3],
      ]) {
        pole("#3f7d4a", [x, tall / 2, z], 0.17, tall);
        orb("#3f7d4a", [x, tall, z], 0.17);
        for (const side of [-1, 1]) {
          pole("#3f7d4a", [x + side * 0.26, tall * 0.55, z], 0.1, 0.36, [0, 0, Math.PI / 2]);
          pole("#3f7d4a", [x + side * 0.42, tall * 0.55 + 0.24, z], 0.1, 0.5);
        }
      }
      // the track the camera rolls on
      for (const z of [2, 2.5]) block("#7f8694", [0, 0.06, z], [14, 0.05, 0.06]);
      repeat(13, (i) => block("#5a3a26", [-6 + i, 0.03, 2.25], [0.14, 0.05, 0.9]));
      const weed = put(
        new THREE.IcosahedronGeometry(1, 1),
        plain("#a5763f", { wireframe: true }),
        [0, 0.3, 1.2],
        [0.3, 0.3, 0.3],
      );
      moving.push((time) => {
        const along = ((time * 0.9) % 16) - 8;
        weed.position.set(along, 0.32 + Math.abs(Math.sin(time * 4)) * 0.16, 1.3);
        weed.rotation.z = -along * 3;
      });
    },
  },
  // The Rap Video: a gold car, lights that move with the beat, way too many speakers
  {
    light: "#e8d0ff",
    fill: "#5a2f8a",
    build() {
      floor(material("asphalt", 4, { color: "#8a86a6", roughness: 0.25, metalness: 0.3 }));
      const colors = ["#ff2f8e", "#8b4bff", "#22c8ff", "#ffc22e"];
      const wall = repeat(60, (i) =>
        block(glow("#ffffff"), [-5.5 + (i % 12), 0.7 + Math.floor(i / 12) * 1, -3.6], [0.9, 0.9, 0.1]),
      );
      moving.push((time, beat) =>
        wall.forEach((one, i) => {
          const wave = Math.sin(time * 5 + (i % 12) * 0.7) + Math.cos(time * 3 + Math.floor(i / 12));
          one.material.color.set(colors[(Math.floor(time * 2) + (i % 12) + Math.floor(i / 12)) % 4]);
          one.material.color.multiplyScalar(wave > 0.2 ? 0.85 + beat * 0.5 : 0.1);
        }),
      );
      for (const side of [-1, 1])
        repeat(3, (i) => {
          block("#15131c", [side * 5, 0.6 + i * 1.15, -1.7], [1.5, 1.1, 1]);
          const cone = put(
            round,
            "#2f2b3c",
            [side * 5, 0.6 + i * 1.15, -1.18],
            [0.4, 0.06, 0.4],
            [Math.PI / 2, 0, 0],
          );
          put(round, gold(), [side * 5, 0.6 + i * 1.15, -1.14], [0.13, 0.06, 0.13], [Math.PI / 2, 0, 0]);
          moving.push((time, beat) => cone.scale.set(0.4 + beat * 0.06, 0.06, 0.4 + beat * 0.06));
        });
      // the car
      const car = new THREE.Group();
      const body = set;
      body.add(car);
      set = car;
      const paint = () => plain("#e8b52e", { metalness: 0.9, roughness: 0.18 });
      block(paint(), [0, 0.55, 0], [4.3, 0.42, 1.5]);
      block(paint(), [-0.2, 0.93, 0], [2, 0.4, 1.3]);
      block(glow("#22c8ff", 0.35), [-0.2, 0.95, 0.66], [1.8, 0.28, 0.03]);
      for (const x of [-1.35, 1.35]) {
        put(round, "#0c0b10", [x, 0.36, 0.72], [0.36, 0.16, 0.36], [Math.PI / 2, 0, 0]);
        put(
          round,
          plain("#f4f4fa", { metalness: 1, roughness: 0.15 }),
          [x, 0.36, 0.81],
          [0.22, 0.02, 0.22],
          [Math.PI / 2, 0, 0],
        );
      }
      for (const side of [-1, 1]) orb(glow("#fff6d0", 2), [2.16, 0.6, side * 0.55], 0.1);
      block(glow("#8b4bff", 1.6), [0, 0.12, 0], [3.8, 0.03, 1.5]);
      set = body;
      car.position.set(2.1, 0, -1.9);
      car.rotation.y = -0.22;
      moving.push((time, beat) => {
        car.position.y = Math.max(0, Math.sin(time * 3.2)) ** 6 * 0.34;
        car.rotation.z = Math.sin(time * 6.4) * 0.02 * (1 + beat);
      });
    },
  },
  // The Music Hall: gold everywhere, and an organ
  {
    light: "#fff0d0",
    fill: "#7a4a3a",
    build() {
      floor(material("wood", 4, { color: "#b0754a", roughness: 0.35 }));
      block(material("velvet", 3, { color: "#6e1f38" }), [0, 3, -3.9], [16, 8, 0.1]);
      repeat(19, (i, along) => {
        const tall = 2 + Math.abs(along - 0.5) * 3.4;
        pole(gold(), [-3.6 + i * 0.4, 0.7 + tall / 2, -3.3], 0.15, tall);
        put(
          new THREE.ConeGeometry(0.15, 0.3, 20),
          gold(),
          [-3.6 + i * 0.4, 0.58, -3.3],
          [1, 1, 1],
          [Math.PI, 0, 0],
        );
      });
      block("#5a2f1e", [0, 0.3, -3.2], [8, 0.6, 0.7]);
      for (const side of [-1, 1]) {
        pole(material("plaster", 1, { color: "#f2e6cf" }), [side * 5.1, 2.4, -1.4], 0.34, 4.8);
        for (const y of [0.16, 4.7]) block(gold(), [side * 5.1, y, -1.4], [1, 0.3, 1]);
        curtain("#8a1f33", side * 6.4, 2.8, -0.9, 2, 6);
      }
      repeat(25, (i, along) => {
        const turn = Math.PI * along;
        orb(bulb(), [Math.cos(turn) * 5.1, 3.4 + Math.sin(turn) * 1.5, -1.1], 0.09);
      });
      // the chandelier
      const lamp = new THREE.Group();
      const home = set;
      home.add(lamp);
      set = lamp;
      for (const [r, y] of [
        [0.95, 0],
        [0.55, 0.34],
      ]) {
        put(new THREE.TorusGeometry(r, 0.035, 10, 44), gold(), [0, y, 0], [1, 1, 1], [Math.PI / 2, 0, 0]);
        repeat(12, (i) =>
          orb(bulb(), [Math.cos((i * Math.PI) / 6) * r, y + 0.1, Math.sin((i * Math.PI) / 6) * r], 0.055),
        );
      }
      pole(gold(), [0, 1.3, 0], 0.025, 2.4);
      set = home;
      lamp.position.set(0, 3.95, -1.5);
      moving.push((time) => (lamp.rotation.z = Math.sin(time * 0.8) * 0.03));
    },
  },
  // Premiere Night: red carpet, searchlights, a statue of nobody
  {
    light: "#fff6e6",
    fill: "#4a5a9a",
    build() {
      floor(material("slate", 4, { color: "#5a6080", roughness: 0.3 }));
      block(material("carpet", 2, { color: "#d0202f" }), [0, 0.02, 1], [3.4, 0.04, 12]);
      backdrop((pen) => {
        sky(pen, ["#05071a", "#141a48", "#3c2a6a"]);
        for (let i = 0; i < 120; i++) circle(pen, (i * 397) % 1024, (i * 191) % 360, 1 + (i % 2), "#dfe6ff");
        for (let i = 0; i < 26; i++) {
          const tall = 70 + ((i * 53) % 120);
          pen.fillStyle = i % 2 ? "#0d1030" : "#12163c";
          pen.fillRect(i * 40, 512 - tall, 38, tall);
          pen.fillStyle = "#ffd98a";
          for (let k = 0; k < 9; k++)
            if ((i * k) % 3)
              pen.fillRect(i * 40 + 6 + (k % 3) * 11, 512 - tall + 10 + Math.floor(k / 3) * 18, 5, 8);
        }
      });
      const beams = repeat(4, (i) => {
        const beam = put(
          new THREE.ConeGeometry(0.9, 9, 28, 1, true).translate(0, -4.5, 0),
          new THREE.MeshBasicMaterial({
            color: "#cfe0ff",
            transparent: true,
            opacity: 0.13,
            blending: THREE.AdditiveBlending,
            depthWrite: false,
            side: THREE.DoubleSide,
          }),
          [-4.5 + i * 3, 0, -3.7],
          [1, -1, 1],
        );
        return beam;
      });
      moving.push((time) =>
        beams.forEach((beam, i) => (beam.rotation.z = Math.sin(time * 0.5 + i * 1.7) * 0.6)),
      );
      for (const side of [-1, 1])
        repeat(4, (i) => {
          const z = 2.4 - i * 1.5;
          pole(gold(), [side * 2, 0.5, z], 0.045, 1);
          orb(gold(), [side * 2, 1.02, z], 0.08);
          if (i < 3)
            put(
              new THREE.TorusGeometry(0.75, 0.035, 8, 20, Math.PI),
              "#a3152a",
              [side * 2, 0.95, z - 0.75],
              [1, 0.45, 1],
              [Math.PI, Math.PI / 2, 0],
            );
        });
      for (const side of [-1, 1]) {
        // the statue: a gold pup sitting on a film reel
        block("#1a1a22", [side * 4.4, 0.5, -1.8], [1.3, 1, 1.3]);
        put(round, gold(), [side * 4.4, 1.7, -1.8], [0.66, 0.2, 0.66], [Math.PI / 2, 0, 0]);
        repeat(5, (i) =>
          put(
            round,
            "#1a1a22",
            [side * 4.4 + Math.cos(i * 1.257) * 0.38, 1.7 + Math.sin(i * 1.257) * 0.38, -1.69],
            [0.13, 0.03, 0.13],
            [Math.PI / 2, 0, 0],
          ),
        );
        put(ball, gold(), [side * 4.4, 2.72, -1.8], [0.28, 0.42, 0.26]);
        orb(gold(), [side * 4.4, 3.28, -1.72], 0.25);
        for (const ear of [-1, 1])
          put(
            new THREE.ConeGeometry(0.1, 0.3, 14),
            gold(),
            [side * 4.4 + ear * 0.16, 3.55, -1.76],
            [1, 1, 1],
            [0, 0, -ear * 0.3],
          );
      }
    },
  },
];

// =====================================================================
// LIGHTS
// =====================================================================
const key = new THREE.SpotLight("#ffffff", 300, 0, 0.5, 0.6, 2);
key.castShadow = true;
key.shadow.mapSize.set(1024, 1024);
key.shadow.bias = -0.0005;
const wash = new THREE.DirectionalLight("#ffffff", 0.8);
wash.position.set(-3, 6, 8);
const fill = new THREE.HemisphereLight("#8899ff", "#40302a", 1.1);
const warm = new THREE.PointLight("#ff7a1e", 0, 9, 1.6); // for the fire
warm.position.set(0, 1, 1);
scene.add(key, key.target, wash, fill, warm);
let here = SETS[0];
export function buildSet(number) {
  if (set) scene.remove(set);
  set = new THREE.Group();
  scene.add(set);
  moving = [];
  here = SETS[number];
  here.build();
  fill.color.set(here.fill).lerp(new THREE.Color("#ffffff"), 0.35);
}
// How the light feels for every way to play it.
const MOOD_LIGHT = {
  loud: { color: "#ffb02e", power: 420 },
  funny: { color: "#fff2c0", power: 340 },
  tender: { color: "#ff9fb8", power: 250 },
  scary: { color: "#6dff9a", power: 230 },
};

// =====================================================================
// THE STARS
// =====================================================================
const SIZE = { harrison: 2.5, dusty: 2.3, cody: 2, curia: 2.7 };
const stars = {};
for (const [name, size] of Object.entries(SIZE)) {
  const one = createStandee(name === "dusty" ? "dusty-walks" : name, { size, foot: "#3a2a20" });
  one.group.visible = false;
  one.along = -9; // where it is now. It walks on and off.
  scene.add(one.group);
  stars[name] = one;
}
// How each one moves. part goes around and around with the music.
const MOVES = {
  loud: (time) => ({
    y: Math.abs(Math.sin(time * 6)) * 0.42,
    lean: Math.sin(time * 6) * 0.14,
    wide: 1 + Math.abs(Math.sin(time * 6)) * 0.08,
  }),
  funny: (time) => ({
    x: Math.sin(time * 2.6) * 0.8,
    lean: Math.sin(time * 5.2) * 0.34,
    y: Math.abs(Math.sin(time * 5.2)) * 0.12,
    turn: Math.sin(time * 1.1) > 0.82 ? time * 12 : 0,
  }),
  tender: (time) => ({ x: Math.sin(time * 0.9) * 0.3, lean: Math.sin(time * 0.9) * 0.1 }),
  scary: (time) => ({
    z: 0.5 + Math.sin(time * 0.8) * 0.7,
    lean: Math.sin(time * 23) * 0.02,
    tall: 1 + Math.sin(time * 0.8) * 0.1,
  }),
  still: (time) => ({ lean: Math.sin(time * 1.6) * 0.02 }),
};
function moveStars(time, seconds, who, how, isRolling) {
  for (const [name, one] of Object.entries(stars)) {
    const isOn = name === who;
    const goal = isOn ? 0 : one.along < 0 ? -9 : 9;
    if (isOn && Math.abs(one.along) > 8.9) one.along = Math.random() < 0.5 ? -8 : 8;
    one.along += (goal - one.along) * Math.min(1, seconds * (isOn ? 5 : 4));
    one.group.visible = Math.abs(one.along) < 8.5;
    const {
      x = 0,
      y = 0,
      z = 0,
      lean = 0,
      wide = 1,
      tall = 1,
      turn = 0,
    } = MOVES[isRolling ? how : "still"](time);
    const isWalking = Math.abs(one.along - goal) > 0.3;
    one.group.position.set(
      one.along + x,
      y + (isWalking ? Math.abs(Math.sin(time * 14)) * 0.15 : 0),
      z + 0.3,
    );
    one.tilt.rotation.z = lean;
    one.tilt.rotation.y = turn;
    one.picture.scale.set(SIZE[name] * wide, SIZE[name] * tall, 1);
  }
}

// =====================================================================
// EFFECTS: fog, confetti, fire and rain
// =====================================================================
const MANY = 190;
const bits = new THREE.InstancedMesh(
  new THREE.PlaneGeometry(1, 1),
  new THREE.MeshBasicMaterial({ side: THREE.DoubleSide, transparent: true, opacity: 0.95 }),
  MANY,
);
bits.frustumCulled = false;
scene.add(bits);
const seeds = repeat(MANY, () => [Math.random(), Math.random(), Math.random(), Math.random()]);
const paper = ["#ff4f6d", "#ffd23a", "#4fd67a", "#3fa9ff", "#b56bff", "#ffffff"].map(
  (color) => new THREE.Color(color),
);
const water = new THREE.Color("#a8d4ff");
const spot = new THREE.Object3D();

// A soft round puff, for fog and flames.
const puffPicture = (() => {
  const page = document.createElement("canvas");
  page.width = page.height = 128;
  const pen = page.getContext("2d");
  const fade = pen.createRadialGradient(64, 64, 4, 64, 64, 64);
  fade.addColorStop(0, "rgba(255,255,255,.9)");
  fade.addColorStop(0.5, "rgba(255,255,255,.35)");
  fade.addColorStop(1, "rgba(255,255,255,0)");
  pen.fillStyle = fade;
  pen.fillRect(0, 0, 128, 128);
  return new THREE.CanvasTexture(page);
})();
const puff = (color, more = {}) => {
  const one = new THREE.Sprite(
    new THREE.SpriteMaterial({ map: puffPicture, color, transparent: true, depthWrite: false, ...more }),
  );
  scene.add(one);
  return one;
};
const fog = repeat(26, () => puff("#dfe6f5", { opacity: 0 }));
const flames = repeat(44, () => puff("#ff8a1e", { opacity: 0, blending: THREE.AdditiveBlending }));
const pots = [-2.5, 2.5].map((x) => {
  const pot = new THREE.Mesh(
    new THREE.CylinderGeometry(0.34, 0.24, 0.34, 26),
    plain("#26262c", { metalness: 0.7, roughness: 0.4 }),
  );
  pot.position.set(x, 0.17, 0.5);
  pot.castShadow = true;
  scene.add(pot);
  return pot;
});
const much = { fog: 0, confetti: 0, fire: 0, rain: 0 }; // how much of each there is right now, 0 to 1
function moveEffects(time, seconds, what) {
  for (const kind of Object.keys(much))
    much[kind] = clamp(much[kind] + (kind === what ? seconds * 1.8 : -seconds * 2.4));
  fog.forEach((one, i) => {
    const along = ((i * 0.77 + time * (0.3 + (i % 3) * 0.12)) % 13) - 6.5;
    one.position.set(along, 0.25 + (i % 4) * 0.2, -1.6 + (i % 7) * 0.62);
    one.scale.setScalar(2.6 + (i % 3) * 0.8);
    one.material.opacity = much.fog * 0.42 * (1 - Math.abs(along) / 7);
  });
  flames.forEach((one, i) => {
    const age = (time * (1.3 + (i % 5) * 0.12) + i * 0.37) % 1;
    const side = i % 2 ? 1 : -1;
    one.position.set(side * 2.5 + Math.sin(i * 9 + time * 5) * 0.16 * (1 - age), 0.34 + age * 1.5, 0.5);
    one.scale.setScalar((1 - age) * 0.85 + 0.08);
    one.material.color.setHSL(0.03 + (1 - age) * 0.09, 1, 0.55);
    one.material.opacity = much.fire * (1 - age) * 0.95;
  });
  for (const pot of pots) pot.visible = much.fire > 0.02;
  warm.intensity = much.fire * (22 + Math.sin(time * 21) * 5 + Math.sin(time * 13) * 4);
  const isRain = much.rain > much.confetti;
  const strong = Math.max(much.rain, much.confetti);
  bits.visible = strong > 0.01;
  if (!bits.visible) return;
  seeds.forEach(([a, b, c, d], i) => {
    const fall = (b + time * (isRain ? 1.5 + c * 0.4 : 0.2 + c * 0.12)) % 1;
    spot.position.set(
      (a - 0.5) * 11 + (isRain ? 0 : Math.sin(time * 2 + i) * 0.25),
      5.2 - fall * 5.2,
      -2.4 + d * 4.6,
    );
    spot.rotation.set(isRain ? 0 : time * 4 + i, isRain ? 0 : i, isRain ? 0.05 : time * 2);
    spot.scale.set(isRain ? 0.018 : 0.13, isRain ? 0.5 : 0.085, 1);
    if (i > strong * MANY) spot.scale.setScalar(0);
    spot.updateMatrix();
    bits.setMatrixAt(i, spot.matrix);
    bits.setColorAt(i, isRain ? water : paper[i % paper.length]);
  });
  bits.instanceMatrix.needsUpdate = bits.instanceColor.needsUpdate = true;
}

// =====================================================================
// THINGS THAT GO WRONG
// =====================================================================
const things = new THREE.Group();
scene.add(things);
const only = (make) => {
  const home = set;
  const group = new THREE.Group();
  set = group;
  make();
  set = home;
  group.visible = false;
  things.add(group);
  return group;
};
const TROUBLE_LOOKS = {
  boom: only(() => {
    pole("#2a2a30", [0, 2.1, 0], 0.03, 4);
    put(ball, plain("#8f8a80", { roughness: 1 }), [0, 0, 0], [0.34, 0.2, 0.2]);
  }),
  sandbag: only(() => {
    pole("#c9b08a", [0, 2.2, 0], 0.025, 4);
    put(ball, material("sand", 1, { color: "#b08d5a" }), [0, 0, 0], [0.34, 0.44, 0.3]);
    pole("#6b4a2c", [0, 0.4, 0], 0.1, 0.1);
  }),
  flat: only(() => {
    block(material("planks", 1, { color: "#7fb069" }), [0, 1.3, 0], [1.3, 2.6, 0.08]);
    orb("#5a9a4a", [0, 2.5, 0.02], 0.62);
  }),
  leak: only(() => {
    put(round, plain("#4aa3e0", { roughness: 0.05, metalness: 0.4 }), [0, 0.02, 0], [0.75, 0.02, 0.4]);
    repeat(4, (i) => put(ball, plain("#8fd0ff", { roughness: 0.1 }), [0, 1 + i, 0], [0.05, 0.1, 0.05]));
  }),
  phone: only(() => {
    block("#15151a", [0, 0, 0], [0.34, 0.6, 0.05]);
    block(glow("#8fe0ff", 1.6), [0, 0, 0.03], [0.29, 0.5, 0.02]);
  }),
  thor: (() => {
    const one = createStandee("thor", { size: 2.9, foot: "#3a2a20" });
    one.group.visible = false;
    things.add(one.group);
    return one.group;
  })(),
};
// Where each thing is. part goes from 0 (it just started) to 1 (too late).
const WHERE = {
  light: (one) => [one.x, 2.9, -0.4],
  boom: (one) => [one.x, mix(3, 2, clamp(one.part * 1.6)), 0.9],
  sandbag: (one) => [one.x + Math.sin(one.time * 4) * 0.3, mix(2.9, 2, one.part), 0.7],
  flat: (one) => [one.x, 1.3, -1.2],
  leak: (one) => [one.x * 0.9, 0.35, 0.9],
  phone: (one) => [one.x * 0.7, 0.95 + Math.sin(one.time * 30) * 0.03, 2.6],
  thor: (one) => [one.x, 1.5, 1.1],
};
export const troubleSpot = (one) => {
  const [x, y, z] = WHERE[one.kind](one);
  return toScreen(x, y, z);
};
function showTroubles(troubles, time) {
  for (const [kind, look] of Object.entries(TROUBLE_LOOKS)) {
    const one = troubles.find((each) => each.kind === kind);
    look.visible = !!one;
    if (!one) continue;
    const [x, y, z] = WHERE[kind](one);
    look.position.set(x, kind === "thor" || kind === "flat" || kind === "leak" ? 0 : y, z);
    if (kind === "flat") look.rotation.set(one.part * 1.1, 0, Math.sin(time * 9) * 0.05);
    if (kind === "phone") look.rotation.z = Math.sin(time * 40) * 0.16;
    if (kind === "thor") look.position.y = Math.abs(Math.sin(time * 5)) * 0.1;
    if (kind === "leak")
      look.children.slice(1).forEach((drop, i) => (drop.position.y = 4.4 - ((time * 3 + i * 1.1) % 4.4)));
  }
}
// What the crowd throws to you.
const GIFT_LOOKS = {
  rose: only(() => {
    pole("#3d8a4a", [0, -0.25, 0], 0.03, 0.6);
    orb("#e0263c", [0, 0.1, 0], 0.17);
  }),
  coffee: only(() => {
    pole("#ffffff", [0, 0, 0], 0.17, 0.4);
    pole("#7a4a2c", [0, 0, 0], 0.175, 0.16);
  }),
  star: only(() => put(new THREE.OctahedronGeometry(0.28), gold(), [0, 0, 0], [1, 1.2, 0.5])),
};
export const giftSpot = (gift) => toScreen(gift.x, gift.y, 1.9);
function showGifts(gifts, time) {
  for (const [kind, look] of Object.entries(GIFT_LOOKS)) {
    const gift = gifts.find((one) => one.kind === kind);
    look.visible = !!gift;
    if (gift) look.position.set(gift.x, gift.y, 1.9);
    look.rotation.y = time * 2.5;
  }
}

// =====================================================================
// LOOKING THROUGH THE CAMERA
// =====================================================================
// now: { time, seconds, who, how, what, isRolling, troubles, gifts, zoom, right }
// right is how much of the screen the buttons cover.
export function drawSet(wide, high, now) {
  const { time, seconds, who, how, what, isRolling, troubles, gifts, zoom = 0, right = 0 } = now;
  stage.fit(wide, high);
  const beat = Math.max(0, Math.sin(time * 12)) ** 3;
  for (const move of moving) move(time, beat);
  moveStars(time, seconds, who, how, isRolling);
  moveEffects(time, seconds, isRolling ? what : null);
  showTroubles(troubles, time);
  showGifts(gifts, time);

  const light = troubles.find((one) => one.kind === "light");
  const mood = MOOD_LIGHT[how] ?? MOOD_LIGHT.funny;
  key.color.set(isRolling ? mood.color : here.light).lerp(new THREE.Color(here.light), 0.35);
  const flicker =
    isRolling && how === "scary" ? (Math.sin(time * 31) * Math.sin(time * 7) > 0.5 ? 0.25 : 1) : 1;
  key.intensity =
    (isRolling ? mood.power : 260) * flicker * (isRolling && how === "loud" ? 0.8 + beat * 0.5 : 1);
  key.position.set(light ? light.x * 2 : -1.5, 7, 6);
  key.target.position.set(light ? light.x * 1.6 : 0, light ? 2.5 : 1, 0);
  const scary = isRolling && how === "scary" ? 0.45 : 1;
  wash.intensity = (light ? 0.15 : 0.9) * scary;
  fill.intensity = (light ? 0.5 : 1.35) * scary;

  const shape = (wide - right) / high; // a narrow screen steps back
  const far = mix(10.4, 8.9, zoom) * Math.max(1, 1.5 / shape);
  const shaky = isRolling && how === "loud" ? beat * 0.03 : 0;
  camera.position.set(Math.sin(time * 0.35) * 0.35 + shaky, 2.25 + Math.sin(time * 0.5) * 0.06, far);
  camera.lookAt(0, 1.75, 0);
  camera.setViewOffset(wide, high, right / 2, 0, wide, high);
  camera.updateProjectionMatrix();
  camera.updateMatrixWorld();
  stage.show();
}
export const sides = () => between(-2.6, 2.6);
export { renderer };
