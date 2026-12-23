'use client';

import { useEffect, useRef, useState, type CSSProperties } from 'react';
import type { Project } from '@/data/projects';
import { ProjectScene } from '@/components/scenes';
import { ScoreGrid } from '@/components/ui/ScoreGrid';
import { cn } from '@/lib/utils';

/** Two scenes are a whole page of their own (public/sims), too heavy for a card: a still, and a small grid. */
const STILLS: Record<string, string> = { 'ai-qa-agents': '/images/scenes/qa-rig.webp' };

/** A scene is framed for a full-width hero. In a card it is drawn larger, so its parts stay readable. */
const ZOOM: Record<string, string> = {
  'invoice-fraud-prevention-platform': '1.15',
  'whatsapp-ai-business-agent': '1.4',
  'medical-technical-file-builder': '1.4',
  'ai-customer-support': '1.12',
};

/** The picture on a Selected work card: the project's own scene, loaded only when the card comes near. */
export function WorkVisual({ project, className }: { project: Project; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const [near, setNear] = useState(false);
  const still = STILLS[project.slug];

  useEffect(() => {
    if (still || !ref.current) return;
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { setNear(true); io.disconnect(); } }, { rootMargin: '700px' });
    io.observe(ref.current);
    return () => io.disconnect();
  }, [still]);

  return (
    // The card is one link and its text says what the scene shows, so the scene itself is decoration here.
    <div
      ref={ref}
      aria-hidden="true"
      style={{ '--scene-zoom': ZOOM[project.slug] ?? '1' } as CSSProperties}
      className={cn('work-visual relative overflow-hidden bg-[var(--cover-paper)]', className)}
    >
      {still ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={still} alt="" loading="lazy" className="absolute inset-0 size-full object-cover" />
      ) : (
        near && (project.slug === 'self-improving-support-agent'
          ? <ScoreGrid />
          : <ProjectScene project={project} className="absolute! inset-0 size-full" />)
      )}
    </div>
  );
}
