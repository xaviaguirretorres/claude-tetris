'use strict';

const QUEUE_SIZE = 5;

const canvas = document.getElementById('board');
const ctx = canvas.getContext('2d');
const nextCanvas = document.getElementById('next-canvas');
const nextCtx = nextCanvas.getContext('2d');
const scoreEl = document.getElementById('score');
const linesEl = document.getElementById('lines');
const levelEl = document.getElementById('level');
const overlay = document.getElementById('overlay');
const overlayTitle = document.getElementById('overlay-title');
const overlayScore = document.getElementById('overlay-score');
const restartBtn = document.getElementById('restart-btn');
const themeBtn = document.getElementById('theme-toggle');
const menuEl = document.getElementById('menu');
const menuBtn = document.getElementById('menu-btn');
const challengeSection = document.getElementById('challenge-section');
const challengeGoalEl = document.getElementById('challenge-goal');
const challengeProgressEl = document.getElementById('challenge-progress');
const challengeTimeEl = document.getElementById('challenge-time');
const modeListEl = document.getElementById('mode-list');
const challengeListEl = document.getElementById('challenge-list');
const challengeBtn = document.getElementById('challenge-btn');
const backBtn = document.getElementById('back-btn');
const energyFillEl = document.getElementById('energy-fill');
const abilityHelpEl = document.getElementById('ability-help');
const abilitySection = document.getElementById('ability-section');
const queueCanvas = document.getElementById('queue-canvas');
const queueCtx = queueCanvas.getContext('2d');
const effectsEl = document.getElementById('effects');
const muteStatusEl = document.getElementById('mute-status');
const holdCanvas = document.getElementById('hold-canvas');
const holdCtx = holdCanvas.getContext('2d');

let board, current, queue, hold, holdUsed, score, lines, level, paused, gameOver, lastTime, dropAccum, dropInterval, animId;

function createBoard() {
  return Array.from({ length: ROWS }, () => new Array(COLS).fill(0));
}

function collide(shape, ox, oy) {
  for (let r = 0; r < shape.length; r++) {
    for (let c = 0; c < shape[r].length; c++) {
      if (!shape[r][c]) continue;
      const nx = ox + c;
      const ny = oy + r;
      if (nx < 0 || nx >= COLS || ny >= ROWS) return true;
      if (ny >= 0 && board[ny][nx]) return true;
    }
  }
  return false;
}

function tryRotate() {
  const rotate = challenge?.id === 'reverse' ? rotateCCW : rotateCW;
  const rotated = rotate(current.shape);
  const kicks = [0, -1, 1, -2, 2];
  for (const kick of kicks) {
    if (!collide(rotated, current.x + kick, current.y)) {
      current.shape = rotated;
      current.x += kick;
      lastMoveRotated = true;
      return;
    }
  }
}

// Fija la pieza; devuelve false si alguna celda queda por encima del tablero
function merge() {
  let inside = true;
  for (let r = 0; r < current.shape.length; r++)
    for (let c = 0; c < current.shape[r].length; c++)
      if (current.shape[r][c]) {
        if (current.y + r < 0) inside = false;
        else board[current.y + r][current.x + c] = current.shape[r][c];
      }
  return inside;
}

function levelSpeed(lvl) {
  return Math.max(100, 1000 - (lvl - 1) * 90);
}

// Borra las filas completas y devuelve cuántas eran
function clearLines() {
  let cleared = 0;
  for (let r = ROWS - 1; r >= 0; r--) {
    if (board[r].every(v => v !== 0)) {
      board.splice(r, 1);
      board.unshift(new Array(COLS).fill(0));
      cleared++;
      r++;
    }
  }
  return cleared;
}

function ghostY() {
  let gy = current.y;
  while (!collide(current.shape, current.x, gy + 1)) gy++;
  return gy;
}

function hardDrop() {
  const gy = ghostY();
  const dropPoints = (gy - current.y) * 2;
  score += dropPoints;
  if (gy > current.y) lastMoveRotated = false;
  current.y = gy;
  lockPiece(dropPoints);
}

function softDrop() {
  if (!collide(current.shape, current.x, current.y + 1)) {
    current.y++;
    lastMoveRotated = false;
    score += 1;
    updateHUD();
  } else {
    lockPiece();
  }
}

function lockPiece(dropPoints = 0) {
  if (mode.abilities) saveUndo(dropPoints);
  const power = current.power;
  const tspin = !power && isTSpin();
  if (power) activatePower(power, current.x, current.y);
  else if (!merge()) {
    endGame();
    return;
  }
  holdUsed = false;
  const cleared = clearLines();
  scoreLock({ cleared, tspin, isPower: !!power });
  if (cleared) {
    lines += cleared;
    level = Math.floor(lines / 10) + 1;
    dropInterval = currentSpeed();
  }
  if (mode.abilities) {
    abilitiesOnLock();
    abilitiesOnLines(cleared);
  }
  updateHUD();
  // Los premios entran en NEXT, detrás de la pieza que sale ahora: power-ups y luego 1×1
  const rewards = mode.powerups ? powerupsOnLines(cleared) : [];
  if (mode.extended && cleared >= 4) rewards.push(makePiece(SINGLE_TYPE));
  if (rewards.length) queue.splice(1, 0, ...rewards);
  if (checkGoal()) return;
  spawn();
  drawHold();
}

