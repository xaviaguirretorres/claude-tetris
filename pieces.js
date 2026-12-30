'use strict';

// Tablero, colores, formas y sorteo de piezas
const COLS = 10;
const ROWS = 20;
const BLOCK = 30;

const COLORS = [
  null,
  '#4dd0e1', // I - cyan
  '#ffd54f', // O - yellow
  '#ba68c8', // T - purple
  '#81c784', // S - green
  '#e57373', // Z - red
  '#90caf9', // J - azul pálido
  '#ffb74d', // L - orange
  '#5c6bc0', // anillo 3×3 - índigo
  '#f06292', // + - rosa
  '#4db6ac', // U - verde azulado
  '#dce775', // Y - lima
  '#ffd700', // 1×1 de recompensa - dorado
  '#8d8d99', // gris (basura y bloques fijos)
];

const PIECES = [
  null,
  [[0,0,0,0],[1,1,1,1],[0,0,0,0],[0,0,0,0]], // I
  [[2,2],[2,2]],                               // O
  [[0,3,0],[3,3,3],[0,0,0]],                  // T
  [[0,4,4],[4,4,0],[0,0,0]],                  // S
  [[5,5,0],[0,5,5],[0,0,0]],                  // Z
  [[6,0,0],[6,6,6],[0,0,0]],                  // J
  [[0,0,7],[7,7,7],[0,0,0]],                  // L
  [[8,8,8],[8,0,8],[8,8,8]],                  // anillo (pieza reto)
  [[0,9,0],[9,9,9],[0,9,0]],                  // +
  [[10,0,10],[10,10,10],[0,0,0]],             // U
  [[0,11,0,0],[11,11,11,11],[0,0,0,0],[0,0,0,0]], // Y
  [[12]],                                     // 1×1
];

const T_TYPE = 3;
const RING_TYPE = 8;
const PLUS_TYPE = 9;
const U_TYPE = 10;
const Y_TYPE = 11;
const SINGLE_TYPE = 12;
const GRAY = 13;

// Probabilidades de las piezas especiales (solo en los modos extendidos)
const SPECIAL_CHANCES = [
  [PLUS_TYPE, 0.03],
  [U_TYPE, 0.03],
  [Y_TYPE, 0.03],
  [RING_TYPE, 0.05],
];

function makePiece(type) {
  const shape = PIECES[type].map(row => [...row]);
  return { type, shape, x: Math.floor(COLS / 2) - Math.floor(shape[0].length / 2), y: 0, power: null };
}

function drawType(extended) {
  if (extended) {
    let r = Math.random();
    for (const [type, chance] of SPECIAL_CHANCES) {
      if (r < chance) return type;
      r -= chance;
    }
  }
  return Math.floor(Math.random() * 7) + 1;
}

function rotateCW(shape) {
  const rows = shape.length, cols = shape[0].length;
  const result = Array.from({ length: cols }, () => new Array(rows).fill(0));
  for (let r = 0; r < rows; r++)
    for (let c = 0; c < cols; c++)
      result[c][rows - 1 - r] = shape[r][c];
  return result;
}

function rotateCCW(shape) {
  return rotateCW(rotateCW(rotateCW(shape)));
}
