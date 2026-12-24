'use client';

import { useEffect, useRef, useState } from 'react';
import { CarProfile, CaretLeft, Check, Checks } from '@phosphor-icons/react';
import { useLanguage } from '@/hooks/useLanguage';
import { usePrefersReducedMotion } from '@/hooks/useMediaQuery';
import { cn } from '@/lib/utils';
import s from './WhatsappChat.module.css';

/** What the backend did for one answer: the call, the verdict, the checks. */
type Call = { name: string; verdict: string; checks: string[] };
type Reply = { text: string; call: Call };
type Script = { chip: string; ask: string; answer: Reply; options?: { label: string; reply: Reply }[] };
type Message = { text: string; mine: boolean; time: string; fresh?: boolean; early?: boolean };
type Translate = (en: string, nl: string) => string;

/** The visitor's own language first. The second script and the earlier question are in the other one. */
function scripts(t: Translate): Record<'other' | 'refund' | 'longer', Script> {
  return {
    longer: {
      chip: t('Keep the car longer', 'Auto langer houden'),
      ask: t('Hi, can I keep the car until 18:00 instead of 16:00?', 'Hoi, kan ik de auto tot 18:00 houden in plaats van 16:00?'),
      answer: {
        text: t('Yes, the car is free until 19:30. The two extra hours cost €11.00. Shall I change your booking to 18:00?', 'Ja, de auto is vrij tot 19:30. De twee extra uren kosten €\u00a011,00. Zal ik je boeking aanpassen naar 18:00?'),
        call: { name: 'check_availability', verdict: t('read only', 'alleen lezen'), checks: [t('Booking found', 'Boeking gevonden'), t('Car free until 19:30', 'Auto vrij tot 19:30'), t('Price calculated', 'Prijs berekend')] },
      },
      options: [
        {
          label: t('Yes, change it', 'Ja, pas maar aan'),
          reply: {
            text: t('Done. Your booking now ends at 18:00. The €11.00 goes on your next invoice.', 'Geregeld. Je boeking loopt nu tot 18:00. De €\u00a011,00 komt op je volgende factuur.'),
            call: { name: 'extend_booking', verdict: t('allowed', 'toegestaan'), checks: [t('Car still free', 'Auto nog vrij'), t('Payment method valid', 'Betaalmethode geldig'), t('Booking saved', 'Boeking opgeslagen')] },
          },
        },
        {
          label: t('No, leave it', 'Nee, laat maar'),
          reply: {
            text: t('No problem. Your booking still ends at 16:00.', 'Prima. Je boeking loopt gewoon tot 16:00.'),
            call: { name: t('no change', 'geen wijziging'), verdict: '', checks: [t('Booking stays as it was', 'Boeking blijft zoals hij was')] },
          },
        },
      ],
    },
    other: {
      chip: t('Zaterdag een auto?', 'A car on Saturday?'),
      ask: t('Is er zaterdag een auto vrij bij mij in de buurt?', 'Is there a car near me on Saturday?'),
      answer: {
        text: t('Ja, op 350 meter staat er zaterdag een vrij van 09:00 tot 21:00. Zal ik hem voor je reserveren?', 'Yes, there is one 350 metres away, free on Saturday from 09:00 to 21:00. Shall I book it for you?'),
        call: { name: 'check_availability', verdict: t('read only', 'alleen lezen'), checks: [t('Area from the account', 'Buurt uit het account'), t('1 car free', '1 auto vrij'), t('Answer in Dutch', 'Antwoord in het Engels')] },
      },
      options: [
        {
          label: t('Ja, graag', 'Yes, please'),
          reply: {
            text: t('Geregeld. De auto staat zaterdag vanaf 09:00 voor je klaar.', 'Done. The car is ready for you on Saturday from 09:00.'),
            call: { name: 'create_booking', verdict: t('allowed', 'toegestaan'), checks: [t('Car still free', 'Auto nog vrij'), t('Payment method valid', 'Betaalmethode geldig'), t('Booking saved', 'Boeking opgeslagen')] },
          },
        },
        {
          label: t('Nee, bedankt', 'No, thanks'),
          reply: {
            text: t('Prima. Stuur me een bericht als je toch een auto nodig hebt.', 'Fine. Send me a message if you need a car after all.'),
            call: { name: t('no change', 'geen wijziging'), verdict: '', checks: [t('Nothing booked', 'Niets geboekt')] },
          },
        },
      ],
    },
    refund: {
      chip: t('I want a refund', 'Ik wil mijn geld terug'),
      ask: t('I want my money back for yesterday’s trip.', 'Ik wil mijn geld terug voor de rit van gisteren.'),
      answer: {
        text: t('I can’t decide on refunds myself. I’ve passed this chat to a colleague, who will answer you here.', 'Over terugbetalingen kan ik zelf niet beslissen. Ik heb dit gesprek doorgezet naar een collega, die antwoordt je hier.'),
        call: { name: 'hand_over', verdict: t('to a person', 'naar een mens'), checks: [t('No refund tool, on purpose', 'Bewust geen tool voor terugbetalen'), t('Full chat goes along', 'Hele gesprek gaat mee')] },
      },
    },
  };
}

