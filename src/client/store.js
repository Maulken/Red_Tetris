import { applyMiddleware, combineReducers, legacy_createStore as createStore } from 'redux';
import { withExtraArgument } from 'redux-thunk';
import game from './reducers/game.js';
import room from './reducers/room.js';
import session from './reducers/session.js';

export const rootReducer = combineReducers({ session, room, game });

// The socket is handed to thunks as their extra argument.
export const createAppStore = (socket) =>
  createStore(rootReducer, applyMiddleware(withExtraArgument(socket)));

export const selectMe = (state) => state.room.players.find((p) => p.name === state.session.player);

export const selectIsLeader = (state) => Boolean(selectMe(state)?.leader);
