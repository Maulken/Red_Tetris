import { useDispatch, useSelector } from 'react-redux';
import { requestStart, requestStop } from '../actions/index.js';
import { selectIsLeader } from '../store.js';

export default function Status() {
  const dispatch = useDispatch();
  const isLeader = useSelector(selectIsLeader);
  const roomStatus = useSelector((s) => s.room.status);
  const winner = useSelector((s) => s.room.winner);
  const over = useSelector((s) => s.game.over);
  const starting = useSelector((s) => s.game.countdown > 0);
  const notice = useSelector((s) => s.session.notice);
  const connected = useSelector((s) => s.session.status === 'joined');

  if (!connected) return <section className="panel">Connection lost.</section>;
  return (
    <section className="panel" aria-label="Game status">
      <h2>Status</h2>
      {winner && <p className="winner">Winner: {winner}</p>}
      {notice && <p className="muted">{notice}</p>}
      {roomStatus === 'playing' && starting && <p>Get ready!</p>}
      {roomStatus === 'playing' && !starting && <p>{over ? 'You are out. Waiting for the end.' : 'Game in progress.'}</p>}
      {roomStatus === 'playing' && isLeader && (
        <button type="button" className="secondary" onClick={() => dispatch(requestStop())}>End game</button>
      )}
      {roomStatus !== 'playing' && isLeader && (
        <button type="button" onClick={() => dispatch(requestStart())}>Start game</button>
      )}
      {roomStatus !== 'playing' && !isLeader && <p className="muted">Waiting for the leader to start.</p>}
    </section>
  );
}