/** The WhatsApp agent. The visitor answers in the chat, the strip below shows the call the backend checked. */
export default function WhatsappChat() {
  const { t } = useLanguage();
  const reduce = usePrefersReducedMotion();
  const all = scripts(t);

  // The resting chat: one earlier question (laptops only, a phone starts at the whole first message) and one open offer.
  const [messages, setMessages] = useState<Message[]>(() => [
    { text: t('Zit er een laadpas in de auto?', 'Is there a charging card in the car?'), mine: true, time: '13:41', early: true },
    { text: t('Ja, die ligt in het handschoenenvak. Leg hem daar na je rit weer terug.', 'Yes, in the glove box. Please put it back there after your trip.'), mine: false, time: '13:41', early: true },
    { text: all.longer.ask, mine: true, time: '14:03' },
    { text: all.longer.answer.text, mine: false, time: '14:03' },
  ]);
  const [offer, setOffer] = useState<Script['options']>(all.longer.options);
  const [call, setCall] = useState<Call>(all.longer.answer.call);
  const [typing, setTyping] = useState(false);
  const minute = useRef(3);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const chat = useRef<HTMLDivElement>(null);

  useEffect(() => () => clearTimeout(timer.current), []);
  useEffect(() => {
    chat.current?.scrollTo({ top: chat.current.scrollHeight, behavior: reduce || minute.current === 3 ? 'instant' : 'smooth' });
  }, [messages, offer, typing, reduce]);

  const send = (text: string, reply: Reply, next?: Script['options']) => {
    if (typing) return;
    minute.current += 1;
    const time = `14:${String(minute.current % 60).padStart(2, '0')}`;
    setOffer(undefined);
    setTyping(true);
    setMessages((list) => [...list, { text, mine: true, time, fresh: true }]);
    timer.current = setTimeout(() => {
      setTyping(false);
      setCall(reply.call);
      setMessages((list) => [...list, { text: reply.text, mine: false, time, fresh: true }]);
      setOffer(next);
    }, reduce ? 0 : 1100);
  };

  return (
    <div className={s.phone}>
      <div className={s.head}>
        <CaretLeft weight="bold" aria-hidden="true" className="size-5" />
        <span className={s.avatar} aria-hidden="true"><CarProfile weight="fill" className="size-5" /></span>
        <span><b>{t('Rental support', 'Klantenservice')}</b><small>{typing ? t('typing…', 'typt…') : 'online'}</small></span>
      </div>

      <div ref={chat} className={s.chat} role="log" tabIndex={0} data-lenis-prevent aria-label={t('Chat with the support agent', 'Gesprek met de support-agent')}>
        <p className={s.day}>{t('Today', 'Vandaag')}</p>
        {messages.map((m, i) => (
          <p key={i} className={cn(s.message, m.mine && s.mine, m.fresh && s.fresh, m.early && s.early)}>
            {m.text}
            <span className={s.time}>{m.time}{m.mine && <Checks weight="bold" role="img" aria-label={t('Read', 'Gelezen')} />}</span>
          </p>
        ))}
        {typing && <div className={cn(s.message, s.fresh, s.typing)} aria-hidden="true"><i /><i /><i /></div>}
        {offer && (
          <div className={s.offer}>
            {offer.map((option) => (
              // The buttons go away after a choice, so the focus moves to the chat.
              <button key={option.label} type="button" onClick={() => { chat.current?.focus({ preventScroll: true }); send(option.label, option.reply); }}>{option.label}</button>
            ))}
          </div>
        )}
      </div>

      <div className={s.chips} role="group" data-lenis-prevent aria-label={t('Send a message', 'Stuur een bericht')}>
        {([all.other, all.refund, all.longer]).map((script) => (
          <button key={script.chip} type="button" aria-disabled={typing} onClick={() => send(script.ask, script.answer, script.options)}>{script.chip}</button>
        ))}
      </div>

      <div className={s.call} aria-live="polite">
        <p>{call.name}<span>{call.verdict}</span></p>
        <ul>{call.checks.map((check) => <li key={check}><Check weight="bold" aria-hidden="true" />{check}</li>)}</ul>
      </div>
    </div>
  );
}
