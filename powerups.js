'use strict';

// Bloques especiales y sus efectos
const POWERS = ['bomb', 'ray', 'gravity', 'freeze', 'tint'];
const POWER_ICONS = { bomb: '💣', ray: '⚡', gravity: '⬇', freeze: '❄', tint: '🎨' };
const POWER_NAMES = { bomb: 'Bomba', ray: 'Rayo', gravity: 'Gravedad', freeze: 'Congelar', tint: 'Tinte' };
const LINES_PER_POWER = 10;
const FREEZE_MS = 5000;

let powerAccum = 0;
let freezeMs = 0;

function resetPowerups() {
  powerAccum = 0;
  freezeMs = 0;
}

function makePower(kind) {
  return { ...makePiece(SINGLE_TYPE), power: kind };
}

// Un power-up al azar por cada 10 líneas acumuladas
function powerupsOnLines(n) {
  const earned = [];
  powerAccum += n;
  while (powerAccum >= LINES_PER_POWER) {
    powerAccum -= LINES_PER_POWER;
    earned.push(makePower(POWERS[Math.floor(Math.random() * POWERS.length)]));
  }
  return earned;
}

// El bloque especial aterriza en (x, y) y no se escribe en el tablero
function activatePower(kind, x, y) {
  if (kind === 'bomb') {
    for (let r = y - 1; r <= y + 1; r++)
      for (let c = x - 1; c <= x + 1; c++)
        if (r >= 0 && r < ROWS && c >= 0 && c < COLS) board[r][c] = 0;
  } else if (kind === 'ray') {
    for (let c = 0; c < COLS; c++) if (y >= 0) board[y][c] = 0;
    for (let r = 0; r < ROWS; r++) board[r][x] = 0;
  } else if (kind === 'gravity') {
    for (let c = 0; c < COLS; c++) {
      const stack = board.map(row => row[c]).filter(Boolean);
      for (let r = ROWS - 1; r >= 0; r--) board[r][c] = stack.pop() || 0;
    }
  } else if (kind === 'freeze') {
    freezeMs = FREEZE_MS;
  } else if (kind === 'tint') {
    const color = y + 1 < ROWS ? board[y + 1][x] : mostCommonColor();
    if (color)
      for (const row of board)
        for (let c = 0; c < COLS; c++)
          if (row[c] === color) row[c] = 0;
  }
  showEffect(POWER_NAMES[kind]);
}

// En empate gana el índice de color menor
function mostCommonColor() {
  const counts = new Array(COLORS.length).fill(0);
  for (const row of board)
    for (const v of row)
      if (v) counts[v]++;
  const max = Math.max(...counts);
  return max ? counts.indexOf(max) : 0;
}

function drawPowerIcon(context, x, y, kind, size) {
  context.font = `${Math.floor(size * 0.65)}px system-ui, sans-serif`;
  context.textAlign = 'center';
  context.textBaseline = 'middle';
  context.fillStyle = '#111';
  context.fillText(POWER_ICONS[kind], (x + 0.5) * size, (y + 0.5) * size + 1);
}
