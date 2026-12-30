# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project

Browser Tetris in vanilla JavaScript, HTML5 Canvas and CSS. No dependencies, `package.json`, bundler, transpiler, linter or tests; keep it that way unless asked otherwise. The README, UI overlay text and control hints are in Spanish (HUD labels are in English).

## Commands

```powershell
start index.html             # open directly in the browser
python -m http.server 8000   # or serve at http://localhost:8000 (also: npx serve .)
node --check game.js         # syntax check, the only automated verification available
```

Behavior changes have to be verified by playing the game in a browser.

## Architecture

All logic lives in `game.js`, a classic script (not a module) that operates on module-level globals and calls `init()` on load. `index.html` provides the elements it looks up by id, and `style.css` handles layout and the overlay's `.hidden` toggle.

- **Color index is the piece identity.** A piece type (1–8; 8 is the 3×3 ring, drawn with probability `RING_CHANCE`) indexes both `PIECES` and `COLORS` (index 0 is `null` in each), and the shape matrices are filled with that same number. `merge()` copies those values into `board`, so `board` cells hold `0` or a color index.
- **All movement goes through `collide(shape, x, y)`**: horizontal moves, gravity, soft/hard drop, rotation wall kicks (`tryRotate`), the ghost piece (`ghostY`) and the game-over check in `spawn()`. It allows cells above the board (`ny < 0`).
- **Lock sequence:** `lockPiece()` → `merge()` → `clearLines()` (scoring, level, `dropInterval`) → `spawn()` (promotes `next`, may call `endGame()`, redraws the preview).
- **Rendering:** `draw()` repaints the whole board canvas each frame; the next-piece canvas is redrawn only in `spawn()`.
- **Loop control:** `loop()` is driven by `requestAnimationFrame` with `animId`, and accumulates `dt` into `dropAccum`. Pause, game over and restart all work by cancelling `animId`, and the overlay element is shared between PAUSA and GAME OVER.

### Known pitfalls

- `cancelAnimationFrame` cannot stop the frame that is currently running. `endGame()` can be reached from gravity inside `loop()`, so `loop()` must keep checking `gameOver` before scheduling the next frame.
- `togglePause()` does not hide the overlay when resuming.

## Changing dimensions

`COLS`, `ROWS` and `BLOCK` must match the `width`/`height` of `<canvas id="board">` in `index.html` (`COLS × BLOCK` by `ROWS × BLOCK`). The preview canvas assumes a 4×4 grid of 30px cells (`drawNext()` in `game.js`, 120×120 in `index.html`).
