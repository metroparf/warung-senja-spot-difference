// Scene painters. Every scene is drawn twice from the same code: the left
// panel with variant=false, the right panel with variant=true. Each painter
// flips exactly the seven details listed for its level in scenes.js, so the
// two pictures are near-identical by construction. All art is original and
// drawn with canvas shapes — no images, no fonts, no network.

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}

function box(ctx, x, y, w, h, r, fill) {
  rr(ctx, x, y, w, h, r);
  ctx.fillStyle = fill;
  ctx.fill();
}

function circ(ctx, x, y, r, fill) {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = fill;
  ctx.fill();
}

function ell(ctx, x, y, rx, ry, fill) {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  ctx.fillStyle = fill;
  ctx.fill();
}

function line(ctx, x1, y1, x2, y2, stroke, width) {
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.strokeStyle = stroke;
  ctx.lineWidth = width;
  ctx.lineCap = "round";
  ctx.stroke();
}

function poly(ctx, points, fill) {
  ctx.beginPath();
  ctx.moveTo(points[0][0], points[0][1]);
  for (const [x, y] of points.slice(1)) ctx.lineTo(x, y);
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
}

function text(ctx, value, x, y, size, fill, align = "center", weight = 700) {
  ctx.font = `${weight} ${size}px "Trebuchet MS", sans-serif`;
  ctx.textAlign = align;
  ctx.textBaseline = "middle";
  ctx.fillStyle = fill;
  ctx.fillText(value, x, y);
}

function sky(ctx, stops) {
  const g = ctx.createLinearGradient(0, 0, 0, 420);
  for (const [at, color] of stops) g.addColorStop(at, color);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 560, 420);
}

function star(ctx, x, y, r, fill) {
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const rad = i % 2 === 0 ? r : r * 0.45;
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    const px = x + Math.cos(a) * rad;
    const py = y + Math.sin(a) * rad;
    if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
}

function cat(ctx, x, y, body, sleeping = false, eyesOpen = false) {
  // loaf body with stripes, round head, triangle ears, curled tail
  ell(ctx, x + 4, y + 2, 32, 18, body);
  ctx.strokeStyle = "rgba(91,58,30,0.45)";
  ctx.lineWidth = 4;
  ctx.lineCap = "round";
  for (const dx of [2, 14, 26]) {
    ctx.beginPath();
    ctx.moveTo(x + dx, y - 12);
    ctx.quadraticCurveTo(x + dx + 4, y, x + dx, y + 12);
    ctx.stroke();
  }
  circ(ctx, x - 24, y - 10, 16, body);
  poly(ctx, [[x - 38, y - 18], [x - 34, y - 36], [x - 24, y - 24]], body);
  poly(ctx, [[x - 18, y - 24], [x - 10, y - 38], [x - 6, y - 20]], body);
  poly(ctx, [[x - 34, y - 22], [x - 32, y - 31], [x - 27, y - 24]], "#ffb3c1");
  poly(ctx, [[x - 15, y - 26], [x - 11, y - 33], [x - 9, y - 23]], "#ffb3c1");
  ctx.beginPath();
  ctx.arc(x + 38, y + 4, 15, Math.PI * 0.4, Math.PI * 1.75);
  ctx.strokeStyle = body;
  ctx.lineWidth = 8;
  ctx.stroke();
  ell(ctx, x - 14, y + 16, 13, 6, body);
  ell(ctx, x + 16, y + 17, 13, 6, body);
  if (sleeping && !eyesOpen) {
    line(ctx, x - 32, y - 12, x - 24, y - 12, "#5b3a1e", 2.5);
    line(ctx, x - 18, y - 12, x - 11, y - 12, "#5b3a1e", 2.5);
    text(ctx, "z", x - 44, y - 34, 16, "#8fb8dd");
    text(ctx, "z", x - 54, y - 48, 12, "#8fb8dd");
  } else {
    circ(ctx, x - 29, y - 13, 2.6, "#2b1a12");
    circ(ctx, x - 16, y - 13, 2.6, "#2b1a12");
  }
  circ(ctx, x - 23, y - 6, 2.2, "#d96b7b");
}

