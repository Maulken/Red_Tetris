import Game from './Game.js';

export default class GameManager {
  constructor(rng = Math.random) {
    this.rng = rng;
    this.games = new Map();
  }

  get size() {
    return this.games.size;
  }

  get(room) {
    return this.games.get(room);
  }

  getOrCreate(room) {
    if (!this.games.has(room)) this.games.set(room, new Game(room, this.rng));
    return this.games.get(room);
  }

  cleanup(room) {
    const game = this.games.get(room);
    if (game && game.isEmpty) this.games.delete(room);
  }
}
