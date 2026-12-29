import { EMPTY, PENALTY, TICK_MS } from './constants.js';

export const DEFAULT_MODE = 'classic';

const constant = (ms) => () => ms;

// The keys must match MODES in src/server/constants.js.
// delay: milliseconds between two steps down, given the number of pieces already placed.
export const MODES = {
  classic: {
    label: 'Classic',
    description: 'The regular rules.',
    delay: constant(TICK_MS),
  },
  invisible: {
    label: 'Invisible',
    description: 'Pieces vanish once they land. Remember your pile!',
    delay: constant(TICK_MS),
    hidesPile: true,
  },
  gravity: {
    label: 'Heavy gravity',
    description: 'Pieces fall more than three times faster.',
    delay: constant(200),
  },
  rush: {
    label: 'Rush',
    description: 'The fall speeds up every 5 pieces.',
    delay: (placed) => Math.max(120, TICK_MS - 60 * Math.floor(placed / 5)),
  },
  mirror: {
    label: 'Mirror',
    description: 'Left and right keys are swapped.',
    delay: constant(TICK_MS),
    mirrored: true,
  },
};

export const getMode = (name) => MODES[name] ?? MODES[DEFAULT_MODE];

// Indestructible lines stay visible, so that penalties are noticed.
export const hidePile = (board) =>
  board.map((line) => line.map((cell) => (cell === PENALTY ? cell : EMPTY)));
