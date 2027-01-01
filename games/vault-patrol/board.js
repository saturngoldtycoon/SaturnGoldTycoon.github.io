// =====================================================================
// BOARD — the building, as a board game on a dark table
// =====================================================================
// Everything that can be seen is made here. game.js moves it.
// A tile [x, y] is at (x, 0, -y) in the 3D room, so up the building is away from you.
import { THREE, material, plain, glow, createStage, createStandee } from "../kit/stand.js";
import { mix, clamp } from "../kit/numbers.js";
import { wideOf, deepOf, tilesIn, middleOf, robotLoop } from "./plan.js";

// ----- THE SIX PLACES -----
export const PLACES = [
  {
    name: "The Butcher's Back Room",
    floor: "tile",
    tint: "#d8cfc4",
    wall: "planks",
    top: "#8c3b32",
    light: "#ffd9a8",
    night: "#1b2442",
  },
  {
    name: "The Pet Store",
    floor: "parquet",
    tint: "#e8c79a",
    wall: "paint",
    top: "#3f7d6b",
    light: "#fff0c8",
    night: "#14303a",
  },
  {
    name: "The Museum",
    floor: "plaster",
    tint: "#f4f0ff",
    wall: "velvet",
    top: "#b08a3e",
    light: "#ffe6c0",
    night: "#241a38",
  },
  {
    name: "The Treat Factory",
    floor: "grate",
    tint: "#c9d2dc",
    wall: "haz",
    top: "#d9a62e",
    light: "#ffe2a0",
    night: "#10202c",
  },
  {
    name: "Grandma's House",
    floor: "carpet",
    tint: "#d99aa0",
    wall: "carpet",
    top: "#c98f8f",
    light: "#ffdcb8",
    night: "#2c1830",
  },
  {
    name: "The Gold Reserve",
    floor: "slate",
    tint: "#aab2c8",
    wall: "gold",
    top: "#f0c14b",
    light: "#fff0d0",
    night: "#0c1020",
  },
];
export const DOOR_COLORS = ["#e2483d", "#3d8fe2", "#4fb86a", "#b06be0"];
const WALL_HIGH = 0.5;

const stage = createStage();
const { scene, camera } = stage;
export const toScreen = stage.toScreen;
scene.background = new THREE.Color("#07060c");
const table = new THREE.Mesh(new THREE.PlaneGeometry(90, 90), material("wood", 9, { color: "#a58263" }));
table.rotation.x = -Math.PI / 2;
table.position.y = -0.34;
table.receiveShadow = true;
scene.add(table);
const sky = new THREE.HemisphereLight("#8fa4ff", "#4a3626", 2.1);
const lamp = new THREE.SpotLight("#ffe0b0", 900, 0, 0.9, 0.9, 2);
lamp.castShadow = true;
lamp.shadow.mapSize.set(2048, 2048);
lamp.shadow.bias = -0.0004;
lamp.shadow.normalBias = 0.03;
scene.add(sky, lamp, lamp.target);

const WORLD = new THREE.Group(); // turned sideways when the phone is
scene.add(WORLD);
let board = null; // everything that belongs to this building
let size = { wide: 9, deep: 10 };
const cube = new THREE.BoxGeometry(1, 1, 1);
const put = (mesh, x, y, z, parent = board) => {
  mesh.position.set(x, y, z);
  mesh.castShadow = mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
};
const part = (color, x, y, z, w, h, d, parent) => {
  const mesh = put(new THREE.Mesh(cube, typeof color === "string" ? plain(color) : color), x, y, z, parent);
  mesh.scale.set(w, h, d);
  return mesh;
};
// The same thing many times, drawn all at once.
function many(shape, skin, places) {
  const mesh = new THREE.InstancedMesh(shape, skin, Math.max(1, places.length));
  mesh.count = places.length;
  const at = new THREE.Object3D();
  const shade = new THREE.Color();
  places.forEach(([x, y, z, w = 1, h = 1, d = 1, light = 1], i) => {
    at.position.set(x, y, z);
    at.scale.set(w, h, d);
    at.updateMatrix();
    mesh.setMatrixAt(i, at.matrix);
    mesh.setColorAt(i, shade.setScalar(light));
  });
  mesh.castShadow = mesh.receiveShadow = true;
  board.add(mesh);
  return mesh;
}

