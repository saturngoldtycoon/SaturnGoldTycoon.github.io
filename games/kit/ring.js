// =====================================================================
// THE RING — Ronald's gold ring, turning around the name of the game
// =====================================================================
// It's a real 3D ring. The graphics chip draws it fresh every frame, so there is no video to load.
// The back half goes on a canvas behind the name and the front half on one in front of it.
// Each game has its own marks cut into the band: see MARKS.

// ----- NUMBERS YOU CAN CHANGE -----
const TURN = 0.5; // how fast it spins
const ROCK = 0.9; // how fast it rocks from side to side
const SHARP = 2; // more dots is sharper, but more work for the phone

// Each mark is drawn in a box of 64 by 64, and goes around the ring again and again.
const MARKS = {
  paw: ["M32 33c9 0 17 10 17 17 0 6-6 8-10 7-3-1-5-1-7-1s-4 0-7 1c-4 1-10-1-10-7 0-7 8-17 17-17Z", "M13 27a6 8 0 1 0 .1 0Z", "M51 27a6 8 0 1 0 .1 0Z", "M24 11a6 9 0 1 0 .1 0Z", "M40 11a6 9 0 1 0 .1 0Z"],
  planet: ["M32 16a16 16 0 1 0 .1 0Z", "M2 42C10 50 52 34 62 20 58 36 14 58 2 42Z"],
  rocks: ["M4 52 20 18 30 34 42 10 60 52Z"],
  spiral: ["M32 32c0-5 8-5 8 2s-13 9-16-1 7-19 18-14 13 22 3 30-28 5-33-8 2-28 15-32l2 6c-10 3-15 13-11 23s17 12 24 6 5-18-3-21-15 4-12 9 6 3 5 0Z"],
  star: ["M32 6 39 25 59 25 43 37 49 57 32 45 15 57 21 37 5 25 25 25Z"],
  gem: ["M18 14H46L60 30 32 58 4 30Z"],
};

const SPACE = `attribute vec2 at; varying vec2 v; void main(){ v = at; gl_Position = vec4(at, 0., 1.); }`;
// For every dot on the screen: walk along the line of sight until it touches the ring.
const PAINT = `precision highp float;
varying vec2 v; uniform float time, isFront, wide, dot_; uniform sampler2D marks;
mat3 turnX(float a){ float c = cos(a), s = sin(a); return mat3(1.,0.,0., 0.,c,s, 0.,-s,c); }
mat3 turnZ(float a){ float c = cos(a), s = sin(a); return mat3(c,s,0., -s,c,0., 0.,0.,1.); }
float box(vec2 p, vec2 b, float r){ vec2 q = abs(p) - b + r; return length(max(q, 0.)) + min(max(q.x, q.y), 0.) - r; }
// How far this point is from the ring: a flat band, with a groove around the top and the bottom.
float ring(vec3 p){
  vec2 q = vec2(length(p.xz) - .86, p.y);
  float d = box(q, vec2(.13, .1), .016);
  float groove = box(vec2(q.x + .035, abs(q.y) - .1), vec2(.032, .035), .01);
  return max(d, -groove);
}
vec3 facing(vec3 p){ vec2 e = vec2(.0015, 0.); return normalize(vec3(ring(p+e.xyy)-ring(p-e.xyy), ring(p+e.yxy)-ring(p-e.yxy), ring(p+e.yyx)-ring(p-e.yyx))); }
// The room that shines back in the gold: dark, with a few big lamps.
float lamp(float x, float at, float size){ return smoothstep(size, size * .55, abs(x - at)); }
vec3 room(vec3 d){
  float a = atan(d.x, d.z);
  float light = .1 + .5 * smoothstep(-.4, .95, d.y);
  light += 1.15 * lamp(a, -.62, .5) + 1. * lamp(a, .78, .36) + .5 * lamp(a, .1, .1) + .7 * lamp(abs(a), 2.4, .55);
  light *= .5 + .5 * smoothstep(-.8, .0, d.y);
  return vec3(light);
}
void main(){
  vec2 s = vec2(v.x * wide, v.y);
  mat3 tilt = turnX(.42 + .06 * sin(time * ${ROCK.toFixed(2)})) * turnZ(.13 * sin(time * ${(ROCK * 0.77).toFixed(2)} + 1.));
  vec3 eye = vec3(0., 0., 5.2) , look = normalize(vec3(s * .172, -1.));
  eye = eye * tilt; look = look * tilt;  // into the ring's own space
  float far = 4.1, d = 1., near = 1.; vec3 p, best;
  for (int i = 0; i < 70; i++){ p = eye + look * far; d = ring(p); if (d < .0012 || far > 6.6) break; if (d < near) { near = d; best = p; } far += d * .92; }
  // Right at the edge a dot is only partly covered, so the outline is smooth.
  float cover = d < .0012 ? 1. : 1. - near / dot_;
  if (cover <= 0.) { gl_FragColor = vec4(0.); return; }
  if (cover < 1.) p = best;
  vec3 middle = normalize(eye * vec3(1., 0., 1.));
  float side = dot(normalize(p * vec3(1., 0., 1.)), middle);
  if ((side > 0.) != (isFront > .5)) { gl_FragColor = vec4(0.); return; }
  vec3 n = facing(p);
  float around = atan(p.x, p.z), r = length(p.xz), cut = 0.;
  if (r > .97 && abs(p.y) < .085) {
    vec2 m = vec2(fract((around / 6.28319 + time * ${(TURN / 6.28319).toFixed(4)}) * 15.), p.y / .17 + .5);
    vec2 e = vec2(.02, .05);
    float here = texture2D(marks, m).r;
    vec2 slope = vec2(texture2D(marks, m + vec2(e.x, 0.)).r - texture2D(marks, m - vec2(e.x, 0.)).r, texture2D(marks, m + vec2(0., e.y)).r - texture2D(marks, m - vec2(0., e.y)).r);
    vec3 along = normalize(vec3(p.z, 0., -p.x));
    n = normalize(n + along * slope.x * .5 + vec3(0., slope.y * .5, 0.));
    cut = here;
  }
  // a few thin scratches that turn with it, so even the plain gold is seen turning
  float turned = around + time * ${TURN.toFixed(2)};
  float brushed = .5 + .5 * sin(turned * 23.) * sin(turned * 41. + r * 30.);
  vec3 up = tilt * n, out_ = tilt * reflect(look, n);
  float shine = room(out_).x * (.9 + .1 * brushed);
  vec3 gold = mix(vec3(.13, .06, .01), vec3(.96, .7, .2), clamp(shine, 0., 1.));
  gold = mix(gold, vec3(1., .93, .68), smoothstep(.8, 1.35, shine));
  gold *= 1. - cut * .62;
  float groove = smoothstep(.03, .0, abs(r - .825) - .012) * step(.02, abs(n.y)) ;
  gold *= 1. - .45 * groove * step(abs(p.y), .088);
  float edge = pow(1. - abs(dot(look, n)), 3.); gold += vec3(.5, .33, .1) * edge * .5;
  gold *= .74 + .26 * smoothstep(-.9, .25, side); // the far side is a little darker
  gl_FragColor = vec4(gold, 1.) * cover;
}`;

