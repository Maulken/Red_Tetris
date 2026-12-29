import { getMatrix } from '../game/pieces.js';

export default function NextPiece({ type }) {
  if (!type) return <div className="next" data-testid="next" />;
  const matrix = getMatrix(type, 0);
  return (
    <div
      className="next"
      data-testid="next"
      style={{ gridTemplateColumns: `repeat(${matrix[0].length}, 1fr)` }}
    >
      {matrix.map((line, r) =>
        line.map((filled, c) => (
          <div key={`${r}-${c}`} className={`cell ${filled ? `cell-${type}` : ''}`} />
        )),
      )}
    </div>
  );
}
