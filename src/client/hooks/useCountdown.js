import { useEffect } from 'react';
import { useDispatch } from 'react-redux';
import { applyGameAction, countdownTick } from '../actions/index.js';

// Counts the seconds down until the game starts. A single interval is used, since
// chained timeouts would accumulate the delays browsers add in background tabs.
export default function useCountdown(active) {
  const dispatch = useDispatch();
  useEffect(() => {
    if (!active) return undefined;
    const id = setInterval(() => dispatch(applyGameAction(countdownTick())), 1000);
    return () => clearInterval(id);
  }, [active, dispatch]);
}
