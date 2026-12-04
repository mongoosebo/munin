// Munin – statisk innhold: oppgaveforslag, Munins replikker og guiden for psykisk helse.
// All tekst er skrevet for å være vennlig og uten skyldfølelse. Endre fritt.

export const CATEGORIES = {
  hygiene: { label: 'Kroppspleie', icon: '🪥' },
  home:    { label: 'Hjemmet',     icon: '🏠' },
  self:    { label: 'Meg selv',    icon: '🌱' },
};

// `tiny` er den minste mulige versjonen av oppgaven, vist i lav-energi-modus.
// Oppgaver med `essential: true` vises også på de tyngste dagene.
export const TEMPLATES = [
  { title: 'Puss tennene (morgen)', icon: '🪥', category: 'hygiene', time: '09:00', repeat: { type: 'daily' }, essential: true,
    tiny: 'Selv 30 sekunder teller. Eller bruk munnskyll.' },
  { title: 'Puss tennene (kveld)', icon: '🪥', category: 'hygiene', time: '22:00', repeat: { type: 'daily' }, essential: true,
    tiny: 'En rask puss – tanntråd kan vente til en annen dag.' },
  { title: 'Dusj', icon: '🚿', category: 'hygiene', time: '10:00', repeat: { type: 'days', days: [1, 3, 5] },
    tiny: 'Vask deg med en våt klut, eller bare vask ansiktet.' },
  { title: 'Vask ansiktet', icon: '💧', category: 'hygiene', time: '09:10', repeat: { type: 'daily' },
    tiny: 'Skvett litt vann i ansiktet. Ferdig.' },
  { title: 'Ta på rene klær', icon: '👕', category: 'hygiene', time: '09:30', repeat: { type: 'daily' },
    tiny: 'Bare en ren t-skjorte eller rene sokker.' },
  { title: 'Deodorant', icon: '🧴', category: 'hygiene', time: '09:20', repeat: { type: 'daily' }, essential: true,
    tiny: 'To sekunder. Du klarer det.' },
  { title: 'Ta medisin', icon: '💊', category: 'self', time: '09:00', repeat: { type: 'daily' }, essential: true,
    tiny: 'Tablett og et glass vann.' },
  { title: 'Drikk et glass vann', icon: '🥛', category: 'self', time: '12:00', repeat: { type: 'daily' }, essential: true,
    tiny: 'Noen slurker holder.' },
  { title: 'Spis noe', icon: '🍞', category: 'self', time: '13:00', repeat: { type: 'daily' }, essential: true,
    tiny: 'Alt teller: en banan, knekkebrød, en yoghurt.' },
  { title: 'Få litt dagslys', icon: '☀️', category: 'self', time: '14:00', repeat: { type: 'daily' },
    tiny: 'Åpne et vindu, eller stå på trappa i ett minutt.' },
  { title: 'Ta oppvasken', icon: '🍽️', category: 'home', time: '18:00', repeat: { type: 'daily' },
    tiny: 'Vask bare det du trenger til neste måltid.' },
  { title: 'Ta ut søpla', icon: '🗑️', category: 'home', time: '19:00', repeat: { type: 'days', days: [2, 5] },
    tiny: 'Bare knyt igjen posen og sett den ved døra.' },
  { title: 'Klesvask', icon: '🧺', category: 'home', time: '11:00', repeat: { type: 'days', days: [6] },
    tiny: 'Bare legg én maskin i vaskemaskinen. Bretting er valgfritt.' },
  { title: 'Skift sengetøy', icon: '🛏️', category: 'home', time: '12:00', repeat: { type: 'every', n: 14 },
    tiny: 'Bare putevaret i dag.' },
  { title: '5 minutters rydding', icon: '🧹', category: 'home', time: '20:00', repeat: { type: 'daily' },
    tiny: 'Legg på plass fem ting. Bare fem.' },
  { title: 'Tørk av kjøkkenbenken', icon: '🧽', category: 'home', time: '18:30', repeat: { type: 'days', days: [1, 4] },
    tiny: 'Tørk av det ene stedet du bruker mest.' },
  { title: 'Vask badeservanten', icon: '🚰', category: 'home', time: '11:30', repeat: { type: 'days', days: [0] },
    tiny: 'En rask tørk med et vått tørkepapir.' },
  { title: 'Støvsug', icon: '🌀', category: 'home', time: '12:00', repeat: { type: 'days', days: [0] },
    tiny: 'Bare gulvet du går mest på.' },
];

