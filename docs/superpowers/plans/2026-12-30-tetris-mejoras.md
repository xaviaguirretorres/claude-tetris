# Mejoras del Tetris — Plan de implementación

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Añadir modos, hold, piezas nuevas, combos, power-ups, habilidades y retos al Tetris.

**Architecture:** Scripts clásicos que comparten el ámbito global. `game.js` es el núcleo y llama a funciones de los demás en `lockPiece()`, `tick()` y el teclado. El modo activo (`mode`) decide qué funciones se activan.

**Tech Stack:** JavaScript vanilla, Canvas 2D, CSS, Web Audio. Node solo para verificar.

**Spec:** `docs/superpowers/specs/2026-12-30-tetris-mejoras-design.md`

## Global Constraints

- Sin dependencias, bundler, módulos ES ni archivos de audio o imágenes; `index.html` funciona con doble clic.
- Textos de interfaz en español; etiquetas del HUD en inglés.
- Todo elemento nuevo funciona en tema claro y oscuro (variables CSS de `style.css`).
- Orden de carga: `pieces.js`, `combos.js`, `powerups.js`, `abilities.js`, `challenges.js`, `modes.js`, `game.js`. Cada script empieza con `'use strict';` y solo `game.js` ejecuta código al cargar (además de declarar).
- El repositorio no tiene tests: el arnés y las pruebas van en el directorio temporal de la sesión (`$SCRATCH`) y **no se commitean**.
- Trabajo en la rama `feat/mejoras-tetris`.

## Review Focus

1. La basura empuja la pieza activa por encima del tablero → al asentarse es GAME OVER, sin excepción (tarea 8).
2. Teclas de juego con el menú, la pausa o el fin en pantalla → no cambian nada (tareas 2, 3 y 7).
3. Reiniciar o cambiar de modo → no queda hold, energía, congelación, combo ni premios en cola (tarea 8).
4. La pieza del hold o de Intercambiar no cabe arriba → no se hace el cambio ni se gasta nada (tareas 3 y 7).
5. Volver a una pestaña oculta → un fotograma suma como máximo 1000 ms y no agota el reto (tarea 2).

## Archivos

| Archivo | Responsabilidad |
|---|---|
| `pieces.js` | Constantes del tablero, colores, formas, sorteo, rotaciones |
| `combos.js` | Puntuación, combo, B2B, T-spin, textos animados, sonido |
| `powerups.js` | Bloques especiales y sus efectos |
| `abilities.js` | Barra de energía, cuatro habilidades, deshacer |
| `challenges.js` | Cinco retos y su panel |
| `modes.js` | Configuración de modos, menú, visibilidad del panel |
| `game.js` | Estado, colisión, hold, cola, asentado, bucle, dibujo, teclado |

## Arnés de pruebas

`$SCRATCH/harness.js`, creado en la tarea 1:

```js
const fs = require('fs'), vm = require('vm'), path = require('path');
const ROOT = 'C:/Users/XaviAguirre/Desktop/ClaudeCode/03-claude-tetris';

module.exports = function load() {
  const noop = () => {};
  const ctx2d = new Proxy({}, { get: (t, k) => k in t ? t[k] : noop, set: (t, k, v) => (t[k] = v, true) });
  const keys = [];
  const el = () => ({
    textContent: '', innerHTML: '', width: 120, height: 120, dataset: {}, style: {},
    classList: { add: noop, remove: noop, toggle: noop, contains: () => false },
    addEventListener: noop, setAttribute: noop, appendChild: noop, remove: noop, blur: noop,
    getContext: () => ctx2d,
  });
  const els = {};
  const c = vm.createContext({
    console,
    document: {
      documentElement: el(),
      getElementById: id => els[id] ||= el(),
      querySelectorAll: () => [], createElement: el,
      addEventListener: (type, fn) => type === 'keydown' && keys.push(fn),
    },
    getComputedStyle: () => ({ getPropertyValue: () => '#000' }),
    requestAnimationFrame: () => 1, cancelAnimationFrame: noop,
    performance: { now: () => 0 }, setTimeout: noop,
  });
  const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
  for (const [, src] of html.matchAll(/<script src="([^"]+)"/g))
    vm.runInContext(fs.readFileSync(path.join(ROOT, src), 'utf8'), c, { filename: src });
  const run = code => vm.runInContext(code, c);
  return {
    run,
    key: code => keys.forEach(fn => fn({ code, preventDefault: noop })),
  };
};
```

