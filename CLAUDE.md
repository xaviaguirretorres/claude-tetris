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

Classic scripts (not modules) sharing module-level globals, loaded by `index.html` in this order: `pieces.js`, `combos.js`, `powerups.js`, `abilities.js`, `challenges.js`, `modes.js`, `game.js`. Only `game.js` runs code on load (ends with `showMenu()`). `index.html` provides the elements looked up by id in `game.js`; `style.css` handles layout and the `.hidden` toggle.

- **Modes.** `mode` (`MODES` in `modes.js`) flags `extended` pieces, `powerups` and `abilities`. `challenge` (`challenges.js`) is non-null only in challenge mode. `startGame()` → `init()` resets every module's state.
- **Color index is the piece identity.** Types 1–12 index both `PIECES` and `COLORS` (index 0 is `null`); 13 (`GRAY`) is a color only, for garbage and fixed blocks. `merge()` copies shape values into `board`.
- **Pieces** are `{type, shape, x, y, power}`. `queue` holds upcoming ones; rewards are spliced in at index 1 before `spawn()`.
- **All movement goes through `collide(shape, x, y)`**, which allows cells above the board (`ny < 0`).
- **Lock sequence:** `lockPiece()` → `saveUndo()` → `merge()` or `activatePower()` → `clearLines()` → `scoreLock()` → rewards → `checkGoal()` → `spawn()`.
- **Time.** `loop()` caps `dt` at 1000 ms and calls `tick(dt)`; all timers (slow, challenge, freeze) advance there, so they stop while paused.

### Known pitfalls

- `cancelAnimationFrame` cannot stop the frame that is currently running. `endGame()` can be reached from gravity inside `loop()`, so `loop()` must keep checking `gameOver` before scheduling the next frame.
- `merge()` returns `false` when a cell is above the board (garbage can push the piece up); the game must end then.

## Changing dimensions

`COLS`, `ROWS` and `BLOCK` must match the `width`/`height` of `<canvas id="board">` in `index.html` (`COLS × BLOCK` by `ROWS × BLOCK`). Previews assume a 4×4 grid (`drawPreview()`): 30px cells for HOLD and NEXT (120×120), 15px for the five-piece queue (60×300). `#effects` in `style.css` matches the board size.