function marksPicture(mark) {
  const canvas = Object.assign(document.createElement("canvas"), { width: 128, height: 128 });
  const pen = canvas.getContext("2d");
  pen.fillStyle = "#000";
  pen.fillRect(0, 0, 128, 128);
  pen.fillStyle = "#fff";
  pen.filter = "blur(1px)";
  pen.translate(10, 14);
  pen.scale(1.7, 1.56);
  for (const line of MARKS[mark] ?? MARKS.gem) pen.fill(new Path2D(line));
  return canvas;
}
function startPainter(mark) {
  const canvas = document.createElement("canvas");
  const gl = canvas.getContext("webgl", { alpha: true, antialias: false, premultipliedAlpha: true, preserveDrawingBuffer: true });
  if (!gl) return null;
  const program = gl.createProgram();
  for (const [kind, words] of [[gl.VERTEX_SHADER, SPACE], [gl.FRAGMENT_SHADER, PAINT]]) {
    const shader = gl.createShader(kind);
    gl.shaderSource(shader, words);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) return console.warn(gl.getShaderInfoLog(shader)), null;
    gl.attachShader(program, shader);
  }
  gl.linkProgram(program);
  gl.useProgram(program);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(gl.getAttribLocation(program, "at"), 2, gl.FLOAT, false, 0, 0);
  gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, marksPicture(mark));
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.REPEAT);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  const at = (name) => gl.getUniformLocation(program, name);
  const [time, isFront, wide, dot] = ["time", "isFront", "wide", "dot_"].map(at);
  return (seconds, front, w, h) => {
    if (canvas.width !== w || canvas.height !== h) [canvas.width, canvas.height] = [w, h];
    gl.viewport(0, 0, w, h);
    gl.uniform1f(time, seconds);
    gl.uniform1f(isFront, front ? 1 : 0);
    gl.uniform1f(wide, w / h);
    gl.uniform1f(dot, 2 / h);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    return canvas;
  };
}

// Turns the ring on two canvases, one behind the name and one in front of it.
// It rests while the page is hidden.
export function turnRing(back, front, mark) {
  const paint = startPainter(mark);
  if (!paint) return back.parentElement.classList.add("no-ring");
  const wantsStill = matchMedia("(prefers-reduced-motion: reduce)").matches;
  let isDone = false;
  const turn = (now) => {
    if (!back.isConnected) return; // the page is gone
    const { clientWidth: w, clientHeight: h } = back;
    if (w && !document.hidden) {
      const sharp = Math.min(SHARP, devicePixelRatio || 1);
      const size = [Math.round(w * sharp), Math.round(h * sharp)];
      for (const canvas of [back, front]) {
        if (canvas.width !== size[0] || canvas.height !== size[1]) [canvas.width, canvas.height] = size;
        const pen = canvas.getContext("2d");
        pen.clearRect(0, 0, ...size);
        pen.drawImage(paint(wantsStill ? 1 : now / 1000, canvas === front, ...size), 0, 0);
      }
      isDone = wantsStill;
    }
    if (!isDone) requestAnimationFrame(turn);
  };
  requestAnimationFrame(turn);
}
