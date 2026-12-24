'use client';

import { useEffect, useRef, useState } from 'react';
import { FIRST_INDEX, FIRST_QUESTION, QUESTIONS_URL, RUNS, type HillclimbQuestion } from '@/data/hillclimb';
import { useLanguage } from '@/hooks/useLanguage';
import { useOnceSeen } from '@/hooks/useOnceSeen';
import { cn } from '@/lib/utils';
import s from './TuneGrid.module.css';

const right = (run: number, question: number) => RUNS[run][question] === '1';
const score = (run: number) => RUNS[run].split('1').length - 1;
/** The grid is one tab stop; the arrow keys walk over it. */
const ARROWS: Record<string, number> = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -10, ArrowDown: 10 };

/** The three scores are the switch, the squares are the 50 real questions with their real answers. */
export default function TuneGrid() {
  const { t } = useLanguage();
  const [run, setRun] = useState(0);
  const [picked, setPicked] = useState(FIRST_INDEX);
  const [questions, setQuestions] = useState<HillclimbQuestion[]>();
  const [failed, setFailed] = useState(false);
  const card = useRef<HTMLDivElement>(null);
  const touched = useRef(false);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);

  // The other 49 questions, when the card comes near.
  useEffect(() => {
    if (!card.current) return;
    const io = new IntersectionObserver((entries) => {
      if (!entries.some((entry) => entry.isIntersecting)) return;
      io.disconnect();
      fetch(QUESTIONS_URL)
        .then((response) => (response.ok ? response.json() : Promise.reject(new Error(String(response.status)))))
        .then(setQuestions, () => setFailed(true));
    }, { rootMargin: '800px' });
    io.observe(card.current);
    return () => io.disconnect();
  }, []);

  useEffect(() => () => clearTimeout(timer.current), []);
  useOnceSeen(card, () => { timer.current = setTimeout(() => { if (!touched.current) setRun(1); }, 600); });

  const labels = [t('First instructions', 'Eerste instructies'), t('After its rewrite', 'Na zijn herschrijving'), t('Run again', 'Nog een keer')];
  const question = picked === FIRST_INDEX ? FIRST_QUESTION : questions?.[picked];

  return (
    <div ref={card} className={s.card}>
      <div className={s.left}>
        <div className={s.runs} role="group" aria-label={t('Choose a run', 'Kies een run')}>
          {labels.map((label, i) => (
            <button key={label} type="button" aria-pressed={i === run} onClick={() => { touched.current = true; setRun(i); }}>
              <b>{score(i)}</b><span>{label}</span>
            </button>
          ))}
        </div>
        <div
          className={s.grid}
          role="group"
          aria-label={t('The 50 questions. Choose one with the arrow keys to read the answers.', 'De 50 vragen. Kies er een met de pijltjestoetsen om de antwoorden te lezen.')}
          onKeyDown={(event) => {
            const to = picked + (ARROWS[event.key] ?? NaN);
            if (!(to >= 0 && to < 50)) return;
            event.preventDefault();
            touched.current = true;
            setPicked(to);
            (event.currentTarget.children[to] as HTMLElement).focus();
          }}
        >
          {Array.from(RUNS[0], (_, i) => {
            const wrong = !right(run, i), fixed = !wrong && !right(0, i);
            const state = wrong ? t('wrong', 'fout') : fixed ? t('fixed', 'verbeterd') : t('right', 'goed');
            return (
              <button
                key={i}
                type="button"
                tabIndex={i === picked ? 0 : -1}
                aria-pressed={i === picked}
                aria-label={t(`Question ${i + 1}, ${state}`, `Vraag ${i + 1}, ${state}`)}
                className={cn(wrong && s.wrong, fixed && s.fixed)}
                onClick={() => { touched.current = true; setPicked(i); }}
              >
                <i style={{ '--wave': `${(i % 10) * 45 + Math.floor(i / 10) * 25}ms` } as React.CSSProperties} />
              </button>
            );
          })}
        </div>
        <p className={s.legend}>
          <span><i className={s.key} />{t('Right', 'Goed')}</span>
          <span><i className={cn(s.key, s.keyWrong)} />{t('Wrong', 'Fout')}</span>
          <span><i className={cn(s.key, s.keyFixed)} />{t('Fixed by the rewrite', 'Verbeterd door de herschrijving')}</span>
        </p>
      </div>

      <div className={s.answers} aria-live="polite">
        {question ? (
          <>
            <p lang="en" className={s.question}>“{question.question}”</p>
            <Answer question={question} index={picked} run={0} title={t('with the first instructions', 'met de eerste instructies')} />
            <Answer question={question} index={picked} run={run || 1} title={run === 2 ? t('the second time', 'de tweede keer') : t('after its rewrite', 'na zijn herschrijving')} />
          </>
        ) : (
          <p>{failed ? t('The answers did not load. Reload the page to try again.', 'De antwoorden zijn niet geladen. Herlaad de pagina om het opnieuw te proberen.') : t('Loading the answers…', 'Antwoorden laden…')}</p>
        )}
      </div>
    </div>
  );
}

function Answer({ question, index, run, title }: { question: HillclimbQuestion; index: number; run: number; title: string }) {
  const { t } = useLanguage();
  const ok = right(run, index), changed = run === 1 ? question.changed : undefined;
  let text = question.answers[run], at = -1;

  // For a fixed question: up to the paragraph with the new sentence. The rest repeats the shop's policy.
  if (changed) {
    at = text.indexOf(changed);
    const end = text.indexOf('\n', at);
    if (end > -1) text = `${text.slice(0, end)} […]`;
  }

  return (
    <div className={cn(s.answer, !ok && s.failed)}>
      <h4><i className={cn(s.key, !ok && s.keyWrong)} /><b>{ok ? t('Right', 'Goed') : t('Wrong', 'Fout')}</b>{title}</h4>
      <p lang="en" className={s.text}>
        {changed ? <><span>{text.slice(0, at)}</span><mark>{changed}</mark><span>{text.slice(at + changed.length)}</span></> : text}
      </p>
      {!ok && <p className={s.reason}>{t('Grader:', 'Beoordelaar:')} <span lang="en">{question.reasons[run]}</span></p>}
    </div>
  );
}