export const MUNIN = {
  greetMorning: [
    'God morgen! Jeg er Munin. Skal vi se på dagen sammen? Bare litt.',
    'Kra! En ny dag. Du trenger ikke gjøre alt – bare én ting om gangen.',
    'God morgen. Jeg fløy innom for å si: du trenger ikke fortjene hvile.',
  ],
  greetDay: [
    'Hei igjen! Jeg har passet på lista di. Den er fortsatt vennlig, jeg lover.',
    'Kra! Godt å se deg. Vil du velge én liten ting?',
  ],
  greetEvening: [
    'God kveld. Uansett hvordan dagen var, så kom du deg gjennom den.',
    'Kveld, venn. Én bitteliten ting før leggetid – eller bare hvile. Begge deler er greit.',
  ],
  done: [
    'Du klarte det! Jeg gjør en liten ravnedans. 🎉',
    'Kra kra! Det teller. Alt teller.',
    'Se på deg! Den skriver jeg i hukommelsen. (Hukommelse er bokstavelig talt navnet mitt.)',
    'Ferdig! Odin hadde vært stolt. Det er i hvert fall jeg.',
    'Fint. Små steg er også steg.',
    'Den er av lista! Pust ut og nyt det.',
  ],
  allDone: [
    'Alt for i dag er gjort! Du får herved én skinnende, innbilt småstein. 🪨✨',
    'Alt ferdig! Resten av dagen er din. Helt ærlig.',
  ],
  lowEnergy: [
    'Lite energi i dag? Da ser vi bare på det viktigste, i minste versjon. Det er mer enn nok.',
    'Takk for at du sier det. I dag tar vi det rolig. Jeg har gjemt alt som kan vente.',
  ],
  okayEnergy: [
    'Grei er bra! La oss se hva som føles overkommelig.',
  ],
  goodEnergy: [
    'Oi, en god dag! La oss bruke den – men husk å ta det i ditt eget tempo.',
  ],
  nudge: [
    'Psst… «{task}» venter. Vil du prøve minste versjon?',
    'Kra? Bare sjekker inn. «{task}» kan gå fort. Ingen press.',
    'Jeg ser at «{task}» fortsatt står åpen. Vil du heller hoppe over den i dag? Det er også greit.',
  ],
  skip: [
    'Hoppet over – og det er helt greit. Hvile er et gyldig valg.',
    'Ok, flyttet ut av veien. I morgen er en ny dag.',
  ],
  idle: [
    'Visste du at ravner kan huske ansikter i årevis? Jeg skal huske ditt. Du gjør det bedre enn du tror.',
    'Tips: hvis en oppgave føles enorm, prøv å gjøre den dårlig. Dårlig gjort er fortsatt gjort.',
    'Påminnelse: å drikke litt vann er en hel prestasjon på en tung dag.',
    'Du trenger ikke føle deg motivert for å begynne. Noen ganger kommer motivasjonen etterpå.',
    'Kra. Sitter bare her sammen med deg. Ingen oppgaver nødvendig.',
    'Rot hjemme betyr ikke at du feiler. Det betyr at du har hatt det tungt.',
    'Tips: sett på én sang og rydd bare til den er ferdig.',
    'Å være snill mot seg selv er ikke latskap. Det er sånn folk orker å fortsette.',
    'Hugin er broren min. Han tenker. Jeg husker – for eksempel at du betyr noe.',
  ],
};

export const AFFIRMATIONS = [
  'Å ta vare på seg selv er ingen moralsk prøve. Det er bare omsorg.',
  'En tung dag betyr ikke at du er dårlig.',
  'Du kan begynne på nytt når som helst på dagen – ikke bare om morgenen.',
  'Hvile er en del av planen, ikke en pause fra den.',
  'Å gjøre noe lite er uendelig mye mer enn ingenting.',
  'Følelser er som vær. De går over, selv når det ikke føles sånn.',
  'Du har lov til å trenge hjelp.',
  'Verdien din måles ikke i ren oppvask.',
  'Fremgang går ikke i rett linje. Den er mer som en ravn som flyr – litt i sløyfer, men den kommer fram.',
  'Vær like tålmodig med deg selv som du ville vært med en venn.',
  'Ikke alle dager trenger å være produktive. Noen dager handler om å komme seg gjennom, og det er nok.',
  'At du prøver, sier mye om deg.',
];

