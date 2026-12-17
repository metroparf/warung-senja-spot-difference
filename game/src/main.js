// Warung Senja — boot, panel rendering with found markers, HUD wiring,
// the countdown, level flow, and screenshot staging (?shot=...).
// Rules live in game.js, scene art in paint.js, input in input.js.

import { LEVELS } from "./scenes.js";
import { paintScene } from "./paint.js";
import {
  createGame, startLevel, guessAt, useHint, tickSecond,
  remainingCount, levelOf, formatTime,
} from "./game.js";
import { attachInput, cursor } from "./input.js";
import { createStage3D } from "./stage3d.js";
import {
  setSoundEnabled, isSoundEnabled,
  playFound, playWrong, playHint, playTick, playWin, playLose,
} from "./audio.js";

const $ = (id) => document.getElementById(id);
const leftCanvas = $("panel-left");
const rightCanvas = $("panel-right");
const stageCanvas = $("stage3d");
const stage3d = createStage3D(stageCanvas, [leftCanvas, rightCanvas]);
if (!stage3d) {
  // No WebGL: fall back to the flat 2D panels so the game stays playable.
  stageCanvas.hidden = true;
  for (const c of [leftCanvas, rightCanvas]) {
    c.hidden = false;
    c.style.cssText = "width:49%;height:auto;display:inline-block;border-radius:18px;border:4px solid #8a4b21;cursor:crosshair";
  }
}
const game = createGame();
const shotMode = new URLSearchParams(location.search).get("shot");

let hintRing = null; // {index, until}
let pulseAt = new Map(); // difference index -> timestamp found
let timerId = null;

function drawMarker(ctx, diff, ageMs) {
  const pulse = Math.max(0, 1 - ageMs / 650);
  const r = diff.r * 0.72 + pulse * 16;
  ctx.beginPath();
  ctx.arc(diff.x, diff.y, r, 0, Math.PI * 2);
  ctx.strokeStyle = "#12b76a";
  ctx.lineWidth = 5;
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(diff.x, diff.y, r + 5, 0, Math.PI * 2);
  ctx.strokeStyle = "rgba(255,255,255,0.9)";
  ctx.lineWidth = 2.5;
  ctx.stroke();
  // check badge at the top-right of the ring
  const bx = diff.x + r * 0.72;
  const by = diff.y - r * 0.72;
  ctx.beginPath();
  ctx.arc(bx, by, 12, 0, Math.PI * 2);
  ctx.fillStyle = "#12b76a";
  ctx.fill();
  ctx.strokeStyle = "#fff";
  ctx.lineWidth = 3;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(bx - 5, by);
  ctx.lineTo(bx - 1.5, by + 4.5);
  ctx.lineTo(bx + 6, by - 5);
  ctx.stroke();
}

function drawHintRing(ctx, diff, now) {
  const phase = (now % 900) / 900;
  const r = 20 + phase * 30;
  ctx.beginPath();
  ctx.arc(diff.x, diff.y, r, 0, Math.PI * 2);
  ctx.strokeStyle = `rgba(242,160,61,${1 - phase * 0.7})`;
  ctx.lineWidth = 6;
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(diff.x, diff.y, 30, 0, Math.PI * 2);
  ctx.strokeStyle = "#f2a03d";
  ctx.lineWidth = 4;
  ctx.setLineDash([8, 6]);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.beginPath();
  ctx.arc(diff.x, diff.y, 34, 0, Math.PI * 2);
  ctx.strokeStyle = "rgba(255,255,255,0.85)";
  ctx.lineWidth = 2;
  ctx.stroke();
}

function drawWrongMark(ctx, mark, now) {
  const age = now - mark.at;
  if (age > 900) return;
  ctx.strokeStyle = `rgba(215,38,61,${1 - age / 900})`;
  ctx.lineWidth = 5;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(mark.x - 11, mark.y - 11);
  ctx.lineTo(mark.x + 11, mark.y + 11);
  ctx.moveTo(mark.x + 11, mark.y - 11);
  ctx.lineTo(mark.x - 11, mark.y + 11);
  ctx.stroke();
}

