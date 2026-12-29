/** @jest-environment node */
import Game, { ERRORS } from '../../src/server/classes/Game.js';
import GameManager from '../../src/server/classes/GameManager.js';
import Piece, { PIECE_TYPES } from '../../src/server/classes/Piece.js';
import Player from '../../src/server/classes/Player.js';

describe('Piece', () => {
  it('only accepts known types', () => {
    expect(new Piece('T').type).toBe('T');
    expect(() => new Piece('Q')).toThrow(TypeError);
  });
  it('draws a shuffled bag holding each of the seven tetriminos once', () => {
    const types = (rng) => Piece.bag(rng).map((piece) => piece.type);
    expect(types().sort()).toEqual([...PIECE_TYPES].sort());
    expect(types(() => 0.999)).toEqual(PIECE_TYPES);
    expect(types(() => 0)).not.toEqual(PIECE_TYPES);
  });
});

describe('Player', () => {
  it('validates spectra', () => {
    const player = new Player('1', 'a');
    expect(player.setSpectrum([1, 2, 3, 4, 5, 6, 7, 8, 9, 10])).toBe(true);
    expect(player.setSpectrum([1, 2])).toBe(false);
    expect(player.setSpectrum(new Array(10).fill(21))).toBe(false);
    expect(player.setSpectrum('nope')).toBe(false);
    player.reset();
    expect(player.alive).toBe(true);
    expect(player.view(true)).toMatchObject({ name: 'a', leader: true, alive: true });
    player.eliminate();
    expect(player.alive).toBe(false);
  });
});

describe('Game', () => {
  const setup = (names = ['a', 'b']) => {
    const game = new Game('room', () => 0.3);
    names.forEach((name) => game.addPlayer(name, name));
    return game;
  };

  it('makes the first player the leader and refuses duplicates', () => {
    const game = setup();
    expect(game.leaderId).toBe('a');
    expect(game.addPlayer('x', 'a')).toEqual({ ok: false, error: ERRORS.NAME_TAKEN });
    expect(game.state().players.map((p) => p.leader)).toEqual([true, false]);
  });

  it('only lets the leader start, and not twice', () => {
    const game = setup();
    expect(game.start('b').error).toBe(ERRORS.NOT_LEADER);
    expect(game.start('a').ok).toBe(true);
    expect(game.start('a').error).toBe(ERRORS.ALREADY_PLAYING);
  });

  it('refuses newcomers during a game', () => {
    const game = setup();
    game.start('a');
    expect(game.addPlayer('c', 'c').error).toBe(ERRORS.GAME_IN_PROGRESS);
  });

  it('serves the same sequence to every player', () => {
    const game = new Game('room');
    ['a', 'b'].forEach((id) => game.addPlayer(id, id));
    game.start('a');
    const first = game.nextPieces('a', 5);
    const more = game.nextPieces('a', 3);
    const b = game.nextPieces('b', 8);
    expect([...first, ...more]).toEqual(b);
    expect(game.nextPieces('ghost')).toEqual([]);
  });

  it('never serves more than two identical pieces in a row', () => {
    const game = new Game('room');
    game.addPlayer('a', 'a');
    game.start('a');
    const pieces = Array.from({ length: 200 }, () => game.nextPieces('a')).flat();
    const triples = pieces.filter((type, i) => i > 1 && type === pieces[i - 1] && type === pieces[i - 2]);
    expect(pieces).toHaveLength(1000);
    expect(triples).toEqual([]);
  });

  it('does not serve pieces outside a game', () => {
    expect(setup().nextPieces('a')).toEqual([]);
  });

  it('accepts spectra only from living players of a running game', () => {
    const game = setup();
    expect(game.updateSpectrum('a', new Array(10).fill(1))).toBe(false);
    game.start('a');
    expect(game.updateSpectrum('a', new Array(10).fill(1))).toBe(true);
    expect(game.updateSpectrum('ghost', [])).toBe(false);
  });

  it('sends n - 1 penalty lines to living opponents', () => {
    const game = setup(['a', 'b', 'c']);
    game.start('a');
    game.playerLost('c');
    expect(game.linesCleared('a', 1)).toEqual({ scored: true, penalty: 0, targets: [] });
    expect(game.linesCleared('a', 4)).toEqual({ scored: true, penalty: 3, targets: ['b'] });
    expect(game.linesCleared('a', 9).penalty).toBe(3);
    expect(game.linesCleared('c', 3)).toEqual({ scored: false, penalty: 0, targets: [] });
    expect(game.players.get('a').score).toBe(1700);
    expect(game.players.get('c').score).toBe(0);
    expect(game.linesCleared('a', 'x').penalty).toBe(0);
  });

  it('ends with a winner when one player is left', () => {
    const game = setup(['a', 'b', 'c']);
    game.start('a');
    expect(game.playerLost('b')).toEqual({ ended: false });
    expect(game.playerLost('b')).toEqual({ ended: false });
    expect(game.playerLost('c')).toEqual({ ended: true });
    expect(game.winner).toBe('a');
    expect(game.status).toBe('waiting');
    expect(game.start('a').ok).toBe(true);
    expect(game.winner).toBeNull();
  });

  it('can be played solo', () => {
    const game = setup(['a']);
    game.start('a');
    expect(game.playerLost('a')).toEqual({ ended: true });
    expect(game.winner).toBeNull();
  });

  it('hands over leadership and ends the game when players leave', () => {
    const game = setup(['a', 'b']);
    game.start('a');
    expect(game.removePlayer('ghost')).toEqual({ ended: false });
    expect(game.removePlayer('a')).toEqual({ ended: true });
    expect(game.leaderId).toBe('b');
    expect(game.winner).toBe('b');
    game.removePlayer('b');
    expect(game.leaderId).toBeNull();
    expect(game.isEmpty).toBe(true);
  });
});

describe('GameManager', () => {
  it('creates, reuses and cleans up rooms', () => {
    const manager = new GameManager();
    const game = manager.getOrCreate('r');
    expect(manager.getOrCreate('r')).toBe(game);
    expect(manager.get('r')).toBe(game);
    game.addPlayer('a', 'a');
    manager.cleanup('r');
    expect(manager.size).toBe(1);
    game.removePlayer('a');
    manager.cleanup('r');
    manager.cleanup('unknown');
    expect(manager.size).toBe(0);
  });
});