// Guide for psykisk helse. Ikke medisinske råd – ment som en vennlig følgesvenn.
export const GUIDE = [
  {
    id: 'heavy', icon: '🌧️', title: 'Når alt føles tungt',
    body: `
<p>Depresjon gjør ofte enkle ting enorme. Det er ikke svakhet eller latskap – det er et symptom. Hjernen jobber med mindre drivstoff enn vanlig.</p>
<ul>
  <li><b>Senk lista.</b> På tunge dager er målet <i>godt nok</i>, ikke perfekt.</li>
  <li><b>Hverdagsoppgaver er nøytrale.</b> Et rotete rom eller en uvasket kropp sier ingenting om hvor mye du er verdt. Det er bare ting du tar deg av når du kan.</li>
  <li><b>Skill tanken fra fakta.</b> «Jeg er ubrukelig» er en tanke depresjonen liker å gjenta. Det er ikke et faktum.</li>
  <li><b>Tell det du gjorde, ikke det du ikke gjorde.</b> Det er derfor Munin bare teller seire.</li>
</ul>`,
  },
  {
    id: 'tiny', icon: '🐾', title: 'Små steg som faktisk virker',
    body: `
<ul>
  <li><b>To-minutters-starten.</b> Lov deg selv bare to minutter. Om du stopper etterpå, teller det fortsatt.</li>
  <li><b>Gjør det dårlig.</b> Puss tennene i 20 sekunder. Vask én tallerken. Dårlig gjort slår ugjort.</li>
  <li><b>Koble det sammen.</b> Fest en ny vane til noe du allerede gjør: «når jeg har laget kaffe, tar jeg medisinen.»</li>
  <li><b>Gjør det synlig.</b> Ha tannbørste, deodorant og en vannflaske der du ser dem.</li>
  <li><b>Gjør det sammen med noen.</b> Ring eller sitt med noen (eller sett på en «rydd med meg»-video) mens du gjør en oppgave.</li>
  <li><b>Belønn deg selv.</b> En sang, en snacks eller noen minutter med et spill etter en oppgave er helt lov.</li>
</ul>`,
  },
  {
    id: 'hygiene', icon: '🫧', title: 'Hygiene på tunge dager',
    body: `
<p>Når en dusj føles umulig, finnes det mellomløsninger:</p>
<ul>
  <li>Våtservietter eller en varm, våt klut til ansikt, armhuler og det viktigste.</li>
  <li>Tørrsjampo, eller sett opp håret.</li>
  <li>Sitt ned i dusjen, eller ta et bad i stedet.</li>
  <li>Munnskyll eller en rask puss i stedet for hele rutinen. Ha gjerne en tannbørste ved senga.</li>
  <li>Rene truser og sokker gjør mer enn du skulle tro.</li>
</ul>
<p>Alt dette er seire. Den fulle versjonen kan du ta en annen dag.</p>`,
  },
  {
    id: 'home', icon: '🧺', title: 'Rydding med lite energi',
    body: `
<p>Prøv å dele et rotete rom inn i bare fem typer ting, og ta én type om gangen:</p>
<ol>
  <li><b>Søppel</b> – ta en pose og plukk bare søppel.</li>
  <li><b>Oppvask</b> – samle alt på ett sted. Du trenger ikke vaske det ennå.</li>
  <li><b>Klesvask</b> – alt i én kurv.</li>
  <li><b>Ting som har en plass</b> – legg dem tilbake.</li>
  <li><b>Ting uten plass</b> – én eske. Ta deg av den en annen dag.</li>
</ol>
<p>Jobb deg utover fra døra, eller sett en timer på 5 minutter. Stopp når den ringer – på ordentlig.</p>
<p>Gjør det lettere for fremtidige deg: papptallerkener i en tung periode, en skittentøyskurv i hvert rom og en søppelpose som henger på et dørhåndtak er gode idéer, ikke nederlag.</p>`,
  },
  {
    id: 'breathe', icon: '🌬️', title: 'Pusteøvelse',
    body: `<p>Rolig pust med lang utpust forteller kroppen at den kan senke skuldrene. Det kan hjelpe når du er <b>stresset eller urolig</b>, når <b>tankene kverner</b>, når du <b>ikke får sove</b>, eller rett før en oppgave som føles tung.</p>
<p>Du følger en sirkel: pust inn mens den vokser, hold, og pust ut mens den krymper. Seks runder tar omtrent halvannet minutt. Det er ikke farlig å gjøre det «feil» – bare stopp hvis du blir svimmel.</p>
<p><button class="primary" data-breathe>🌬️ Start pusteøvelsen</button></p>`,
  },
  {
    id: 'ground', icon: '🌿', title: 'Jording: 5-4-3-2-1',
    body: `
<p>Når tankene raser eller du føler deg langt borte, legg rolig merke til:</p>
<ul class="count">
  <li><b>5</b> ting du kan se</li>
  <li><b>4</b> ting du kan ta på</li>
  <li><b>3</b> ting du kan høre</li>
  <li><b>2</b> ting du kan lukte</li>
  <li><b>1</b> ting du kan smake</li>
</ul>
<p>Andre raske måter å lande på: kaldt vann på håndleddene, hold noe varmt, nevn ting i rommet etter farge, eller sett føttene flatt i gulvet og trykk ned.</p>`,
  },
  {
    id: 'thoughts', icon: '💭', title: 'Vær snillere mot tankene dine',
    body: `
<p>Når en hard tanke dukker opp, prøv å spørre:</p>
<ul>
  <li>Ville jeg sagt dette til en venn som har det som meg?</li>
  <li>Hva ville jeg sagt til dem i stedet?</li>
  <li>Finnes det en annen måte å se dette på, selv bare litt?</li>
  <li>Kommer dette til å bety noe om en uke? Om et år?</li>
</ul>
<p>Prøv å bytte ut «jeg burde» med «jeg kunne». «Jeg burde rydde» blir «jeg kunne ryddet ett hjørne hvis jeg vil.»</p>`,
  },
  {
    id: 'help', icon: '🤝', title: 'Snakk med noen og få hjelp',
    body: `
<p>Depresjon kan behandles, og du trenger ikke stå i det alene. Gode første steg:</p>
<ul>
  <li><b>Fastlegen din</b> kan snakke med deg, hjelpe med behandling og henvise deg videre.</li>
  <li><b>Fortell én person du stoler på</b> hvordan du egentlig har det. Du kan vise dem denne appen hvis det er lettere enn å forklare.</li>
</ul>
<p>Noen å snakke med, når som helst:</p>
<ul class="phones">
  <li><b>Mental Helse – Hjelpetelefonen:</b> <a href="tel:116123">116 123</a> (gratis, døgnåpen, anonym)</li>
  <li><b>Kirkens SOS:</b> <a href="tel:22400040">22 40 00 40</a> (døgnåpen) – chat på soschat.no</li>
  <li><b>Legevakt:</b> <a href="tel:116117">116 117</a></li>
  <li><b>Akutt fare / medisinsk nødhjelp:</b> <a href="tel:113">113</a></li>
</ul>
<p>Utenfor Norge finner du gratis hjelpetelefoner for ditt land på <b>findahelpline.com</b>.</p>
<p class="note">Munin er en vennlig hjelper, ikke en erstatning for profesjonell hjelp.</p>`,
  },
];

