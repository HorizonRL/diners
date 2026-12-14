import { Check, ChevronDown } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { useToast } from '../../components/Toast'
import { Button, Chip, Sheet, cx } from '../../components/ui'
import { INGREDIENT_MAP, LOCATIONS } from '../../data/ingredients'
import { useI18n } from '../../i18n'
import { locationLabel, timeAgo } from '../../i18n/l10n'
import { formatQty } from '../../lib/inventory'
import { errText, useApp } from '../../state/AppContext'
import type { StorageLocation } from '../../types'
import { mapItem, type MappedItem, type Trip } from './receipts'

interface Row { item: MappedItem; checked: boolean; location: StorageLocation }

/** One trip at a time: pick what goes into the kitchen, where it's stored, and add it. */
export function ImportSheet({ open, trips, onClose }: { open: boolean; trips: Trip[]; onClose: () => void }) {
  const app = useApp()
  const toast = useToast()
  const { t, lang } = useI18n()
  const trip = trips[0]
  const [rows, setRows] = useState<Row[]>([])
  const [homeId, setHomeId] = useState<string | null>(null)
  const [showNonFood, setShowNonFood] = useState(false)
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    setRows(trip ? trip.items.map(i => { const item = mapItem(i); return { item, checked: item.food, location: item.location } }) : [])
    setShowNonFood(false)
  }, [trip?.tripId]) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => { if (open) setHomeId(app.home?.id ?? null) }, [open, app.home?.id])

  const target = app.homes.find(h => h.id === homeId) ?? app.home
  const food = rows.map((r, i) => ({ r, i })).filter(x => x.r.item.food)
  const nonFood = rows.map((r, i) => ({ r, i })).filter(x => !x.r.item.food)
  const selected = rows.filter(r => r.checked)
  const update = (i: number, patch: Partial<Row>) => setRows(rs => rs.map((r, j) => (j === i ? { ...r, ...patch } : r)))
  const ids = useMemo(() => trip?.receipts.map(r => r.id) ?? [], [trip])

  const next = () => { if (trips.length <= 1) onClose() }

  const add = async () => {
    if (!target || !trip) return
    setBusy(true)
    try {
      await app.importPurchase(target.id, ids, selected.map(r => ({ ...r.item, location: r.location })))
      next()
    } catch (e) { toast.error(errText(e, t)) } finally { setBusy(false) }
  }
  const skip = async () => {
    if (!target || !trip) return
    setBusy(true)
    try { await app.skipPurchase(target.id, ids); next() } catch (e) { toast.error(errText(e, t)) } finally { setBusy(false) }
  }

  const name = (it: MappedItem) => {
    const c = INGREDIENT_MAP[it.key]
    return c ? (lang === 'he' ? c.he : c.name) : it.name
  }

  const renderRow = ({ r, i }: { r: Row; i: number }) => {
    const have = target?.pantry[r.item.key]
    const label = name(r.item)
    const loc = LOCATIONS.find(l => l.id === r.location)!
    return (
      <li key={i} className={cx('flex items-center gap-3 rounded-2xl p-2.5 transition', r.checked ? 'bg-white shadow-soft dark:bg-white/6' : 'opacity-55')}>
        <button
          aria-pressed={r.checked}
          aria-label={label}
          onClick={() => update(i, { checked: !r.checked })}
          className={cx('flex size-6 shrink-0 items-center justify-center rounded-lg border-2 transition', r.checked ? 'border-emerald-500 bg-emerald-500 text-white' : 'border-ink-300 dark:border-white/20')}
        >
          {r.checked && <Check className="size-4" strokeWidth={3} />}
        </button>
        <span className="text-xl">{r.item.emoji}</span>
        <span className="min-w-0 flex-1">
          <span className="block truncate font-semibold">{label}</span>
          <span className="block truncate text-xs text-ink-400">
            {r.item.original !== label && `${r.item.original} · `}
            {formatQty({ qty: r.item.qty, unit: r.item.unit }, lang)}
            {' · '}
            {have ? <span className="font-semibold text-emerald-600">{t('sm_already_have', { qty: formatQty({ qty: r.item.qty, unit: r.item.unit }, lang) })}</span> : t('sm_new')}
          </span>
        </span>
        {r.checked && !have && (
          <button
            onClick={() => update(i, { location: LOCATIONS[(LOCATIONS.findIndex(l => l.id === r.location) + 1) % LOCATIONS.length].id })}
            className="shrink-0 rounded-full bg-ink-100 px-2.5 py-1 text-xs font-semibold dark:bg-white/8"
            title={t('move_to')}
          >
            {loc.emoji} {locationLabel(loc.id, lang)}
          </button>
        )}
      </li>
    )
  }

  return (
    <Sheet
      open={open}
      onClose={onClose}
      wide
      title={t('sm_import_title')}
      footer={trip && (
        <div className="flex flex-wrap items-center gap-2">
          <Button variant="ghost" size="sm" disabled={busy} onClick={skip}>{t('sm_skip_trip')}</Button>
          <Button variant="ghost" size="sm" disabled={busy} onClick={onClose}>{t('later')}</Button>
          <Button variant="primary" className="ms-auto min-w-44" disabled={busy || !selected.length} onClick={add}>
            {t('sm_add_n', { n: selected.length })}
          </Button>
        </div>
      )}
    >
      {!trip ? (
        <p className="py-10 text-center text-sm text-ink-500">{t('sm_nothing_pending')}</p>
      ) : (
        <div className="space-y-4 pt-1">
          <div className="rounded-3xl bg-ink-900 p-4 text-white dark:bg-white/6">
            <div className="flex items-center justify-between gap-2">
              <p className="text-lg font-bold">🛒 {trip.storeName ?? t('sm_unknown_store')}</p>
              {trips.length > 1 && <span className="rounded-full bg-white/15 px-2.5 py-1 text-xs font-bold">{t('sm_trip_of', { i: 1, n: trips.length })}</span>}
            </div>
            <p className="mt-0.5 text-sm text-white/60">
              {t('sm_import_sub', { store: trip.listNames.join(' + '), when: timeAgo(trip.finishedAt, t), who: trip.shopperName })}
            </p>
          </div>

          {app.homes.length > 1 && (
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-bold tracking-wide text-ink-500 uppercase">{t('sm_into_home')}</span>
              {app.homes.map(h => (
                <Chip key={h.id} size="sm" active={h.id === target?.id} onClick={() => setHomeId(h.id)}>{h.emoji} {h.name}</Chip>
              ))}
            </div>
          )}

          <div className="flex items-center justify-between text-xs font-semibold text-ink-500">
            <span>{t('sm_items_selected', { n: selected.length })}</span>
            <span className="flex gap-3">
              <button className="text-brand-500" onClick={() => setRows(rs => rs.map(r => (r.item.food ? { ...r, checked: true } : r)))}>{t('sm_select_all')}</button>
              <button className="text-brand-500" onClick={() => setRows(rs => rs.map(r => ({ ...r, checked: false })))}>{t('sm_select_none')}</button>
            </span>
          </div>

          <ul className="space-y-1.5">{food.map(renderRow)}</ul>

          {nonFood.length > 0 && (
            <div>
              <button onClick={() => setShowNonFood(s => !s)} className="flex items-center gap-1 text-sm font-semibold text-ink-500">
                <ChevronDown className={cx('size-4 transition', showNonFood && 'rotate-180')} /> {t('sm_not_food', { n: nonFood.length })}
              </button>
              {showNonFood && <ul className="mt-2 space-y-1.5">{nonFood.map(renderRow)}</ul>}
            </div>
          )}
        </div>
      )}
    </Sheet>
  )
}
