/** @jest-environment node */
import { io as connect } from 'socket.io-client';
import createServer from '../../src/server/createServer.js';
import { isValidName } from '../../src/server/handlers.js';

const once = (socket, event) => new Promise((resolve) => socket.once(event, resolve));
const emit = (socket, event, ...args) => new Promise((resolve) => socket.emit(event, ...args, resolve));
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

describe('server', () => {
  let server;
  let port;
  const clients = [];
  const client = () => {
    const socket = connect(`http://localhost:${port}`, { forceNew: true });
    clients.push(socket);
    return socket;
  };

  beforeAll(async () => {
    server = createServer();
    await new Promise((resolve) => server.httpServer.listen(0, resolve));
    port = server.httpServer.address().port;
  });

  afterAll(async () => {
    clients.forEach((socket) => socket.close());
    server.io.close();
    await new Promise((resolve) => server.httpServer.close(resolve));
  });

  it('serves index.html on any room/player url', async () => {
    const response = await fetch(`http://localhost:${port}/room/bob`);
    expect(response.status).toBe(200);
    expect(await response.text()).toContain('<div id="root">');
  });

  it('validates names', () => {
    expect(isValidName('ok_name-1')).toBe(true);
    expect(isValidName('bad name')).toBe(false);
    expect(isValidName(42)).toBe(false);
  });

  it('plays a full two-player game', async () => {
    const a = client();
    const b = client();
    expect(await emit(a, 'join', { room: 'g1', player: 'alice' })).toEqual({ ok: true });
    expect(await emit(a, 'join', { room: 'g1', player: 'again' })).toEqual({ ok: false, error: 'ALREADY_JOINED' });
    expect(await emit(b, 'join', { room: 'g1', player: 'alice' })).toEqual({ ok: false, error: 'NAME_TAKEN' });
    expect(await emit(b, 'join', { room: 'g1', player: 'bob' })).toEqual({ ok: true });
    expect(await emit(b, 'start')).toEqual({ ok: false, error: 'NOT_LEADER' });

    const startA = once(a, 'game:start');
    const startB = once(b, 'game:start');
    expect(await emit(a, 'start')).toEqual({ ok: true });
    const [sa, sb] = await Promise.all([startA, startB]);
    expect(sa.pieces).toHaveLength(5);
    expect(sa.countdown).toBe(3);
    expect(sa).toEqual(sb);

    const c = client();
    expect(await emit(c, 'join', { room: 'g1', player: 'carl' })).toEqual({ ok: false, error: 'GAME_IN_PROGRESS' });

    const moreA = await emit(a, 'pieces:more');
    const moreB = await emit(b, 'pieces:more');
    expect(moreA).toEqual(moreB);

    const state = once(b, 'room:state');
    a.emit('spectrum', [1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
    expect((await state).players.find((p) => p.name === 'alice').spectrum[9]).toBe(10);

    const penalty = once(b, 'penalty');
    a.emit('lines', 3);
    expect(await penalty).toBe(2);

    const over = once(a, 'game:over');
    b.emit('lost');
    expect(await over).toEqual({ winner: 'alice' });
  });

  it('ignores events from sockets that never joined and rejects bad names', async () => {
    const a = client();
    expect(await emit(a, 'start')).toEqual({ ok: false, error: 'NOT_JOINED' });
    expect(await emit(a, 'pieces:more')).toEqual({ gameId: null, pieces: [] });
    a.emit('spectrum', []);
    a.emit('lines', 4);
    a.emit('lost');
    expect(await emit(a, 'join', { room: 'bad room', player: 'x' })).toEqual({ ok: false, error: 'INVALID_NAME' });
    expect(await emit(a, 'join', null)).toEqual({ ok: false, error: 'INVALID_NAME' });
  });

  it('handles a leaving player and cleans empty rooms', async () => {
    const a = client();
    const b = client();
    await emit(a, 'join', { room: 'g2', player: 'a' });
    await emit(b, 'join', { room: 'g2', player: 'b' });
    await emit(a, 'start');
    const over = once(b, 'game:over');
    a.close();
    expect(await over).toEqual({ winner: 'b' });
    b.close();
    await wait(100);
    expect(server.games.get('g2')).toBeUndefined();
  });

  it('lets only the leader end a running game, then restart it', async () => {
    const a = client();
    const b = client();
    expect(await emit(a, 'stop')).toEqual({ ok: false, error: 'NOT_JOINED' });
    await emit(a, 'join', { room: 'g3', player: 'a' });
    await emit(b, 'join', { room: 'g3', player: 'b' });
    expect(await emit(a, 'stop')).toEqual({ ok: false, error: 'NOT_PLAYING' });
    await emit(a, 'start');
    expect(await emit(b, 'stop')).toEqual({ ok: false, error: 'NOT_LEADER' });
    const over = once(b, 'game:over');
    expect(await emit(a, 'stop')).toEqual({ ok: true });
    expect(await over).toEqual({ winner: null });
    const restarted = once(b, 'game:start');
    expect(await emit(a, 'start')).toEqual({ ok: true });
    expect((await restarted).gameId).toBe(2);
  });

  it('accepts up to four players in a room, until a seat is freed', async () => {
    const players = ['p1', 'p2', 'p3', 'p4'].map((name) => ({ name, socket: client() }));
    for (const { name, socket } of players) {
      expect(await emit(socket, 'join', { room: 'g4', player: name })).toEqual({ ok: true });
    }
    const late = client();
    expect(await emit(late, 'join', { room: 'g4', player: 'p5' })).toEqual({ ok: false, error: 'ROOM_FULL' });
    const left = once(players[0].socket, 'room:state');
    players[3].socket.close();
    expect((await left).players).toHaveLength(3);
    const joined = once(players[0].socket, 'room:state');
    expect(await emit(late, 'join', { room: 'g4', player: 'p5' })).toEqual({ ok: true });
    expect(await joined).toMatchObject({ maxPlayers: 4, players: { length: 4 } });
  });

  it.each([1, 2, 3, 4])('starts a game with %i player(s)', async (count) => {
    const sockets = Array.from({ length: count }, client);
    for (const [i, socket] of sockets.entries()) {
      await emit(socket, 'join', { room: `n${count}`, player: `p${i}` });
    }
    const starts = sockets.map((socket) => once(socket, 'game:start'));
    expect(await emit(sockets[0], 'start')).toEqual({ ok: true });
    const received = await Promise.all(starts);
    received.forEach((start) => expect(start).toEqual(received[0]));
    const over = once(sockets[0], 'game:over');
    sockets.slice(1).forEach((socket) => socket.emit('lost'));
    if (count === 1) sockets[0].emit('lost');
    expect(await over).toEqual({ winner: count === 1 ? null : 'p0' });
  });

  it('scores cleared lines, shares them with the room and resets them', async () => {
    const a = client();
    const b = client();
    await emit(a, 'join', { room: 'g5', player: 'a' });
    await emit(b, 'join', { room: 'g5', player: 'b' });
    await emit(a, 'start');
    await emit(b, 'pieces:more');
    const play = async (count) => {
      const state = once(b, 'room:state');
      a.emit('lines', count);
      return (await state).players;
    };
    const totals = [];
    for (const count of [1, 2, 3, 4]) {
      const [{ score, lines }, other] = await play(count);
      totals.push([score, lines]);
      expect(other.score).toBe(0);
    }
    expect(totals).toEqual([[100, 1], [400, 3], [900, 6], [1700, 10]]);
    await emit(a, 'stop');
    await emit(b, 'pieces:more');
    const reset = once(b, 'room:state');
    await emit(a, 'start');
    expect((await reset).players[0]).toMatchObject({ score: 0, lines: 0 });
  });

  it('lets only the leader pick a known mode, between games', async () => {
    const a = client();
    const b = client();
    expect(await emit(a, 'mode', 'rush')).toEqual({ ok: false, error: 'NOT_JOINED' });
    await emit(a, 'join', { room: 'g6', player: 'a' });
    await emit(b, 'join', { room: 'g6', player: 'b' });
    expect(await emit(b, 'mode', 'rush')).toEqual({ ok: false, error: 'NOT_LEADER' });
    expect(await emit(a, 'mode', 'nope')).toEqual({ ok: false, error: 'UNKNOWN_MODE' });
    const state = once(b, 'room:state');
    expect(await emit(a, 'mode', 'invisible')).toEqual({ ok: true });
    expect((await state).mode).toBe('invisible');
    const start = once(b, 'game:start');
    await emit(a, 'start');
    expect((await start).mode).toBe('invisible');
    expect(await emit(a, 'mode', 'classic')).toEqual({ ok: false, error: 'ALREADY_PLAYING' });
  });
});
