import { AnimatePresence, motion } from 'motion/react'
import { Check, ListChecks, Minus, Plus, Search, ShoppingCart, Trash2, X } from 'lucide-react'
import { useMemo, useRef, useState } from 'react'
import { KitchenSetup } from '../components/KitchenSetup'
import { useToast } from '../components/Toast'
import { Button, Chip, Empty, Segmented, Sheet, cx, inputClass } from '../components/ui'
import { APPLIANCES } from '../data/appliances'
import { INGREDIENTS, INGREDIENT_MAP, LOCATIONS, findIngredient, searchIngredients, slugify, type Ingredient } from '../data/ingredients'
import { useI18n } from '../i18n'
import { applianceName, ingCategoryLabel, locationLabel, timeAgo } from '../i18n/l10n'
import { LEFTOVER, leftoverName } from '../lib/filters'
import { formatQty, qtyStep, UNIT_LABELS } from '../lib/inventory'
import { freshness, shelfDays } from '../lib/freshness'
import { DAY, dayKey } from '../lib/dates'
import { usePersistent } from '../lib/usePersistent'
import { useSuperMarkit } from '../integrations/supermarkit/SuperMarkitProvider'
import { useApp } from '../state/AppContext'
import type { IngredientCategory, PantryItem, QtyUnit, StorageLocation } from '../types'

type View = 'food' | 'appliances'

/** Catalog items show in the current language; custom items keep the name they were given. */
export function pantryName(item: Pick<PantryItem, 'key' | 'name'>, lang: 'en' | 'he') {
  const c = INGREDIENT_MAP[item.key]
  if (item.key.startsWith(LEFTOVER)) return leftoverName(item.key, item.name, lang)
  return c ? (lang === 'he' ? c.he : c.name) : item.name
}

export function Kitchen() {
  const app = useApp()
  const { t } = useI18n()
  const sm = useSuperMarkit()
  const [view, setView] = usePersistent<View>('diners-kitchen-view', 'food')
  const pantryCount = Object.keys(app.home?.pantry ?? {}).length
  const applianceCount = Object.values(app.home?.appliances ?? {}).filter(Boolean).length

  return (
    <div className="space-y-6">
      <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-sm font-semibold text-ink-500 dark:text-ink-400">{app.home?.emoji} {app.home?.name}</p>
          <h1 className="mt-0.5 text-3xl font-extrabold tracking-tight md:text-4xl">{t('kitchen')}</h1>
        </div>
        <Segmented<View>
          value={view}
          onChange={setView}
          options={[
            { value: 'food', label: <>{t('food_bank')} <span className="ms-1 text-xs opacity-50">{pantryCount}</span></> },
            { value: 'appliances', label: <>{t('appliances')} <span className="ms-1 text-xs opacity-50">{applianceCount}</span></> },
          ]}
        />
      </header>
      {sm.pending.length > 0 && (
        <button onClick={sm.openImport} className="flex w-full items-center gap-3 rounded-3xl bg-emerald-600 p-4 text-start text-white shadow-lift transition active:scale-[0.99]">
          <span className="flex size-11 items-center justify-center rounded-2xl bg-white/15"><ShoppingCart className="size-5" /></span>
          <span className="flex-1 font-bold">{t('import_pending', { n: sm.pending.length })}</span>
          <span className="rounded-xl bg-white px-3 py-1.5 text-sm font-bold text-emerald-700">{t('review')}</span>
        </button>
      )}
      {view === 'food' ? <FoodBank /> : <Appliances />}
    </div>
  )
}

