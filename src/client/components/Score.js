import { useSelector } from 'react-redux';
import { selectMe } from '../store.js';

export default function Score() {
  const me = useSelector(selectMe);
  return (
    <section className="panel" aria-label="Score">
      <h2>Score</h2>
      <div className="score" data-testid="score">{me?.score ?? 0}</div>
      <div className="muted">Lines: {me?.lines ?? 0}</div>
    </section>
  );
}
