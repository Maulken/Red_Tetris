import { addPenaltyLines, clearLines, collides, createBoard, merge, renderBoard, spectrum } from '../../src/client/game/board.js';
import { hardDrop, move, rotate } from '../../src/client/game/moves.js';
import { getMatrix, pieceCells, rotateMatrix, spawnPiece, PIECE_TYPES } from '../../src/client/game/pieces.js';
import { begin, drop, initialGame, lock, penalize, refill, shift, softDrop, tick, turn } from '../../src/client/game/engine.js';

const fullRow = (value = 'I') => new Array(10).fill(value);

describe('pieces', () => {
  it('rotates a matrix clockwise and comes back after four turns', () => {
    expect(rotateMatrix([[1, 0], [1, 1]])).toEqual([[1, 1], [1, 0]]);
    PIECE_TYPES.forEach((type) => expect(getMatrix(type, 4)).toEqual(getMatrix(type, 0)));
    expect(getMatrix('T', -1)).toEqual(getMatrix('T', 3));
  });

  it('has four cells per piece in every rotation', () => {
    PIECE_TYPES.forEach((type) =>
      [0, 1, 2, 3].forEach((rotation) =>
        expect(pieceCells({ type, rotation, x: 0, y: 0 })).toHaveLength(4)),
    );
  });

  it('spawns pieces horizontally centered at the top', () => {
    expect(spawnPiece('O')).toEqual({ type: 'O', rotation: 0, x: 4, y: 0 });
    expect(spawnPiece('T').x).toBe(3);
  });
});

describe('board', () => {
  it('creates a 20x10 empty board', () => {
    const board = createBoard();
    expect(board).toHaveLength(20);
    expect(board.every((line) => line.length === 10 && line.every((c) => c === 0))).toBe(true);
  });

  it('detects walls, floor and pile collisions', () => {
    const board = createBoard();
    expect(collides(board, { type: 'O', rotation: 0, x: -1, y: 0 })).toBe(true);
    expect(collides(board, { type: 'O', rotation: 0, x: 9, y: 0 })).toBe(true);
    expect(collides(board, { type: 'O', rotation: 0, x: 0, y: 19 })).toBe(true);
    expect(collides(board, { type: 'O', rotation: 0, x: 0, y: -1 })).toBe(false);
    const pile = merge(board, { type: 'O', rotation: 0, x: 0, y: 18 });
    expect(collides(pile, { type: 'O', rotation: 0, x: 0, y: 17 })).toBe(true);
  });

  it('merges without mutating and ignores cells above the field', () => {
    const board = createBoard();
    const merged = merge(board, { type: 'O', rotation: 0, x: 0, y: -1 });
    expect(board[0][0]).toBe(0);
    expect(merged[0][0]).toBe('O');
    expect(merged[1][0]).toBe(0);
  });

  it('clears full lines but never penalty lines', () => {
    const board = createBoard();
    board[18] = fullRow('T');
    board[19] = fullRow('X');
    const { board: after, cleared } = clearLines(board);
    expect(cleared).toBe(1);
    expect(after).toHaveLength(20);
    expect(after[19]).toEqual(fullRow('X'));
    expect(after[0].every((c) => c === 0)).toBe(true);
  });

  it('adds penalty lines and reports overflow', () => {
    const { board, overflow } = addPenaltyLines(createBoard(), 2);
    expect(overflow).toBe(false);
    expect(board[19]).toEqual(fullRow('X'));
    const filled = createBoard();
    filled[0][3] = 'I';
    expect(addPenaltyLines(filled, 1).overflow).toBe(true);
  });

  it('computes the spectrum and renders the active piece', () => {
    const board = createBoard();
    board[19][0] = 'I';
    board[15][4] = 'I';
    expect(spectrum(board)).toEqual([1, 0, 0, 0, 5, 0, 0, 0, 0, 0]);
    expect(renderBoard(board, null)).toBe(board);
    expect(renderBoard(board, spawnPiece('O'))[0][4]).toBe('O');
  });
});

