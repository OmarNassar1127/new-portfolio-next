'use client';

import Link from 'next/link';
import { useCallback, useRef } from 'react';
import { ArrowUpRight } from '@phosphor-icons/react';
import { cardWords, workCards, type WorkCard } from '@/data/work-cards';
import { useLanguage } from '@/hooks/useLanguage';
import { FilmPicture } from '@/components/ui/FilmPicture';
import { Heading, Reveal } from '@/components/ui/Reveal';
import WorkIndex from '@/components/sections/WorkIndex';

export default function Work() {
  const { t } = useLanguage();

  return (
    <section id="portfolio" className="px-4 pt-20 sm:px-6 md:pt-40 lg:px-10">
      <div className="mx-auto max-w-[1400px]">
        <header className="max-w-4xl">
          <Heading className="type-display text-[clamp(2.75rem,7.5vw,6.5rem)]">
            {t('Selected work', 'Geselecteerd werk')}
          </Heading>
          <Reveal as="p" delay={0.1} className="mt-5 max-w-[44ch] text-lg text-body md:text-xl">
            {t('What I built, and what it delivered.', 'Wat ik bouwde, en wat het opleverde.')}
          </Reveal>
        </header>

        <ol className="mt-10 flex flex-col gap-7 min-[900px]:mt-20 min-[900px]:gap-12">
          {workCards.map((card) => (
            <li key={card.id}>
              <Card card={card} />
            </li>
          ))}
        </ol>

        <WorkIndex />
      </div>
    </section>
  );
}

/** One project: a film that can be touched, what it is, its numbers, and the way to the case study. */
function Card({ card }: { card: WorkCard }) {
  const { t, language } = useLanguage();
  const words = cardWords(card, language);
  const list = useRef<HTMLDListElement>(null);

  // The film counts up to 60 times a second, so it writes the digits itself. React keeps the final value.
  const count = useCallback((counts: Record<string, number>) => {
    for (const [key, n] of Object.entries(counts)) {
      const digits = list.current?.querySelector(`[data-count="${key}"]`)?.firstChild;
      if (digits) digits.nodeValue = String(n);
    }
  }, []);

  return (
    <article aria-labelledby={`card-${card.id}`} className="overflow-hidden rounded-2xl border border-hairline bg-surface">
      <FilmPicture id={card.id} words={words} onCounts={count} />

      <div className="grid gap-[18px] px-5 pb-[22px] pt-3.5 min-[900px]:grid-cols-[minmax(0,1fr)_auto] min-[900px]:items-start min-[900px]:gap-x-14 min-[900px]:gap-y-2.5 min-[900px]:border-t min-[900px]:border-hairline min-[900px]:px-8 min-[900px]:pb-6 min-[900px]:pt-[26px]">
        <div className="min-[900px]:row-span-2">
          <h3 id={`card-${card.id}`} className="text-[clamp(1.625rem,2.7vw,2.5rem)] font-[680] leading-[1.04] tracking-[-0.03em]">
            {words.title}
          </h3>
          <p className="mt-2.5 max-w-[52ch] leading-normal text-body">{words.text}</p>
        </div>

        {/* Always three columns on a laptop, so the numbers of all cards start at the same place. */}
        <dl
          ref={list}
          className="grid grid-cols-3 gap-2 has-[>:nth-child(2):last-child]:grid-cols-2 min-[900px]:grid-cols-[repeat(3,clamp(124px,14vw,200px))]! min-[900px]:gap-6"
        >
          {words.numbers.map((n) => (
            <div key={n.key ?? n.value} className="flex min-w-0 flex-col-reverse justify-end gap-1">
              <dt className="text-sm leading-[1.35] text-mute">{n.label}</dt>
              <dd
                data-count={n.key}
                className={`whitespace-nowrap text-[clamp(2.25rem,4.6vw,4.25rem)] font-[720] leading-[0.95] tracking-[-0.045em] ${n.hot ? 'text-signal' : 'text-ink'}`}
              >
                {n.value}
                {n.after}
              </dd>
            </div>
          ))}
        </dl>

        <Link
          href={`/projects/${card.slug}/`}
          aria-label={`${t('Read the case study', 'Lees de case study')}: ${words.title}`}
          className="group -my-2 inline-flex h-11 w-fit items-center gap-1.5 text-sm font-semibold text-ink underline decoration-transparent decoration-2 underline-offset-4 transition-[text-decoration-color] duration-200 hover:decoration-signal min-[900px]:-my-3 min-[900px]:self-end min-[900px]:text-base"
        >
          {t('Read the case study', 'Lees de case study')}
          <ArrowUpRight
            weight="bold"
            aria-hidden="true"
            className="size-4 transition-transform duration-300 ease-out-expo group-hover:-translate-y-0.5 group-hover:translate-x-0.5"
          />
        </Link>

        <p className="text-[0.8125rem] leading-normal text-mute min-[900px]:col-span-full">{words.note}</p>
      </div>
    </article>
  );
}
