// Alle Inhalte an einem Ort: Substanzen, Unterstützung, Körper-Zeitleiste, Münzen, Sprüche.
// Vor einem echten Release von Suchtmediziner:innen gegenlesen lassen.

// warn: Entzug kann körperlich gefährlich werden
const SUBS = [
  { k: 'alkohol', n: 'Alkohol', warn: 1 },
  { k: 'nikotin', n: 'Nikotin' , sub: 'Zigaretten, Tabak' },
  { k: 'cannabis', n: 'Cannabis' },
  { k: 'kokain', n: 'Kokain', sub: 'auch Crack' },
  { k: 'amphetamin', n: 'Amphetamin', sub: 'Speed' },
  { k: 'meth', n: 'Methamphetamin', sub: 'Crystal' },
  { k: 'opioide', n: 'Opioide', sub: 'Heroin, Fentanyl, Tilidin, Oxycodon' },
  { k: 'benzos', n: 'Benzos', sub: 'auch Z-Substanzen', warn: 1 },
  { k: 'mdma', n: 'MDMA', sub: 'Ecstasy' },
  { k: 'ketamin', n: 'Ketamin' },
  { k: 'lachgas', n: 'Lachgas' },
  { k: 'ghb', n: 'GHB/GBL', warn: 1 },
  { k: 'pregabalin', n: 'Pregabalin', sub: 'auch Gabapentin', warn: 1 },
  { k: 'andere', n: 'Etwas anderes', sub: 'eigener Name' },
];

// for: bei welcher Substanz wird es angeboten. fx: wie es die Körper-Zeitleiste verändert.
const AIDS = [
  { k: 'methadon', n: 'Methadon / Levomethadon', for: ['opioide'], fx: 'ost' },
  { k: 'bupre', n: 'Buprenorphin', sub: 'Tabletten, Film oder Depot', for: ['opioide'], fx: 'ost' },
  { k: 'morphin', n: 'Retardiertes Morphin', for: ['opioide'], fx: 'ost' },
  { k: 'diamorphin', n: 'Diamorphin', sub: 'in Behandlung', for: ['opioide'], fx: 'ost' },
  { k: 'naltrexon', n: 'Naltrexon', for: ['opioide', 'alkohol'], fx: 'ntx' },
  { k: 'acamprosat', n: 'Acamprosat', for: ['alkohol'] },
  { k: 'disulfiram', n: 'Disulfiram', for: ['alkohol'], fx: 'dsf' },
  { k: 'pflaster', n: 'Nikotinpflaster', for: ['nikotin'], fx: 'nrt' },
  { k: 'kaugummi', n: 'Nikotinkaugummi, Lutschtablette, Spray', for: ['nikotin'], fx: 'nrt' },
  { k: 'vareniclin', n: 'Vareniclin', for: ['nikotin'], fx: 'rez' },
  { k: 'cytisin', n: 'Cytisin', for: ['nikotin'], fx: 'rez' },
  { k: 'bupropion', n: 'Bupropion', for: ['nikotin'] },
  { k: 'vape', n: 'E-Zigarette', sub: 'wenn du sie als Umstieg nutzt', for: ['nikotin'], fx: 'vape' },
  { k: 'taper', n: 'Ausschleichen nach ärztlichem Plan', for: ['benzos', 'pregabalin'], fx: 'taper' },
];

const AIDTEXT = {
  dsf: ['Mit Disulfiram knallt Alkohol richtig übel rein, auch Tage nach der letzten Tablette. Herzrasen, Atemnot, Kreislauf: 112.'],
  ost: ['Du bist in Behandlung, das zählt hier voll. Stabil eingestellt sein senkt das Risiko zu sterben deutlich. Nicht allein absetzen. Dosis verpasst? Erst die Praxis fragen, die Toleranz sinkt schnell. Vorsicht mit Alkohol und Benzos dazu.', 'https://www.euda.europa.eu/best-practice/evidence-summaries/opioid-substitution-treatment-ost-methadone-maintenance-reduce-mortality_en'],
  nrt: ['Der Rauch ist weg, darum gehts zuerst. Das Nikotin schleichst du später aus.'],
  vape: ['Kein Tabakrauch mehr. Zum Dampfen weiß man langfristig noch wenig.'],
  rez: ['Dein Medikament sitzt direkt am Nikotinrezeptor und macht seinen Job.'],
  ntx: ['Naltrexon blockt Opioide. Nicht dagegen ankonsumieren, das kann tödlich enden. Nach dem Absetzen ist deine Toleranz sehr niedrig.'],
  taper: ['Du schleichst nach Plan aus. Zählt als auf Kurs. Am Plan drehst du nur mit deiner Praxis.'],
};

