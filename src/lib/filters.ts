import { INGREDIENT_MAP, stockKey } from '../data/ingredients'
import type { Home, Meal, MealTime, Profile } from '../types'
import type { Lang } from '../i18n'
import { MEALS_HE } from '../data/meals.he'
import { homeDiets, mealFits, trimOptional } from './diet'
import { rank, rankContext, usedKeys, type RankContext, type Ranked } from './rank'

export type Mood =
  | 'lazy' | 'quick' | 'light' | 'small' | 'big' | 'high-protein' | 'post-workout'
  | 'healthy' | 'comfort' | 'vegetarian' | 'vegan' | 'sweet' | 'spicy' | 'no-cook' | 'favorites'

export type Availability = 'ready' | 'almost' | 'all'

export interface Filters {
  mealTime: MealTime | 'any'
  moods: Mood[]
  categories: string[]
  maxCalories: number | null
  maxMinutes: number | null
  availability: Availability
  respectAppliances: boolean
  search: string
  /** Only meals that use this pantry item. */
  uses?: string | null
}

export const MOODS: { id: Mood; label: string; he: string; emoji: string }[] = [
  { id: 'lazy', label: 'Lazy', he: 'עצלני', emoji: '😴' },
  { id: 'quick', label: 'Quick', he: 'מהיר', emoji: '⚡' },
  { id: 'post-workout', label: 'After workout', he: 'אחרי אימון', emoji: '🏋️' },
  { id: 'high-protein', label: 'High protein', he: 'עשיר בחלבון', emoji: '💪' },
  { id: 'light', label: 'Light', he: 'קליל', emoji: '🪶' },
  { id: 'small', label: 'Small', he: 'קטן', emoji: '🥄' },
  { id: 'big', label: 'Big', he: 'גדול', emoji: '🍽️' },
  { id: 'healthy', label: 'Healthy', he: 'בריא', emoji: '🥗' },
  { id: 'comfort', label: 'Comfort', he: 'מנחם', emoji: '🛋️' },
  { id: 'no-cook', label: 'No cooking', he: 'בלי בישול', emoji: '🧊' },
  { id: 'vegetarian', label: 'Veggie', he: 'צמחוני', emoji: '🌱' },
  { id: 'vegan', label: 'Vegan', he: 'טבעוני', emoji: '🌿' },
  { id: 'sweet', label: 'Sweet', he: 'מתוק', emoji: '🍫' },
  { id: 'spicy', label: 'Spicy', he: 'חריף', emoji: '🌶️' },
  { id: 'favorites', label: 'Favorites', he: 'מועדפים', emoji: '❤️' },
]

export const DEFAULT_FILTERS: Filters = {
  mealTime: 'any',
  moods: [],
  categories: [],
  maxCalories: null,
  maxMinutes: null,
  availability: 'almost',
  respectAppliances: true,
  search: '',
  uses: null,
}

export function mealTimeNow(d = new Date()): MealTime {
  const h = d.getHours()
  if (h >= 5 && h < 11) return 'breakfast'
  if (h >= 11 && h < 16) return 'lunch'
  if (h >= 16 && h < 22) return 'dinner'
  return 'snack'
}

function moodMatches(mood: Mood, meal: Meal, profile: Profile | null): boolean {
  switch (mood) {
    case 'lazy': return meal.minutes <= 10
    case 'quick': return meal.minutes <= 20
    case 'light': return meal.calories <= 400
    case 'small': return meal.size === 'small'
    case 'big': return meal.size === 'big'
    case 'high-protein': return meal.protein >= 25
    case 'post-workout': return meal.tags.includes('post-workout') || meal.protein >= 30
    case 'no-cook': return meal.appliances.length === 0
    case 'vegetarian': return meal.tags.includes('vegetarian') || meal.tags.includes('vegan')
    case 'favorites': return !!profile?.favorites?.[meal.id]
    default: return meal.tags.includes(mood)
  }
}

export interface Evaluated {
  meal: Meal
  missing: string[]
  applianceOk: boolean
  favorite: boolean
}

export function evaluate(meal: Meal, home: Home | null, profile: Profile | null): Evaluated {
  const pantry = home?.pantry ?? {}
  const appliances = home?.appliances ?? {}
  return {
    meal,
    missing: meal.ingredients.filter(k => !stockKey(pantry, k)),
    applianceOk: meal.appliances.length === 0 || meal.appliances.some(a => appliances[a]),
    favorite: !!profile?.favorites?.[meal.id],
  }
}

/** Pantry keys of cooked food waiting to be eaten: this prefix plus the meal's id. */
export const LEFTOVER = 'leftover-'

export function leftoverName(key: string, name: string, lang: Lang): string {
  return lang === 'he' ? `${MEALS_HE[key.slice(LEFTOVER.length)]?.[0] ?? name} (שאריות)` : `${name} (leftovers)`
}

