'use client';

import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { useLanguage } from '@/hooks/useLanguage';
import { useTheme } from '@/hooks/useTheme';

/** Most important first, in the order of ORDER in lib/sculpture-forms. Each one links to a project that shows it. */
const FORMS = [
  { slug: 'ai-qa-agents', name: ['AI agents', 'AI-agents'], line: ['Many agents, real tools, one result', 'Meerdere agents, echte tools, één resultaat'] },
  { slug: 'whatsapp-ai-business-agent', name: ['Voice and chat', 'Spraak en chat'], line: ['Agents on WhatsApp, phone and in the app', 'Agents op WhatsApp, telefoon en in de app'] },
  { slug: 'invoice-fraud-prevention-platform', name: ['Vision and risk', 'Beeld en risico'], line: ['Damage photos, number plates, fraud', 'Schadefoto’s, kentekens, fraude'] },
  { slug: 'enterprise-rag-platform', name: ['Knowledge', 'Kennis'], line: ['Search and answers over company documents', 'Zoeken en antwoorden in bedrijfsdocumenten'] },
  { slug: 'enterprise-ai-platform', name: ['Backend and servers', 'Backend en servers'], line: ['APIs, data and models on own hardware', 'API’s, data en modellen op eigen hardware'] },
  { slug: 'slouch-ai-posture-coach', name: ['Apps', 'Apps'], line: ['Web and mobile, designed and shipped', 'Web en mobiel, ontworpen en opgeleverd'] },
];

const BLEED = 0.14;

/**
 * What Omar builds, as one sculpture that keeps changing form. three.js loads once the stage is near the viewport,
 * the loop pauses offscreen, and reduced motion gets a still form that changes only when asked.
 */
export default function Sculpture({ className = '' }: { className?: string }) {
  const { t } = useLanguage();
  const { isDarkMode } = useTheme();
  const box = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const live = useRef<ReturnType<typeof import('@/lib/sculpture').createSculpture> | null>(null);
  const [form, setForm] = useState(0);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const stage = box.current, cv = canvas.current;
    if (!stage || !cv) return;
    let cancelled = false, stop: (() => void) | null = null;

    const start = async () => {
      const { createSculpture } = await import('@/lib/sculpture');
      if (cancelled) return;
      const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
      const s = createSculpture({ canvas: cv, bleed: BLEED, dark: document.documentElement.classList.contains('dark'), still, onForm: setForm });
      live.current = s;
      let frame = 0, last = performance.now();
      const loop = (now: number) => {
        // A frame's timestamp can lie before `last` on the first frame. Time never runs backwards.
        s.render(Math.max(0, Math.min(0.05, (now - last) / 1000)));
        last = now;
        frame = requestAnimationFrame(loop);
      };
      const fit = () => { s.size(cv.clientWidth, cv.clientHeight); s.render(0); };
      fit();
      setReady(true);
      const ro = new ResizeObserver(fit);
      ro.observe(cv);
      const io = new IntersectionObserver(([e]) => {
        cancelAnimationFrame(frame);
        if (!e.isIntersecting || still) return;
        last = performance.now();
        frame = requestAnimationFrame(loop);
      });
      io.observe(stage);
      const onMove = (e: PointerEvent) => {
        const r = cv.getBoundingClientRect();
        s.pointer((e.clientX - r.left) / r.width - 0.5, (e.clientY - r.top) / r.height - 0.5, true);
      };
      const onEnd = (e: PointerEvent) => { if (e.pointerType !== 'mouse') s.pointer(0, 0, false); };
      const onLeave = () => s.pointer(0, 0, false);
      window.addEventListener('pointermove', onMove, { passive: true });
      window.addEventListener('pointerup', onEnd);
      window.addEventListener('pointercancel', onEnd);
      document.documentElement.addEventListener('pointerleave', onLeave);
      stop = () => {
        cancelAnimationFrame(frame);
        ro.disconnect();
        io.disconnect();
        window.removeEventListener('pointermove', onMove);
        window.removeEventListener('pointerup', onEnd);
        window.removeEventListener('pointercancel', onEnd);
        document.documentElement.removeEventListener('pointerleave', onLeave);
        live.current = null;
        s.dispose();
      };
    };

    const gate = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return;
      gate.disconnect();
      start();
    }, { rootMargin: '200px' });
    gate.observe(stage);
    return () => { cancelled = true; gate.disconnect(); stop?.(); };
  }, []);

  useEffect(() => live.current?.setDark(isDarkMode), [isDarkMode]);

  const { slug, name, line } = FORMS[form];
  return (
    <div className={`flex flex-col ${className}`}>
      {/* a click on the form is a shortcut; the buttons below do the same for the keyboard */}
      <div ref={box} onClick={() => live.current?.next()} className="relative min-h-0 flex-1 cursor-pointer touch-pan-y">
        <canvas
          ref={canvas}
          role="img"
          aria-label={t(
            'A sculpture of steel balls that forms, in turn, a team of agents, a voice, a car, a document, servers and a phone',
            'Een sculptuur van stalen kogels die om de beurt een team van agents, een stem, een auto, een document, servers en een telefoon vormt',
          )}
          style={{ left: `${-BLEED * 100}%`, top: `${-BLEED * 100}%`, width: `${100 + BLEED * 200}%`, height: `${100 + BLEED * 200}%` }}
          className={`pointer-events-none absolute max-w-none transition-opacity duration-700 ${ready ? 'opacity-100' : 'opacity-0'}`}
        />
      </div>
      <div className="relative shrink-0 pt-2 text-center">
        <Link key={slug} href={`/projects/${slug}/`} className="hero-fade group/form inline-block px-2" style={{ animationDelay: '0.3s' }}>
          <span className="block text-[1.0625rem] font-semibold tracking-[-0.01em] text-ink underline decoration-transparent decoration-2 underline-offset-4 transition-[text-decoration-color] duration-200 group-hover/form:decoration-signal">
            {t(name[0], name[1])}
          </span>
          <span className="block text-sm text-body">{t(line[0], line[1])}</span>
        </Link>
        <div className="mt-1 flex justify-center">
          {FORMS.map((f, i) => (
            <button
              key={f.slug}
              type="button"
              aria-label={t(`Show ${f.name[0]}`, `Toon ${f.name[1]}`)}
              aria-current={i === form}
              onClick={() => live.current?.show(i)}
              className="group/tick px-1 py-3"
            >
              <span className={`block h-0.5 w-[22px] rounded-full bg-ink transition-opacity duration-300 ${i === form ? 'opacity-100' : 'opacity-20 group-hover/tick:opacity-50'}`} />
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