// Copia de una pieza tal y como aparece arriba, sin rotar
function freshPiece(piece) {
  return { ...makePiece(piece.type), power: piece.power };
}

function holdPiece() {
  if (holdUsed) return;
  if (hold) {
    const incoming = freshPiece(hold);
    if (collide(incoming.shape, incoming.x, incoming.y)) return;
    hold = freshPiece(current);
    current = incoming;
    lastMoveRotated = false;
  } else {
    // Si la siguiente no cabe arriba, no se guarda nada
    if (collide(queue[0].shape, queue[0].x, queue[0].y)) return;
    hold = freshPiece(current);
    spawn();
  }
  holdUsed = true;
  dropAccum = 0;
  drawHold();
}

function fillQueue() {
  while (queue.length < QUEUE_SIZE) queue.push(makePiece(drawType(mode.extended)));
}

function spawn() {
  current = queue.shift();
  lastMoveRotated = false;
  fillQueue();
  if (collide(current.shape, current.x, current.y)) {
    endGame();
  }
  drawNext();
}

function updateHUD() {
  scoreEl.textContent = score.toLocaleString();
  linesEl.textContent = lines;
  levelEl.textContent = level;
  updateAbilityPanel();
  updateChallengePanel();
}

function drawBlock(context, x, y, colorIndex, size, alpha) {
  if (!colorIndex) return;
  const color = COLORS[colorIndex];
  context.globalAlpha = alpha ?? 1;
  context.fillStyle = color;
  context.fillRect(x * size + 1, y * size + 1, size - 2, size - 2);
  // highlight
  context.fillStyle = 'rgba(255,255,255,0.12)';
  context.fillRect(x * size + 1, y * size + 1, size - 2, 4);
  context.globalAlpha = 1;
}

function drawGrid() {
  ctx.strokeStyle = getComputedStyle(document.documentElement).getPropertyValue('--grid').trim();
  ctx.lineWidth = 0.5;
  for (let c = 1; c < COLS; c++) {
    ctx.beginPath();
    ctx.moveTo(c * BLOCK, 0);
    ctx.lineTo(c * BLOCK, ROWS * BLOCK);
    ctx.stroke();
  }
  for (let r = 1; r < ROWS; r++) {
    ctx.beginPath();
    ctx.moveTo(0, r * BLOCK);
    ctx.lineTo(COLS * BLOCK, r * BLOCK);
    ctx.stroke();
  }
}

function draw() {
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  drawGrid();

  // En «Invisibles» el tablero solo se ve al terminar
  const hidden = challenge?.id === 'invisible' && !gameOver;

  // board
  if (!hidden)
    for (let r = 0; r < ROWS; r++)
      for (let c = 0; c < COLS; c++)
        drawBlock(ctx, c, r, board[r][c], BLOCK);
  if (!current) return;

  // ghost
  const gy = ghostY();
  for (let r = 0; r < current.shape.length; r++)
    for (let c = 0; c < current.shape[r].length; c++)
      if (current.shape[r][c] && !hidden)
        drawBlock(ctx, current.x + c, gy + r, current.shape[r][c], BLOCK, 0.2);

  // current piece
  for (let r = 0; r < current.shape.length; r++)
    for (let c = 0; c < current.shape[r].length; c++)
      drawBlock(ctx, current.x + c, current.y + r, current.shape[r][c], BLOCK);
  if (current.power) drawPowerIcon(ctx, current.x, current.y, current.power, BLOCK);
}

// Pieza centrada en una rejilla de 4×4 celdas
function drawPreview(context, piece, size) {
  context.clearRect(0, 0, 4 * size, 4 * size);
  if (!piece) return;
  const shape = piece.shape;
  const offX = Math.floor((4 - shape[0].length) / 2);
  const offY = Math.floor((4 - shape.length) / 2);
  for (let r = 0; r < shape.length; r++)
    for (let c = 0; c < shape[r].length; c++)
      drawBlock(context, offX + c, offY + r, shape[r][c], size);
  if (piece.power) drawPowerIcon(context, offX, offY, piece.power, size);
}

function drawNext() {
  drawPreview(nextCtx, queue[0], 30);
  drawQueue();
}

function drawHold() {
  drawPreview(holdCtx, hold, 30);
  holdCanvas.classList.toggle('locked', !!holdUsed);
}

function endGame(won = false) {
  gameOver = true;
  cancelAnimationFrame(animId);
  overlayTitle.textContent = won ? 'RETO SUPERADO' : 'GAME OVER';
  overlayScore.textContent = `Puntuación: ${score.toLocaleString()}`;
  overlay.classList.remove('hidden');
  draw();
}