function FoodBank() {
  const app = useApp()
  const { t, lang } = useI18n()
  const pantry = app.home?.pantry ?? {}
  const [q, setQ] = useState('')
  const [loc, setLoc] = usePersistent<StorageLocation | 'all'>('diners-kitchen-loc', 'all')
  const [quickCat, setQuickCat] = useState<IngredientCategory | 'common'>('common')
  const [editing, setEditing] = useState<string | null>(null)
  const [setup, setSetup] = useState(false)
  const inputRef = useRef<HTMLInputElement>(null)

  const suggestions = useMemo(() => searchIngredients(q, 8).filter(i => !pantry[i.key]), [q, pantry])
  const exact = q.trim() ? findIngredient(q) : undefined
  const ingName = (i: Ingredient) => (lang === 'he' ? i.he : i.name)

  const addIngredient = (i: Ingredient) =>
    app.addPantry({ key: i.key, name: i.name, emoji: i.emoji, category: i.category, location: i.location })

  const addText = (text: string) => {
    const tx = text.trim()
    if (!tx) return
    const found = findIngredient(tx)
    if (found) addIngredient(found)
    else app.addPantry({ key: slugify(tx), name: tx.charAt(0).toUpperCase() + tx.slice(1), emoji: '🥄', category: 'other', location: loc === 'all' ? 'fridge' : loc })
    setQ('')
    inputRef.current?.focus()
  }

  const items = Object.values(pantry).sort((a, b) => pantryName(a, lang).localeCompare(pantryName(b, lang), lang))
  const grouped = LOCATIONS.map(l => ({ ...l, items: items.filter(i => i.location === l.id) }))
    .filter(g => loc === 'all' || g.id === loc)

  const quickList = INGREDIENTS.filter(i => !pantry[i.key] && (quickCat === 'common' ? i.common : i.category === quickCat))
  const categories = [...new Set(INGREDIENTS.map(i => i.category))]

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
      <div className="space-y-5">
        <div className="card p-3">
          <div className="relative">
            <Search className="pointer-events-none absolute start-4 top-1/2 size-5 -translate-y-1/2 text-ink-400" />
            <input
              ref={inputRef}
              value={q}
              onChange={e => setQ(e.target.value)}
              onKeyDown={e => { if (e.key === 'Enter') { if (suggestions[0]) { addIngredient(suggestions[0]); setQ('') } else addText(q) } }}
              placeholder={t('add_food_ph')}
              className={cx(inputClass, 'h-14 border-0 bg-ink-50 ps-12 text-base dark:bg-white/5')}
            />
          </div>
          <AnimatePresence initial={false}>
            {q.trim() && (
              <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden">
                <div className="flex flex-wrap gap-2 px-1 pt-3 pb-1">
                  {suggestions.map(i => (
                    <button key={i.key} onClick={() => { addIngredient(i); setQ(''); inputRef.current?.focus() }} className="inline-flex items-center gap-1.5 rounded-full border border-ink-200 px-3 py-1.5 text-sm font-semibold transition hover:border-brand-400 hover:bg-brand-50 dark:border-white/10 dark:hover:bg-brand-500/10">
                      <Plus className="size-3.5 text-brand-500" /> {i.emoji} {ingName(i)}
                    </button>
                  ))}
                  {!exact && (
                    <button onClick={() => addText(q)} className="inline-flex items-center gap-1.5 rounded-full bg-brand-500 px-3 py-1.5 text-sm font-semibold text-white">
                      <Plus className="size-3.5" /> {t('add_quoted', { q: q.trim() })}
                    </button>
                  )}
                  {exact && pantry[exact.key] && <span className="py-1.5 text-sm text-ink-400">{t('already_in_kitchen', { name: `${exact.emoji} ${ingName(exact)}` })}</span>}
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        <div className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4 md:mx-0 md:px-0">
          <Chip active={loc === 'all'} onClick={() => setLoc('all')}>{t('everything')} <span className="opacity-50">{items.length}</span></Chip>
          {LOCATIONS.map(l => (
            <Chip key={l.id} active={loc === l.id} onClick={() => setLoc(l.id)}>
              {l.emoji} {locationLabel(l.id, lang)} <span className="opacity-50">{items.filter(i => i.location === l.id).length}</span>
            </Chip>
          ))}
        </div>

        {items.length === 0 ? (
          <div className="card">
            <Empty emoji="🧺" title={t('kitchen_empty_title')} action={<Button variant="primary" onClick={() => setSetup(true)}><ListChecks className="size-4" /> {t('setup_open')}</Button>}>{t('kitchen_empty_body')}</Empty>
          </div>
        ) : (
          <div className="space-y-5">
            {grouped.map(g => (
              <section key={g.id}>
                <h3 className="mb-2 flex items-center gap-2 text-sm font-extrabold tracking-wide uppercase">
                  <span>{g.emoji}</span> {locationLabel(g.id, lang)}
                  <span className="text-ink-400">{g.items.length}</span>
                </h3>
                {g.items.length === 0 ? (
                  <p className="rounded-2xl border border-dashed border-ink-200 p-4 text-sm text-ink-400 dark:border-white/10">{t('nothing_here')}</p>
                ) : (
                  <motion.div layout className="flex flex-wrap gap-2">
                    <AnimatePresence>
                      {g.items.map(i => <PantryChip key={i.key} item={i} onOpen={() => setEditing(i.key)} />)}
                    </AnimatePresence>
                  </motion.div>
                )}
              </section>
            ))}
          </div>
        )}
      </div>

      <aside className="card h-fit p-5 lg:sticky lg:top-6">
        <div className="flex items-center justify-between gap-2">
          <h3 className="font-bold">{t('quick_add')}</h3>
          <Button size="sm" onClick={() => setSetup(true)}><ListChecks className="size-4" /> {t('setup_open')}</Button>
        </div>
        <p className="text-sm text-ink-500 dark:text-ink-400">{t('quick_add_body')}</p>
        <div className="no-scrollbar -mx-5 mt-4 flex gap-1.5 overflow-x-auto px-5">
          <Chip size="sm" active={quickCat === 'common'} onClick={() => setQuickCat('common')}>{t('common')}</Chip>
          {categories.map(c => <Chip key={c} size="sm" active={quickCat === c} onClick={() => setQuickCat(c)}>{ingCategoryLabel(c, lang)}</Chip>)}
        </div>
        <div className="mt-4 grid grid-cols-3 gap-2">
          <AnimatePresence mode="popLayout">
            {quickList.map(i => (
              <motion.button
                layout
                key={i.key}
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.6 }}
                onClick={() => addIngredient(i)}
                className="flex flex-col items-center gap-1 rounded-2xl bg-ink-50 px-1 py-3 text-center transition hover:bg-brand-50 active:scale-95 dark:bg-white/5 dark:hover:bg-brand-500/10"
              >
                <span className="text-2xl">{i.emoji}</span>
                <span className="line-clamp-2 text-[11px] leading-tight font-semibold">{ingName(i)}</span>
              </motion.button>
            ))}
          </AnimatePresence>
        </div>
        {quickList.length === 0 && <p className="py-6 text-center text-sm text-ink-400">{t('all_in_kitchen')}</p>}
      </aside>

      <KitchenSetup open={setup} onClose={() => setSetup(false)} />
      <PantryItemSheet itemKey={editing} onClose={() => setEditing(null)} />
    </div>
  )
}

