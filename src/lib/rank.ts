import { INGREDIENT_MAP, stockKey } from '../data/ingredients'
import { BUILT_IN_MEALS } from '../data/meals'
import type { Diet, Home, Meal, Profile } from '../types'
import { homeDiets } from './diet'
import { dayKey, daysBetween } from './dates'
import { kitchenFreshness } from './freshness'
import type { Evaluated } from './filters'

/** Why a meal is being suggested, most convincing first. */
export type Reason =
  | { id: 'planned' }
  | { id: 'leftover' }
  | { id: 'soon'; keys: string[] }
  | { id: 'ready' }
  | { id: 'check'; keys: string[] }
  | { id: 'missing'; keys: string[] }
  | { id: 'favorite' }
  | { id: 'ours' }
  | { id: 'ago'; days: number }
  | { id: 'new' }
  | { id: 'quick'; minutes: number }

export interface Ranked extends Evaluated { score: number; reasons: Reason[] }

export interface RankContext {
  day: string
  mealTime: string
  plannedToday?: string
  soon: Set<string>
  /** Food that may be gone or past its best. */
  check: Set<string>
  /** mealId -> calendar days since it was last made, and how many times. */
  made: Map<string, { days: number; times: number }>
  historySize: number
  /** Categories eaten today or yesterday. */
  recentCategories: Set<string>
  /** Meals the person passed on today. */
  passed: Set<string>
  /** Meals the person keeps passing on -> how many times. */
  skipped: Map<string, number>
  /** Main ingredients (chicken, rice…) eaten in the last days -> how much to hold them back. */
  recentMains: Map<string, number>
  /** Everyone who's eating. */
  diets: Diet[]
}

const BUILT_IN = new Map(BUILT_IN_MEALS.map(m => [m.id, m]))
const MAIN_CATEGORIES = new Set(['protein', 'grains', 'bakery', 'frozen'])
/** The ingredients that make two meals feel like the same meal. */
export const mains = (m: Meal) => m.ingredients.filter(k => MAIN_CATEGORIES.has(INGREDIENT_MAP[k]?.category ?? ''))
  .map(k => (k === 'chicken-thighs' ? 'chicken-breast' : k))
const SKIP_MEMORY = 45

export function rankContext(home: Home | null, opts: { now?: number; mealTime?: string; passed?: string[]; away?: string[]; passes?: Profile['passes'] } = {}): RankContext {
  const now = opts.now ?? Date.now()
  const made: RankContext['made'] = new Map()
  const recentCategories = new Set<string>()
  const recentMains = new Map<string, number>()
  const history = Object.values(home?.history ?? {})
  for (const h of history) {
    const days = Math.max(0, daysBetween(h.at, now))
    const prev = made.get(h.mealId)
    made.set(h.mealId, { days: prev ? Math.min(prev.days, days) : days, times: (prev?.times ?? 0) + 1 })
    if (days <= 1) recentCategories.add(h.category)
    const meal = BUILT_IN.get(h.mealId) ?? home?.customMeals?.[h.mealId]
    if (meal && days <= 3) for (const k of mains(meal)) recentMains.set(k, Math.max(recentMains.get(k) ?? 0, [16, 16, 10, 5][days]))
  }
  const day = dayKey(now)
  const fresh = kitchenFreshness(home, now)
  return {
    day,
    mealTime: opts.mealTime ?? 'any',
    plannedToday: home?.plan?.[day]?.mealId,
    soon: new Set(fresh.soon.map(s => s.item.key)),
    check: new Set(fresh.check.map(s => s.item.key)),
    made,
    historySize: history.length,
    recentCategories,
    passed: new Set(opts.passed ?? []),
    skipped: new Map(Object.entries(opts.passes ?? {}).filter(([, p]) => daysBetween(p.at, now) < SKIP_MEMORY).map(([id, p]) => [id, p.n])),
    recentMains,
    diets: homeDiets(home, opts.away),
  }
}

/** Stable pseudo-random 0..1, so the order changes from day to day but not while you look at it. */
export function daily(seed: string): number {
  let h = 2166136261
  for (let i = 0; i < seed.length; i++) h = Math.imul(h ^ seed.charCodeAt(i), 16777619)
  h ^= h >>> 15; h = Math.imul(h, 2246822507); h ^= h >>> 13
  return (h >>> 0) / 4294967296
}

