// The Dutch of the made-up file.
export const NL = {
  'BODY SCANNER S1': 'BODYSCANNER S1', 'Made up for this picture': 'Verzonnen voor dit beeld', 'What it is': 'Wat het is', 'All parts': 'Alle onderdelen',
  'Outer shell': 'Buitenschaal', Coil: 'Spoel', 'Inner ring': 'Binnenring', 'Back plate': 'Achterplaat', Table: 'Tafel', steel: 'staal', copper: 'koper', 'glass fibre': 'glasvezel', carbon: 'koolstof',
  'Clinical test': 'Klinische test', Heart: 'Hart', Lungs: 'Longen', Spine: 'Rug', 'Heart signal': 'Hartsignaal',
  'What can go wrong': 'Wat kan er misgaan', Often: 'Vaak', 'Now and then': 'Af en toe', 'Not often': 'Niet vaak', 'Hardly ever': 'Bijna nooit', 'Never seen': 'Nooit gezien', 'How bad is it': 'Hoe erg is het',
  'The table stops too late': 'De tafel stopt te laat', 'A cable gets warm': 'Een kabel wordt warm', 'Loud noise': 'Hard geluid', 'Somebody trips': 'Iemand struikelt', 'No power': 'Geen stroom', 'Wrong name on screen': 'Verkeerde naam op scherm', low: 'laag', none: 'geen',
  'Heat test': 'Warmtetest', limit: 'grens', 'How to use it': 'Zo gebruik je het', Power: 'Stroom', fuse: 'zekering', main: 'net', table: 'tafel', coil: 'spoel', Cleaning: 'Schoonmaken',
  'Questions and answers': 'Vragen en antwoorden', 'Is it safe to touch?': 'Mag je het aanraken?', 'Can it fall over?': 'Kan het omvallen?', 'Who may switch it on?': 'Wie mag het aanzetten?', 'What if the power fails?': 'Wat als de stroom uitvalt?', 'Does it get warm?': 'Wordt het warm?', 'How is it cleaned?': 'Hoe maak je het schoon?',
  HEAD: 'HOOFD', HAND: 'HAND', CHEST: 'BORST', KNEE: 'KNIE', front: 'voor', left: 'links', right: 'rechts', '1 to 12': '1 tot 12',
  'Last page': 'Laatste pagina', 'Checked by a person': 'Nagekeken en akkoord', 'The numbers are right': 'De cijfers kloppen', 'Every risk has an answer': 'Elk risico heeft een antwoord', 'The drawings match the product': 'De tekeningen kloppen', 'Nothing is missing': 'Er ontbreekt niets', Signature: 'Getekend',
};
/** "Part 3", "Page 12": the word before a number. */
const BEFORE = {Part: 'Deel', Page: 'Pagina', Test: 'Test'};
export const dutch = (s) => NL[s] ?? s.replace(/^(Part|Page|Test) (?=\d)/, (_, w) => `${BEFORE[w]} `);
export const PROSE = 'De scanner maakt een beeld van de binnenkant van het lichaam zonder het te openen. Hij wordt gebruikt door opgeleid personeel in een ziekenhuis. Elk onderdeel dat een patiënt kan raken is getest op warmte, geluid en scherpe randen. De tafel draagt tot tweehonderd kilo en stopt meteen als iemand op de rode knop drukt. De gemeten waarden blijven binnen de grenzen die voor de test zijn vastgelegd. Een verpleegkundige kan alle buitenkanten schoonmaken met een natte doek. Valt de stroom uit, dan kan de tafel met de hand worden verschoven. De lamp is groen als het veilig is om binnen te komen. Alle resultaten zijn twee keer nagekeken door twee verschillende mensen. Het risico dat overblijft is klein en staat beschreven in hoofdstuk vier. Op het label achterop staan het nummer, het jaar en de maker.';
