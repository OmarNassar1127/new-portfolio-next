'use client';

import { useEffect, useRef, useState, type CSSProperties } from 'react';
import type { Project } from '@/data/projects';
import { ProjectScene } from '@/components/scenes';
import { ScoreGrid } from '@/components/ui/ScoreGrid';
import { usePrefersReducedMotion } from '@/hooks/useMediaQuery';
import { cn } from '@/lib/utils';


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

  useEffect(() => {
    if (!ref.current) return;
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { setNear(true); io.disconnect(); } }, { rootMargin: project.slug === 'ai-qa-agents' ? '250px' : '700px' }); // the rig is the heavy one: never part of the first load
    io.observe(ref.current);
    return () => io.disconnect();
  }, [project.slug]);

  return (
    // The card is one link and its text says what the scene shows, so the scene itself is decoration here.
    <div
      ref={ref}
      aria-hidden="true"
      style={{ '--scene-zoom': ZOOM[project.slug] ?? '1' } as CSSProperties}
      className={cn('work-visual relative overflow-hidden bg-[var(--cover-paper)]', className)}
    >
      {project.slug === 'ai-qa-agents' ? (
        <QaRig near={near} />
      ) : (
        near && (project.slug === 'self-improving-support-agent'
          ? <ScoreGrid />
          : <ProjectScene project={project} className="absolute! inset-0 size-full" />)
      )}
    </div>
  );
}

/** The QA rig is a three.js page of its own (sims/qa-rig-card). A still holds its place until it draws, and stays for reduced motion. */
function QaRig({ near }: { near: boolean }) {
  const reduce = usePrefersReducedMotion();
  const frame = useRef<HTMLIFrameElement>(null);
  const [live, setLive] = useState(false);
  const [rested, setRested] = useState(false);

  // Starting the rig blocks the page for a moment, so it waits until the visitor stops scrolling.
  useEffect(() => {
    if (!near || rested) return;
    let timer = setTimeout(() => setRested(true), 250);
    const onScroll = () => { clearTimeout(timer); timer = setTimeout(() => setRested(true), 250); };
    addEventListener('scroll', onScroll, { passive: true });
    return () => { clearTimeout(timer); removeEventListener('scroll', onScroll); };
  }, [near, rested]);

  useEffect(() => {
    const onMessage = (e: MessageEvent) => {
      if (e.data === 'qa-rig-card' && e.source === frame.current?.contentWindow) setLive(true);
    };
    addEventListener('message', onMessage);
    return () => removeEventListener('message', onMessage);
  }, []);

  return (
    <>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/images/scenes/qa-rig.webp" alt="" loading="lazy" className="absolute inset-0 size-full object-cover" />
      {rested && !reduce && (
        <iframe
          ref={frame}
          src="/sims/qa-rig-card.html"
          title=""
          tabIndex={-1}
          className={cn('pointer-events-none absolute inset-0 size-full border-0 transition-opacity duration-500', live ? 'opacity-100' : 'opacity-0')}
        />
      )}
    </>
  );
}
