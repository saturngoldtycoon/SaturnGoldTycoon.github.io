// =====================================================================
// ROOM — loads the 3D room and makes its surfaces look real
// =====================================================================
// The light in this room was worked out ahead of time and saved as a
// picture (light.webp). That is why it can look rich and still run on
// a phone. The game only has to add the things that move.

import * as THREE from "three";
import { GLTFLoader } from "../lib/GLTFLoader.js";
import { RGBELoader } from "../lib/RGBELoader.js";

const SHARED = "./room/"; // materials every room can use
const LIGHT_PICTURE_STRENGTH = 4; // light.webp stores brightness divided by this

// Turn room measurements into 3D positions.
// x is left/right, forward is into the room, height is up.
export const place = (x, forward, height = 0) => new THREE.Vector3(x, height, -forward);

// These two numbers are shared by every surface in the room.
export const roomLight = { value: 1 }; // 1 is normal, 0 is pitch dark
export const reflectionInfo = { picture: { value: null }, screen: { value: new THREE.Vector2(1, 1) }, time: { value: 0 } };

export async function loadRoom(renderer, onProgress, plan) {
  const FOLDER = plan.folder;
  let done = 0;
  const total = 14 + (plan.loadExtra ? 1 : 0) + Object.keys(plan.tints).length * 3;
  const count = (thing) => { onProgress(Math.min(1, ++done / total)); return thing; };

  const pictures = new THREE.TextureLoader();
  async function picture(file, { isColor = false, repeat = true } = {}) {
    const texture = await pictures.loadAsync((file.startsWith("light") ? FOLDER : SHARED) + file);
    texture.flipY = false;
    if (isColor) texture.colorSpace = THREE.SRGBColorSpace;
    if (repeat) texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
    texture.anisotropy = 8;
    return count(texture);
  }
  const model = async (file) => count((await new GLTFLoader().loadAsync((file === "room.glb" ? FOLDER : SHARED) + file)).scene);

  const [room, thing, lightPicture, space, reflections, floorBrightness] = await Promise.all([
    model("room.glb"), model("thing.glb"),
    picture("light.webp", { isColor: true, repeat: false }),
    pictures.loadAsync(SHARED + "space.jpg").then(count),
    new RGBELoader().loadAsync(FOLDER + "reflections.hdr").then(count),
    plan.hasFloorMap ? fetch(FOLDER + "floor-brightness.json").then((r) => r.json()).then(count) : null,
  ]);
  const extra = plan.loadExtra ? count(await plan.loadExtra()) : null;
  lightPicture.channel = 1;

  // What shiny things reflect.
  reflections.mapping = THREE.EquirectangularReflectionMapping;
  const maker = new THREE.PMREMGenerator(renderer), glossy = maker.fromEquirectangular(reflections), environment = glossy.texture;
  maker.dispose(); reflections.dispose();
  space.mapping = THREE.EquirectangularReflectionMapping;
  space.colorSpace = THREE.SRGBColorSpace;

  // Saturn, huge and far too close, hanging outside the window.
  const saturnPicture = await picture("saturn.webp", { isColor: true, repeat: false });
  saturnPicture.flipY = true;
  const saturn = new THREE.Mesh(new THREE.PlaneGeometry(82, 82), new THREE.MeshBasicMaterial({ map: saturnPicture, transparent: true, depthWrite: false, color: "#b9aea0" }));
  saturn.position.copy(place(...plan.saturn.at));
  saturn.lookAt(place(...plan.saturn.seenFrom));

  // ----- SURFACES -----
  const glows = { tube: ["#cfeeff", 7], red: ["#ff2410", 9], dead: ["#202224", 0], black: ["#050506", 0] };
  const surfaces = {};
  const shared = {}; // the same picture is only loaded once
  const load = (file, options) => (shared[file] ? count(shared[file]) : (shared[file] = picture(file, options)));
  await Promise.all(Object.keys(plan.tints).map(async (name) => {
    const [tint, source = name] = [plan.tints[name]].flat(); // "#fff", or ["#fff", "enamel"] to borrow another surface
    const [color, bumps, shine] = await Promise.all([
      load(`materials/${source}-color.webp`, { isColor: true }), load(`materials/${source}-bumps.webp`), load(`materials/${source}-shine.webp`),
    ]);
    surfaces[name] = new THREE.MeshStandardMaterial({ color: tint, map: color, normalMap: bumps, roughnessMap: shine, metalnessMap: shine, roughness: 1, metalness: 1 });
  }));
  for (const [name, [color, strength]] of Object.entries({ ...glows, ...plan.glows })) {
    surfaces[name] = new THREE.MeshStandardMaterial({ color: strength ? "#000" : color, emissive: color, emissiveIntensity: strength, roughness: 0.6 });
  }
  if (plan.hasFloorMap) {
  const [floorColor, floorBumps, floorWater] = await Promise.all([
    picture("materials/floor-color.webp", { isColor: true }), picture("materials/floor-bumps.webp"), picture("materials/floor-water.webp"),
  ]);
  surfaces.floor = new THREE.MeshStandardMaterial({ map: floorColor, normalMap: floorBumps, roughnessMap: floorWater, roughness: 1, metalness: 0 });
  }

  const velvet = new THREE.MeshBasicMaterial({ color: "#8c1a22", map: await picture("materials/curtain-color.webp", { isColor: true }), vertexColors: true, side: THREE.DoubleSide });

  // Loose objects keep plain copies. The room itself gets the saved light.
  const goldForLooseBars = surfaces.gold.clone();
  const moving = {};
  room.traverse((part) => {
    if (!part.isMesh) return;
    let top = part;
    while (top.parent && top.parent !== room) top = top.parent;
    const name = part.material.name;
    if (!part.material.side) part.material.side = THREE.FrontSide;
    if (["beam", "panL", "panR"].includes(top.name)) {
      moving[top.name] = top;
      part.material = surfaces[name].clone();
      part.material.envMapIntensity = 0.8;
    } else {
      part.material = surfaces[name] ?? surfaces.black;
      if (!surfaces[name]?.emissiveIntensity || surfaces[name].emissive.getHex() === 0 || name === "black" || name === "dead") useSavedLight(part.material, lightPicture, name === "floor");
      if (name === "floor") room.userData.floor = part;
    }
  });

  // Put each moving part in its own holder, so the puzzle can tilt it.
  for (const name of Object.keys(moving)) {
    const holder = new THREE.Group();
    holder.add(moving[name]);
    room.add(holder);
    moving[name] = holder;
  }

  // How bright is the floor here? Loose objects use this to fit in.
  function brightnessAt(position) {
    const column = Math.max(0, Math.min(17, Math.round((position.x + 4.25) / 0.5)));
    const row = Math.max(0, Math.min(27, Math.round((-position.z - 0.25) / 0.5)));
    if (!plan.hasFloorMap) return plan.brightnessAt(position.x, -position.z);
    if (position.x < -4.6) return 0.03; // the hallway
    const [r, g, b] = floorBrightness[row][column];
    return (r + g + b) / 3;
  }

  room.add(saturn);
  const names = await fetch(FOLDER + "things.json").then((r) => r.json()); // which numbered piece is which
  return { names, room, moving, thing, extra, saturn, space, environment, glossy, velvet, goldForLooseBars, surfaces, brightnessAt };
}