Cada tarea guarda su prueba en `$SCRATCH/tN.js`, que empieza con:

```js
const assert = require('assert'), load = require('./harness');
const g = load();
```

Al terminar cada tarea se ejecutan **todas** las pruebas anteriores y `node --check` sobre cada `.js`.

---

### Task 1: Separar scripts y cola de piezas

**Files:** Create `pieces.js`, `combos.js`; Modify `game.js`, `index.html`.

**Produces:**
- `pieces.js`: `COLS`, `ROWS`, `BLOCK`, `COLORS`, `PIECES`, `RING_TYPE`, `RING_CHANCE`, `makePiece(type) -> {type, shape, x, y: 0, power: null}`, `drawType(extended) -> number`, `rotateCW(shape)`, `rotateCCW(shape)`.
- `combos.js`: `LINE_SCORES`.
- `game.js`: `queue` (array de piezas, sustituye a `next`), `QUEUE_SIZE = 5`, `fillQueue()`, `clearLines() -> number` (solo borra filas), `tick(dt)` (gravedad), `levelSpeed(level) -> ms`.

- [ ] **Step 1:** Crear la rama, el arnés y `t1.js`:

```js
g.run(`init()`);
assert.strictEqual(g.run(`queue.length`), 5);
const first = g.run(`queue[0].type`);
g.run(`spawn()`);
assert.strictEqual(g.run(`current.type`), first);
g.run(`board = createBoard(); board[19].fill(1); board[18].fill(1)`);
assert.strictEqual(g.run(`clearLines()`), 2);
assert.strictEqual(g.run(`rotateCCW(rotateCW(PIECES[3])).join()`), g.run(`PIECES[3].join()`));
assert.strictEqual(g.run(`levelSpeed(7)`), 460);
```

- [ ] **Step 2:** `node $SCRATCH/t1.js` → FAIL (`queue is not defined`).
- [ ] **Step 3:** Mover a los nuevos scripts lo indicado. `loop()` llama a `tick(Math.min(dt, 1000))` y sigue comprobando `gameOver` antes de programar otro fotograma. La puntuación por líneas pasa de `clearLines()` a `lockPiece()`, con el mismo resultado. `drawType` conserva el anillo al 5 % por ahora.
- [ ] **Step 4:** `t1.js` → PASS.
- [ ] **Step 5:** Commit `refactor: separar scripts y añadir cola de piezas`.

### Task 2: Menú y modos

**Files:** Create `modes.js`; Modify `game.js`, `index.html`, `style.css`.

**Produces:**
- `MODES = { classic, arcade, challenge }`, cada uno `{id, extended, powerups, abilities}` (solo `arcade` los tiene a `true`).
- Globales `mode`, `inMenu`; `showMenu()`, `startGame(modeId, challengeId = null)`, `applyPanel()`.
- `endGame(won = false)`: título `RETO SUPERADO` o `GAME OVER`.
- DOM: `#menu` con botones Clásico, Arcade, Desafío; `#challenge-list`; `#menu-btn` en `#overlay`.

- [ ] **Step 1:** `t2.js`:

```js
assert.strictEqual(g.run(`inMenu`), true);
g.key('Space');
assert.strictEqual(g.run(`typeof score === 'number' ? score : 0`), 0);
g.run(`startGame('classic')`);
assert.strictEqual(g.run(`mode.id`), 'classic');
for (let i = 0; i < 500; i++) assert.ok(g.run(`drawType(mode.extended)`) <= 7);
g.key('KeyP'); const x = g.run(`current.x`); g.key('ArrowLeft');
assert.strictEqual(g.run(`current.x`), x);
g.key('KeyP'); assert.strictEqual(g.run(`paused`), false);
g.run(`lastTime = 0; dropAccum = 0; var y0 = current.y; loop(60000)`);
assert.ok(g.run(`current.y - y0`) <= 1);
```

- [ ] **Step 2:** Ejecutar → FAIL (`inMenu is not defined`).
- [ ] **Step 3:** Implementar. Al cargar, `game.js` llama a `showMenu()` en vez de `init()`; `startGame` fija `mode` y llama a `init()`. Reiniciar repite modo y reto. `togglePause()` oculta el overlay al reanudar. Los botones hacen `blur()` al pulsarse. `draw()` y el tema funcionan también con el menú abierto. Actualizar `t1.js` para llamar a `startGame('classic')` antes.
- [ ] **Step 4:** Todas las pruebas → PASS.
- [ ] **Step 5:** Commit `feat: menú inicial con modos Clásico, Arcade y Desafío`.