const MISSING_SCORE = [40, 12, -8]

/** Pantry keys a meal would use, including its nice-to-haves. */
export function usedKeys(meal: Meal, pantry: Record<string, unknown> | undefined): string[] {
  return [...new Set([...meal.ingredients, ...(meal.optional ?? [])].map(k => stockKey(pantry, k)).filter((k): k is string => !!k))]
}

export function rank(ev: Evaluated, ctx: RankContext, home: Home | null): Ranked {
  const { meal, missing, favorite } = ev
  const reasons: Reason[] = []
  let score = MISSING_SCORE[missing.length] ?? -20 - missing.length * 10

  // The plan is for the day's main meal, so it shouldn't push dinner onto the breakfast screen.
  const mainMeal = ctx.mealTime !== 'breakfast' && ctx.mealTime !== 'snack'
  if (ctx.plannedToday === meal.id && mainMeal && ctx.made.get(meal.id)?.days !== 0) {
    score += 200
    reasons.push({ id: 'planned' })
  }

  if (meal.leftoverOf) {
    // Cooked food in the fridge comes before cooking more, unless it needs checking first.
    const item = home?.pantry[meal.id]
    if (ctx.check.has(meal.id)) { score -= 60; reasons.push({ id: 'check', keys: [meal.id] }) }
    else { score += item?.location === 'freezer' ? 0 : 60; reasons.push({ id: 'leftover' }) }
    if (ctx.passed.has(meal.id)) score -= 150
    return { ...ev, score, reasons }
  }

  const soon = usedKeys(meal, home?.pantry).filter(k => ctx.soon.has(k))
  if (soon.length) {
    score += Math.min(3, soon.length) * 10
    reasons.push({ id: 'soon', keys: soon })
  }
  // Don't lean on food that needs checking first, and don't claim it's all there.
  const doubtful = meal.ingredients.filter(k => ctx.check.has(stockKey(home?.pantry, k) ?? ''))
  score -= doubtful.length * 25
  if (doubtful.length) reasons.push({ id: 'check', keys: doubtful.map(k => stockKey(home?.pantry, k)!) })
  if (missing.length === 0 && !doubtful.length) reasons.push({ id: 'ready' })
  else if (missing.length && missing.length <= 2) reasons.push({ id: 'missing', keys: missing })

  if (favorite) { score += 14; reasons.push({ id: 'favorite' }) }
  if (meal.custom) { score += 8; reasons.push({ id: 'ours' }) }

  const made = ctx.made.get(meal.id)
  if (made) {
    if (made.days <= 1) score -= 70
    else if (made.days <= 3) score -= 50
    else if (made.days <= 6) score -= 34
    else if (made.days <= 10) score -= 20
    else if (made.days <= 14) score -= 8
    // Something this home makes again and again, and is due for.
    else score += Math.min(4, made.times) * 3
    if (made.days >= 7) reasons.push({ id: 'ago', days: made.days })
  } else if (ctx.historySize >= 5) {
    score += 5
    reasons.push({ id: 'new' })
  }
  if (ctx.recentCategories.has(meal.category)) score -= 8
  score -= Math.min(26, mains(meal).reduce((n, k) => n + (ctx.recentMains.get(k) ?? 0), 0))
  // One pass means "not today". A habit of passing means "not really my thing".
  score -= Math.min(24, Math.max(0, (ctx.skipped.get(meal.id) ?? 0) - 1) * 6)

  const optional = meal.optional ?? []
  if (optional.length) score += (optional.filter(k => stockKey(home?.pantry, k)).length / optional.length) * 6
  // A side salad isn't dinner.
  if ((ctx.mealTime === 'lunch' || ctx.mealTime === 'dinner') && meal.calories < 330) score -= 28
  if (meal.minutes <= 15) { score += 3; reasons.push({ id: 'quick', minutes: meal.minutes }) }
  if (ctx.passed.has(meal.id)) score -= 150

  score += daily(`${ctx.day}|${ctx.mealTime}|${meal.id}`) * 16
  return { ...ev, score, reasons }
}
