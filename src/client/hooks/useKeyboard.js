import { useEffect } from 'react';
import { useDispatch } from 'react-redux';
import { applyGameAction, pieceHardDrop, pieceRotate, pieceShift, pieceSoftDrop } from '../actions/index.js';

const KEY_ACTIONS = {
  ArrowLeft: { create: () => pieceShift(-1), repeatable: true },
  ArrowRight: { create: () => pieceShift(1), repeatable: true },
  ArrowDown: { create: pieceSoftDrop, repeatable: true },
  ArrowUp: { create: pieceRotate, repeatable: false },
  ' ': { create: pieceHardDrop, repeatable: false },
};

export default function useKeyboard(enabled) {
  const dispatch = useDispatch();
  useEffect(() => {
    if (!enabled) return undefined;
    const onKeyDown = (event) => {
      const binding = KEY_ACTIONS[event.key];
      if (!binding) return;
      event.preventDefault();
      if (event.repeat && !binding.repeatable) return;
      dispatch(applyGameAction(binding.create()));
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [enabled, dispatch]);
}
