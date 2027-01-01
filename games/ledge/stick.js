// =====================================================================
// STICK — how the game looks when you draw it in a notebook
// =====================================================================
// A gold pencil and a piece of paper, and as few lines as it takes.
// Every line is drawn again a few times a second, a little different, so it shivers.
// It gets everything it needs from game.js in one package, called now.
import { clamp, mix, between } from "../kit/kit.js";
import { inBlanket, blanketLow } from "./arcade.js";
import { POWERS } from "./powers.js";

const PAPER = "#f4f2ec";
const PENCIL = "rgba(172, 118, 8, .78)"; // every line is drawn twice, so it ends up darker
const FAINT = "rgba(172, 118, 8, .34)";
let now, time, pen, tall, zoom;

// ----- THE PEN -----
// The same name always shivers the same way, so a picture holds together.
function shaky(name) {
  let n = (Math.floor(time * 6) % 3) * 7919 + 17;
  for (const letter of name) n = (n * 31 + letter.charCodeAt(0)) % 2147483647;
  return () => ((n = (n * 16807) % 2147483647) / 2147483647) * 2 - 1;
}
function line(name, points, thick = 3, color = PENCIL) {
  for (const pass of ["", "again"]) {
    const shiver = shaky(name + pass);
    const path = [];
    for (let i = 0; i < points.length - 1; i++) {
      const [[x, y], [a, b]] = [points[i], points[i + 1]];
      const many = Math.max(1, Math.round(Math.hypot(a - x, b - y) / 22));
      for (let k = 0; k < many; k++)
        path.push([mix(x, a, k / many) + shiver() * 1.2, mix(y, b, k / many) + shiver() * 1.2]);
    }
    path.push(points.at(-1));
    pen.strokeStyle = color;
    pen.lineWidth = thick * 0.72;
    pen.lineCap = pen.lineJoin = "round";
    pen.beginPath();
    pen.moveTo(...path[0]);
    for (let i = 1; i < path.length - 1; i++) {
      const [[x, y], [a, b]] = [path[i], path[i + 1]];
      pen.quadraticCurveTo(x, y, (x + a) / 2, (y + b) / 2);
    }
    pen.lineTo(...path.at(-1));
    pen.stroke();
  }
}
function circle(name, x, y, size, thick = 2.8) {
  const points = Array.from({ length: 15 }, (_, i) => {
    const turn = (i / 14) * 6.35 + 0.5;
    return [x + Math.cos(turn) * size, y + Math.sin(turn) * size];
  });
  pen.fillStyle = PAPER;
  pen.beginPath();
  pen.arc(x, y, size, 0, 7);
  pen.fill();
  line(name, points, thick);
}
// Pencil shading: a few slanted lines.
function shade(name, x, y, wide, high, gap = 6) {
  for (let i = 0; i * gap < wide + high; i++) {
    const a = Math.min(wide, i * gap),
      b = Math.max(0, i * gap - wide);
    const c = Math.max(0, i * gap - high),
      d = Math.min(high, i * gap);
    line(
      name + i,
      [
        [x + a, y + b],
        [x + c, y + d],
      ],
      1.6,
    );
  }
}

export function drawStick(screenPen, everything) {
  now = everything;
  pen = screenPen;
  time = performance.now() / 1000;
  zoom = now.zoom;
  tall = now.TALL * zoom;
  const v = Object.fromEntries(Object.entries(now.v).map(([name, dots]) => [name, dots * zoom])); // from dots to screen sizes
  const X = (x) => now.X(x) * zoom;
  pen.save();
  if (now.shake > 0) pen.translate(between(-3, 3), between(-3, 3));
  drawPaper(v);
  drawLedge(v, X);
  line(
    "ground",
    [
      [0, v.ground],
      [v.wide * 0.3, v.ground - 2],
      [v.wide * 0.7, v.ground + 2],
      [v.wide, v.ground],
    ],
    3.4,
  );
  if (now.isOn) {
    if (Math.abs(now.wind.now) > 0.015) drawWind(v);
    for (const one of now.people) drawSpot(v, X, one);
    drawHelp(v, X);
    drawBlanket(v, X);
    now.rescuers.forEach((one, i) => drawRescuer(v, X(one.x), one, i));
    for (const one of now.people) drawOne(v, X(one.x), one);
    for (const rock of now.rocks) if (rock.warn <= 0) drawRock(rock.x * zoom, rock.y * zoom);
    for (const drop of now.drops) if (drop.isOut && !drop.isDone) drawDrop(v, X(drop.x), drop);
    for (const grain of now.dust) {
      pen.fillStyle = PENCIL;
      pen.fillRect(grain.x * zoom, grain.y * zoom, 3, 3);
    }
    if (now.place.isDark) scribbleDark(v, X);
    drawPowers(v);
    for (const note of now.notes) {
      pen.font = `${Math.round(tall * 0.42)}px "Patrick Hand", cursive`;
      pen.textAlign = "center";
      pen.globalAlpha = clamp(2 - note.time * 2);
      pen.fillStyle = "#8a5c04";
      pen.fillText(
        note.text.toLowerCase(),
        clamp(X(note.x), 60, v.wide - 60),
        v.blanketY - tall * (1.35 + note.row * 0.42 + note.time * 0.5),
      );
      pen.globalAlpha = 1;
    }
  }
  pen.restore();
}
function drawPaper(v) {
  pen.fillStyle = PAPER;
  pen.fillRect(-9, -9, v.wide + 18, v.high + 18);
}
function drawRock(x, y) {
  circle("rock", x, y, tall * 0.2);
  shade("rockshade", x - tall * 0.1, y - tall * 0.08, tall * 0.2, tall * 0.18, 7);
}