function plant(ctx, x, y, pot, leaf, flower) {
  poly(ctx, [[x - 16, y], [x + 16, y], [x + 11, y + 26], [x - 11, y + 26]], pot);
  box(ctx, x - 18, y - 6, 36, 9, 3, pot);
  for (const [dx, dy, rot] of [[-14, -22, -0.6], [0, -32, 0], [14, -22, 0.6], [-7, -28, -0.3], [8, -29, 0.3]]) {
    ctx.save();
    ctx.translate(x + dx, y + dy);
    ctx.rotate(rot);
    ell(ctx, 0, 0, 7, 17, leaf);
    ctx.restore();
  }
  if (flower) {
    for (const [dx, dy] of [[-13, -30], [11, -36], [0, -20]]) {
      for (let i = 0; i < 5; i++) {
        const a = (i / 5) * Math.PI * 2;
        circ(ctx, x + dx + Math.cos(a) * 5, y + dy + Math.sin(a) * 5, 4.4, flower);
      }
      circ(ctx, x + dx, y + dy, 3.4, "#ffd23f");
    }
  }
}

function lantern(ctx, x, y, lit, hue) {
  line(ctx, x, y - 26, x, y - 12, "#5b3a1e", 2);
  ell(ctx, x, y, 15, 17, lit ? hue : "#9b8b7a");
  ctx.strokeStyle = "rgba(91,58,30,0.55)";
  ctx.lineWidth = 1.6;
  for (const dx of [-9, 0, 9]) {
    ctx.beginPath();
    ctx.ellipse(x + dx * 0.4, y, 6 + Math.abs(dx) * 0.7, 17, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  box(ctx, x - 7, y - 20, 14, 6, 2, "#7c2d12");
  box(ctx, x - 7, y + 14, 14, 6, 2, "#7c2d12");
  if (lit) {
    const glow = ctx.createRadialGradient(x, y, 4, x, y, 44);
    glow.addColorStop(0, "rgba(255,190,80,0.5)");
    glow.addColorStop(1, "rgba(255,190,80,0)");
    ctx.fillStyle = glow;
    ctx.fillRect(x - 44, y - 44, 88, 88);
  }
}

// ---------------------------------------------------------------- level 1
function paintWarungSenja(ctx, changed) {
  sky(ctx, [[0, "#3d348b"], [0.42, "#c75146"], [0.72, "#f2a03d"], [1, "#ffd9a0"]]);

  // sun (difference 1: rays and warmth gone on the right)
  if (!changed) {
    ctx.strokeStyle = "rgba(255,205,90,0.85)";
    ctx.lineWidth = 5;
    ctx.lineCap = "round";
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2 + 0.4;
      ctx.beginPath();
      ctx.moveTo(472 + Math.cos(a) * 40, 60 + Math.sin(a) * 40);
      ctx.lineTo(472 + Math.cos(a) * 54, 60 + Math.sin(a) * 54);
      ctx.stroke();
    }
    circ(ctx, 472, 60, 33, "#ffd23f");
    circ(ctx, 472, 60, 26, "#ffdf6b");
  } else {
    circ(ctx, 472, 60, 30, "#e8dcc3");
    circ(ctx, 472, 60, 23, "#f2ead6");
  }

  // distant rooftops and hills
  poly(ctx, [[0, 300], [90, 238], [190, 292], [300, 246], [420, 296], [560, 252], [560, 420], [0, 420]], "#6d3b5e");
  box(ctx, 18, 196, 74, 92, 4, "#53304f");
  poly(ctx, [[10, 198], [55, 162], [100, 198]], "#3d2540");
  box(ctx, 40, 222, 18, 24, 2, "#ffd98a");
  box(ctx, 478, 206, 64, 84, 4, "#53304f");
  poly(ctx, [[470, 208], [510, 176], [550, 208]], "#3d2540");
  box(ctx, 500, 230, 16, 22, 2, "#ffd98a");

  // ground
  ctx.fillStyle = "#8a5a33";
  ctx.fillRect(0, 336, 560, 84);
  ctx.fillStyle = "#a06a3a";
  for (let x = 0; x < 560; x += 56) ctx.fillRect(x, 336, 28, 84);
  line(ctx, 0, 336, 560, 336, "#6e4525", 4);

  // stall body
  box(ctx, 108, 150, 344, 196, 8, "#f3dfba");
  box(ctx, 108, 150, 344, 16, 8, "#e8c890");
  // striped awning
  for (let i = 0; i < 9; i++) {
    poly(ctx, [
      [96 + i * 42, 152], [138 + i * 42, 152],
      [130 + i * 42, 108], [104 + i * 42, 108],
    ], i % 2 === 0 ? "#c75146" : "#fff3df");
  }
  box(ctx, 92, 100, 376, 12, 6, "#7c2d12");
  box(ctx, 176, 44, 208, 40, 10, "#7c2d12");
  box(ctx, 182, 50, 196, 28, 7, "#fff3df");
  text(ctx, "WARUNG SENJA", 280, 65, 24, "#7c2d12");

  // string of lanterns (difference 2: the middle one is dark on the right)
  ctx.beginPath();
  ctx.moveTo(116, 92);
  ctx.quadraticCurveTo(280, 128, 444, 92);
  ctx.strokeStyle = "#4a2c14";
  ctx.lineWidth = 2.5;
  ctx.stroke();
  const lanternXs = [150, 215, 280, 345, 410];
  lanternXs.forEach((x, i) => {
    const y = 104 + Math.sin((i / 4) * Math.PI) * 14;
    lantern(ctx, x, y, !(changed && i === 2), ["#ffb703", "#fb8500", "#ffd23f", "#fb8500", "#ffb703"][i]);
  });

  // clock (difference 4: hands move on the right)
  circ(ctx, 138, 196, 27, "#fffdf7");
  ctx.beginPath();
  ctx.arc(138, 196, 27, 0, Math.PI * 2);
  ctx.strokeStyle = "#7c2d12";
  ctx.lineWidth = 5;
  ctx.stroke();
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    circ(ctx, 138 + Math.cos(a) * 20, 196 + Math.sin(a) * 20, 1.8, "#7c2d12");
  }
  if (!changed) {
    line(ctx, 138, 196, 138, 178, "#2b1a12", 4);
    line(ctx, 138, 196, 152, 204, "#2b1a12", 4);
  } else {
    line(ctx, 138, 196, 124, 186, "#2b1a12", 4);
    line(ctx, 138, 196, 146, 212, "#2b1a12", 4);
  }
  circ(ctx, 138, 196, 3.4, "#c75146");

  // window with curtain (difference 3: curtain closed on the right)
  box(ctx, 356, 168, 76, 84, 6, "#7c4a21");
  box(ctx, 362, 174, 64, 72, 4, "#ffe3a3");
  if (!changed) {
    poly(ctx, [[362, 174], [386, 174], [378, 246], [362, 246]], "#177e70");
    poly(ctx, [[426, 174], [402, 174], [410, 246], [426, 246]], "#177e70");
    lantern(ctx, 394, 200, true, "#ffd23f");
    box(ctx, 372, 226, 44, 18, 6, "#fff3df");
    text(ctx, "buka!", 394, 235, 13, "#7c2d12");
  } else {
    box(ctx, 362, 174, 64, 72, 4, "#177e70");
    for (let x = 372; x < 426; x += 12) line(ctx, x, 176, x, 244, "#0f5a50", 3);
    text(ctx, "tutup", 394, 210, 15, "#d9f2ec");
  }
  line(ctx, 394, 174, 394, 246, "#7c4a21", 4);

  // shelves with jars and cups
  box(ctx, 168, 214, 150, 9, 4, "#8a5a33");
  const jarColors = ["#e4572e", "#f2a03d", "#177e70", "#c75146", "#5b8e7d"];
  jarColors.forEach((color, i) => {
    const x = 184 + i * 30;
    box(ctx, x - 10, 186, 20, 28, 5, color);
    box(ctx, x - 7, 180, 14, 7, 3, "#5b3a1e");
    circ(ctx, x, 200, 5, "rgba(255,255,255,0.55)");
  });
  box(ctx, 168, 258, 150, 9, 4, "#8a5a33");
  for (let i = 0; i < 4; i++) {
    const x = 190 + i * 36;
    box(ctx, x - 11, 238, 22, 18, 4, ["#fffdf7", "#ffe3a3", "#d9f2ec", "#ffd9d9"][i]);
    ctx.beginPath();
    ctx.arc(x + 14, 247, 6, -1.2, 1.2);
    ctx.strokeStyle = "#8a5a33";
    ctx.lineWidth = 3;
    ctx.stroke();
  }

  // counter with teapot (difference 5: teapot colour), stove, plates
  box(ctx, 120, 300, 320, 16, 6, "#7c4a21");
  box(ctx, 132, 316, 296, 30, 4, "#96633a");
  const teapot = changed ? "#177e70" : "#c1272d";
  ell(ctx, 206, 284, 26, 19, teapot);
  poly(ctx, [[182, 278], [162, 264], [178, 292]], teapot);
  ctx.beginPath();
  ctx.arc(234, 282, 12, -1.1, 1.1);
  ctx.strokeStyle = teapot;
  ctx.lineWidth = 6;
  ctx.stroke();
  circ(ctx, 206, 264, 6, "#5b3a1e");
  ctx.strokeStyle = "rgba(255,255,255,0.75)";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(196, 252);
  ctx.quadraticCurveTo(188, 240, 198, 230);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(214, 252);
  ctx.quadraticCurveTo(206, 240, 216, 230);
  ctx.stroke();
  // stove flame and pan
  box(ctx, 262, 288, 54, 14, 4, "#4a4a4a");
  poly(ctx, [[276, 288], [289, 268], [302, 288]], "#fb8500");
  poly(ctx, [[282, 288], [289, 276], [296, 288]], "#ffd23f");
  ell(ctx, 289, 266, 30, 8, "#333");
  line(ctx, 316, 264, 340, 256, "#333", 6);
  // plates of snacks
  for (const x of [356, 404]) {
    ell(ctx, x, 296, 24, 7, "#fffdf7");
    circ(ctx, x - 8, 288, 8, "#f2a03d");
    circ(ctx, x + 6, 286, 8, "#e4572e");
    circ(ctx, x, 280, 7, "#ffd23f");
  }

  // menu board (difference 6: one star fewer on the right)
  box(ctx, 428, 196, 84, 104, 8, "#31572c");
  box(ctx, 434, 202, 72, 92, 5, "#3d6b36");
  text(ctx, "MENU", 470, 218, 16, "#ffe9c9");
  const starCount = changed ? 2 : 3;
  for (let i = 0; i < starCount; i++) star(ctx, 448 + i * 22, 240, 9, "#ffd23f");
  text(ctx, "kopi 8rb", 470, 264, 13, "#eaf5e2", "center", 400);
  text(ctx, "roti 10rb", 470, 282, 13, "#eaf5e2", "center", 400);

  // bench, cat (difference 7: cat gone on the right), plants
  box(ctx, 34, 348, 130, 12, 5, "#7c4a21");
  box(ctx, 46, 360, 12, 34, 3, "#5b3a1e");
  box(ctx, 140, 360, 12, 34, 3, "#5b3a1e");
  if (!changed) cat(ctx, 96, 332, "#f08c2e");
  else ell(ctx, 96, 342, 34, 7, "#d9b98a");
  plant(ctx, 512, 356, "#c75146", "#3d6b36", "#ff8fab");
  plant(ctx, 486, 372, "#177e70", "#31572c", null);
  plant(ctx, 196, 376, "#e4572e", "#3d6b36", "#ffd23f");

  // hanging sign and bicycle hint
  line(ctx, 470, 300, 470, 322, "#5b3a1e", 3);
  box(ctx, 428, 322, 84, 30, 8, "#fff3df");
  text(ctx, "BUKA 16–23", 470, 337, 14, "#7c2d12");
}

