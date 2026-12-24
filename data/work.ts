import type { BilingualString } from './personal';

/** The five big cards on the home page, strongest first. The screen that belongs to an id is in components/work. */
export interface WorkCardText {
  id: 'qa' | 'whatsapp' | 'invoice' | 'tune' | 'terminal';
  /** Columns on a 12-column desktop grid. */
  span: 12 | 7 | 5;
  name: BilingualString;
  meta: BilingualString;
  /** The result, in one sentence. This is the headline of the card. */
  result: BilingualString;
  how: BilingualString;
  /** Says what is real and what is sample data. Every card has one. */
  note: BilingualString;
  links: { label: BilingualString; href: string }[];
}

const caseStudy = (slug: string) => ({
  label: { en: 'Read the case study', nl: 'Lees de case study' },
  href: `/projects/${slug}/`,
});

const rebuilt = {
  en: 'Rebuilt screen with sample data.',
  nl: 'Nagebouwd scherm met voorbeelddata.',
};

// "in-\u2060app": the word joiner keeps the word on one line.
export const workCards: WorkCardText[] = [
  {
    id: 'qa',
    span: 12,
    name: { en: 'AI QA agents', nl: 'AI-agents voor QA' },
    meta: { en: 'Vloto, 2026', nl: 'Vloto, 2026' },
    result: {
      en: 'AI agents used the app like real customers and confirmed 90 real bugs in two weeks.',
      nl: 'AI-agents gebruikten de app zoals echte klanten en vonden in twee weken 90 echte bugs.',
    },
    how: {
      en: '301 findings flagged in two weeks. After a second agent and the team had checked them, 90 were real and 55 of those already fixed.',
      nl: '301 bevindingen in twee weken. Een tweede agent en het team liepen ze na: 90 bleken echt, en 55 daarvan waren al opgelost.',
    },
    note: rebuilt,
    links: [caseStudy('ai-qa-agents')],
  },
  {
    id: 'whatsapp',
    span: 5,
    name: { en: 'WhatsApp support agent', nl: 'Support-agent op WhatsApp' },
    meta: { en: 'Vloto, 2026', nl: 'Vloto, 2026' },
    result: {
      en: 'A WhatsApp agent resolved 55% of conversations without a human. The in-\u2060app agent after it passes 70%.',
      nl: 'Een WhatsApp-agent loste 55% van de gesprekken op zonder mens. Zijn opvolger in de app zit boven de 70%.',
    },
    how: {
      en: 'It answers in Dutch and English. The backend checks every booking change before it happens.',
      nl: 'Hij antwoordt in het Nederlands en Engels. De backend controleert elke wijziging in een boeking voordat die doorgaat.',
    },
    note: rebuilt,
    links: [caseStudy('whatsapp-ai-business-agent')],
  },
  {
    id: 'invoice',
    span: 7,
    name: { en: 'Invoice fraud prevention', nl: 'Fraudepreventie bij facturen' },
    meta: { en: 'Vloto, 2024', nl: 'Vloto, 2024' },
    result: {
      en: 'Scoring the risk before the invoice goes out cut payment defaults by 73% and recovered more than €2M.',
      nl: 'Eerst het risico bepalen, dan pas factureren: 73% minder wanbetaling en ruim €2 miljoen teruggehaald.',
    },
    how: {
      en: 'Higher risk, smaller payments. Cash flow improved by 45%, across 50,000+ transactions a month.',
      nl: 'Hoe hoger het risico, hoe kleiner de termijnen. De cashflow werd 45% beter, op 50.000+ transacties per maand.',
    },
    note: rebuilt,
    links: [caseStudy('invoice-fraud-prevention-platform')],
  },
  {
    id: 'tune',
    span: 7,
    name: { en: 'A support agent that tunes itself', nl: 'Een support-agent die zichzelf bijstelt' },
    meta: { en: 'Open demo, 2026', nl: 'Open demo, 2026' },
    result: {
      en: 'It rewrote its own instructions once, and went from 40 to 50 right answers out of 50.',
      nl: 'Hij herschreef één keer zijn eigen instructies en ging van 40 naar 50 goede antwoorden, op 50 vragen.',
    },
    how: {
      en: 'On 10 questions it had never seen it went from 7\u00a0to\u00a010. A second run scored 47, so that is shown too.',
      nl: 'Op 10 vragen die hij nog nooit had gezien ging hij van 7\u00a0naar\u00a010. Een tweede run kwam op 47 uit, dus die staat er ook bij.',
    },
    note: {
      en: 'Real answers from the recorded run of 16 December 2026, for a made-up coffee shop.',
      nl: 'Echte antwoorden (in het Engels) uit de opgenomen run van 16 december 2026, voor een verzonnen koffiewinkel.',
    },
    links: [
      { label: { en: 'Replay the run', nl: 'Speel de run af' }, href: '/sims/hillclimb.html' },
      caseStudy('self-improving-support-agent'),
    ],
  },
  {
    id: 'terminal',
    span: 5,
    name: { en: 'Open-source tools', nl: 'Open-source tools' },
    meta: { en: 'MIT licence, on npm', nl: 'MIT-licentie, op npm' },
    result: {
      en: 'Four tools I made for my own problems, now downloaded more than 9,000 times.',
      nl: 'Vier tools die ik voor mijn eigen problemen maakte, samen ruim 9.000 keer gedownload.',
    },
    how: {
      en: 'Two of the four. The other two help you find a home in the Netherlands.',
      nl: 'Twee van de vier. De andere twee helpen je aan een huis in Nederland.',
    },
    note: {
      en: 'Real output with made-up sessions. 9,058 downloads on npm, 24 December 2026.',
      nl: 'Echte output met verzonnen sessies. 9.058 downloads op npm, 24 december 2026.',
    },
    links: [
      { label: { en: 'claude-pin', nl: 'claude-pin' }, href: 'https://www.npmjs.com/package/claude-pin' },
      { label: { en: 'skillsync-team', nl: 'skillsync-team' }, href: 'https://www.npmjs.com/package/skillsync-team' },
      { label: { en: 'All four tools', nl: 'Alle vier de tools' }, href: '#tools' },
    ],
  },
];

