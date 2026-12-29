import { collides } from './board.js';

const KICKS = [0, -1, 1, -2, 2];

export const move = (board, piece, dx, dy) => {
  const next = { ...piece, x: piece.x + dx, y: piece.y + dy };
  return collides(board, next) ? null : next;
};

// One direction of rotation, with small horizontal wall kicks.
export const rotate = (board, piece) => {
  const rotation = (piece.rotation + 1) % 4;
  const candidates = KICKS.map((kick) => ({ ...piece, rotation, x: piece.x + kick }));
  return candidates.find((candidate) => !collides(board, candidate)) ?? null;
};

export const hardDrop = (board, piece) => {
  const next = move(board, piece, 0, 1);
  return next ? hardDrop(board, next) : piece;
};
