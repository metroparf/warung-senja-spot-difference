// Game state and rules for Warung Senja: levels, finding differences,
// combo scoring, lives, hints, the countdown, and star ratings. Rendering
// lives in paint.js (scenes) and main.js (panels, markers, HUD); this module
// only decides what a guess means.

import { LEVELS } from "./scenes.js";

export const HINTS_PER_LEVEL = 3;
export const LIVES_PER_LEVEL = 3;
export const HINT_COOLDOWN_MS = 6000;

export function createGame() {
  return {
    levelIndex: 0,
    found: new Set(),
    score: 0,
    combo: 1,
    lives: LIVES_PER_LEVEL,
    hintsLeft: HINTS_PER_LEVEL,
    hintReadyAt: 0,
    secondsLeft: LEVELS[0].seconds,
    state: "playing", // playing | won | lost
    starsByLevel: [0, 0, 0],
    wrongMarks: [],
    lastFindAt: 0,
  };
}

export function levelOf(game) {
  return LEVELS[game.levelIndex];
}

export function remainingCount(game) {
  return levelOf(game).differences.length - game.found.size;
}

export function startLevel(game, levelIndex, keepScore = true) {
  game.levelIndex = levelIndex;
  game.found = new Set();
  game.combo = 1;
  game.lives = LIVES_PER_LEVEL;
  game.hintsLeft = HINTS_PER_LEVEL;
  game.hintReadyAt = 0;
  game.secondsLeft = LEVELS[levelIndex].seconds;
  game.state = "playing";
  game.wrongMarks = [];
  game.lastFindAt = 0;
  if (!keepScore) game.score = 0;
  return game;
}

// A guess in panel coordinates. Returns what happened so the caller can
// animate, play a sound, and update the HUD.
export function guessAt(game, x, y, now = Date.now()) {
  if (game.state !== "playing") return { kind: "ignored" };
  const differences = levelOf(game).differences;
  let nearest = -1;
  let nearestDist = Infinity;
  differences.forEach((diff, i) => {
    const dist = Math.hypot(x - diff.x, y - diff.y);
    if (dist < nearestDist) {
      nearestDist = dist;
      nearest = i;
    }
  });

  if (nearestDist <= differences[nearest].r) {
    if (game.found.has(nearest)) return { kind: "already", index: nearest };
    game.found.add(nearest);
    const quick = game.lastFindAt && now - game.lastFindAt < 9000;
    game.combo = quick ? Math.min(game.combo + 1, 6) : 1;
    game.lastFindAt = now;
    const points = 100 * game.combo;
    game.score += points;
    const done = remainingCount(game) === 0;
    if (done) finishLevel(game, true);
    return {
      kind: "found",
      index: nearest,
      label: differences[nearest].label,
      points,
      combo: game.combo,
      done,
    };
  }

  game.lives -= 1;
  game.combo = 1;
  game.secondsLeft = Math.max(0, game.secondsLeft - 5);
  game.wrongMarks.push({ x, y, at: now });
  const done = game.lives <= 0 || game.secondsLeft <= 0;
  if (done) finishLevel(game, false);
  return { kind: "wrong", livesLeft: game.lives, done };
}

export function useHint(game, now = Date.now()) {
  if (game.state !== "playing") return { kind: "ignored" };
  if (game.hintsLeft <= 0) return { kind: "no-hints" };
  if (now < game.hintReadyAt) {
    return { kind: "cooldown", waitMs: game.hintReadyAt - now };
  }
  const unfound = levelOf(game).differences
    .map((diff, i) => ({ diff, i }))
    .filter(({ i }) => !game.found.has(i));
  if (unfound.length === 0) return { kind: "ignored" };
  // Point at the unfound difference nearest the centre: helpful, not trivial.
  unfound.sort((a, b) =>
    Math.hypot(a.diff.x - 280, a.diff.y - 210) - Math.hypot(b.diff.x - 280, b.diff.y - 210));
  game.hintsLeft -= 1;
  game.hintReadyAt = now + HINT_COOLDOWN_MS;
  game.score = Math.max(0, game.score - 40);
  return { kind: "hint", index: unfound[0].i, hintsLeft: game.hintsLeft };
}

export function tickSecond(game) {
  if (game.state !== "playing") return { kind: "ignored" };
  game.secondsLeft -= 1;
  if (game.secondsLeft <= 0) {
    game.secondsLeft = 0;
    finishLevel(game, false);
    return { kind: "time-up" };
  }
  return { kind: "tick", secondsLeft: game.secondsLeft };
}

function finishLevel(game, won) {
  game.state = won ? "won" : "lost";
  if (won) {
    const timeBonus = game.secondsLeft * 5;
    const lifeBonus = game.lives * 50;
    game.score += timeBonus + lifeBonus;
    game.lastBonus = { timeBonus, lifeBonus };
    const stars = game.lives === 3 && game.hintsLeft >= 2 ? 3
      : game.lives >= 2 ? 2 : 1;
    game.starsByLevel[game.levelIndex] = Math.max(
      game.starsByLevel[game.levelIndex], stars);
    game.lastStars = stars;
  }
}

export function formatTime(seconds) {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}
