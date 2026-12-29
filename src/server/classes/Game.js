import Piece from './Piece.js';
import Player from './Player.js';
import { MAX_PENALTY_BASE, MAX_PLAYERS, MODES, PIECES_BATCH } from '../constants.js';

export const ERRORS = Object.freeze({
  GAME_IN_PROGRESS: 'GAME_IN_PROGRESS',
  ROOM_FULL: 'ROOM_FULL',
  NAME_TAKEN: 'NAME_TAKEN',
  NOT_LEADER: 'NOT_LEADER',
  ALREADY_PLAYING: 'ALREADY_PLAYING',
  NOT_PLAYING: 'NOT_PLAYING',
  UNKNOWN_MODE: 'UNKNOWN_MODE',
});

const fail = (error) => ({ ok: false, error });

export default class Game {
  constructor(room, rng = Math.random) {
    this.room = room;
    this.rng = rng;
    this.players = new Map();
    this.pieces = [];
    this.status = 'waiting';
    [this.mode] = MODES;
    this.leaderId = null;
    this.round = 0;
    this.solo = false;
    this.winner = null;
  }

  get isPlaying() {
    return this.status === 'playing';
  }

  get isFull() {
    return this.players.size >= MAX_PLAYERS;
  }

  get isEmpty() {
    return this.players.size === 0;
  }

  addPlayer(id, name) {
    if (this.isPlaying) return fail(ERRORS.GAME_IN_PROGRESS);
    if (this.isFull) return fail(ERRORS.ROOM_FULL);
    if ([...this.players.values()].some((p) => p.name === name)) return fail(ERRORS.NAME_TAKEN);
    this.players.set(id, new Player(id, name));
    if (this.leaderId === null) this.leaderId = id;
    return { ok: true };
  }

  removePlayer(id) {
    if (!this.players.delete(id)) return { ended: false };
    if (this.leaderId === id) {
      this.leaderId = this.players.keys().next().value ?? null;
    }
    return { ended: this.isPlaying && this.checkEnd() };
  }

  setMode(id, mode) {
    if (id !== this.leaderId) return fail(ERRORS.NOT_LEADER);
    if (this.isPlaying) return fail(ERRORS.ALREADY_PLAYING);
    if (!MODES.includes(mode)) return fail(ERRORS.UNKNOWN_MODE);
    this.mode = mode;
    return { ok: true };
  }

  start(id) {
    if (id !== this.leaderId) return fail(ERRORS.NOT_LEADER);
    if (this.isPlaying) return fail(ERRORS.ALREADY_PLAYING);
    this.round += 1;
    this.pieces = [];
    this.winner = null;
    this.solo = this.players.size === 1;
    this.status = 'playing';
    this.players.forEach((player) => player.reset());
    return { ok: true };
  }

  // The leader can end a running game early: nobody wins.
  stop(id) {
    if (id !== this.leaderId) return fail(ERRORS.NOT_LEADER);
    if (!this.isPlaying) return fail(ERRORS.NOT_PLAYING);
    this.status = 'waiting';
    this.winner = null;
    return { ok: true };
  }

  // Every player reads the same shared sequence, each at their own pace.
  nextPieces(id, count = PIECES_BATCH) {
    const player = this.players.get(id);
    if (!this.isPlaying || !player || !player.alive) return [];
    const end = player.pieceIndex + count;
    while (this.pieces.length < end) this.pieces.push(...Piece.bag(this.rng));
    const batch = this.pieces.slice(player.pieceIndex, end).map((piece) => piece.type);
    player.pieceIndex = end;
    return batch;
  }

  updateSpectrum(id, spectrum) {
    const player = this.players.get(id);
    if (!this.isPlaying || !player || !player.alive) return false;
    return player.setSpectrum(spectrum);
  }

  playerLost(id) {
    const player = this.players.get(id);
    if (!this.isPlaying || !player || !player.alive) return { ended: false };
    player.eliminate();
    return { ended: this.checkEnd() };
  }

  // Clearing lines scores points, and n lines send n - 1 indestructible lines to every living opponent.
  linesCleared(id, count) {
    const player = this.players.get(id);
    const none = { scored: false, penalty: 0, targets: [] };
    if (!this.isPlaying || !player || !player.alive) return none;
    if (!Number.isInteger(count) || count < 1) return none;
    const lines = Math.min(count, MAX_PENALTY_BASE);
    player.addLines(lines);
    const penalty = lines - 1;
    if (penalty === 0) return { ...none, scored: true };
    const targets = [...this.players.values()].filter((p) => p.alive && p.id !== id).map((p) => p.id);
    return { scored: true, penalty, targets };
  }

  checkEnd() {
    const alive = [...this.players.values()].filter((p) => p.alive);
    const ended = this.solo ? alive.length === 0 : alive.length <= 1;
    if (ended) {
      this.status = 'waiting';
      this.winner = this.solo ? null : (alive[0]?.name ?? null);
    }
    return ended;
  }

  state() {
    return {
      status: this.status,
      winner: this.winner,
      mode: this.mode,
      maxPlayers: MAX_PLAYERS,
      players: [...this.players.values()].map((p) => p.view(p.id === this.leaderId)),
    };
  }
}