### Task 3: Hold

**Files:** Modify `game.js`, `index.html`, `style.css`.

**Produces:** Globales `hold` (pieza o `null`), `holdUsed`; `holdPiece()`, `freshPiece(piece) -> piece` (mismo `type` y `power`, sin rotar, arriba), `drawPreview(context, piece, size)`; DOM `#hold-canvas` (120×120) sobre NEXT.

- [ ] **Step 1:** `t3.js`:

```js
g.run(`startGame('classic'); current = makePiece(1); queue[0] = makePiece(2)`);
g.key('KeyC');
assert.strictEqual(g.run(`hold.type`), 1);
assert.strictEqual(g.run(`current.type`), 2);
g.key('ShiftLeft');                       // bloqueado en este turno
assert.strictEqual(g.run(`current.type`), 2);
g.run(`hardDrop()`);
assert.strictEqual(g.run(`holdUsed`), false);
// no cabe: no se intercambia
g.run(`current = makePiece(2); hold = makePiece(1); board = createBoard(); board[1].fill(1); board[1][4] = 0; board[1][5] = 0; current.y = 0; holdPiece()`);
assert.strictEqual(g.run(`current.type`), 2);
assert.strictEqual(g.run(`holdUsed`), false);
```

- [ ] **Step 2:** → FAIL.
- [ ] **Step 3:** Con hold vacío, guardar y hacer `spawn()`. Con hold lleno, intercambiar solo si la recuperada no colisiona. Teclas `KeyC`, `ShiftLeft`, `ShiftRight`. El slot usa una clase atenuada si `holdUsed`.
- [ ] **Step 4:** PASS.
- [ ] **Step 5:** Commit `feat: hold con C o Shift`.

### Task 4: Piezas nuevas

**Files:** Modify `pieces.js`, `game.js`.

**Produces:** `T_TYPE = 3`, `PLUS_TYPE = 9`, `U_TYPE = 10`, `Y_TYPE = 11`, `SINGLE_TYPE = 12`, `GRAY = 13`; `COLORS` hasta el índice 13, todos distintos.

Formas: `+` `[[0,9,0],[9,9,9],[0,9,0]]`; `U` `[[10,0,10],[10,10,10],[0,0,0]]`; `Y` `[[0,11,0,0],[11,11,11,11],[0,0,0,0],[0,0,0,0]]`; `1×1` `[[12]]`.

`drawType(true)` con `r = Math.random()`: `r < 0.03` → `+`; `< 0.06` → `U`; `< 0.09` → `Y`; `< 0.14` → anillo; si no, 1–7. `drawType(false)` → 1–7.

- [ ] **Step 1:** `t4.js`:

```js
const at = r => g.run(`Math.random = () => ${r}; drawType(true)`);
assert.deepStrictEqual([at(0.01), at(0.04), at(0.07), at(0.10)], [9, 10, 11, 8]);
assert.ok(at(0.5) <= 7);
assert.ok(g.run(`drawType(false)`) <= 7);
g.run(`delete Math.random`);
const g2 = load();
g2.run(`startGame('arcade'); board = createBoard();
  for (let r = 16; r < 20; r++) { board[r].fill(1); board[r][0] = 0; }
  current = makePiece(1); current.shape = rotateCW(current.shape); current.x = -2; hardDrop()`);
assert.strictEqual(g2.run(`queue[0].type`), 12);   // la recompensa queda en NEXT
```

- [ ] **Step 2:** → FAIL.
- [ ] **Step 3:** En `lockPiece()`, si el modo es `extended` y se limpian 4 o más, `queue.splice(1, 0, makePiece(SINGLE_TYPE))` antes de `spawn()`.
- [ ] **Step 4:** PASS.
- [ ] **Step 5:** Commit `feat: pentominós y recompensa 1x1 en Arcade`.

### Task 5: Combos, efectos y sonido

**Files:** Modify `combos.js`, `game.js`, `index.html`, `style.css`.

