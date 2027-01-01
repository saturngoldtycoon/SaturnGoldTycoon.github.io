// =====================================================================
// THE RING — a small portal you can carry, and your only weapon
// =====================================================================
// It opens a tiny portal and pulls in whatever is in front of you.
// It runs on your sanity. With no sanity left, it runs on magic, and
// that is a bad sign.
import * as THREE from "three";
import { view, ringSpot } from "./screen.js";
import { METERS, MADNESS } from "./settings.js";

export function createRing(scene, camera, loaded, player, thing, sound) {
  const holder = new THREE.Group();
  camera.add(holder);
  scene.add(camera);
  const gold = loaded.surfaces.gold.clone();
  gold.envMapIntensity = 1.0;
  const piece = new THREE.Mesh(new THREE.TorusGeometry(0.062, 0.0105, 18, 96), gold);
  const inner = new THREE.Mesh(new THREE.TorusGeometry(0.047, 0.0035, 10, 72), gold);
  const glow = new THREE.Mesh(new THREE.CircleGeometry(0.05, 40), new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
    uniforms: { time: { value: 0 }, power: { value: 1 }, tint: { value: new THREE.Color("#ffb53c") } },
    vertexShader: "varying vec2 v; void main(){ v = uv - 0.5; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }",
    fragmentShader: `varying vec2 v; uniform float time, power; uniform vec3 tint;
      void main(){ float r = length(v) * 2.0, a = atan(v.y, v.x);
        float swirl = 0.5 + 0.5 * sin(a * 3.0 + r * 11.0 - time * 3.0);
        gl_FragColor = vec4(tint * swirl * swirl * smoothstep(1.0, 0.2, r) * power, 1.0); }`,
  }));
  holder.add(piece, inner, glow);
  const light = new THREE.PointLight("#ffb14a", 0.5, 5, 1.6);
  camera.add(light);
  light.position.set(0.1, 0, -1.3); // ahead of the Ring, so it lights the room and not itself

  const ring = { cooldown: 0, burst: 0, holder };
  const aim = new THREE.Vector3(), toIt = new THREE.Vector3();
  let pulled = null, pullTime = 0;

  function inFront(position, reach) {
    camera.getWorldDirection(aim);
    toIt.copy(position).setY(1.4).sub(camera.position);
    const distance = toIt.length();
    return distance < reach && toIt.normalize().dot(aim) > 0.9;
  }

  // Returns what happened: "empty", "missed", or "hit".
  ring.fire = (isMad) => {
    if (ring.cooldown > 0) return null;
    if (isMad ? player.magic < MADNESS.magicPerShot : player.sanity <= 0) { sound.empty(); ring.cooldown = 0.5; return "empty"; }
    ring.cooldown = 1.1; ring.burst = 1;
    if (isMad) player.change("magic", -MADNESS.magicPerShot);
    else player.change("sanity", -METERS.sanityPerRingShot);
    sound.ring();
    const demon = thing.striker ?? thing.demons.find((one) => inFront(one.position, 12));
    if (demon) {
      startPull(demon.position); thing.removeDemon(demon);
      return "hit";
    }
    if (thing.awayFor <= 0 && (thing.isHolding || (thing.isSeen && inFront(thing.body.position, 13)))) {
      startPull(thing.body.position); thing.goHome(thing.level.secondsAwayAfterRing);
      return "hit";
    }
    return "missed";
  };

  // The thing stretches into a dark streak and disappears into the Ring.
  const streak = loaded.thing.clone(true);
  streak.traverse((part) => { if (part.isMesh) { part.material = new THREE.MeshBasicMaterial({ color: "#050305" }); part.frustumCulled = false; } });
  streak.visible = false;
  scene.add(streak);
  function startPull(position) { pulled = position.clone(); pullTime = 0; streak.visible = true; }

  ring.update = (seconds, isMad, clock) => {
    ring.cooldown -= seconds;
    ring.burst = Math.max(0, ring.burst - seconds * 1.7);
    // Hold the Ring exactly in the middle of the meters, whatever shape the screen is.
    const [spotX, spotY] = ringSpot(), reach = 0.42, halfHigh = Math.tan((camera.fov * Math.PI) / 360) * reach, perPixel = (halfHigh * 2) / view.height;
    const x = (spotX - view.width / 2) * perPixel, y = (view.height / 2 - spotY) * perPixel, size = (46 * perPixel) / 0.0725;
    const kick = Math.sin(Math.min(1, ring.burst) * Math.PI), bob = perPixel * 3;
    holder.position.set(x * (1 - kick * 0.8) + Math.sin(player.walked * 2.2) * bob, y * (1 - kick * 0.75) + Math.abs(Math.cos(player.walked * 2.2)) * bob, -reach);
    holder.rotation.set(-0.12 + Math.sin(clock * 0.8) * 0.05, -0.16 * (1 - kick), clock * 0.35 + ring.burst * 6);
    holder.scale.setScalar(size * (1 + kick * 1.5));
    // It hums and glows harder when something is close.
    const danger = thing.awayFor <= 0 ? Math.max(0, 1 - (thing.distance ?? 14) / 11) : 0;
    const power = isMad ? player.magic / 100 : 0.25 + (player.sanity / 100) * 0.35 + danger * 0.9;
    glow.material.uniforms.time.value = clock;
    glow.material.uniforms.power.value = power * 0.42 + ring.burst * 4;
    glow.material.uniforms.tint.value.set(isMad ? "#9a5cff" : "#ffb53c");
    light.color.set(isMad ? "#8d55ff" : "#ffb14a");
    // When something has you, the Ring lights its face. In the narrow hallway it stays dim.
    const isCaught = thing.isHolding || thing.striker, isInHall = thing.plan.number === 1 && player.position.x < -4.4;
    light.position.set(isCaught ? -0.12 : 0.1, isCaught ? 0.2 : 0, isCaught ? -0.3 : -1.3);
    light.intensity = isCaught ? 0.16 + ring.burst * 5 : (isInHall ? 0.3 : thing.plan.ringLight ?? 1) * (0.25 + power * 0.7 + ring.burst * 11);
    if (isCaught && !isMad) light.color.set("#a9b6c4"); // cold light on its face
    sound.hum(danger, isMad);
    if (pulled) {
      pullTime += seconds * 2.6;
      const target = camera.getWorldDirection(aim).multiplyScalar(0.7).add(camera.position);
      streak.position.lerpVectors(pulled, target, Math.min(1, pullTime ** 2));
      const thin = Math.max(0.01, 1 - pullTime);
      streak.scale.set(thin, thin * (1 + pullTime * 0.6), thin);
      streak.rotation.z = pullTime * 3;
      if (pullTime >= 1) { pulled = null; streak.visible = false; }
    }
  };
  return ring;
}
