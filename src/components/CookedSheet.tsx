import { useState, type ReactNode } from 'react'
import { amountFor, amountInStock } from '../data/amounts'
import { stockKey } from '../data/ingredients'
import { useI18n } from '../i18n'
import { ingredientLabel } from '../lib/filters'
import { formatQty } from '../lib/inventory'
import { useApp } from '../state/AppContext'
import type { Meal } from '../types'
import { useToast } from './Toast'
import { Button, Sheet, cx } from './ui'

/** After cooking: what ran out leaves the kitchen; counted items can lose one. */
export function CookedSheet({ meal, servings, at, onClose, onDone }: { meal: Meal | null; servings: number; at?: number; onClose: () => void; onDone: () => void }) {
  const app = useApp()
  const toast = useToast()
  const { t, lang } = useI18n()
  const [restock, setRestock] = useState(true)
  const [choice, setChoice] = useState<Record<string, 'out' | 'used' | null>>({})
  const [leftovers, setLeftovers] = useState(false)
  // The pantry items actually used (a substitute counts, e.g. whole wheat flour for "flour").
  const keys = meal ? [...new Set([...meal.ingredients, ...(meal.optional ?? [])].map(k => stockKey(app.home?.pantry, k)).filter((k): k is string => !!k))] : []

  const recipeKey = (k: string) => meal ? [...meal.ingredients, ...(meal.optional ?? [])].find(r => stockKey(app.home?.pantry, r) === k) ?? k : k
  /** What the recipe took out of a counted item, never more than there is. */
  const usedOf = (k: string): number | null => {
    const p = app.home?.pantry[k]
    if (!meal || !p?.qty) return null
    const n = amountInStock(amountFor(meal, recipeKey(k), servings), p.unit)
    return n == null ? ((p.unit ?? 'unit') === 'unit' || p.unit === 'pack' ? 1 : null) : Math.min(p.qty, n)
  }
  const isUsed = (k: string) => {
    const c = choice[k]
    // Counted things the recipe needs start as used; nice-to-haves may not have gone in, so they don't.
    return c === undefined ? usedOf(k) != null && !!meal?.ingredients.includes(recipeKey(k)) && app.home?.pantry[k]?.unit !== 'pack' : c === 'used'
  }
  const toggle = (k: string, v: 'out' | 'used') => setChoice(c => ({ ...c, [k]: (v === 'used' ? isUsed(k) : c[k] === 'out') ? null : v }))
  const reset = () => { setChoice({}); setLeftovers(false) }
  const used = Object.fromEntries(keys.filter(isUsed).map(k => [k, usedOf(k)!]))
  const picked = Object.keys(used).length + Object.values(choice).filter(c => c === 'out').length + (leftovers ? 1 : 0)
  const anyOut = Object.values(choice).includes('out') || Object.entries(used).some(([k, n]) => n >= (app.home?.pantry[k]?.qty ?? Infinity))
  const finish = () => {
    if (!meal) return
    app.cooked(meal, { ranOut: Object.keys(choice).filter(k => choice[k] === 'out'), used, restock, leftovers, at })
    toast.success(t('cooked_logged'))
    reset()
    onDone()
  }

  return (
    <Sheet
      open={!!meal}
      onClose={() => { reset(); onClose() }}
      title={t('cooked_title')}
      footer={<Button variant="primary" className="w-full" onClick={finish}>{picked ? t('cooked_update') : t('cooked_nothing')}</Button>}
    >
      <p className="text-sm text-ink-500 dark:text-ink-400">{t('cooked_body')}</p>
      <ul className="mt-4 space-y-2">
        {keys.map(k => {
          const p = app.home!.pantry[k]
          const l = ingredientLabel(k, meal!, app.home, lang)
          return (
            <li key={k} className="flex items-center gap-3 rounded-2xl bg-white p-3 shadow-soft dark:bg-white/5">
              <span className="text-xl">{l.emoji}</span>
              <span className="min-w-0 flex-1 leading-tight font-semibold">
                {l.name}
                {p.qty != null && <span className="mt-0.5 block text-xs font-medium text-ink-500 dark:text-ink-400">{formatQty({ qty: p.qty, unit: p.unit ?? null }, lang)}</span>}
              </span>
              {usedOf(k) != null && (
                <ChoiceChip active={isUsed(k)} onClick={() => toggle(k, 'used')}>{t('used_n', { n: formatQty({ qty: usedOf(k), unit: p.unit ?? null }, lang).replace('×', '') })}</ChoiceChip>
              )}
              <ChoiceChip danger active={choice[k] === 'out'} onClick={() => toggle(k, 'out')}>{t('ran_out')}</ChoiceChip>
            </li>
          )
        })}
      </ul>
      {!!meal && meal.size !== 'small' && (
        <label className="mt-4 flex cursor-pointer items-center gap-3 text-sm font-semibold">
          <input type="checkbox" checked={leftovers} onChange={e => setLeftovers(e.target.checked)} className="size-5 accent-brand-500" />
          <span>{t('cooked_leftovers')} <span className="block font-normal text-ink-500 dark:text-ink-400">{t('cooked_leftovers_hint')}</span></span>
        </label>
      )}
      {anyOut && (
        <label className="mt-4 flex cursor-pointer items-center gap-3 text-sm font-semibold">
          <input type="checkbox" checked={restock} onChange={e => setRestock(e.target.checked)} className="size-5 accent-brand-500" />
          {t('cooked_restock')}
        </label>
      )}
    </Sheet>
  )
}

function ChoiceChip({ active, danger, onClick, children }: { active: boolean; danger?: boolean; onClick: () => void; children: ReactNode }) {
  return (
    <button
      onClick={onClick}
      className={cx(
        'rounded-full border px-3 py-1.5 text-xs font-bold transition active:scale-95',
        active
          ? danger ? 'border-red-500 bg-red-500 text-white' : 'border-ink-900 bg-ink-900 text-white dark:border-white dark:bg-white dark:text-ink-900'
          : 'border-ink-200 text-ink-600 dark:border-white/10 dark:text-ink-300',
      )}
    >
      {children}
    </button>
  )
}
