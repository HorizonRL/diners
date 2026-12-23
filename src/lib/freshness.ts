import type { Home, IngredientCategory, PantryItem } from '../types'
import { DAY, daysBetween } from './dates'

/**
 * Rough "try to use it within" days for things that spoil. These only order suggestions and
 * raise a reminder to check; they are not food-safety advice. Anything not listed keeps for a long time.
 */
const BY_KEY: Record<string, number> = {
  eggs: 28, tofu: 7, bacon: 7, sausages: 7, 'deli-turkey': 5,
  milk: 7, butter: 60, cheese: 21, mozzarella: 10, parmesan: 60, feta: 21, 'cream-cheese': 14, 'cottage-cheese': 10, yogurt: 14, cream: 7, labneh: 14,
  onion: 30, garlic: 45, potatoes: 21, 'sweet-potato': 21, carrots: 21, cabbage: 21, 'bell-pepper': 9, ginger: 21,
  herbs: 5, lettuce: 5, spinach: 4, mushrooms: 5, 'green-onion': 6, avocado: 4, broccoli: 6,
  lemon: 21, apple: 28, oranges: 18, banana: 5, berries: 4,
  tortillas: 14, hummus: 7, pesto: 10, salsa: 14, pickles: 90,
}
const BY_CATEGORY: Partial<Record<IngredientCategory, number>> = { protein: 2, dairy: 10, veg: 7, fruit: 7, bakery: 5 }

export type Freshness =
  | { state: 'ok' }
  /** Best used in the next couple of days. */
  | { state: 'soon'; days: number }
  /** Past the estimate: ask whether it's still there and still good. */
  | { state: 'check'; days: number }

export function shelfDays(item: Pick<PantryItem, 'key' | 'category' | 'location'>): number | null {
  if (item.location === 'freezer') return null
  const known = BY_KEY[item.key]
  if (known) return known
  // Typed-in food has no known type, and fish or meat kept in the pantry is a tin or a mistake: don't guess.
  if (item.category === 'protein' && item.location === 'pantry') return null
  return BY_CATEGORY[item.category] ?? null
}

export function freshness(item: PantryItem, now = Date.now()): Freshness {
  let until = item.useBy ?? null
  if (until == null) {
    const life = shelfDays(item)
    if (life == null) return { state: 'ok' }
    until = (item.freshAt ?? item.addedAt) + life * DAY
  }
  const days = daysBetween(now, until)
  if (days < 0) return { state: 'check', days }
  return days <= 2 ? { state: 'soon', days } : { state: 'ok' }
}

export function kitchenFreshness(home: Home | null, now = Date.now()) {
  const soon: { item: PantryItem; days: number }[] = []
  const check: { item: PantryItem; days: number }[] = []
  for (const item of Object.values(home?.pantry ?? {})) {
    const f = freshness(item, now)
    if (f.state === 'soon') soon.push({ item, days: f.days })
    else if (f.state === 'check') check.push({ item, days: f.days })
  }
  const byDays = (a: { days: number }, b: { days: number }) => a.days - b.days
  return { soon: soon.sort(byDays), check: check.sort(byDays) }
}
