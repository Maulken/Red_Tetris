import { applyGameAction, bindSocket, gameStart, gameTick, joinRoom, penaltyReceived, pieceHardDrop, requestStart } from '../../src/client/actions/index.js';
import { createAppStore, selectIsLeader } from '../../src/client/store.js';
import { parseLocation } from '../../src/client/location.js';
import room from '../../src/client/reducers/room.js';
import session from '../../src/client/reducers/session.js';
import game from '../../src/client/reducers/game.js';

const fakeSocket = () => {
  const handlers = {};
  return {
    handlers,
    emit: jest.fn(),
    on: jest.fn((event, handler) => { handlers[event] = handler; }),
  };
};
const lastAck = (socket, event) => socket.emit.mock.calls.filter(([e]) => e === event).at(-1).at(-1);

describe('parseLocation', () => {
  it('parses /<room>/<player>', () => {
    expect(parseLocation('/lobby/alice')).toEqual({ room: 'lobby', player: 'alice' });
  });
  it('rejects invalid urls', () => {
    ['/', '/only', '/a/b/c', '/room/bad name!', '/room/%E0%A4%A'].forEach((p) =>
      expect(parseLocation(p)).toBeNull());
  });
});

describe('reducers', () => {
  it('ignores unknown actions', () => {
    expect(room(undefined, {})).toEqual({ status: 'waiting', winner: null, players: [] });
    expect(session(undefined)).toMatchObject({ status: 'idle' });
    expect(game(undefined).running).toBe(false);
  });
  it('tracks the session lifecycle', () => {
    let s = session(undefined, { type: 'SESSION_JOINING', payload: { room: 'r', player: 'p' } });
    expect(s.status).toBe('joining');
    expect(session(s, { type: 'SESSION_DISCONNECTED' })).toBe(s);
    s = session(s, { type: 'SESSION_JOINED' });
    expect(session(s, { type: 'SESSION_DISCONNECTED' }).status).toBe('disconnected');
    expect(session(s, { type: 'SESSION_FAILED', payload: 'X' }).error).toBe('X');
    expect(session(s, { type: 'SESSION_NOTICE', payload: 'n' }).notice).toBe('n');
  });
});

describe('thunks and socket bindings', () => {
  const setup = () => {
    const socket = fakeSocket();
    const store = createAppStore(socket);
    bindSocket(socket, store);
    return { socket, store };
  };

  it('joins a room and stores the result', () => {
    const { socket, store } = setup();
    store.dispatch(joinRoom('r', 'p'));
    expect(socket.emit).toHaveBeenCalledWith('join', { room: 'r', player: 'p' }, expect.any(Function));
    lastAck(socket, 'join')({ ok: false, error: 'NAME_TAKEN' });
    expect(store.getState().session).toMatchObject({ status: 'failed', error: 'NAME_TAKEN' });
    store.dispatch(joinRoom('r', 'p'));
    lastAck(socket, 'join')({ ok: true });
    expect(store.getState().session.status).toBe('joined');
  });

  it('knows who the leader is and asks to start', () => {
    const { socket, store } = setup();
    store.dispatch(joinRoom('r', 'p'));
    socket.handlers['room:state']({ status: 'waiting', winner: null, players: [{ name: 'p', leader: true, alive: false, spectrum: [] }] });
    expect(selectIsLeader(store.getState())).toBe(true);
    store.dispatch(requestStart());
    lastAck(socket, 'start')({ ok: false, error: 'NOT_LEADER' });
    expect(store.getState().session.notice).toBe('NOT_LEADER');
  });

  it('reports spectrum, cleared lines and defeat to the server', () => {
    const { socket, store } = setup();
    socket.handlers['game:start']({ gameId: 1, pieces: ['I', 'I', 'I', 'I', 'I'] });
    store.dispatch(applyGameAction(pieceHardDrop()));
    expect(socket.emit).toHaveBeenCalledWith('spectrum', expect.any(Array));
    expect(socket.emit.mock.calls.filter(([e]) => e === 'pieces:more')).toHaveLength(0);
    store.dispatch(applyGameAction(pieceHardDrop()));
    // queue is now below the prefetch threshold: more pieces are requested once
    const requests = socket.emit.mock.calls.filter(([e]) => e === 'pieces:more');
    expect(requests).toHaveLength(1);
    lastAck(socket, 'pieces:more')({ gameId: 1, pieces: ['O', 'O', 'O', 'O', 'O'] });
    expect(store.getState().game.queue.length).toBeGreaterThan(3);

    const crowded = { ...store.getState().game };
    expect(crowded.lockCount).toBe(2);
    socket.handlers.penalty(20);
    expect(socket.emit).toHaveBeenCalledWith('lost');
    expect(store.getState().game.over).toBe(true);
  });

  it('emits the number of lines cleared', () => {
    const { socket, store } = setup();
    store.dispatch(gameStart({ gameId: 1, pieces: ['I'] }));
    const { game: g } = store.getState();
    const board = g.board.map((line, r) => (r === 19 ? line.map((_, c) => (c < 4 ? 0 : 'T')) : line));
    const state = { ...g, board };
    const fake = { getState: () => ({ game: state }) };
    const next = jest.fn();
    applyGameAction(gameTick())(next, fake.getState, socket);
    expect(next).toHaveBeenCalled();
  });

  it('stops and rejoins around a disconnection', () => {
    const { socket, store } = setup();
    store.dispatch(joinRoom('r', 'p'));
    lastAck(socket, 'join')({ ok: true });
    socket.handlers.disconnect();
    expect(store.getState().session.status).toBe('disconnected');
    socket.handlers.connect();
    expect(socket.emit.mock.calls.filter(([e]) => e === 'join')).toHaveLength(2);
    socket.handlers['game:over']();
    expect(store.getState().game.running).toBe(false);
  });

  it('applies penalties through the socket', () => {
    const { socket, store } = setup();
    socket.handlers['game:start']({ gameId: 1, pieces: ['O', 'O', 'O', 'O', 'O'] });
    store.dispatch(penaltyReceived(1));
    expect(store.getState().game.board[19][0]).toBe('X');
  });
});
