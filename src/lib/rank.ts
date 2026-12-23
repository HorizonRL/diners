import { stockKey } from '../data/ingredients'
import type { Home, Meal } from '../types'
import { dayKey, daysBetween } from './dates'
import { kitchenFreshness } from './freshness'
import type { Evaluated } from './filters'

/** Why a meal is being suggested, most convincing first. */
export type Reason =
  | { id: 'planned' }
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
}

export function rankContext(home: Home | null, opts: { now?: number; mealTime?: string; passed?: string[] } = {}): RankContext {
  const now = opts.now ?? Date.now()
  const made: RankContext['made'] = new Map()
  const recentCategories = new Set<string>()
  const history = Object.values(home?.history ?? {})
  for (const h of history) {
    const days = Math.max(0, daysBetween(h.at, now))
    const prev = made.get(h.mealId)
    made.set(h.mealId, { days: prev ? Math.min(prev.days, days) : days, times: (prev?.times ?? 0) + 1 })
    if (days <= 1) recentCategories.add(h.category)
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
    if (made.days <= 1) score -= 60
    else if (made.days <= 3) score -= 35
    else if (made.days <= 6) score -= 15
    else {
      // Something this home makes again and again, and is due for.
      score += Math.min(4, made.times) * 3
      reasons.push({ id: 'ago', days: made.days })
    }
  } else if (ctx.historySize >= 5) {
    reasons.push({ id: 'new' })
  }
  if (ctx.recentCategories.has(meal.category)) score -= 8

  const optional = meal.optional ?? []
  if (optional.length) score += (optional.filter(k => stockKey(home?.pantry, k)).length / optional.length) * 6
  // A side salad isn't dinner.
  if ((ctx.mealTime === 'lunch' || ctx.mealTime === 'dinner') && meal.calories < 330) score -= 28
  if (meal.minutes <= 15) { score += 3; reasons.push({ id: 'quick', minutes: meal.minutes }) }
  if (ctx.passed.has(meal.id)) score -= 150

  score += daily(`${ctx.day}|${ctx.mealTime}|${meal.id}`) * 14
  return { ...ev, score, reasons }
}
