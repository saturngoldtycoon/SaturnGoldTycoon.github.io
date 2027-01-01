// =====================================================================
// PICKUPS — the light pill, the bandage tin and the canteen
// =====================================================================
// When you find one, it rises out of its hiding place, turns in front of
// you so you can see what it is, then drops into your pocket.
import * as THREE from "three";
import { GLTFLoader } from "../lib/GLTFLoader.js";

let models = null; // loaded once, used in every room

export async function createPickups(scene, camera, loaded) {
  models ??= await Promise.all(["sanity", "health", "stamina"].map(async (name) => [name, (await new GLTFLoader().loadAsync(`./room/pickup-${name}.glb`)).scene]));

  // Old enamel paint: chipped at random, with rust showing through.
  const enamel = document.createElement("canvas"); enamel.width = enamel.height = 512;
  const pen = enamel.getContext("2d");
  pen.fillStyle = "#d9d2bd"; pen.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 240; i++) { pen.fillStyle = `rgba(120,84,40,${Math.random() * 0.07})`; pen.beginPath(); pen.arc(Math.random() * 512, Math.random() * 512, Math.random() * 60, 0, 7); pen.fill(); }
  for (let i = 0; i < 46; i++) { // chips
    const x = Math.random() * 512, y = Math.random() * 512, r = 2 + Math.random() ** 3 * 22;
    for (const [grow, color] of [[1.5, "rgba(120,60,24,0.45)"], [1, "#2b1a12"]]) { pen.fillStyle = color; pen.beginPath(); for (let a = 0; a < 6.3; a += 0.5) pen.lineTo(x + Math.cos(a) * r * grow * (0.6 + Math.random() * 0.6), y + Math.sin(a) * r * grow * (0.6 + Math.random() * 0.6)); pen.fill(); }
  }
  for (let i = 0; i < 40; i++) { pen.strokeStyle = `rgba(70,50,30,${Math.random() * 0.35})`; pen.lineWidth = Math.random() * 1.6; const x = Math.random() * 512, y = Math.random() * 512; pen.beginPath(); pen.moveTo(x, y); pen.lineTo(x + Math.random() * 90 - 45, y + Math.random() * 40 - 20); pen.stroke(); }
  const enamelPicture = new THREE.CanvasTexture(enamel); enamelPicture.colorSpace = THREE.SRGBColorSpace; enamelPicture.wrapS = enamelPicture.wrapT = THREE.RepeatWrapping;

  const weave = loaded.surfaces.gold.normalMap, plain = (color, roughness, metalness = 0, more = {}) => new THREE.MeshStandardMaterial({ color, roughness, metalness, envMapIntensity: 1.5, ...more });
  const gold = loaded.surfaces.gold.clone(); gold.lightMap = null; gold.envMapIntensity = 1.6;
  const skins = {
    gold, enamel: plain("#ffffff", 0.32, 0.1, { map: enamelPicture }), steel: plain("#a9adb0", 0.34, 0.95, { normalMap: weave }), black: plain("#171615", 0.5),
    gauze: plain("#d8cfb8", 0.95), paper: plain("#c9b890", 0.9), stripe: plain("#7c1a14", 0.42), leather: plain("#4a2c18", 0.62), canvas: plain("#59603c", 0.96),
    light: new THREE.MeshBasicMaterial({ color: new THREE.Color(5, 3.9, 2.2) }),
  };
  // A close, soft light, only while something is being shown.
  const lamp = new THREE.PointLight("#ffe2b8", 0, 1.6, 1.4);
  camera.add(lamp); lamp.position.set(-0.22, 0.2, -0.12);

  const queue = [], start = new THREE.Vector3(), front = new THREE.Vector3(), size = { sanity: 1.05, health: 0.95, stamina: 0.72 };
  const pickups = {};
  pickups.show = (meter, from) => {
    const mesh = models.find(([name]) => name === meter)[1].clone(true), holder = new THREE.Group();
    mesh.traverse((part) => { if (part.isMesh) part.material = skins[part.material.name] ?? skins.steel; });
    const box = new THREE.Box3().setFromObject(mesh), middle = box.getCenter(new THREE.Vector3());
    mesh.position.sub(middle); holder.add(mesh); holder.visible = false;
    scene.add(holder);
    queue.push({ holder, from: from.clone(), time: 0, meter });
  };
  const smooth = (n) => { const t = Math.max(0, Math.min(1, n)); return t * t * (3 - 2 * t); };
  pickups.isShowing = () => queue.length > 0;
  pickups.update = (seconds) => {
    const item = queue[0]; // one at a time
    lamp.intensity += ((item ? 0.55 : 0) - lamp.intensity) * Math.min(1, seconds * 6);
    if (!item) return;
    item.time += seconds;
    const arrive = smooth(item.time / 0.6), leave = smooth((item.time - 1.9) / 0.45);
    start.copy(item.from);
    front.set(-0.01, 0.015 - leave * 0.42, -0.47 + leave * 0.12).applyMatrix4(camera.matrixWorld);
    item.holder.visible = true;
    item.holder.position.lerpVectors(start, front, arrive);
    // Turn slowly, tipped a little toward you.
    item.holder.quaternion.setFromEuler(new THREE.Euler(0.32, 0.5 + item.time * 1.15, 0)).premultiply(camera.quaternion);
    item.holder.scale.setScalar(size[item.meter] * (0.35 + 0.65 * arrive) * (1 - leave * 0.6));
    if (item.time >= 2.35) { scene.remove(item.holder); queue.shift(); }
  };
  return pickups;
}