/** Removes an item, with a one-tap way to put it on the shopping list. */
function useRemove() {
  const app = useApp()
  const toast = useToast()
  const { t, lang } = useI18n()
  return (item: PantryItem) => {
    app.removePantry(item.key)
    if (item.key.startsWith(LEFTOVER)) return toast.info(t('leftovers_done'))
    toast.info(t('removed_item', { name: pantryName(item, lang) }), { label: t('add_to_list'), run: () => app.addShopping([item]) })
  }
}

function PantryChip({ item, onOpen }: { item: PantryItem; onOpen: () => void }) {
  const { t, lang } = useI18n()
  const remove = useRemove()
  const name = pantryName(item, lang)
  const fresh = freshness(item)
  return (
    <motion.div layout initial={{ opacity: 0, scale: 0.8 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.6 }}>
      <div className="group inline-flex h-11 items-center gap-2 rounded-2xl bg-white ps-3 pe-1.5 shadow-soft dark:bg-white/6">
        <button onClick={onOpen} className="flex items-center gap-2 text-sm font-semibold">
          <span className="text-lg">{item.emoji}</span> {name}
          {item.qty != null && (
            <span className="rounded-lg bg-ink-100 px-1.5 py-0.5 text-[11px] font-bold text-ink-600 dark:bg-white/10 dark:text-ink-200">
              {formatQty({ qty: item.qty, unit: item.unit ?? null }, lang)}
            </span>
          )}
          {fresh.state !== 'ok' && (
            <span className={cx('rounded-lg px-1.5 py-0.5 text-[11px] font-bold', fresh.state === 'soon' ? 'bg-amber-100 text-amber-800 dark:bg-amber-500/20 dark:text-amber-200' : 'bg-red-50 text-red-700 dark:bg-red-500/15 dark:text-red-300')}>
              {fresh.state === 'check' ? '?' : fresh.days === 0 ? t('soon_today') : fresh.days === 1 ? t('soon_tomorrow') : t('soon_days', { n: fresh.days })}
            </span>
          )}
          {item.source === 'supermarkit' && <span title={t('from_supermarkit')} className="text-xs">🛒</span>}
        </button>
        <button
          aria-label={t('remove_item', { name })}
          onClick={() => remove(item)}
          className="flex size-7 items-center justify-center rounded-full text-ink-400 transition hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-500/15"
        >
          <X className="size-4" />
        </button>
      </div>
    </motion.div>
  )
}

