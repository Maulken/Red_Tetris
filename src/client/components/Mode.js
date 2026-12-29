import { useDispatch, useSelector } from 'react-redux';
import { requestMode } from '../actions/index.js';
import { getMode, MODES } from '../game/modes.js';
import { selectIsLeader } from '../store.js';

export default function Mode() {
  const dispatch = useDispatch();
  const name = useSelector((s) => s.room.mode);
  const waiting = useSelector((s) => s.room.status !== 'playing');
  const isLeader = useSelector(selectIsLeader);
  const { label, description } = getMode(name);
  return (
    <section className="panel mode" aria-label="Game mode">
      <h2>Mode</h2>
      {isLeader && waiting ? (
        <select aria-label="Choose a mode" value={name} onChange={(e) => dispatch(requestMode(e.target.value))}>
          {Object.entries(MODES).map(([key, mode]) => <option key={key} value={key}>{mode.label}</option>)}
        </select>
      ) : <strong>{label}</strong>}
      <p className="muted">{description}</p>
    </section>
  );
}
