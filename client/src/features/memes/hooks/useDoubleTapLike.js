import { useCallback, useEffect, useRef } from 'react';

const doubleTapDelayMs = 280;

const useDoubleTapLike = ({ enabled = true, onDoubleTap, onSingleTap } = {}) => {
  const pendingTapRef = useRef(null);
  const lastTouchTapAtRef = useRef(0);

  const handlePointerUpCapture = useCallback((event) => {
    if (!enabled || event.pointerType !== 'touch') return;

    const now = performance.now();
    if (lastTouchTapAtRef.current && now - lastTouchTapAtRef.current <= doubleTapDelayMs) {
      lastTouchTapAtRef.current = 0;
      if (typeof navigator.vibrate === 'function') {
        try {
          navigator.vibrate(60);
        } catch {
          // Vibration is optional and may be blocked by the browser.
        }
      }
    } else {
      lastTouchTapAtRef.current = now;
    }
  }, [enabled]);

  const handleClickCapture = useCallback((event) => {
    if (!enabled || event.detail === 0 || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;

    if (pendingTapRef.current !== null) {
      window.clearTimeout(pendingTapRef.current);
      pendingTapRef.current = null;
      event.preventDefault();
      event.stopPropagation();
      onDoubleTap?.();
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
    onPointerUpCapture: handlePointerUpCapture,
    onClickCapture: handleClickCapture,
  };
};

export default useDoubleTapLike;