/* ---------------- XP og nivåer ---------------- */
// XP gis bare – den tas aldri fra deg (unntatt hvis du angrer en avkrysning).
export const XP = {
  task: 10,         // hver fullførte oppgave
  firstOfDay: 5,    // bonus for første oppgave i dag («du var med»)
  checkIn: 5,       // energisjekk
  breathe: 10,      // fullført pusteøvelse (maks 3 per dag)
  together: 5,      // «Gjør det sammen»-økt (maks 3 per dag) – også hvis du ikke ble ferdig
  tidy: 15,         // «Rydd med Munin»-økt (maks 2 per dag)
  hugin: 5,         // sette ord på noe til Hugin (én gang per dag)
  comeback: 20,     // velkommen tilbake-bonus etter noen dager borte
  lowDayMultiplier: 2, // på dager med lite energi teller alt dobbelt
};

export const LEVEL_TITLES = [
  'Ravneunge', 'Fjærlett', 'Reirbygger', 'Morgenflyger', 'Vindseiler',
  'Fjellravn', 'Stjerneflyger', 'Nordlysvokter', 'Runeleser', 'Odins venn',
];

// Karakterens avatar – velges under «Meg».
export const AVATARS = ['🦊', '🐻', '🐱', '🐸', '🦉', '🐺', '🐰', '🐢', '🦔', '🐧', '🦦', '🐲'];

// Utstyr til Munin som låses opp på nivåer. `id` må finnes som <g class="gear-<id>"> i munin.js.
export const UNLOCKS = [
  { level: 2,  id: 'scarf',   slot: 'neck',   icon: '🧣', name: 'Strikket skjerf' },
  { level: 3,  id: 'beanie',  slot: 'head',  icon: '🧶', name: 'Lue med dusk' },
  { level: 4,  id: 'flower',  slot: 'hair',  icon: '🌼', name: 'Blomst i fjærene' },
  { level: 5,  id: 'glasses', slot: 'face', icon: '🤓', name: 'Runde briller' },
  { level: 6,  id: 'bowtie',  slot: 'neck',  icon: '🎀', name: 'Sløyfe' },
  { level: 7,  id: 'cape',    slot: 'back',    icon: '🦸', name: 'Heltekappe' },
  { level: 8,  id: 'viking',  slot: 'head',  icon: '⛑️', name: 'Vikinghjelm' },
  { level: 10, id: 'crown',   slot: 'head',   icon: '👑', name: 'Krone' },
];

export const LEVEL_UP = [
  'NIVÅ OPP! Du er nå {title}! Jeg er så stolt at fjærene mine står rett ut. 🎉',
  'Kra kra KRA! Nivå {level} – {title}! Se hvor langt du har kommet.',
  'Du gikk opp til nivå {level}! Det er bygget av mange små steg. Alle sammen dine.',
];

/* ---------------- Munins meny og småprat ---------------- */
export const MENU = {
  open: ['Hva kan jeg gjøre for deg?', 'Kra? Jeg er her. Hva trenger du?', 'Hei! Hva har du lyst til?'],
  pet: ['Kraaa… det var godt. 🤍', 'Åh! Mer av det, takk.', 'Fjærene mine ble helt myke nå.', 'Du er snill. Vet du det?'],
  comeback: [
    'Der er du! Så godt å se deg. Jeg har spart en bonus til deg. 🤍',
    'Kra! Du kom. Det gjør meg glad. Her er litt ekstra XP, bare fordi du åpnet meg.',
  ],
  hugin: [
    'Se, Hugin stakk innom! Han sier han har tenkt på deg. (Det er jobben hans.)',
    'Broren min Hugin er på besøk. Han synes du gjør det bra. Jeg er enig.',
  ],
  eveningDid: ['Det er en ordentlig dag, det.', 'Jeg har skrevet det i hukommelsen.', 'Alt det der var deg. Sov godt snart.'],
  eveningRest: ['Hviledager er også dager. Jeg er her i morgen.', 'Noen dager er bare for å komme seg gjennom. Det klarte du.'],
};

// «Gjør det sammen» – det Munin sier underveis (ca. hvert 24. sekund).
export const TOGETHER_LINES = [
  'Du er i gang – det var det vanskeligste.',
  'Ikke tenk på resten. Bare dette.',
  'Halvveis! Jeg holder følge.',
  'Kra! Nesten der.',
];

