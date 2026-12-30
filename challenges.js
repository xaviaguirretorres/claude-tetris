'use strict';

// Retos del modo Desafío
const CHALLENGES = [
  { id: 'timed',     name: 'Contrarreloj',     goal: '40 líneas en 2 minutos', goalLines: 40, timeMs: 120000 },
  { id: 'garbage',   name: 'Basura',           goal: 'Aguanta 2 minutos', surviveMs: 120000, riseMs: 10000 },
  { id: 'blocks',    name: 'Bloques fijos',    goal: 'Limpia todos los bloques grises' },
  { id: 'invisible', name: 'Invisibles',       goal: '10 líneas sin ver el tablero', goalLines: 10 },
  { id: 'reverse',   name: 'Rotación inversa', goal: '20 líneas girando al revés', goalLines: 20, minLevel: 7 },
];

// Filas inferiores del reto «Bloques fijos»
const BLOCKS_PATTERN = [
  '...#..#...',
  '..##..##..',
  '#.######.#',
  '##.####.##',
  '###.##.###',
  '####..####',
];

let challenge = null;
let elapsedMs = 0;
let riseAccum = 0;

function setupChallenge(id) {
  challenge = CHALLENGES.find(c => c.id === id) || null;
  elapsedMs = 0;
  riseAccum = 0;
  if (challenge?.id === 'blocks') {
    BLOCKS_PATTERN.forEach((row, i) => {
      board[ROWS - BLOCKS_PATTERN.length + i] = [...row].map(cell => (cell === '#' ? GRAY : 0));
    });
  }
}

// Velocidad del nivel actual, con el mínimo que imponga el reto
function currentSpeed() {
  return levelSpeed(Math.max(level, challenge?.minLevel || 1));
}

function challengeTick(dt) {
  if (!challenge) return;
  elapsedMs += dt;
  if (challenge.surviveMs && elapsedMs >= challenge.surviveMs) {
    endGame(true);
    return;
  }
  if (challenge.timeMs && elapsedMs >= challenge.timeMs) {
    endGame(false);
    return;
  }
  if (challenge.riseMs) {
    riseAccum += dt;
    while (riseAccum >= challenge.riseMs && !gameOver) {
      riseAccum -= challenge.riseMs;
      addGarbageRow();
    }
  }
  updateChallengePanel();
}

function isGoalMet() {
  if (!challenge) return false;
  if (challenge.goalLines) return lines >= challenge.goalLines;
  if (challenge.id === 'blocks') return !board.some(row => row.includes(GRAY));
  return false;
}

// Se llama tras cada asentado; devuelve true si el reto se ha superado
function checkGoal() {
  if (!isGoalMet()) return false;
  current = null;
  updateChallengePanel();
  endGame(true);
  return true;
}

function addGarbageRow() {
  if (board[0].some(Boolean)) {
    endGame();
    return;
  }
  const row = new Array(COLS).fill(GRAY);
  row[Math.floor(Math.random() * COLS)] = 0;
  board.shift();
  board.push(row);
  if (collide(current.shape, current.x, current.y)) current.y--;
}

function formatTime(ms) {
  const s = Math.max(0, Math.ceil(ms / 1000));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

function updateChallengePanel() {
  if (!challenge) return;
  challengeGoalEl.textContent = `${challenge.name}: ${challenge.goal}`;
  if (challenge.goalLines) {
    challengeProgressEl.textContent = `Líneas: ${Math.min(lines, challenge.goalLines)}/${challenge.goalLines}`;
  } else if (challenge.id === 'blocks') {
    const left = board.flat().filter(v => v === GRAY).length;
    challengeProgressEl.textContent = `Quedan: ${left}`;
  } else {
    challengeProgressEl.textContent = '';
  }
  const limit = challenge.timeMs || challenge.surviveMs;
  challengeTimeEl.textContent = limit ? formatTime(limit - elapsedMs) : formatTime(elapsedMs);
}
