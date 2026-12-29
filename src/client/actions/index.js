import * as t from './types.js';
import { spectrum } from '../game/board.js';
import { PREFETCH_THRESHOLD } from '../game/constants.js';

export const sessionJoining = (room, player) => ({ type: t.SESSION_JOINING, payload: { room, player } });
export const sessionJoined = () => ({ type: t.SESSION_JOINED });
export const sessionFailed = (error) => ({ type: t.SESSION_FAILED, payload: error });
export const sessionDisconnected = () => ({ type: t.SESSION_DISCONNECTED });
export const sessionNotice = (notice) => ({ type: t.SESSION_NOTICE, payload: notice });
export const roomState = (state) => ({ type: t.ROOM_STATE, payload: state });
export const gameStart = (payload) => ({ type: t.GAME_START, payload });
export const gameStop = () => ({ type: t.GAME_STOP });
export const countdownTick = () => ({ type: t.COUNTDOWN_TICK });
export const gameTick = () => ({ type: t.GAME_TICK });
export const pieceShift = (dx) => ({ type: t.PIECE_SHIFT, payload: dx });
export const pieceRotate = () => ({ type: t.PIECE_ROTATE });
export const pieceSoftDrop = () => ({ type: t.PIECE_SOFT_DROP });
export const pieceHardDrop = () => ({ type: t.PIECE_HARD_DROP });
export const piecesRequested = () => ({ type: t.PIECES_REQUESTED });
export const piecesReceived = (payload) => ({ type: t.PIECES_RECEIVED, payload });
export const penaltyReceived = (count) => ({ type: t.PENALTY_RECEIVED, payload: count });

// Tells the server what the game transition changed: spectrum, cleared lines,
// defeat, and asks for more pieces when the local queue runs low.
const syncServer = (prev, next, dispatch, socket) => {
  if (next.board !== prev.board) socket.emit('spectrum', spectrum(next.board));
  if (next.lockCount !== prev.lockCount && next.lastCleared > 0) {
    socket.emit('lines', next.lastCleared);
  }
  if (next.over && !prev.over) socket.emit('lost');
  if (next.running && !next.pending && next.queue.length < PREFETCH_THRESHOLD) {
    dispatch(piecesRequested());
    socket.emit('pieces:more', (reply) => dispatch(applyGameAction(piecesReceived(reply))));
  }
};

export const applyGameAction = (action) => (dispatch, getState, socket) => {
  const prev = getState().game;
  dispatch(action);
  syncServer(prev, getState().game, dispatch, socket);
};

export const joinRoom = (room, player) => (dispatch, getState, socket) => {
  dispatch(sessionJoining(room, player));
  socket.emit('join', { room, player }, (reply) => {
    dispatch(reply.ok ? sessionJoined() : sessionFailed(reply.error));
  });
};

export const requestStart = () => (dispatch, getState, socket) => {
  socket.emit('start', (reply) => {
    if (!reply.ok) dispatch(sessionNotice(reply.error));
  });
};

export const requestMode = (mode) => (dispatch, getState, socket) => {
  socket.emit('mode', mode);
};

// The outcome comes back to every player through room:state and game:over.
export const requestStop = () => (dispatch, getState, socket) => {
  socket.emit('stop');
};

export const bindSocket = (socket, store) => {
  const { dispatch, getState } = store;
  socket.on('room:state', (state) => dispatch(roomState(state)));
  socket.on('game:start', (payload) => dispatch(applyGameAction(gameStart(payload))));
  socket.on('penalty', (count) => dispatch(applyGameAction(penaltyReceived(count))));
  socket.on('game:over', () => dispatch(gameStop()));
  socket.on('disconnect', () => {
    dispatch(gameStop());
    dispatch(sessionDisconnected());
  });
  socket.on('connect', () => {
    const { session } = getState();
    if (session.status === 'disconnected') dispatch(joinRoom(session.room, session.player));
  });
};