**Produces:**
- `TSPIN_SCORES = [400, 800, 1200, 1600]`; globales `comboCount`, `b2bReady`, `muted`, `lastMoveRotated`.
- `resetCombo()`, `isTSpin() -> boolean` (antes de `merge()`), `scoreLock({cleared, tspin, isPower}) -> points` (suma a `score`; se llama antes de actualizar `level`).
- `showEffect(text)`, `beep(freq, ms)` (no hace nada si `muted` o no existe `AudioContext`), `toggleMute()`.
- DOM `#effects` sobre el tablero, `#mute-status`.

Algoritmo de `scoreLock`:

```
base = tspin ? TSPIN_SCORES[cleared] : LINE_SCORES[min(cleared, 4)]
si cleared > 0: comboCount++; difficult = tspin || cleared >= 4
                pts = base × (difficult && b2bReady ? 1.5 : 1) × comboCount × level
                b2bReady = difficult
                si el tablero queda vacío: pts += 2000 × level
si no:          si !isPower: comboCount = 0
                pts = base × level        (solo T-spin sin líneas da puntos)
```

- [ ] **Step 1:** `t5.js`:

```js
g.run(`startGame('classic')`);
const s = o => g.run(`scoreLock(${JSON.stringify(o)})`);
g.run(`board = createBoard(); board[19][0] = 1`);
assert.strictEqual(s({cleared: 4}), 800);
assert.strictEqual(s({cleared: 4}), 800 * 1.5 * 2);
assert.strictEqual(s({cleared: 0, isPower: true}), 0);
assert.strictEqual(s({cleared: 1}), 100 * 3);
assert.strictEqual(s({cleared: 0}), 0);
assert.strictEqual(s({cleared: 0, tspin: true}), 400);
g.run(`board = createBoard()`);
assert.strictEqual(s({cleared: 1}), 100 + 2000);
// T-spin
g.run(`board = createBoard(); board[17][3] = board[19][3] = board[19][5] = 1;
  current = makePiece(3); current.x = 3; current.y = 17; lastMoveRotated = true`);
assert.strictEqual(g.run(`isTSpin()`), true);
g.run(`lastMoveRotated = false`);
assert.strictEqual(g.run(`isTSpin()`), false);
```

- [ ] **Step 2:** → FAIL.
- [ ] **Step 3:** Implementar. `lastMoveRotated` es `true` tras una rotación con éxito y `false` tras mover, bajar, caer (distancia > 0), gravedad y `spawn()`. `resetCombo()` en `init()`. Textos: `COMBO x{n}` (n ≥ 2), `T-SPIN`, `B2B`, `PERFECT CLEAR`. `KeyM` silencia en cualquier momento.
- [ ] **Step 4:** PASS.
- [ ] **Step 5:** Commit `feat: combos, T-spin, B2B y Perfect Clear`.

### Task 6: Power-ups

**Files:** Create `powerups.js`; Modify `game.js`, `index.html`.

**Produces:**
- `POWERS = ['bomb','ray','gravity','freeze','tint']`, `POWER_ICONS`, `POWER_NAMES` (Bomba, Rayo, Gravedad, Congelar, Tinte).
- Globales `powerAccum`, `freezeMs`; `resetPowerups()`, `makePower(kind) -> piece` (1×1 con `power = kind`), `powerupsOnLines(n) -> piece[]` (una por cada 10 líneas), `activatePower(kind, x, y)`.

Efectos (el bloque especial no se escribe en `board`): `bomb` pone a 0 el 3×3 centrado; `ray` pone a 0 fila `y` y columna `x`, sin desplazar; `gravity` compacta cada columna hacia abajo; `freeze` `freezeMs = 5000`; `tint` borra el color de `board[y+1][x]`, o si `y === ROWS-1` el color más abundante (empate: índice menor).

- [ ] **Step 1:** `t6.js`:

