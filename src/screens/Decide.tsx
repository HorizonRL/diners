import { AnimatePresence } from 'motion/react'
import { Dices, Search, SlidersHorizontal, Sparkles, Wrench } from 'lucide-react'
import { useMemo, useState } from 'react'
import { MealCard } from '../components/MealCard'
import { MealDetail } from '../components/MealDetail'
import { MealEditor } from '../components/MealEditor'
import { Surprise } from '../components/Surprise'
import { Button, Chip, Empty, Field, Segmented, Sheet, cx, inputClass } from '../components/ui'
import { MEAL_CATEGORIES, MEAL_TIME_LABELS } from '../data/meals'
import { DEFAULT_FILTERS, MOODS, mealTimeNow, runFilters, type Availability, type Filters, type Mood } from '../lib/filters'
import { usePersistent } from '../lib/usePersistent'
import { firstName } from '../lib/backend'
import { useApp } from '../state/AppContext'
import type { Meal, MealTime } from '../types'
import type { Tab } from '../App'
import { useI18n } from '../i18n'
import { mealCategory, mealTimeLabel, moodLabel } from '../i18n/l10n'

const CAL_OPTIONS = [null, 300, 500, 700] as const
const TIME_OPTIONS = [null, 10, 20, 30, 45] as const

export function Decide({ go }: { go: (t: Tab) => void }) {
  const app = useApp()
  const { t, lang, arrow } = useI18n()
  const pantryCount = Object.keys(app.home?.pantry ?? {}).length
  const [f, setF] = usePersistent<Filters>('diners-filters', () => ({
    ...DEFAULT_FILTERS,
    mealTime: mealTimeNow(),
    availability: pantryCount >= 4 ? 'almost' : 'all',
  }))
  const [open, setOpen] = useState<Meal | null>(null)
  const [editing, setEditing] = useState<Meal | null>(null)
  const [surprise, setSurprise] = useState(false)
  const [moreFilters, setMoreFilters] = useState(false)

  const result = useMemo(() => runFilters(app.meals, f, app.home, app.profile, lang), [app.meals, f, app.home, app.profile, lang])
  const patch = (p: Partial<Filters>) => setF(prev => ({ ...prev, ...p }))
  const toggleMood = (m: Mood) => patch({ moods: f.moods.includes(m) ? f.moods.filter(x => x !== m) : [...f.moods, m] })
  const extraCount = f.categories.length + (f.maxCalories ? 1 : 0) + (f.maxMinutes ? 1 : 0) + (f.respectAppliances ? 0 : 1)

  const hour = new Date().getHours()
  const greeting = hour < 5 ? t('greet_night') : hour < 12 ? t('greet_morning') : hour < 17 ? t('greet_afternoon') : t('greet_evening')
  const name = app.user ? firstName(app.user.name) : ''

  return (
    <div className="space-y-6">
      <header>
        <p className="text-sm font-semibold text-ink-500 dark:text-ink-400">{greeting}{name && `, ${name}`} 👋</p>
        <h1 className="mt-0.5 text-3xl font-extrabold tracking-tight md:text-4xl">{t('decide_title')}</h1>
      </header>

      {/* Hero */}
      <section className="relative overflow-hidden rounded-[2rem] bg-ink-900 p-5 text-white md:p-7 dark:bg-ink-850 dark:ring-1 dark:ring-white/8">
        <div className="pointer-events-none absolute -end-16 -top-24 size-72 rounded-full bg-brand-500/40 blur-3xl" />
        <div className="pointer-events-none absolute -start-10 -bottom-28 size-64 rounded-full bg-amber-400/20 blur-3xl" />
        <div className="relative">
          <div className="no-scrollbar -mx-5 flex gap-2 overflow-x-auto px-5 md:mx-0 md:px-0">
            {(['any', 'breakfast', 'lunch', 'dinner', 'snack'] as const).map(x => (
              <button
                key={x}
                onClick={() => patch({ mealTime: x })}
                className={cx(
                  'h-10 shrink-0 rounded-full px-4 text-sm font-semibold transition active:scale-95',
                  f.mealTime === x ? 'bg-white text-ink-900' : 'bg-white/10 text-white/80 hover:bg-white/15',
                )}
              >
                {x === 'any' ? t('anytime') : `${MEAL_TIME_LABELS[x as MealTime].emoji} ${mealTimeLabel(x as MealTime, lang)}`}
              </button>
            ))}
          </div>
          <div className="mt-6 flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
            <div>
              <p className="text-4xl font-extrabold tracking-tight md:text-5xl">
                {result.shown.length} <span className="text-white/50">{result.shown.length === 1 ? t('ideas_one') : t('ideas_many')}</span>
              </p>
              <p className="mt-1 text-sm text-white/60">
                {t('ideas_summary', { ready: result.ready.length, almost: result.almost.length - result.ready.length })}
              </p>
            </div>
            <button
              onClick={() => setSurprise(true)}
              className="group flex h-16 items-center justify-center gap-3 rounded-2xl bg-brand-500 px-7 text-lg font-bold shadow-[0_10px_40px_-10px_rgb(255_90_31/0.9)] transition hover:bg-brand-400 active:scale-[0.97]"
            >
              <Dices className="size-6 transition group-hover:rotate-[24deg]" />
              {t('surprise_me')}
            </button>
          </div>
        </div>
      </section>

      {pantryCount < 3 && (
        <button onClick={() => go('kitchen')} className="card flex w-full items-center gap-4 p-4 text-start transition hover:shadow-lift">
          <span className="flex size-12 shrink-0 items-center justify-center rounded-2xl bg-brand-50 text-2xl dark:bg-brand-500/15">🧊</span>
          <span className="flex-1">
            <span className="block font-bold">{t('stock_title')}</span>
            <span className="block text-sm text-ink-500 dark:text-ink-400">{t('stock_body')}</span>
          </span>
          <span className="text-sm font-bold text-brand-500">{t('stock_cta')} {arrow}</span>
        </button>
      )}

      {/* Moods */}
      <section>
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-extrabold tracking-wide uppercase">{t('mood_title')}</h2>
          {(f.moods.length > 0 || extraCount > 0) && (
            <button className="text-sm font-semibold text-brand-500" onClick={() => setF(p => ({ ...DEFAULT_FILTERS, mealTime: p.mealTime, availability: p.availability }))}>
              {t('clear')}
            </button>
          )}
        </div>
        <div className="no-scrollbar -mx-4 mt-3 flex gap-2 overflow-x-auto px-4 pb-1 md:mx-0 md:flex-wrap md:px-0">
          <Chip active={moreFilters || extraCount > 0} onClick={() => setMoreFilters(true)}>
            <SlidersHorizontal className="size-4" /> {t('filters')}{extraCount > 0 && ` · ${extraCount}`}
          </Chip>
          {MOODS.map(m => (
            <Chip key={m.id} active={f.moods.includes(m.id)} onClick={() => toggleMood(m.id)}>
              <span>{m.emoji}</span> {moodLabel(m.id, lang)}
            </Chip>
          ))}
        </div>
      </section>

      {/* Results */}
      <section>
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <Segmented<Availability>
            value={f.availability}
            onChange={v => patch({ availability: v })}
            options={[
              { value: 'ready', label: <>{t('ready_now')} <Count n={result.ready.length} /></> },
              { value: 'almost', label: <>{t('almost')} <Count n={result.almost.length} /></> },
              { value: 'all', label: <>{t('all')} <Count n={result.all.length} /></> },
            ]}
          />
          <div className="relative sm:w-64">
            <Search className="pointer-events-none absolute start-3.5 top-1/2 size-4 -translate-y-1/2 text-ink-400" />
            <input value={f.search} onChange={e => patch({ search: e.target.value })} placeholder={t('search_meals')} className={cx(inputClass, 'h-11 ps-10 text-sm')} />
          </div>
        </div>

        {result.blockedByAppliances > 0 && f.respectAppliances && (
          <p className="mt-3 flex items-center gap-2 text-xs text-ink-400">
            <Wrench className="size-3.5" />
            {t('hidden_by_appliances', { n: result.blockedByAppliances })}
            <button className="font-semibold text-brand-500" onClick={() => go('kitchen')}>{t('edit_appliances')}</button>
          </p>
        )}

        {result.shown.length === 0 ? (
          <Empty
            emoji={f.availability === 'ready' ? '🧺' : '🔍'}
            title={f.availability === 'ready' ? t('nothing_ready_title') : t('no_matches')}
            action={
              <div className="flex flex-wrap justify-center gap-2">
                {f.availability !== 'all' && <Button onClick={() => patch({ availability: 'all' })}>{t('show_everything')}</Button>}
                <Button variant="primary" onClick={() => go('kitchen')}><Sparkles className="size-4" /> {t('update_kitchen')}</Button>
              </div>
            }
          >
            {f.availability === 'ready' ? t('nothing_ready_body') : t('try_remove_filter')}
          </Empty>
        ) : (
          <div className="mt-4 grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-3 xl:grid-cols-4">
            <AnimatePresence mode="popLayout">
              {result.shown.map(ev => <MealCard key={ev.meal.id} ev={ev} onOpen={() => setOpen(ev.meal)} />)}
            </AnimatePresence>
          </div>
        )}
      </section>

      <Surprise open={surprise} pool={result.shown.length ? result.shown : result.all} onClose={() => setSurprise(false)} onOpenMeal={setOpen} />
      <MealDetail meal={open} onClose={() => setOpen(null)} onEdit={setEditing} />
      <MealEditor open={!!editing} meal={editing} onClose={() => setEditing(null)} />

      <Sheet open={moreFilters} onClose={() => setMoreFilters(false)} title={t('filters')}
        footer={
          <div className="flex gap-2">
            <Button variant="ghost" onClick={() => patch({ categories: [], maxCalories: null, maxMinutes: null, respectAppliances: true })}>{t('reset')}</Button>
            <Button variant="primary" className="flex-1" onClick={() => setMoreFilters(false)}>{t('show_n_ideas', { n: result.shown.length })}</Button>
          </div>
        }
      >
        <div className="space-y-6 pt-2">
          <Field label={t('f_calories')}>
            <Segmented
              className="w-full"
              value={String(f.maxCalories)}
              onChange={v => patch({ maxCalories: v === 'null' ? null : Number(v) })}
              options={CAL_OPTIONS.map(c => ({ value: String(c), label: c ? `< ${c}` : t('f_any') }))}
            />
          </Field>
          <Field label={t('f_time')}>
            <Segmented
              className="w-full"
              value={String(f.maxMinutes)}
              onChange={v => patch({ maxMinutes: v === 'null' ? null : Number(v) })}
              options={TIME_OPTIONS.map(c => ({ value: String(c), label: c ? `≤ ${c}` : t('f_any') }))}
            />
          </Field>
          <Field label={t('f_category')}>
            <div className="flex flex-wrap gap-2">
              {MEAL_CATEGORIES.map(c => (
                <Chip key={c} size="sm" active={f.categories.includes(c)} onClick={() => patch({ categories: f.categories.includes(c) ? f.categories.filter(x => x !== c) : [...f.categories, c] })}>
                  {mealCategory(c, lang)}
                </Chip>
              ))}
            </div>
          </Field>
          <label className="flex cursor-pointer items-center justify-between gap-4 rounded-2xl bg-white p-4 shadow-soft dark:bg-white/5">
            <span>
              <span className="block font-semibold">{t('f_my_appliances')}</span>
              <span className="block text-sm text-ink-500 dark:text-ink-400">{t('f_my_appliances_hint')}</span>
            </span>
            <Toggle checked={f.respectAppliances} onChange={v => patch({ respectAppliances: v })} />
          </label>
        </div>
      </Sheet>
    </div>
  )
}

function Count({ n }: { n: number }) {
  return <span className="ms-1 text-xs font-bold opacity-50">{n}</span>
}

export function Toggle({ checked, onChange }: { checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={() => onChange(!checked)}
      className={cx('relative h-7 w-12 shrink-0 rounded-full transition', checked ? 'bg-brand-500' : 'bg-ink-200 dark:bg-white/15')}
    >
      <span className={cx('absolute top-0.5 size-6 rounded-full bg-white shadow transition-all', checked ? 'start-5.5' : 'start-0.5')} />
    </button>
  )
}