const WHO = 'https://www.who.int/news-room/q-a-detail/health-benefits-of-smoking-cessation';
// [Tag, Text, Quelle, ausgeblendet bei]
const BODY = {
  alkohol: [
    [1, 'Zittern und Schwitzen können kommen, Krämpfe auch. Wirds heftig: 112.', 'https://pmc.ncbi.nlm.nih.gov/articles/PMC6761825/'],
    [3, 'Heikle Phase. Verwirrt oder siehst Sachen? Sofort 112.', 'https://my.clevelandclinic.org/health/diseases/alcohol-withdrawal'],
    [7, 'Das Gröbste ist meist durch. Schlaf ist oft noch mies.', 'https://www.health.harvard.edu/a-to-z/alcohol-withdrawal-a-to-z'],
    [30, 'Blutdruck kann jetzt runtergehen.', 'https://pubmed.ncbi.nlm.nih.gov/29730627/'],
    [31, 'Dein Hirn erholt sich wohl im ersten Monat am schnellsten. Den hast du.', 'https://pmc.ncbi.nlm.nih.gov/articles/PMC10902196'],
    [90, 'Schlaf kann noch zicken. Liegt nicht an dir.', 'https://pmc.ncbi.nlm.nih.gov/articles/PMC2778757/'],
    [220, 'Dein Hirn sieht vielerorts fast wieder aus wie bei anderen. Kleine Studie, gute Richtung.', 'https://pubmed.ncbi.nlm.nih.gov/37657667/'],
  ],
  nikotin: [
    [1, 'Kohlenmonoxid im Blut: wieder normal.', WHO],
    [2, 'Oft der härteste Tag. Gereizt, hungrig. Danach wirds bei den meisten ruhiger.', 'https://pubmed.ncbi.nlm.nih.gov/17365764/', 'nrt vape'],
    [14, 'Lunge und Kreislauf ziehen an. Treppen gehen oft leichter.', WHO, 'vape'],
    [28, 'Entzug ist bei vielen durch. Ab und zu Bock bleibt.', 'https://pubmed.ncbi.nlm.nih.gov/17365764/', 'nrt vape'],
    [45, 'Viele sind jetzt besser drauf als mit Kippe.', 'https://pubmed.ncbi.nlm.nih.gov/33687070/', 'vape'],
    [84, 'Die Nikotinrezeptoren im Kopf sind oft wieder normal.', 'https://pmc.ncbi.nlm.nih.gov/articles/PMC2796827', 'nrt vape rez'],
    [365, 'Herzrisiko etwa halb so hoch wie bei Leuten, die weiter rauchen.', 'https://www.who.int/tobacco/quitting/benefits/en/', 'vape'],
  ],
  cannabis: [
    [1, 'Gereizt, unruhig, kein Hunger. Geht vielen so.', 'https://pubmed.ncbi.nlm.nih.gov/12943018/'],
    [2, 'Dein Kopf fängt schon an, sich zu erholen. Tag 2 bis 6 sind trotzdem oft die härtesten.', 'https://pmc.ncbi.nlm.nih.gov/articles/PMC4742341'],
    [14, 'Das meiste ist oft durch. Wilde Träume können bleiben.', 'https://pubmed.ncbi.nlm.nih.gov/12943018/'],
    [28, 'Die THC-Rezeptoren im Kopf waren in Studien jetzt wieder normal.', 'https://pubmed.ncbi.nlm.nih.gov/21747398/'],
  ],
  kokain: [
    [1, 'Platt, mies drauf, Mordshunger. Typisch.', 'https://medlineplus.gov/ency/article/000947.htm'],
    [14, 'Laune kommt bei vielen langsam zurück.', 'https://pubmed.ncbi.nlm.nih.gov/10812287/'],
    [28, 'Weniger Druck, klarerer Kopf. So liefs in einer Studie.', 'https://pubmed.ncbi.nlm.nih.gov/10812287/'],
    [30, 'Achtung: Trigger können jetzt stärker ziehen als am Anfang. Auch wenns gut läuft.', 'https://pmc.ncbi.nlm.nih.gov/articles/PMC5206796'],
    [180, 'Vorne im Hirn kann sich wieder was aufbauen. Zeigt eine Studie.', 'https://pmc.ncbi.nlm.nih.gov/articles/PMC5085900'],
    [365, 'Dein Denken kann sich bis hier zum Teil erholen.', 'https://pmc.ncbi.nlm.nih.gov/articles/PMC4104339'],
  ],
  meth: [
    [1, 'Crash: viel pennen, viel essen, leer im Kopf. Dein Körper holt nach.', 'https://pubmed.ncbi.nlm.nih.gov/16128721/'],
    [7, 'Die krasseste Phase endet oft um Tag 7 bis 10.', 'https://pubmed.ncbi.nlm.nih.gov/16128721/'],
    [21, 'Was noch da ist, ist meist schwächer.', 'https://pubmed.ncbi.nlm.nih.gov/16128721/'],
    [35, 'Suchtdruck kann noch da sein. Bist du nicht allein mit.', 'https://pubmed.ncbi.nlm.nih.gov/20840201/'],
    [270, 'Dein Dopamin-System erholt sich deutlich. Gedächtnis braucht teils länger.', 'https://webarchive.library.unt.edu/eot2008/20090812233229/http:/drugabuse.gov/NIDA_Notes/NNVol17N1/Methamphetamine.html'],
    [420, 'Dopamin-System noch mal besser. Winzige Studie, fünf Leute.', 'https://researchconnect.stonybrook.edu/en/publications/loss-of-dopamine-transporters-in-methamphetamine-abusers-recovers/'],
  ],
  opioide: [
    [1, 'Der Entzug geht los. Bei Heroin oft nach 8 bis 24 Stunden.', 'https://www.thecarlatreport.com/ext/resources/factsheets/OUDFB1e/Opioid-Withdrawal-Time-Course-and-Symptoms.pdf', 'ost'],
    [3, 'Oft der Höhepunkt, wie ne fiese Grippe. Deine Toleranz sinkt schon.', 'https://www.thecarlatreport.com/ext/resources/factsheets/OUDFB1e/Opioid-Withdrawal-Time-Course-and-Symptoms.pdf', 'ost'],
    [7, 'Körperlich wirds meist ruhiger. Aber: Deine alte Menge kann dich jetzt umbringen.', 'https://www.gov.uk/government/publications/opioid-substitution-treatment-guide-for-keyworkers/part-4-supporting-opioid-detoxification', 'ost'],
    [30, 'Hormone wie Testosteron können sich einpendeln.', 'https://practicalneurology.com/articles/2012-nov-dec/expert-opinion-male-opioid-induced-hypogonadism-in-the-management-of-chronic-pain', 'ost'],
    [90, 'Druck und miese Laune können noch nachhängen. Geht meist vorbei.', 'https://www.drugs.com/medical-answers/long-opioid-withdrawal-3561223', 'ost'],
  ],
  benzos: [
    [1, 'Angst und Schlaflosigkeit können zurückknallen, je nach Mittel auch später.', 'https://pubmed.ncbi.nlm.nih.gov/7841856/', 'taper'],
    [14, 'Kommt in Wellen. Oft gehts rund zwei Wochen.', 'https://pubmed.ncbi.nlm.nih.gov/7841856/', 'taper'],
    [28, 'Bei vielen wirds ruhiger. Manche brauchen länger.', 'https://pubmed.ncbi.nlm.nih.gov/1675688/', 'taper'],
    [180, 'Denken und Gedächtnis werden besser, oft aber noch nicht ganz.', 'https://research.usc.edu.au/esploro/outputs/journalArticle/Persistence-of-cognitive-effects-after-withdrawal/99450684902621', 'taper'],
    [365, 'Merkst du immer noch was? Sprich mit der Praxis.', 'https://pubmed.ncbi.nlm.nih.gov/1675688/', 'taper'],
  ],
  mdma: [
    [365, 'In einer Studie fast wieder wie Leute ohne Konsum. Beim Gedächtnis nicht immer.', 'https://pubmed.ncbi.nlm.nih.gov/12621003/'],
  ],
  ketamin: [
    [30, 'Die Blase wird bei den meisten besser, je länger die Pause. Schmerzen oder Blut beim Pinkeln: ab in die Praxis.', 'https://pubmed.ncbi.nlm.nih.gov/21684556/'],
  ],
  lachgas: [
    [1, 'Taub, Kribbeln, wackliger Gang? Bald in die Praxis und Vitamin B12 ansprechen.', 'https://pmc.ncbi.nlm.nih.gov/articles/PMC9015005'],
    [90, 'Nerven erholen sich oft über Monate. Nicht immer ganz.', 'https://pmc.ncbi.nlm.nih.gov/articles/PMC9015005'],
  ],
};
BODY.amphetamin = BODY.meth;
const KELLY = 'https://pubmed.ncbi.nlm.nih.gov/29473966/';
const BODY_ALL = [
  [180, 'Zwischendurch mies drauf im ersten Jahr? Haben viele. Geht meist vorbei.', KELLY],
  [1825, 'Vom besseren Leben ist jetzt das meiste da.', KELLY],
];
const BODY_NOTE = {
  amphetamin: 'Fast alle Daten kommen aus Studien zu Crystal.',
  mdma: 'Dazu gibts wenig gute Studien.',
  ketamin: 'Wie sich das Hirn erholt, weiß man noch nicht gut.',
  lachgas: 'Dazu gibts wenig gute Studien.',
  ghb: 'Dazu gibts kaum gute Studien.',
  pregabalin: 'Dazu gibts kaum gute Studien.',
  andere: 'Für eigene Einträge haben wir keine Daten.',
};

