import { Search } from 'lucide-react'
import { useMemo, useState } from 'react'
import { useI18n } from '../i18n'
import { mealName, reasonText } from '../i18n/l10n'
import { DEFAULT_FILTERS, runFilters } from '../lib/filters'
import { rankContext } from '../lib/rank'
import { useApp } from '../state/AppContext'
import { Sheet, cx, inputClass } from './ui'

/** Choose a meal for a planned day: best suggestions first, or search everything. */
export function MealPicker({ day, onClose, onPick }: { day: Date | null; onClose: () => void; onPick: (mealId: string) => void }) {
  const app = useApp()
  const { t, lang } = useI18n()
  const [q, setQ] = useState('')
  const list = useMemo(() => {
    if (!day) return []
    const ctx = rankContext(app.home, { now: day.getTime(), mealTime: q ? 'any' : 'dinner' })
    return runFilters(app.meals, { ...DEFAULT_FILTERS, mealTime: q ? 'any' : 'dinner', availability: 'all', search: q }, app.home, app.profile, lang, ctx).all.filter(e => !e.meal.leftoverOf)
  }, [day, q, app.home, app.meals, app.profile, lang])
  const close = () => { setQ(''); onClose() }

  return (
    <Sheet open={!!day} onClose={close} title={t('week_choose')}>
      <div className="relative">
        <Search className="pointer-events-none absolute start-4 top-1/2 size-4 -translate-y-1/2 text-ink-400" />
        <input value={q} onChange={e => setQ(e.target.value)} placeholder={t('search_meals')} aria-label={t('search_meals')} className={cx(inputClass, 'ps-11')} />
      </div>
      {list.length === 0 && <p className="py-10 text-center text-sm text-ink-400">{t('nothing_found')}</p>}
      <ul className="mt-3">
        {list.map(e => {
          const reason = e.reasons.find(r => r.id !== 'planned')
          return (
            <li key={e.meal.id}>
              <button onClick={() => { onPick(e.meal.id); close() }} className="-mx-2 flex w-[calc(100%+1rem)] items-center gap-3 rounded-2xl p-2 text-start transition hover:bg-ink-100 dark:hover:bg-white/6">
                <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-white text-2xl shadow-soft dark:bg-white/8">{e.meal.emoji}</span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-semibold">{mealName(e.meal, lang)}</span>
                  {reason && <span className="block truncate text-xs text-ink-500 dark:text-ink-400">{reasonText(reason, e.meal, app.home, lang, t)}</span>}
                </span>
                <span className="text-xs font-semibold text-ink-400">{t('minutes', { n: e.meal.minutes })}</span>
              </button>
            </li>
          )
        })}
      </ul>
    </Sheet>
  )
}