function drawCursor(ctx) {
  if (!cursor.visible) return;
  ctx.strokeStyle = "#177e70";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(cursor.x, cursor.y, 17, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(cursor.x - 26, cursor.y);
  ctx.lineTo(cursor.x - 8, cursor.y);
  ctx.moveTo(cursor.x + 8, cursor.y);
  ctx.lineTo(cursor.x + 26, cursor.y);
  ctx.moveTo(cursor.x, cursor.y - 26);
  ctx.lineTo(cursor.x, cursor.y - 8);
  ctx.moveTo(cursor.x, cursor.y + 8);
  ctx.lineTo(cursor.x, cursor.y + 26);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(cursor.x, cursor.y, 2.6, 0, Math.PI * 2);
  ctx.fillStyle = "#177e70";
  ctx.fill();
}

function renderPanels(now = Date.now()) {
  const differences = levelOf(game).differences;
  for (const [canvas, changed] of [[leftCanvas, false], [rightCanvas, true]]) {
    const ctx = canvas.getContext("2d");
    paintScene(ctx, game.levelIndex, changed);
    for (const index of game.found) {
      drawMarker(ctx, differences[index], now - (pulseAt.get(index) || 0));
    }
    if (hintRing && now < hintRing.until) {
      drawHintRing(ctx, differences[hintRing.index], now);
    }
    for (const mark of game.wrongMarks) drawWrongMark(ctx, mark, now);
    if (!changed) drawCursor(ctx);
  }
  if (stage3d) {
    stage3d.refreshPanels();
    stage3d.render();
  }
}

// Gentle idle motion: camera sway, lantern flicker, drifting bokeh.
if (stage3d) {
  const idle = () => {
    stage3d.render();
    requestAnimationFrame(idle);
  };
  requestAnimationFrame(idle);
}

let animating = false;
function animate() {
  if (animating) return;
  animating = true;
  const step = () => {
    const now = Date.now();
    renderPanels(now);
    const busy = (hintRing && now < hintRing.until)
      || game.wrongMarks.some((m) => now - m.at < 900)
      || [...pulseAt.values()].some((t) => now - t < 700);
    if (busy) requestAnimationFrame(step);
    else animating = false;
  };
  requestAnimationFrame(step);
}

function setMessage(text) {
  $("message").textContent = text;
}

function renderHud() {
  const remaining = remainingCount(game);
  $("remaining-count").textContent = String(remaining);
  const dots = $("found-dots");
  dots.innerHTML = "";
  levelOf(game).differences.forEach((_, i) => {
    const dot = document.createElement("i");
    if (game.found.has(i)) dot.className = "on";
    dots.appendChild(dot);
  });
  const timer = $("timer");
  timer.textContent = formatTime(game.secondsLeft);
  timer.classList.toggle("low", game.secondsLeft <= 15 && game.state === "playing");
  $("score").textContent = String(game.score);
  $("combo-note").textContent = `kombo x${game.combo}`;
  $("lives").textContent = "♥".repeat(Math.max(0, game.lives)) + "♡".repeat(3 - Math.max(0, game.lives));
  $("lives").setAttribute("aria-label", `${game.lives} nyawa tersisa`);
  $("hint-count").textContent = `(${game.hintsLeft})`;
  $("hint-button").disabled = game.hintsLeft <= 0 || game.state !== "playing";
  const total = levelOf(game).differences.length;
  $("progress-bar").style.width = `${(game.found.size / total) * 100}%`;
  document.querySelectorAll(".level-tab").forEach((tab, i) => {
    tab.setAttribute("aria-selected", String(i === game.levelIndex));
    const stars = tab.querySelector(".tab-stars");
    if (stars) stars.textContent = "★".repeat(game.starsByLevel[i]);
  });
}

function showOverlay() {
  const overlay = $("overlay");
  const won = game.state === "won";
  const lastLevel = game.levelIndex === LEVELS.length - 1;
  $("overlay-title").textContent = won
    ? (lastLevel ? "Semua level selesai!" : "Level selesai!")
    : "Waktu / nyawa habis";
  $("overlay-stars").textContent = won
    ? "★".repeat(game.lastStars) + "☆".repeat(3 - game.lastStars)
    : "☆☆☆";
  $("overlay-text").textContent = won
    ? `Ketujuh perbedaan ketemu. Bonus waktu +${game.lastBonus.timeBonus}, bonus nyawa +${game.lastBonus.lifeBonus}. Skor sekarang ${game.score}.`
    : `Masih ada ${remainingCount(game)} perbedaan yang bersembunyi di ${levelOf(game).place.toLowerCase()}. Coba lagi, pelan-pelan saja.`;
  $("overlay-button").textContent = won
    ? (lastLevel ? "Main lagi dari awal" : "Level berikutnya")
    : "Coba level ini lagi";
  overlay.hidden = false;
}

function hideOverlay() {
  $("overlay").hidden = true;
}

function stopTimer() {
  if (timerId) clearInterval(timerId);
  timerId = null;
}

function startTimer() {
  stopTimer();
  if (shotMode) return; // screenshots stage a frozen moment
  timerId = setInterval(() => {
    const result = tickSecond(game);
    renderHud();
    if (result.kind === "tick" && game.secondsLeft <= 5) playTick();
    if (result.kind === "time-up") {
      stopTimer();
      playLose();
      setMessage("Waktu habis. Perbedaan yang belum ketemu tetap bersembunyi.");
      showOverlay();
    }
  }, 1000);
}

function beginLevel(index, keepScore = true) {
  startLevel(game, index, keepScore);
  hintRing = null;
  pulseAt = new Map();
  hideOverlay();
  renderPanels();
  renderHud();
  setMessage(`${levelOf(game).place}. Tujuh perbedaan bersembunyi — sisa ${remainingCount(game)}.`);
  startTimer();
}

function handleGuess(x, y) {
  const result = guessAt(game, x, y);
  if (result.kind === "found") {
    pulseAt.set(result.index, Date.now());
    if (hintRing && hintRing.index === result.index) hintRing = null;
    playFound(result.combo);
    setMessage(result.done
      ? `Ketemu! ${result.label}.`
      : `Ketemu! ${result.label}. +${result.points} poin, sisa ${remainingCount(game)} lagi.`);
    animate();
    renderHud();
    if (result.done) {
      stopTimer();
      playWin();
      setTimeout(showOverlay, 650);
    }
  } else if (result.kind === "already") {
    setMessage("Itu sudah ketemu. Cari yang lain, masih ada yang bersembunyi.");
  } else if (result.kind === "wrong") {
    playWrong();
    const stage = $("stage");
    stage.classList.remove("shake");
    void stage.offsetWidth;
    stage.classList.add("shake");
    setMessage(result.done
      ? "Aduh, itu bukan perbedaan."
      : `Bukan di situ. Nyawa tersisa ${result.livesLeft}, waktu berkurang 5 detik.`);
    animate();
    renderHud();
    if (result.done) {
      stopTimer();
      playLose();
      setTimeout(showOverlay, 650);
    }
  }
}

function handleHint() {
  const result = useHint(game);
  if (result.kind === "hint") {
    hintRing = { index: result.index, until: Date.now() + 2600 };
    playHint();
    setMessage(`Petunjuk menyala di kedua gambar. Sisa petunjuk ${result.hintsLeft}.`);
    animate();
    renderHud();
  } else if (result.kind === "cooldown") {
    setMessage(`Petunjuk berikutnya siap dalam ${Math.ceil(result.waitMs / 1000)} detik.`);
  } else if (result.kind === "no-hints") {
    setMessage("Petunjuk habis di level ini. Percaya pada matamu.");
  }
}

// Level tabs
const tabs = $("level-tabs");
LEVELS.forEach((level, i) => {
  const button = document.createElement("button");
  button.type = "button";
  button.className = "level-tab";
  button.setAttribute("aria-selected", String(i === 0));
  button.innerHTML = `${level.name}<span class="tab-stars"></span>`;
  button.addEventListener("click", () => beginLevel(i));
  tabs.appendChild(button);
});

$("hint-button").addEventListener("click", handleHint);
$("restart-button").addEventListener("click", () => beginLevel(game.levelIndex));
$("sound-button").addEventListener("click", (event) => {
  const next = !isSoundEnabled();
  setSoundEnabled(next);
  event.currentTarget.textContent = `Suara: ${next ? "nyala" : "mati"}`;
  event.currentTarget.setAttribute("aria-pressed", String(next));
});
$("overlay-button").addEventListener("click", () => {
  if (game.state === "won" && game.levelIndex < LEVELS.length - 1) {
    beginLevel(game.levelIndex + 1);
  } else if (game.state === "won") {
    beginLevel(0, false);
  } else {
    beginLevel(game.levelIndex);
  }
});

attachInput({
  left: stage3d ? stageCanvas : leftCanvas,
  right: stage3d ? stageCanvas : rightCanvas,
  onGuess: handleGuess,
  onStagePointer: stage3d ? (event) => {
    const hit = stage3d.pick(event);
    if (!hit) return;
    cursor.x = hit.x;
    cursor.y = hit.y;
    handleGuess(hit.x, hit.y);
  } : null,
  onHint: handleHint,
  onRestart: () => beginLevel(game.levelIndex),
  onLevel: (index) => beginLevel(index),
  onCursorMove: () => renderPanels(),
});

// Screenshot staging: ?shot=cover|play|hard|complete freezes a real moment
// of play (markers on found differences, several still hidden, the counter
// showing how many remain) so screenshots are honest renders of the game.
function stageShot(name) {
  const stage = (level, foundIndexes, score, seconds, message) => {
    startLevel(game, level, false);
    game.found = new Set(foundIndexes);
    game.score = score;
    game.secondsLeft = seconds;
    game.combo = 3;
    foundIndexes.forEach((i) => pulseAt.set(i, Date.now() - 5000));
    renderPanels();
    renderHud();
    setMessage(message);
  };
  if (name === "cover") {
    stage(0, [1, 4, 6], 450, 84,
      "Ketemu! Teko berubah warna. +300 poin, sisa 4 lagi.");
  } else if (name === "play") {
    stage(1, [0, 2, 3, 5], 900, 63,
      "Ketemu! Ayam di kandang menghadap arah lain. Sisa 3 lagi.");
  } else if (name === "hard") {
    stage(2, [0, 4], 350, 47,
      "Petunjuk menyala di kedua gambar. Sisa petunjuk 2.");
    game.hintsLeft = 2;
    hintRing = { index: 6, until: Date.now() + 60000 };
    renderPanels();
    renderHud();
  } else if (name === "complete") {
    stage(0, [0, 1, 2, 3, 4, 5, 6], 1450, 52,
      "Ketemu! Kucing oranye pergi.");
    game.state = "won";
    game.lastStars = 3;
    game.lastBonus = { timeBonus: 260, lifeBonus: 150 };
    game.starsByLevel[0] = 3;
    renderPanels();
    renderHud();
    showOverlay();
  }
}

if (shotMode) stageShot(shotMode);
else beginLevel(0, false);
