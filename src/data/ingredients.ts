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
  ['chicken-breast', 'Chicken breast', 'חזה עוף', '🍗', 'protein', 'fridge', 1, 'chicken breasts|פילה עוף'],
  ['chicken-thighs', 'Chicken thighs', 'פרגיות', '🍗', 'protein', 'fridge', undefined, 'chicken thigh|thighs|ירכיים|ירכי עוף|פרגית|כרעיים|עוף'],
  ['ground-beef', 'Ground beef', 'בשר טחון', '🥩', 'protein', 'fridge', 1, 'minced beef|minced meat|ground meat|טחון'],
  ['steak', 'Steak', 'סטייק', '🥩', 'protein', 'fridge', undefined, 'entrecote|סינטה|אנטריקוט'],
  ['salmon', 'Salmon', 'סלמון', '🐟', 'protein', 'fridge'],
  ['shrimp', 'Shrimp', 'שרימפס', '🦐', 'protein', 'freezer', undefined, 'prawns'],
  ['white-fish', 'White fish fillet', 'פילה דג', '🐟', 'protein', 'freezer', undefined, 'fish|tilapia|cod|sea bass|אמנון|דניס|לברק|מושט|בקלה|נסיכת הנילוס|דג'],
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
  ['finger-rolls', 'Finger rolls', 'לחמניות אצבע', '🥖', 'bakery', 'pantry', undefined, 'finger buns|hot dog buns|לחמניה אצבע|לחמניות נקניקיה'],
  ['bagels', 'Bagels', 'בייגל', '🥯', 'bakery', 'pantry', undefined, 'bagel|בייגלה'],
  ['buns', 'Burger buns', 'לחמניות המבורגר', '🍔', 'bakery', 'pantry', undefined, 'hamburger buns|hot dog buns|לחמניות נקניקיה'],
  ['crackers', 'Crackers', 'קרקרים', '🍘', 'snacks', 'pantry', undefined, 'cracker|פתית|קרקר'],
  ['tortilla-chips', 'Tortilla chips', 'טורטייה צ׳יפס', '🌮', 'snacks', 'pantry', undefined, 'nachos|doritos|נאצ׳וס|דוריטוס'],
  ['breadcrumbs', 'Breadcrumbs', 'פירורי לחם', '🍞', 'baking', 'pantry', undefined, 'panko|פנקו'],
  ['flour', 'White flour', 'קמח לבן', '🌾', 'baking', 'pantry', 1, 'flour|all-purpose flour|plain flour|קמח|קמח רגיל|קמח חיטה|קמח חיטה לבן|קמח לבן רגיל'],
  ['flour-self-raising', 'Self-raising flour', 'קמח תופח', '🌾', 'baking', 'pantry', undefined, 'self-rising flour|self raising flour|קמח לבן תופח|קמח תופח לבן'],
  ['flour-whole-wheat', 'Whole wheat flour', 'קמח מלא', '🌾', 'baking', 'pantry', undefined, 'wholemeal flour|whole-wheat flour|קמח חיטה מלא'],
  ['flour-whole-self-raising', 'Self-raising whole wheat flour', 'קמח מלא תופח', '🌾', 'baking', 'pantry', undefined, 'self-raising wholemeal flour|קמח חיטה מלא תופח'],
  ['flour-spelt', 'White spelt flour', 'קמח כוסמין לבן', '🌾', 'baking', 'pantry', undefined, 'spelt flour|white spelt|קמח כוסמין|כוסמין'],
  ['flour-spelt-whole', 'Whole spelt flour', 'קמח כוסמין מלא', '🌾', 'baking', 'pantry', undefined, 'whole spelt flour|wholemeal spelt|קמח כוסמין אורגני מלא'],
  ['flour-bread', 'Bread flour', 'קמח לחם', '🌾', 'baking', 'pantry', undefined, 'strong flour|pizza flour|קמח לפיצה|קמח מיוחד ללחם|קמח לחלות'],
  ['flour-rice', 'Rice flour', 'קמח אורז', '🍚', 'baking', 'pantry'],
  ['flour-almond', 'Almond flour', 'קמח שקדים', '🌰', 'baking', 'pantry', undefined, 'almond meal|ground almonds|שקדים טחונים'],
  ['flour-gluten-free', 'Gluten-free flour', 'קמח ללא גלוטן', '🌾', 'baking', 'pantry', undefined, 'gluten free flour|gf flour|תערובת קמח ללא גלוטן'],
  ['cornstarch', 'Cornstarch', 'קורנפלור', '🌽', 'baking', 'pantry', undefined, 'corn starch|cornflour|עמילן תירס'],
  ['semolina', 'Semolina', 'סולת', '🌾', 'baking', 'pantry', undefined, 'סולת חיטה'],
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
  ['silan', 'Silan (date syrup)', 'סילאן', '🍯', 'sauces', 'pantry', undefined, 'silan|date syrup|date honey|דבש תמרים|סילן'],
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
  ['frozen-dumplings', 'Frozen dumplings', 'כיסונים קפואים', '🥟', 'frozen', 'freezer', undefined, 'dumplings|gyoza|כיסונים|פלמני'],
  ['frozen-burekas', 'Frozen burekas', 'בורקס קפוא', '🥐', 'frozen', 'freezer', undefined, 'burekas|bourekas|בורקס|בורקסים'],
  ['malawach', 'Malawach', 'מלאווח', '🫓', 'frozen', 'freezer', undefined, 'malawah|ג׳חנון|מלווח'],
  ['frozen-chicken-schnitzel', 'Frozen chicken schnitzel', 'שניצל עוף קפוא', '🍗', 'frozen', 'freezer', 1, 'chicken schnitzel|breaded chicken|שניצל עוף|שניצל'],
  ['corn-schnitzel', 'Frozen corn schnitzel', 'שניצל תירס קפוא', '🌽', 'frozen', 'freezer', undefined, 'corn schnitzel|שניצל תירס'],
  ['soy-schnitzel', 'Frozen soy schnitzel', 'שניצל סויה קפוא', '🌱', 'frozen', 'freezer', undefined, 'soy schnitzel|vegan schnitzel|veggie schnitzel|שניצל סויה|שניצל צמחי|שניצל טבעול'],
  ['chicken-nuggets', 'Chicken nuggets', 'נאגטס', '🍗', 'frozen', 'freezer', undefined, 'nuggets|schnitzelonim|שניצלונים'],
  ['ice-cream', 'Ice cream', 'גלידה', '🍨', 'frozen', 'freezer'],
]