// =====================================================================
// BUILDING IT
// =====================================================================
export function buildBoard(plan, placeNumber) {
  if (board) WORLD.remove(board);
  board = new THREE.Group();
  WORLD.add(board);
  const place = PLACES[placeNumber];
  const wide = wideOf(),
    deep = deepOf(plan.rows);
  size = { wide, deep };
  lamp.color.set(place.light);
  sky.color.set(place.night).lerp(new THREE.Color("#c6cfff"), 0.75);
  board.position.set(-(wide - 1) / 2, 0, (deep - 1) / 2);

  const isWay = new Map(plan.ways.map((way) => [way.tile.join(), way]));
  const isFloor = new Set();
  for (let room = 0; room < plan.rooms; room++) for (const tile of tilesIn(room)) isFloor.add(tile.join());
  const floors = [],
    walls = [],
    tops = [];
  for (let x = 0; x < wide; x++) {
    for (let y = 0; y < deep; y++) {
      const id = `${x},${y}`;
      const way = isWay.get(id);
      if (way?.kind === "gap") continue; // a hole
      if (isFloor.has(id) || way) floors.push([x, -0.06, -y, 0.97, 0.12, 0.97, (x + y) % 2 ? 1 : 0.86]);
      else {
        walls.push([x, WALL_HIGH / 2 - 0.1, -y, 1, WALL_HIGH, 1]);
        tops.push([x, WALL_HIGH - 0.08, -y, 1.001, 0.05, 1.001]);
      }
    }
  }
  many(cube, material(place.floor, 1, { color: place.tint }), floors);
  many(cube, material(place.wall, 1), walls);
  many(cube, material("planks", 1, { color: new THREE.Color(place.top).multiplyScalar(1.15) }), tops);
  // The box the board sits in.
  part("#4a2a6e", (wide - 1) / 2, -0.24, -(deep - 1) / 2, wide + 0.5, 0.2, deep + 0.5);

  const made = {
    ways: plan.ways.map(buildWay),
    buttons: [],
    things: plan.things.map(buildThing),
    robots: plan.robots.map(buildRobot),
    vault: buildVault(plan),
    marks: [],
  };
  plan.ways.forEach((way, i) => way.buttonTile && (made.buttons[i] = buildButton(way)));
  return made;
}
const turnFor = (way) => (way.isSideways ? Math.PI / 2 : 0);