// ----- THE LEDGE, with a gap wherever a piece broke off -----
function drawLedge(v, X) {
  const gaps = (now.holes ?? [])
    .map((hole) => [X(hole.x) - hole.half * zoom, X(hole.x) + hole.half * zoom])
    .sort((a, b) => a[0] - b[0]);
  let from = -10;
  const pieces = [];
  for (const [a, b] of gaps) {
    if (a > from + 4) pieces.push([from, a]);
    from = Math.max(from, b);
  }
  if (from < v.wide + 10) pieces.push([from, v.wide + 10]);
  const under = (x) => v.ledgeLow - 8 + Math.sin(x / 31) * 7 + Math.sin(x / 11) * 4;
  for (const [a, b] of pieces) {
    const low = [[a, v.ledgeY]];
    for (let x = a; x < b; x += 24) low.push([x, under(x)]);
    low.push([b, under(b)], [b, v.ledgeY]);
    pen.fillStyle = PAPER;
    pen.beginPath();
    for (const point of low) pen.lineTo(...point);
    pen.fill();
    line("under" + Math.round(a), low, 3.4);
    line(
      "top" + Math.round(a),
      [
        [a, v.ledgeY],
        [b, v.ledgeY],
      ],
      4,
    );
    for (let x = a + 12; x < b - 6; x += 30)
      line(
        "dash" + Math.round(x),
        [
          [x, under(x) - 3],
          [x - 9, under(x) - 15],
        ],
        1.7,
      );
  }
}

