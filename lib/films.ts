import type { FilmId } from '@/data/work-cards';

/**
 * The films of the project cards (sims/). Everything here loads on demand: first the small part that mounts a film, and
 * three.js with the film itself when the card is near. three.js is the same file the hero sculpture uses.
 */
export const mountFilm = () => Promise.all([import('@/sims/shared-cards/card.js'), import('@/sims/shared-cards/captions-nl.js')]);

export const films: Record<FilmId, { film: () => Promise<{ film: unknown }>; show: () => Promise<unknown> }> = {
  'qa-swarm': { film: () => import('@/sims/qa-swarm/film.js'), show: () => import('@/sims/qa-swarm/show.js') },
  inapp: { film: () => import('@/sims/inapp/film.js'), show: () => import('@/sims/inapp/show.js') },
  tuning: { film: () => import('@/sims/tuning/film.js'), show: () => import('@/sims/tuning/show.js') },
  fraud: { film: () => import('@/sims/fraud/film.js'), show: () => import('@/sims/fraud/show.js') },
  medical: { film: () => import('@/sims/medical/film.js'), show: () => import('@/sims/medical/show.js') },
  voice: { film: () => import('@/sims/voice/film.js'), show: () => import('@/sims/voice/show.js') },
};
