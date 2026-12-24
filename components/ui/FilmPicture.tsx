'use client';

import { useEffect, useRef, useState } from 'react';
import type { CardWords, FilmId } from '@/data/work-cards';
import { useLanguage } from '@/hooks/useLanguage';
import { useTheme } from '@/hooks/useTheme';
import { films, mountFilm } from '@/lib/films';
import { cn } from '@/lib/utils';

type Kit = Awaited<ReturnType<typeof mountFilm>>;

/** Upright pictures get their own still. Same rule as in sims/shared-cards/card.js: narrower than high. */
const UPRIGHT = '(max-width: 431px), (max-width: 591px) and (max-aspect-ratio: 62/100)';

/**
 * A film as the picture of a card, with its caption, its button and its hint. The still is a file and shows until the
 * film draws. three.js and the film load when the picture comes near (sims/shared-cards/card.js), stop out of sight and
 * give their memory back far away. Reduced motion gets one frame that moves only when asked.
 */
export function FilmPicture({
  id,
  words,
  className,
  onCounts,
}: {
  id: FilmId;
  words: CardWords;
  className?: string;
  /** Gets the numbers while the film counts them. */
  onCounts?: (counts: Record<string, number>) => void;
}) {
  const { language } = useLanguage();
  const { isDarkMode } = useTheme();
  const picture = useRef<HTMLDivElement>(null);
  const card = useRef<ReturnType<Kit[0]['mountCard']> | null>(null);
  const counts = useRef(onCounts);
  const [caption, setCaption] = useState({ text: '', on: false });
  const [kit, setKit] = useState<Kit | null>(null);
  const [inside, setInside] = useState(false);
  const [touched, setTouched] = useState(false);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    counts.current = onCounts;
  }, [onCounts]);

  useEffect(() => {
    const box = picture.current;
    if (!box) return;
    let gone = false, wait: ReturnType<typeof setTimeout> | undefined;
    const near = new IntersectionObserver(async ([entry]) => {
      if (!entry.isIntersecting) return;
      near.disconnect();
      const [parts, { film }] = await Promise.all([mountFilm(), films[id].film()]);
      if (gone) return;
      setKit(parts);
      const root = document.documentElement;
      card.current = parts[0].mountCard(box, {
        film,
        load: films[id].show,
        dark: root.classList.contains('dark'),
        lang: root.lang,
        on: {
          // The old line fades out before the new one comes.
          caption(text: string) {
            clearTimeout(wait);
            setCaption((c) => ({ ...c, on: false }));
            if (text) wait = setTimeout(() => setCaption({ text, on: true }), 260);
          },
          counts: (n: Record<string, number>) => counts.current?.(n),
          inside: setInside,
          touched: () => setTouched(true),
          failed: () => setFailed(true),
        },
      });
    }, { rootMargin: '250px' }); // not more: the first card must stay out of the first load
    near.observe(box);
    return () => {
      gone = true;
      clearTimeout(wait);
      near.disconnect();
      card.current?.stop();
      card.current = null;
    };
  }, [id]);

  useEffect(() => card.current?.setDark(isDarkMode), [isDarkMode]);
  useEffect(() => card.current?.setLang(language === 'NL' ? 'nl' : 'en'), [language]);

  const press = () => {
    if (inside) card.current?.show?.leave();
    else card.current?.press();
  };

  return (
    <div className={cn('film-card relative', className)}>
      <div className="frame relative">
        <div ref={picture} role="img" aria-label={words.alt} className="relative h-(--film-height) overflow-hidden bg-canvas">
          <Still name={`${id}-${language.toLowerCase()}-light`} className="dark:hidden" />
          <Still name={`${id}-${language.toLowerCase()}-dark`} className="hidden dark:block" />
        </div>
        <p
          aria-hidden="true"
          className={cn(
            'pointer-events-none absolute inset-x-3.5 top-3.5 z-[1] mx-auto w-fit rounded-xl border border-hairline bg-surface px-3.5 py-2 text-center text-sm font-[550] leading-[1.35] text-balance transition-[opacity,translate] duration-350',
            'min-[900px]:bottom-6 min-[900px]:left-6 min-[900px]:right-auto min-[900px]:top-auto min-[900px]:mx-0 min-[900px]:rounded-[14px] min-[900px]:px-[18px] min-[900px]:py-[11px] min-[900px]:text-left min-[900px]:text-[1.0625rem]',
            !caption.on && 'translate-y-1.5 opacity-0',
          )}
        >
          {(language === 'NL' && kit?.[1].dutch(caption.text)) || caption.text}
        </p>
        {!failed && (
          <button
            type="button"
            onClick={press}
            className={cn(
              'absolute bottom-3.5 left-1/2 z-[1] h-12 -translate-x-1/2 whitespace-nowrap rounded-full px-6 text-[0.9375rem] font-[650] transition-[background-color,color,scale] duration-200 active:scale-[0.97] hover:bg-ink hover:text-canvas',
              'min-[900px]:bottom-[22px] min-[900px]:left-auto min-[900px]:right-6 min-[900px]:h-[52px] min-[900px]:translate-x-0 min-[900px]:px-7 min-[900px]:text-base',
              inside ? 'bg-ink text-canvas' : 'bg-signal text-on-signal',
            )}
          >
            {inside ? (words.back ?? words.button) : words.button}
          </button>
        )}
      </div>
      {!failed && (
        <p
          aria-hidden="true"
          className={cn(
            'border-t border-hairline bg-surface px-5 pt-3.5 text-sm leading-[1.35] text-mute transition-[opacity,translate] duration-350',
            'min-[900px]:pointer-events-none min-[900px]:absolute min-[900px]:right-[250px] min-[900px]:top-[calc(var(--film-height)-70px)] min-[900px]:z-[1] min-[900px]:rounded-[14px] min-[900px]:border min-[900px]:px-[18px] min-[900px]:py-3 min-[900px]:text-[0.9375rem]',
            touched && 'min-[900px]:translate-y-1.5 min-[900px]:opacity-0',
          )}
        >
          {words.hint}
        </p>
      )}
    </div>
  );
}

/** Both themes are in the page; the hidden one is never fetched, because it is lazy and not drawn. */
function Still({ name, className }: { name: string; className: string }) {
  return (
    <picture className={className}>
      <source media={UPRIGHT} srcSet={`/images/cards/${name}-phone.webp`} />
      <img src={`/images/cards/${name}.webp`} alt="" loading="lazy" decoding="async" draggable={false} className="absolute inset-0 size-full object-cover" />
    </picture>
  );
}