// ----- STICK PEOPLE -----
// Everything is a part of how tall they are. y 0 is the feet, and up is minus.
function figure(name, x, feet, size, arms, legs, lean = 0) {
  const head = size * 0.17,
    neck = -size * 0.66,
    hip = -size * 0.34;
  const at = ([a, b]) => [a * size, b * size];
  pen.save();
  pen.translate(x, feet + hip);
  pen.rotate(lean);
  pen.translate(0, -hip);
  legs.forEach((leg, i) => line(name + "leg" + i, [[0, hip], ...leg.map(at)], 3));
  line(
    name + "body",
    [
      [0, neck],
      [0, hip],
    ],
    3,
  );
  arms.forEach((arm, i) => line(name + "arm" + i, [[0, neck + size * 0.08], ...arm.map(at)], 3));
  circle(name + "head", 0, neck - head, head);
  pen.restore();
}
function drawRescuer(v, hand, one, i) {
  const side = i ? -1 : 1;
  const { tight } = now;
  const x = hand - side * tall * 0.36;
  const step = Math.abs(one.speed) > 0.03 ? Math.sin(time * 18 + i) * 0.13 : 0;
  const lean = -side * tight * 0.28;
  const handY = now.numb > 0 ? v.ground - tall * 0.25 : v.blanketY;
  const legs = [
    [
      [-0.09 + step, -0.16],
      [-0.12 + step, 0],
    ],
    [
      [0.1 - step, -0.16],
      [0.11 - step, 0],
    ],
  ];
  figure("rescuer" + i, x, v.ground, tall, [], legs, lean);
  const shoulder = [x + Math.sin(lean) * tall * 0.26, v.ground - tall * 0.58];
  for (const k of [0, 1])
    line(
      "hold" + i + k,
      [
        [shoulder[0], shoulder[1] + k * 4],
        [(shoulder[0] + hand) / 2, (shoulder[1] + handY) / 2 + tall * (0.06 + k * 0.05) * (1.4 - tight)],
        [hand, handY + k * 4],
      ],
      3,
    );
}
function drawBlanket(v, X) {
  const landed = inBlanket(now.people);
  const a = X(now.rescuers[0].x),
    b = X(now.rescuers[1].x);
  const top = [],
    low = [];
  for (let i = 0; i <= 16; i++) {
    const along = i / 16;
    const x = mix(a, b, along);
    const y = v.blanketY + blanketLow(along, now.sag, landed) * (v.ground - v.blanketY);
    top.push([x, y]);
    low.push([x, y + 4 + tall * 0.36 * along * (1 - along)]);
  }
  line("blanket", top, 3.6);
  line("fringe", low, 1.8, FAINT);
}
function drawOne(v, x, one) {
  const size = one.kind === "kid" ? tall * 0.72 : tall;
  const s = Math.sin(time * 9 + one.name * 3);
  const deep = v.ground - v.blanketY;
  const walk = [
    [
      [s * 0.1, -0.17],
      [s * 0.16, 0],
    ],
    [
      [-s * 0.1, -0.17],
      [-s * 0.16, 0],
    ],
  ];
  const sit = [
    [
      [-0.2, -0.3],
      [-0.3, -0.12],
    ],
    [
      [0.2, -0.3],
      [0.3, -0.12],
    ],
  ];
  const hang = [
    [
      [-0.12, -0.42],
      [-0.1 - s * 0.06, -0.3],
    ],
    [
      [0.12, -0.42],
      [0.1 + s * 0.06, -0.3],
    ],
  ];
  const up = [
    [
      [-0.22, -0.68],
      [-0.3 + s * 0.05, -0.95],
    ],
    [
      [0.22, -0.68],
      [0.32 - s * 0.05, -0.92],
    ],
  ];
  const out = [
    [
      [-0.22, -0.6],
      [-0.38, -0.66],
    ],
    [
      [0.22, -0.6],
      [0.38, -0.66],
    ],
  ];
  const name = "person" + one.name;
  let feet = v.ground;
  if (one.doing === "walk") figure(name, x, (feet = v.ledgeY - now.hopOver(one) * zoom), size, hang, walk);
  else if (one.doing === "uhoh")
    figure(name, x + between(-1, 1), (feet = v.ledgeY), size, out, [
      [
        [-0.08, -0.16],
        [-0.1, 0],
      ],
      [
        [0.08, -0.16],
        [0.1, 0],
      ],
    ]);
  else if (one.doing === "fall")
    figure(
      name,
      x,
      (feet = mix(v.ledgeY, v.blanketY, one.fell)),
      size,
      up,
      [
        [
          [-0.18, -0.22],
          [-0.1 + s * 0.04, -0.04],
        ],
        [
          [0.2, -0.24],
          [0.24 - s * 0.04, -0.06],
        ],
      ],
      s * 0.1,
    );
  else if (one.doing === "off")
    figure(
      name,
      x,
      (feet = v.blanketY + deep * one.depth),
      size,
      one.isSoft ? up : hang,
      one.depth < 0.95 ? sit : walk,
    );
  else if (one.doing === "carried") {
    feet = v.ground - 20 - one.time * 260;
    figure(name, x, feet, size, up, hang);
    drawDusty(v, x, feet - size * 1.25);
  } else if (one.doing === "dizzy") {
    const isDown = one.time < 1.6;
    figure(name, x, feet, size, out, isDown ? sit : walk, isDown ? 0 : s * 0.15);
    if (isDown)
      for (let i = 0; i < 3; i++)
        circle(
          "dizzy" + i,
          x + Math.cos(time * 5 + i * 2.1) * size * 0.3,
          feet - size * 1.12 + Math.sin(time * 5 + i * 2.1) * size * 0.08,
          3,
          1.5,
        );
  } else
    figure(
      name,
      x,
      (feet = v.blanketY + deep * one.depth + size * 0.12),
      size,
      up,
      sit,
      one.doing === "flung" ? one.time * 7 : 0,
    );
  if (one.kind !== "gold") return;
  const sack = size * 0.17,
    sx = x + size * 0.32,
    sy = feet - size * 0.36;
  circle(name + "sack", sx, sy, sack);
  line(
    name + "tie",
    [
      [sx - sack * 0.6, sy - sack * 1.4],
      [sx, sy - sack * 0.95],
      [sx + sack * 0.6, sy - sack * 1.4],
    ],
    2.4,
  );
}
// ----- POWER-UPS: a stick friend in a box -----
// The ears or the hair say who it is. Every stroke goes from -1 to 1.
const HAIR = {
  cody: [
    [
      [-0.5, -0.25],
      [-0.95, -0.95],
      [-0.2, -0.6],
    ],
    [
      [0.5, -0.25],
      [0.95, -0.95],
      [0.2, -0.6],
    ],
  ],
  dusty: [
    [
      [-0.75, 0.2],
      [-0.8, -0.3],
      [-0.4, -0.85],
      [0.4, -0.85],
      [0.8, -0.3],
      [0.75, 0.2],
    ],
  ],
  harrison: [
    [
      [-0.45, -0.45],
      [-0.95, -0.1],
      [-0.75, 0.45],
    ],
    [
      [0.45, -0.45],
      [0.95, -0.1],
      [0.75, 0.45],
    ],
  ],
  curia: [
    [
      [0, -0.6],
      [-0.6, -0.5],
      [-0.75, 0.6],
    ],
    [
      [0, -0.6],
      [0.6, -0.5],
      [0.75, 0.6],
    ],
  ],
  gamer: [
    [
      [-0.6, 0.1],
      [-0.55, -0.55],
      [0.55, -0.55],
      [0.6, 0.1],
    ],
  ],
};
// These don't have a face, just a doodle.
const DOODLES = {
  feather: [
    [
      [-0.7, 0.75],
      [0.1, -0.1],
      [0.65, -0.75],
      [0.6, 0],
      [0.05, 0.4],
      [-0.4, 0.4],
    ],
    [
      [0.65, -0.75],
      [0, -0.55],
      [-0.35, 0],
      [-0.4, 0.4],
    ],
  ],
  magnet: [
    [
      [-0.55, 0.6],
      [-0.55, -0.1],
      [-0.3, -0.6],
      [0.3, -0.6],
      [0.55, -0.1],
      [0.55, 0.6],
    ],
    [
      [-0.75, 0.3],
      [-0.35, 0.3],
    ],
    [
      [0.35, 0.3],
      [0.75, 0.3],
    ],
  ],
  helmet: [
    [
      [-0.85, 0.3],
      [0.85, 0.3],
    ],
    [
      [-0.6, 0.3],
      [-0.5, -0.3],
      [0, -0.6],
      [0.5, -0.3],
      [0.6, 0.3],
    ],
  ],
};
function drawIcon(name, kind, x, y, size) {
  pen.fillStyle = PAPER;
  pen.fillRect(x - size, y - size, size * 2, size * 2);
  line(
    name + "box",
    [
      [x - size, y - size],
      [x + size, y - size],
      [x + size, y + size],
      [x - size, y + size],
      [x - size, y - size],
    ],
    2.6,
  );
  if (HAIR[kind]) circle(name + "head", x, y + size * 0.1, size * 0.52, 2.4);
  (HAIR[kind] ?? DOODLES[kind]).forEach((stroke, i) =>
    line(
      name + i,
      stroke.map(([a, b]) => [x + a * size * 0.9, y + b * size * 0.9]),
      2.2,
    ),
  );
}
function drawDrop(v, x, drop) {
  const size = tall * 0.36;
  const y = mix(v.ledgeLow, v.blanketY, drop.fell) - size;
  if (drop.fell > 1.06 && Math.floor(time * 10) % 2) return;
  const top = y - size * 2.4;
  const dome = Array.from({ length: 9 }, (_, i) => [
    x - Math.cos((i / 8) * Math.PI) * size * 1.7,
    top - Math.sin((i / 8) * Math.PI) * size * 1.3,
  ]);
  pen.fillStyle = PAPER;
  pen.beginPath();
  for (const point of dome) pen.lineTo(...point);
  pen.fill();
  line("dome" + drop.kind, [...dome, dome[0]], 2.6);
  for (const side of [-1, 1])
    line(
      "cord" + drop.kind + side,
      [
        [x + side * size * 1.6, top],
        [x + side * size * 0.9, y - size],
      ],
      1.8,
    );
  drawIcon("drop" + drop.kind, drop.kind, x, y, size);
}
function drawPowers() {
  Object.entries(now.powers).forEach(([kind, left], i) => {
    const size = tall * 0.36;
    const x = 14 + size + i * size * 2.7;
    const y = (now.v.wide > now.v.high ? 62 : 84) + size;
    drawIcon("power" + kind, kind, x, y, size);
    line(
      "left" + kind,
      [
        [x - size, y + size + 7],
        [x - size + 2 * size * Math.max(0.05, left / POWERS[kind].lasts), y + size + 7],
      ],
      4,
      left < 3 ? FAINT : PENCIL,
    );
  });
}
// What their help looks like.
function drawHelp(v, X) {
  if (now.powers.cody)
    for (let i = 0; i * 15 < v.wide; i++) circle("corn" + i, i * 15 + 6, v.ground - 6 - (i % 3) * 5, 5, 1.6);
  if (now.powers.dusty) drawDusty(v, X(0.5 + Math.sin(time * 1.3) * 0.32), v.ground - tall * 1.2);
}
function drawDusty(v, x, y) {
  drawIcon("flying", "dusty", x, y, tall * 0.3);
  for (const k of [-0.15, 0, 0.15])
    line(
      "fire" + k,
      [
        [x + k * tall, y + tall * 0.34],
        [x + k * tall * 1.4, y + tall * 0.6],
      ],
      2,
    );
}
function drawSpot(v, X, one) {
  if (one.doing !== "fall" || one.fallFor - one.time > now.showsSpot) return;
  const size = mix(0.5, 0.16, clamp(one.time / one.fallFor)) * tall;
  const x = X(one.spot),
    y = v.ground + 12;
  line(
    "cross" + one.name,
    [
      [x - size, y - size * 0.3],
      [x + size, y + size * 0.3],
    ],
    3,
  );
  line(
    "ssorc" + one.name,
    [
      [x + size, y - size * 0.3],
      [x - size, y + size * 0.3],
    ],
    3,
  );
}
function drawWind(v) {
  const way = Math.sign(now.wind.now);
  for (let i = 0; i < Math.round(Math.abs(now.wind.now) * 70); i++) {
    const x = (((i * 131 + time * 200 * way) % v.wide) + v.wide) % v.wide;
    const y = v.ledgeLow + 20 + ((i * 97) % (v.blanketY - v.ledgeLow));
    line(
      "wind" + i,
      [
        [x, y],
        [x + way * 20, y - 3],
        [x + way * 34, y + 2],
      ],
      2,
      FAINT,
    );
  }
}
// In the mine you only see what's by a lantern. The rest is loose pencil shading.
let darkness = null;
function scribbleDark(v, X) {
  darkness ??= document.createElement("canvas");
  darkness.width = Math.ceil(v.wide / 2);
  darkness.height = Math.ceil(v.high / 2);
  const ink = darkness.getContext("2d");
  ink.scale(0.5, 0.5);
  ink.fillStyle = "#f4f2ec"; // the paper
  ink.fillRect(0, 0, v.wide, v.high);
  ink.strokeStyle = "rgba(172, 118, 8, .42)";
  ink.lineWidth = 2;
  ink.beginPath();
  for (let x = -v.high * 0.6, i = 0; x < v.wide; x += 13, i++) {
    const shake = Math.sin(i * 7.3) * 9;
    ink.moveTo(x + shake, v.high);
    ink.lineTo(x + v.high * 0.6 - shake, 0);
  }
  ink.stroke();
  ink.globalCompositeOperation = "destination-out";
  const lamp = (x, y, size) => {
    const glow = ink.createRadialGradient(x, y, size * 0.5, x, y, size);
    glow.addColorStop(0, "#000");
    glow.addColorStop(1, "transparent");
    ink.fillStyle = glow;
    ink.fillRect(x - size, y - size, size * 2, size * 2);
  };
  for (const part of [0.22, 0.78]) lamp(v.wide * part, v.ledgeLow + tall * 0.6, tall * 1.4);
  lamp((X(now.rescuers[0].x) + X(now.rescuers[1].x)) / 2, v.blanketY, tall * 2.1);
  for (const drop of now.drops)
    if (drop.isOut && !drop.isDone)
      lamp(X(drop.x), mix(v.ledgeLow, v.blanketY, drop.fell) - tall * 0.5, tall);
  for (const one of now.people) {
    const y =
      one.doing === "fall"
        ? mix(v.ledgeY, v.blanketY, one.fell)
        : ["walk", "uhoh"].includes(one.doing)
          ? v.ledgeY
          : v.blanketY;
    lamp(X(one.x), y - tall * 0.5, tall);
  }
  pen.drawImage(darkness, 0, 0, v.wide, v.high);
}