export const INGREDIENTS: Ingredient[] = rows.map(([key, name, he, emoji, category, location, common, aliases]) => ({
  key, name, he, emoji, category, location, common: !!common, aliases: aliases ? aliases.split('|') : [],
}))

export const INGREDIENT_MAP: Record<string, Ingredient> = Object.fromEntries(INGREDIENTS.map(i => [i.key, i]))

/** What else in the kitchen can stand in for a recipe ingredient (e.g. any wheat flour for "flour"). */
export const SUBSTITUTES: Record<string, string[]> = {
  flour: ['flour-self-raising', 'flour-whole-wheat', 'flour-whole-self-raising', 'flour-spelt', 'flour-spelt-whole', 'flour-bread'],
  'frozen-chicken-schnitzel': ['soy-schnitzel', 'corn-schnitzel'],
  'canned-tomatoes': ['tomato-sauce', 'tomatoes'],
  'tomato-sauce': ['canned-tomatoes'],
  'chicken-breast': ['chicken-thighs'],
  'chicken-thighs': ['chicken-breast'],
  mozzarella: ['cheese'],
  buns: ['finger-rolls'],
  'finger-rolls': ['buns'],
  honey: ['silan'],
}

/** The pantry key that covers a recipe ingredient: the ingredient itself, else a substitute that's in stock. */
export function stockKey(pantry: Record<string, unknown> | undefined, key: string): string | undefined {
  if (!pantry) return undefined
  // An item counted down to 0 is still listed in the kitchen, but there's nothing to cook with.
  const have = (k: string) => !!pantry[k] && (pantry[k] as { qty?: number | null }).qty !== 0
  return have(key) ? key : SUBSTITUTES[key]?.find(have)
}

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

const HOUSEHOLD = /נייר|מגבו|סבון|שמפו|מרכך|אקונומיקה|שקיות|חיתול|כביסה|מדיח|ניקוי|נקיון|ניקיון|דאודורנט|משחת שיניים|סוללות|נרות|toilet|paper|tissue|wipes|soap|shampoo|conditioner|detergent|bleach|bags|foil|diaper|deodorant|toothpaste|batter(y|ies)|cleaner|sponge/i
/** Shopping that isn't food (toilet paper, soap): it belongs on the list but not in the kitchen. */
export const isHousehold = (key: string, name: string) => !INGREDIENT_MAP[key] && HOUSEHOLD.test(name)
