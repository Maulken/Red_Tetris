import * as t from '../actions/types.js';

export const initialSession = { room: null, player: null, status: 'idle', error: null, notice: null };

export default function session(state = initialSession, action = {}) {
  switch (action.type) {
    case t.SESSION_JOINING:
      return { ...state, ...action.payload, status: 'joining', error: null, notice: null };
    case t.SESSION_JOINED:
      return { ...state, status: 'joined' };
    case t.SESSION_FAILED:
      return { ...state, status: 'failed', error: action.payload };
    case t.SESSION_DISCONNECTED:
      return state.status === 'joined' ? { ...state, status: 'disconnected' } : state;
    case t.SESSION_NOTICE:
      return { ...state, notice: action.payload };
    default:
      return state;
  }
}
