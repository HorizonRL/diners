import type { IngredientCategory, StorageLocation } from '../types'

export interface Ingredient {
  key: string
  name: string
  he: string
  emoji: string
  category: IngredientCategory
  location: StorageLocation
  /** Shown in the one-tap "quick add" grid. */
  common?: boolean
  /** Extra names (any language) used when matching shopping items to this ingredient. */
  aliases?: string[]
}

type Row = [key: string, name: string, he: string, emoji: string, category: IngredientCategory, location: StorageLocation, common?: 1, aliases?: string]

const rows: Row[] = [
  // Protein
  ['eggs', 'Eggs', 'ביצים', '🥚', 'protein', 'fridge', 1, 'egg|ביצה'],
  ['chicken-breast', 'Chicken breast', 'חזה עוף', '🍗', 'protein', 'fridge', 1, 'chicken breasts|schnitzel chicken|שניצל עוף|פילה עוף'],
  ['chicken-thighs', 'Chicken thighs', 'פרגיות', '🍗', 'protein', 'fridge', undefined, 'chicken thigh|thighs|ירכיים|ירכי עוף|פרגית|כרעיים|עוף'],
  ['ground-beef', 'Ground beef', 'בשר טחון', '🥩', 'protein', 'fridge', 1, 'minced beef|minced meat|ground meat|טחון'],
  ['steak', 'Steak', 'סטייק', '🥩', 'protein', 'fridge', undefined, 'entrecote|סינטה|אנטריקוט'],
  ['salmon', 'Salmon', 'סלמון', '🐟', 'protein', 'fridge'],
  ['shrimp', 'Shrimp', 'שרימפס', '🦐', 'protein', 'freezer', undefined, 'prawns'],
  ['tofu', 'Tofu', 'טופו', '⬜', 'protein', 'fridge'],
  ['bacon', 'Bacon', 'בייקון', '🥓', 'protein', 'fridge'],
  ['sausages', 'Sausages', 'נקניקיות', '🌭', 'protein', 'fridge', undefined, 'hot dogs|נקניקייה'],
  ['deli-turkey', 'Deli turkey', 'פסטרמה', '🦃', 'protein', 'fridge', undefined, 'turkey breast|pastrami|deli meat|חזה הודו|נקניק'],
  ['tuna-can', 'Canned tuna', 'טונה', '🐟', 'canned', 'pantry', 1, 'tuna|טונה בשמן|טונה במים'],
  ['chickpeas', 'Chickpeas', 'גרגירי חומוס', '🫘', 'canned', 'pantry', undefined, 'garbanzo|חומוס גרגרים'],
  ['black-beans', 'Black beans', 'שעועית שחורה', '🫘', 'canned', 'pantry', undefined, 'beans|שעועית'],
  ['lentils', 'Lentils', 'עדשים', '🫘', 'grains', 'pantry'],
  ['protein-powder', 'Protein powder', 'אבקת חלבון', '💪', 'other', 'pantry', undefined, 'whey|protein'],
  // Dairy
  ['milk', 'Milk', 'חלב', '🥛', 'dairy', 'fridge', 1],
  ['butter', 'Butter', 'חמאה', '🧈', 'dairy', 'fridge', 1],
  ['cheese', 'Yellow cheese', 'גבינה צהובה', '🧀', 'dairy', 'fridge', 1, 'cheddar|emek|gouda|עמק|גאודה|צ׳דר|cheese slices'],
  ['mozzarella', 'Mozzarella', 'מוצרלה', '🧀', 'dairy', 'fridge'],
  ['parmesan', 'Parmesan', 'פרמזן', '🧀', 'dairy', 'fridge'],
  ['feta', 'Feta', 'פטה', '🧀', 'dairy', 'fridge', undefined, 'bulgarian cheese|בולגרית|צפתית|גבינה בולגרית'],
  ['cottage-cheese', 'Cottage cheese', "קוטג'", '🥣', 'dairy', 'fridge', 1, 'cottage|קוטג׳|קוטג'],
  ['cream-cheese', 'Cream cheese', 'גבינה לבנה', '🧀', 'dairy', 'fridge', undefined, 'white cheese|philadelphia|גבינת שמנת|פילדלפיה|שמנת לבנה'],
  ['yogurt', 'Greek yogurt', 'יוגורט', '🥣', 'dairy', 'fridge', 1, 'yoghurt|yogurt|יוגורט יווני|גיל|אקטיביה'],
  ['cream', 'Cooking cream', 'שמנת לבישול', '🥛', 'dairy', 'fridge', undefined, 'heavy cream|whipping cream|שמנת מתוקה|שמנת'],
  ['labneh', 'Labneh', 'לבנה', '🥣', 'dairy', 'fridge'],
  // Veg
  ['tomatoes', 'Tomatoes', 'עגבניות', '🍅', 'veg', 'fridge', 1, 'tomato|עגבניה|עגבניות שרי|cherry tomatoes'],
  ['cucumber', 'Cucumber', 'מלפפונים', '🥒', 'veg', 'fridge', 1, 'cucumbers|מלפפון'],
  ['onion', 'Onion', 'בצל', '🧅', 'veg', 'pantry', 1, 'onions|בצלים|בצל סגול|red onion'],
  ['garlic', 'Garlic', 'שום', '🧄', 'veg', 'pantry', 1],
  ['potatoes', 'Potatoes', 'תפוחי אדמה', '🥔', 'veg', 'pantry', 1, 'potato|תפוח אדמה|תפו"א'],
  ['sweet-potato', 'Sweet potato', 'בטטה', '🍠', 'veg', 'pantry', undefined, 'sweet potatoes|בטטות'],
  ['bell-pepper', 'Bell pepper', 'פלפל', '🫑', 'veg', 'fridge', 1, 'peppers|pepper|פלפלים|גמבה|פלפל אדום'],
  ['carrots', 'Carrots', 'גזר', '🥕', 'veg', 'fridge', undefined, 'carrot'],
  ['broccoli', 'Broccoli', 'ברוקולי', '🥦', 'veg', 'fridge'],
  ['spinach', 'Spinach', 'תרד', '🥬', 'veg', 'fridge'],
  ['lettuce', 'Lettuce', 'חסה', '🥬', 'veg', 'fridge', undefined, 'salad leaves|עלי בייבי'],
  ['mushrooms', 'Mushrooms', 'פטריות', '🍄', 'veg', 'fridge', undefined, 'mushroom|פטריה|שמפיניון'],
  ['zucchini', 'Zucchini', 'קישואים', '🥒', 'veg', 'fridge', undefined, 'courgette|קישוא'],
  ['eggplant', 'Eggplant', 'חציל', '🍆', 'veg', 'fridge', undefined, 'aubergine|חצילים'],
  ['avocado', 'Avocado', 'אבוקדו', '🥑', 'veg', 'pantry', 1, 'avocados'],
  ['green-onion', 'Green onion', 'בצל ירוק', '🌱', 'veg', 'fridge', undefined, 'scallions|spring onion'],
  ['ginger', 'Ginger', "ג'ינג'ר", '🫚', 'veg', 'fridge', undefined, 'ג׳ינג׳ר'],
  ['herbs', 'Fresh herbs', 'עשבי תיבול', '🌿', 'veg', 'fridge', undefined, 'parsley|cilantro|coriander|dill|basil|mint|פטרוזיליה|כוסברה|שמיר|בזיליקום|נענע'],
  ['cabbage', 'Cabbage', 'כרוב', '🥬', 'veg', 'fridge'],
  ['corn', 'Sweet corn', 'תירס', '🌽', 'canned', 'pantry', undefined, 'corn can|תירס שימורים'],
  ['olives', 'Olives', 'זיתים', '🫒', 'canned', 'pantry'],
  ['pickles', 'Pickles', 'מלפפונים חמוצים', '🥒', 'canned', 'fridge', undefined, 'pickled cucumbers|חמוצים'],
  // Fruit
  ['lemon', 'Lemon', 'לימון', '🍋', 'fruit', 'fridge', 1, 'lemons|לימונים'],
  ['banana', 'Bananas', 'בננות', '🍌', 'fruit', 'pantry', 1, 'banana|בננה'],
  ['apple', 'Apples', 'תפוחים', '🍎', 'fruit', 'fridge', undefined, 'apple|תפוח|תפוחי עץ'],
  ['berries', 'Berries', 'פירות יער', '🫐', 'fruit', 'fridge', undefined, 'strawberries|blueberries|תותים|אוכמניות'],
  ['oranges', 'Oranges', 'תפוזים', '🍊', 'fruit', 'fridge', undefined, 'orange|תפוז|קלמנטינות|clementines'],
  // Grains & bakery
  ['pasta', 'Pasta', 'פסטה', '🍝', 'grains', 'pantry', 1, 'spaghetti|penne|fusilli|ספגטי|פנה|פוזילי|מקרוני'],
  ['rice', 'Rice', 'אורז', '🍚', 'grains', 'pantry', 1, 'basmati|jasmine rice|אורז בסמטי|אורז פרסי'],
  ['noodles', 'Noodles', 'אטריות', '🍜', 'grains', 'pantry', undefined, 'egg noodles|rice noodles|אטריות אורז'],
  ['instant-ramen', 'Instant ramen', 'נודלס', '🍜', 'grains', 'pantry', undefined, 'ramen|instant noodles|נודלס אינסטנט'],
  ['oats', 'Oats', 'שיבולת שועל', '🥣', 'grains', 'pantry', 1, 'oatmeal|rolled oats|קוואקר'],
  ['quinoa', 'Quinoa', 'קינואה', '🌾', 'grains', 'pantry'],
  ['couscous', 'Couscous', 'קוסקוס', '🌾', 'grains', 'pantry'],
  ['ptitim', 'Ptitim', 'פתיתים', '🍚', 'grains', 'pantry', 1, 'israeli couscous|pearl couscous|ptitim osem|פתיתים אפויים|פתיתים אסם|פתיתי אורז|פתיתי טבעות|פתיתי כוכבים'],
  ['granola', 'Granola', 'גרנולה', '🥣', 'grains', 'pantry'],
  ['cereal', 'Cereal', 'דגני בוקר', '🥣', 'grains', 'pantry', undefined, 'cornflakes|קורנפלקס|כריות'],
  ['bread', 'Bread', 'לחם', '🍞', 'bakery', 'pantry', 1, 'loaf|לחם אחיד|לחם מלא|challah|חלה|לחמניות|rolls'],
  ['tortillas', 'Tortillas', 'טורטיות', '🫓', 'bakery', 'pantry', 1, 'tortilla|wraps|טורטייה|טורטיה'],
  ['pita', 'Pita', 'פיתות', '🫓', 'bakery', 'pantry', 1, 'pitas|פיתה'],
  ['bagels', 'Bagels', 'בייגל', '🥯', 'bakery', 'pantry', undefined, 'bagel|בייגלה'],
  ['buns', 'Burger buns', 'לחמניות המבורגר', '🍔', 'bakery', 'pantry', undefined, 'hamburger buns|hot dog buns|לחמניות נקניקיה'],
  ['crackers', 'Crackers', 'קרקרים', '🍘', 'snacks', 'pantry', undefined, 'cracker|פתית|קרקר'],
  ['tortilla-chips', 'Tortilla chips', 'טורטייה צ׳יפס', '🌮', 'snacks', 'pantry', undefined, 'nachos|doritos|נאצ׳וס|דוריטוס'],
  ['breadcrumbs', 'Breadcrumbs', 'פירורי לחם', '🍞', 'baking', 'pantry', undefined, 'panko|פנקו'],
  ['flour', 'Flour', 'קמח', '🌾', 'baking', 'pantry'],
  ['sugar', 'Sugar', 'סוכר', '🧂', 'baking', 'pantry'],
  ['chocolate', 'Chocolate', 'שוקולד', '🍫', 'snacks', 'pantry'],
  ['nuts', 'Nuts', 'אגוזים', '🥜', 'snacks', 'pantry', undefined, 'almonds|walnuts|cashews|שקדים|קשיו|אגוזי מלך'],
  // Canned & sauces
  ['tomato-sauce', 'Pasta sauce', 'רוטב עגבניות', '🥫', 'canned', 'pantry', 1, 'marinara|tomato sauce|passata|רסק עגבניות|רוטב לפסטה'],
  ['canned-tomatoes', 'Canned tomatoes', 'עגבניות מרוסקות', '🥫', 'canned', 'pantry', undefined, 'crushed tomatoes|diced tomatoes|עגבניות קצוצות|עגבניות בקופסה'],
  ['coconut-milk', 'Coconut milk', 'חלב קוקוס', '🥥', 'canned', 'pantry'],
  ['broth', 'Broth / stock', 'ציר', '🍲', 'canned', 'pantry', undefined, 'stock|soup powder|אבקת מרק|מרק עוף'],
  ['peanut-butter', 'Peanut butter', 'חמאת בוטנים', '🥜', 'sauces', 'pantry', 1],
  ['honey', 'Honey', 'דבש', '🍯', 'sauces', 'pantry'],
  ['jam', 'Jam', 'ריבה', '🍓', 'sauces', 'fridge'],
  ['soy-sauce', 'Soy sauce', 'רוטב סויה', '🥢', 'sauces', 'pantry', 1, 'soy|סויה'],
  ['pesto', 'Pesto', 'פסטו', '🌿', 'sauces', 'fridge'],
  ['mayo', 'Mayo', 'מיונז', '🫙', 'sauces', 'fridge', 1, 'mayonnaise'],
  ['ketchup', 'Ketchup', 'קטשופ', '🍅', 'sauces', 'fridge'],
  ['hummus', 'Hummus', 'חומוס', '🫘', 'sauces', 'fridge', 1, 'humus'],
  ['tahini', 'Tahini', 'טחינה', '🫙', 'sauces', 'pantry'],
  ['salsa', 'Salsa', 'סלסה', '🌶️', 'sauces', 'fridge'],
  // Frozen
  ['frozen-veg', 'Frozen veggies', 'ירקות קפואים', '🥦', 'frozen', 'freezer', 1, 'frozen vegetables|mixed vegetables|אפונה וגזר|peas'],
  ['frozen-fruit', 'Frozen fruit', 'פירות קפואים', '🍓', 'frozen', 'freezer', undefined, 'frozen berries'],
  ['frozen-pizza', 'Frozen pizza', 'פיצה קפואה', '🍕', 'frozen', 'freezer', undefined, 'pizza'],
  ['frozen-fries', 'Frozen fries', "צ'יפס קפוא", '🍟', 'frozen', 'freezer', undefined, 'fries|chips|צ׳יפס|ציפס'],
  ['frozen-dumplings', 'Frozen dumplings', 'כיסונים קפואים', '🥟', 'frozen', 'freezer', undefined, 'dumplings|gyoza|כיסונים|פלמני|בורקס'],
  ['chicken-nuggets', 'Chicken nuggets', 'נאגטס', '🍗', 'frozen', 'freezer', undefined, 'nuggets|schnitzelonim|שניצלונים'],
  ['ice-cream', 'Ice cream', 'גלידה', '🍨', 'frozen', 'freezer'],
]

