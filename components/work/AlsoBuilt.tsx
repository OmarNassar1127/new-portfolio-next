'use client';

import Link from 'next/link';
import { ArrowRight, ArrowUpRight } from '@phosphor-icons/react';
import { alsoBuilt } from '@/data/work';
import { personal } from '@/data/personal';
import { projects } from '@/data/projects';
import { useLanguage } from '@/hooks/useLanguage';
import { buttonStyles } from '@/components/ui/Button';

/** Under the big cards: five more projects, one line each. */
export default function AlsoBuilt() {
  const { t } = useLanguage();

  return (
    <div className="mt-24 pb-20 md:pb-24 lg:mt-6 lg:pb-32">
      <h3 className="type-serif text-[clamp(2.25rem,3.9vw,3.625rem)]">{t('Also built', 'Ook gebouwd')}</h3>
      <ul className="mt-5 divide-y divide-hairline border-y border-hairline lg:mt-8">
        {alsoBuilt.map((project) => (
          <li key={project.slug}>
            <Link
              href={`/projects/${project.slug}/`}
              className="group grid gap-x-6 gap-y-1 py-[1.125rem] lg:grid-cols-[5fr_6fr_2fr] lg:items-baseline lg:py-[1.375rem]"
            >
              <span className="type-serif text-2xl transition-colors group-hover:text-signal-ink lg:text-3xl">{t(project.name.en, project.name.nl)}</span>
              <span className="text-base text-body lg:text-[1.0625rem]">{t(project.line.en, project.line.nl)}</span>
              <span className="flex items-center gap-1.5 text-sm text-body lg:justify-end lg:text-[0.9375rem]">
                {t(project.meta.en, project.meta.nl)}
                <ArrowUpRight weight="bold" aria-hidden="true" className="size-3.5 text-ink transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
              </span>
            </Link>
          </li>
        ))}
      </ul>

      <p className="mt-8 text-[1.0625rem] text-body">{t('Email is the fastest way to reach me.', 'Mailen is de snelste manier om me te bereiken.')}</p>
      <div className="mt-3 flex flex-wrap gap-3">
        <a href={`mailto:${personal.email}`} className={buttonStyles('primary')}>
          {t('Email me', 'Mail me')}
        </a>
        <Link href="/projects/" className={buttonStyles('secondary')}>
          {t(`All ${projects.length} projects`, `Alle ${projects.length} projecten`)}
          <ArrowRight weight="bold" aria-hidden="true" className="size-4" />
        </Link>
      </div>
    </div>
  );
}