```js
g.run(`startGame('arcade')`);
assert.strictEqual(g.run(`powerupsOnLines(9).length`), 0);
assert.strictEqual(g.run(`powerupsOnLines(1).length`), 1);
g.run(`board = createBoard(); for (let r = 17; r < 20; r++) board[r].fill(1, 0, 5); activatePower('bomb', 1, 18)`);
assert.strictEqual(g.run(`board[17][0] + board[19][2]`), 0);
assert.strictEqual(g.run(`board[18][3]`), 1);
g.run(`board = createBoard(); board[10][0] = 2; activatePower('gravity', 5, 5)`);
assert.strictEqual(g.run(`board[19][0]`), 2);
g.run(`board = createBoard(); board[19][0] = 3; board[19][1] = 4; board[18][0] = 3; activatePower('tint', 1, 18)`);
assert.strictEqual(g.run(`board[19][1]`), 0);
assert.strictEqual(g.run(`board[19][0]`), 3);
g.run(`activatePower('tint', 9, 19)`);
assert.strictEqual(g.run(`board[19][0] + board[18][0]`), 0);
g.run(`activatePower('freeze', 0, 0); var y0 = current.y; tick(4000)`);
assert.strictEqual(g.run(`current.y`), g.run(`y0`));
// gravedad que completa 5 filas: cuenta 5 líneas y puntúa como Tetris
g.run(`board = createBoard(); for (let c = 0; c < COLS; c++) for (let r = 10; r < 15; r++) board[r][c] = 1;
  score = 0; lines = 0; level = 1; resetCombo(); current = makePower('gravity'); current.y = 5; lockPiece()`);
assert.strictEqual(g.run(`lines`), 5);
assert.strictEqual(g.run(`score`), 800 + 2000);
```

- [ ] **Step 2:** → FAIL.
- [ ] **Step 3:** En `lockPiece()`: si `current.power`, `activatePower` en vez de `merge()`. Tras limpiar, insertar en `queue` en la posición 1 los power-ups y después la 1×1, con un solo `splice`. `tick()` no aplica gravedad mientras `freezeMs > 0`. El icono se dibuja sobre el bloque en tablero, NEXT y HOLD. Mostrar `POWER_NAMES[kind]` con `showEffect`.
- [ ] **Step 4:** PASS.
- [ ] **Step 5:** Commit `feat: power-ups en Arcade`.

### Task 7: Habilidades

**Files:** Create `abilities.js`; Modify `game.js`, `index.html`, `style.css`.

**Produces:**
- `ENERGY_MAX = 8`; globales `energy`, `previewLeft`, `slowMs`, `undoSnapshot`.
- `resetAbilities()`, `abilitiesOnLines(n)`, `abilitiesOnLock()` (descuenta `previewLeft`), `abilitiesTick(dt)`, `saveUndo()` (al empezar `lockPiece()`), `useAbility(n) -> boolean`.
- DOM `#ability-section` (barra y lista 1–4), `#queue-canvas` (cinco piezas, celdas de 15 px).

- [ ] **Step 1:** `t7.js`:

```js
g.run(`startGame('arcade')`);
assert.strictEqual(g.run(`useAbility(1)`), false);
g.run(`abilitiesOnLines(20)`); assert.strictEqual(g.run(`energy`), 8);
assert.strictEqual(g.run(`useAbility(4)`), false);           // nada que deshacer
assert.strictEqual(g.run(`energy`), 8);
g.run(`current = makePiece(2); var q = queue.map(p => p.type).join(); hardDrop(); energy = 8`);
assert.strictEqual(g.run(`useAbility(4)`), true);
assert.strictEqual(g.run(`board.flat().some(Boolean)`), false);
assert.strictEqual(g.run(`current.type`), 2);
assert.strictEqual(g.run(`score`), 0);
assert.strictEqual(g.run(`queue.map(p => p.type).join() === q`), true);
g.run(`energy = 8; current = makePower('bomb')`);
assert.strictEqual(g.run(`useAbility(2)`), false);
g.run(`current = makePiece(1)`);
g.key('Digit3'); assert.strictEqual(g.run(`slowMs`), 10000);
g.run(`energy = 8`); g.key('Numpad1'); assert.strictEqual(g.run(`previewLeft`), 10);
g.run(`energy = 8`); g.key('KeyP'); g.key('Digit3');
assert.strictEqual(g.run(`energy`), 8);
```

- [ ] **Step 2:** → FAIL.
- [ ] **Step 3:** Implementar según el spec. El snapshot copia tablero, `score`, `lines`, `level`, `comboCount`, `b2bReady`, `queue`, `hold`, `holdUsed`, `powerAccum` y `freshPiece(current)`; se anula al usarlo. El `score` guardado no incluye los puntos de caída de esa pieza: `hardDrop()` llama a `lockPiece(dropPoints)` y el snapshot los resta. Intercambiar no gasta nada si la pieza sorteada colisiona. `tick()` duplica el intervalo mientras `slowMs > 0`. Solo actúa si `mode.abilities`.
- [ ] **Step 4:** PASS.
- [ ] **Step 5:** Commit `feat: habilidades cargables`.