export const INGREDIENTS: Ingredient[] = rows.map(([key, name, he, emoji, category, location, common, aliases]) => ({
  key, name, he, emoji, category, location, common: !!common, aliases: aliases ? aliases.split('|') : [],
}))

export const INGREDIENT_MAP: Record<string, Ingredient> = Object.fromEntries(INGREDIENTS.map(i => [i.key, i]))

export const CATEGORY_LABELS: Record<IngredientCategory, { en: string; he: string }> = {
  protein: { en: 'Protein', he: 'חלבון' },
  dairy: { en: 'Dairy', he: 'חלבי' },
  veg: { en: 'Veggies', he: 'ירקות' },
  fruit: { en: 'Fruit', he: 'פירות' },
  grains: { en: 'Grains & pasta', he: 'דגנים ופסטה' },
  bakery: { en: 'Bread', he: 'לחמים' },
  canned: { en: 'Cans & jars', he: 'שימורים' },
  sauces: { en: 'Sauces & spreads', he: 'רטבים וממרחים' },
  frozen: { en: 'Frozen', he: 'קפואים' },
  snacks: { en: 'Snacks', he: 'חטיפים' },
  baking: { en: 'Baking', he: 'אפייה' },
  other: { en: 'Other', he: 'אחר' },
}

export const LOCATIONS: { id: StorageLocation; en: string; he: string; emoji: string }[] = [
  { id: 'fridge', en: 'Fridge', he: 'מקרר', emoji: '🧊' },
  { id: 'freezer', en: 'Freezer', he: 'מקפיא', emoji: '❄️' },
  { id: 'pantry', en: 'Pantry', he: 'מזווה', emoji: '🗄️' },
]