// Tages-Münzen: Metall und Motiv
const COINS = [
  [1, 'Schlüssel', 'cu'], [3, 'Faust', 'cu'], [7, 'Sneaker', 'cu'], [14, 'Hantel', 'cu'],
  [21, 'Block', 'ms'], [30, 'Boombox', 'ms'], [45, 'Mikro', 'ms'], [60, 'Bahn', 'ms'],
  [90, 'Blitz', 'ag'], [120, 'Flügel', 'ag'], [180, 'Anker', 'ag'], [270, 'Berg', 'ag'],
  [365, 'Krone', 'au'], [500, 'Diamant', 'au'], [730, 'Doppelkrone', 'bi'],
].map(([d, n, m]) => ({ d, n, m }));
for (let y = 3; y <= 50; y++) COINS.push({ d: Math.round(y * 365.25), n: y + ' Jahre', m: 'bi', y });

const XCOINS = {
  wieder: { n: 'Comeback', m: 'au', t: 'Hingefallen, aufgestanden, 7 Tage frei.' },
  ehrlich: { n: 'Ehrlich', m: 'cu', t: 'Eingetragen statt verschwiegen. Gibts einmal.' },
  welle1: { n: 'Druck', m: 'ms', t: 'Suchtdruck kam. Du bist geblieben.', num: 1 },
  welle5: { n: 'Druck', m: 'ms', t: 'An 5 Tagen Druck ausgehalten.', num: 5 },
  welle20: { n: 'Druck', m: 'ag', t: 'An 20 Tagen Druck ausgehalten.', num: 20 },
  welle50: { n: 'Druck', m: 'au', t: 'An 50 Tagen Druck ausgehalten.', num: 50 },
  allein: { n: 'Rücken', m: 'ag', t: 'Mit jemandem geredet. Hinter dir steht wer.' },
  plan: { n: 'Plan', m: 'cu', t: 'Du weißt, was du machst, wenns eng wird.' },
};

