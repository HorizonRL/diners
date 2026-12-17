import { INGREDIENT_MAP } from '../data/ingredients'
import type { IngredientCategory, Meal, MealSize } from '../types'

/**
 * Rough calories and protein for the amount of an ingredient that typically goes into one plate
 * (e.g. 150 g chicken breast, 80 g dry pasta, 2 eggs). Good enough to guess a meal's numbers when the
 * person adding it doesn't know them; never shown as exact.
 */
const PORTION: Record<string, [kcal: number, protein: number]> = {
  // protein
  'chicken-breast': [250, 46], 'chicken-thighs': [300, 38], 'ground-beef': [380, 32], steak: [400, 45],
  salmon: [310, 34], shrimp: [120, 24], tofu: [180, 18], eggs: [150, 13], bacon: [160, 10],
  sausages: [300, 12], 'deli-turkey': [60, 12], 'tuna-can': [130, 28], 'protein-powder': [120, 24],
  // dairy
  butter: [70, 0], cheese: [110, 7], 'cottage-cheese': [100, 11], cream: [100, 1], 'cream-cheese': [70, 2],
  feta: [80, 4], labneh: [70, 4], milk: [120, 8], mozzarella: [140, 10], parmesan: [40, 4], yogurt: [100, 6],
  // grains & bakery
  pasta: [290, 10], rice: [270, 6], noodles: [280, 9], 'instant-ramen': [380, 8], oats: [150, 5], quinoa: [220, 8],
  couscous: [220, 7], ptitim: [270, 9], granola: [200, 5], cereal: [150, 3], lentils: [230, 17],
  bread: [160, 6], tortillas: [150, 4], pita: [170, 6], bagels: [250, 10], buns: [150, 5], 'finger-rolls': [150, 5],
  // canned
  chickpeas: [160, 8], 'black-beans': [140, 9], corn: [80, 3], 'coconut-milk': [150, 1], broth: [15, 1],
  'canned-tomatoes': [40, 2], 'tomato-sauce': [60, 2], olives: [40, 0], pickles: [5, 0],
  // sauces & spreads
  hummus: [150, 5], tahini: [180, 5], 'peanut-butter': [190, 7], pesto: [120, 2], mayo: [90, 0],
  honey: [60, 0], silan: [60, 0], jam: [50, 0], ketchup: [20, 0], salsa: [20, 1], 'soy-sauce': [10, 1],
  // frozen
  'frozen-chicken-schnitzel': [400, 26], 'corn-schnitzel': [330, 7], 'soy-schnitzel': [300, 18],
  'chicken-nuggets': [350, 18], 'frozen-fries': [320, 4], 'frozen-dumplings': [350, 12], 'frozen-pizza': [800, 30],
  'frozen-veg': [70, 4], 'frozen-fruit': [60, 1], 'ice-cream': [270, 5],
  // veg & fruit
  potatoes: [160, 4], 'sweet-potato': [130, 2], avocado: [160, 2], broccoli: [50, 4], spinach: [20, 3],
  mushrooms: [25, 3], eggplant: [40, 1], garlic: [5, 0], ginger: [5, 0], herbs: [2, 0], lemon: [5, 0],
  banana: [105, 1], apple: [95, 0], berries: [50, 1], oranges: [60, 1],
  // snacks & baking
  nuts: [180, 6], chocolate: [150, 2], crackers: [130, 3], 'tortilla-chips': [150, 2],
  flour: [110, 3], sugar: [50, 0], breadcrumbs: [80, 3],
}

const BY_CATEGORY: Record<IngredientCategory, [number, number]> = {
  protein: [250, 25], dairy: [90, 5], veg: [30, 1], fruit: [70, 1], grains: [230, 7], bakery: [160, 5],
  canned: [100, 5], sauces: [60, 1], frozen: [250, 8], snacks: [150, 3], baking: [90, 2], other: [80, 2],
}

const SIZE: Record<MealSize, number> = { small: 0.8, medium: 1, big: 1.1 }

function portion(key: string): [number, number] {
  const direct = PORTION[key]
  if (direct) return direct
  const c = INGREDIENT_MAP[key]
  if (c?.category === 'baking' && key.startsWith('flour')) return PORTION.flour
  return c ? BY_CATEGORY[c.category] : BY_CATEGORY.other
}

const categoryOf = (key: string) => INGREDIENT_MAP[key]?.category ?? 'other'

/** Estimated calories (rounded to 10) and protein (grams) for one serving of a meal. */
export function estimateNutrition(meal: Pick<Meal, 'ingredients' | 'optional' | 'size' | 'appliances'>): { calories: number; protein: number } {
  let kcal = 0
  let protein = 0
  // When a dish has several items of the same kind (two proteins, rice and bread), each is a smaller portion.
  const seen: Record<string, number> = {}
  const add = (k: string, weight: number) => {
    const cat = categoryOf(k)
    const n = (seen[cat] = (seen[cat] ?? 0) + 1)
    const w = weight * (n === 1 ? 1 : 0.6)
    const [c, p] = portion(k)
    kcal += c * w
    protein += p * w
  }
  meal.ingredients.forEach(k => add(k, 1))
  // Nice-to-haves are often skipped or used lightly.
  ;(meal.optional ?? []).forEach(k => add(k, 0.4))
  // Cooking fat, and dressing for salads.
  const a = meal.appliances
  if (a.includes('stove')) kcal += 70
  else if (a.length) kcal += 40
  else if (meal.ingredients.some(k => categoryOf(k) === 'veg')) kcal += 90
  const f = SIZE[meal.size] ?? 1
  return { calories: Math.round((kcal * f) / 10) * 10, protein: Math.round(protein * f) }
}
