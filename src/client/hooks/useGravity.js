import { useEffect } from 'react';
import { useDispatch } from 'react-redux';
import { applyGameAction, gameTick } from '../actions/index.js';

export default function useGravity(running, delay) {
  const dispatch = useDispatch();
  useEffect(() => {
    if (!running) return undefined;
    const id = setInterval(() => dispatch(applyGameAction(gameTick())), delay);
    return () => clearInterval(id);
  }, [running, delay, dispatch]);
}
