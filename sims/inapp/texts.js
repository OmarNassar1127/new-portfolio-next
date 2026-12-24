// One hundred questions, Dutch and English as they come. The app and the questions are made up; what they ask for is what
// the agent does: it checks, then extends a booking or changes the car, finds a free one, opens the invoice, tells why a
// trip can't end. The rest goes to a person, with the email written already. The split of 73 and 27 is the measured one.
// Each: [question, answer]. `/` is a new line, `>` a button.
/** On the Dutch page the first question, the app and the invoice are Dutch too. */
export const FIRST = {
  en: {q: 'Can I keep the car/one more day?', a: 'Friday is free./It is yours.', typed: 'Can I keep the car one more day?', days: ['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su'], app: {name: 'Help', state: 'Answers right away', hello: 'Hi Noor, what can I do?', ask: 'Ask anything'}, bill: {name: 'Invoice', trip: 'Trip', km: 'Kilometres', plan: 'Plan', total: 'Total', paid: 'Paid', month: 'May'}},
  nl: {q: 'Mag ik de auto een/dag langer houden?', a: 'Vrijdag is vrij./Hij is van jou.', typed: 'Mag ik de auto een dag langer houden?', days: ['Ma', 'Di', 'Wo', 'Do', 'Vr', 'Za', 'Zo'], app: {name: 'Hulp', state: 'Antwoord meteen', hello: 'Hoi Noor, wat kan ik doen?', ask: 'Stel je vraag'}, bill: {name: 'Factuur', trip: 'Rit', km: 'Kilometers', plan: 'Abonnement', total: 'Totaal', paid: 'Betaald', month: 'mei'}},
};
export const EXTEND = [
  ['Can I keep the car/one more day?', 'Friday is free./It is yours.'],
  ['Mag ik de auto een/dag langer houden?', 'Ja, verlengd./>Toon boeking'],
  ['I need it until/Sunday, possible?', 'Until Sunday it is./>Show booking'],
  ['Trein valt uit, mag/ik nog een dag?', 'Ja, een dag erbij./>Toon boeking'],
  ['One extra day/please', 'Done, one day added./>Show booking'],
  ['Ik red het vandaag/niet, morgen ok?', 'Is goed, tot morgen./>Toon boeking'],
  ['Still moving house,/one more day?', 'Sure, it is extended./>Show booking'],
  ['Kan er nog een/dagje bij?', 'Dagje erbij./>Toon boeking'],
  ['Flight is delayed,/extend by a day?', 'Extended. Safe flight./>Show booking'],
  ['Verlengen tot/vrijdag graag', 'Verlengd tot vrijdag./>Toon boeking'],
];
export const SWAP = [
  ['Can I get a/bigger car?', 'Yes, take this one./>Show my car'],
  ['Kan ik een andere/auto krijgen?', 'Ja, deze is nu van jou./>Toon mijn auto'],
  ['Can I switch to/an automatic?', 'Changed to this one./>Show my car'],
];
export const FREE = [
  ['Is there a car free/this weekend?', 'Yes, this one is free./>Show the car'],
  ['Is er zaterdag nog/een auto vrij?', 'Ja, deze is vrij./>Toon de auto'],
  ['Do you have a car/for Saturday?', 'This one is ready./>Show the car'],
  ['Zaterdag een auto/voor vijf personen?', 'Deze past en is vrij./>Toon de auto'],
];
/** Why a trip can't be ended: a door that is open, a car outside the zone. */
export const REASON = {
  door: [['Why can\'t I end/my trip?', 'A door is still open./>Show the car']],
  zone: [['Trip won\'t end,/what now?', 'You left the zone./>Open the map'], ['Rit stoppen lukt/hier niet', 'Je staat buiten de zone./>Open de kaart']],
};
export const SPOT = {
  post: [['Where can I/charge?', 'At this post./>Open the map'], ['Waar kan ik/laden?', 'Bij deze paal./>Open de kaart'], ['Is there a charger/near me?', 'Yes, on the square./>Open the map']],
  bay: [['Where do I park/when I am done?', 'In this bay./>Open the map'], ['Waar mag ik de/auto neerzetten?', 'In dit vak./>Open de kaart']],
};
export const INVOICE = [
  ['What is this/invoice for?', 'Three trips in May./>Open invoice'],
  ['Waar is deze/factuur van?', 'Je ritten in mei./>Open factuur'],
  ['Did my payment/go through?', 'Yes, it is paid./>Open invoice'],
  ['Is mijn factuur/betaald?', 'Ja, op maandag./>Open factuur'],
  ['Why is it more/than last month?', 'Two extra trips./>Open invoice'],
  ['Waarom betaal ik/meer dan in april?', 'Je reed verder./>Open factuur'],
  ['Can I see my/last invoice?', 'Here it is./>Open invoice'],
  ['Mag ik de factuur/van juni?', 'Hier is hij./>Open factuur'],
  ['When do I/have to pay?', 'Before the 28th./>Open invoice'],
  ['Wat staat er/nog open?', 'Alles is betaald./>Open facturen'],
  ['Which trips are/on this bill?', 'These four./>Open invoice'],
  ['Hoeveel heb ik/in mei gereden?', 'Dat staat hierop./>Open factuur'],
  ['Is there a fine/on my invoice?', 'No, only trips./>Open invoice'],
  ['Wat is die/negen euro?', 'Je abonnement./>Open factuur'],
];
export const READ = [
  ['Which plan/do I have?', 'The small one./>Show my plan'],
  ['Welk abonnement/heb ik?', 'Het kleine./>Toon abonnement'],
  ['What does an/hour cost me?', 'It is in your plan./>Show my plan'],
  ['Wat kost een/kilometer?', 'Dat zie je hier./>Toon tarief'],
  ['Is a bigger plan/cheaper for me?', 'Compare them here./>Show plans'],
  ['Kan ik ook per/dag huren?', 'Ja, met dagtarief./>Toon tarief'],
  ['How many hours/do I have left?', 'Six this month./>Show my plan'],
  ['Wat zit er in/mijn abonnement?', 'Alles op een rij./>Toon abonnement'],
  ['Why can\'t I/book a car?', 'Your licence ran out./>Open profile'],
  ['Waarom kan ik/niet boeken?', 'Je rijbewijs mist nog./>Open profiel'],
  ['My booking is/blocked, why?', 'One invoice is open./>Open invoice'],
  ['Boeken lukt niet,/hoe komt dat?', 'Er staat iets open./>Open factuur'],
  ['Which papers do/I need?', 'Licence and an ID./>Read more'],
  ['Moet ik de tank/vol terugbrengen?', 'Een kwart is genoeg./>Lees meer'],
  ['Can my wife/drive too?', 'With her own account./>Read more'],
  ['Zit er een kinder-/zitje in?', 'Nee, neem er een mee./>Lees meer'],
  ['Can I drive it/to Belgium?', 'Yes, you can./>Read the rules'],
  ['Mag de hond mee?', 'Ja, in een bench./>Lees de regels'],
  ['Is it automatic/or manual?', 'An automatic./>Show the car'],
  ['Hoe werkt de/laadpas?', 'Zo laad je ermee./>Bekijk uitleg'],
  ['How many bags/fit in?', 'Two large, two small./>Show the car'],
  ['Hoe oud moet ik/zijn om te rijden?', 'Achttien of ouder./>Lees de regels'],
  ['Do you have/winter tyres?', 'All cars have them./>Read more'],
  ['Heeft hij een/trekhaak?', 'Deze niet./>Toon de auto'],
  ['How do I open/the boot?', 'Press the logo./>See how'],
  ['Waar zit de/krik?', 'Onder de mat./>Bekijk uitleg'],
  ['Does it have/CarPlay?', 'Yes, with a cable./>See how'],
  ['Hoe start ik/de auto?', 'Met je telefoon./>Bekijk uitleg'],
  ['What if I am ten/minutes late?', 'This is the rule./>Read the rules'],
  ['Mag ik roken in/de auto?', 'Nee, dat mag niet./>Lees de regels'],
  ['Can I pay/with a card?', 'Yes, any card./>Show payment'],
  ['Kan ik betalen/met iDEAL?', 'Ja, dat kan./>Toon betaling'],
  ['Can I drive/at Christmas?', 'Yes, every day./>Read more'],
  ['Hoe laat begint/mijn boeking?', 'Om half drie./>Toon boeking'],
];
/** For a person: damage, money back, promises, an exception. The agent writes the email. */
export const PERSON = [
  'Somebody hit my/parked car', 'Ik heb schade/gereden', 'I want my/money back', 'Mijn factuur/klopt niet', 'I left my bag/in the car', 'Er brandt een/rood lampje', 'This fine is/not mine', 'Ik heb een/klacht', 'I was charged/twice', 'Er zit een kras/op de deur', 'Can I talk to/a human?', 'Korting voor/tien auto\'s?', 'The car smells/of smoke', 'Kan ik in twee/keer betalen?', 'I lost the/charging card', 'Mag de boete/eraf?', 'Can you make/an exception?', 'Mijn vader is ziek,/geld terug?', 'Your colleague/promised me this', 'Wie betaalt de/sleepkosten?', 'A film crew needs/twelve cars', 'Verkeerd getankt,/wat nu?', 'I hit a pole,/sorry', 'Er ligt glas/op de stoel', 'Can we make a/yearly deal?', 'Dit is de derde/keer dat ik vraag', 'The brakes make/a noise',
];
export const EMAIL = {en: ['Your email is ready./>Read and send', 'I wrote the email./>Read and send', 'This one is for a person./>Open email'], nl: ['Je mail staat klaar./>Lees en verstuur', 'Ik schreef de mail./>Lees en verstuur', 'Hier kijkt een mens naar./>Open mail']};