// Each of these gives back a small package with open(part): 0 is shut and 1 is open.
function buildWay(way) {
  const group = new THREE.Group();
  group.position.set(way.tile[0], 0, -way.tile[1]);
  group.rotation.y = turnFor(way);
  board.add(group);
  return WAYS[way.kind](group, way);
}
const WAYS = {
  open: () => ({ open() {} }),
  laser(group) {
    for (const side of [-0.47, 0.47]) part("#22252e", side, 0.3, 0, 0.1, 0.62, 0.16, group);
    const beams = [0.12, 0.27, 0.42].map((high) => {
      const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.9, 8), glow("#ff2436", 2.6));
      beam.rotation.z = Math.PI / 2;
      beam.position.y = high;
      group.add(beam);
      const haze = new THREE.Mesh(
        new THREE.CylinderGeometry(0.055, 0.055, 0.9, 10),
        new THREE.MeshBasicMaterial({
          color: "#ff1020",
          transparent: true,
          opacity: 0.3,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        }),
      );
      beam.add(haze);
      return beam;
    });
    const floor = new THREE.Mesh(
      new THREE.PlaneGeometry(0.95, 0.8),
      new THREE.MeshBasicMaterial({
        color: "#ff1020",
        transparent: true,
        opacity: 0.28,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }),
    );
    floor.rotation.x = -Math.PI / 2;
    floor.position.y = 0.012;
    group.add(floor);
    return {
      open(part, time) {
        beams.forEach((beam, i) => {
          beam.visible = part < 0.99 && (part === 0 || Math.sin(time * 60 + i) > part * 2 - 1);
          beam.scale.x = beam.scale.z = 1 + Math.sin(time * 9 + i) * 0.25;
        });
        floor.material.opacity = 0.28 * (1 - part);
      },
    };
  },
  gate(group) {
    const gold = plain("#d9a62e", { metalness: 0.85, roughness: 0.3 });
    const halves = [-1, 1].map((side) => {
      const half = new THREE.Group();
      half.position.x = side * 0.48;
      group.add(half);
      for (let i = 0; i < 3; i++)
        put(
          new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.66, 10), gold),
          -side * (0.06 + i * 0.16),
          0.33,
          0,
          half,
        );
      for (const high of [0.14, 0.52]) part(gold, -side * 0.23, high, 0, 0.46, 0.055, 0.055, half);
      return half;
    });
    // Smashed gates hang open.
    return {
      open: (part) =>
        halves.forEach((half, i) =>
          half.rotation.set(0, (i ? 1 : -1) * part * 1.9, (i ? -1 : 1) * part * 0.16),
        ),
    };
  },
  gap(group) {
    part("#030205", 0, -0.12, 0, 0.99, 0.04, 0.99, group); // the hole, and warning paint around it
    for (const [x, z, w, d] of [
      [0, -0.46, 1, 0.07],
      [0, 0.46, 1, 0.07],
    ])
      part("#e8b52e", x, -0.02, z, w, 0.05, d, group);
    const bridge = new THREE.Group();
    group.add(bridge);
    for (let i = -2; i <= 2; i++) part(material("planks", 0.5), 0, 0, i * 0.2, 0.9, 0.07, 0.17, bridge);
    return {
      open(part) {
        bridge.visible = part > 0;
        bridge.position.y = mix(1.6, -0.02, part ** 2);
        bridge.rotation.x = (1 - part) * 0.9;
      },
    };
  },
  camera(group) {
    const head = new THREE.Group();
    head.position.set(0, 0.86, 0);
    group.add(head);
    part("#dfe3ea", 0, 0, -0.08, 0.2, 0.17, 0.34, head);
    part("#15171d", 0, 0, 0.11, 0.14, 0.14, 0.06, head);
    const eye = put(
      new THREE.Mesh(new THREE.SphereGeometry(0.045, 12, 10), glow("#ff3040", 2)),
      0.06,
      0.11,
      -0.1,
      head,
    );
    part("#3a3d47", 0.42, 0.4, 0, 0.08, 1, 0.08, group);
    part("#3a3d47", 0.21, 0.88, 0, 0.5, 0.06, 0.06, group);
    const light = new THREE.Mesh(
      new THREE.CircleGeometry(1, 30),
      new THREE.MeshBasicMaterial({
        color: "#ffe14a",
        transparent: true,
        opacity: 0.34,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }),
    );
    light.rotation.x = -Math.PI / 2;
    light.position.y = 0.02;
    board.add(light);
    const cone = new THREE.Mesh(
      new THREE.ConeGeometry(1, 1, 30, 1, true),
      new THREE.MeshBasicMaterial({
        color: "#ffe14a",
        transparent: true,
        opacity: 0.1,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        side: THREE.DoubleSide,
      }),
    );
    board.add(cone);
    return {
      open(part) {
        light.visible = cone.visible = part < 0.5;
        eye.visible = part < 0.5;
        if (part > 0) head.rotation.x = part * 0.9; // it droops when it's off
      },
      // Point it at a place on the floor. isAlarmed turns the light red.
      look(x, y, reach, isAlarmed) {
        light.position.set(x, 0.02, -y);
        light.scale.setScalar(reach);
        cone.scale.set(reach, 0.86, reach);
        cone.position.set(x, 0.43, -y);
        for (const one of [light, cone]) one.material.color.set(isAlarmed ? "#ff3030" : "#ffe14a");
        const away = new THREE.Vector3(x - group.position.x, 0, -y - group.position.z).applyAxisAngle(
          new THREE.Vector3(0, 1, 0),
          -group.rotation.y,
        );
        head.rotation.set(0.5, Math.atan2(away.x, away.z), 0, "YXZ");
      },
    };
  },
  door(group, way) {
    const slab = new THREE.Group();
    group.add(slab);
    const color = plain(DOOR_COLORS[way.color], { roughness: 0.35 });
    part(color, 0, 0.3, 0, 0.96, 0.62, 0.24, slab);
    part("#f5e6c0", 0, 0.34, 0, 0.3, 0.3, 0.28, slab);
    return { open: (part) => (slab.position.y = -part * 0.68) };
  },
};
WAYS.plate = WAYS.door;

// The button that opens a door, or the plate somebody has to stand on.
function buildButton(way) {
  const [x, y] = way.buttonTile;
  const color = DOOR_COLORS[way.color];
  const isPlate = way.kind === "plate";
  put(
    new THREE.Mesh(
      isPlate ? new THREE.BoxGeometry(0.86, 0.05, 0.86) : new THREE.CylinderGeometry(0.3, 0.34, 0.07, 30),
      plain("#2a2d36"),
    ),
    x,
    0.03,
    -y,
  );
  const top = put(
    new THREE.Mesh(
      isPlate ? new THREE.BoxGeometry(0.72, 0.08, 0.72) : new THREE.CylinderGeometry(0.21, 0.21, 0.12, 30),
      plain(color, { emissive: color, emissiveIntensity: 0.5, roughness: 0.3 }),
    ),
    x,
    0.09,
    -y,
  );
  return { press: (isDown) => (top.position.y = isDown ? 0.045 : 0.1) };
}

