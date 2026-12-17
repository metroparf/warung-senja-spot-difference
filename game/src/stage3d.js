// Warung Senja 3D diorama stage.
//
// The two spot-the-difference panels are still painted by paint.js onto
// offscreen 2D canvases (same scenes, same difference coordinates, same
// markers). This module lifts those canvases into a small WebGL scene:
// the panels hang as framed boards inside a wooden warung stall at dusk,
// with a plank floor, hanging lanterns, string lights, and warm bokeh
// depth behind them. Pointer guesses raycast back onto the panel planes
// and are mapped to the original 560x420 panel coordinates, so game.js
// rules are untouched. No libraries, no network: plain WebGL1.

import { PANEL_W, PANEL_H } from "./scenes.js";

// ---------- tiny mat4 helpers (column-major, like WebGL expects) ----------
function perspective(fovY, aspect, near, far) {
  const f = 1 / Math.tan(fovY / 2);
  const nf = 1 / (near - far);
  return [f / aspect, 0, 0, 0, 0, f, 0, 0, 0, 0, (far + near) * nf, -1,
    0, 0, 2 * far * near * nf, 0];
}
function lookAt(eye, center, up) {
  const z = norm(sub(eye, center));
  const x = norm(cross(up, z));
  const y = cross(z, x);
  return [x[0], y[0], z[0], 0, x[1], y[1], z[1], 0, x[2], y[2], z[2], 0,
    -dot(x, eye), -dot(y, eye), -dot(z, eye), 1];
}
function multiply(a, b) {
  const o = new Array(16).fill(0);
  for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++)
    for (let k = 0; k < 4; k++) o[c * 4 + r] += a[k * 4 + r] * b[c * 4 + k];
  return o;
}
function compose(tx, ty, tz, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1) {
  const cx = Math.cos(rx), sxn = Math.sin(rx);
  const cy = Math.cos(ry), syn = Math.sin(ry);
  const cz = Math.cos(rz), szn = Math.sin(rz);
  const rotX = [1, 0, 0, 0, 0, cx, sxn, 0, 0, -sxn, cx, 0, 0, 0, 0, 1];
  const rotY = [cy, 0, -syn, 0, 0, 1, 0, 0, syn, 0, cy, 0, 0, 0, 0, 1];
  const rotZ = [cz, szn, 0, 0, -szn, cz, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];
  const scale = [sx, 0, 0, 0, 0, sy, 0, 0, 0, 0, sz, 0, 0, 0, 0, 1];
  const trans = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, tx, ty, tz, 1];
  return multiply(trans, multiply(rotY, multiply(rotX, multiply(rotZ, scale))));
}
function invert(m) {
  const a = m.slice();
  const inv = [1,0,0,0, 0,1,0,0, 0,0,1,0, 0,0,0,1];
  for (let i = 0; i < 4; i++) {
    let pivot = i;
    for (let r = i + 1; r < 4; r++)
      if (Math.abs(a[i * 4 + r]) > Math.abs(a[i * 4 + pivot])) pivot = r;
    if (pivot !== i) for (let c = 0; c < 4; c++) {
      [a[c * 4 + i], a[c * 4 + pivot]] = [a[c * 4 + pivot], a[c * 4 + i]];
      [inv[c * 4 + i], inv[c * 4 + pivot]] = [inv[c * 4 + pivot], inv[c * 4 + i]];
    }
    const d = a[i * 4 + i];
    for (let c = 0; c < 4; c++) { a[c * 4 + i] /= d; inv[c * 4 + i] /= d; }
    for (let r = 0; r < 4; r++) {
      if (r === i) continue;
      const f = a[i * 4 + r];
      for (let c = 0; c < 4; c++) {
        a[c * 4 + r] -= f * a[c * 4 + i];
        inv[c * 4 + r] -= f * inv[c * 4 + i];
      }
    }
  }
  return inv;
}
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0]];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const norm = (a) => { const l = Math.hypot(...a) || 1; return a.map((v) => v / l); };
function applyMat(m, v) {
  const [x, y, z] = v;
  const w = m[3] * x + m[7] * y + m[11] * z + m[15];
  return [(m[0] * x + m[4] * y + m[8] * z + m[12]) / w,
    (m[1] * x + m[5] * y + m[9] * z + m[13]) / w,
    (m[2] * x + m[6] * y + m[10] * z + m[14]) / w];
}