// ---------------------------------------------------------------- level 2
function paintPasarPagi(ctx, changed) {
  sky(ctx, [[0, "#8ecae6"], [0.55, "#cdeffd"], [1, "#fff3d6"]]);
  circ(ctx, 500, 56, 30, "#ffd23f");
  circ(ctx, 500, 56, 23, "#ffdf6b");
  // clouds (difference 1: small cloud gone on the right)
  const cloud = (x, y, s) => {
    ell(ctx, x, y, 34 * s, 15 * s, "#ffffff");
    ell(ctx, x - 24 * s, y + 5 * s, 24 * s, 12 * s, "#ffffff");
    ell(ctx, x + 26 * s, y + 5 * s, 26 * s, 12 * s, "#ffffff");
  };
  if (!changed) cloud(84, 74, 1);
  cloud(300, 52, 0.8);
  cloud(420, 96, 0.65);

  // background shophouses
  const houses = [[0, "#f4a261"], [92, "#e9c46a"], [184, "#90be6d"], [276, "#f28482"], [368, "#84a98c"], [460, "#f6bd60"]];
  houses.forEach(([x, color], i) => {
    box(ctx, x, 150 + (i % 2) * 10, 92, 150, 4, color);
    poly(ctx, [[x - 4, 152 + (i % 2) * 10], [x + 46, 118 + (i % 2) * 10], [x + 96, 152 + (i % 2) * 10]], "#7c4a21");
    box(ctx, x + 14, 186 + (i % 2) * 10, 24, 32, 3, "#fff8e7");
    box(ctx, x + 54, 186 + (i % 2) * 10, 24, 32, 3, "#fff8e7");
  });
  ctx.fillStyle = "#d9b98a";
  ctx.fillRect(0, 318, 560, 102);
  ctx.fillStyle = "#cda671";
  for (let x = 0; x < 560; x += 70) ctx.fillRect(x, 318, 35, 102);
  line(ctx, 0, 318, 560, 318, "#a97e4f", 4);

  // main stall canopy
  for (let i = 0; i < 8; i++) {
    poly(ctx, [[108 + i * 44, 196], [152 + i * 44, 196], [144 + i * 44, 156], [116 + i * 44, 156]],
      i % 2 === 0 ? "#177e70" : "#fff8e7");
  }
  line(ctx, 128, 196, 128, 330, "#7c4a21", 8);
  line(ctx, 440, 196, 440, 330, "#7c4a21", 8);
  box(ctx, 112, 308, 344, 18, 6, "#8a5a33");

  // flag on the canopy (difference 2: colour flips)
  line(ctx, 238, 156, 238, 104, "#5b3a1e", 4);
  poly(ctx, [[238, 104], [282, 116], [238, 130]], changed ? "#4361ee" : "#e63946");
  circ(ctx, 238, 102, 5, "#ffd23f");

  // umbrella stall (difference 3: umbrella closed on the right)
  line(ctx, 452, 196, 452, 322, "#5b3a1e", 6);
  if (!changed) {
    ctx.beginPath();
    ctx.arc(452, 196, 66, Math.PI, 0);
    ctx.closePath();
    ctx.fillStyle = "#e4572e";
    ctx.fill();
    for (let i = 0; i < 5; i++) {
      const a = Math.PI + (i / 4) * Math.PI;
      line(ctx, 452, 196, 452 + Math.cos(a) * 66, 196 + Math.sin(a) * 66, "#c75146", 3);
    }
    circ(ctx, 452, 124, 6, "#ffd23f");
  } else {
    poly(ctx, [[452, 118], [470, 206], [452, 222], [434, 206]], "#e4572e");
    line(ctx, 452, 118, 452, 222, "#c75146", 3);
  }
  box(ctx, 404, 300, 96, 16, 5, "#8a5a33");

  // crates of produce; oranges (difference 4: fewer oranges on the right)
  const crate = (x, y, fruit, rows) => {
    box(ctx, x - 42, y, 84, 40, 5, "#a9713d");
    line(ctx, x - 42, y + 14, x + 42, y + 14, "#8a5a33", 4);
    line(ctx, x - 42, y + 28, x + 42, y + 28, "#8a5a33", 4);
    rows.forEach((count, row) => {
      for (let i = 0; i < count; i++) {
        const fx = x + (i - (count - 1) / 2) * 24;
        const fy = y - 8 - row * 20;
        circ(ctx, fx, fy, 12, fruit);
        ell(ctx, fx + 5, fy - 11, 6, 3.4, "#3d6b36");
      }
    });
  };
  crate(150, 282, "#fb8500", changed ? [3, 2] : [3, 3]);
  crate(150, 336, "#e63946", [3, 2]);
  crate(252, 336, "#90be6d", [3, 3]);
  // bananas and greens on the counter
  for (let i = 0; i < 5; i++) {
    ctx.beginPath();
    ctx.arc(196 + i * 16, 292, 17, 0.25, 2.2);
    ctx.strokeStyle = "#ffd23f";
    ctx.lineWidth = 8;
    ctx.stroke();
  }
  for (let i = 0; i < 4; i++) {
    ell(ctx, 356 + i * 24, 292, 15, 19, i % 2 ? "#43aa8b" : "#90be6d");
  }

  // hanging scale (difference 5: counterweight missing on the right)
  line(ctx, 318, 210, 318, 252, "#5b3a1e", 5);
  line(ctx, 282, 222, 354, 222, "#5b3a1e", 5);
  line(ctx, 282, 222, 268, 252, "#5b3a1e", 2.5);
  line(ctx, 282, 222, 296, 252, "#5b3a1e", 2.5);
  ell(ctx, 282, 258, 26, 8, "#b08968");
  circ(ctx, 272, 248, 10, "#e63946");
  circ(ctx, 292, 248, 10, "#fb8500");
  line(ctx, 354, 222, 354, 250, "#5b3a1e", 2.5);
  if (!changed) {
    box(ctx, 340, 250, 28, 30, 5, "#4a4a4a");
    text(ctx, "1kg", 354, 265, 13, "#fff8e7");
  } else {
    ctx.beginPath();
    ctx.arc(354, 258, 10, 0, Math.PI * 2);
    ctx.strokeStyle = "#4a4a4a";
    ctx.lineWidth = 4;
    ctx.stroke();
  }

  // chicken coop (difference 6: chicken faces the other way)
  box(ctx, 438, 282, 96, 62, 6, "#b08968");
  for (let x = 448; x < 534; x += 14) line(ctx, x, 284, x, 342, "#7c4a21", 3);
  line(ctx, 438, 300, 534, 300, "#7c4a21", 3);
  const dir = changed ? -1 : 1;
  ell(ctx, 486, 316, 22, 15, "#fff8e7");
  circ(ctx, 486 + dir * 20, 300, 10, "#fff8e7");
  poly(ctx, [[486 + dir * 28, 300], [486 + dir * 40, 304], [486 + dir * 28, 308]], "#fb8500");
  circ(ctx, 486 + dir * 22, 297, 2.4, "#2b1a12");
  circ(ctx, 486 + dir * 16, 288, 5, "#e63946");
  circ(ctx, 486 + dir * 24, 289, 4.4, "#e63946");
  poly(ctx, [[486 - dir * 20, 306], [486 - dir * 36, 292], [486 - dir * 14, 320]], "#e9c46a");
  line(ctx, 480, 330, 480, 340, "#fb8500", 3);
  line(ctx, 494, 330, 494, 340, "#fb8500", 3);

  // bicycle (difference 7: front basket missing on the right)
  ctx.strokeStyle = "#31572c";
  ctx.lineWidth = 5;
  for (const wx of [38, 104]) {
    ctx.beginPath();
    ctx.arc(wx, 372, 24, 0, Math.PI * 2);
    ctx.stroke();
    circ(ctx, wx, 372, 4, "#31572c");
  }
  line(ctx, 38, 372, 68, 338, "#31572c", 5);
  line(ctx, 68, 338, 104, 372, "#31572c", 5);
  line(ctx, 68, 338, 96, 336, "#31572c", 5);
  line(ctx, 96, 336, 104, 372, "#31572c", 5);
  line(ctx, 60, 332, 78, 332, "#5b3a1e", 6);
  line(ctx, 96, 336, 100, 322, "#31572c", 5);
  line(ctx, 90, 320, 112, 320, "#5b3a1e", 5);
  if (!changed) {
    poly(ctx, [[104, 330], [138, 330], [132, 356], [110, 356]], "#c75146");
    circ(ctx, 116, 326, 9, "#fb8500");
    circ(ctx, 130, 326, 9, "#e63946");
  }

  // price signs and sacks
  box(ctx, 196, 356, 76, 44, 6, "#fff8e7");
  text(ctx, "SAYUR", 234, 370, 15, "#31572c");
  text(ctx, "SEGAR", 234, 388, 15, "#e4572e");
  ell(ctx, 356, 382, 30, 24, "#e9c46a");
  ell(ctx, 404, 388, 26, 20, "#f4a261");
  text(ctx, "beras", 356, 382, 13, "#7c4a21");
  plant(ctx, 528, 372, "#177e70", "#3d6b36", "#ff8fab");
}