// «Rydd med Munin» – ett minutt per steg.
export const TIDY_STEPS = [
  { icon: '🗑️', title: 'Søppel', text: 'Ta en pose og plukk bare søppel. Ingenting annet.', say: 'Bare søppel nå. Jeg holder posen. (I tankene.)' },
  { icon: '🍽️', title: 'Oppvask', text: 'Samle kopper og tallerkener på ett sted. Du trenger ikke vaske dem.', say: 'Vi bare flytter dem. Vasking er en annen dag.' },
  { icon: '👕', title: 'Klær', text: 'Alt tøy i én haug eller kurv. Rent og skittent kan sorteres senere.', say: 'Én haug. Hauger er helt fine.' },
  { icon: '📦', title: 'Ting med plass', text: 'Legg tilbake fem ting som har en plass.', say: 'Fem ting. Jeg teller: kra, kra, kra…' },
  { icon: '🧺', title: 'Ting uten plass', text: 'Legg resten i én eske eller ett hjørne. Ferdig.', say: 'Siste steg! Alt uten plass får bo i en eske.' },
];

/* ---------------- Munins reir ---------------- */
// Hver fullførte oppgave gir én skatt. De fleste er vanlige, noen er sjeldne.
export const TREASURES = [
  { id: 'button',  icon: '🔘', name: 'Knapp',          rarity: 'common' },
  { id: 'coin',    icon: '🪙', name: 'Mynt',           rarity: 'common' },
  { id: 'clip',    icon: '📎', name: 'Binders',        rarity: 'common' },
  { id: 'pin',     icon: '🧷', name: 'Sikkerhetsnål',  rarity: 'common' },
  { id: 'feather', icon: '🪶', name: 'Fin fjær',       rarity: 'common' },
  { id: 'nut',     icon: '🌰', name: 'Nøtt',           rarity: 'common' },
  { id: 'shell',   icon: '🐚', name: 'Skjell',         rarity: 'common' },
  { id: 'leaf',    icon: '🍂', name: 'Høstblad',       rarity: 'common' },
  { id: 'thread',  icon: '🧵', name: 'Trådsnelle',     rarity: 'common' },
  { id: 'screw',   icon: '🔩', name: 'Blank skrue',    rarity: 'common' },
  { id: 'stone',   icon: '🪨', name: 'Glatt stein',    rarity: 'common' },
  { id: 'key',     icon: '🔑', name: 'Gammel nøkkel',  rarity: 'uncommon' },
  { id: 'ring',    icon: '💍', name: 'Ring',           rarity: 'uncommon' },
  { id: 'bell',    icon: '🔔', name: 'Bjelle',         rarity: 'uncommon' },
  { id: 'magnet',  icon: '🧲', name: 'Magnet',         rarity: 'uncommon' },
  { id: 'ribbon',  icon: '🎀', name: 'Silkebånd',      rarity: 'uncommon' },
  { id: 'bead',    icon: '🧿', name: 'Glassperle',     rarity: 'uncommon' },
  { id: 'star',    icon: '⭐', name: 'Blank stjerne',   rarity: 'uncommon' },
  { id: 'marble',  icon: '🔮', name: 'Klinkekule',     rarity: 'uncommon' },
  { id: 'gem',     icon: '💎', name: 'Edelsten',       rarity: 'rare' },
  { id: 'trophy',  icon: '🏆', name: 'Bitteliten pokal', rarity: 'rare' },
  { id: 'fallen',  icon: '🌟', name: 'Stjerneskudd',   rarity: 'rare' },
  { id: 'runekey', icon: '🗝️', name: 'Runenøkkel',     rarity: 'rare' },
  { id: 'medal',   icon: '🏅', name: 'Odins medalje',  rarity: 'rare' },
];

