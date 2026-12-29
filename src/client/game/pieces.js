import { COLS } from './constants.js';

const BASE = {
  I: [[0, 0, 0, 0], [1, 1, 1, 1], [0, 0, 0, 0], [0, 0, 0, 0]],
  J: [[1, 0, 0], [1, 1, 1], [0, 0, 0]],
  L: [[0, 0, 1], [1, 1, 1], [0, 0, 0]],
  O: [[1, 1], [1, 1]],
  S: [[0, 1, 1], [1, 1, 0], [0, 0, 0]],
  T: [[0, 1, 0], [1, 1, 1], [0, 0, 0]],
  Z: [[1, 1, 0], [0, 1, 1], [0, 0, 0]],
};

export const PIECE_TYPES = Object.keys(BASE);

// Quarter turn clockwise of a square matrix.
export const rotateMatrix = (matrix) =>
  matrix[0].map((_, col) => matrix.map((row) => row[col]).reverse());

export const getMatrix = (type, rotation) =>
  Array.from({ length: ((rotation % 4) + 4) % 4 }).reduce(rotateMatrix, BASE[type]);

// Absolute [row, col] coordinates of the filled cells of a piece.
export const pieceCells = ({ type, rotation, x, y }) =>
  getMatrix(type, rotation).flatMap((line, r) =>
    line.flatMap((filled, c) => (filled ? [[y + r, x + c]] : [])),
  );

export const spawnPiece = (type) => ({
  type,
  rotation: 0,
  x: Math.floor((COLS - BASE[type].length) / 2),
  y: 0,
});
