'use client';

import Link from 'next/link';
import { ArrowDown, ArrowUpRight } from '@phosphor-icons/react';
import type { WorkCardText } from '@/data/work';
import { useLanguage } from '@/hooks/useLanguage';
import { cn } from '@/lib/utils';

const SPAN = { 12: 'lg:col-span-12', 7: 'lg:col-span-7', 5: 'lg:col-span-5' };

const linkStyle =
  'group/link inline-flex min-h-11 items-center gap-1.5 whitespace-nowrap font-semibold text-ink transition-colors hover:text-signal-ink';
const arrowStyle = 'size-4 transition-transform duration-300 ease-out-expo group-hover/link:-translate-y-0.5 group-hover/link:translate-x-0.5';

/** The frame all five cards share: name, result, the working screen, how it was measured. */
export function WorkCard({ card, children }: { card: WorkCardText; children: React.ReactNode }) {
  const { t } = useLanguage();
  const wide = card.span === 12;

  return (
    // Four subgrid rows, so two cards next to each other line up part by part.
    <article className={cn('grid min-w-0 content-start pb-[4.5rem] last:pb-0 lg:row-span-4 lg:grid-rows-subgrid lg:pb-28', SPAN[card.span])}>
      <header className="flex flex-wrap items-baseline gap-x-2.5 gap-y-0.5 text-[0.9375rem]">
        <h3 className="font-semibold tracking-[-0.01em]">{t(card.name.en, card.name.nl)}</h3>
        <span className="text-body">{t(card.meta.en, card.meta.nl)}</span>
      </header>

      <p
        className={cn(
          'mt-2.5 type-serif text-balance text-[clamp(1.8125rem,2.55vw,2.375rem)]',
          wide && 'lg:max-w-[21.5em] lg:text-[clamp(2.75rem,3.9vw,3.625rem)] lg:leading-[1.06]',
          card.span === 7 && 'lg:max-w-[15.5em]',
        )}
      >
        {t(card.result.en, card.result.nl)}
      </p>

      <div className={cn('relative mt-[1.375rem] flex min-w-0 flex-col overflow-hidden rounded-2xl', wide && 'lg:mt-7')}>{children}</div>

      <footer className="mt-4 text-[0.9375rem] text-body">
        <p className="max-w-[62ch]">{t(card.how.en, card.how.nl)}</p>
        <p className="max-w-[72ch] text-sm">{t(card.note.en, card.note.nl)}</p>
        <div className="mt-2.5 flex flex-wrap gap-x-[1.375rem]">
          {card.links.map(({ label, href }) => {
            const text = t(label.en, label.nl);
            if (href.startsWith('/projects/')) {
              return (
                <Link key={href} href={href} className={linkStyle}>
                  {text}
                  <ArrowUpRight weight="bold" aria-hidden="true" className={arrowStyle} />
                </Link>
              );
            }
            const Icon = href.startsWith('#') ? ArrowDown : ArrowUpRight;
            return (
              <a key={href} href={href} className={linkStyle} {...(href.startsWith('#') ? {} : { target: '_blank', rel: 'noopener noreferrer' })}>
                {text}
                <Icon weight="bold" aria-hidden="true" className={href.startsWith('#') ? 'size-4' : arrowStyle} />
              </a>
            );
          })}
        </div>
      </footer>
    </article>
  );
}