/* ---------------- Introduksjon (vises første gang) ---------------- */
// Hver scene vises i `secs` sekunder. `art` velger illustrasjonen (se introArt i app.js).
export const INTRO = [
  // who: hvem som vises og snakker i scenen – 'munin' (standard), 'hugin' eller 'both'.
  { art: 'hello', who: 'both', secs: 7, title: 'Hei! Vi er Hugin og Munin.',
    text: 'Vi er to ravner som hjelper deg gjennom hverdagen. La oss vise deg rundt – det tar omtrent halvannet minutt.' },
  { art: 'odin', who: 'both', secs: 9, title: 'Tanke og minne',
    text: 'I norrøn mytologi har Odin to ravner. Hver dag flyr de ut over verden og kommer hjem og forteller hva de har sett. Hugin betyr «tanke». Munin betyr «minne».' },
  { art: 'roles', who: 'both', secs: 10, title: 'To ravner, to oppgaver',
    text: 'Munin sitter nede til høyre. Han husker oppgavene dine, minner deg på dem og heier på deg. Hugin sitter nede til venstre. Han lytter når du vil sette ord på noe du føler.' },
  { art: 'why', secs: 8, title: 'Hva er dette for?',
    text: 'Når man er deprimert, kan dusj, tannpuss og oppvask føles som fjell. Denne appen er laget for akkurat det: å gjøre hverdagen overkommelig igjen, ett lite steg om gangen.' },
  { art: 'today', secs: 7, title: 'Én dag om gangen',
    text: 'Hver dag spør jeg hvordan energien er. På tunge dager viser jeg bare det viktigste, i aller minste versjon.' },
  { art: 'skip', secs: 6, title: 'Ingen skyld',
    text: 'Orker du ikke? Trykk «Ikke i dag». Du mister aldri noe for å hvile, og ingenting blir «ødelagt».' },
  { art: 'together', secs: 7, title: 'Vi gjør det sammen',
    text: 'Vanskelig å komme i gang? Trykk «Gjør det sammen», så tar vi bare to minutter – du og jeg.' },
  { art: 'xpHow', secs: 8, title: 'Slik får du erfaringspoeng',
    text: 'Alt du gjør gir erfaringspoeng (XP): en oppgave, en energisjekk, en pusteøvelse – til og med et forsøk. På tunge dager teller alt dobbelt, fordi det koster mer da.' },
  { art: 'xp', secs: 7, title: 'Nivåer, skatter og utstyr',
    text: 'Poengene gjør at du går opp i nivå. Hvert nivå gir meg nytt utstyr, og hver oppgave gir en blank skatt til reiret mitt.' },
  { art: 'grow', secs: 9, title: 'Et påskudd til å begynne',
    text: 'Poengene er ikke målet. De er et lite påskudd til å gjøre én ting i dag – og små ting, gjentatt, bygger hverdagen opp igjen over tid. Det du har tjent, kan du aldri miste.' },
  { art: 'menu', secs: 7, title: 'Trykk på meg når som helst',
    text: 'Jeg kan velge én liten ting for deg, rydde sammen med deg, puste med deg, ta en pause – eller en flytur, bare for moro skyld.' },
  { art: 'huginChat', who: 'hugin', secs: 11, title: 'Hugin lytter',
    text: 'Jeg er Hugin. Trykk på meg og skriv hva du føler, eller velg et ord. Jeg dømmer ikke. Jeg forteller deg at det du føler er vanlig og forståelig, og foreslår ett lite steg. Det du skriver, lagres ikke.' },
  { art: 'guide', who: 'both', secs: 8, title: 'For de tunge dagene',
    text: 'Under «Guide» ligger små verktøy som pusteøvelse og jording, og telefonnumre hvis du trenger et menneske å snakke med. Vi er her når du trenger oss.' },
];