/** The list under the cards: a wider range, one line each. */
export const alsoBuilt: { slug: string; name: BilingualString; line: BilingualString; meta: BilingualString }[] = [
  {
    slug: 'medical-technical-file-builder',
    name: { en: 'Medical technical files', nl: 'Medische technische dossiers' },
    line: {
      en: 'From 3 months to about 1 week per file, for FDA, CE and ISO approval.',
      nl: 'Van 3 maanden naar ongeveer 1 week per dossier, voor FDA, CE en ISO.',
    },
    meta: { en: 'Virelio client, 2025', nl: 'Klant van Virelio, 2025' },
  },
  {
    slug: 'ai-customer-support',
    name: { en: 'Voice and chat front desk', nl: 'Digitale receptie' },
    line: {
      en: 'Answers questions and books meetings for my own agency, day and night.',
      nl: 'Beantwoordt vragen via stem en chat en plant afspraken, dag en nacht. Voor mijn eigen bureau.',
    },
    meta: { en: 'Virelio, 2025', nl: 'Virelio, 2025' },
  },
  {
    slug: 'slouch-ai-posture-coach',
    name: { en: 'Slouch', nl: 'Slouch' },
    line: {
      en: 'A posture coach that runs in the browser. No video leaves your device.',
      nl: 'Een houdingscoach die in je browser draait. Je camerabeeld blijft op je eigen apparaat.',
    },
    meta: { en: 'slouch.pro, 2026', nl: 'slouch.pro, 2026' },
  },
  {
    slug: 'house-scraper-platform',
    name: { en: 'House finder', nl: 'Huizenzoeker' },
    line: {
      en: 'Found my apartment in 2 months. The average was 8 to 12 months.',
      nl: 'Vond mijn appartement in 2 maanden. Gemiddeld duurde dat 8 tot 12 maanden.',
    },
    meta: { en: 'Own use, 2024', nl: 'Voor mezelf, 2024' },
  },
  {
    slug: 'ai-meeting-assistant-voice-automation',
    name: { en: 'Meeting assistant', nl: 'Vergaderassistent' },
    line: {
      en: 'Writes the notes and action items. Saves a team 5 hours a week.',
      nl: 'Schrijft de notulen en de actiepunten. Scheelt een team 5 uur per week.',
    },
    meta: { en: '2024', nl: '2024' },
  },
];