export function slugify(s: string): string {
  return s.toLowerCase().trim().replace(/[^\p{L}\p{N}]+/gu, '-').replace(/^-+|-+$/g, '').slice(0, 60)
}

/** Lowercase, drop punctuation, numbers and units ("Tnuva milk 3% 1L" -> "tnuva milk"). */
export function normalizeName(s: string): string {
  return s
    .toLowerCase()
    .replace(/[֑-ׇ]/g, '') // Hebrew niqqud
    .replace(/[׳']/g, "'")
    .replace(/\d+([.,]\d+)?\s*(%|kg|g|gr|ml|l|ק"ג|קג|גרם|ליטר|מ"ל|יח'|יחידות)?(?!\p{L})/gu, ' ')
    .replace(/[^\p{L}' ]+/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

const singular = (w: string) => w.replace(/(ies)$/, 'y').replace(/(es|s)$/, '').replace(/(ים|ות)$/, '')

interface Term { term: string; ing: Ingredient }
let terms: Term[] | null = null
function allTerms(): Term[] {
  if (!terms) {
    terms = INGREDIENTS.flatMap(ing =>
      [ing.name, ing.he, ing.key.replace(/-/g, ' '), ...(ing.aliases ?? [])].map(t => ({ term: normalizeName(t), ing })),
    ).filter(t => t.term)
    // Longest first, so "milk chocolate" matches chocolate-ish terms before "milk" and "coconut milk" before "milk".
    terms.sort((a, b) => b.term.length - a.term.length)
  }
  return terms
}

/** Finds a catalog ingredient by its key or name, in English or Hebrew. */
export function findIngredient(text: string): Ingredient | undefined {
  const k = slugify(text)
  if (INGREDIENT_MAP[k]) return INGREDIENT_MAP[k]
  const n = normalizeName(text)
  if (!n) return undefined
  const s = singular(n)
  return allTerms().find(t => t.term === n || singular(t.term) === s)?.ing
}

/**
 * Best-effort match of a free-text product name ("Tnuva milk 3%", "חלב תנובה 3%") to a catalog ingredient:
 * exact name first, then the longest catalog term contained as whole words in the text.
 */
export function matchIngredient(text: string): Ingredient | undefined {
  const exact = findIngredient(text)
  if (exact) return exact
  const n = ` ${normalizeName(text)} `
  const words = ` ${n.trim().split(' ').map(singular).join(' ')} `
  for (const t of allTerms()) {
    const term = ` ${t.term} `
    if (n.includes(term) || words.includes(` ${t.term.split(' ').map(singular).join(' ')} `)) return t.ing
  }
  return undefined
}

export function searchIngredients(text: string, limit = 8): Ingredient[] {
  const q = text.toLowerCase().trim()
  if (!q) return []
  const hay = (i: Ingredient) => [i.name.toLowerCase(), i.he, ...(i.aliases ?? [])]
  const starts = INGREDIENTS.filter(i => hay(i).some(h => h.startsWith(q)))
  const contains = INGREDIENTS.filter(i => !starts.includes(i) && hay(i).some(h => h.includes(q)))
  return [...starts, ...contains].slice(0, limit)
}