// ----- THINGS TO PICK UP -----
const cream = plain("#fff0cf", { roughness: 0.4 });
function bone(parent, zoom = 1) {
  const group = new THREE.Group();
  const stick = put(new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.3, 12), cream), 0, 0, 0, group);
  stick.rotation.z = Math.PI / 2;
  for (const x of [-0.16, 0.16])
    for (const y of [-0.055, 0.055])
      put(new THREE.Mesh(new THREE.SphereGeometry(0.075, 14, 12), cream), x, y, 0, group);
  group.scale.setScalar(zoom);
  parent.add(group);
  return group;
}
const THINGS = {
  treat: (group) => bone(group),
  toy(group) {
    // a squeaky duck
    const yellow = plain("#ffd23a", { roughness: 0.35 });
    put(new THREE.Mesh(new THREE.SphereGeometry(0.17, 20, 16), yellow), 0, 0, 0, group).scale.y = 0.75;
    put(new THREE.Mesh(new THREE.SphereGeometry(0.11, 20, 16), yellow), 0, 0.17, 0.07, group);
    part("#f07a2a", 0, 0.16, 0.19, 0.09, 0.035, 0.09, group);
  },
  coffee(group) {
    put(new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.1, 0.27, 22), plain("#ffffff")), 0, 0, 0, group);
    put(new THREE.Mesh(new THREE.CylinderGeometry(0.135, 0.125, 0.11, 22), plain("#7a4a2c")), 0, 0, 0, group);
    put(
      new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.035, 22), plain("#2c1a10")),
      0,
      0.14,
      0,
      group,
    );
  },
  badge(group) {
    const star = put(
      new THREE.Mesh(
        new THREE.CylinderGeometry(0.19, 0.19, 0.05, 6),
        plain("#f0c14b", { metalness: 0.9, roughness: 0.25 }),
      ),
      0,
      0,
      0,
      group,
    );
    star.rotation.x = Math.PI / 2;
  },
};
function buildThing({ kind, tile }) {
  const group = new THREE.Group();
  group.position.set(tile[0], 0.32, -tile[1]);
  board.add(group);
  THINGS[kind](group);
  return group;
}
function buildRobot({ room }) {
  const group = new THREE.Group();
  const [x, y] = robotLoop(room)[0];
  group.position.set(x, 0, -y);
  board.add(group);
  put(
    new THREE.Mesh(
      new THREE.CylinderGeometry(0.33, 0.35, 0.14, 34),
      plain("#23262f", { roughness: 0.25, metalness: 0.4 }),
    ),
    0,
    0.1,
    0,
    group,
  );
  put(
    new THREE.Mesh(
      new THREE.CylinderGeometry(0.16, 0.16, 0.05, 28),
      plain("#c9ced8", { roughness: 0.3, metalness: 0.5 }),
    ),
    0,
    0.19,
    0,
    group,
  );
  const eye = new THREE.Mesh(new THREE.SphereGeometry(0.05, 12, 10), glow("#ff3040", 2));
  eye.position.set(0, 0.2, 0.24);
  group.add(eye);
  return group;
}
// A round gold door, and too many treats behind it.
function buildVault(plan) {
  const [x, y] = middleOf(plan.vault);
  const group = new THREE.Group();
  group.position.set(x, 0, -y - 1.62);
  board.add(group);
  part("#2b2e38", 0, 0.62, -0.1, 2.5, 1.5, 0.5, group);
  const inside = new THREE.Mesh(new THREE.CircleGeometry(0.58, 40), glow("#ffb94a", 1.2));
  inside.position.set(0, 0.66, 0.16);
  group.add(inside);
  const hinge = new THREE.Group();
  hinge.position.set(-0.62, 0.66, 0.2);
  group.add(hinge);
  const gold = plain("#e0ad3a", { metalness: 0.9, roughness: 0.28 });
  const door = put(new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.62, 0.16, 48), gold), 0.62, 0, 0, hinge);
  door.rotation.x = Math.PI / 2;
  const ring = put(
    new THREE.Mesh(
      new THREE.TorusGeometry(0.5, 0.045, 12, 48),
      plain("#8d6a1f", { metalness: 0.8, roughness: 0.35 }),
    ),
    0.62,
    0,
    0.09,
    hinge,
  );
  const wheel = new THREE.Group();
  wheel.position.set(0.62, 0, 0.16);
  hinge.add(wheel);
  for (let i = 0; i < 3; i++) part(gold, 0, 0, 0, 0.62, 0.06, 0.06, wheel).rotation.z = i * 1.047;
  ring.castShadow = false;
  const pile = new THREE.Group();
  group.add(pile);
  const bones = Array.from({ length: 16 }, (_, i) => {
    const one = bone(pile, 0.8);
    one.rotation.set(i, i * 2.3, i * 1.7);
    return one;
  });
  return {
    turn: (time) => (wheel.rotation.z = Math.sin(time * 0.8) * 0.5),
    // part goes from 0 to 1. The treats come out like popcorn.
    open(part) {
      hinge.rotation.y = -clamp(part * 2.2) * 2;
      if (part > 0) wheel.rotation.z = part * 9;
      bones.forEach((one, i) => {
        const go = clamp(part * 1.8 - 0.35 - i * 0.03);
        one.visible = go > 0;
        const turn = (i / 16) * Math.PI;
        one.position.set(
          Math.cos(turn) * go * 1.7,
          0.5 + Math.sin(go * Math.PI) * 1.1 - go * 0.42,
          0.2 + go * (0.5 + Math.sin(i * 7) * 0.5 + Math.sin(turn) * 1.3),
        );
      });
    },
  };
}