### Task 8: Retos

**Files:** Create `challenges.js`; Modify `game.js`, `modes.js`, `index.html`, `style.css`.

**Produces:**
- `CHALLENGES`: `timed` (40 líneas, 120000 ms), `garbage` (fila cada 10000 ms, aguantar 120000 ms), `blocks` (6 filas fijas `GRAY`, ganar sin ninguna), `invisible` (10 líneas), `reverse` (20 líneas, nivel mínimo 7).
- Globales `challenge` (objeto o `null`), `elapsedMs`, `riseAccum`; `setupChallenge(id)`, `challengeTick(dt)`, `checkGoal()` (tras cada asentado), `addGarbageRow()`.
- DOM `#challenge-section`: objetivo, progreso, tiempo.

- [ ] **Step 1:** `t8.js`:

```js
const start = id => { const h = load(); h.run(`startGame('challenge', '${id}')`); return h; };
let h = start('timed'); h.run(`challengeTick(120000)`); assert.strictEqual(h.run(`gameOver`), true);
h = start('timed'); h.run(`lines = 40; checkGoal()`);
assert.strictEqual(h.run(`document.getElementById('overlay-title').textContent`), 'RETO SUPERADO');
h = start('garbage'); h.run(`challengeTick(10000)`);
assert.strictEqual(h.run(`board[19].filter(v => v === GRAY).length`), 9);
// pieza empujada fuera del tablero
h = start('garbage');
h.run(`board = createBoard(); board[2].fill(1, 0, 9); current = makePiece(2); current.y = 0; addGarbageRow(); hardDrop()`);
assert.strictEqual(h.run(`gameOver`), true);
h = start('blocks'); assert.strictEqual(h.run(`board[19].includes(GRAY)`), true);
h.run(`board = createBoard(); checkGoal()`); assert.strictEqual(h.run(`gameOver`), true);
h = start('reverse'); assert.strictEqual(h.run(`dropInterval`), 460);
h.run(`current = makePiece(3); tryRotate()`);
assert.strictEqual(h.run(`current.shape.join()`), h.run(`rotateCCW(PIECES[3]).join()`));
// sin restos al cambiar de modo
h = load();
h.run(`startGame('arcade'); hold = makePiece(1); energy = 8; freezeMs = 5000; comboCount = 3; powerAccum = 9;
  queue.splice(1, 0, makePower('bomb')); startGame('classic')`);
assert.strictEqual(h.run(`[hold, energy, freezeMs, comboCount, powerAccum, challenge].join()`), ',0,0,0,0,');
assert.strictEqual(h.run(`queue.some(p => p.power)`), false);
```

- [ ] **Step 2:** → FAIL.
- [ ] **Step 3:** Implementar según el spec. `addGarbageRow()`: si la fila 0 está ocupada, `endGame()`; si no, desplazar y, si la pieza colisiona, subirla. `merge()` omite celdas con `y < 0` y en ese caso termina la partida. `invisible` no dibuja tablero ni fantasma hasta `gameOver`. `reverse` usa `rotateCCW`. El nivel mínimo se aplica a la velocidad, no al multiplicador de puntos. `init()` reinicia todo el estado de los módulos.
- [ ] **Step 4:** PASS.
- [ ] **Step 5:** Commit `feat: modo Desafío con cinco retos`.

### Task 9: Documentación y prueba en navegador

**Files:** Modify `README.md`, `CLAUDE.md`, `index.html`, `modes.js`, `tetris-sugerencias.md` (sin cambios; solo se commitea).

- [ ] **Step 1:** La lista de controles muestra solo los del modo activo. README y CLAUDE.md describen modos, controles, scripts, orden de carga e índices de color 1–13.
- [ ] **Step 2:** Jugar en el navegador cada modo y los cinco retos, en ambos temas; consola sin errores. Ajustar el diseño del panel si no cabe junto al tablero a 600 px de alto.
- [ ] **Step 3:** Todas las pruebas y `node --check` → PASS.
- [ ] **Step 4:** Commit `docs: documentar modos y mejoras`.
