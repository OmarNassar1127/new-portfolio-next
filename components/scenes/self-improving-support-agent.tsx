'use client';

/**
 * The hill-climb replay: one self-contained page in public/sims (source in ~/projects/hillclimb-demo),
 * replaying a real run where a coach rewrites a support agent's instructions round by round.
 */
import type { Project } from '@/data/projects';

export default function SelfImprovingSupportAgentScene({ project, className }: { project: Project; className?: string }) {
  return (
    <div className={`${className ?? ''} relative aspect-[9/15]! overflow-hidden bg-[#f7f4ee] md:aspect-video!`}>
      <iframe
        src="/sims/hillclimb.html"
        title={`${project.title}: replay of a real run. A grader scores 50 customer questions, a coach rewrites the agent's instructions, and the score climbs from 40 to 50.`}
        loading="lazy"
        className="absolute inset-0 size-full border-0"
      />
      <a
        href="/sims/hillclimb.html"
        target="_blank"
        rel="noopener"
        className="absolute bottom-3 right-3 rounded-full bg-white/90 px-3 py-1.5 font-mono text-[11px] text-ink shadow-sm"
      >
        Full screen
      </a>
    </div>
  );
}
