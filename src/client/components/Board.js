import { renderBoard } from '../game/board.js';

export default function Board({ board, piece }) {
  const cells = renderBoard(board, piece);
  return (
    <div className="board" aria-label="Playground" data-testid="board">
      {cells.map((line, r) =>
        line.map((cell, c) => (
          <div key={`${r}-${c}`} className={`cell cell-${cell || 'empty'}`} />
        )),
      )}
    </div>
  );
}
