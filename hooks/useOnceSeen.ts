import { useEffect, useEffectEvent, type RefObject } from 'react';

/**
 * Runs `onSeen` once, when most of the element is on screen. Never under reduced motion:
 * what it starts is a replay, and the resting state already shows everything.
 */
export function useOnceSeen(ref: RefObject<HTMLElement | null>, onSeen: () => void) {
  const seen = useEffectEvent(onSeen);

  useEffect(() => {
    if (!ref.current || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const io = new IntersectionObserver((entries) => {
      if (!entries.some((entry) => entry.isIntersecting)) return;
      io.disconnect();
      seen();
    }, { threshold: 0.55 });
    io.observe(ref.current);
    return () => io.disconnect();
  }, [ref]);
}
