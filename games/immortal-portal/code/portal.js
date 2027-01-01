// =====================================================================
// PORTAL — dead glass with the SGT symbol inside, until it wakes
// =====================================================================
import * as THREE from "three";
import { place } from "./room.js";

export async function createPortal(scene, plan) {
  const symbol = await new THREE.TextureLoader().loadAsync("./media/sgt-symbol.png");
  symbol.colorSpace = THREE.SRGBColorSpace;
  const shape = symbol.image.width / symbol.image.height;
  const surface = new THREE.ShaderMaterial({
    uniforms: { time: { value: 0 }, open: { value: 0 }, symbol: { value: symbol }, shape: { value: shape } },
    vertexShader: "varying vec2 v; void main(){ v = (uv - 0.5) * 2.0; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }",
    fragmentShader: `varying vec2 v; uniform float time, open, shape; uniform sampler2D symbol;
      float grain(vec2 p){ return fract(sin(dot(p, vec2(12.98, 78.23))) * 43758.5); }
      float cloud(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.0-2.0*f);
        return mix(mix(grain(i), grain(i+vec2(1,0)), f.x), mix(grain(i+vec2(0,1)), grain(i+vec2(1,1)), f.x), f.y); }
      void main(){
        float r = length(v), a = atan(v.y, v.x);
        vec2 q = v / 0.66; q.y *= shape; q = q * 0.5 + 0.5;
        vec4 mark = (q.x > 0.0 && q.x < 1.0 && q.y > 0.0 && q.y < 1.0) ? texture2D(symbol, q) : vec4(0.0);
        vec3 asleep = vec3(0.004, 0.005, 0.008) + mark.rgb * mark.a * (0.32 + 0.06 * sin(time * 0.9));
        // Wind the picture around the middle, so it drains like water.
        float turn = a + 2.4 / (r + 0.25) - time * 0.55;
        vec2 way = vec2(cos(turn), sin(turn));
        float arms = cloud(way * 2.1 + vec2(r * 3.0 - time * 0.5, 9.0)) * 0.5 + cloud(way * 5.0 + vec2(20.0, r * 9.0 - time * 1.1)) * 0.3 + cloud(way * 13.0 + r * 22.0 - time * 2.0) * 0.2;
        float bright = smoothstep(0.42, 0.78, arms);
        vec3 fire = mix(vec3(0.006, 0.004, 0.008), vec3(0.62, 0.27, 0.05), bright) + vec3(0.6, 0.42, 0.2) * bright * bright * bright;
        fire *= smoothstep(0.05, 0.5, r);                          // a deep, dark throat
        fire += vec3(2.2, 1.9, 1.4) * exp(-r * r * 900.0);         // one far light at the end
        fire += mark.rgb * mark.a * 0.35 * (1.0 - bright);
        fire *= smoothstep(1.0, 0.9, r) * 0.6 + 0.4;
        float edge = smoothstep(open * 1.25, open * 1.25 - 0.22, r);
        vec3 rim = vec3(5.0, 2.6, 0.7) * smoothstep(0.12, 0.0, abs(r - open * 1.2)) * step(0.01, open) * step(open, 0.99);
        gl_FragColor = vec4(mix(asleep, fire, edge) + rim, 1.0); }`,
  });
  const disc = new THREE.Mesh(new THREE.CircleGeometry(1.52, 96), surface);
  disc.position.copy(place(...plan.portal));
  scene.add(disc);
  const light = new THREE.PointLight("#ffb04a", 0, 16, 1.5);
  light.position.copy(place(plan.portal[0], plan.portal[1] - 0.8, plan.portal[2]));
  scene.add(light);

  const portal = { isOpen: false, amount: 0 };
  portal.update = (seconds, clock) => {
    if (portal.isOpen) portal.amount = Math.min(1, portal.amount + seconds * 0.3);
    surface.uniforms.time.value = clock;
    surface.uniforms.open.value = portal.amount;
    light.intensity = portal.amount * (5 + Math.sin(clock * 7) * 0.7);
  };
  return portal;
}
