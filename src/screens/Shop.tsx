import { CalendarPlus, Check, Copy, Plus, RefreshCw, ShoppingBasket, Sparkles, X } from 'lucide-react'
import { useMemo, useState, type FormEvent } from 'react'
import { MealDetail } from '../components/MealDetail'
import { MealEditor } from '../components/MealEditor'
import { MealPicker } from '../components/MealPicker'
import { useToast } from '../components/Toast'
import { Button, Empty, IconButton, Segmented, cx, inputClass } from '../components/ui'
import { CATEGORY_LABELS, INGREDIENT_MAP, findIngredient, searchIngredients, slugify } from '../data/ingredients'
import { useI18n } from '../i18n'
import { dayLabel, foodName, mealName, timeAgo } from '../i18n/l10n'
import { dayKey, nextDays } from '../lib/dates'
import { fillPlan, planMissing, unlocks } from '../lib/planning'
import { useNow } from '../lib/useNow'
import { usePersistent } from '../lib/usePersistent'
import { foodInfo, useApp } from '../state/AppContext'
import type { Meal, ShoppingItem } from '../types'

type View = 'list' | 'week'

export function Shop() {
  const app = useApp()
  const { t } = useI18n()
  const [view, setView] = usePersistent<View>('diners-shop-view', 'list')
  const [open, setOpen] = useState<Meal | null>(null)
  const [editing, setEditing] = useState<Meal | null>(null)
  const count = Object.values(app.home?.shopping ?? {}).filter(i => !i.done).length

  return (
    <div className="space-y-6">
      <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-sm font-semibold text-ink-500 dark:text-ink-400">{app.home?.emoji} {app.home?.name}</p>
          <h1 className="mt-0.5 text-3xl font-extrabold tracking-tight md:text-4xl">{t('shop_title')}</h1>
        </div>
        <Segmented<View>
          value={view} onChange={setView}
          options={[
            { value: 'list', label: <>{t('shop_list')} {count > 0 && <span className="ms-1 text-xs opacity-50">{count}</span>}</> },
            { value: 'week', label: t('shop_week') },
          ]}
        />
      </header>
      {view === 'list' ? <List onOpen={setOpen} /> : <Week onOpen={setOpen} />}
      <MealDetail meal={open} onClose={() => setOpen(null)} onEdit={setEditing} />
      <MealEditor open={!!editing} meal={editing} onClose={() => setEditing(null)} />
    </div>
  )
}

const CATS = Object.keys(CATEGORY_LABELS)
const aisle = (i: ShoppingItem) => { const n = CATS.indexOf(INGREDIENT_MAP[i.key]?.category ?? 'other'); return n < 0 ? CATS.length : n }

