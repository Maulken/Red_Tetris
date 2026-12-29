import { useSelector } from 'react-redux';
import { getMode, hidePile } from '../game/modes.js';
import useCountdown from '../hooks/useCountdown.js';
import useGravity from '../hooks/useGravity.js';
import useKeyboard from '../hooks/useKeyboard.js';
import Board from './Board.js';
import Mode from './Mode.js';
import NextPiece from './NextPiece.js';
import Opponents from './Opponents.js';
import Score from './Score.js';
import Status from './Status.js';

export default function Arena() {
  const { board, piece, running, queue, countdown, mode, lockCount } = useSelector((s) => s.game);
  const { room, player } = useSelector((s) => s.session);
  const { players, maxPlayers } = useSelector((s) => s.room);
  const { delay, hidesPile } = getMode(mode);
  useCountdown(countdown > 0);
  useKeyboard(running);
  useGravity(running, delay(lockCount));
  return (
    <main className="app">
      <header className="topbar">
        <h1>Red Tetris</h1>
        <span>{room} / {player}</span>
        {maxPlayers && <span>Players: {players.length}/{maxPlayers}</span>}
      </header>
      <div className="layout">
        <div className="play">
          <div className="field">
            <Board board={hidesPile && running ? hidePile(board) : board} piece={piece} />
            {countdown > 0 && (
              <div className="countdown" role="timer" aria-live="assertive">
                <span key={countdown}>{countdown}</span>
              </div>
            )}
          </div>
          <aside className="side">
            <section className="panel">
              <h2>Next</h2>
              <NextPiece type={queue[0]} />
            </section>
            <Score />
            <Mode />
            <Status />
          </aside>
        </div>
        <Opponents />
      </div>
    </main>
  );
}