/* ---------------- Hugin – lytter til følelser ---------------- */
// Hugin kjenner igjen ord i det du skriver og svarer med ferdigskrevne setninger.
// Ingenting sendes noe sted. Han er ikke en terapeut, og sier det selv.
//  re:        ord/ordstammer som gjenkjennes (regulært uttrykk, små bokstaver)
//  phrase:    passer etter «Det høres ut som …»
//  validate:  anerkjenner følelsen        normalize: forteller at den er vanlig og forståelig
//  suggest:   ett lite, frivillig forslag  (action: breathe | ground | thoughts | help | tiny | pause | hygiene | home)
export const HUGIN = {
  hello: 'Hei. Jeg er Hugin – navnet mitt betyr «tanke». Skriv hva du føler eller tenker på, eller velg et ord under. Jeg har god tid.',
  // Ord som tyder på tanker om selvmord eller selvskading. Da svarer Hugin med hjelpetelefoner, ikke med vanlige svar.
  crisis: 'selvmord|sj[øo]lmord|suicid|ta (mitt |mitt eget )?liv(?![a-zæøå])|ta livet (mitt|av meg)|vil (bare |helst )?d[øo](?![a-zæøå])|[øo]nsker (å |meg )?d[øo]d?(?![a-zæøå])|lyst til å d[øo](?![a-zæøå])|vil ikke leve|orker ikke (å )?leve|ikke (vil|orker) (å )?leve|leve lenger|skade meg|selvskad|kutte meg|bedre uten meg|bedre om jeg (var borte|ikke fantes|var d[øo]d)|forsvinne for godt|gj[øo]re slutt på (alt|det|livet)|ende (alt|livet)|avslutte (alt|livet)|ingen grunn til å leve|kill myself|want to die',
  crisisText: [
    'Takk for at du skrev det til meg. Det du bærer på nå høres veldig tungt ut, og du skal ikke bære det alene.',
    'Jeg er bare en ravn i en app, og dette fortjener et ekte menneske. Det finnes folk som er på jobb akkurat nå for å snakke med noen som har det som deg.',
  ],
  crisisAfter: 'Hvis du er redd for at du kan komme til å skade deg selv nå, ring 113. Jeg blir her hos deg imens.',
  fallback: [
    'Takk for at du satte ord på det. Det er ikke alltid lett.',
    'Jeg kjente ikke igjen alle ordene, men jeg trenger ikke forstå alt for å vite dette: det du føler er ekte, og det er lov å føle det.',
    'Vil du velge et ord under som ligner, så kan jeg si litt mer?',
  ],
  feelings: [
    { id: 'hopeless', label: 'Håpløst', phrase: 'det er vanskelig å se at noe kan bli bedre',
      re: 'h[åa]pl[øo]s|aldri (bli )?bedre|blir ikke bedre|ingen vits|gir opp|gi opp|hjelper ikke|nyttel[øo]s|ingen framtid|ingen fremtid|ser ikke noe poeng|meningsl[øo]s',
      validate: ['Det er utmattende å ha det sånn, og det gir mening at du er sliten av det.'],
      normalize: ['Håpløshet er en av de vanligste følelsene når man er deprimert. Den føles som en sannhet om framtiden, men den er et symptom – litt som feber. Veldig mange som har følt akkurat dette, har fått det bedre.'],
      suggest: { text: 'Dette er tungt å stå i alene. Fastlegen eller en hjelpetelefon kan være et sted å begynne – bare for å si det høyt til et menneske.', action: 'help', label: 'Se hvem jeg kan snakke med' } },
    { id: 'worthless', label: 'Ubrukelig', phrase: 'du er veldig hard mot deg selv akkurat nå',
      re: 'ubrukelig|verdil[øo]s|mislyk|taper|dum(?![a-zæøå])|idiot|hater meg selv|ingenting verdt|ikke verdt|lat(?![a-zæøå])|udugelig|klarer aldri|får ikke til noe|til bry|en byrde',
      validate: ['De tankene gjør vondt, og jeg skjønner at de tar mye plass.'],
      normalize: ['Når man har det tungt, blir den indre stemmen ofte mye strengere enn den ville vært mot noen andre. At tanken er høylytt, betyr ikke at den er sann. Du ville neppe sagt det samme til en venn som hadde det som deg.'],
      suggest: { text: 'I guiden ligger noen spørsmål du kan stille en hard tanke. De tar ett minutt.', action: 'thoughts', label: 'Vis meg spørsmålene' } },
    { id: 'shame', label: 'Skam', phrase: 'du skammer deg',
      re: 'skam|flau|pinlig|ekkel|skitten|lukter|m[øo]kkete|uflidd|ustelt|t[øo]r ikke vise|ingen kan se',
      validate: ['Skam er tung å bære, og den vil gjerne at man skal gjemme seg.'],
      normalize: ['Veldig mange som har det tungt, sliter med nettopp dusj, tannpuss, klesvask og rot. Det er et av de vanligste tegnene på at man har lite krefter – ikke på at man er skitten eller lat. Du er langt fra den eneste.'],
      suggest: { text: 'Hvis du vil, finnes det mellomløsninger som teller like mye som en hel dusj.', action: 'hygiene', label: 'Vis meg de små løsningene' } },
    { id: 'guilt', label: 'Dårlig samvittighet', phrase: 'du bærer på dårlig samvittighet',
      re: 'skyld|samvittighet|burde|skulle ha|svikt|skuffe|lovet|ikke gjort|utsatt|utsetter',
      validate: ['At du kjenner på det, viser at du bryr deg. Det er en fin ting ved deg, selv om det gjør vondt nå.'],
      normalize: ['Når kreftene er små, hoper det seg opp ting man «burde» ha gjort. Det skjer med nesten alle som har det tungt. Det du ikke rakk, sier noe om hvor mye energi du hadde – ikke om hva slags menneske du er.'],
      suggest: { text: 'Én bitteliten ting kan dempe følelsen mer enn man skulle tro. Munin kan velge den for deg.', action: 'tiny', label: 'Gi meg én liten ting' } },
    { id: 'lonely', label: 'Ensom', phrase: 'du føler deg alene',
      re: 'ensom|alene|ingen bryr|ingen venner|ingen å snakke|savner|isolert|utenfor|glemt',
      validate: ['Ensomhet kjennes i hele kroppen. Det er ikke rart det gjør vondt.'],
      normalize: ['Depresjon får mange til å trekke seg unna, og så kjennes avstanden enda større. Det er veldig vanlig, og det betyr ikke at folk har sluttet å bry seg om deg.'],
      suggest: { text: 'En kort melding til én person («tenkte på deg») holder. Og vil du snakke med noen i kveld, er hjelpetelefonene også til for helt vanlig ensomhet.', action: 'help', label: 'Se hvem jeg kan snakke med' } },
    { id: 'empty', label: 'Tom', phrase: 'alt føles flatt og tomt',
      re: '(?<![a-zæøå])tom(t|me)?(?![a-zæøå])|nummen|f[øo]ler ingenting|likegyldig|flat|bryr meg ikke|gr[åa]tt|ingenting betyr',
      validate: ['Å ikke føle noe kan være like slitsomt som å føle for mye.'],
      normalize: ['Tomhet og nummenhet er veldig vanlig ved depresjon. Det er ofte kroppens måte å skru ned på når alt har vært for mye lenge. Følelsene er ikke borte for godt, selv om det kjennes sånn.'],
      suggest: { text: 'Noe som kan vekke kroppen litt: kaldt vann på håndleddene, eller å legge merke til fem ting du ser.', action: 'ground', label: 'Prøv jording' } },
    { id: 'anxious', label: 'Engstelig', phrase: 'det er mye uro i deg',
      re: 'angst|redd|bekymr|urolig|uro(?![a-zæøå])|stress|nerv[øo]s|panikk|engst|gruer|hjertebank|anspent|tankekj[øo]r|kverner',
      validate: ['Uro tar mye krefter, også når man «bare» sitter stille.'],
      normalize: ['Angst og bekymring er kroppens alarmsystem som går litt for lett. Det er ubehagelig, men ikke farlig, og det går over – også når det ikke kjennes sånn. Svært mange kjenner på dette.'],
      suggest: { text: 'Rolig pust med lang utpust kan skru alarmen litt ned. Munin puster gjerne sammen med deg.', action: 'breathe', label: 'Pust med Munin' } },
    { id: 'overwhelmed', label: 'Overveldet', phrase: 'alt har blitt for mye på en gang',
      re: 'overveld|for mye|alt på en gang|klarer ikke|kaos|rot(et|ete)?(?![a-zæøå])|uoverkommelig|vet ikke hvor|orker ikke begynne|fjell',
      validate: ['Når alt står i kø samtidig, er det ikke rart at kroppen sier stopp.'],
      normalize: ['Hjernen takler dårlig å se hele haugen på en gang, særlig når man er sliten. Det er helt vanlig å fryse da. Det betyr ikke at du ikke kan, bare at biten er for stor.'],
      suggest: { text: 'Du trenger ikke se hele fjellet. Fem minutter med Munin, ett steg om gangen – og så stopper dere.', action: 'home', label: 'Rydd med Munin i 5 minutter' } },
    { id: 'sad', label: 'Trist', phrase: 'du er trist og har det vondt',
      re: 'trist|lei meg|gr[åa]t|nedfor|deppa|deprim|nedstemt|vondt|tungt|tung dag|sorg|s[øo]rger|ulykkelig',
      validate: ['Jeg er glad du sa det. Tristhet trenger ikke en god nok grunn for å få lov til å være der.'],
      normalize: ['Det er menneskelig å ha det sånn, og ved depresjon kan tristheten komme uten at noe bestemt har skjedd. Det er ikke svakhet. Følelser er som vær – de skifter, også de tunge.'],
      suggest: { text: 'Du trenger ikke fikse noe nå. Men litt rolig pust kan gjøre det bittelitt lettere å være i det.', action: 'breathe', label: 'Pust med Munin' } },
    { id: 'tired', label: 'Sliten', phrase: 'du er helt tom for krefter',
      re: 'sliten|utslitt|tr[øo]tt|orker ikke|ork(?![a-zæøå])|energi|tappet|utmatt|kjempetung|tung i kroppen|utbrent',
      validate: ['Det høres slitsomt ut. Og det er slitsomt å være sliten lenge.'],
      normalize: ['Lite energi er et av hovedtegnene på depresjon – kroppen går rett og slett på sparebluss. Det er ikke latskap. Å hvile er da ikke å gi opp, men å bruke kreftene riktig.'],
      suggest: { text: 'Hva med en ordentlig pause, helt uten krav? Munin holder deg med selskap.', action: 'pause', label: 'Ta en pause' } },
    { id: 'angry', label: 'Sint', phrase: 'du er sint eller frustrert',
      re: 'sint|irritert|forbanna|frustrert|rasende|(?<![a-zæøå])sur(?![a-zæøå])|provosert|urettferdig|lei av',
      validate: ['Sinne er også en følelse som har lov til å være der. Ofte forteller den at noe er urettferdig eller for mye.'],
      normalize: ['Mange blir overrasket over at depresjon kan kjennes som irritasjon og kort lunte, ikke bare tristhet. Det er vanlig, og det gjør deg ikke til et vanskelig menneske.'],
      suggest: { text: 'Noen ganger hjelper det å la kroppen lande før man gjør noe med saken.', action: 'ground', label: 'Prøv jording' } },
    { id: 'sleep', label: 'Får ikke sove', phrase: 'søvnen er vanskelig for tiden',
      re: 'sove|s[øo]vn|v[åa]ken|mareritt|ligger og|natta|d[øo]gnrytme',
      validate: ['Netter uten søvn gjør alt annet tyngre. Det er tungt å ligge der.'],
      normalize: ['Søvnvansker henger veldig ofte sammen med depresjon og uro. Det er ikke noe du gjør feil. En dårlig natt ødelegger heller ikke alt – kroppen tar igjen mer enn man tror.'],
      suggest: { text: 'Rolig pust kan gjøre det lettere å falle til ro. Varer det over tid, er det verdt å nevne for fastlegen.', action: 'breathe', label: 'Pust med Munin' } },
    { id: 'good', label: 'Litt bedre', phrase: 'noe er litt lettere nå',
      re: 'glad|bedre|forn[øo]yd|stolt|lettet|takknemlig|fint|bra(?![a-zæøå])|klarte|fikk til|god dag',
      validate: ['Så fint å høre! Det er lov å kjenne på det gode også, uten å vente på at det skal gå over.'],
      normalize: ['Gode stunder midt i en tung periode er ekte, og de teller. De betyr ikke at du «egentlig ikke hadde det så ille» – og tunge dager etterpå betyr ikke at du er tilbake til start.'],
      suggest: { text: 'Legg merke til hva som gjorde det litt lettere. Det er nyttig å vite til en annen dag.', action: 'none', label: '' } },
  ],
};