// Teach a surface to use the saved light picture.
function useSavedLight(surface, lightPicture, isFloor) {
  if (surface.userData.ready) return;
  surface.userData.ready = true;
  surface.lightMap = lightPicture;
  surface.lightMapIntensity = LIGHT_PICTURE_STRENGTH * Math.PI;
  surface.onBeforeCompile = (shader) => {
    shader.uniforms.roomLight = roomLight;
    shader.uniforms.mirrorPicture = reflectionInfo.picture;
    shader.uniforms.screenSize = reflectionInfo.screen;
    shader.uniforms.time = reflectionInfo.time;
    let code = "uniform float roomLight; uniform sampler2D mirrorPicture; uniform vec2 screenSize; uniform float time;\n" + shader.fragmentShader;
    // Dark corners should not reflect as if they were in the light.
    code = code.replace("#include <lights_fragment_maps>", `#include <lights_fragment_maps>
      irradiance *= roomLight;
      iblIrradiance = vec3(0.0);
      float howLit = dot(lightMapIrradiance, vec3(0.3333));
      radiance *= roomLight * clamp(howLit * 1.6, 0.03, 1.0);`);
    if (isFloor) {
      // Water: mix in a mirror picture of the room, with small ripples.
      code = code.replace("#include <opaque_fragment>", `
        float water = texture2D(roughnessMap, vRoughnessMapUv).r;
        vec2 spot = gl_FragCoord.xy / screenSize;
        vec2 ripple = vec2(sin(vRoughnessMapUv.y * 260.0 + time * 1.3), cos(vRoughnessMapUv.x * 210.0 - time)) * 0.0012;
        vec3 mirror = texture2D(mirrorPicture, vec2(spot.x, 1.0 - spot.y) + ripple + normal.xy * 0.0).rgb;
        float edgeOn = 0.05 + 0.95 * pow(1.0 - clamp(dot(normalize(vViewPosition), normalize(vNormal)), 0.0, 1.0), 4.0);
        outgoingLight = mix(outgoingLight, outgoingLight * 0.55 + mirror * (0.22 + edgeOn), smoothstep(0.35, 0.8, water));
        #include <opaque_fragment>`);
    }
    shader.fragmentShader = code;
  };
}
