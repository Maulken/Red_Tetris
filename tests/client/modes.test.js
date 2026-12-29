import { begin, shift } from '../../src/client/game/engine.js';
import { getMode, MODES } from '../../src/client/game/modes.js';
import { MODES as SERVER_MODES } from '../../src/server/constants.js';

describe('modes', () => {
  it('are the same on both sides', () => {
    expect(Object.keys(MODES)).toEqual(SERVER_MODES);
  });

  it('fall back to classic', () => {
    expect(getMode(undefined)).toBe(MODES.classic);
  });

  it('speed up in rush mode, down to a limit', () => {
    expect([0, 4, 5, 10, 1000].map(MODES.rush.delay)).toEqual([700, 700, 640, 580, 120]);
  });

  it('swap left and right in mirror mode only', () => {
    const moved = (mode) => shift(begin({ gameId: 1, pieces: ['O'], mode }), -1).piece.x;
    expect(moved('classic')).toBe(3);
    expect(moved('mirror')).toBe(5);
  });
});
