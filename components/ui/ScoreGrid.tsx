'use client';

import { useEffect, useRef, useState } from 'react';
import { usePrefersReducedMotion } from '@/hooks/useMediaQuery';

/** The three scores of the real run: 40 at the start, 50 after one rewrite, 47 on the run after it. */
const RUNS = [40, 50, 47];
/** Which of the 50 squares are wrong first. The scores are real, the places are not. */
const WRONG = [23, 7, 41, 15, 36, 2, 29, 48, 11, 33];

/** Fifty questions as squares: orange is a wrong answer. Steps through the three runs while on screen. */
export function ScoreGrid() {
  const ref = useRef<HTMLDivElement>(null);
  const reduce = usePrefersReducedMotion();
  const [run, setRun] = useState(0);

  useEffect(() => {
    if (reduce || !ref.current) return;
    let timer: ReturnType<typeof setInterval> | undefined;
    const io = new IntersectionObserver(([e]) => {
      clearInterval(timer);
      if (e.isIntersecting) timer = setInterval(() => setRun((r) => (r + 1) % RUNS.length), 2600);
    });
    io.observe(ref.current);
    return () => { clearInterval(timer); io.disconnect(); };
  }, [reduce]);

  const wrong = new Set(WRONG.slice(0, 50 - RUNS[run]));
  return (
    <div ref={ref} className="absolute inset-0 flex items-center justify-center p-[9%]">
      <div className="grid w-full max-w-[560px] grid-cols-10 gap-[2.2%]">
        {Array.from({ length: 50 }, (_, i) => (
          <span
            key={i}
            className="aspect-square rounded-[18%] transition-[background-color,scale] duration-500 ease-out-expo"
            style={{ background: wrong.has(i) ? 'var(--signal)' : 'var(--ink)', scale: wrong.has(i) ? 0.82 : 1, transitionDelay: `${(i % 10) * 35}ms` }}
          />
        ))}
      </div>
    </div>
  );
}
