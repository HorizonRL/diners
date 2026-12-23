import { INGREDIENT_MAP } from '../data/ingredients'
import type { Diet, Home, Meal } from '../types'

const FISH = new Set(['salmon', 'white-fish', 'tuna-can', 'shrimp'])
const MEAT = new Set([
  'chicken-breast', 'chicken-thighs', 'ground-beef', 'steak', 'bacon', 'sausages', 'deli-turkey',
  'frozen-chicken-schnitzel', 'chicken-nuggets', 'frozen-dumplings',
])
const NOT_KOSHER = new Set(['bacon', 'shrimp'])
const DAIRY_ELSEWHERE = new Set(['frozen-pizza', 'ice-cream', 'pesto'])
/** Shop-bought foods that often hide milk, butter or egg. */
const OFTEN_NOT_VEGAN = new Set(['frozen-burekas', 'malawach', 'chocolate', 'corn-schnitzel', 'soy-schnitzel', 'granola', 'instant-ramen'])
const isMeat = (k: string) => MEAT.has(k)
const isDairy = (k: string) => INGREDIENT_MAP[k]?.category === 'dairy' || DAIRY_ELSEWHERE.has(k)
const isAnimal = (k: string) => isMeat(k) || isDairy(k) || FISH.has(k) || OFTEN_NOT_VEGAN.has(k) || ['eggs', 'honey', 'mayo'].includes(k)

export const hasDiet = (d: Diet | null | undefined): d is Diet =>
  !!d && (!!d.kosher || !!d.vegetarian || !!d.vegan || Object.values(d.avoid ?? {}).some(Boolean))

/** One food against one person's diet. Foods Diners doesn't know (typed in by hand) pass. */
function foodFits(k: string, d: Diet): boolean {
  if (d.avoid?.[k]) return false
  if (d.kosher && NOT_KOSHER.has(k)) return false
  if (d.vegetarian && (isMeat(k) || FISH.has(k))) return false
  return !(d.vegan && isAnimal(k))
}

/** Whether everything a meal needs suits all of these people. */
export function mealFits(meal: Meal, diets: Diet[]): boolean {
  return diets.every(d => meal.ingredients.every(k => foodFits(k, d))
    && !(d.kosher && meal.ingredients.some(isMeat) && meal.ingredients.some(isDairy)))
}

/** The meal without nice-to-haves that would break someone's diet (cheese on a kosher burger). */
export function trimOptional(meal: Meal, diets: Diet[]): Meal {
  if (!meal.optional?.length || !diets.length) return meal
  let optional = meal.optional.filter(k => diets.every(d => foodFits(k, d)))
  if (diets.some(d => d.kosher)) {
    // A meat meal drops dairy extras. Otherwise it stays dairy-friendly and drops meat extras if it has any dairy.
    if (meal.ingredients.some(isMeat)) optional = optional.filter(k => !isDairy(k))
    else if ([...meal.ingredients, ...optional].some(isDairy)) optional = optional.filter(k => !isMeat(k))
  }
  return optional.length === meal.optional.length ? meal : { ...meal, optional }
}

/** Diets of the people at home, leaving out anyone who isn't eating. */
export function homeDiets(home: Home | null, away: string[] = []): Diet[] {
  if (!home) return []
  return home.memberIds.filter(id => !away.includes(id)).map(id => home.diets?.[id]).filter(hasDiet)
}
