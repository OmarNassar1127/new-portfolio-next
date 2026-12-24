import fraud from '@/sims/fraud/card.json';
import inapp from '@/sims/inapp/card.json';
import medical from '@/sims/medical/card.json';
import swarm from '@/sims/qa-swarm/card.json';
import tuning from '@/sims/tuning/card.json';
import voice from '@/sims/voice/card.json';

/** One number under a film. `key`: the film counts it while it runs. */
export interface CardNumber {
  value: string | number;
  label: string;
  key?: string;
  after?: string;
  hot?: boolean;
}

export interface CardWords {
  title: string;
  text: string;
  numbers: CardNumber[];
  note: string;
  button: string;
  /** The button while the visitor is inside the picture. */
  back?: string;
  hint: string;
  /** What the picture shows, for who cannot see it. */
  alt: string;
}

/** The Dutch has the same numbers in the same order, so it only names them. */
type DutchWords = Omit<CardWords, 'numbers'> & { labels: string[] };

export type FilmId = 'qa-swarm' | 'inapp' | 'tuning' | 'fraud' | 'medical' | 'voice';

export interface WorkCard {
  /** The folder of the film in sims/, and the first part of the names of its stills in public/images/cards. */
  id: FilmId;
  /** The project page it links to. */
  slug: string;
  /** The English lives with the film, in card.json. Changed there? Then change the Dutch here. */
  en: CardWords;
  nl: DutchWords;
}

/**
 * Selected work, in the order of the page. Not next to each other: the swarm and the tuning film (both end in a
 * two-digit orange number), and the in-app and the fraud film (both end in 73%).
 */
