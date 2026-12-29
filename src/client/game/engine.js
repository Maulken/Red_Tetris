import { addPenaltyLines, clearLines, collides, createBoard, merge } from './board.js';
import { DEFAULT_MODE, getMode } from './modes.js';
import { hardDrop, move, rotate } from './moves.js';
import { pieceCells, spawnPiece } from './pieces.js';

export const initialGame = {
  gameId: null,
  mode: DEFAULT_MODE,
  countdown: 0,
  running: false,
  over: false,
  board: createBoard(),
  piece: null,
  queue: [],
  pending: false,
  lockCount: 0,
  lastCleared: 0,
};

const isActive = (state) => state.running && state.piece !== null;

export const spawn = (state) => {
  const [type, ...queue] = state.queue;
  if (!type) return { ...state, piece: null };
  const piece = spawnPiece(type);
  const over = collides(state.board, piece);
  return { ...state, piece, queue, over, running: !over };
};

export const lock = (state) => {
  const aboveTop = pieceCells(state.piece).some(([row]) => row < 0);
  const { board, cleared } = clearLines(merge(state.board, state.piece));
  const locked = {
    ...state,
    board,
    piece: null,
    lockCount: state.lockCount + 1,
    lastCleared: cleared,
  };
  return aboveTop ? { ...locked, over: true, running: false } : spawn(locked);
};

// A piece resting on the pile only sticks at the following step.
export const tick = (state) => {
  if (!isActive(state)) return state;
  const next = move(state.board, state.piece, 0, 1);
  return next ? { ...state, piece: next } : lock(state);
};

const relocate = (state, piece) => (piece ? { ...state, piece } : state);

export const shift = (state, dx) => {
  if (!isActive(state)) return state;
  const direction = getMode(state.mode).mirrored ? -dx : dx;
  return relocate(state, move(state.board, state.piece, direction, 0));
};

export const softDrop = (state) =>
  isActive(state) ? relocate(state, move(state.board, state.piece, 0, 1)) : state;

export const turn = (state) =>
  isActive(state) ? relocate(state, rotate(state.board, state.piece)) : state;

export const drop = (state) =>
  isActive(state) ? lock({ ...state, piece: hardDrop(state.board, state.piece) }) : state;

export const penalize = (state, count) => {
  if (!state.running) return state;
  const { board, overflow } = addPenaltyLines(state.board, count);
  const lifted = state.piece && collides(board, state.piece)
    ? { ...state.piece, y: state.piece.y - count }
    : state.piece;
  const blocked = lifted !== null && collides(board, lifted);
  return overflow || blocked
    ? { ...state, board, piece: lifted, over: true, running: false }
    : { ...state, board, piece: lifted };
};

// The first piece only appears once the countdown is over.
export const begin = ({ gameId, pieces, countdown = 0, mode = DEFAULT_MODE }) => {
  const ready = { ...initialGame, gameId, mode, countdown, queue: pieces };
  return countdown > 0 ? ready : spawn({ ...ready, running: true });
};

export const countDown = (state) => {
  if (state.countdown <= 0) return state;
  const next = { ...state, countdown: state.countdown - 1 };
  return next.countdown > 0 ? next : spawn({ ...next, running: true });
};

export const refill = (state, { gameId, pieces }) => {
  if (gameId !== state.gameId) return state;
  const refilled = { ...state, queue: [...state.queue, ...pieces], pending: false };
  return refilled.running && !refilled.piece ? spawn(refilled) : refilled;
};
