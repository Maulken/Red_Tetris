import { COLS, EMPTY, PENALTY, ROWS } from './constants.js';
import { pieceCells } from './pieces.js';

const emptyRow = () => new Array(COLS).fill(EMPTY);

export const createBoard = () => Array.from({ length: ROWS }, emptyRow);

export const collides = (board, piece) =>
  pieceCells(piece).some(
    ([row, col]) =>
      col < 0 || col >= COLS || row >= ROWS || (row >= 0 && board[row][col] !== EMPTY),
  );

// Returns a new board holding the piece; cells above the field are ignored.
export const merge = (board, piece) => {
  const cells = pieceCells(piece).filter(([row]) => row >= 0);
  return board.map((line, r) =>
    line.map((cell, c) => (cells.some(([pr, pc]) => pr === r && pc === c) ? piece.type : cell)),
  );
};

const isClearable = (line) => line.every((cell) => cell !== EMPTY) && !line.includes(PENALTY);

export const clearLines = (board) => {
  const kept = board.filter((line) => !isClearable(line));
  const cleared = board.length - kept.length;
  return { board: [...Array.from({ length: cleared }, emptyRow), ...kept], cleared };
};

// Pushes the pile up by `count` indestructible lines.
export const addPenaltyLines = (board, count) => {
  const n = Math.min(count, ROWS);
  const overflow = board.slice(0, n).some((line) => line.some((cell) => cell !== EMPTY));
  const penalty = Array.from({ length: n }, () => new Array(COLS).fill(PENALTY));
  return { board: [...board.slice(n), ...penalty], overflow };
};

// Height of the first occupied cell of each column (0 when the column is empty).
export const spectrum = (board) =>
  Array.from({ length: COLS }, (_, col) => {
    const row = board.findIndex((line) => line[col] !== EMPTY);
    return row === -1 ? 0 : ROWS - row;
  });

export const renderBoard = (board, piece) => (piece ? merge(board, piece) : board);
