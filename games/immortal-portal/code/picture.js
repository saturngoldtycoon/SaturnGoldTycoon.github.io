// =====================================================================
// PICTURE — draws each frame, then finishes it like a film camera would
// =====================================================================
// 1. Draw the room upside down, for the puddles.
// 2. Draw the room.
// 3. Make the bright parts glow, add film grain, and bend the picture
//    when your mind is slipping.
import * as THREE from "three";
import { reflectionInfo } from "./room.js";
import { view } from "./screen.js";

export function createPicture(renderer, scene, camera) {
  const film = { type: THREE.HalfFloatType, samples: 4 };
  const main = new THREE.WebGLRenderTarget(4, 4, film);
  const mirror = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType });
  const glowA = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType }), glowB = glowA.clone();
  const mirrorCamera = new THREE.PerspectiveCamera();
  const flat = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const vertexShader = "varying vec2 v; void main(){ v = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }";
  const blur = new THREE.ShaderMaterial({ depthTest: false, vertexShader, uniforms: { source: { value: null }, step: { value: new THREE.Vector2() }, cut: { value: 0 } },
    fragmentShader: `varying vec2 v; uniform sampler2D source; uniform vec2 step; uniform float cut;
      void main(){ vec3 sum = vec3(0.0); float all = 0.0;
        for (int i = -5; i <= 5; i++) { float w = exp(-float(i*i) / 9.0); vec3 c = texture2D(source, v + step * float(i)).rgb; sum += min(max(c - cut, 0.0), 6.0) * w; all += w; }
        gl_FragColor = vec4(sum / all, 1.0); }` });
  const finish = new THREE.ShaderMaterial({ depthTest: false, vertexShader,
    uniforms: { source: { value: null }, glow: { value: null }, time: { value: 0 }, slip: { value: 0 }, mad: { value: 0 }, hurt: { value: 0 }, burst: { value: 0 }, white: { value: 0 }, fadeIn: { value: 0 }, aspect: { value: 1 }, tint: { value: new THREE.Vector3(1, 1, 1) }, isMirror: { value: 0 } },
    fragmentShader: `varying vec2 v; uniform sampler2D source, glow; uniform float time, slip, mad, hurt, burst, white, fadeIn, aspect, isMirror; uniform vec3 tint;
      float grain(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
      void main(){
        vec2 p = vec2(mix(v.x, 1.0 - v.x, isMirror), v.y), c = p - 0.5;
        p += slip * 0.011 * vec2(sin(v.y * 9.0 + time * 1.1), cos(v.x * 8.0 - time * 0.9));
        p -= c * burst * 0.25 * smoothstep(0.5, 0.0, length(c * vec2(aspect, 1.0)));
        float split = 0.0008 + slip * 0.006 + burst * 0.01;
        vec3 color = vec3(texture2D(source, p + c * split).r, texture2D(source, p).g, texture2D(source, p - c * split).b);
        color += texture2D(glow, p).rgb * 0.4;
        float gray = dot(color, vec3(0.3, 0.59, 0.11));
        vec3 madColor = gray * vec3(0.72, 0.5, 1.3) + max(color.r - color.g * 1.7, 0.0) * vec3(1.5, 0.0, 0.08); // violet, but red stays red
        color = mix(color, madColor, mad * 0.8);
        color = mix(vec3(dot(color, vec3(0.3, 0.59, 0.11))), color, 0.88); // a little less colorful, like old film
        color *= 2.5 * tint; // overall brightness, and the color of the room
        color = (color * (2.51 * color + 0.03)) / (color * (2.43 * color + 0.59) + 0.14); // film look
        float corner = smoothstep(0.95, 0.25, length(c * vec2(0.9, 1.05)));
        color *= mix(1.0 - 0.35 * slip, 1.0, corner) * (0.42 + 0.58 * corner);
        color = mix(color, vec3(0.45, 0.0, 0.0), hurt * (1.0 - corner * 0.6));
        color = pow(clamp(color, 0.0, 1.0), vec3(1.0 / 2.2));
        color += (grain(v * 900.0 + fract(time)) - 0.5) * (0.035 + slip * 0.05);
        color = mix(color, vec3(1.0, 0.93, 0.78), white) * fadeIn;
        gl_FragColor = vec4(color, 1.0); }` });
  const sheet = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), finish);
  sheet.frustumCulled = false;
  const page = new THREE.Scene(); page.add(sheet);
  const draw = (material, target) => { sheet.material = material; renderer.setRenderTarget(target); renderer.render(page, flat); };

  let sharpness = Math.min(devicePixelRatio || 1, 1.6), slow = 0, frames = 0;
  const picture = { values: finish.uniforms, hideFromMirror: [], hasPuddles: false };
  picture.throwAway = () => { for (const target of [main, mirror, glowA, glowB]) target.dispose(); };
  picture.resize = () => {
    renderer.setPixelRatio(sharpness);
    renderer.setSize(view.width, view.height, false);
    const w = Math.max(2, Math.floor(view.width * sharpness)), h = Math.max(2, Math.floor(view.height * sharpness));
    main.setSize(w, h); mirror.setSize(w >> 1, h >> 1); glowA.setSize(w >> 2, h >> 2); glowB.setSize(w >> 2, h >> 2);
    reflectionInfo.screen.value.set(w, h);
    camera.aspect = view.width / view.height;
    // Tall screens need a taller view, so you can still see to the sides.
    // Wide screens never show more than about 100 degrees, so nothing looks stretched.
    const widest = (2 * Math.atan(Math.tan((50 * Math.PI) / 180) / camera.aspect) * 180) / Math.PI;
    camera.fov = camera.aspect < 1 ? 82 : Math.min(68, widest);
    camera.updateProjectionMatrix();
    finish.uniforms.aspect.value = camera.aspect;
  };
  // If the phone can't keep up, draw a little less sharply.
  picture.watchSpeed = (seconds) => {
    frames++;
    if (frames < 60) return;
    slow = seconds > 1 / 38 ? slow + 1 : Math.max(0, slow - 1);
    if (slow > 50 && sharpness > 0.8) { sharpness = Math.max(0.8, sharpness - 0.2); slow = 0; frames = 0; picture.resize(); }
  };
  picture.draw = (clock) => {
    reflectionInfo.time.value = clock;
    camera.updateMatrixWorld();
    mirrorCamera.copy(camera, false);
    mirrorCamera.position.y = -camera.position.y;
    mirrorCamera.rotation.set(-camera.rotation.x, camera.rotation.y, -camera.rotation.z, "YXZ");
    mirrorCamera.updateMatrixWorld();
    reflectionInfo.picture.value = null;
    for (const item of picture.hideFromMirror) item.visible = false;
    if (picture.hasPuddles) { renderer.setRenderTarget(mirror); renderer.render(scene, mirrorCamera); }
    for (const item of picture.hideFromMirror) item.visible = true;
    reflectionInfo.picture.value = mirror.texture;
    renderer.setRenderTarget(main); renderer.render(scene, camera);

    // Keep only the bright parts, then blur them twice so the glow is smooth.
    const blurOnce = (from, to, cut, x, y) => {
      blur.uniforms.source.value = from.texture; blur.uniforms.cut.value = cut;
      blur.uniforms.step.value.set(x / glowA.width, y / glowA.height); draw(blur, to);
    };
    blurOnce(main, glowA, 0.9, 0.25, 0);
    blurOnce(glowA, glowB, 0, 0, 1);
    blurOnce(glowB, glowA, 0, 1.5, 0);
    blurOnce(glowA, glowB, 0, 0, 1.5);
    finish.uniforms.source.value = main.texture; finish.uniforms.glow.value = glowB.texture; finish.uniforms.time.value = clock;
    draw(finish, null);
  };
  return picture;
}
