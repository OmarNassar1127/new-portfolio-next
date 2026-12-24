'use client';

import { cardBySlug, cardWords } from '@/data/work-cards';
import type { Project } from '@/data/projects';
import { useLanguage } from '@/hooks/useLanguage';
import { FilmPicture } from '@/components/ui/FilmPicture';
import { cn } from '@/lib/utils';

/** The film of the home page card, as the picture of the case study. */
export default function InAppAgentScene({ project, className }: { project: Project; className?: string }) {
  const { language } = useLanguage();
  const card = cardBySlug(project.slug)!;

  // The film has its own height, made for its button and captions, so the aspect of the other scenes does not apply.
  return (
    <div className={cn(className, 'aspect-auto overflow-hidden border border-hairline bg-surface max-[899px]:pb-3.5 md:aspect-auto')}>
      <FilmPicture id={card.id} words={cardWords(card, language)} />
    </div>
  );
}