function List({ onOpen }: { onOpen: (m: Meal) => void }) {
  const app = useApp()
  const toast = useToast()
  const { t, lang } = useI18n()
  const [q, setQ] = useState('')
  const items = Object.values(app.home?.shopping ?? {}).sort((a, b) => Number(!!a.done) - Number(!!b.done) || aisle(a) - aisle(b) || a.addedAt - b.addedAt)
  const done = items.filter(i => i.done).length
  const buy = useMemo(() => unlocks(app.meals, app.home, app.profile), [app.meals, app.home, app.profile])
  const suggestions = searchIngredients(q, 6).filter(i => !app.home?.shopping?.[i.key])

  const addKey = (key: string) => { app.addShopping([foodInfo(key, app.home)]); setQ('') }
  const submit = (e: FormEvent) => {
    e.preventDefault()
    const text = q.trim()
    const found = findIngredient(text)
    if (found) addKey(found.key)
    else if (slugify(text)) { app.addShopping([{ key: slugify(text), name: text, emoji: '🛒' }]); setQ('') }
  }
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(items.filter(i => !i.done).map(i => foodName(i.key, app.home, lang)).join('\n'))
      toast.success(t('copied', { what: t('shop_the_list') }))
    } catch { toast.error(t('copy_failed')) }
  }

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
      <div>
        <form onSubmit={submit} className="relative">
          <Plus className="pointer-events-none absolute start-4 top-1/2 size-5 -translate-y-1/2 text-ink-400" />
          <input value={q} onChange={e => setQ(e.target.value)} placeholder={t('shop_add_ph')} aria-label={t('shop_add_ph')} enterKeyHint="done" className={cx(inputClass, 'h-14 ps-12 text-base')} />
        </form>
        {q.trim() && suggestions.length > 0 && (
          <div className="mt-2 flex flex-wrap gap-2">
            {suggestions.map(i => (
              <button key={i.key} onClick={() => addKey(i.key)} className="inline-flex h-10 items-center gap-1.5 rounded-full border border-ink-200 px-3 text-sm font-semibold transition hover:bg-ink-100 dark:border-white/10 dark:hover:bg-white/8">
                {i.emoji} {lang === 'he' ? i.he : i.name}
              </button>
            ))}
          </div>
        )}

        {items.length === 0 ? (
          <Empty emoji="🛒" title={t('shop_empty_title')}>{t('shop_empty_body')}</Empty>
        ) : (
          <>
            <ul className="card mt-4 divide-y divide-ink-100 overflow-hidden dark:divide-white/6">
              {items.map(i => {
                const meal = i.mealId ? app.meals.find(m => m.id === i.mealId) : undefined
                const name = foodName(i.key, app.home, lang)
                return (
                  <li key={i.key} className="flex items-center">
                    <button role="checkbox" aria-checked={!!i.done} onClick={() => app.setShoppingDone(i.key, !i.done)} className="flex min-h-14 min-w-0 flex-1 items-center gap-3 ps-4 text-start">
                      <span className={cx('flex size-6 shrink-0 items-center justify-center rounded-lg border-2 transition', i.done ? 'border-emerald-500 bg-emerald-500 text-white' : 'border-ink-300 dark:border-white/25')}>
                        {i.done && <Check className="size-4" strokeWidth={3} />}
                      </span>
                      <span className="text-xl">{i.emoji}</span>
                      <span className={cx('min-w-0 flex-1', i.done && 'opacity-45')}>
                        <span className={cx('block truncate font-semibold', i.done && 'line-through')}>{name}</span>
                        {meal && <span className="block truncate text-xs text-ink-500 dark:text-ink-400">{t('shop_for', { name: mealName(meal, lang) })}</span>}
                      </span>
                    </button>
                    <IconButton label={t('remove_item', { name })} onClick={() => app.removeShopping([i.key])} className="me-2"><X className="size-4" /></IconButton>
                  </li>
                )
              })}
            </ul>
            <div className="mt-4 flex flex-wrap gap-2">
              {done > 0 && (
                <Button variant="primary" onClick={() => { app.putAwayShopping(); toast.success(t('shop_put_done', { n: done })) }}>
                  <Check className="size-4" /> {t('shop_put_away', { n: done })}
                </Button>
              )}
              {done < items.length && <Button onClick={copy}><Copy className="size-4" /> {t('shop_copy')}</Button>}
            </div>
            <p className="mt-3 max-w-prose text-xs text-ink-500 dark:text-ink-400">{t('shop_copy_hint')}</p>
          </>
        )}
      </div>

      {buy.length > 0 && (
        <aside className="card h-fit p-5">
          <h2 className="font-bold">{t('unlock_title')}</h2>
          <p className="text-sm text-ink-500 dark:text-ink-400">{t('unlock_body')}</p>
          <ul className="mt-3 space-y-3">
            {buy.map(u => {
              const food = foodInfo(u.key, app.home, u.meals[0])
              const name = foodName(u.key, app.home, lang, u.meals[0])
              return (
                <li key={u.key} className="flex items-center gap-3">
                  <span className="text-2xl">{food.emoji}</span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-bold">{name} <span className="font-medium text-ink-500 dark:text-ink-400">{u.meals.length === 1 ? t('unlock_one') : t('unlock_many', { n: u.meals.length })}</span></p>
                    <p className="truncate text-xs text-ink-500 dark:text-ink-400">
                      {u.meals.slice(0, 2).map((m, i) => <span key={m.id}>{i > 0 && ', '}<button onClick={() => onOpen(m)} className="hover:underline">{mealName(m, lang)}</button></span>)}
                    </p>
                  </div>
                  <IconButton label={t('add_missing_one', { name })} onClick={() => app.addShopping([food])} className="bg-ink-100 dark:bg-white/8"><Plus className="size-4" /></IconButton>
                </li>
              )
            })}
          </ul>
        </aside>
      )}
    </div>
  )
}

