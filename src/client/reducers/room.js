import { ROOM_STATE } from '../actions/types.js';

export const initialRoom = { status: 'waiting', winner: null, players: [] };

export default function room(state = initialRoom, action = {}) {
  return action.type === ROOM_STATE ? { ...state, ...action.payload } : state;
}
