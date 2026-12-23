import { INGREDIENT_MAP, stockKey } from '../data/ingredients'
import type { Home, Meal, PantryItem, Poll, Profile } from '../types'
import { DAY, dayKey } from './dates'
import { DEFAULT_FILTERS, evaluate, runFilters } from './filters'
import { rankContext } from './rank'

export interface Unlock { key: string; meals: Meal[] }

/** Single things worth buying: each one alone turns these meals into "can make now". */
export function unlocks(meals: Meal[], home: Home | null, profile: Profile | null, limit = 6): Unlock[] {
  const by = new Map<string, Meal[]>()
  for (const m of meals) {
    if (profile?.banned?.[m.id]) continue
    const ev = evaluate(m, home, profile)
    if (!ev.applianceOk || ev.missing.length !== 1) continue
    const k = ev.missing[0]
    if (home?.shopping?.[k]) continue
    by.set(k, [...(by.get(k) ?? []), m])
  }
  const weight = (u: Unlock) => u.meals.reduce((s, m) => s + (profile?.favorites?.[m.id] ? 2 : m.custom ? 1.5 : 1), 0)
  return [...by].map(([key, list]) => ({ key, meals: list })).sort((a, b) => weight(b) - weight(a) || a.key.localeCompare(b.key)).slice(0, limit)
}

const MAIN_CATEGORIES = new Set(['protein', 'grains', 'bakery', 'frozen'])
const mains = (m: Meal) => m.ingredients.filter(k => MAIN_CATEGORIES.has(INGREDIENT_MAP[k]?.category ?? ''))

/**
 * Fills the empty days: no repeats, no same category two days running, what's at home first, and food
 * bought for one planned meal counts as available for the others. Returns only the new days.
 */
export function fillPlan(meals: Meal[], home: Home, profile: Profile | null, days: Date[], passedToday: string[] = []): Record<string, string> {
  const plan: Record<string, string> = {}
  const byId = new Map(meals.map(m => [m.id, m]))
  const pantry: Record<string, PantryItem> = { ...home.pantry }
  const bring = (m: Meal) => {
    for (const k of m.ingredients) {
      if (!stockKey(pantry, k)) pantry[k] = { key: k, name: k, emoji: '', location: 'pantry', category: 'other', addedAt: 0 }
    }
  }
  const existing = (key: string) => byId.get(home.plan?.[key]?.mealId ?? '')
  const taken = new Set(days.map(d => home.plan?.[dayKey(d)]?.mealId).filter((x): x is string => !!x))
  for (const d of days) { const m = existing(dayKey(d)); if (m) bring(m) }

  // How often each category and main ingredient already appears this week.
  const seen = new Map<string, number>()
  const count = (m: Meal) => { for (const k of [m.category, ...mains(m)]) seen.set(k, (seen.get(k) ?? 0) + 1) }
  for (const d of days) { const m = existing(dayKey(d)); if (m) count(m) }

  let prev: string | undefined
  days.forEach((d, i) => {
    const key = dayKey(d)
    const has = existing(key)
    if (has) { prev = has.category; return }
    const next = i + 1 < days.length ? existing(dayKey(days[i + 1]))?.category : undefined
    const h = { ...home, pantry }
    const ctx = rankContext(h, { now: d.getTime(), mealTime: 'dinner', passed: i === 0 ? passedToday : [] })
    ctx.plannedToday = undefined
    const list = runFilters(meals, { ...DEFAULT_FILTERS, mealTime: 'dinner', availability: 'all' }, h, profile, 'en', ctx).all
      .filter(e => !taken.has(e.meal.id) && e.meal.category !== 'Snacks' && e.meal.category !== 'Sweet')
      .map(e => {
        const repeats = [e.meal.category, ...mains(e.meal)].reduce((n, k) => n + (seen.get(k) ?? 0), 0)
        const size = e.meal.size === 'small' ? -30 : e.meal.size === 'big' ? 8 : 0
        const adjacent = e.meal.category === prev || e.meal.category === next ? 30 : 0
        // Shopping can happen before the day comes, so a missing thing matters less than it does tonight.
        return { e, s: e.score + Math.min(3, e.missing.length) * 14 - repeats * 16 + size - adjacent }
      })
      .sort((a, b) => b.s - a.s)
    const pick = list[0]?.e.meal
    if (!pick) return
    plan[key] = pick.id
    taken.add(pick.id)
    bring(pick)
    count(pick)
    prev = pick.category
  })
  return plan
}

/** What the planned meals need that isn't at home. */
export function planMissing(meals: Meal[], home: Home | null, days: Date[]): { key: string; meal: Meal }[] {
  const byId = new Map(meals.map(m => [m.id, m]))
  const out = new Map<string, Meal>()
  for (const d of days) {
    const m = byId.get(home?.plan?.[dayKey(d)]?.mealId ?? '')
    for (const k of m?.ingredients ?? []) if (!stockKey(home?.pantry, k) && !out.has(k)) out.set(k, m!)
  }
  return [...out].map(([key, meal]) => ({ key, meal }))
}

const POLL_LIFE = 0.75 * DAY
export const activePoll = (home: Home | null, now = Date.now()): Poll | null =>
  home?.poll && now - home.poll.at < POLL_LIFE ? home.poll : null

export interface Tally { mealId: string; voters: string[] }

/** Options by number of yeses. `match` = every member voted and all of them said yes to the leader. */
export function tally(poll: Poll, memberIds: string[]): { rows: Tally[]; voted: string[]; match: string | null } {
  const voted = memberIds.filter(id => poll.votes?.[id])
  const rows = Object.entries(poll.options)
    .sort((a, b) => a[1] - b[1])
    .map(([mealId]) => ({ mealId, voters: voted.filter(id => poll.votes[id].picks.includes(mealId)) }))
    .sort((a, b) => b.voters.length - a.voters.length)
  const top = rows[0]
  const match = top && voted.length === memberIds.length && top.voters.length === memberIds.length ? top.mealId : null
  return { rows, voted, match }
}
