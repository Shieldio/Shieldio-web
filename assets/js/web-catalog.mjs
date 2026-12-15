// Web editorial selection. Editor program templates and saved work keep their contracts.
import {projects as sourceProjects, inspirations as sourceIdeas, inspirationDetails as sourceDetails} from './creative-content.mjs';
export {capabilities, checkpoints, exercises, lessons, levels, practicalResources, statuses} from './creative-content.mjs';
export const projects = structuredClone(sourceProjects);
export const inspirations = structuredClone(sourceIdeas);
export const inspirationDetails = structuredClone(sourceDetails);
export const withdrawnIdeas = ['signal', 'zamek', 'rozhodnuti'];
export const exerciseIdeas = ['navstevy', 'ukol'];
projects.semafor.title = ['Semafor s tlačítkem', 'Push-button traffic light'];
inspirations.hudba[0] = ['Bezdotykový teremin', 'Touchless theremin'];
inspirations.metronom[2] = ['Rozšiřující koncept: servo může mezi dvěma bezpečnými úhly ukazovat rytmus. Nejprve ověř pohyb bez ramene a zkontroluj 60 úderů za minutu.', 'Extension concept: a servo can show the beat between two safe angles. Test it without an arm first and check 60 beats per minute.'];
inspirationDetails.metronom[3].push(inspirations.metronom[2]);
inspirations.ukazatel[2] = ['Rozšiřující koncept: B1 uloží poslední platnou hodnotu do proměnné a B2 ji zobrazí. Paměť RAM se po vypnutí vymaže; neplatné měření neukládej.', 'Extension concept: B1 stores the last valid value in a variable and B2 displays it. RAM clears on power-off; never store an invalid reading.'];
inspirationDetails.ukazatel[3].push(inspirations.ukazatel[2]);
inspirations.mazlicek[1] = ['Začni ověřeným zvířátkem ovládaným tlačítkem. Hlad a nálada měnící se s časem jsou rozšíření k vlastnímu naprogramování.', 'Start with the existing button-controlled pet. Hunger and mood changing over time are extensions for you to program.'];
inspirationDetails.mazlicek[0] = ['Začni blokovým zvířátkem. Potom navrhni hlad v rozsahu 0–3: B1 nakrmí, B2 si hraje; až po ověření tlačítek přidej změnu stavu po čase.', 'Start with the block pet. Then design hunger from 0 to 3: B1 feeds, B2 plays; add timed state changes only after checking the buttons.'];
inspirationDetails.mazlicek[4] = ['Podržení tlačítka se započítá jen jednou, hlad nepřekročí 0–3 a nová hra obnoví výchozí stav. Časové rozšíření vyzkoušej i bez stisků.', 'Holding a button counts once, hunger stays within 0–3 and a new game resets the state. Test the timed extension without pressing buttons too.'];
inspirations.pamet = [
  ['Paměťová hra', 'Memory game'],
  ['Koncept: zopakuj pořadí červených a zelených záblesků pomocí B1 a B2.', 'Concept: repeat a sequence of red and green flashes using B1 and B2.'],
  ['Hotová implementace ani ověřený návod zatím nejsou připravené. Začni dvěma pevnými kroky a teprve potom přidej pole a delší sekvenci.', 'A finished implementation and verified guide are not available yet. Begin with two fixed steps, then add an array and a longer sequence.'],
  2, ['buttons', 'led', 'memory', 'logic']
];
inspirationDetails.pamet = [
  ['Navrhni hru, která přehraje sekvenci a potom čeká na stejné pořadí stisků.', 'Design a game that plays a sequence, then waits for the same sequence of presses.'],
  [['Během přehrávání se vstup nepočítá. B1 odpovídá zelené a B2 červené.', 'Ignore input during playback. B1 means green and B2 means red.'], ['Chyba ukončí kolo; správná sekvence dovolí další kolo.', 'A mistake ends the round; the correct sequence allows another round.']],
  [['Začni pevnou dvojicí zelená–červená a počkej na uvolnění každého tlačítka.', 'Begin with a fixed green–red pair and wait for each button to be released.'], ['Ulož pořadí do pole a odděl přehrávání od kontroly odpovědí.', 'Store the sequence in an array and separate playback from input checking.']],
  [['Až základ funguje, prodluž sekvenci o jeden prvek. Nastav maximální délku podle velikosti pole.', 'Once the basic game works, add one item per round. Limit the length to the array size.']],
  ['Ověř správné pořadí, chybný první i poslední stisk, dlouhé držení, současný stisk a restart. Koncept čeká na funkční implementaci a ověření na RED.', 'Test the correct sequence, wrong first and last presses, held buttons, simultaneous presses and restart. This concept awaits a working implementation and testing on RED.']
];
export const references = [
  [['Připojení a první program', 'Connect and write your first program'], '/start/'],
  [['Návod k editoru', 'Editor guide'], '/instructions/programovani/'],
  [['RED V4: součástky a piny', 'RED V4: components and pins'], '/instructions/baseline/red/v4/'],
  [['Archiv RED V3', 'RED V3 archive'], '/instructions/index.html#archiv-v3'],
  [['Jak fungují součástky', 'How components work'], '/instructions/jak-to-funguje/'],
  [['Cvičení a materiály', 'Exercises and resources'], '/edu/']
];
