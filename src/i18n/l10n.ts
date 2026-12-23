import { APPLIANCE_MAP } from '../data/appliances'
import { CATEGORY_LABELS, INGREDIENT_MAP, LOCATIONS } from '../data/ingredients'
import { MEALS_HE } from '../data/meals.he'
import { MEAL_CATEGORY_HE, MEAL_TIME_LABELS, TAG_LABELS } from '../data/meals'
import { MOODS, type Mood } from '../lib/filters'
import type { IngredientCategory, Meal, MealTag, MealTime, StorageLocation } from '../types'
import { ingredientLabel, leftoverName } from '../lib/filters'
import { dayKey } from '../lib/dates'
import type { Reason } from '../lib/rank'
import type { Home } from '../types'
import type { Lang, T } from '.'

/** Localized names for the built-in data. Custom meals keep the name their author typed. */
export const mealName = (m: Meal, lang: Lang) => (m.leftoverOf ? leftoverName(m.id, m.name, lang) : builtInName(m, lang))
const builtInName = (m: Meal, lang: Lang) => (lang === 'he' && !m.custom && MEALS_HE[m.id]?.[0]) || m.name

export function mealSteps(m: Meal, lang: Lang): string[] {
  if (m.leftoverOf && lang === 'he') return ['מחממים היטב עד שהכול רותח ומעלה אדים']
  const he = lang === 'he' && !m.custom ? MEALS_HE[m.id]?.[1] : undefined
  return (he ? he.split('|') : m.steps ?? []).filter(Boolean)
}

export const mealCategory = (c: string, lang: Lang) => (lang === 'he' ? MEAL_CATEGORY_HE[c] ?? c : c)
export const mealTimeLabel = (t: MealTime, lang: Lang) => (lang === 'he' ? MEAL_TIME_LABELS[t].he : MEAL_TIME_LABELS[t].label)
export const tagLabel = (t: MealTag, lang: Lang) => (lang === 'he' ? TAG_LABELS[t]?.he : TAG_LABELS[t]?.label) ?? t
export const moodLabel = (id: Mood, lang: Lang) => {
  const m = MOODS.find(x => x.id === id)!
  return lang === 'he' ? m.he : m.label
}
export const applianceName = (id: string, lang: Lang) => {
  const a = APPLIANCE_MAP[id]
  return a ? (lang === 'he' ? a.he : a.name) : id
}
export const locationLabel = (id: StorageLocation, lang: Lang) => {
  const l = LOCATIONS.find(x => x.id === id)!
  return lang === 'he' ? l.he : l.en
}
export const ingCategoryLabel = (c: IngredientCategory, lang: Lang) => CATEGORY_LABELS[c][lang]

export function timeAgo(ms: number, t: T): string {
  const d = Date.now() - ms
  const min = Math.round(d / 60000)
  if (min < 1) return t('just_now')
  if (min < 60) return t('minutes_ago', { n: min })
  const h = Math.round(min / 60)
  if (h < 24) return t('hours_ago', { n: h })
  const days = Math.round(h / 24)
  return days === 1 ? t('yesterday') : t('days_ago', { n: days })
}

/** Food name in the current language; typed-in foods keep their own name. */
export function foodName(key: string, home: Home | null, lang: Lang, meal?: Meal): string {
  const own = INGREDIENT_MAP[key] ? undefined : home?.shopping?.[key]?.name
  return own ?? ingredientLabel(key, meal, home, lang).name
}

export function reasonText(r: Reason, meal: Meal, home: Home | null, lang: Lang, t: T): string {
  const names = (keys: string[]) => keys.slice(0, 3).map(k => foodName(k, home, lang, meal)).join(', ')
  switch (r.id) {
    case 'soon': return t('r_soon', { list: names(r.keys) })
    case 'missing': return t('r_missing', { list: names(r.keys) })
    case 'check': return t('r_check', { list: names(r.keys) })
    case 'ago': return t('r_ago', { n: r.days })
    case 'quick': return t('r_quick', { n: r.minutes })
    default: return t(`r_${r.id}`)
  }
}

export function dayLabel(d: Date, lang: Lang, t: T): string {
  const today = new Date()
  if (dayKey(d) === dayKey(today)) return t('today')
  if (dayKey(d) === dayKey(new Date(today.getFullYear(), today.getMonth(), today.getDate() + 1, 12))) return t('tomorrow')
  return d.toLocaleDateString(lang === 'he' ? 'he-IL' : 'en-GB', { weekday: 'long' })
}
