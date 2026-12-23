import { AnimatePresence } from 'motion/react'
import { Search, SlidersHorizontal, Sparkles, Wrench, X } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { AskMade } from '../components/AskMade'
import { DietEditor } from '../components/DietEditor'
import { FreshnessCard } from '../components/FreshnessCard'
import { KitchenSetup } from '../components/KitchenSetup'
import { MealCard } from '../components/MealCard'
import { MealDetail } from '../components/MealDetail'
import { MealEditor } from '../components/MealEditor'
import { PickCard } from '../components/PickCard'
import { PollCard } from '../components/PollCard'
import { Surprise } from '../components/Surprise'
import { useToast } from '../components/Toast'
import { Button, Chip, Empty, Field, Segmented, Sheet, cx, inputClass } from '../components/ui'
import { MEAL_CATEGORIES } from '../data/meals'
import { DEFAULT_FILTERS, MOODS, mealTimeNow, runFilters, type Availability, type Filters, type Mood } from '../lib/filters'
import { hasDiet } from '../lib/diet'
import { dayKey } from '../lib/dates'
import { rankContext } from '../lib/rank'
import { useNow } from '../lib/useNow'
import { usePersistent } from '../lib/usePersistent'
import { firstName } from '../lib/backend'
import { useApp } from '../state/AppContext'
import type { Meal } from '../types'
import type { Tab } from '../App'
import { useI18n } from '../i18n'
import { foodName, mealCategory, mealName, mealTimeLabel, moodLabel } from '../i18n/l10n'

const CAL_OPTIONS = [null, 300, 500, 700] as const
const TIME_OPTIONS = [null, 10, 20, 30, 45] as const

