import type { AisleKey, Ingredient, PantryItem, PlanEntry, Recipe, ShopItem } from '../types';

export const AISLES: AisleKey[] = ['produce', 'bakery', 'dairy', 'meat', 'pantry', 'frozen', 'drinks', 'cleaning', 'hygiene', 'other'];

// Parole chiave in più lingue (it, es, en, fr, de, pt) per indovinare il reparto.
const KEYWORDS: [AisleKey, string[]][] = [
  ['produce', ['mela', 'mele', 'banan', 'pera', 'arancia', 'aranc', 'limon', 'insalata', 'lattuga', 'pomodor', 'zucchin', 'carot', 'cipoll', 'aglio', 'patat', 'peperon', 'melanzan', 'spinac', 'basilico', 'prezzemolo', 'rosmarino', 'frutti di bosco', 'fragol', 'kiwi', 'uva', 'funghi', 'avocado', 'rucola', 'sedano', 'broccol', 'zucca', 'manzana', 'tomate', 'cebolla', 'ajo', 'lechuga', 'apple', 'onion', 'garlic', 'potato', 'carrot', 'lettuce', 'pomme', 'oignon', 'ail ', 'apfel', 'zwiebel', 'kartoffel', 'tomaten', 'maçã', 'cebola', 'batata', 'alface']],
  ['bakery', ['pane', 'panino', 'fette biscottate', 'cornett', 'brioche', 'focaccia', 'piadina', 'grissin', 'cracker', 'pan ', 'bread', 'pain', 'brot', 'brötchen', 'pão']],
  ['dairy', ['latte', 'yogurt', 'yogur', 'burro', 'formaggi', 'mozzarell', 'parmigian', 'grana', 'ricotta', 'uova', 'uovo', 'panna', 'pecorino', 'leche', 'queso', 'huevo', 'mantequilla', 'milk', 'cheese', 'egg', 'butter', 'lait', 'fromage', 'oeuf', 'œuf', 'beurre', 'milch', 'käse', 'eier', 'leite', 'queijo', 'ovos', 'manteiga']],
  ['meat', ['pollo', 'manzo', 'maiale', 'carne', 'macinato', 'prosciutto', 'salame', 'tonno', 'salmone', 'pesce', 'merluzzo', 'gamberi', 'tacchino', 'pancetta', 'guanciale', 'bresaola', 'atún', 'atun', 'pescado', 'jamón', 'chicken', 'beef', 'pork', 'fish', 'tuna', 'salmon', 'ham', 'poulet', 'viande', 'poisson', 'jambon', 'thon', 'hähnchen', 'fleisch', 'fisch', 'schinken', 'frango', 'peixe', 'atum', 'fiambre']],
  ['pantry', ['pasta', 'spaghetti', 'penne', 'riso', 'farina', 'zucchero', 'sale', 'olio', 'aceto', 'caffè', 'caffe', 'biscott', 'marmellat', 'miele', 'cereali', 'avena', 'fiocchi', 'legumi', 'ceci', 'lenticchie', 'fagioli', 'passata', 'pelati', 'lievito', 'cacao', 'pangrattato', 'brodo', 'spezie', 'pepe', 'origano', 'cioccolat', 'arroz', 'azúcar', 'aceite', 'café', 'harina', 'garbanzo', 'rice', 'sugar', 'oil', 'flour', 'coffee', 'oats', 'riz', 'sucre', 'huile', 'farine', 'reis', 'zucker', 'mehl', 'kaffee', 'nudeln', 'açúcar', 'azeite', 'massa']],
  ['frozen', ['surgelat', 'gelato', 'piselli', 'bastoncini', 'congelad', 'helado', 'frozen', 'ice cream', 'surgelé', 'glace', 'tiefkühl', 'eis ', 'gelado']],
  ['drinks', ['acqua', 'vino', 'birra', 'succo', 'aranciata', 'cola', 'bibita', 'agua', 'cerveza', 'zumo', 'water', 'beer', 'wine', 'juice', 'eau', 'bière', 'vin ', 'jus', 'wasser', 'bier', 'wein', 'saft', 'água', 'cerveja', 'sumo']],
  ['cleaning', ['detersivo', 'sgrassatore', 'candeggina', 'spugn', 'sacchi', 'carta igienica', 'scottex', 'carta cucina', 'ammorbident', 'piatti', 'pavimenti', 'anticalcare', 'detergente', 'lejía', 'papel higiénico', 'bolsas de basura', 'detergent', 'bleach', 'toilet paper', 'bin bags', 'sponge', 'lessive', 'éponge', 'papier toilette', 'spülmittel', 'waschmittel', 'toilettenpapier', 'lixívia', 'esponja']],
  ['hygiene', ['shampoo', 'sapone', 'dentifricio', 'spazzolino', 'bagnoschiuma', 'deodorante', 'rasoio', 'assorbent', 'cotton fioc', 'champú', 'jabón', 'pasta de dientes', 'soap', 'toothpaste', 'toothbrush', 'deodorant', 'savon', 'dentifrice', 'seife', 'zahnpasta', 'sabonete', 'pasta de dentes']],
];

export function normalizeName(s: string): string {
  return s
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

export function guessAisle(name: string): AisleKey {
  // Confronto a inizio parola («ham» non trova «champú»);
  // una parola chiave che finisce con spazio vale solo come parola intera («pan » non trova «panna»).
  // Vince la parola riconosciuta per prima: «Passata di pomodoro» → dispensa, non verdura.
  const n = ` ${normalizeName(name)} `;
  let best: { aisle: AisleKey; pos: number } | null = null;
  for (const [aisle, words] of KEYWORDS) {
    for (const w of words) {
      const pos = n.indexOf(` ${normalizeName(w)}${w.endsWith(' ') ? ' ' : ''}`);
      if (pos >= 0 && (!best || pos < best.pos)) best = { aisle, pos };
    }
  }
  return best?.aisle ?? 'other';
}

/** Ingredienti delle ricette del piano che non sono né in dispensa né già in lista. */
export function missingIngredients(
  plan: PlanEntry[],
  recipes: Recipe[],
  pantry: PantryItem[],
  shopping: ShopItem[],
): Ingredient[] {
  const have = new Set([
    ...pantry.map((p) => normalizeName(p.name)),
    ...shopping.filter((s) => !s.checked).map((s) => normalizeName(s.name)),
  ]);
  const byId = new Map(recipes.map((r) => [r.id, r]));
  const out = new Map<string, Ingredient>();
  for (const p of plan) {
    const r = byId.get(p.recipeId);
    if (!r) continue;
    for (const ing of r.ingredients) {
      const key = normalizeName(ing.name);
      if (!key || have.has(key)) continue;
      const prev = out.get(key);
      if (prev) {
        if (ing.qty && !prev.qty.split(' + ').includes(ing.qty)) prev.qty = prev.qty ? `${prev.qty} + ${ing.qty}` : ing.qty;
      } else out.set(key, { name: ing.name.trim(), qty: ing.qty.trim() });
    }
  }
  return [...out.values()];
}

export function groupByAisle(items: ShopItem[]): [AisleKey, ShopItem[]][] {
  const map = new Map<AisleKey, ShopItem[]>();
  for (const a of AISLES) map.set(a, []);
  for (const it of items) {
    const key = map.has(it.aisle) ? it.aisle : 'other';
    map.get(key)!.push(it);
  }
  return [...map].filter(([, list]) => list.length > 0);
}
