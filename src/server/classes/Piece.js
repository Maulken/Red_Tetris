export const PIECE_TYPES = ['I', 'J', 'L', 'O', 'S', 'T', 'Z'];

export default class Piece {
  constructor(type) {
    if (!PIECE_TYPES.includes(type)) {
      throw new TypeError(`Unknown piece type: ${type}`);
    }
    this.type = type;
  }

  // One piece of each type in random order (Fisher-Yates shuffle). Chaining bags
  // allows at most two identical pieces in a row.
  static bag(rng = Math.random) {
    const types = [...PIECE_TYPES];
    for (let i = types.length - 1; i > 0; i -= 1) {
      const j = Math.floor(rng() * (i + 1));
      [types[i], types[j]] = [types[j], types[i]];
    }
    return types.map((type) => new Piece(type));
  }
}