// t: ruhig = auch an schweren Tagen; neu = nur nach einem Eintrag; no = nicht bei diesen Substanzen; only = nur dort
const LINES = [
  ['Heute reicht.', 'ruhig'],
  ['Kein Stress. Nur heute.', 'ruhig'],
  ['Morgen ist morgen.', 'ruhig'],
  ['Aufgestanden. Zählt.', 'neu'],
  ['Deine Tage sind noch da.', 'neu'],
  ['Stabil geblieben.'],
  ['Tag im Sack.'],
  ['Läuft bei dir.'],
  ['Nein sagen ist auch Flex.'],
  ['Der Druck labert nur.'],
  ['Klatscht keiner? Zahl stimmt trotzdem.'],
  ['Früh im Bett. Auch Straße.'],
  ['Kein Filmriss. Nur Film.', '', 'nikotin'],
  ['Du kennst den Film. Du weißt, wie er ausgeht.'],
  ['Langweiliger Abend? Nehm ich.'],
  ['Mieser Tag, trotzdem frei.'],
  ['Rückgrat ist auch ein Muskel.'],
  ['Wird nicht jeden Tag leichter. Aber öfter.'],
  ['Schlaf kommt noch. Bleib dran.', 'frueh'],
  ['Wasser im Glas, Krone auf.', '', '', 'alkohol'],
  ['Mehr Cash in der Tasche.', 'geld'],
];

