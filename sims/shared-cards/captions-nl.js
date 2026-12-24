// The Dutch of every caption. A film always gives its caption in English; the page looks it up here, so the language
// button works at once, also while a film runs. A caption that is not here stays English: tools/words.mjs finds those.
const SAY = {
  // qa-swarm
  'One AI agent, playing a customer.': 'Eén AI-agent speelt een klant.',
  'Two weeks of that: 72 sessions, 72 phones.': 'Twee weken lang: 72 sessies, 72 telefoons.',
  'Something wrong? The report becomes a cube.': 'Gaat er iets mis? De melding wordt een blokje.',
  'A second agent checks all 301 reports.': 'Een tweede agent controleert alle 301 meldingen.',
  'Most reports do not make it.': 'De meeste meldingen vallen af.',
  '90 were real bugs. 55 are fixed already.': '90 waren echte bugs. 55 zijn al opgelost.',
  'The careful customer. Orders by the book, checks every price.': 'De zorgvuldige klant. Bestelt netjes, controleert elke prijs.',
  'The one who does not pay. Will it still get the lamp?': 'De klant die niet betaalt. Komt de lamp er toch?',
  'The gamer. Uses the same discount again and again.': 'De slimmerik. Gebruikt dezelfde korting keer op keer.',
  'The new customer. Has no account and starts from nothing.': 'De nieuwe klant. Heeft geen account en begint bij nul.',
  'The family. Four people, one account, one basket.': 'Het gezin. Vier mensen, één account, één winkelmand.',
  // inapp
  'A customer asks in the app.': 'Een klant vraagt iets in de app.',
  'The agent checks if the car is free.': 'De agent kijkt of de auto vrij is.',
  'One day longer. The booking is changed.': 'Een dag langer. De boeking is aangepast.',
  'This goes on all day, in Dutch and English.': 'Dit gaat de hele dag door, in het Nederlands en Engels.',
  'The agent answers them all at once.': 'De agent beantwoordt ze allemaal tegelijk.',
  'It solves 73 of the 100 alone.': 'Hij lost er 73 van de 100 zelf op.',
  'The other 27 go to a person, with the email ready.': 'De andere 27 gaan naar een mens, met de e-mail al klaar.',
  '73 of every 100 never need a person.': 'Bij 73 van de 100 is geen mens nodig.',
  'There goes your question.': 'Daar gaat je vraag.',
  'You follow this one.': 'Deze volg je.',
  'The rain stops. The agent reads them all.': 'De regen stopt. De agent leest ze allemaal.',
  'The agent is typing.': 'De agent typt.',
  'It checked the car, then changed the booking.': 'Eerst de auto gecheckt, toen de boeking aangepast.',
  'The booking moves to the other car.': 'De boeking gaat naar de andere auto.',
  'It looked, and found a car that is free.': 'Gezocht, en een vrije auto gevonden.',
  'It found the reason: a door was open.': 'De reden gevonden: er stond een deur open.',
  'It found the reason: outside the zone.': 'De reden gevonden: buiten de zone.',
  'It shows where you can charge.': 'De agent laat zien waar je kunt laden.',
  'It shows where you can park.': 'De agent laat zien waar je kunt parkeren.',
  'It opened the right invoice.': 'De juiste factuur staat open.',
  'Answered. Nobody had to pick up a phone.': 'Beantwoord. Niemand hoefde de telefoon op te nemen.',
  'This one needs a person. The email is ready.': 'Hier is een mens nodig. De e-mail staat klaar.',
  'The last block is your question.': 'Het laatste blokje is jouw vraag.',
  // tuning
  'A customer asks an online coffee shop something.': 'Een klant vraagt iets aan een online koffiewinkel.',
  'One ball is one question.': 'Eén bal is één vraag.',
  'An AI agent answers all 50.': 'Een AI-agent beantwoordt ze alle 50.',
  '40 right, 10 wrong.': '40 goed, 10 fout.',
  'A coach, also AI, reads the ten mistakes.': 'Een coach, ook AI, leest de tien fouten.',
  'It rewrites the instructions. No human helps.': 'Die herschrijft de instructies. Zonder hulp van een mens.',
  'The same questions, with the new instructions.': 'Dezelfde vragen, met de nieuwe instructies.',
  '50 of 50.': '50 van de 50.',
  'The same test once more, to be sure.': 'Dezelfde test nog een keer, voor de zekerheid.',
  '47 this time. One perfect run can be luck.': 'Nu 47. Eén perfecte run kan geluk zijn.',
  // fraud
  'A month of car rental: €1,200.': 'Een maand autohuur: € 1.200.',
  'Every late payment lifts the hammer.': 'Elke late betaling tilt de hamer hoger.',
  'They go out one by one.': 'Ze gaan er een voor een uit.',
  'Who pays on time is left alone.': 'Wie op tijd betaalt, merkt er niets van.',
  '73% fewer payment defaults.': '73% minder wanbetaling.',
  // medical
  'Everything on paper about one medical device.': 'Alles op papier over één medisch hulpmiddel.',
  'Not one page leaves the building.': 'Geen pagina verlaat het pand.',
  'Searching and writing by hand: about 3 months.': 'Zelf zoeken en schrijven: zo’n 3 maanden.',
  'The AI reads every page.': 'De AI leest elke pagina.',
  'The right ones become the file.': 'De goede worden het dossier.',
  'A person checks it and signs.': 'Een mens controleert het en tekent.',
  'About one week. It was about 3 months.': 'Ongeveer één week. Het was zo’n 3 maanden.',
  'Tap the file to open it.': 'Tik op het dossier om het te openen.',
  'Tap a page to turn it.': 'Tik op een pagina om te bladeren.',
  // voice
  'A visitor asks. The desk answers.': 'Een bezoeker vraagt iets. De receptie antwoordt.',
  'The meeting books itself.': 'De afspraak plant zichzelf in.',
  'Three at night. Omar is asleep.': 'Drie uur ’s nachts. Omar slaapt.',
  'Day after day, hour after hour.': 'Dag na dag, uur na uur.',
  '168 hours a week. The desk never closes.': '168 uur per week. De receptie sluit nooit.',
  'Yes. For companies with too much repeat work.': 'Ja. Voor bedrijven met te veel herhaalwerk.',
  'Thursday at ten is free. It is in the calendar.': 'Donderdag om tien uur kan. Het staat in de agenda.',
  'Always. Day and night.': 'Altijd. Dag en nacht.',
  'No, I am the AI at the front desk.': 'Nee, ik ben de AI van de receptie.',
  'Never. I do not sleep.': 'Nooit. Ik slaap niet.',
  'AI agents that work in the tools you already have.': 'AI-agents die werken in de tools die je al hebt.',
  'Friday at two is free. It is in the calendar.': 'Vrijdag om twee uur kan. Het staat in de agenda.',
  'No. You get an answer straight away.': 'Nee. Je krijgt meteen antwoord.',
};
const DAY = {Monday: 'Maandag', Tuesday: 'Dinsdag', Wednesday: 'Woensdag', Thursday: 'Donderdag', Friday: 'Vrijdag', Saturday: 'Zaterdag', Sunday: 'Zondag'};
const euro = (s) => `€ ${s.replace(',', '.')}`;
/** Captions with a number in them. */
const FILL = [
  [/^Paid late (\d+) of 12 times: (\d+) payments of €([\d,]+)\.$/, (late, n, e) => `${late} van de 12 keer te laat: ${n} betalingen van ${euro(e)}.`],
  [/^Paid late (\d+) of 12 times\.$/, (late) => `${late} van de 12 keer te laat betaald.`],
  [/^Now it is (\d+) payments of €([\d,]+)\.$/, (n, e) => `Nu zijn het ${n} betalingen van ${euro(e)}.`],
  [/^One is not paid: €([\d,]+) lost, not €([\d,]+)\.$/, (e, all) => `Eén wordt niet betaald: ${euro(e)} kwijt, geen ${euro(all)}.`],
  [/^Question (\d+)\. Wrong at first, right after the rewrite\.$/, (n) => `Vraag ${n}. Eerst fout, na het herschrijven goed.`],
  [/^Question (\d+)\. Right twice, and wrong the third time\.$/, (n) => `Vraag ${n}. Twee keer goed, de derde keer fout.`],
  [/^Question (\d+)\. Right in all three runs\.$/, (n) => `Vraag ${n}. Alle drie de keren goed.`],
  [/^(?:(\w+), )?(\d\d:00)\. Somebody rings\.$/, (day, hour) => `${day ? `${DAY[day]}, ` : ''}${hour}. Iemand drukt op de bel.`],
];

/** The Dutch for a caption, or null when there is none yet. */
export function dutch(text) {
  if (!text) return '';
  if (SAY[text]) return SAY[text];
  for (const [shape, say] of FILL) { const m = text.match(shape); if (m) return say(...m.slice(1)); }
  return null;
}