export function Decide({ go }: { go: (t: Tab) => void }) {
  const app = useApp()
  const toast = useToast()
  const { t, lang, arrow } = useI18n()
  const pantryCount = Object.keys(app.home?.pantry ?? {}).length
  const now = useNow()
  const day = dayKey(now)
  const slot = `${day} ${mealTimeNow(new Date(now))}`
  const [f, setF] = usePersistent<Filters & { slot?: string }>('diners-filters', () => ({
    ...DEFAULT_FILTERS,
    mealTime: mealTimeNow(),
    availability: pantryCount >= 4 ? 'almost' : 'all',
    slot,
  }))
  // Follow the clock: a choice made at breakfast shouldn't still be on at dinner.
  useEffect(() => {
    if (f.slot !== slot) setF(p => ({ ...p, slot, mealTime: mealTimeNow(new Date(now)) }))
  }, [f.slot, slot, now, setF])
  // "Something else" is a no for today only, and only on this device.
  const [passed, setPassed] = usePersistent<{ day: string; ids: string[] }>('diners-passed', { day, ids: [] }, localStorage)
  const passedToday = useMemo(() => (passed.day === day ? passed.ids : []), [passed, day])
  const [awayRaw, setAway] = usePersistent<{ day: string; ids: string[] }>('diners-away', { day, ids: [] }, localStorage)
  const away = useMemo(() => (awayRaw.day === day ? awayRaw.ids : []), [awayRaw, day])
  const members = app.home?.memberIds ?? []
  // Only worth asking who's eating when it can change the answer.
  const askWho = members.length > 1 && members.some(id => hasDiet(app.home?.diets?.[id]))
  const [dietOpen, setDietOpen] = useState(false)
  const pass = (m: Meal) => {
    setPassed({ day, ids: [...passedToday, m.id] })
    if (m.leftoverOf) return
    if (app.passOn(m.id) === 4) toast.info(t('skip_often', { name: mealName(m, lang) }), { label: t('stop_suggesting'), run: () => app.setBanned(m.id, true) })
  }
  const [setup, setSetup] = useState(false)
  const [open, setOpen] = useState<Meal | null>(null)
  const [editing, setEditing] = useState<Meal | null>(null)
  const [surprise, setSurprise] = useState(false)
  const [moreFilters, setMoreFilters] = useState(false)

  const result = useMemo(
    () => runFilters(app.meals, f, app.home, app.profile, lang, rankContext(app.home, { now, mealTime: f.mealTime, passed: passedToday, away, passes: app.profile?.passes })),
    [app.meals, f, app.home, app.profile, lang, now, passedToday, away],
  )
  const ideas = result.shown.length ? result.shown : result.all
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

      {pantryCount < 5 && (
        <button onClick={() => setSetup(true)} className="card flex w-full items-center gap-4 p-4 text-start transition hover:shadow-lift">
          <span className="flex size-12 shrink-0 items-center justify-center rounded-2xl bg-brand-50 text-2xl dark:bg-brand-500/15">🧊</span>
          <span className="flex-1">
            <span className="block font-bold">{t('stock_title')}</span>
            <span className="block text-sm text-ink-500 dark:text-ink-400">{t('stock_body')}</span>
          </span>
          <span className="text-sm font-bold whitespace-nowrap text-brand-500">{t('stock_cta')} {arrow}</span>
        </button>
      )}

      <AskMade now={now} />

      {askWho && (
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-sm font-semibold text-ink-500 dark:text-ink-400">{t('eating')}</span>
          {members.map(id => (
            <Chip key={id} size="sm" active={!away.includes(id)} onClick={() => setAway({ day, ids: away.includes(id) ? away.filter(x => x !== id) : [...away, id] })}>
              {firstName(app.home!.members[id]?.name ?? '?')}
            </Chip>
          ))}
        </div>
      )}

      {/* What you're in the mood for: changes the pick right below */}
      <div role="group" aria-label={t('mood_title')} className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4 pb-1 md:mx-0 md:flex-wrap md:px-0">
        {(f.moods.length > 0 || extraCount > 0 || f.uses) && (
          <Chip onClick={() => setF(p => ({ ...DEFAULT_FILTERS, slot: p.slot, mealTime: p.mealTime, availability: p.availability }))}>
            <X className="size-4" /> {t('clear')}
          </Chip>
        )}
        <Chip active={moreFilters || extraCount > 0} onClick={() => setMoreFilters(true)}>
          <SlidersHorizontal className="size-4" /> {t('filters')}{extraCount > 0 && ` · ${extraCount}`}
        </Chip>
        {[...MOODS].sort((a, b) => Number(f.moods.includes(b.id)) - Number(f.moods.includes(a.id))).map(m => (
          <Chip key={m.id} active={f.moods.includes(m.id)} onClick={() => toggleMood(m.id)}>
            <span>{m.emoji}</span> {moodLabel(m.id, lang)}
          </Chip>
        ))}
      </div>

      <PickCard
        list={ideas}
        onOpen={setOpen}
        onPass={pass}
        onDice={() => setSurprise(true)}
      >
        <div className="no-scrollbar -mx-5 flex gap-1.5 overflow-x-auto px-5 md:mx-0 md:px-0">
          {(['breakfast', 'lunch', 'dinner', 'snack', 'any'] as const).map(x => (
            <button
              key={x}
              aria-pressed={f.mealTime === x}
              onClick={() => patch({ mealTime: x })}
              className={cx(
                'h-10 shrink-0 rounded-full px-3.5 text-sm font-semibold transition active:scale-95',
                f.mealTime === x ? 'bg-white text-ink-900' : 'bg-white/10 text-white/80 hover:bg-white/15',
              )}
            >
              {x === 'any' ? t('anytime') : mealTimeLabel(x, lang)}
            </button>
          ))}
        </div>
      </PickCard>

      {app.profile && !app.profile.diet && pantryCount >= 5 && (
        <section className="card flex flex-wrap items-center gap-3 p-4 md:p-5">
          <span className="text-3xl">🥗</span>
          <div className="min-w-40 flex-1">
            <p className="font-bold">{t('diet_nudge')}</p>
            <p className="text-sm text-ink-500 dark:text-ink-400">{t('diet_nudge_body')}</p>
          </div>
          <div className="flex gap-2">
            <Button size="sm" variant="dark" onClick={() => setDietOpen(true)}>{t('diet_nudge_yes')}</Button>
            <Button size="sm" onClick={() => app.setDiet({})}>{t('diet_nudge_no')}</Button>
          </div>
        </section>
      )}

      <PollCard list={ideas} now={now} onOpen={setOpen} />

      <FreshnessCard now={now} uses={f.uses} onUses={key => patch({ uses: key })} />

      {/* Results */}
      <section>
        <div className="mb-3 flex flex-wrap items-center gap-2">
          <h2 className="text-xl font-extrabold tracking-tight">{t('all_ideas')}</h2>
          {f.uses && (
            <button onClick={() => patch({ uses: null })} className="inline-flex h-9 items-center gap-1.5 rounded-full bg-amber-100 px-3 text-sm font-semibold text-amber-900 dark:bg-amber-500/15 dark:text-amber-200">
              {t('soon_filter', { name: foodName(f.uses, app.home, lang) })} <X className="size-4" />
            </button>
          )}
        </div>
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
                <Button variant="primary" onClick={() => (pantryCount < 5 ? setSetup(true) : go('kitchen'))}><Sparkles className="size-4" /> {t('update_kitchen')}</Button>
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

      <Surprise open={surprise} pool={ideas} onClose={() => setSurprise(false)} onOpenMeal={setOpen} />
      <MealDetail meal={open} onClose={() => setOpen(null)} onEdit={setEditing} />
      <Sheet open={dietOpen} onClose={() => setDietOpen(false)} title={t('diet_title')} footer={<Button variant="primary" className="w-full" onClick={() => { if (!app.profile?.diet) app.setDiet({}); setDietOpen(false) }}>{t('done')}</Button>}><DietEditor /></Sheet>
      <KitchenSetup open={setup} onClose={() => setSetup(false)} />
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
