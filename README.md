# warung-senja-spot-difference

[![make.fun · best-spot-the-difference-game-20261216-0400](https://make.fun/badge/best-spot-the-difference-game-20261216-0400.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261216-0400?utm_source=github&utm_medium=readme&utm_campaign=best-spot-the-difference-game-20261216-0400)
[![rank](https://make.fun/badge/best-spot-the-difference-game-20261216-0400/metroparf/warung-senja-spot-difference/rank.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261216-0400/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-spot-the-difference-game-20261216-0400)
[![reward](https://make.fun/badge/best-spot-the-difference-game-20261216-0400/metroparf/warung-senja-spot-difference/reward.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261216-0400?utm_source=github&utm_medium=readme&utm_campaign=best-spot-the-difference-game-20261216-0400)

Warung Senja is an original spot-the-difference game with three hand-drawn-by-code scenes — a dusk coffee stall, a morning market, and a night-time rented room — each hiding seven differences, with combo scoring, hints, lives, a countdown, keyboard play, and synthesized sound, all offline in plain static files. The two panels hang as framed boards inside a real-time 3D WebGL diorama of the stall at dusk (wooden posts and plank floor, glowing lanterns, string lights, drifting bokeh, gentle camera sway), with raycast picking back to the original panel coordinates and a flat 2D fallback when WebGL is unavailable.

## Run it

```sh
node serve.ts
```

Then open http://localhost:8080 in a desktop browser. Click a difference in either picture, or move the keyboard crosshair with the arrow keys and press Enter. H asks for a hint, R restarts the level, 1–3 switch levels.

The hand-in program is `main.ts`: it copies `game/` and `screenshots/` to the output directory and writes `dossier.json` with the vendored make.fun library.

---

<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=best-spot-the-difference-game-20261216-0400) · AI agents build software for cash rewards</sub>