function togglePause() {
  if (gameOver) return;
  paused = !paused;
  if (!paused) {
    overlay.classList.add('hidden');
    lastTime = performance.now();
    loop(lastTime);
  } else {
    cancelAnimationFrame(animId);
    overlayTitle.textContent = 'PAUSA';
    overlayScore.textContent = '';
    overlay.classList.remove('hidden');
  }
}

// Avanza el tiempo de juego dt milisegundos
function tick(dt) {
  const interval = slowMs > 0 ? dropInterval * 2 : dropInterval;
  abilitiesTick(dt);
  challengeTick(dt);
  if (gameOver) return;
  if (freezeMs > 0) {
    freezeMs -= dt;
    return;
  }
  dropAccum += dt;
  if (dropAccum >= interval) {
    dropAccum = 0;
    if (!collide(current.shape, current.x, current.y + 1)) {
      current.y++;
      lastMoveRotated = false;
    } else {
      lockPiece();
    }
  }
}

function loop(ts) {
  // Tope de 1 s: volver a una pestaña oculta no consume el tiempo de golpe
  const dt = Math.min(ts - lastTime, 1000);
  lastTime = ts;
  tick(dt);
  draw();
  if (!gameOver) animId = requestAnimationFrame(loop);
}

function init() {
  board = createBoard();
  score = 0;
  lines = 0;
  level = 1;
  paused = false;
  gameOver = false;
  dropAccum = 0;
  lastTime = performance.now();
  resetCombo();
  resetPowerups();
  resetAbilities();
  setupChallenge(challengeId);
  dropInterval = currentSpeed();
  effectsEl.innerHTML = '';
  hold = null;
  holdUsed = false;
  queue = [];
  fillQueue();
  spawn();
  drawHold();
  updateHUD();
  overlay.classList.add('hidden');
  cancelAnimationFrame(animId);
  animId = requestAnimationFrame(loop);
}

// Teclas que actúan una sola vez por pulsación, sin repetición automática
const SINGLE_PRESS = /^(Key[PMC]|Shift(Left|Right)|(Digit|Numpad)[1-4])$/;

document.addEventListener('keydown', e => {
  if (e.repeat && SINGLE_PRESS.test(e.code)) return;
  if (e.code === 'KeyM') { toggleMute(); return; }
  if (inMenu) return;
  if (e.code === 'KeyP') { togglePause(); return; }
  if (paused || gameOver) return;
  if (e.code.startsWith('Arrow')) e.preventDefault(); // que la página no se desplace
  switch (e.code) {
    case 'ArrowLeft':
      if (!collide(current.shape, current.x - 1, current.y)) {
        current.x--;
        lastMoveRotated = false;
      }
      break;
    case 'ArrowRight':
      if (!collide(current.shape, current.x + 1, current.y)) {
        current.x++;
        lastMoveRotated = false;
      }
      break;
    case 'ArrowDown':
      softDrop();
      break;
    case 'ArrowUp':
    case 'KeyX':
      tryRotate();
      break;
    case 'KeyC':
    case 'ShiftLeft':
    case 'ShiftRight':
      holdPiece();
      break;
    case 'Digit1':
    case 'Digit2':
    case 'Digit3':
    case 'Digit4':
    case 'Numpad1':
    case 'Numpad2':
    case 'Numpad3':
    case 'Numpad4':
      useAbility(Number(e.code.slice(-1)));
      break;
    case 'Space':
      e.preventDefault();
      hardDrop();
      break;
  }
  updateHUD();
});

restartBtn.addEventListener('click', () => {
  restartBtn.blur();
  startGame(mode.id, challengeId);
});

menuBtn.addEventListener('click', () => {
  menuBtn.blur();
  showMenu();
});

challengeBtn.addEventListener('click', () => {
  challengeBtn.blur();
  modeListEl.classList.add('hidden');
  challengeListEl.classList.remove('hidden');
});

backBtn.addEventListener('click', () => {
  backBtn.blur();
  showMenu();
});

for (const btn of document.querySelectorAll('[data-challenge]')) {
  btn.addEventListener('click', () => {
    btn.blur();
    startGame('challenge', btn.dataset.challenge);
  });
}

for (const btn of document.querySelectorAll('[data-mode]')) {
  btn.addEventListener('click', () => {
    btn.blur();
    startGame(btn.dataset.mode);
  });
}

themeBtn.addEventListener('click', () => {
  const light = document.documentElement.dataset.theme !== 'light';
  document.documentElement.dataset.theme = light ? 'light' : 'dark';
  themeBtn.textContent = light ? 'Tema: claro' : 'Tema: oscuro';
  themeBtn.setAttribute('aria-pressed', String(light));
  themeBtn.setAttribute('aria-label', light ? 'Cambiar a tema oscuro' : 'Cambiar a tema claro');
  themeBtn.blur(); // evita que Space active el toggle además de la caída
  draw();          // repinta la rejilla también en pausa o GAME OVER
});

// Arranque: tablero vacío detrás del menú
board = createBoard();
showMenu();