const TRIG = ['Stress', 'Streit', 'Langeweile', 'Party', 'Leute von früher', 'Schmerzen', 'schlecht gepennt', 'einfach so', 'keine Ahnung'];
const HELPS = ['jemandem schreiben', 'Zeug loswerden', 'pennen', 'Beratung', 'nichts davon'];

const HOT = [
  ['Notruf', '112', 'Bewusstlos, Krampf, Atemnot, Verwirrtheit'],
  ['TelefonSeelsorge', '0800 1110111', 'Kostenlos, rund um die Uhr, anonym. Auch 0800 1110222 oder 116 123'],
  ['Sucht & Drogen Hotline', '01806 313031', '20 Cent pro Anruf, täglich 8 bis 24 Uhr'],
  ['Rauchstopp-Telefon', '0800 8313131', 'Kostenlos, Mo bis Do 10 bis 22 Uhr, Fr bis So 10 bis 18 Uhr'],
];
const TOLERANZ = 'Nach einer Pause verträgst du viel weniger. Deine alte Menge kann dich jetzt umbringen, vor allem mit Alkohol, Benzos oder Pregabalin dazu. Sei nicht allein. Hol dir Naloxon aus der Apotheke. Kaum wach zu kriegen, atmet langsam oder gar nicht, blaue Lippen: sofort 112.';
const TOLKURZ = 'Nach einer Pause kann deine alte Menge tödlich sein. Nicht allein sein, Naloxon dahaben, Notfall 112.';
// Wenn jemand die Substanz nicht nennen will, gelten die Hinweise vorsorglich
const ANONWARN = 'Musst du nicht sagen, alles gut. Nur falls es um Alkohol, Benzos, GHB/GBL oder Pregabalin geht: Nach täglichem oder viel Konsum ist kalt aufhören gefährlich, bis hin zu Krampfanfällen. Hol dir eine Praxis oder Entgiftung dazu. Krampf, verwirrt, siehst Sachen, starkes Zittern mit Fieber: 112.';
const entzug = n => `Hast du ${n} täglich oder viel genommen, ist kalt aufhören gefährlich, bis hin zu Krampfanfällen. Hat nichts mit Willen zu tun. Hol dir eine Praxis oder Entgiftung dazu. Schon mal einen Krampfanfall oder ein Delir gehabt? Dann bitte nicht zu Hause. Krampf, verwirrt, siehst Sachen, starkes Zittern mit Fieber: 112.`;