describe('moves', () => {
  const board = createBoard();
  it('moves unless blocked', () => {
    const piece = spawnPiece('O');
    expect(move(board, piece, 1, 0).x).toBe(5);
    expect(move(board, { ...piece, x: 0 }, -1, 0)).toBeNull();
  });

  it('rotates with a wall kick and fails when impossible', () => {
    const vertical = { type: 'I', rotation: 1, x: -2, y: 0 };
    expect(rotate(board, vertical)).not.toBeNull();
    const walled = createBoard().map((line) => line.map(() => 'X'));
    expect(rotate(walled, { type: 'T', rotation: 0, x: 3, y: 0 })).toBeNull();
  });

  it('hard drops to the bottom', () => {
    expect(hardDrop(board, spawnPiece('O')).y).toBe(18);
  });
});

describe('engine', () => {
  const started = () => begin({ gameId: 1, pieces: ['O', 'O', 'O', 'O', 'O'] });

  it('starts with the first piece of the queue', () => {
    const state = started();
    expect(state.running).toBe(true);
    expect(state.piece.type).toBe('O');
    expect(state.queue).toHaveLength(4);
  });

  it('sticks a piece only at the step after contact', () => {
    let state = { ...started(), piece: { type: 'O', rotation: 0, x: 4, y: 17 } };
    state = tick(state);
    expect(state.piece.y).toBe(18);
    expect(state.lockCount).toBe(0);
    state = tick(state);
    expect(state.lockCount).toBe(1);
    expect(state.board[19][4]).toBe('O');
  });

  it('locks immediately on a hard drop and counts cleared lines', () => {
    const board = createBoard();
    board[18] = fullRow('I').map((c, i) => (i < 2 ? 0 : c));
    board[19] = fullRow('I').map((c, i) => (i < 2 ? 0 : c));
    const state = drop({ ...started(), board, piece: { type: 'O', rotation: 0, x: 0, y: 0 } });
    expect(state.lastCleared).toBe(2);
    expect(state.board.every((line) => line.every((c) => c === 0))).toBe(true);
  });

  it('moves, rotates and soft drops the active piece only while running', () => {
    const state = started();
    expect(shift(state, 1).piece.x).toBe(5);
    expect(softDrop(state).piece.y).toBe(1);
    expect(turn({ ...state, piece: spawnPiece('T') }).piece.rotation).toBe(1);
    expect(shift(initialGame, 1)).toBe(initialGame);
    expect(turn(initialGame)).toBe(initialGame);
    expect(softDrop(initialGame)).toBe(initialGame);
    expect(drop(initialGame)).toBe(initialGame);
    expect(tick(initialGame)).toBe(initialGame);
  });

  it('is over when a new piece cannot spawn', () => {
    const board = createBoard();
    board[0][4] = 'I';
    board[1][4] = 'I';
    const over = begin({ gameId: 1, pieces: ['O'] });
    expect(over.over).toBe(false);
    const blocked = lock({ ...over, board, piece: { type: 'O', rotation: 0, x: 0, y: 5 }, queue: ['O'] });
    expect(blocked.over).toBe(true);
    expect(blocked.running).toBe(false);
  });

  it('is over when a piece locks above the field', () => {
    const state = lock({ ...started(), piece: { type: 'O', rotation: 0, x: 4, y: -1 } });
    expect(state.over).toBe(true);
  });

  it('waits for pieces when the queue is empty, then resumes', () => {
    const waiting = lock({ ...begin({ gameId: 3, pieces: ['O'] }), piece: { type: 'O', rotation: 0, x: 0, y: 18 } });
    expect(waiting.piece).toBeNull();
    expect(refill(waiting, { gameId: 99, pieces: ['T'] })).toBe(waiting);
    const resumed = refill(waiting, { gameId: 3, pieces: ['T', 'I'] });
    expect(resumed.piece.type).toBe('T');
    expect(resumed.pending).toBe(false);
  });

  it('applies penalties and loses on overflow', () => {
    const state = penalize(started(), 2);
    expect(state.board[19]).toEqual(fullRow('X'));
    const crowded = createBoard();
    crowded[0][0] = 'I';
    expect(penalize({ ...started(), board: crowded }, 1).over).toBe(true);
    expect(penalize(initialGame, 1)).toBe(initialGame);
  });

  it('lifts the active piece when the pile rises into it', () => {
    const board = createBoard();
    const state = penalize({ ...started(), board, piece: { type: 'O', rotation: 0, x: 4, y: 18 } }, 2);
    expect(state.over).toBe(false);
    expect(state.piece.y).toBe(16);
  });
});
