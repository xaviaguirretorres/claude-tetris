'use strict';

// Puntuación, combos, textos animados y sonido
const LINE_SCORES = [0, 100, 300, 500, 800];
const TSPIN_SCORES = [400, 800, 1200, 1600];
const PERFECT_CLEAR_SCORE = 2000;

let comboCount = 0;
let b2bReady = false;
let lastMoveRotated = false;
let muted = false;
let audioCtx = null;

function resetCombo() {
  comboCount = 0;
  b2bReady = false;
  lastMoveRotated = false;
}

// Se consulta antes de fijar la pieza en el tablero
function isTSpin() {
  if (current.type !== T_TYPE || !lastMoveRotated) return false;
  const corners = [[0, 0], [2, 0], [0, 2], [2, 2]].filter(([dx, dy]) => {
    const x = current.x + dx;
    const y = current.y + dy;
    return x < 0 || x >= COLS || y >= ROWS || (y >= 0 && board[y][x]);
  });
  return corners.length >= 3;
}

// Suma los puntos de una colocación (con las filas ya borradas) y los devuelve
function scoreLock({ cleared, tspin = false, isPower = false }) {
  const base = tspin ? TSPIN_SCORES[Math.min(cleared, 3)] : LINE_SCORES[Math.min(cleared, 4)];
  const labels = [];
  let points;

  if (cleared > 0) {
    comboCount++;
    const difficult = tspin || cleared >= 4;
    const b2b = difficult && b2bReady;
    points = base * (b2b ? 1.5 : 1) * comboCount * level;
    b2bReady = difficult;
    if (tspin) labels.push('T-SPIN');
    if (b2b) labels.push('B2B');
    if (comboCount >= 2) labels.push(`COMBO x${comboCount}`);
    if (board.every(row => row.every(v => !v))) {
      points += PERFECT_CLEAR_SCORE * level;
      labels.push('PERFECT CLEAR');
    }
  } else {
    if (!isPower) comboCount = 0;
    points = base * level; // sin líneas solo puntúa el T-spin
    if (tspin) labels.push('T-SPIN');
  }

  score += points;
  for (const label of labels) showEffect(label);
  if (labels.length) beep(440 + 80 * comboCount, 120);
  else if (cleared) beep(440, 80);
  return points;
}

function showEffect(text) {
  const el = document.createElement('div');
  el.className = 'effect';
  el.textContent = text;
  effectsEl.appendChild(el);
  setTimeout(() => el.remove(), 1200);
}

function beep(freq, ms) {
  if (muted || typeof AudioContext === 'undefined') return;
  audioCtx ||= new AudioContext();
  const osc = audioCtx.createOscillator();
  const gain = audioCtx.createGain();
  osc.type = 'square';
  osc.frequency.value = freq;
  gain.gain.setValueAtTime(0.05, audioCtx.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + ms / 1000);
  osc.connect(gain).connect(audioCtx.destination);
  osc.start();
  osc.stop(audioCtx.currentTime + ms / 1000);
}

function toggleMute() {
  muted = !muted;
  muteStatusEl.textContent = muted ? 'Sonido: silenciado' : 'Sonido: activado';
}
