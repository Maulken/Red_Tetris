import * as t from '../actions/types.js';
import { begin, countDown, drop, initialGame, penalize, refill, shift, softDrop, tick, turn } from '../game/engine.js';

export default function game(state = initialGame, action = {}) {
  switch (action.type) {
    case t.GAME_START: return begin(action.payload);
    case t.GAME_STOP: return { ...state, running: false, countdown: 0 };
    case t.COUNTDOWN_TICK: return countDown(state);
    case t.GAME_TICK: return tick(state);
    case t.PIECE_SHIFT: return shift(state, action.payload);
    case t.PIECE_ROTATE: return turn(state);
    case t.PIECE_SOFT_DROP: return softDrop(state);
    case t.PIECE_HARD_DROP: return drop(state);
    case t.PIECES_REQUESTED: return { ...state, pending: true };
    case t.PIECES_RECEIVED: return refill(state, action.payload);
    case t.PENALTY_RECEIVED: return penalize(state, action.payload);
    default: return state;
  }
}
