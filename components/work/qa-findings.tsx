import type { ReactNode } from 'react';
import { euro } from '@/lib/utils';
import s from './QaDashboard.module.css';

type Translate = (en: string, nl: string) => string;

export interface Finding {
  title: string;
  /** Which customer the agent played. */
  persona: string;
  steps: [string, string, string];
  /** `off` marks the line that proves the finding. */
  checks: { label: string; value: string; off?: boolean }[];
  /** The app under test at each step. */
  screens: [ReactNode, ReactNode, ReactNode];
}

const Item = ({ name, note, value, bad }: { name: string; note?: string; value?: string; bad?: boolean }) => (
  <span className={bad ? `${s.item} ${s.bad}` : s.item}>
    <span>{name}{note && <small>{note}</small>}</span>
    {value && <span>{value}</span>}
  </span>
);
const Field = ({ children, hit }: { children: ReactNode; hit?: boolean }) => <span className={hit ? `${s.field} ${s.hit}` : s.field}>{children}</span>;
const Button = ({ children, hit, off }: { children: ReactNode; hit?: boolean; off?: boolean }) => (
  <span className={[s.cta, hit && s.hit, off && s.off].filter(Boolean).join(' ')}>{children}</span>
);

/** Three findings in a made-up coffee shop app. Nothing here comes from a real product. */
export function findings(t: Translate, language: 'EN' | 'NL'): Finding[] {
  const eur = (n: number) => euro(n, language);
  const thursday = t('Thu 14 Jan', 'do 14 jan');

  const basket = (code: ReactNode, discount: boolean, bad: boolean, hit: boolean) => {
    const total = discount ? 35.6 : 44.5;
    return (
      <>
        <b className={s.bar}>{t('Basket', 'Winkelmand')}</b>
        <Item name="Brazil Cerrado" note="1 kg" value={eur(32)} />
        <Item name={t('Grinder tablets', 'Molentabletten')} note={t('1 pack', '1 pak')} value={eur(12.5)} />
        {code}
        <span className={s.sum}>
          <span className={bad ? s.bad : undefined}><span>{t('Shipping', 'Verzending')}</span><span>{t('Free', 'Gratis')}</span></span>
          {discount && <span><span>{t('Discount', 'Korting')}</span><span>−{eur(8.9)}</span></span>}
          <span className={s.total}><span>{t('Total', 'Totaal')}</span><span>{eur(total)}</span></span>
        </span>
        <Button hit={hit}>{t('Pay', 'Betaal')} {eur(total)}</Button>
      </>
    );
  };

  return [
    {
      title: t('Free shipping by mistake', 'Onterecht gratis verzending'),
      persona: t('Games the system', 'Zoekt de mazen op'),
      steps: [
        t(`Fills a basket of ${eur(44.5)}. Shipping is free from ${euro(40, language, false)}.`, `Vult de mand voor ${eur(44.5)}. Vanaf ${euro(40, language, false)} is verzending gratis.`),
        t('Types a 20% discount code.', 'Voert een kortingscode van 20% in.'),
        t(`Pays ${eur(35.6)}. Shipping is still free.`, `Betaalt ${eur(35.6)}. Verzending is nog steeds gratis.`),
      ],
      checks: [
        { label: t('App charged', 'App rekende'), value: eur(35.6), off: true },
        { label: t('Shop rules', 'Volgens de regels'), value: t(`${eur(35.6)} + ${eur(4.95)} shipping`, `${eur(35.6)} + ${eur(4.95)} verzending`) },
        { label: t('Second agent', 'Tweede agent'), value: t('Same result', 'Zelfde uitkomst') },
      ],
      screens: [
        basket(<Field>{t('Discount code', 'Kortingscode')}</Field>, false, false, false),
        basket(<Field hit><b>PROEF20</b></Field>, true, false, false),
        basket(<Field><b>PROEF20</b><span>−20%</span></Field>, true, true, true),
      ],
    },
    {
      title: t('Paused, but still shipping', 'Gepauzeerd, toch verzonden'),
      persona: t('Careful customer', 'Zorgvuldige klant'),
      steps: [
        t('Opens the subscription.', 'Opent het abonnement.'),
        t('Pauses it for one month.', 'Pauzeert het een maand.'),
        t('Checks the deliveries. Thursday is still there.', 'Checkt de leveringen. Donderdag staat er nog.'),
      ],
      checks: [
        { label: t('App says', 'App zegt'), value: t('Paused', 'Gepauzeerd') },
        { label: 'Backend', value: t('1 order open for 14 Jan', '1 order open voor 14 jan'), off: true },
        { label: t('Second agent', 'Tweede agent'), value: t('Same result', 'Zelfde uitkomst') },
      ],
      screens: [
        <>
          <b className={s.bar}>{t('Subscription', 'Abonnement')}</b>
          <span className={s.box}><b>Kenya, 250 g</b><small>{t('Every 2 weeks', 'Elke 2 weken')}</small></span>
          <Item name={t('Next delivery', 'Volgende levering')} value={thursday} />
          <Item name="Status" value={t('Active', 'Actief')} />
          <Button>{t('Pause', 'Pauzeren')}</Button>
        </>,
        <>
          <b className={s.bar}>{t('Pause for', 'Hoelang pauzeren?')}</b>
          <Field>{t('2 weeks', '2 weken')}</Field>
          <Field hit><b>{t('1 month', '1 maand')}</b></Field>
          <Field>{t('3 months', '3 maanden')}</Field>
          <Button>{t('Pause subscription', 'Pauzeer abonnement')}</Button>
        </>,
        <>
          <b className={s.bar}>{t('Deliveries', 'Leveringen')}</b>
          <span className={s.box}><b>{t('Subscription paused', 'Abonnement gepauzeerd')}</b><small>{t('Until 4 Feb', 'Tot 4 feb')}</small></span>
          <Item name="Kenya, 250 g" note={thursday} value={t('Planned', 'Gepland')} bad />
          <Item name="Kenya, 250 g" note={t('Thu 31 Dec', 'do 31 dec')} value={t('Delivered', 'Geleverd')} />
        </>,
      ],
    },
    {
      title: t('UK refused at checkout', 'VK pas bij afrekenen geweigerd'),
      persona: t('Brand-new signup', 'Net aangemeld'),
      steps: [
        t('Signs up with an address in London.', 'Meldt zich aan met een adres in Londen.'),
        t('Adds a bag. The app says nothing.', 'Legt een zak in de mand. De app zegt niks.'),
        t('Reaches checkout and is stopped.', 'Gaat afrekenen en loopt dan pas vast.'),
      ],
      checks: [
        { label: t('App says', 'App zegt'), value: t('No shipping to the UK', 'Geen verzending naar het VK') },
        { label: t('Shop rules', 'Volgens de regels'), value: t('Only inside the EU', 'Alleen binnen de EU') },
        { label: t('Second agent', 'Tweede agent'), value: t('Rule is right, message is late', 'Regel klopt, melding komt te laat'), off: true },
      ],
      screens: [
        <>
          <b className={s.bar}>{t('Your address', 'Je adres')}</b>
          <Field>14 Mill Lane</Field>
          <Field>{t('London', 'Londen')}</Field>
          <Field hit><b>{t('United Kingdom', 'Verenigd Koninkrijk')}</b></Field>
          <Button>{t('Create account', 'Account aanmaken')}</Button>
        </>,
        <>
          <b className={s.bar}>Kenya</b>
          <span className={s.box}><b>{t('250 g, whole bean', '250 g, hele bonen')}</b><small>{t('Blackcurrant, tomato, bright', 'Zwarte bes, tomaat, fris')}</small></span>
          <Item name={t('Price', 'Prijs')} value={eur(11.5)} />
          <Button hit>{t('Add to basket', 'In winkelmand')}</Button>
        </>,
        <>
          <b className={s.bar}>{t('Checkout', 'Afrekenen')}</b>
          <Item name="Kenya, 250 g" value={eur(11.5)} />
          <Item name={t('We don’t ship to the United Kingdom', 'We verzenden niet naar het Verenigd Koninkrijk')} bad />
          <Button off>{t('Pay', 'Betaal')} {eur(11.5)}</Button>
        </>,
      ],
    },
  ];
}
