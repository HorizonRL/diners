import { APPLIANCE_MAP } from '../data/appliances'
import { CATEGORY_LABELS, LOCATIONS } from '../data/ingredients'
import { MEALS_HE } from '../data/meals.he'
import { MEAL_CATEGORY_HE, MEAL_TIME_LABELS, TAG_LABELS } from '../data/meals'
import { MOODS, type Mood } from '../lib/filters'
import type { IngredientCategory, Meal, MealTag, MealTime, StorageLocation } from '../types'
import type { Lang, T } from '.'

/** Localized names for the built-in data. Custom meals keep the name their author typed. */
export const mealName = (m: Meal, lang: Lang) => (lang === 'he' && !m.custom && MEALS_HE[m.id]?.[0]) || m.name

export function mealSteps(m: Meal, lang: Lang): string[] {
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