// ---------- procedural textures (canvas-painted, offline) ----------
function makeCanvas(w, h, draw) {
  const c = document.createElement("canvas");
  c.width = w; c.height = h;
  draw(c.getContext("2d"), w, h);
  return c;
}
const woodTexture = (base, dark, planks) => makeCanvas(256, 256, (ctx, w, h) => {
  ctx.fillStyle = base; ctx.fillRect(0, 0, w, h);
  const ph = h / planks;
  for (let p = 0; p < planks; p++) {
    ctx.fillStyle = p % 2 ? "rgba(0,0,0,0.10)" : "rgba(255,220,170,0.07)";
    ctx.fillRect(0, p * ph, w, ph);
    ctx.fillStyle = dark; ctx.fillRect(0, p * ph, w, 3);
    ctx.strokeStyle = "rgba(60,30,10,0.35)"; ctx.lineWidth = 1.4;
    for (let g = 0; g < 5; g++) {
      const gy = p * ph + 6 + ((g * 37 + p * 13) % (ph - 10));
      ctx.beginPath(); ctx.moveTo(0, gy);
      for (let x = 0; x <= w; x += 32)
        ctx.lineTo(x, gy + Math.sin(x / 40 + g * 2 + p) * 2.2);
      ctx.stroke();
    }
  }
});
const wallTexture = () => makeCanvas(512, 256, (ctx, w, h) => {
  const grad = ctx.createLinearGradient(0, 0, 0, h);
  grad.addColorStop(0, "#2e1a33");
  grad.addColorStop(0.45, "#5c2438");
  grad.addColorStop(0.78, "#a04a24");
  grad.addColorStop(1, "#d97c33");
  ctx.fillStyle = grad; ctx.fillRect(0, 0, w, h);
  // distant rooftops silhouette
  ctx.fillStyle = "rgba(30,14,26,0.85)";
  const roofs = [[0, 150, 90], [70, 128, 110], [165, 158, 80], [235, 118, 120],
    [340, 148, 95], [420, 126, 92]];
  for (const [x, y, rw] of roofs) {
    ctx.beginPath();
    ctx.moveTo(x, h); ctx.lineTo(x, y + 22); ctx.lineTo(x + rw / 2, y);
    ctx.lineTo(x + rw, y + 22); ctx.lineTo(x + rw, h); ctx.closePath(); ctx.fill();
  }
  // tiny lit windows
  ctx.fillStyle = "rgba(255,196,96,0.95)";
  for (let i = 0; i < 46; i++) {
    const x = (i * 67) % w, y = 168 + ((i * 41) % 70);
    ctx.fillRect(x, y, 4, 5);
  }
});
const glowTexture = () => makeCanvas(128, 128, (ctx, w, h) => {
  const g = ctx.createRadialGradient(64, 64, 2, 64, 64, 64);
  g.addColorStop(0, "rgba(255,230,180,1)");
  g.addColorStop(0.25, "rgba(255,190,100,0.75)");
  g.addColorStop(0.6, "rgba(255,140,60,0.22)");
  g.addColorStop(1, "rgba(255,120,40,0)");
  ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
});
const shadowTexture = () => makeCanvas(128, 128, (ctx) => {
  const g = ctx.createRadialGradient(64, 64, 4, 64, 64, 64);
  g.addColorStop(0, "rgba(20,8,4,0.55)");
  g.addColorStop(0.7, "rgba(20,8,4,0.28)");
  g.addColorStop(1, "rgba(20,8,4,0)");
  ctx.fillStyle = g; ctx.fillRect(0, 0, 128, 128);
});
const lanternTexture = () => makeCanvas(128, 160, (ctx) => {
  ctx.clearRect(0, 0, 128, 160);
  ctx.strokeStyle = "#3a2010"; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(64, 0); ctx.lineTo(64, 22); ctx.stroke();
  ctx.fillStyle = "#5c3418"; ctx.fillRect(44, 20, 40, 10);
  const body = ctx.createRadialGradient(64, 88, 6, 64, 88, 58);
  body.addColorStop(0, "#ffe9b0");
  body.addColorStop(0.55, "#ffb347");
  body.addColorStop(1, "#e4572e");
  ctx.fillStyle = body;
  ctx.beginPath(); ctx.ellipse(64, 88, 46, 56, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = "rgba(150,60,20,0.55)"; ctx.lineWidth = 2.5;
  for (const rx of [26, 40, 52]) {
    ctx.beginPath(); ctx.ellipse(64, 88, rx, 56, 0, 0, Math.PI * 2); ctx.stroke();
  }
  ctx.fillStyle = "#5c3418"; ctx.fillRect(48, 142, 32, 8);
  ctx.strokeStyle = "#c0392b"; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(64, 150); ctx.lineTo(64, 160); ctx.stroke();
});

// ---------- geometry ----------
function quad(w, h) {
  const x = w / 2, y = h / 2;
  return {
    pos: [-x, -y, 0, x, -y, 0, x, y, 0, -x, y, 0],
    uv: [0, 0, 1, 0, 1, 1, 0, 1],
    nrm: [0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1],
    idx: [0, 1, 2, 0, 2, 3],
  };
}
function box(w, h, d) {
  const faces = [
    [0, 0, d / 2, 0, 0], [0, 0, -d / 2, 0, Math.PI],
    [w / 2, 0, 0, 0, Math.PI / 2], [-w / 2, 0, 0, 0, -Math.PI / 2],
    [0, h / 2, 0, -Math.PI / 2, 0], [0, -h / 2, 0, Math.PI / 2, 0],
  ];
  const sizes = [[w, h], [w, h], [d, h], [d, h], [w, d], [w, d]];
  const pos = [], uv = [], nrm = [], idx = [];
  faces.forEach(([tx, ty, tz, rx, ry], i) => {
    const m = compose(tx, ty, tz, rx, ry);
    const q = quad(sizes[i][0], sizes[i][1]);
    const base = pos.length / 3;
    for (let v = 0; v < 4; v++) {
      const p = applyMat(m, [q.pos[v * 3], q.pos[v * 3 + 1], q.pos[v * 3 + 2]]);
      pos.push(...p);
      const n = applyMat(compose(0, 0, 0, rx, ry), [0, 0, 1]);
      nrm.push(...n);
      uv.push(q.uv[v * 2] * Math.max(1, sizes[i][0] / 1.6),
        q.uv[v * 2 + 1] * Math.max(1, sizes[i][1] / 1.6));
    }
    idx.push(base, base + 1, base + 2, base, base + 2, base + 3);
  });
  return { pos, uv, nrm, idx };
}

const VERT = `
attribute vec3 aPos; attribute vec2 aUv; attribute vec3 aNrm;
uniform mat4 uMvp; uniform mat4 uModel;
varying vec2 vUv; varying vec3 vNrm; varying vec3 vWorld;
void main() {
  vUv = aUv;
  vNrm = normalize(mat3(uModel) * aNrm);
  vec4 world = uModel * vec4(aPos, 1.0);
  vWorld = world.xyz;
  gl_Position = uMvp * vec4(aPos, 1.0);
}`;
const FRAG = `
precision mediump float;
uniform sampler2D uTex;
uniform vec3 uTint; uniform float uOpacity; uniform float uLit; uniform float uGlow;
varying vec2 vUv; varying vec3 vNrm; varying vec3 vWorld;
void main() {
  vec4 tex = texture2D(uTex, vUv);
  vec3 lightDir = normalize(vec3(0.25, 0.75, 0.85));
  float diff = max(dot(normalize(vNrm), lightDir), 0.0);
  float shade = mix(1.0, 0.52 + 0.62 * diff, uLit);
  // warm lantern falloff from above-centre
  float warm = 1.0 - 0.16 * clamp(distance(vWorld.xy, vec2(0.0, 2.6)) / 7.0, 0.0, 1.0);
  vec3 color = tex.rgb * uTint * shade * warm + uGlow * tex.rgb;
  gl_FragColor = vec4(color, tex.a * uOpacity);
}`;

// Panel layout in world units. Panel aspect matches 560x420 exactly.
export const PANEL_W3 = 5.0;
export const PANEL_H3 = 3.75;
const PANELS = [
  { x: -2.72, y: 0.32, ry: 0.075 },
  { x: 2.72, y: 0.32, ry: -0.075 },
];
const PANEL_RX = -0.045;

export function createStage3D(canvas, panelCanvases) {
  const gl = canvas.getContext("webgl", { antialias: true, alpha: false });
  if (!gl) return null;

  const compile = (type, src) => {
    const s = gl.createShader(type);
    gl.shaderSource(s, src); gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS))
      console.error("stage3d shader:", gl.getShaderInfoLog(s));
    return s;
  };
  const program = gl.createProgram();
  gl.attachShader(program, compile(gl.VERTEX_SHADER, VERT));
  gl.attachShader(program, compile(gl.FRAGMENT_SHADER, FRAG));
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS))
    console.error("stage3d link:", gl.getProgramInfoLog(program));
  gl.useProgram(program);
  const loc = {
    pos: gl.getAttribLocation(program, "aPos"),
    uv: gl.getAttribLocation(program, "aUv"),
    nrm: gl.getAttribLocation(program, "aNrm"),
    mvp: gl.getUniformLocation(program, "uMvp"),
    model: gl.getUniformLocation(program, "uModel"),
    tex: gl.getUniformLocation(program, "uTex"),
    tint: gl.getUniformLocation(program, "uTint"),
    opacity: gl.getUniformLocation(program, "uOpacity"),
    lit: gl.getUniformLocation(program, "uLit"),
    glow: gl.getUniformLocation(program, "uGlow"),
  };

  const makeTexture = (source, repeat = false) => {
    const tex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    const wrap = repeat ? gl.REPEAT : gl.CLAMP_TO_EDGE;
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, wrap);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, wrap);
    return tex;
  };

  const textures = {
    wall: makeTexture(wallTexture()),
    floor: makeTexture(woodTexture("#7a4a26", "#4a2a12", 6), true),
    frame: makeTexture(woodTexture("#8a5527", "#54300f", 3), true),
    post: makeTexture(woodTexture("#6e3f1d", "#3f2008", 4), true),
    glow: makeTexture(glowTexture()),
    shadow: makeTexture(shadowTexture()),
    lantern: makeTexture(lanternTexture()),
    panels: panelCanvases.map((c) => makeTexture(c)),
  };

  const makeMesh = (geo) => {
    const buffer = (data, itemSize) => {
      const b = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, b);
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(data), gl.STATIC_DRAW);
      return { b, itemSize };
    };
    const idx = gl.createBuffer();
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, idx);
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(geo.idx), gl.STATIC_DRAW);
    return {
      pos: buffer(geo.pos, 3), uv: buffer(geo.uv, 2), nrm: buffer(geo.nrm, 3),
      idx, count: geo.idx.length,
    };
  };

  const meshes = {
    panel: makeMesh(quad(PANEL_W3, PANEL_H3)),
    frame: makeMesh(box(PANEL_W3 + 0.34, PANEL_H3 + 0.34, 0.22)),
    wall: makeMesh(quad(30, 13)),
    floor: makeMesh(quad(30, 14)),
    post: makeMesh(box(0.42, 5.6, 0.42)),
    beam: makeMesh(box(13.4, 0.46, 0.5)),
    counter: makeMesh(box(12.6, 0.24, 1.5)),
    glow: makeMesh(quad(1, 1)),
    shadow: makeMesh(quad(1, 1)),
    lantern: makeMesh(quad(0.62, 0.78)),
  };

  // Bokeh dust in the dusk behind the stall (fixed seeds, gentle drift).
  const bokeh = Array.from({ length: 42 }, (_, i) => ({
    x: ((i * 173) % 1300) / 100 - 6.5,
    y: ((i * 97) % 520) / 100 - 1.7,
    z: -2.2 - ((i * 31) % 30) / 12,
    s: 0.14 + ((i * 53) % 40) / 90,
    a: 0.10 + ((i * 29) % 30) / 160,
    ph: i * 1.7,
  }));
  // String lights sagging across the top beam.
  const bulbs = Array.from({ length: 17 }, (_, i) => {
    const t = i / 16;
    return { x: -6.1 + t * 12.2, y: 2.62 - Math.sin(t * Math.PI) * 0.42, z: 0.55 };
  });

  let viewProj = null;
  let panelModels = [];

  function draw(mesh, model, tex, opts = {}) {
    gl.uniformMatrix4fv(loc.mvp, false, multiply(viewProj, model));
    gl.uniformMatrix4fv(loc.model, false, model);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.uniform1i(loc.tex, 0);
    gl.uniform3fv(loc.tint, opts.tint || [1, 1, 1]);
    gl.uniform1f(loc.opacity, opts.opacity ?? 1);
    gl.uniform1f(loc.lit, opts.lit ?? 0);
    gl.uniform1f(loc.glow, opts.glow ?? 0);
    for (const [attr, buf] of [[loc.pos, mesh.pos], [loc.uv, mesh.uv], [loc.nrm, mesh.nrm]]) {
      gl.bindBuffer(gl.ARRAY_BUFFER, buf.b);
      gl.enableVertexAttribArray(attr);
      gl.vertexAttribPointer(attr, buf.itemSize, gl.FLOAT, false, 0, 0);
    }
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, mesh.idx);
    gl.drawElements(gl.TRIANGLES, mesh.count, gl.UNSIGNED_SHORT, 0);
  }

  function render(now = performance.now()) {
    const t = now / 1000;
    const aspect = canvas.width / canvas.height;
    const sway = Math.sin(t * 0.35) * 0.14;
    const eye = [sway, 1.72 + Math.sin(t * 0.5) * 0.05, 10.4];
    viewProj = multiply(
      perspective(0.5, aspect, 0.1, 60),
      lookAt(eye, [sway * 0.4, 0.18, 0], [0, 1, 0]));

    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.clearColor(0.16, 0.08, 0.12, 1);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.enable(gl.DEPTH_TEST);
    gl.disable(gl.BLEND);

    // Dusk backdrop + plank floor.
    draw(meshes.wall, compose(0, 1.6, -4.6), textures.wall, { tint: [1.02, 0.96, 0.94] });
    draw(meshes.floor, compose(0, -1.92, 1.6, -Math.PI / 2, 0, 0, 1, 1, 1),
      textures.floor, { lit: 1, tint: [0.92, 0.8, 0.72] });

    // Stall posts, top beam, counter ledge the boards rest above.
    for (const sx of [-6.35, 6.35])
      draw(meshes.post, compose(sx, 0.55, 0.25), textures.post, { lit: 1 });
    draw(meshes.beam, compose(0, 3.02, 0.25), textures.post, { lit: 1 });
    draw(meshes.counter, compose(0, -1.78, 0.75), textures.frame, { lit: 1 });

    // Soft shadows the boards cast on the floor.
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
    gl.depthMask(false);
    for (const p of PANELS)
      draw(meshes.shadow,
        compose(p.x + 0.35, -1.9, 0.9, -Math.PI / 2, 0, 0, 6.4, 2.6, 1),
        textures.shadow, { opacity: 0.85 });

    // Framed boards.
    gl.depthMask(true);
    gl.disable(gl.BLEND);
    panelModels = PANELS.map((p, i) => {
      const bob = Math.sin(t * 0.8 + i * 2.1) * 0.012;
      draw(meshes.frame,
        compose(p.x, p.y + bob, -0.14, PANEL_RX, p.ry),
        textures.frame, { lit: 1, tint: [1.05, 0.95, 0.85] });
      const model = compose(p.x, p.y + bob, 0.02, PANEL_RX, p.ry);
      draw(meshes.panel, model, textures.panels[i],
        { tint: [1.04, 1.0, 0.96] });
      return model;
    });

    // Lanterns, string lights, bokeh (additive glow).
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE);
    gl.depthMask(false);
    const flicker = 0.92 + Math.sin(t * 7.3) * 0.04 + Math.sin(t * 13.7) * 0.03;
    for (const sx of [-5.55, 5.55]) {
      draw(meshes.glow, compose(sx, 2.05, 0.7, 0, 0, 0, 2.6, 2.6, 1),
        textures.glow, { opacity: 0.55 * flicker });
    }
    for (const b of bulbs) {
      const tw = 0.75 + Math.sin(t * 2.4 + b.x * 3.1) * 0.25;
      draw(meshes.glow, compose(b.x, b.y, b.z, 0, 0, 0, 0.42, 0.42, 1),
        textures.glow, { opacity: 0.8 * tw });
    }
    for (const b of bokeh) {
      draw(meshes.glow,
        compose(b.x + Math.sin(t * 0.3 + b.ph) * 0.16,
          b.y + Math.cos(t * 0.22 + b.ph) * 0.1, b.z, 0, 0, 0, b.s, b.s, 1),
        textures.glow, { opacity: b.a });
    }
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
    for (const sx of [-5.55, 5.55]) {
      const swing = Math.sin(t * 0.9 + (sx > 0 ? 1.4 : 0)) * 0.05;
      draw(meshes.lantern, compose(sx + swing, 2.08, 0.72, 0, 0, swing * 0.7),
        textures.lantern, { glow: 0.35 * flicker });
    }
    gl.depthMask(true);
    gl.disable(gl.BLEND);
  }

  function refreshPanels() {
    panelCanvases.forEach((c, i) => {
      gl.bindTexture(gl.TEXTURE_2D, textures.panels[i]);
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c);
    });
  }

  // Map a pointer event to panel coordinates, or null when the ray misses
  // both boards. Returns {x, y, panel} in 560x420 space.
  function pick(event) {
    if (!viewProj) render();
    const rect = canvas.getBoundingClientRect();
    const ndcX = ((event.clientX - rect.left) / rect.width) * 2 - 1;
    const ndcY = 1 - ((event.clientY - rect.top) / rect.height) * 2;
    const inv = invert(viewProj);
    const near = applyMat(inv, [ndcX, ndcY, -1]);
    const far = applyMat(inv, [ndcX, ndcY, 1]);
    const dir = norm(sub(far, near));
    let best = null;
    panelModels.forEach((model, i) => {
      const invModel = invert(model);
      const o = applyMat(invModel, near);
      const d = sub(applyMat(invModel, far), o);
      if (Math.abs(d[2]) < 1e-6) return;
      const s = -o[2] / d[2];
      if (s < 0) return;
      const lx = o[0] + d[0] * s;
      const ly = o[1] + d[1] * s;
      if (Math.abs(lx) > PANEL_W3 / 2 || Math.abs(ly) > PANEL_H3 / 2) return;
      if (!best || s < best.s) {
        best = {
          s,
          panel: i === 0 ? "left" : "right",
          x: (lx / PANEL_W3 + 0.5) * PANEL_W,
          y: (0.5 - ly / PANEL_H3) * PANEL_H,
        };
      }
    });
    return best;
  }

  return { render, refreshPanels, pick };
}
