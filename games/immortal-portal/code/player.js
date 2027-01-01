// =====================================================================
// PLAYER — walking, looking, and the three meters
// =====================================================================
import * as THREE from "three";
import { PLAYER, METERS } from "./settings.js";

const BODY = 0.26; // how wide you are, from the middle out

export function createPlayer(camera) {
  const me = {
    position: new THREE.Vector3(),
    turn: 0, tilt: 0,
    sanity: 100, health: 100, stamina: 100, magic: 100,
    carrying: [], walked: 0, isMoving: false, isRunning: false, height: 0,
    areas: [], solids: [],
    litFor: 0, freshFor: 0, // seconds left of a light pill, and of a canteen
  };

  // Feeling fine again, at the start of a journey or after an ending.
  me.wakeUp = () => { me.sanity = me.health = me.stamina = 100; me.litFor = me.freshFor = 0; };

  // A room is a list of areas you can walk in, and solid things in the way.
  me.enter = (plan) => {
    me.areas = plan.areas.map((area) => [...area]); me.solids = plan.solids.map((solid) => [...solid]);
    me.position.set(plan.start[0], 0, -plan.start[1]); me.turn = plan.start[2] ?? 0; me.tilt = 0;
    me.carrying.length = 0; me.height = 0;
  };
  me.areaAt = (x, forward) => me.areas.findIndex(([left, right, near, far]) => x >= left && x <= right && forward >= near && forward <= far);
  me.canStand = (x, forward) => me.areaAt(x, forward) >= 0
    && !me.solids.some(([left, right, near, far]) => x > left - BODY && x < right + BODY && forward > near - BODY && forward < far + BODY);

  // For things that walk but are not you.
  me.isSolid = (x, forward) => me.solids.some(([left, right, near, far]) => x > left - 0.15 && x < right + 0.15 && forward > near - 0.15 && forward < far + 0.15);
  me.load = () => me.carrying.reduce((total, piece) => total + piece.weight, 0);

  me.look = (across, down) => {
    me.turn -= across;
    me.tilt = Math.max(-1.35, Math.min(1.35, me.tilt - down));
  };

  // stepX and stepY come from the thumb stick or the keyboard, -1 to 1.
  me.update = (seconds, stepX, stepY, wantsToRun, floorHeight) => {
    const push = Math.min(1, Math.hypot(stepX, stepY));
    me.isRunning = wantsToRun && push > 0.6 && me.stamina > 1;
    const heavy = Math.max(0.45, 1 - me.load() * PLAYER.slowerPerWeight);
    const speed = (me.isRunning ? PLAYER.runSpeed : PLAYER.walkSpeed) * heavy * push;
    if (push > 0.05) {
      const angle = Math.atan2(stepX, stepY) - me.turn;
      const moveX = Math.sin(angle) * speed * seconds;
      const moveForward = Math.cos(angle) * speed * seconds;
      const x = me.position.x, forward = -me.position.z;
      // Try each direction by itself, so you slide along walls.
      if (me.canStand(x + moveX, forward)) me.position.x += moveX;
      if (me.canStand(me.position.x, forward + moveForward)) me.position.z -= moveForward;
      me.walked += speed * seconds;
    }
    me.isMoving = push > 0.05;
    // Running and hauling gold tire you. A hurt body gets its breath back slower.
    let tired = me.stamina < METERS.staminaComesBackTo ? METERS.staminaBackPerSecond * (0.3 + 0.7 * me.health / 100) : 0;
    if (me.isMoving && (me.isRunning || me.carrying.length)) tired = -(me.isRunning ? METERS.staminaPerSecondRunning : 0) - me.load() * METERS.staminaPerWeightCarried;
    if (me.freshFor > 0) { me.freshFor -= seconds; tired = Math.max(0, tired); }
    if (me.litFor > 0) me.litFor -= seconds;
    me.stamina = clamp(me.stamina + tired * seconds);

    me.height += (floorHeight - me.height) * Math.min(1, seconds * 9);
    const bob = Math.sin(me.walked * 4.4) * 0.022 * push;
    camera.position.set(me.position.x, me.height + PLAYER.eyeHeight + bob, me.position.z);
    // A slipping mind sways.
    const sway = me.sanity < 45 ? Math.sin(performance.now() / 1300) * 0.035 * (1 - me.sanity / 45) : 0;
    camera.rotation.set(me.tilt, me.turn, sway, "YXZ");
  };

  me.change = (meter, amount) => {
    if (meter === "sanity" && amount < 0 && me.litFor > 0) return; // the light pill holds your mind together
    if (meter === "stamina" && amount < 0 && me.freshFor > 0) return;
    me[meter] = clamp(me[meter] + amount);
  };
  return me;
}

const clamp = (number) => Math.max(0, Math.min(100, number));