// =====================================================================
// THE PUPS
// =====================================================================
const PUPS = {
  harrison: { picture: "harrison", foot: "#3d6fe2", size: 1.62 },
  dusty: { picture: "dusty-walks", foot: "#e2483d", size: 1.62 },
  cody: { picture: "cody", foot: "#8a4fe0", size: 1.62 },
};
const pups = {};
for (const [name, { picture, foot, size: big }] of Object.entries(PUPS)) {
  const pup = createStandee(picture, { size: big, foot });
  const ring = new THREE.Mesh(
    new THREE.RingGeometry(0.4, 0.5, 40),
    new THREE.MeshBasicMaterial({
      color: "#fff27a",
      transparent: true,
      opacity: 0.95,
      toneMapped: false,
      depthWrite: false,
    }),
  );
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = 0.025;
  pup.group.add(ring);
  pup.picture.material.depthTest = false;
  // Dusty's cardboard box.
  const box = new THREE.Group();
  const cardboard = plain("#b98a55", { roughness: 0.9 });
  part(cardboard, 0, 0.3, 0, 0.78, 0.6, 0.62, box);
  part("#a37643", 0, 0.61, 0, 0.8, 0.02, 0.64, box);
  part("#e9dcc0", 0, 0.61, 0, 0.14, 0.03, 0.65, box);
  for (const x of [-0.13, 0.13]) part("#0c0a10", x, 0.38, 0.312, 0.12, 0.07, 0.01, box);
  pup.group.add(box);
  Object.assign(pup, { ring, box });
  pups[name] = pup;
}
export const pup = (name) => pups[name];

// The best way in, when Cody has found it: glowing paw prints.
const PAW = new THREE.Shape();
PAW.absellipse(0, -0.05, 0.11, 0.09, 0, 7);
const paws = Array.from({ length: 26 }, () => {
  const paw = new THREE.Group();
  const skin = new THREE.MeshBasicMaterial({
    color: "#7dffb0",
    transparent: true,
    toneMapped: false,
    depthWrite: false,
  });
  for (const [x, y, r] of [
    [0, 0.05, 0.1],
    [-0.12, -0.07, 0.045],
    [-0.04, -0.13, 0.05],
    [0.05, -0.13, 0.05],
    [0.13, -0.07, 0.045],
  ]) {
    const toe = new THREE.Mesh(new THREE.CircleGeometry(r, 16), skin);
    toe.position.set(x, -y, 0);
    paw.add(toe);
  }
  paw.rotation.x = -Math.PI / 2;
  paw.visible = false;
  paw.userData.skin = skin;
  return paw;
});
export function showPaws(tiles, time) {
  paws.forEach((paw, i) => {
    const tile = tiles[i];
    paw.visible = !!tile;
    if (!tile) return;
    if (paw.parent !== board) board.add(paw);
    paw.position.set(tile[0] + (i % 2 ? 0.12 : -0.12), 0.04, -tile[1]);
    paw.userData.skin.opacity = 0.35 + 0.65 * clamp(Math.sin(time * 5 - i * 0.7));
  });
}
export const holdPups = () => Object.values(pups).forEach((one) => board.add(one.group));

