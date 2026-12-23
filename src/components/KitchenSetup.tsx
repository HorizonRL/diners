import { Check } from 'lucide-react'
import { useEffect, useState } from 'react'
import { INGREDIENTS, INGREDIENT_MAP, matchIngredient, slugify } from '../data/ingredients'
import { useI18n } from '../i18n'
import { ingCategoryLabel } from '../i18n/l10n'
import { foodInfo, useApp, type Food } from '../state/AppContext'
import type { IngredientCategory } from '../types'
import { useToast } from './Toast'
import { Button, Sheet, cx } from './ui'

const ORDER: IngredientCategory[] = ['dairy', 'veg', 'fruit', 'protein', 'grains', 'bakery', 'canned', 'sauces', 'frozen', 'baking', 'snacks', 'other']

/** Fill a kitchen in one go: tick from the catalog or paste a list, then add everything together. */
export function KitchenSetup({ open, onClose }: { open: boolean; onClose: () => void }) {
  const app = useApp()
  const toast = useToast()
  const { t, lang } = useI18n()
  const [picked, setPicked] = useState<Record<string, Food>>({})
  const [paste, setPaste] = useState<string | null>(null)
  const pantry = app.home?.pantry ?? {}
  useEffect(() => { if (open) { setPicked({}); setPaste(null) } }, [open])

  const toggle = (key: string) => setPicked(p => {
    const n = { ...p }
    if (n[key]) delete n[key]
    else n[key] = foodInfo(key, app.home)
    return n
  })
  const tick = (foods: Food[]) => setPicked(p => ({ ...p, ...Object.fromEntries(foods.filter(f => !pantry[f.key]).map(f => [f.key, f])) }))
  const readPaste = () => {
    const lines = (paste ?? '').split(/[\n,;]/).map(s => s.replace(/^[\s\-–•*✓☐\[\]]+/, '').trim()).filter(Boolean)
    tick(lines.map(l => {
      const c = matchIngredient(l)
      return c ? foodInfo(c.key, app.home) : { key: slugify(l), name: l, emoji: '🥄', category: 'other' as const, location: 'pantry' as const }
    }).filter(f => f.key))
    setPaste(null)
  }
  const n = Object.keys(picked).length
  const custom = Object.values(picked).filter(f => !INGREDIENT_MAP[f.key])

  const save = () => {
    app.addPantryMany(Object.values(picked))
    toast.success(t('setup_done', { n }))
    onClose()
  }

  return (
    <Sheet
      open={open} onClose={onClose} wide title={t('setup_title')}
      footer={<Button variant="primary" size="lg" className="w-full" disabled={!n} onClick={save}>{t('setup_add', { n })}</Button>}
    >
      <p className="text-sm text-ink-500 dark:text-ink-400">{t('setup_body')}</p>
      <div className="mt-4 flex flex-wrap gap-2">
        <Button size="sm" variant="dark" onClick={() => tick(INGREDIENTS.filter(i => i.common).map(i => foodInfo(i.key, app.home)))}>{t('setup_usual')}</Button>
        <Button size="sm" onClick={() => setPaste(p => (p === null ? '' : null))}>{t('setup_paste')}</Button>
        {n > 0 && <Button size="sm" variant="ghost" onClick={() => setPicked({})}>{t('clear')}</Button>}
      </div>
      {paste !== null && (
        <div className="mt-3">
          <textarea
            autoFocus rows={5} value={paste} onChange={e => setPaste(e.target.value)} placeholder={t('setup_paste_ph')} aria-label={t('setup_paste')}
            className="w-full rounded-2xl border border-ink-200 bg-white p-4 text-[15px] font-medium outline-none placeholder:text-ink-400 focus:border-brand-400 focus:ring-4 focus:ring-brand-500/15 dark:border-white/10 dark:bg-white/5"
          />
          <Button size="sm" className="mt-2" disabled={!paste.trim()} onClick={readPaste}>{t('setup_paste_go')}</Button>
        </div>
      )}
      {custom.length > 0 && (
        <div className="mt-5 flex flex-wrap gap-2">
          {custom.map(f => <Tick key={f.key} on emoji={f.emoji} name={f.name} onClick={() => toggle(f.key)} />)}
        </div>
      )}
      {ORDER.map(cat => {
        const list = INGREDIENTS.filter(i => i.category === cat && !pantry[i.key]).sort((a, b) => Number(!!b.common) - Number(!!a.common))
        if (!list.length) return null
        return (
          <section key={cat} className="mt-5">
            <h3 className="mb-2 text-sm font-bold">{ingCategoryLabel(cat, lang)}</h3>
            <div className="flex flex-wrap gap-2">
              {list.map(i => <Tick key={i.key} on={!!picked[i.key]} emoji={i.emoji} name={lang === 'he' ? i.he : i.name} onClick={() => toggle(i.key)} />)}
            </div>
          </section>
        )
      })}
    </Sheet>
  )
}

function Tick({ on, emoji, name, onClick }: { on: boolean; emoji: string; name: string; onClick: () => void }) {
  return (
    <button
      aria-pressed={on} onClick={onClick}
      className={cx(
        'inline-flex h-11 items-center gap-1.5 rounded-2xl px-3 text-sm font-semibold transition active:scale-95',
        on ? 'bg-ink-900 text-white dark:bg-white dark:text-ink-900' : 'bg-white shadow-soft dark:bg-white/6',
      )}
    >
      <span className="text-lg">{emoji}</span> {name} {on && <Check className="size-4" strokeWidth={3} />}
    </button>
  )
}
