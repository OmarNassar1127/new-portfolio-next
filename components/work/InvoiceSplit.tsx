'use client';

import { useState } from 'react';
import { Check } from '@phosphor-icons/react';
import { useLanguage } from '@/hooks/useLanguage';
import { euro } from '@/lib/utils';
import s from './InvoiceSplit.module.css';

const TOTAL = 480;
/** Sample weights: what each behaviour adds to the score. */
const BASE = 8, WEIGHTS = [26, 18, 22];
/** Due days in January for 1, 2, 4 and 8 payments. */
const DAYS: Record<number, number[]> = { 1: [31], 2: [15, 31], 4: [8, 15, 22, 29], 8: [4, 8, 11, 15, 18, 22, 25, 29] };

/** One invoice as one sheet of paper. Every risk signal cuts it in half again. */
export default function InvoiceSplit() {
  const { t, language } = useLanguage();
  const [on, setOn] = useState([true, false, true]);

  const signals = [t('Paid late twice', 'Twee keer te laat'), t('New this month', 'Nieuw deze maand'), t('Direct debit bounced', 'Incasso mislukt')];
  const count = 2 ** on.filter(Boolean).length;
  const score = BASE + WEIGHTS.reduce((sum, weight, i) => sum + (on[i] ? weight : 0), 0);
  const each = euro(TOTAL / count, language, false), total = euro(TOTAL, language, false);

  return (
    <div className={s.stage}>
      <div>
        <p className={s.question}>{t('What do we know about this customer?', 'Wat weten we van deze klant?')}</p>
        <div className={s.signals} role="group" aria-label={t('Payment behaviour', 'Betaalgedrag')}>
          {signals.map((label, i) => (
            <button key={label} type="button" aria-pressed={on[i]} onClick={() => setOn(on.map((v, j) => (j === i ? !v : v)))}>
              <span className={s.box}><Check weight="bold" aria-hidden="true" /></span>
              {label}
            </button>
          ))}
        </div>
        <div className={s.score}>
          <span>{t('Risk score', 'Risicoscore')}</span>
          <span className={s.track} aria-hidden="true"><i style={{ transform: `scaleX(${score / 100})` }} /></span>
          <b>{score}</b>
        </div>
      </div>

      <div className={s.paper} data-count={count} aria-hidden="true">
        <div key={count} className={s.payments}>
          {DAYS[count].map((day) => (
            <div key={day}><b>{each}</b><span>{count === 8 ? t(`${day} Jan`, `${day} jan`) : t(`Due ${day} Jan`, `Uiterlijk ${day} jan`)}</span></div>
          ))}
        </div>
        <i className={s.half} /><i className={s.across} /><i className={s.quarter} /><i className={s.threeQuarter} />
      </div>

      <p className={s.outcome} aria-live="polite">
        {count === 1
          ? t(`One invoice of ${total}. All `, `Eén factuur van ${total}. De volle `)
          : t(`Invoice of ${total} split into ${count}. At most `, `Factuur van ${total} in ${count} termijnen. Er kan hooguit `)}
        <b>{each}</b>
        {count === 1
          ? t(' can go unpaid at once.', ' kan onbetaald blijven.')
          : t(' can go unpaid at once.', ' tegelijk onbetaald blijven.')}
      </p>
    </div>
  );
}