export const workCards: WorkCard[] = [
  {
    id: 'qa-swarm',
    slug: 'ai-qa-agents',
    en: swarm,
    nl: {
      title: 'AI-agents die een app testen als echte klanten',
      text: 'De een betaalt op tijd, de ander betaalt nooit, een derde zoekt de mazen in de regels. Een tweede agent controleert elke melding voordat die meetelt.',
      labels: ['meldingen', 'echte bugs', 'al opgelost'],
      note: 'In twee weken: 52 runs, 72 sessies, zo’n 1.270 stappen. Elk oranje balletje is één stap, elk blokje één melding. De lampenwinkel is verzonnen, de cijfers zijn echt.',
      button: 'Stuur de zwerm',
      back: 'Terug naar de zwerm',
      hint: 'Sleep om te draaien. Tik op een telefoon.',
      alt: 'Een animatie. Eén AI-agent, een oranje wezentje van balletjes, bestelt een lamp in een winkel-app. Dan komen 72 telefoons uit de vloer omhoog en gebruikt een zwerm agents ze allemaal. Elk probleem dat ze melden vliegt als blokje naar een tweede agent, die de meeste weggooit en van de 90 echte bugs het getal 90 bouwt.',
    },
  },
  {
    id: 'inapp',
    slug: 'in-app-support-agent',
    en: inapp,
    nl: {
      title: 'Een supportagent in de app zelf',
      text: 'Klanten van een autodeelbedrijf vragen van alles, in het Nederlands en Engels. De agent controleert eerst en doet het dan ook: boeking verlengen, auto wisselen, factuur openen.',
      labels: ['zelf opgelost', 'naar een mens', 'actieve gebruikers'],
      note: 'Van elke 100 vragen lost de agent er 73 zelf op. De app en de vragen in de film zijn verzonnen, de cijfers zijn echt.',
      button: 'Stel een vraag',
      hint: 'Sleep om te draaien. Tik op een vraag.',
      alt: 'Een animatie. Een telefoon ligt op zijn rug, met een klein Nederlands plein op het scherm. In de chat van de app vraagt iemand: mag ik de auto een dag langer houden? De vraag vliegt naar een auto, de agent controleert de dagen en doet er één bij. Dan regent het 100 vragen op het plein. Halverwege stopt de regen, de vragen gaan op een rij hangen, drie puntjes onder elke vraag laten zien dat de agent typt, en alle vragen draaien om naar hun antwoord. De 73 oranje vallen en doen hun werk: boekingen worden langer, een boeking gaat naar een andere auto, een vrije auto opent zijn deur, facturen rollen uit ramen, een rit kan toch worden beëindigd. De andere 27 vouwen zich op tot brieven en vliegen naar een mens aan een bureau naast de telefoon. Aan het eind bouwen de 73 oranje stukken 73%.',
    },
  },
  {
    id: 'tuning',
    slug: 'self-improving-support-agent',
    en: tuning,
    nl: {
      title: 'Een supportagent die zijn eigen instructies herschrijft',
      text: 'Hij beantwoordt 40 van de 50 klantvragen goed. Een coach, ook AI, leest de tien fouten en herschrijft de instructies. Er komt geen mens aan te pas.',
      labels: ['goed van de 50', 'na herschrijven', 'zelfde test opnieuw'],
      note: 'Eén echte test op 16 december 2026, met Engelse vragen aan een verzonnen koffiewinkel. Elke bal is één vraag. Een bal die mist, is een antwoord dat een andere AI fout rekende. De nieuwe instructies draaiden twee keer, want één perfecte run kan geluk zijn: eerst 50, daarna 47. Op 10 extra vragen die de coach nooit zag, ging de score van 7 naar 10.',
      button: 'Stel alle 50 vragen',
      back: 'Terug naar de machine',
      hint: 'Sleep om te draaien. Tik op een bal.',
      alt: 'Een animatie. De vraag van een klant vouwt zich op tot een oranje bal. Een stalen machine, als een reusachtig kogellager, schiet 50 van die ballen naar het getal 50, dat bestaat uit 50 blokken met een gat. 40 gaan erin, 10 vallen op de grond. De machine haalt zichzelf uit elkaar, de tien ballen raken de schijf met de instructies en schrijven er nieuwe regels op, en de machine sluit weer. Nu gaan alle 50 erin. Een derde ronde met dezelfde instructies geeft 47.',
    },
  },
  {
    id: 'fraud',
    slug: 'invoice-fraud-prevention-platform',
    en: fraud,
    nl: {
      title: 'Late betalers krijgen kleine facturen',
      text: 'Het systeem leert hoe elke klant betaalt. Een risicoklant krijgt niet meer één grote factuur, maar een reeks kleine. Blijft er dan een betaling uit, dan is het een kleine.',
      labels: ['minder wanbetaling', 'betere cashflow', 'alsnog geïnd'],
      note: 'De factuur is een voorbeeld, de resultaten zijn echt. Het getal is gebouwd uit 73 munten, één voor elk procent.',
      button: 'Sla nog een keer',
      hint: 'Trek de hamer naar achteren en laat los.',
      alt: 'Een animatie. Een stalen factuur van € 1.200 staat op een baan. Elf van de laatste twaalf betalingen van deze klant waren te laat, en elke late betaling tilt een slinger met een hamer een tand hoger. De hamer raakt de factuur. De explosie blijft in de lucht hangen: 24 munten van € 50. Een voor een vertrekken ze en rollen weg over een rail. De laatste wordt niet betaald en valt op de grond: € 50 kwijt, geen € 1.200. Daarna gaan facturen van klanten die op tijd betalen ongemoeid voorbij, risicovolle worden geraakt, en 73 munten stapelen zich op tot het getal 73%.',
    },
  },
  {
    id: 'medical',
    slug: 'medical-technical-file-builder',
    en: medical,
    nl: {
      title: 'AI die het technisch dossier voor een medisch hulpmiddel opstelt',
      text: 'Zonder dat dikke dossier mag een fabrikant het hulpmiddel niet verkopen. De AI zoekt de juiste pagina’s en schrijft het concept, op de computers van de klant zelf. Een mens controleert het en tekent.',
      labels: ['per dossier, was zo’n 3 maanden', 'pagina’s verlaten het pand'],
      note: 'Voor FDA-, CE- en ISO-dossiers. Beide tijden zijn een schatting van de klant zelf. De scanner en de pagina’s zijn verzonnen.',
      button: 'Maak het dossier',
      back: 'Sluit het dossier',
      hint: 'Sleep om door het papier te blazen.',
      alt: 'Een animatie. Honderden losse pagina’s en scanfoto’s wervelen rond een kleine bodyscanner in een gesloten glazen kamer. De storm blijft in de lucht stilstaan. Een raam van oranje licht gaat omhoog en leest elke pagina. De verkeerde vallen op de vloer, de goede dalen neer op één stapel. Een mens tekent de laatste pagina, twee platen kloppen de stapel recht, en op de randen van de pagina’s samen staat: 1 WEEK.',
    },
  },
  {
    id: 'voice',
    slug: 'ai-customer-support',
    en: voice,
    nl: {
      title: 'Een receptie die nooit sluit',
      text: 'De AI praat en chat met bezoekers, beantwoordt vragen over de diensten en plant zelf afspraken in. Ook om drie uur ’s nachts.',
      labels: ['ook als ik offline ben', 'uur open deze week'],
      note: 'Gebouwd voor mijn eigen bureau, Virelio. Elk blokje is één uur van de week. De vragen zijn voorbeelden.',
      button: 'Druk op de bel',
      hint: 'Sleep om te draaien. Tik op een uur.',
      alt: 'Een animatie. Een stalen receptiebel staat in een ronde zee van stalen kralen. Vragen vallen erop als tekstballonnen, en elk antwoord loopt als een oranje golf door de kralen en blijft daar staan als woord. De zon gaat onder, de maan komt op, en om drie uur ’s nachts is het antwoord: altijd. Dan gaat er een hele week voorbij, en de 168 uren komen omhoog als blokjes en vormen 24/7.',
    },
  },
];

export const cardBySlug = (slug: string) => workCards.find((card) => card.slug === slug);

export function cardWords(card: WorkCard, language: 'EN' | 'NL'): CardWords {
  if (language === 'EN') return card.en;
  const { labels, ...words } = card.nl;
  return { ...words, numbers: card.en.numbers.map((n, i) => ({ ...n, label: labels[i] })) };
}
