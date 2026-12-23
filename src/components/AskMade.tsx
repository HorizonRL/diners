import { useState } from 'react'
import { useI18n } from '../i18n'
import { mealName } from '../i18n/l10n'
import { dayKey } from '../lib/dates'
import { useApp } from '../state/AppContext'
import type { Home, Meal } from '../types'
import { CookedSheet } from './CookedSheet'
import { STARTED_KEY, type Started } from './MealDetail'
import { Button } from './ui'

const DISMISSED = 'diners-ask-dismissed'
const HOUR = 3_600_000
const read = <T,>(key: string): T | null => { try { return JSON.parse(localStorage.getItem(key) ?? 'null') } catch { return null } }

/** A meal that was started, or planned for yesterday, and never logged. */
function unlogged(home: Home, now: number): { mealId: string; at: number } | null {
  const logged = (mealId: string, since: number) => Object.values(home.history ?? {}).some(h => h.mealId === mealId && h.at >= since)
  const s = read<Started>(STARTED_KEY)
  if (s && s.homeId === home.id && now - s.at > 1.25 * HOUR && now - s.at < 36 * HOUR && !logged(s.mealId, s.at)) return s
  const d = new Date(now)
  const at = new Date(d.getFullYear(), d.getMonth(), d.getDate() - 1, 19).getTime()
  const planned = home.plan?.[dayKey(at)]?.mealId
  return planned && !logged(planned, at - 19 * HOUR) ? { mealId: planned, at } : null
}

export function AskMade({ now }: { now: number }) {
  const app = useApp()
  const { t, lang } = useI18n()
  const [, refresh] = useState(0)
  const [logging, setLogging] = useState<{ meal: Meal; at: number } | null>(null)
  if (!app.home) return null
  const ask = unlogged(app.home, now)
  const id = ask && `${app.home.id}|${ask.mealId}|${ask.at}`
  const meal = ask && app.meals.find(m => m.id === ask.mealId)
  const show = ask && meal && read<string>(DISMISSED) !== id

  return (
    <>
      {show && (
        <section className="card flex items-center gap-3 p-3 ps-4">
          <span className="text-2xl">{meal.emoji}</span>
          <p className="min-w-0 flex-1 text-sm leading-snug font-bold">{t('ask_made', { name: mealName(meal, lang) })}</p>
          <div className="flex shrink-0 gap-1.5">
            <Button size="sm" variant="dark" onClick={() => setLogging({ meal, at: ask.at })}>{t('yes')}</Button>
            <Button size="sm" onClick={() => { localStorage.setItem(DISMISSED, JSON.stringify(id)); refresh(n => n + 1) }}>{t('no')}</Button>
          </div>
        </section>
      )}
      <CookedSheet
        meal={logging?.meal ?? null} at={logging?.at} servings={read<number>('diners-servings') ?? Math.max(2, app.home.memberIds.length)}
        onClose={() => setLogging(null)} onDone={() => setLogging(null)}
      />
    </>
  )
}
