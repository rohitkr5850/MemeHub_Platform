import { useCallback, useEffect, useRef } from 'react';

const doubleTapDelayMs = 280;

const useDoubleTapLike = ({ enabled = true, onDoubleTap, onSingleTap } = {}) => {
  const pendingTapRef = useRef(null);
  const pointerTypeRef = useRef('mouse');

  const handlePointerDownCapture = useCallback((event) => {
    pointerTypeRef.current = event.pointerType || 'mouse';
  }, []);

  const handleClickCapture = useCallback((event) => {
    if (!enabled || event.detail === 0 || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;

    if (pendingTapRef.current !== null) {
      window.clearTimeout(pendingTapRef.current);
      pendingTapRef.current = null;
      event.preventDefault();
      event.stopPropagation();
      onDoubleTap?.();

      if (pointerTypeRef.current === 'touch' && typeof navigator.vibrate === 'function') {
        try {
          navigator.vibrate(35);
        } catch {
          // Vibration is optional and may be blocked by the browser.
        }
      }
      return;
    }

    if (onSingleTap) {
      event.preventDefault();
      event.stopPropagation();
    }
    pendingTapRef.current = window.setTimeout(() => {
      pendingTapRef.current = null;
      onSingleTap?.();
    }, doubleTapDelayMs);
  }, [enabled, onDoubleTap, onSingleTap]);

  useEffect(() => () => {
    if (pendingTapRef.current !== null) window.clearTimeout(pendingTapRef.current);
  }, []);

  return {
    onPointerDownCapture: handlePointerDownCapture,
    onClickCapture: handleClickCapture,
  };
};

export default useDoubleTapLike;
