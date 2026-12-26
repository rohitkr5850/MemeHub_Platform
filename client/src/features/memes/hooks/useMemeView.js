import { useCallback, useEffect, useRef, useState } from 'react';

import { recordMemeView } from '@/features/memes/services/memeService';

const VISITOR_ID_KEY = 'memehub:visitor-id';
let memoryVisitorId = '';

function createVisitorId() {
  if (globalThis.crypto?.randomUUID) return globalThis.crypto.randomUUID();
  if (globalThis.crypto?.getRandomValues) {
    const bytes = new Uint8Array(16);
    globalThis.crypto.getRandomValues(bytes);
    return Array.from(bytes, (value) => value.toString(16).padStart(2, '0')).join('');
  }
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}-${Math.random().toString(36).slice(2)}`;
}

function getVisitorId() {
  try {
    const stored = window.localStorage.getItem(VISITOR_ID_KEY);
    if (stored) return stored;
    const visitorId = createVisitorId();
    window.localStorage.setItem(VISITOR_ID_KEY, visitorId);
    return visitorId;
  } catch {
    memoryVisitorId ||= createVisitorId();
    return memoryVisitorId;
  }
}

export default function useMemeView({ memeId, creatorId, viewerId, initialViews = 0 }) {
  const [target, setTarget] = useState(null);
  const [views, setViews] = useState(Number(initialViews) || 0);
  const recordedRef = useRef(false);
  const targetRef = useCallback((node) => setTarget(node), []);

  useEffect(() => {
    setViews(Number(initialViews) || 0);
    recordedRef.current = false;
  }, [memeId, initialViews]);

  useEffect(() => {
    if (!target || !memeId || recordedRef.current) return undefined;
    if (viewerId && creatorId && String(viewerId) === String(creatorId)) return undefined;
    if (typeof IntersectionObserver === 'undefined') return undefined;

    let visibilityTimer;
    let disposed = false;
    const record = async () => {
      if (disposed || recordedRef.current) return;
      recordedRef.current = true;
      try {
        const result = await recordMemeView(memeId, getVisitorId());
        if (!disposed && Number.isFinite(Number(result?.views))) setViews(Number(result.views));
      } catch {
        // A failed request can be attempted again after this image leaves and re-enters view.
        recordedRef.current = false;
      }
    };

    const observer = new IntersectionObserver(([entry]) => {
      window.clearTimeout(visibilityTimer);
      if (entry?.isIntersecting && entry.intersectionRatio >= 0.5) {
        visibilityTimer = window.setTimeout(record, 900);
      }
    }, { threshold: [0, 0.5, 1] });
    observer.observe(target);

    return () => {
      disposed = true;
      window.clearTimeout(visibilityTimer);
      observer.disconnect();
    };
  }, [creatorId, memeId, target, viewerId]);

  return { viewTargetRef: targetRef, views };
}
