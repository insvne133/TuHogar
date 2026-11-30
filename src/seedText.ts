import type { Lang, Meal } from './types';

interface RecipeText {
  id: string;
  meal: Meal;
  minutes: number;
  name: string;
  ingredients: [string, string][];
  steps: string;
}

export interface SeedText {
  house: string;
  tasks: [string, string][]; // titolo, note
  shopping: [string, string][];
  pantry: [string, string][];
  note: [string, string];
  expenses: [string, string];
  message: string; // scritto da Sam nella sua lingua
  recipes: RecipeText[];
}

const r = (id: string, meal: Meal, minutes: number, name: string, ingredients: [string, string][], steps: string): RecipeText => ({ id, meal, minutes, name, ingredients, steps });

/** Dati di esempio in ogni lingua: chi si iscrive li trova già nella propria. */
export const SEED_TEXT: Record<Lang, SeedText> = {
  it: {
    house: 'Casa nostra',
    tasks: [['Portare fuori la spazzatura', 'Umido e plastica'], ['Pulire il bagno', ''], ['Pagare la bolletta della luce', '']],
    shopping: [['Latte', '1 l'], ['Detersivo piatti', '']],
    pantry: [['Pasta', '1 kg'], ['Olio extravergine', '1 bottiglia'], ['Aglio', '']],
    note: ['Wi-Fi e regole di casa', 'Rete: CasaNostra\nSilenzio dopo le 23.\nOspiti: avvisare in chat.'],
    expenses: ['Spesa supermercato', 'Bolletta gas'],
    message: 'Ciao! Stasera cucino io 🍝',
    recipes: [
      r('r-porridge', 'colazione', 10, 'Porridge con frutta', [['Fiocchi d’avena', '100 g'], ['Latte', '400 ml'], ['Banane', '1'], ['Miele', '2 cucchiaini']], 'Scalda il latte in un pentolino.\nAggiungi l’avena e mescola per 5 minuti a fuoco basso.\nServi con banana a fette e un filo di miele.'),
      r('r-pomodoro', 'pranzo', 20, 'Pasta al pomodoro e basilico', [['Pasta', '180 g'], ['Passata di pomodoro', '300 g'], ['Aglio', '1 spicchio'], ['Basilico', 'qualche foglia'], ['Olio extravergine', '2 cucchiai']], 'Metti a bollire l’acqua salata.\nIn padella scalda olio e aglio, aggiungi la passata e cuoci 10 minuti.\nScola la pasta al dente e saltala nel sugo con il basilico.'),
      r('r-frittata', 'cena', 20, 'Frittata di zucchine', [['Uova', '4'], ['Zucchine', '2'], ['Parmigiano', '30 g'], ['Olio extravergine', '1 cucchiaio']], 'Taglia le zucchine a rondelle e cuocile in padella per 8 minuti.\nSbatti le uova con parmigiano e sale.\nVersa sulle zucchine e cuoci 4 minuti per lato con il coperchio.'),
    ],
  },
  es: {
    house: 'Nuestra casa',
    tasks: [['Sacar la basura', 'Orgánico y plástico'], ['Limpiar el baño', ''], ['Pagar la factura de la luz', '']],
    shopping: [['Leche', '1 l'], ['Lavavajillas', '']],
    pantry: [['Pasta', '1 kg'], ['Aceite de oliva', '1 botella'], ['Ajo', '']],
    note: ['Wi-Fi y normas de casa', 'Red: NuestraCasa\nSilencio después de las 23.\nInvitados: avisar en el chat.'],
    expenses: ['Compra del súper', 'Factura del gas'],
    message: '¡Hola! Esta noche cocino yo 🍝',
    recipes: [
      r('r-porridge', 'colazione', 10, 'Porridge con fruta', [['Copos de avena', '100 g'], ['Leche', '400 ml'], ['Plátanos', '1'], ['Miel', '2 cucharaditas']], 'Calienta la leche en un cazo.\nAñade la avena y remueve 5 minutos a fuego bajo.\nSirve con plátano en rodajas y un hilo de miel.'),
      r('r-pomodoro', 'pranzo', 20, 'Pasta con tomate y albahaca', [['Pasta', '180 g'], ['Tomate triturado', '300 g'], ['Ajo', '1 diente'], ['Albahaca', 'unas hojas'], ['Aceite de oliva', '2 cucharadas']], 'Pon a hervir agua con sal.\nEn una sartén calienta aceite y ajo, añade el tomate y cuece 10 minutos.\nEscurre la pasta al dente y saltéala en la salsa con la albahaca.'),
      r('r-frittata', 'cena', 20, 'Tortilla de calabacín', [['Huevos', '4'], ['Calabacines', '2'], ['Queso rallado', '30 g'], ['Aceite de oliva', '1 cucharada']], 'Corta los calabacines en rodajas y cocínalos 8 minutos en la sartén.\nBate los huevos con queso y sal.\nVierte sobre los calabacines y cuaja 4 minutos por lado con tapa.'),
    ],
  },
  en: {
    house: 'Our home',
    tasks: [['Take out the rubbish', 'Food waste and plastic'], ['Clean the bathroom', ''], ['Pay the electricity bill', '']],
    shopping: [['Milk', '1 l'], ['Washing-up liquid', '']],
    pantry: [['Pasta', '1 kg'], ['Olive oil', '1 bottle'], ['Garlic', '']],
    note: ['Wi-Fi and house rules', 'Network: OurHome\nQuiet after 11 pm.\nGuests: let everyone know in the chat.'],
    expenses: ['Supermarket shop', 'Gas bill'],
    message: 'Hi! I’m cooking tonight 🍝',
    recipes: [
      r('r-porridge', 'colazione', 10, 'Porridge with fruit', [['Oats', '100 g'], ['Milk', '400 ml'], ['Bananas', '1'], ['Honey', '2 tsp']], 'Warm the milk in a small pan.\nAdd the oats and stir for 5 minutes on low heat.\nServe with sliced banana and a drizzle of honey.'),
      r('r-pomodoro', 'pranzo', 20, 'Tomato and basil pasta', [['Pasta', '180 g'], ['Tomato passata', '300 g'], ['Garlic', '1 clove'], ['Basil', 'a few leaves'], ['Olive oil', '2 tbsp']], 'Bring salted water to the boil.\nHeat oil and garlic in a pan, add the passata and cook for 10 minutes.\nDrain the pasta al dente and toss it in the sauce with the basil.'),
      r('r-frittata', 'cena', 20, 'Courgette frittata', [['Eggs', '4'], ['Courgettes', '2'], ['Grated cheese', '30 g'], ['Olive oil', '1 tbsp']], 'Slice the courgettes and fry them for 8 minutes.\nBeat the eggs with cheese and salt.\nPour over the courgettes and cook 4 minutes per side with a lid.'),
    ],
  },
  fr: {
    house: 'Notre maison',
    tasks: [['Sortir les poubelles', 'Biodéchets et plastique'], ['Nettoyer la salle de bain', ''], ['Payer la facture d’électricité', '']],
    shopping: [['Lait', '1 l'], ['Liquide vaisselle', '']],
    pantry: [['Pâtes', '1 kg'], ['Huile d’olive', '1 bouteille'], ['Ail', '']],
    note: ['Wi-Fi et règles de la maison', 'Réseau : NotreMaison\nSilence après 23 h.\nInvités : prévenir dans le chat.'],
    expenses: ['Courses au supermarché', 'Facture de gaz'],
    message: 'Salut ! Ce soir c’est moi qui cuisine 🍝',
    recipes: [
      r('r-porridge', 'colazione', 10, 'Porridge aux fruits', [['Flocons d’avoine', '100 g'], ['Lait', '400 ml'], ['Bananes', '1'], ['Miel', '2 c. à café']], 'Fais chauffer le lait dans une casserole.\nAjoute l’avoine et remue 5 minutes à feu doux.\nSers avec de la banane en rondelles et un filet de miel.'),
      r('r-pomodoro', 'pranzo', 20, 'Pâtes tomate et basilic', [['Pâtes', '180 g'], ['Coulis de tomate', '300 g'], ['Ail', '1 gousse'], ['Basilic', 'quelques feuilles'], ['Huile d’olive', '2 c. à soupe']], 'Fais bouillir de l’eau salée.\nDans une poêle, chauffe l’huile et l’ail, ajoute le coulis et laisse cuire 10 minutes.\nÉgoutte les pâtes al dente et mélange-les à la sauce avec le basilic.'),
      r('r-frittata', 'cena', 20, 'Omelette aux courgettes', [['Œufs', '4'], ['Courgettes', '2'], ['Fromage râpé', '30 g'], ['Huile d’olive', '1 c. à soupe']], 'Coupe les courgettes en rondelles et fais-les cuire 8 minutes à la poêle.\nBats les œufs avec le fromage et du sel.\nVerse sur les courgettes et cuis 4 minutes de chaque côté avec un couvercle.'),
    ],
  },
  de: {
    house: 'Unser Zuhause',
    tasks: [['Müll rausbringen', 'Bio und Plastik'], ['Bad putzen', ''], ['Stromrechnung bezahlen', '']],
    shopping: [['Milch', '1 l'], ['Spülmittel', '']],
    pantry: [['Nudeln', '1 kg'], ['Olivenöl', '1 Flasche'], ['Knoblauch', '']],
    note: ['WLAN und Hausregeln', 'Netz: UnserZuhause\nNachtruhe ab 23 Uhr.\nGäste: im Chat Bescheid geben.'],
    expenses: ['Supermarkt-Einkauf', 'Gasrechnung'],
    message: 'Hallo! Heute Abend koche ich 🍝',
    recipes: [
      r('r-porridge', 'colazione', 10, 'Porridge mit Obst', [['Haferflocken', '100 g'], ['Milch', '400 ml'], ['Bananen', '1'], ['Honig', '2 TL']], 'Milch in einem kleinen Topf erwärmen.\nHaferflocken dazugeben und 5 Minuten bei schwacher Hitze rühren.\nMit Bananenscheiben und etwas Honig servieren.'),
      r('r-pomodoro', 'pranzo', 20, 'Nudeln mit Tomate und Basilikum', [['Nudeln', '180 g'], ['Passierte Tomaten', '300 g'], ['Knoblauch', '1 Zehe'], ['Basilikum', 'ein paar Blätter'], ['Olivenöl', '2 EL']], 'Salzwasser zum Kochen bringen.\nÖl und Knoblauch in der Pfanne erhitzen, Tomaten dazugeben und 10 Minuten köcheln.\nNudeln al dente abgießen und mit Basilikum in der Soße schwenken.'),
      r('r-frittata', 'cena', 20, 'Zucchini-Frittata', [['Eier', '4'], ['Zucchini', '2'], ['Geriebener Käse', '30 g'], ['Olivenöl', '1 EL']], 'Zucchini in Scheiben schneiden und 8 Minuten braten.\nEier mit Käse und Salz verquirlen.\nÜber die Zucchini gießen und je Seite 4 Minuten mit Deckel stocken lassen.'),
    ],
  },
  pt: {
    house: 'A nossa casa',
    tasks: [['Levar o lixo', 'Orgânico e plástico'], ['Limpar a casa de banho', ''], ['Pagar a conta da luz', '']],
    shopping: [['Leite', '1 l'], ['Detergente da loiça', '']],
    pantry: [['Massa', '1 kg'], ['Azeite', '1 garrafa'], ['Alho', '']],
    note: ['Wi-Fi e regras da casa', 'Rede: ANossaCasa\nSilêncio depois das 23h.\nVisitas: avisar no chat.'],
    expenses: ['Compras no supermercado', 'Conta do gás'],
    message: 'Olá! Hoje à noite cozinho eu 🍝',
    recipes: [
      r('r-porridge', 'colazione', 10, 'Papas de aveia com fruta', [['Flocos de aveia', '100 g'], ['Leite', '400 ml'], ['Bananas', '1'], ['Mel', '2 colheres de chá']], 'Aquece o leite num tacho.\nJunta a aveia e mexe 5 minutos em lume brando.\nServe com banana às rodelas e um fio de mel.'),
      r('r-pomodoro', 'pranzo', 20, 'Massa com tomate e manjericão', [['Massa', '180 g'], ['Polpa de tomate', '300 g'], ['Alho', '1 dente'], ['Manjericão', 'algumas folhas'], ['Azeite', '2 colheres de sopa']], 'Põe água com sal a ferver.\nNuma frigideira aquece o azeite e o alho, junta o tomate e coze 10 minutos.\nEscorre a massa al dente e envolve-a no molho com o manjericão.'),
      r('r-frittata', 'cena', 20, 'Omelete de curgete', [['Ovos', '4'], ['Curgetes', '2'], ['Queijo ralado', '30 g'], ['Azeite', '1 colher de sopa']], 'Corta as curgetes às rodelas e cozinha-as 8 minutos na frigideira.\nBate os ovos com o queijo e sal.\nDeita sobre as curgetes e cozinha 4 minutos de cada lado com tampa.'),
    ],
  },
};
