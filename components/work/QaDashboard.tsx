'use client';

import { useEffect, useRef, useState } from 'react';
import { useLanguage } from '@/hooks/useLanguage';
import { useOnceSeen } from '@/hooks/useOnceSeen';
import { findings } from './qa-findings';
import s from './QaDashboard.module.css';

type Ruling = 'bug' | 'settled';
const LAST = 2;

/** The dashboard behind the QA agents: step through what the agent did, then rule on the finding. */
export default function QaDashboard() {
  const { t, language } = useLanguage();
  const [current, setCurrent] = useState(0);
  const [step, setStep] = useState(LAST);
  const [ruled, setRuled] = useState<Record<number, Ruling | undefined>>({});
  const panel = useRef<HTMLDivElement>(null);
  const rulingBox = useRef<HTMLDivElement>(null);
  const timer = useRef<ReturnType<typeof setInterval>>(undefined);

  const all = findings(t, language);
  const finding = all[current];
  const ruling = ruled[current];
  const left = all.length - Object.values(ruled).filter(Boolean).length;
  const stop = () => clearInterval(timer.current);

  useEffect(() => stop, []);
  useOnceSeen(panel, () => {
    let n = 0;
    setStep(0);
    timer.current = setInterval(() => { setStep(++n); if (n === LAST) stop(); }, 900);
  });

  const rule = (value: Ruling | undefined) => {
    stop();
    setRuled({ ...ruled, [current]: value });
    // The pressed button is replaced, so the focus moves to what took its place.
    requestAnimationFrame(() => rulingBox.current?.querySelector('button')?.focus({ preventScroll: true }));
  };
  const status = (i: number) => (ruled[i] === 'bug' ? t('Real bug', 'Echte bug') : ruled[i] ? t('Settled', 'Afgehandeld') : t('New', 'Nieuw'));

  return (
    <div className={s.stage}>
      <div ref={panel} className={s.window}>
        <div className={s.list}>
          <div className={s.top}>
            <b>{t('Findings', 'Bevindingen')}</b>
            <span aria-live="polite">{left ? t(`${left} to rule on`, `Nog ${left} te beoordelen`) : t('All ruled', 'Alles beoordeeld')}</span>
          </div>
          <div className={s.rows} role="group" aria-label={t('Findings', 'Bevindingen')}>
            {all.map((f, i) => (
              <button key={f.title} type="button" aria-pressed={i === current} data-ruling={ruled[i]} onClick={() => { stop(); setCurrent(i); setStep(LAST); }}>
                <span className={s.dot} />
                <span className={s.title}>{f.title}</span>
                <span className={s.persona}>{f.persona}</span>
                <span className={s.status}>{status(i)}</span>
              </button>
            ))}
            <Fixed title={t('Receipt shows 21% VAT on coffee', '21% btw op koffie op de bon')} persona={t('Careful customer', 'Zorgvuldige klant')} status={t('Fixed', 'Opgelost')} />
            <Fixed title={t('Postcode with a space is refused', 'Postcode met een spatie geweigerd')} persona={t('Family account', 'Gezinsaccount')} status={t('Fixed', 'Opgelost')} />
          </div>
        </div>

        <button
          type="button"
          className={s.phone}
          onClick={() => { stop(); setStep((step + 1) % 3); }}
          aria-label={t(`The app at step ${step + 1} of 3: ${finding.steps[step]} Show the next step.`, `De app bij stap ${step + 1} van 3: ${finding.steps[step]} Toon de volgende stap.`)}
        >
          <span className={s.device}><span className={s.screen}>{finding.screens[step]}</span></span>
        </button>

        <div className={s.side}>
          <h4>{finding.title}</h4>
          <ol className={s.steps}>
            {finding.steps.map((text, i) => (
              <li key={text}>
                <button type="button" aria-current={i === step ? 'step' : undefined} onClick={() => { stop(); setStep(i); }}>{text}</button>
              </li>
            ))}
          </ol>
          <dl className={s.checks}>
            {finding.checks.map((check) => (
              <div key={check.label} className={check.off ? s.wrong : undefined}><dt>{check.label}</dt><dd>{check.value}</dd></div>
            ))}
          </dl>
          <div ref={rulingBox} className={s.ruling} aria-live="polite">
            {ruling ? (
              <>
                <p>
                  <b>{ruling === 'bug' ? t('Ruled a real bug.', 'Beoordeeld als echte bug.') : t('Settled.', 'Afgehandeld.')}</b>{' '}
                  {ruling === 'bug'
                    ? t('The agents re-test it once it is fixed.', 'Na de fix testen de agents hem opnieuw.')
                    : t('The agents read this before the next run, so it is not reported again.', 'De agents lezen dit voor de volgende run, dus het komt niet nog een keer terug.')}
                </p>
                <button type="button" className={s.undo} onClick={() => rule(undefined)}>{t('Undo', 'Ongedaan maken')}</button>
              </>
            ) : (
              <>
                <p className={s.ask}>{t('Your ruling', 'Jouw oordeel')}</p>
                <div className={s.choice}>
                  <button type="button" onClick={() => rule('bug')}>{t('Real bug', 'Echte bug')}</button>
                  <button type="button" onClick={() => rule('settled')}>{t('Not a bug', 'Geen bug')}</button>
                </div>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

function Fixed({ title, persona, status }: { title: string; persona: string; status: string }) {
  return (
    <div className={s.fixed}>
      <span className={s.dot} />
      <span className={s.title}>{title}</span>
      <span className={s.persona}>{persona}</span>
      <span className={s.status}>{status}</span>
    </div>
  );
}
