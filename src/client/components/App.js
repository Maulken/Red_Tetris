import { useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { joinRoom } from '../actions/index.js';
import { ERROR_MESSAGES, parseLocation } from '../location.js';
import Arena from './Arena.js';

const Notice = ({ children }) => <main className="notice">{children}</main>;

export default function App({ pathname = window.location.pathname }) {
  const dispatch = useDispatch();
  const target = parseLocation(pathname);
  const { status, error } = useSelector((s) => s.session);
  const room = target?.room;
  const player = target?.player;


  useEffect(() => {
    if (room && player) dispatch(joinRoom(room, player));
  }, [room, player, dispatch]);

  if (!target) {
    return (
      <Notice>
        <h1>Red Tetris</h1>
        <p>Join a game with <code>/&lt;room&gt;/&lt;player_name&gt;</code></p>
      </Notice>
    );
  }
  if (status === 'failed') {
    return (
      <Notice>
        <h1>Red Tetris</h1>
        <p>{ERROR_MESSAGES[error] ?? 'Unable to join the game.'}</p>
        <button type="button" onClick={() => dispatch(joinRoom(room, player))}>Retry</button>
      </Notice>
    );
  }
  return <Arena />;
}
