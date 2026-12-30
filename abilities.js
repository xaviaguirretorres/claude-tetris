'use strict';

// Barra de energía y habilidades cargables
const ENERGY_MAX = 8;
const PREVIEW_PIECES = 10;
const SLOW_MS = 10000;

let energy = 0;
let previewLeft = 0;
let slowMs = 0;
let undoSnapshot = null;

function resetAbilities() {
  energy = 0;
  previewLeft = 0;
  slowMs = 0;
  undoSnapshot = null;
}

function abilitiesOnLines(n) {
  energy = Math.min(ENERGY_MAX, energy + n);
}

function abilitiesOnLock() {
  if (previewLeft > 0) previewLeft--;
}

function abilitiesTick(dt) {
  if (slowMs > 0) slowMs -= dt;
}

const clonePiece = piece => piece && { ...piece, shape: piece.shape.map(row => [...row]) };

// Estado justo antes de fijar la pieza; los puntos de su caída no se conservan
function saveUndo(dropPoints) {
  undoSnapshot = {
    board: board.map(row => [...row]),
    score: score - dropPoints,
    lines, level, comboCount, b2bReady, holdUsed, powerAccum,
    queue: queue.map(clonePiece),
    hold: clonePiece(hold),
    piece: freshPiece(current),
  };
}

function restoreUndo() {
  const s = undoSnapshot;
  if (!s) return false;
  ({ board, score, lines, level, comboCount, b2bReady, holdUsed, powerAccum, queue, hold } = s);
  current = s.piece;
  undoSnapshot = null;
  dropInterval = levelSpeed(level);
  dropAccum = 0;
  lastMoveRotated = false;
  drawHold();
  return true;
}

function swapPiece() {
  if (current.power || current.type === SINGLE_TYPE) return false;
  const piece = makePiece(drawType(mode.extended));
  if (collide(piece.shape, piece.x, piece.y)) return false;
  current = piece;
  lastMoveRotated = false;
  return true;
}

// Devuelve true si la habilidad se aplicó y la barra se gastó
function useAbility(n) {
  if (!mode.abilities || energy < ENERGY_MAX) return false;
  if (n === 1) previewLeft = PREVIEW_PIECES;
  else if (n === 2) { if (!swapPiece()) return false; }
  else if (n === 3) slowMs = SLOW_MS;
  else if (n === 4) { if (!restoreUndo()) return false; }
  else return false;
  energy = 0;
  drawNext();
  updateHUD();
  return true;
}

function updateAbilityPanel() {
  energyFillEl.style.width = `${(energy / ENERGY_MAX) * 100}%`;
  abilitySection.classList.toggle('ready', energy >= ENERGY_MAX);
}

// Las cinco siguientes, solo mientras dura «Ver 5»
function drawQueue() {
  queueCtx.clearRect(0, 0, queueCanvas.width, queueCanvas.height);
  queueCanvas.classList.toggle('hidden', previewLeft <= 0);
  if (previewLeft <= 0) return;
  queue.slice(0, 5).forEach((piece, i) => {
    queueCtx.save();
    queueCtx.translate(0, i * 60);
    drawPreview(queueCtx, piece, 15);
    queueCtx.restore();
  });
}
