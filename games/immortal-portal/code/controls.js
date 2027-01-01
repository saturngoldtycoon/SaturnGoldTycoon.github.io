// =====================================================================
// CONTROLS — thumbs on a phone, keyboard and mouse on a computer
// =====================================================================
import { view, fingerAt } from "./screen.js";

export function createControls(canvas, onLook, onUse, onDrop, onFire, onTap, signal) {
  const input = { x: 0, y: 0, run: false };
  const keys = new Set();
  const stick = document.getElementById("stick");
  const knob = stick.firstElementChild;
  let walkFinger = null, lookFinger = null, start = null, last = null;
  const landed = new Map(); // where and when each finger came down, to tell a tap from a drag

  // ----- TOUCH: left half walks, right half looks -----
  canvas.addEventListener("pointerdown", (e) => {
    if (e.pointerType === "mouse") {
      if (document.pointerLockElement === canvas) onFire();
      else canvas.requestPointerLock?.()?.catch?.(() => {});
      last = fingerAt(e); lookFinger = e.pointerId;
      return;
    }
    landed.set(e.pointerId, { at: fingerAt(e), time: e.timeStamp });
    if (fingerAt(e)[0] < view.width / 2 && walkFinger === null) {
      walkFinger = e.pointerId; start = fingerAt(e);
      stick.hidden = false; stick.style.left = start[0] + "px"; stick.style.top = start[1] + "px";
      knob.style.transform = "";
    } else if (lookFinger === null) { lookFinger = e.pointerId; last = fingerAt(e); }
  }, { signal });
  addEventListener("pointermove", (e) => {
    if (document.pointerLockElement === canvas) return onLook(e.movementX * 0.0024, e.movementY * 0.0024);
    if (e.pointerId === walkFinger) {
      let x = (fingerAt(e)[0] - start[0]) / 50, y = (fingerAt(e)[1] - start[1]) / 50;
      const push = Math.hypot(x, y);
      if (push > 1) { x /= push; y /= push; }
      input.x = x; input.y = -y; input.run = push > 1.5; // push past the edge to run
      knob.style.transform = `translate(${x * 40}px,${y * 40}px)`;
    } else if (e.pointerId === lookFinger) {
      const now = fingerAt(e);
      onLook((now[0] - last[0]) * 0.0062, (now[1] - last[1]) * 0.0052);
      last = now;
    }
  }, { signal });
  const lift = (e) => {
    const down = landed.get(e.pointerId); landed.delete(e.pointerId);
    if (down && e.type === "pointerup" && e.timeStamp - down.time < 320 && Math.hypot(fingerAt(e)[0] - down.at[0], fingerAt(e)[1] - down.at[1]) < 12) onTap(down.at);
    if (e.pointerId === walkFinger) { walkFinger = null; input.x = input.y = 0; input.run = false; stick.hidden = true; }
    if (e.pointerId === lookFinger) lookFinger = null;
  };
  addEventListener("pointerup", lift, { signal });
  addEventListener("pointercancel", lift, { signal });
  document.addEventListener("contextmenu", (e) => e.preventDefault());

  // ----- KEYBOARD: WASD walk, Shift run, E take, Q put down, F or click fires -----
  addEventListener("keydown", (e) => {
    if (e.repeat) return;
    keys.add(e.code);
    if (e.code === "KeyE") onUse();
    if (e.code === "KeyQ") onDrop();
    if (e.code === "KeyF" || e.code === "Space") onFire();
  }, { signal });
  addEventListener("keyup", (e) => keys.delete(e.code), { signal });
  addEventListener("blur", () => keys.clear(), { signal });

  for (const [id, action] of [["use", onUse], ["drop", onDrop], ["fire", onFire]]) {
    document.getElementById(id).addEventListener("pointerdown", (e) => { e.preventDefault(); e.stopPropagation(); action(); }, { signal });
  }

  input.read = () => {
    const held = (...names) => (names.some((name) => keys.has(name)) ? 1 : 0);
    const x = held("KeyD", "ArrowRight") - held("KeyA", "ArrowLeft"), y = held("KeyW", "ArrowUp") - held("KeyS", "ArrowDown");
    if (x || y) return { x, y, run: keys.has("ShiftLeft") || keys.has("ShiftRight") };
    return { x: input.x, y: input.y, run: input.run };
  };
  return input;
}
