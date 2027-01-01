// =====================================================================
// THE THING — it moves when you look away
// =====================================================================
// It waits in the hallway. Gold clanging on the scale wakes it sooner.
// It crosses the room to you, reaches out, and grabs. Push it off (that
// takes stamina), fire the Ring (that takes sanity), or lose health.
import * as THREE from "three";
import { place } from "./room.js";
import { METERS, MADNESS } from "./settings.js";

export function createThing(scene, loaded, player, sound, plan) {
  const HOME = place(...plan.home);
  // One set of dials for the thing's body, one for the demons.
  const poses = () => ({ stride: { value: 0 }, reach: { value: 0 }, lean: { value: 0 }, near: { value: 0 }, time: { value: 0 } });
  const pose = poses(), demonPose = poses();
  demonPose.reach.value = 0.75; demonPose.lean.value = 0.35;

  // Bend the body: legs that walk, arms that reach, a back that leans in.
  const BEND = `
    uniform float stride, reach, lean, time;
    vec3 bend(vec3 p){
      float side = p.x < 0.0 ? -1.0 : 1.0, out_ = abs(p.x);
      float isArm = smoothstep(0.165, 0.2, out_) * step(0.5, p.y) * (1.0 - smoothstep(1.72, 1.8, p.y));
      if (p.y < 1.05 && isArm < 0.5) { float up = 1.05 - p.y; p.z += sin(stride + side * 1.57) * up * 0.33; p.y += max(0.0, cos(stride + side * 1.57)) * up * 0.07; }
      float swing = isArm * mix(sin(stride - side * 1.57) * 0.28, 1.45 + side * 0.12 + sin(time * 9.0 + side) * 0.03, reach);
      vec2 arm = vec2(p.z, p.y - 1.74);
      p.z = arm.x * cos(swing) - arm.y * sin(swing);
      p.y = 1.74 + arm.x * sin(swing) + arm.y * cos(swing);
      p.x *= 1.0 - isArm * reach * 0.35 * smoothstep(0.2, 0.9, p.z);
      float back = max(0.0, p.y - 1.0);
      p.z += back * back * 0.34 * lean; p.y -= back * 0.2 * lean;
      return p;
    }`;

  const skin = new THREE.MeshStandardMaterial({ color: "#15130f", roughness: 0.4, metalness: 0.1, envMapIntensity: 0.12 });
  skin.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, pose);
    shader.vertexShader = BEND + "\nvarying vec3 spot;\n" + shader.vertexShader.replace("#include <begin_vertex>", "spot = position; vec3 transformed = bend(position);");
    shader.fragmentShader = `uniform float near, time; varying vec3 spot;
      float speck(vec2 p){ return fract(sin(dot(p, vec2(12.98, 78.23))) * 43758.5); }
      float wrinkle(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.0-2.0*f); return mix(mix(speck(i), speck(i+vec2(1,0)), f.x), mix(speck(i+vec2(0,1)), speck(i+vec2(1,1)), f.x), f.y); }
      ` + shader.fragmentShader.replace("#include <emissivemap_fragment>", `#include <emissivemap_fragment>
      // A thin cold edge, so you can make it out in the dark.
      float edge = pow(1.0 - abs(dot(normalize(vNormal), normalize(vViewPosition))), 4.0);
      totalEmissiveRadiance += vec3(0.30, 0.36, 0.46) * edge * 0.16 * (1.0 - 0.75 * near);
      // Up close: gray, creased skin.
      float crease = wrinkle(vec2(atan(spot.x, spot.z + 0.05) * 9.0, spot.y * 26.0)) * 0.6 + wrinkle(vec2(spot.x * 210.0, spot.y * 48.0)) * 0.4;
      diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.20, 0.175, 0.15) * (0.25 + 0.95 * crease) * mix(0.10, 1.0, smoothstep(1.72, 2.0, spot.y)), near);
      roughnessFactor = mix(roughnessFactor, 0.42 + 0.4 * crease, near);
      // The face you only see up close. Mostly holes.
      vec2 at = vec2(spot.x - 0.024, spot.y - 2.15);
      if (spot.z > -0.10 && spot.y > 1.98) {
        vec2 socket = vec2((abs(at.x) - 0.029) / 0.019, (at.y - 0.022 + abs(at.x) * 0.25) / 0.024);
        float hollow = smoothstep(1.25, 0.55, length(socket));
        float glint = smoothstep(0.2, 0.08, length(socket - vec2(-0.1, 0.0)));
        vec2 mouth = vec2(at.x / (0.019 + 0.006 * sin(time * 7.0) * near), (at.y + 0.062) / 0.046);
        float gape = smoothstep(1.15, 0.7, length(mouth) + (crease - 0.5) * 0.3);
        float teeth = smoothstep(0.35, 0.8, abs(sin(at.x * 420.0 + 0.6))) * smoothstep(0.5, 0.72, abs(mouth.y)) * smoothstep(1.0, 0.86, abs(mouth.y));
        float hole = max(hollow, gape);
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.0), hole * (0.4 + 0.6 * near)) + vec3(0.30, 0.25, 0.16) * teeth * gape * near;
        roughnessFactor = mix(roughnessFactor, 1.0, hole);
        totalEmissiveRadiance *= 1.0 - hole;
        totalEmissiveRadiance += vec3(0.75, 0.68, 0.5) * glint * (0.5 + 0.35 * near);
      }`);
  };

  // Demons: a black shape with a burning edge that never holds still.
  const demonSkin = new THREE.ShaderMaterial({
    uniforms: demonPose,
    vertexShader: BEND + `varying vec3 normalV, toEye; varying vec3 spot;
      void main(){ spot = position; vec3 p = bend(position);
        float twitch = step(0.93, fract(sin(floor(time * 11.0)) * 437.5));
        p.x += sin(p.y * 1.7 - time * 0.9) * 0.03 + twitch * 0.09 * clamp(p.y / 2.3, 0.0, 1.0);
        vec4 seen = modelViewMatrix * vec4(p, 1.0); toEye = -seen.xyz; normalV = normalMatrix * normal; gl_Position = projectionMatrix * seen; }`,
    fragmentShader: `uniform float time; varying vec3 normalV, toEye; varying vec3 spot;
      float grain(vec3 p){ return fract(sin(dot(p, vec3(12.98, 78.23, 37.7))) * 43758.5); }
      float smoke(vec3 p){ vec3 i = floor(p), f = fract(p); f = f*f*(3.0-2.0*f); float all = 0.0;
        for (int n = 0; n < 8; n++) { vec3 c = vec3(mod(float(n), 2.0), mod(floor(float(n) / 2.0), 2.0), floor(float(n) / 4.0)); vec3 w = mix(1.0 - f, f, c); all += grain(i + c) * w.x * w.y * w.z; }
        return all; }
      void main(){
        float holes = smoke(spot * vec3(34.0, 13.0, 34.0) - vec3(0.0, time * 2.4, 0.0));
        float gone = mix(0.72, 0.2, smoothstep(0.0, 1.3, spot.y));           // the legs are mostly smoke
        if (holes < gone) discard;
        float rim = pow(1.0 - abs(dot(normalize(normalV), normalize(toEye))), 4.0);
        float ember = smoothstep(gone + 0.05, gone, holes);
        vec2 eye = vec2(abs(spot.x - 0.024) - 0.029, (spot.y - 2.172) * 1.4);
        float eyes = spot.z > -0.10 ? smoothstep(0.009, 0.004, length(eye)) : 0.0;
        gl_FragColor = vec4(vec3(0.003, 0.001, 0.002) + vec3(1.5, 0.06, 0.02) * (rim * 0.05 + ember * 0.16) + vec3(4.0, 0.35, 0.1) * eyes, 1.0); }`,
  });

  const build = (surface) => {
    const body = loaded.thing.clone(true);
    body.traverse((part) => { if (part.isMesh) { part.material = surface; part.frustumCulled = false; } });
    return body;
  };
  const thing = { body: build(skin), plan, level: null, awake: false, awayFor: 0, isSeen: false, isHolding: false, pushes: 0, danger: null, distance: 14, demons: [], striker: null };
  thing.body.position.copy(HOME);
  scene.add(thing.body);

  const window = new THREE.Frustum(), matrix = new THREE.Matrix4(), chest = new THREE.Vector3(), step = new THREE.Vector3();

  // Can you see this spot right now?
  function canSee(position, camera) {
    matrix.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
    window.setFromProjectionMatrix(matrix);
    chest.copy(position).setY(position.y + 1.4);
    if (!window.intersectsSphere(new THREE.Sphere(chest, 0.55))) return false;
    // Walls: every step of the way must be somewhere a person could be.
    const steps = Math.ceil(Math.hypot(position.x - player.position.x, position.z - player.position.z) / 0.3);
    for (let i = 1; i < steps; i++) {
      const part = i / steps, x = player.position.x + (position.x - player.position.x) * part, forward = -(player.position.z + (position.z - player.position.z) * part);
      if (!player.areas.some(([left, right, near, far]) => x > left - 0.35 && x < right + 0.35 && forward > near - 0.35 && forward < far + 0.35)) return false;
    }
    return true;
  }

  const turnTo = (body, x, z, seconds) => {
    let turn = Math.atan2(x - body.position.x, z - body.position.z) - body.rotation.y;
    turn = Math.atan2(Math.sin(turn), Math.cos(turn));
    body.rotation.y += turn * Math.min(1, seconds * 6);
  };

  // Which way to walk: straight at you, or to the next doorway on the way.
  function nextStop(from) {
    const there = player.areaAt(player.position.x, -player.position.z);
    if (there < 0) return player.position;
    const cameFrom = new Map([[there, -1]]), waiting = [there];
    let here = -1;
    while (waiting.length) { // spread out from you until we reach it
      const now = waiting.shift(), [left, right, near, far] = player.areas[now];
      if (from.x >= left && from.x <= right && -from.z >= near && -from.z <= far) { here = now; break; }
      player.areas.forEach((area, i) => { if (!cameFrom.has(i) && overlap(player.areas[now], area)) { cameFrom.set(i, now); waiting.push(i); } });
    }
    const next = cameFrom.get(here) ?? -1;
    if (next < 0) return player.position;
    return place(...overlap(player.areas[here], player.areas[next])); // that spot is in both, so from there the next stop is the one after
  }
  // The middle of the part two areas share, if they touch.
  function overlap(a, b) {
    const left = Math.max(a[0], b[0]), right = Math.min(a[1], b[1]), near = Math.max(a[2], b[2]), far = Math.min(a[3], b[3]);
    return left < right && near < far ? [(left + right) / 2, (near + far) / 2] : null;
  }
  function chase(body, distance, seconds) {
    const goal = nextStop(body.position);
    step.copy(goal).sub(body.position).setY(0);
    const far = step.length();
    if (far < 0.01) return;
    step.multiplyScalar(Math.min(distance, far) / far);
    const { x, z } = body.position;
    const way = body.userData; // which side it is walking around something on
    way.blockedFor = Math.max(0, (way.blockedFor ?? 0) - seconds);
    if (!way.blockedFor) way.side = null;
    if (!player.isSolid(x + step.x, -(z + step.z)) || player.isSolid(x, -z)) { body.position.x += step.x; body.position.z += step.z; }
    else { // something is in the way: pick a side and keep to it
      way.side ??= Math.random() < 0.5 ? 1 : -1; way.blockedFor = 1.5;
      const isFree = (toX, toZ) => !player.isSolid(toX, -toZ) && player.areaAt(toX, -toZ) >= 0;
      search: for (const side of [way.side, -way.side]) {
        const aroundX = -step.z * side, aroundZ = step.x * side; // sideways
        for (const [moveX, moveZ] of [[aroundX, aroundZ], [Math.sign(aroundX) * distance, 0], [0, Math.sign(aroundZ) * distance]]) {
          if ((moveX || moveZ) && isFree(x + moveX, z + moveZ)) { body.position.x += moveX; body.position.z += moveZ; way.side = side; break search; }
        }
      }
    }
    turnTo(body, goal.x, goal.z, seconds);
  }

  thing.begin = (level) => { thing.level = level; };
  let untilAwake = null, closeFor = 0, stunned = 0, sinceStep = 0, breathIn = 0;
  thing.hearNoise = (loudness) => { if (untilAwake !== null) untilAwake -= thing.level.noiseWakesItBy * loudness; };
  thing.goHome = (seconds) => { thing.awayFor = seconds; thing.isHolding = false; thing.body.visible = false; thing.body.position.copy(HOME); closeFor = 0; stunned = 0; };

  function letGo() {
    thing.isHolding = false; stunned = 2.2; closeFor = 0;
    // Stagger back into the room, where you can see it.
    step.copy(thing.body.position).sub(player.position).setY(0).normalize();
    for (let i = 0; i < 24; i++) {
      const x = thing.body.position.x + step.x * 0.1, z = thing.body.position.z + step.z * 0.1;
      if (!player.canStand(x, -z)) break;
      thing.body.position.x = x; thing.body.position.z = z;
    }
  }
  // Shove it. Tired arms don't push as hard.
  thing.push = () => {
    if (!thing.isHolding) return;
    const strength = player.stamina >= METERS.staminaPerPush ? 1 : 0.3;
    player.change("stamina", -METERS.staminaPerPush);
    thing.pushes += strength; pose.reach.value = 0.55;
    sound.push();
    if (thing.pushes >= thing.level.pushesToBreakFree - 0.01) letGo();
  };

  // Returns "grab" at the moment it gets you, "hit" when a demon strikes.
  thing.update = (seconds, camera, clock) => {
    pose.time.value = demonPose.time.value = clock;
    if (untilAwake === null) untilAwake = thing.level.secondsUntilAwake;
    untilAwake -= seconds;
    if (untilAwake <= 0) thing.awake = true;
    let event = null, wantReach = 0, wantLean = 0;
    const body = thing.body;
    skin.envMapIntensity = 0.14 + loaded.brightnessAt(body.position) * 1.6;
    thing.danger = null;
    body.position.y += (plan.heightAt(body.position.x, -body.position.z) - body.position.y) * Math.min(1, seconds * 8);

    if (thing.awayFor > 0) {
      thing.awayFor -= seconds; thing.isSeen = false; thing.distance = 14;
      if (thing.awayFor <= 0) body.visible = true;
    } else if (thing.isHolding) {
      thing.isSeen = true; wantReach = 1; wantLean = 1;
      turnTo(body, player.position.x, player.position.z, seconds * 3);
      player.change("health", -thing.level.hurtsPerSecond * seconds);
    } else {
      thing.isSeen = canSee(body.position, camera);
      const distance = thing.distance = Math.hypot(body.position.x - player.position.x, body.position.z - player.position.z);
      const isInRoom = !plan.isTucked(body.position.x, -body.position.z);
      if (thing.isSeen && distance < 14) player.change("sanity", -METERS.sanityLostLookingAtIt * seconds * (distance < 6 ? 1 : 0.4));
      if (stunned > 0) { // it staggers, then slips away for a while
        stunned -= seconds; wantLean = 0.9;
        if (stunned <= 0) thing.goHome(thing.level.secondsAwayAfterPush);
      }
      else if (thing.awake) {
        const speed = thing.level.unseenSpeed * (thing.isSeen ? thing.level.watchedSpeed : 1);
        if (distance > 0.85 && speed > 0) {
          chase(body, speed * seconds, seconds);
          pose.stride.value += speed * seconds * 3.1;
          sinceStep += speed * seconds;
          if (sinceStep > 1) { sinceStep = 0; sound.heavyStep(Math.max(0.04, 1 - distance / 11)); }
        }
        if (!thing.isSeen && Math.random() < seconds * 0.2) sound.creak(Math.max(0.05, 1 - distance / 14));
        if (distance < 3.6) {
          wantReach = distance < 2.2 ? 1 : 0.4; wantLean = 0.5;
          breathIn -= seconds; if (breathIn <= 0) { breathIn = 1.3; sound.breath(1.3 - distance / 4); }
        }
        // Which way is it? The edge of your view darkens on that side.
        if (!thing.isSeen && isInRoom && distance < 6) {
          const angle = Math.atan2(-(body.position.x - player.position.x), -(body.position.z - player.position.z)) - player.turn;
          thing.danger = { side: -Math.sin(angle), behind: Math.max(0, -Math.cos(angle)), strength: 1 - distance / 6 };
        }
        // Watched on Simple, it can't grab you. Otherwise you get a moment to step away.
        const canGrab = distance < 1.25 && !(thing.isSeen && thing.level.watchedSpeed === 0);
        closeFor = canGrab ? closeFor + seconds : Math.max(0, closeFor - seconds * 2);
        if (closeFor > thing.level.grabsAfter) {
          thing.isHolding = true; thing.pushes = 0; closeFor = 0;
          player.change("sanity", -METERS.sanityLostWhenGrabbed);
          // It pulls you round to face it.
          step.copy(body.position).sub(player.position).setY(0).normalize().multiplyScalar(0.78);
          body.position.set(player.position.x + step.x, player.height, player.position.z + step.z);
          sound.grab();
          event = "grab";
        }
      }
    }
    pose.reach.value += (wantReach - pose.reach.value) * Math.min(1, seconds * 5);
    pose.lean.value += (wantLean - pose.lean.value) * Math.min(1, seconds * 5);
    pose.near.value = thing.isHolding ? 1 : Math.max(0, 1 - thing.distance / 6) ** 1.5;

    // Demons only exist while your mind is gone.
    demonPose.stride.value = clock * 4.2;
    for (const demon of thing.demons) demon.position.y = plan.heightAt(demon.position.x, -demon.position.z);
    if (thing.striker) {
      thing.strikeTime -= seconds;
      turnTo(thing.striker, player.position.x, player.position.z, seconds * 3);
      if (thing.strikeTime <= 0) { player.change("health", -MADNESS.demonHurts); thing.removeDemon(thing.striker); return "hit"; }
    } else for (const demon of thing.demons) {
      chase(demon, MADNESS.demonSpeed * seconds, seconds);
      if (!thing.isHolding && Math.hypot(demon.position.x - player.position.x, demon.position.z - player.position.z) < 0.95) { thing.striker = demon; thing.strikeTime = 0.75; sound.grab(); break; }
    }
    return event;
  };

  // Who has you right now? main.js turns your head toward its face.
  thing.faceInYourFace = (into) => {
    const body = thing.isHolding ? thing.body : thing.striker;
    return body ? into.copy(body.position).setY(body.position.y + 1.9) : null;
  };

  // ----- THE DEMONS IN YOUR MIND -----
  thing.addDemon = () => {
    const demon = build(demonSkin);
    // Appear somewhere behind you.
    for (let tries = 0; tries < 40; tries++) {
      const behind = player.turn + Math.PI + (Math.random() - 0.5) * (1 + tries * 0.15), far = 3 + Math.random() * 3.5;
      demon.position.set(player.position.x - Math.sin(behind) * far, 0, player.position.z - Math.cos(behind) * far);
      if (player.canStand(demon.position.x, -demon.position.z)) break;
    }
    scene.add(demon);
    thing.demons.push(demon);
  };
  thing.removeDemon = (demon) => { scene.remove(demon); thing.demons.splice(thing.demons.indexOf(demon), 1); if (thing.striker === demon) thing.striker = null; };
  thing.removeAllDemons = () => { while (thing.demons.length) thing.removeDemon(thing.demons[0]); };
  return thing;
}