const UNITS: QtyUnit[] = ['unit', 'pack', 'kg', 'g', 'l', 'ml']

function PantryItemSheet({ itemKey, onClose }: { itemKey: string | null; onClose: () => void }) {
  const app = useApp()
  const { t, lang } = useI18n()
  const remove = useRemove()
  const item = itemKey ? app.home?.pantry[itemKey] : undefined
  const unit = item?.unit ?? 'unit'
  const step = qtyStep(unit)
  const life = item ? shelfDays(item) : null
  const until = item ? item.useBy ?? (life == null ? null : (item.freshAt ?? item.addedAt) + life * DAY) : null
  const setQty = (q: number | null) => item && app.setPantryQty(item.key, q == null ? null : Math.max(0, Math.round(q * 1000) / 1000))

  return (
    <Sheet open={!!item} onClose={onClose} title={item ? `${item.emoji} ${pantryName(item, lang)}` : ''}>
      {item && (
        <div className="space-y-6 pt-2">
          {item.source === 'supermarkit' && (
            <p className="text-sm text-ink-500">🛒 {t('from_supermarkit')} · {t('added_ago', { when: timeAgo(item.updatedAt ?? item.addedAt, t) })}</p>
          )}
          <div>
            <p className="mb-2 text-xs font-bold tracking-wide text-ink-500 uppercase dark:text-ink-400">{t('amount')}</p>
            <div className="flex items-center gap-3">
              <button aria-label="-" onClick={() => setQty(Math.max(0, (item.qty ?? step) - step))} className="flex size-12 items-center justify-center rounded-2xl bg-white shadow-soft active:scale-95 dark:bg-white/8"><Minus className="size-5" /></button>
              <input
                type="number"
                inputMode="decimal"
                min={0}
                step={step}
                value={item.qty ?? ''}
                placeholder="—"
                onChange={e => setQty(e.target.value === '' ? null : Number(e.target.value))}
                className={cx(inputClass, 'h-12 w-24 text-center text-lg font-bold')}
              />
              <button aria-label="+" onClick={() => setQty((item.qty ?? 0) + step)} className="flex size-12 items-center justify-center rounded-2xl bg-white shadow-soft active:scale-95 dark:bg-white/8"><Plus className="size-5" /></button>
            </div>
            <div className="mt-3 flex flex-wrap gap-1.5">
              {UNITS.map(u => (
                <Chip key={u} size="sm" active={unit === u} onClick={() => app.setPantryQty(item.key, item.qty ?? null, u)}>
                  {u === 'unit' ? (lang === 'he' ? 'יחידות' : 'units') : UNIT_LABELS[u][lang]}
                </Chip>
              ))}
            </div>
          </div>
          <div>
            <label htmlFor="use-by" className="mb-2 block text-xs font-bold tracking-wide text-ink-500 uppercase dark:text-ink-400">{t('use_by')}</label>
            <input
              id="use-by"
              type="date"
              value={until ? dayKey(until) : ''}
              onChange={e => { const d = e.target.valueAsDate; if (d) app.setUseBy(item.key, new Date(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate(), 12).getTime()) }}
              className={cx(inputClass, 'w-48')}
            />
            <p className="mt-2 text-sm text-ink-500 dark:text-ink-400">
              {item.useBy
                ? <button onClick={() => app.setUseBy(item.key, null)} className="font-semibold text-brand-500">{t('use_by_reset')}</button>
                : until ? t('use_by_auto') : t('use_by_none')}
            </p>
          </div>
          <div>
            <p className="mb-2 text-xs font-bold tracking-wide text-ink-500 uppercase dark:text-ink-400">{t('move_to')}</p>
            <div className="grid grid-cols-3 gap-2">
              {LOCATIONS.map(l => (
                <button key={l.id} onClick={() => app.movePantry(item.key, l.id)} className={cx(
                  'flex items-center justify-center gap-2 rounded-2xl py-3 text-sm font-semibold transition',
                  item.location === l.id ? 'bg-ink-900 text-white dark:bg-white dark:text-ink-900' : 'bg-white shadow-soft dark:bg-white/5',
                )}>
                  {l.emoji} {locationLabel(l.id, lang)} {item.location === l.id && <Check className="size-4" />}
                </button>
              ))}
            </div>
          </div>
          <button onClick={() => { remove(item); onClose() }} className="flex w-full items-center justify-center gap-2 rounded-2xl bg-red-50 py-3 text-sm font-semibold text-red-700 dark:bg-red-500/10 dark:text-red-400">
            <Trash2 className="size-4" /> {t('remove')}
          </button>
        </div>
      )}
    </Sheet>
  )
}

function Appliances() {
  const app = useApp()
  const { t, lang } = useI18n()
  const owned = app.home?.appliances ?? {}
  return (
    <div>
      <p className="mb-4 text-sm text-ink-500 dark:text-ink-400">{t('appliances_hint')}</p>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
        {APPLIANCES.map(a => {
          const on = !!owned[a.id]
          return (
            <button
              key={a.id}
              onClick={() => app.toggleAppliance(a.id)}
              aria-pressed={on}
              className={cx(
                'relative flex flex-col items-start gap-6 rounded-3xl p-4 text-start transition active:scale-[0.97]',
                on ? 'bg-ink-900 text-white shadow-lift dark:bg-white dark:text-ink-900' : 'card hover:shadow-lift',
              )}
            >
              <span className="text-3xl">{a.emoji}</span>
              <span className="font-bold">{applianceName(a.id, lang)}</span>
              <span className={cx(
                'absolute end-4 top-4 flex size-6 items-center justify-center rounded-full border-2 transition',
                on ? 'border-brand-500 bg-brand-500 text-white' : 'border-ink-200 dark:border-white/15',
              )}>
                {on && <Check className="size-3.5" strokeWidth={3} />}
              </span>
            </button>
          )
        })}
      </div>
    </div>
  )
}