function Week({ onOpen }: { onOpen: (m: Meal) => void }) {
  const app = useApp()
  const toast = useToast()
  const { t, lang } = useI18n()
  const now = useNow()
  const [picking, setPicking] = useState<Date | null>(null)
  const today = dayKey(now)
  const [passed] = usePersistent<{ day: string; ids: string[] }>('diners-passed', { day: today, ids: [] }, localStorage)
  const days = useMemo(() => nextDays(7), [today])
  const byId = useMemo(() => new Map(app.meals.map(m => [m.id, m])), [app.meals])
  const planned = days.map(d => byId.get(app.home?.plan?.[dayKey(d)]?.mealId ?? ''))
  const n = planned.filter(Boolean).length
  const missing = useMemo(() => planMissing(app.meals, app.home, days), [app.meals, app.home, days])
  const toBuy = missing.filter(x => !app.home?.shopping?.[x.key])
  const recent = Object.entries(app.home?.history ?? {}).sort((a, b) => b[1].at - a[1].at).slice(0, 8)

  const addAll = () => {
    // One write per meal keeps "for <meal>" on each item.
    const byMeal = new Map<string, { meal: Meal; keys: string[] }>()
    for (const x of toBuy) byMeal.set(x.meal.id, { meal: x.meal, keys: [...(byMeal.get(x.meal.id)?.keys ?? []), x.key] })
    for (const { meal, keys } of byMeal.values()) app.addShopping(keys.map(k => foodInfo(k, app.home, meal)), meal.id)
    toast.success(t('added_to_list'))
  }

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
      <div>
        <ul className="card divide-y divide-ink-100 dark:divide-white/6">
          {days.map((d, i) => {
            const m = planned[i]
            return (
              <li key={dayKey(d)} className="flex min-h-16 items-center gap-3 px-4 py-2">
                <div className="w-18 shrink-0">
                  <p className={cx('text-sm font-bold first-letter:uppercase', i === 0 && 'text-brand-600 dark:text-brand-300')}>{dayLabel(d, lang, t)}</p>
                  <p className="text-xs text-ink-500 dark:text-ink-400"><span dir="ltr">{d.getDate()}.{d.getMonth() + 1}</span></p>
                </div>
                {m ? (
                  <>
                    <button onClick={() => onOpen(m)} className="flex min-w-0 flex-1 items-center gap-2.5 text-start">
                      <span className="text-2xl">{m.emoji}</span>
                      <span className="font-semibold">{mealName(m, lang)}</span>
                    </button>
                    <IconButton label={t('week_swap')} onClick={() => setPicking(d)}><RefreshCw className="size-4" /></IconButton>
                    <IconButton label={t('remove_item', { name: mealName(m, lang) })} onClick={() => app.setPlan({ [dayKey(d)]: null })} className="-ms-2 -me-2"><X className="size-4" /></IconButton>
                  </>
                ) : (
                  <>
                    <span className="flex-1 text-sm text-ink-400">{t('week_none')}</span>
                    <Button size="sm" onClick={() => setPicking(d)}><Plus className="size-4" /> {t('week_choose')}</Button>
                  </>
                )}
              </li>
            )
          })}
        </ul>
        <div className="mt-4 flex flex-wrap gap-2">
          {n < 7 && app.home && (
            <Button variant="primary" onClick={() => app.setPlan(fillPlan(app.meals, app.home!, app.profile, days, passed.day === today ? passed.ids : []))}>
              <Sparkles className="size-4" /> {n ? t('week_fill_rest') : t('week_fill')}
            </Button>
          )}
          {n > 0 && <Button variant="ghost" onClick={() => app.setPlan(Object.fromEntries(days.map(d => [dayKey(d), null])))}>{t('week_clear')}</Button>}
        </div>
      </div>

      <div className="space-y-6">
        {n > 0 && (
          <aside className="card p-5">
            <h2 className="flex items-center gap-2 font-bold"><ShoppingBasket className="size-4 text-brand-500" /> {missing.length ? t('week_need', { n: missing.length }) : t('week_need_none')}</h2>
            {missing.length > 0 && (
              <>
                <p className="mt-2 text-sm leading-relaxed text-ink-600 dark:text-ink-300">{missing.map(x => foodName(x.key, app.home, lang, x.meal)).join(', ')}</p>
                {toBuy.length > 0
                  ? <Button variant="dark" className="mt-4 w-full" onClick={addAll}>{t('week_add_missing')}</Button>
                  : <p className="mt-3 flex items-center gap-1.5 text-sm font-semibold text-emerald-600 dark:text-emerald-400"><Check className="size-4" /> {t('week_all_on_list')}</p>}
              </>
            )}
          </aside>
        )}
        {recent.length > 0 && (
          <aside className="card p-5">
            <h2 className="flex items-center gap-2 font-bold"><CalendarPlus className="size-4 text-brand-500" /> {t('week_recent')}</h2>
            <ul className="mt-2">
              {recent.map(([id, h]) => {
                const m = byId.get(h.mealId)
                const name = m ? mealName(m, lang) : h.name
                return (
                  <li key={id} className="flex items-center gap-2.5 py-1">
                    <span className="text-xl">{h.emoji}</span>
                    <button disabled={!m} onClick={() => m && onOpen(m)} className="min-w-0 flex-1 truncate text-start text-sm font-semibold">{name}</button>
                    <span className="text-xs text-ink-500 dark:text-ink-400">{timeAgo(h.at, t)}</span>
                    <IconButton label={t('remove_item', { name })} onClick={() => app.removeHistory(id)} className="-me-2 size-8"><X className="size-3.5" /></IconButton>
                  </li>
                )
              })}
            </ul>
          </aside>
        )}
      </div>
      <MealPicker day={picking} onClose={() => setPicking(null)} onPick={id => picking && app.setPlan({ [dayKey(picking)]: id })} />
    </div>
  )
}