function leftoverMeals(meals: Meal[], home: Home | null): Meal[] {
  return Object.values(home?.pantry ?? {}).filter(p => p.key.startsWith(LEFTOVER)).map(p => {
    const id = p.key.slice(LEFTOVER.length)
    const from = meals.find(m => m.id === id)
    return {
      id: p.key, leftoverOf: id, name: p.name, emoji: p.emoji, category: from?.category ?? 'Frozen & easy',
      mealTimes: [...new Set<MealTime>(['lunch', 'dinner', ...(from?.mealTimes ?? [])])],
      minutes: 5, calories: from?.calories ?? 500, protein: from?.protein ?? 20, estimated: from ? from.estimated : ['calories', 'protein'],
      size: from?.size ?? 'medium', appliances: [], ingredients: [p.key], optional: [], tags: from?.tags ?? [],
      steps: ['Reheat until steaming hot all the way through'],
    }
  })
}

export function allMeals(builtIn: Meal[], home: Home | null): Meal[] {
  const custom = Object.values(home?.customMeals ?? {}).sort((a, b) => (b.updatedAt ?? 0) - (a.updatedAt ?? 0))
  const meals = [...custom, ...builtIn]
  const diets = homeDiets(home)
  return [...leftoverMeals(meals, home), ...meals.map(m => trimOptional(m, diets))]
}

export function ingredientLabel(key: string, meal?: Meal, home?: Home | null, lang: Lang = 'en'): { name: string; emoji: string } {
  const c = INGREDIENT_MAP[key]
  if (c) return { name: lang === 'he' ? c.he : c.name, emoji: c.emoji }
  const p = home?.pantry?.[key]
  if (p && key.startsWith(LEFTOVER)) return { name: leftoverName(key, p.name, lang), emoji: p.emoji }
  if (p) return { name: p.name, emoji: p.emoji }
  const label = meal?.labels?.[key]
  return { name: label ?? key.replace(/-/g, ' ').replace(/^./, s => s.toUpperCase()), emoji: '🥄' }
}

export interface FilterResult {
  ready: Ranked[]
  almost: Ranked[]
  all: Ranked[]
  shown: Ranked[]
  blockedByAppliances: number
}

/** Applies every filter except availability, then splits by availability. Best suggestions come first. */
export function runFilters(
  meals: Meal[], f: Filters, home: Home | null, profile: Profile | null, lang: Lang = 'en',
  ctx: RankContext = rankContext(home, { mealTime: f.mealTime }),
): FilterResult {
  const banned = profile?.banned ?? {}
  const q = f.search.trim().toLowerCase()
  let blockedByAppliances = 0
  const all: Ranked[] = []

  for (const meal of meals) {
    if (banned[meal.id]) continue
    // Today's planned meal shows for lunch and dinner whatever its usual time is.
    const planned = ctx.plannedToday === meal.id && (f.mealTime === 'lunch' || f.mealTime === 'dinner')
    // Leftovers follow the diet of the meal they came from.
    const source = meal.leftoverOf ? meals.find(m => m.id === meal.leftoverOf) ?? meal : meal
    if (!planned && !mealFits(source, ctx.diets)) continue
    if (f.mealTime !== 'any' && !planned && !meal.mealTimes.includes(f.mealTime)) continue
    if (f.categories.length && !f.categories.includes(meal.category)) continue
    if (f.maxCalories != null && meal.calories > f.maxCalories) continue
    if (f.maxMinutes != null && meal.minutes > f.maxMinutes) continue
    if (!f.moods.every(m => moodMatches(m, meal, profile))) continue
    if (f.uses && !usedKeys(meal, home?.pantry).includes(f.uses)) continue
    if (q && !matchesSearch(meal, q, home, lang)) continue
    const ev = evaluate(meal, home, profile)
    if (f.respectAppliances && !ev.applianceOk) { blockedByAppliances++; continue }
    all.push(rank(ev, ctx, home))
  }

  all.sort((a, b) => b.score - a.score)

  const ready = all.filter(e => e.missing.length === 0)
  const almost = all.filter(e => e.missing.length <= 2)
  const shown = f.availability === 'ready' ? ready : f.availability === 'almost' ? almost : all
  return { ready, almost, all, shown, blockedByAppliances }
}

/** Weighted random pick: the better a meal ranks, the likelier it is, but anything can come up. */
export function pickRandom(list: Ranked[], excludeId?: string): Ranked | null {
  const pool = list.length > 1 ? list.filter(e => e.meal.id !== excludeId) : list
  if (!pool.length) return null
  const top = Math.max(...pool.map(e => e.score))
  const weights = pool.map(e => Math.exp(Math.max(-6, (e.score - top) / 22)))
  let r = Math.random() * weights.reduce((s, w) => s + w, 0)
  for (let i = 0; i < pool.length; i++) {
    r -= weights[i]
    if (r <= 0) return pool[i]
  }
  return pool[pool.length - 1]
}

/** Search by meal name (both languages), category or ingredient name. */
export function matchesSearch(meal: Meal, q: string, home: Home | null, lang: Lang): boolean {
  if (meal.name.toLowerCase().includes(q) || meal.category.toLowerCase().includes(q)) return true
  if (MEALS_HE[meal.id]?.[0].includes(q)) return true
  return meal.ingredients.some(k => k.includes(q) || ingredientLabel(k, meal, home, lang).name.toLowerCase().includes(q))
}
