// Pointer and keyboard input. Pointer guesses work on either panel; the
// keyboard crosshair lives on the left panel and is drawn by main.js.
// Callbacks: onGuess(x, y, panel), onHint(), onRestart(), onLevel(index),
// onCursorMove() so the crosshair repaints as it moves.

import { PANEL_W, PANEL_H } from "./scenes.js";

export const cursor = { x: 280, y: 210, visible: false };

function panelPoint(canvas, event) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: ((event.clientX - rect.left) / rect.width) * PANEL_W,
    y: ((event.clientY - rect.top) / rect.height) * PANEL_H,
  };
}

export function attachInput({ left, right, onGuess, onHint, onRestart, onLevel, onCursorMove, onStagePointer }) {
  if (onStagePointer) {
    // 3D stage: one canvas, raycast picking lives in stage3d.js.
    left.addEventListener("pointerdown", onStagePointer);
  } else {
    for (const [canvas, panel] of [[left, "left"], [right, "right"]]) {
      canvas.addEventListener("pointerdown", (event) => {
        const point = panelPoint(canvas, event);
        cursor.x = point.x;
        cursor.y = point.y;
        onGuess(point.x, point.y, panel);
      });
    }
  }

  const STEP = 14;
  const FINE = 4;
  window.addEventListener("keydown", (event) => {
    const key = event.key;
    const step = event.shiftKey ? FINE : STEP;
    let moved = true;
    if (key === "ArrowLeft") cursor.x -= step;
    else if (key === "ArrowRight") cursor.x += step;
    else if (key === "ArrowUp") cursor.y -= step;
    else if (key === "ArrowDown") cursor.y += step;
    else moved = false;

    if (moved) {
      event.preventDefault();
      cursor.x = Math.max(8, Math.min(PANEL_W - 8, cursor.x));
      cursor.y = Math.max(8, Math.min(PANEL_H - 8, cursor.y));
      cursor.visible = true;
      onCursorMove();
      return;
    }
    if (key === "Enter" || key === " ") {
      if (document.activeElement === left || document.activeElement === right) {
        event.preventDefault();
        cursor.visible = true;
        onGuess(cursor.x, cursor.y, "left");
      }
    } else if (key === "h" || key === "H") onHint();
    else if (key === "r" || key === "R") onRestart();
    else if (key >= "1" && key <= "3") onLevel(Number(key) - 1);
  });
}
