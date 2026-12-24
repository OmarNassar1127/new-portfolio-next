'use client';

import type { ComponentType } from 'react';
import { workCards, type WorkCardText } from '@/data/work';
import { useLanguage } from '@/hooks/useLanguage';
import { Heading, Reveal } from '@/components/ui/Reveal';
import { WorkCard } from '@/components/work/WorkCard';
import AlsoBuilt from '@/components/work/AlsoBuilt';
import QaDashboard from '@/components/work/QaDashboard';
import WhatsappChat from '@/components/work/WhatsappChat';
import InvoiceSplit from '@/components/work/InvoiceSplit';
import TuneGrid from '@/components/work/TuneGrid';
import ToolTerminal from '@/components/work/ToolTerminal';

const SCREENS: Record<WorkCardText['id'], ComponentType> = {
  qa: QaDashboard,
  whatsapp: WhatsappChat,
  invoice: InvoiceSplit,
  tune: TuneGrid,
  terminal: ToolTerminal,
};

export default function Work() {
  const { t, language } = useLanguage();

  return (
    <section id="portfolio" className="px-4 pt-12 sm:px-6 lg:px-10 lg:pt-14">
      <div className="mx-auto max-w-[1400px]">
        <header className="mb-9 grid gap-2.5 lg:grid-cols-[1fr_auto] lg:items-end lg:gap-10">
          <Heading className="type-serif text-[clamp(3.125rem,6.6vw,5.875rem)] leading-[0.95] tracking-[-0.035em]">
            {t('Selected work', 'Geselecteerd werk')}
          </Heading>
          <Reveal as="p" delay={0.1} className="max-w-[44ch] text-[1.0625rem] text-body sm:text-[1.1875rem] lg:max-w-[32ch] lg:pb-2">
            {t('What I built, and what it delivered. Try the screens, they work.', 'Wat ik bouwde en wat het opleverde. Probeer de schermen, ze werken echt.')}
          </Reveal>
        </header>

        <div className="grid lg:grid-cols-12 lg:gap-x-6">
          {workCards.map((card) => {
            const Screen = SCREENS[card.id];
            return (
              <WorkCard key={card.id} card={card}>
                {/* A new language starts the screen again, so no half-translated conversation is left. */}
                <Screen key={language} />
              </WorkCard>
            );
          })}
        </div>

        <AlsoBuilt />
      </div>
    </section>
  );
}
