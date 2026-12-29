import { useSelector } from 'react-redux';
import Spectrum from './Spectrum.js';

export default function Opponents() {
  const players = useSelector((s) => s.room.players);
  const me = useSelector((s) => s.session.player);
  const others = players.filter((p) => p.name !== me);
  return (
    <section className="panel opponents" aria-label="Opponents">
      <h2>Opponents</h2>
      {others.length === 0 && <p className="muted">No opponent yet.</p>}
      {others.map((p) => (
        <div key={p.name} className={`opponent ${p.alive ? '' : 'eliminated'}`}>
          <div>
            <div className="name">{p.name}</div>
            <div>{p.score ?? 0} pts</div>
            <div className="tag">{p.leader ? 'leader' : ''}</div>
          </div>
          <Spectrum name={p.name} heights={p.spectrum} />
        </div>
      ))}
    </section>
  );
}
