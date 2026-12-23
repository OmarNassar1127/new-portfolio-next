'use client';

import Image from 'next/image';
import { useEffect, useRef } from 'react';
import { motion, useScroll, useTransform } from 'motion/react';
import { ArrowDown, DownloadSimple } from '@phosphor-icons/react';
import { personal } from '@/data/personal';
import { useLanguage } from '@/hooks/useLanguage';
import { usePrefersReducedMotion } from '@/hooks/useMediaQuery';
import { MagneticLink, buttonStyles } from '@/components/ui/Button';
import { cn } from '@/lib/utils';
import { startHealingName } from '@/lib/healing-name';
import Sculpture from '@/components/three/Sculpture';

const inlineLink =
  'underline decoration-hairline-strong decoration-[0.07em] underline-offset-[0.16em] transition-[text-decoration-color] duration-200 hover:decoration-signal';

/** Phones: three buttons on one line, so the sculpture and the name fit the first screen. */
const compact = 'max-sm:h-11 max-sm:px-4 max-sm:text-sm';

export default function Hero() {
  const { t } = useLanguage();
  const reduce = usePrefersReducedMotion();
  const ref = useRef<HTMLElement>(null);
  const nameRef = useRef<HTMLHeadingElement>(null);
  const dotRef = useRef<HTMLSpanElement>(null);

  // Once the letters have risen, the name becomes breakable and self-healing.
  useEffect(() => {
    const host = ref.current, name = nameRef.current, base = dotRef.current;
    if (!host || !name || !base || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    let stop: (() => void) | null = null, cancelled = false;
    const letters = [...name.querySelectorAll<HTMLElement>('[data-glyph]')];
    const settled = letters.flatMap((el) => el.getAnimations().map((a) => a.finished.catch(() => undefined)));
    Promise.all([document.fonts.ready, ...settled]).then(() => {
      if (cancelled) return;
      const css = () => getComputedStyle(document.documentElement);
      stop = startHealingName({
        host, name, base, letters,
        ink: () => css().getPropertyValue('--ink').trim(),
        signal: () => css().getPropertyValue('--signal').trim(),
      });
    });
    return () => { cancelled = true; stop?.(); };
  }, []);

  // Hand-off to the work section: copy fades and lifts, the name drifts up slower.
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start start', 'end start'] });
  const copyOpacity = useTransform(scrollYProgress, [0, 0.45], [1, 0]);
  const copyY = useTransform(scrollYProgress, [0, 1], ['0%', '-40%']);
  const nameY = useTransform(scrollYProgress, [0, 1], ['0%', '-22%']);

  return (
    <section
      id="about"
      ref={ref}
      className="relative flex min-h-[100dvh] flex-col justify-between overflow-hidden px-4 pb-5 pt-24 sm:px-6 lg:px-10 lg:pb-8"
    >
      <motion.div
        style={reduce ? undefined : { opacity: copyOpacity, y: copyY }}
        className="mx-auto w-full max-w-[1400px] pt-2 sm:pt-12 lg:pt-16"
      >
        <p className="hero-fade inline-flex items-center gap-2.5 font-mono text-xs text-body" style={{ animationDelay: '0.35s' }}>
          <span ref={dotRef} className="relative flex size-2" aria-hidden="true">
            <span className="absolute inset-0 animate-ping rounded-full bg-signal opacity-60" />
            <span className="relative size-2 rounded-full bg-signal" />
          </span>
          {t('Open to a permanent role in the Netherlands', 'Open voor een vaste baan in Nederland')}
        </p>

        {/* No entrance animation: this sentence is the LCP element, so it paints immediately. */}
        <p
          className="mt-4 max-w-[29ch] sm:mt-6 text-[clamp(1.375rem,2.25vw,2rem)] font-medium leading-[1.2] tracking-[-0.022em] text-body"
        >
          {t('AI engineer and full-stack developer at ', 'AI engineer en full-stack developer bij ')}
          <a href="https://vloto.nl" target="_blank" rel="noopener noreferrer" className={`text-ink ${inlineLink}`}>
            Vloto
          </a>
          {t(', founder of ', ', oprichter van ')}
          <a href={personal.virelio.site} target="_blank" rel="noopener noreferrer" className={`text-ink ${inlineLink}`}>
            Virelio
          </a>
          .{' '}
          <span className="text-ink">{t('I build AI that ships, not demos.', 'Ik bouw AI die levert, geen demo’s.')}</span>
        </p>

        <p className="hero-fade mt-3 text-base sm:mt-4 text-body" style={{ animationDelay: '0.45s' }}>
          {t('Speaks Dutch, Spanish and English.', 'Spreekt Nederlands, Spaans en Engels.')}
        </p>

        <div className="hero-fade mt-5 flex flex-wrap gap-2 sm:mt-8 sm:gap-3" style={{ animationDelay: '0.5s' }}>
          <MagneticLink href="#portfolio" variant="primary" className={compact}>
            {t('See the work', 'Bekijk het werk')}
            <ArrowDown weight="bold" aria-hidden="true" className="size-4 max-sm:hidden" />
          </MagneticLink>
          <a href={personal.cv} download className={cn(buttonStyles('secondary'), compact)}>
            {t('Download CV', 'Download cv')}
            <DownloadSimple weight="bold" aria-hidden="true" className="size-4 max-sm:hidden" />
          </a>
          <a href={`mailto:${personal.email}`} className={cn(buttonStyles('secondary'), compact)}>
            {t('Email me', 'Mail me')}
          </a>
        </div>
      </motion.div>

      <motion.div
        style={reduce ? undefined : { opacity: copyOpacity }}
        className="relative mx-auto mt-4 h-[min(86vw,440px)] sm:mt-8 w-full max-w-[560px] lg:absolute lg:bottom-[calc(min((100vw-5rem)/8,11.4rem)*0.86+3.25rem)] lg:right-[max(2.5rem,calc((100vw-1400px)/2))] lg:top-24 lg:mt-0 lg:h-auto lg:w-[min(50vw,740px)] lg:max-w-none"
      >
        <Sculpture className="size-full" />
      </motion.div>

      <motion.h1
        ref={nameRef}
        style={reduce ? undefined : { y: nameY }}
        className="relative mx-auto mt-5 w-full touch-pan-y sm:mt-10 lg:mt-16 max-w-[1400px] type-hero text-[20.5vw] text-ink sm:text-[17vw] lg:text-[min(calc((100vw-5rem)/8),11.4rem)]"
      >
        <span className="sr-only">Omar Nassar</span>
        <span aria-hidden="true" className="flex flex-wrap items-center gap-x-[0.1em]">
          <Letters word="Omar" offset={0} />
          <Portrait />
          <Letters word="Nassar" offset={4} />
        </span>
      </motion.h1>
    </section>
  );
}

/** Each glyph rises out of its line on load: the name is the first thing that moves. */
function Letters({ word, offset }: { word: string; offset: number }) {
  return (
    <span className="inline-flex overflow-hidden pb-[0.05em] pt-[0.03em]">
      {word.split('').map((char, i) => (
        <span key={i} data-glyph className="hero-rise inline-block" style={{ animationDelay: `${0.05 + (offset + i) * 0.045}s` }}>
          {char}
        </span>
      ))}
    </span>
  );
}

/** Memoji chip set inside the name. Waves by default, opens the laptop on hover. */
function Portrait() {

  return (
    <span
      style={{ animationDelay: '0.45s' }}
      className="hero-pop group/portrait relative inline-block h-[0.72em] w-[1.28em] shrink-0 overflow-hidden rounded-full bg-[#050505] ring-1 ring-hairline-strong"
    >
      <Image
        src="/images/me.webp"
        alt=""
        fill
        priority
        sizes="(min-width: 1024px) 15vw, 30vw"
        className="object-cover object-[50%_28%] transition-opacity duration-300 group-hover/portrait:opacity-0"
      />
      <Image
        src="/images/me2.webp"
        alt=""
        fill
        sizes="(min-width: 1024px) 15vw, 30vw"
        className="object-cover object-[50%_40%] opacity-0 transition-opacity duration-300 group-hover/portrait:opacity-100"
      />
    </span>
  );
}