// =====================================================================
// THE CAMERA
// =====================================================================
// Fits the whole board between the top line and the buttons.
// free: { left, right, top, bottom } is the part of the screen you can see it in.
export function aim(wide, high, free, time, isStart) {
  stage.fit(wide, high);
  camera.clearViewOffset();
  const isSide = wide > high;
  WORLD.rotation.y = isSide && !isStart ? -Math.PI / 2 : 0;
  const isTurned = isSide && !isStart;
  const halfW = (isTurned ? size.deep : size.wide) / 2 + 0.35,
    halfD = (isTurned ? size.wide : size.deep) / 2 + 0.35;
  const lean = isStart ? 0.95 : isSide ? 0.55 : 0.42; // how far from straight down
  const sway = isStart ? Math.sin(time * 0.25) * 0.5 : Math.sin(time * 0.4) * 0.015;
  const corners = [];
  for (const x of [-halfW, halfW])
    for (const z of [-halfD, halfD])
      for (const y of [0, z < 0 ? 1.5 : 0.4]) corners.push(new THREE.Vector3(x, y, z));
  const middle = new THREE.Vector3(0, 0, 0);
  const look = (far) => {
    camera.position.set(
      middle.x + Math.sin(sway) * Math.sin(lean) * far,
      Math.cos(lean) * far,
      middle.z + Math.cos(sway) * Math.sin(lean) * far,
    );
    camera.lookAt(middle);
    camera.updateMatrixWorld();
  };
  let near = 6,
    far = 90;
  let box;
  for (let i = 0; i < 16; i++) {
    const middleFar = (near + far) / 2;
    look(middleFar);
    box = { l: 9, r: -9, t: -9, b: 9 };
    for (const corner of corners) {
      const at = corner.clone().project(camera);
      box = {
        l: Math.min(box.l, at.x),
        r: Math.max(box.r, at.x),
        t: Math.max(box.t, at.y),
        b: Math.min(box.b, at.y),
      };
    }
    const fits =
      ((box.r - box.l) * wide) / 2 <= free.right - free.left &&
      ((box.t - box.b) * high) / 2 <= free.bottom - free.top;
    if (fits) far = middleFar;
    else near = middleFar;
  }
  // Slide the picture so the board is in the middle of the free part.
  const boardX = (((box.l + box.r) / 2 + 1) / 2) * wide,
    boardY = ((1 - (box.t + box.b) / 2) / 2) * high;
  camera.setViewOffset(
    wide,
    high,
    boardX - (free.left + free.right) / 2,
    boardY - (free.top + free.bottom) / 2,
    wide,
    high,
  );
  camera.updateProjectionMatrix();
  lamp.position.set(-halfW * 0.5, 15, 4);
  lamp.target.position.set(0, 0, 0);
  // Every cutout turns to face you, and leans back a little.
  for (const one of Object.values(pups)) {
    one.group.rotation.y = -WORLD.rotation.y + sway;
    one.tilt.rotation.x = -(Math.PI / 2 - lean) * (isStart ? 0.3 : 0.62);
    // Nothing ever covers a pup, and the closest one is drawn last.
    one.picture.renderOrder = 10 + one.group.getWorldPosition(new THREE.Vector3()).z;
  }
}
const ray = new THREE.Raycaster(),
  ground = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
// Which tile is under your finger?
export function tileAt(x, y, wide, high) {
  const at = new THREE.Vector2((x / wide) * 2 - 1, 1 - (y / high) * 2);
  ray.setFromCamera(at, camera);
  const hit = ray.ray.intersectPlane(ground, new THREE.Vector3());
  if (!hit) return null;
  board.worldToLocal(hit);
  return [Math.round(hit.x), Math.round(-hit.z)];
}
export function spotOf(x, y, up = 0) {
  const at = board.localToWorld(new THREE.Vector3(x, up, -y));
  return toScreen(at.x, at.y, at.z);
}
// Just over a pup's head.
export function headOf(name) {
  const at = pups[name].picture.localToWorld(new THREE.Vector3(0, 1, 0));
  return toScreen(at.x, at.y, at.z);
}
export const show = stage.show;
export const dimLights = (part) => {
  lamp.intensity = mix(2300, 3300, part);
};