// ---------------------------------------------------------------- level 3
function paintKamarKos(ctx, changed) {
  sky(ctx, [[0, "#1d3557"], [0.6, "#274060"], [1, "#33506e"]]);
  // wallpaper dots
  ctx.fillStyle = "rgba(255,255,255,0.10)";
  for (let y = 26; y < 330; y += 44) {
    for (let x = 24 + ((y / 44) % 2) * 22; x < 560; x += 46) circ(ctx, x, y, 3, "rgba(255,255,255,0.10)");
  }
  // floor
  ctx.fillStyle = "#6e4525";
  ctx.fillRect(0, 336, 560, 84);
  ctx.fillStyle = "#7d5130";
  for (let x = 0; x < 560; x += 80) ctx.fillRect(x, 336, 40, 84);
  line(ctx, 0, 336, 560, 336, "#4a2c14", 4);
  ell(ctx, 280, 388, 190, 26, "#9d4edd");
  ell(ctx, 280, 388, 150, 19, "#b565d8");
  ell(ctx, 280, 388, 104, 13, "#c77dff");

  // window, moon and stars (difference 1: crescent on the right)
  box(ctx, 386, 34, 140, 150, 10, "#4a2c14");
  box(ctx, 394, 42, 124, 134, 6, "#0b1d33");
  for (const [x, y, r] of [[414, 66, 3], [438, 118, 2.4], [500, 140, 3], [412, 150, 2.2], [486, 58, 2.2]]) {
    star(ctx, x, y, r + 3, "#ffe9a8");
  }
  if (!changed) {
    circ(ctx, 452, 84, 27, "#ffe9a8");
    circ(ctx, 444, 76, 5, "#f2d492");
    circ(ctx, 462, 94, 4, "#f2d492");
  } else {
    circ(ctx, 452, 84, 27, "#ffe9a8");
    circ(ctx, 466, 76, 23, "#0b1d33");
  }
  line(ctx, 456, 42, 456, 176, "#4a2c14", 6);
  line(ctx, 394, 109, 518, 109, "#4a2c14", 6);
  poly(ctx, [[386, 34], [414, 34], [404, 184], [386, 184]], "#c75146");
  poly(ctx, [[526, 34], [498, 34], [508, 184], [526, 184]], "#c75146");

  // rocket poster (difference 2: star badge missing on the right)
  box(ctx, 66, 52, 108, 128, 6, "#f1fa8c");
  box(ctx, 72, 58, 96, 116, 4, "#12355b");
  ell(ctx, 120, 104, 17, 34, "#f8f9fa");
  poly(ctx, [[103, 126], [86, 152], [108, 142]], "#e63946");
  poly(ctx, [[137, 126], [154, 152], [132, 142]], "#e63946");
  circ(ctx, 120, 96, 9, "#8ecae6");
  poly(ctx, [[110, 138], [120, 162], [130, 138]], "#fb8500");
  if (!changed) star(ctx, 146, 78, 13, "#ffd23f");
  text(ctx, "KE BULAN!", 120, 168, 14, "#ffe9a8");

  // hanging lamp (difference 3: shade colour flips)
  line(ctx, 286, 0, 286, 128, "#2b1a12", 4);
  poly(ctx, [[248, 172], [324, 172], [302, 128], [270, 128]], changed ? "#4361ee" : "#f2a03d");
  circ(ctx, 286, 176, 11, "#ffe9a8");
  const glow = ctx.createRadialGradient(286, 180, 8, 286, 180, 130);
  glow.addColorStop(0, "rgba(255,205,90,0.42)");
  glow.addColorStop(1, "rgba(255,205,90,0)");
  ctx.fillStyle = glow;
  ctx.fillRect(156, 50, 260, 260);

  // string lights
  ctx.beginPath();
  ctx.moveTo(20, 210);
  ctx.quadraticCurveTo(180, 246, 340, 212);
  ctx.strokeStyle = "#2b1a12";
  ctx.lineWidth = 2.5;
  ctx.stroke();
  const bulbColors = ["#ffd23f", "#ff8fab", "#8ecae6", "#90be6d", "#f2a03d", "#c77dff"];
  for (let i = 0; i < 6; i++) {
    const x = 48 + i * 54;
    const y = 222 + Math.sin((i / 5) * Math.PI) * 12;
    circ(ctx, x, y, 7, bulbColors[i]);
    circ(ctx, x - 2, y - 2, 2.4, "rgba(255,255,255,0.8)");
  }

  // bed with pillow (difference 4: pillow stripes gone on the right)
  box(ctx, 28, 262, 216, 26, 8, "#7c4a21");
  box(ctx, 28, 226, 22, 112, 8, "#5b3a1e");
  box(ctx, 222, 262, 20, 76, 8, "#5b3a1e");
  box(ctx, 44, 282, 190, 44, 10, "#4361ee");
  box(ctx, 44, 282, 190, 18, 9, "#5a7bff");
  for (let x = 70; x < 230; x += 34) star(ctx, x, 310, 7, "#ffd23f");
  box(ctx, 52, 250, 88, 40, 14, "#fff8e7");
  if (!changed) {
    for (let x = 66; x < 140; x += 18) line(ctx, x, 254, x, 286, "#ff8fab", 6);
  }
  // plush bear on the bed
  circ(ctx, 196, 262, 17, "#b08968");
  circ(ctx, 182, 248, 8, "#b08968");
  circ(ctx, 210, 248, 8, "#b08968");
  ell(ctx, 196, 288, 18, 15, "#c9a37e");
  circ(ctx, 189, 260, 2.6, "#2b1a12");
  circ(ctx, 203, 260, 2.6, "#2b1a12");
  ell(ctx, 196, 268, 6, 4.4, "#e8cfae");

  // desk, laptop, mug (difference 5: mug missing on the right)
  box(ctx, 268, 322, 170, 14, 5, "#8a5a33");
  box(ctx, 280, 336, 14, 52, 4, "#6e4525");
  box(ctx, 412, 336, 14, 52, 4, "#6e4525");
  box(ctx, 292, 258, 84, 56, 6, "#2b2d42");
  box(ctx, 298, 264, 72, 44, 4, "#8ecae6");
  text(ctx, "</>", 334, 286, 22, "#12355b");
  poly(ctx, [[288, 322], [380, 322], [392, 314], [276, 314]], "#4a4e69");
  if (!changed) {
    box(ctx, 326, 292, 24, 26, 5, "#e63946");
    ctx.beginPath();
    ctx.arc(354, 305, 8, -1.2, 1.2);
    ctx.strokeStyle = "#e63946";
    ctx.lineWidth = 4;
    ctx.stroke();
    ctx.strokeStyle = "rgba(255,255,255,0.8)";
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(334, 284);
    ctx.quadraticCurveTo(328, 274, 336, 266);
    ctx.stroke();
  }
  // desk lamp and notebook
  line(ctx, 420, 322, 404, 272, "#ffd23f", 6);
  poly(ctx, [[384, 274], [424, 274], [412, 248], [396, 248]], "#ffd23f");
  box(ctx, 272, 306, 40, 12, 3, "#fff8e7");
  line(ctx, 278, 312, 306, 312, "#8ecae6", 3);

  // bookshelf (difference 6: book colours reorder on the right)
  box(ctx, 452, 216, 92, 128, 6, "#5b3a1e");
  box(ctx, 458, 222, 80, 116, 4, "#7c4a21");
  const shelf = (y, colors) => {
    box(ctx, 458, y + 42, 80, 7, 3, "#5b3a1e");
    colors.forEach((color, i) => {
      box(ctx, 464 + i * 15, y + 6 + (i % 3) * 3, 12, 36 - (i % 3) * 3, 2, color);
    });
  };
  shelf(224, changed
    ? ["#4361ee", "#e63946", "#ffd23f", "#43aa8b", "#9d4edd"]
    : ["#e63946", "#ffd23f", "#43aa8b", "#4361ee", "#9d4edd"]);
  shelf(282, ["#f2a03d", "#177e70", "#c75146", "#8ecae6", "#90be6d"]);

  // sleeping cat on the rug (difference 7: eyes open on the right)
  cat(ctx, 196, 368, "#8d99ae", true, changed);
  plant(ctx, 512, 356, "#c75146", "#43aa8b", "#ff8fab");
  // slippers and alarm clock
  ell(ctx, 96, 398, 24, 10, "#ff8fab");
  ell(ctx, 146, 402, 24, 10, "#ff8fab");
  circ(ctx, 470, 398, 17, "#fff8e7");
  ctx.beginPath();
  ctx.arc(470, 398, 17, 0, Math.PI * 2);
  ctx.strokeStyle = "#e63946";
  ctx.lineWidth = 4;
  ctx.stroke();
  line(ctx, 470, 398, 470, 386, "#2b1a12", 3);
  line(ctx, 470, 398, 480, 402, "#2b1a12", 3);
}

const PAINTERS = [paintWarungSenja, paintPasarPagi, paintKamarKos];

export function paintScene(ctx, levelIndex, changed) {
  ctx.save();
  ctx.clearRect(0, 0, 560, 420);
  PAINTERS[levelIndex](ctx, changed);
  ctx.restore();
}
