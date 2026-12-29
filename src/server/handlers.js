import { COUNTDOWN_SECONDS } from './constants.js';

const NAME_PATTERN = /^[\w-]{1,20}$/;

export const isValidName = (value) => typeof value === 'string' && NAME_PATTERN.test(value);

const channelOf = (game) => `room:${game.room}`;
const reply = (ack, payload) => (typeof ack === 'function' ? ack(payload) : undefined);

export default function registerHandlers(io, manager) {
  const broadcast = (game) => io.to(channelOf(game)).emit('room:state', game.state());
  const announceEnd = (game, ended) => {
    if (ended) io.to(channelOf(game)).emit('game:over', { winner: game.winner });
  };

  io.on('connection', (socket) => {
    let game = null;

    socket.on('join', (payload, ack) => {
      const { room, player } = payload ?? {};
      if (game) return reply(ack, { ok: false, error: 'ALREADY_JOINED' });
      if (!isValidName(room) || !isValidName(player)) {
        return reply(ack, { ok: false, error: 'INVALID_NAME' });
      }
      const candidate = manager.getOrCreate(room);
      const result = candidate.addPlayer(socket.id, player);
      if (!result.ok) {
        manager.cleanup(room);
        return reply(ack, result);
      }
      game = candidate;
      socket.join(channelOf(game));
      reply(ack, { ok: true });
      return broadcast(game);
    });

    socket.on('mode', (mode, ack) => {
      if (!game) return reply(ack, { ok: false, error: 'NOT_JOINED' });
      const result = game.setMode(socket.id, mode);
      reply(ack, result);
      return result.ok ? broadcast(game) : undefined;
    });

    socket.on('start', (ack) => {
      if (!game) return reply(ack, { ok: false, error: 'NOT_JOINED' });
      const result = game.start(socket.id);
      if (!result.ok) return reply(ack, result);
      game.players.forEach((_, id) => {
        io.to(id).emit('game:start', {
          gameId: game.round,
          pieces: game.nextPieces(id),
          mode: game.mode,
          countdown: COUNTDOWN_SECONDS,
        });
      });
      reply(ack, { ok: true });
      return broadcast(game);
    });

    socket.on('stop', (ack) => {
      if (!game) return reply(ack, { ok: false, error: 'NOT_JOINED' });
      const result = game.stop(socket.id);
      reply(ack, result);
      if (!result.ok) return undefined;
      broadcast(game);
      return announceEnd(game, true);
    });

    socket.on('pieces:more', (ack) => {
      if (!game) return reply(ack, { gameId: null, pieces: [] });
      return reply(ack, { gameId: game.round, pieces: game.nextPieces(socket.id) });
    });

    socket.on('spectrum', (spectrum) => {
      if (game && game.updateSpectrum(socket.id, spectrum)) broadcast(game);
    });

    socket.on('lines', (count) => {
      if (!game) return;
      const { scored, penalty, targets } = game.linesCleared(socket.id, count);
      if (penalty > 0) targets.forEach((id) => io.to(id).emit('penalty', penalty));
      if (scored) broadcast(game);
    });

    socket.on('lost', () => {
      if (!game) return;
      const { ended } = game.playerLost(socket.id);
      broadcast(game);
      announceEnd(game, ended);
    });

    socket.on('disconnect', () => {
      if (!game) return;
      const left = game;
      game = null;
      const { ended } = left.removePlayer(socket.id);
      broadcast(left);
      announceEnd(left, ended);
      manager.cleanup(left.room);
    });
  });
}
