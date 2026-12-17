import type { ReactNode } from 'react'
import { useState } from 'react'
import { Check, ChefHat, Clock, Dumbbell, Flame, Heart, Pencil, Plus, ThumbsDown, Trash2 } from 'lucide-react'
import { APPLIANCE_MAP } from '../data/appliances'
import { INGREDIENT_MAP, stockKey } from '../data/ingredients'
import { MEAL_TIME_LABELS, TAG_LABELS } from '../data/meals'
import { evaluate, ingredientLabel } from '../lib/filters'
import { formatQty } from '../lib/inventory'
import { useI18n } from '../i18n'
import { applianceName, mealCategory, mealName, mealSteps, mealTimeLabel, tagLabel } from '../i18n/l10n'
import { useApp } from '../state/AppContext'
import type { Meal } from '../types'
import { tintFor } from './MealCard'
import { useToast } from './Toast'
import { Button, Sheet, cx } from './ui'

export function MealDetail({ meal, onClose, onEdit }: { meal: Meal | null; onClose: () => void; onEdit?: (m: Meal) => void }) {
  const app = useApp()
  const toast = useToast()
  const { t, lang } = useI18n()
  const [cooking, setCooking] = useState<Meal | null>(null)
  const m = meal
  const ev = m ? evaluate(m, app.home, app.profile) : null

  const ban = () => {
    if (!m) return
    app.setBanned(m.id, true)
    onClose()
    toast.info(t('wont_be_suggested', { name: `${m.emoji} ${mealName(m, lang)}` }), { label: t('undo'), run: () => app.setBanned(m.id, false) })
  }

  const addToPantry = (key: string) => {
    const c = INGREDIENT_MAP[key]
    const label = ingredientLabel(key, m ?? undefined, app.home, lang)
    app.addPantry({ key, name: c?.name ?? label.name, emoji: label.emoji, location: c?.location ?? 'pantry', category: c?.category ?? 'other' })
  }

  const steps = m ? mealSteps(m, lang) : []

  return (
    <>
      <Sheet open={!!m} onClose={onClose} wide>
        {m && ev && (
          <div className="-mx-6">
            <div className={cx('relative mx-4 mt-3 flex h-44 items-center justify-center rounded-[1.75rem] bg-gradient-to-br', tintFor(m.category))}>
              <span className="text-8xl drop-shadow">{m.emoji}</span>
              <span className="absolute start-4 bottom-3 rounded-full bg-white/80 px-3 py-1 text-xs font-bold text-ink-700 backdrop-blur dark:bg-black/40 dark:text-ink-100">{mealCategory(m.category, lang)}</span>
            </div>
            <div className="px-6 pt-5">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h2 className="text-2xl font-extrabold tracking-tight">{mealName(m, lang)}</h2>
                  {m.description && <p className="mt-1 text-sm text-ink-500 dark:text-ink-400">{m.description}</p>}
                  {m.custom && m.createdByName && <p className="mt-1 text-xs text-ink-400">{t('added_by', { name: m.createdByName })}</p>}
                </div>
                <button
                  onClick={() => app.toggleFavorite(m.id)}
                  aria-label={ev.favorite ? t('remove_favorite') : t('add_favorite')}
                  className="flex size-11 shrink-0 items-center justify-center rounded-full bg-white shadow-soft transition active:scale-90 dark:bg-white/8"
                >
                  <Heart className={cx('size-5', ev.favorite ? 'fill-brand-500 text-brand-500' : 'text-ink-400')} />
                </button>
              </div>

              <div className="mt-4 grid grid-cols-3 gap-2">
                {[
                  { icon: <Clock className="size-4" />, v: t('minutes', { n: m.minutes }), l: t('time') },
                  { icon: <Flame className="size-4" />, v: `${m.estimated?.includes('calories') ? '≈' : ''}${m.calories}`, l: m.estimated?.includes('calories') ? `${t('kcal')} · ${t('estimated')}` : t('kcal') },
                  { icon: <Dumbbell className="size-4" />, v: `${m.estimated?.includes('protein') ? '≈' : ''}${m.protein}g`, l: m.estimated?.includes('protein') ? `${t('protein')} · ${t('estimated')}` : t('protein') },
                ].map(s => (
                  <div key={s.l} className="rounded-2xl bg-white p-3 shadow-soft dark:bg-white/5">
                    <div className="flex items-center gap-1.5 text-brand-500">{s.icon}<span className="text-[11px] font-bold tracking-wide text-ink-400 uppercase">{s.l}</span></div>
                    <div dir="ltr" className="mt-1 text-lg font-bold">{s.v}</div>
                  </div>
                ))}
              </div>

              <div className="mt-4 flex flex-wrap gap-1.5">
                {m.mealTimes.map(x => <Pill key={x}>{MEAL_TIME_LABELS[x].emoji} {mealTimeLabel(x, lang)}</Pill>)}
                <Pill>{m.size === 'small' ? t('size_small') : m.size === 'big' ? t('size_big') : t('size_medium')}</Pill>
                {m.tags.map(x => <Pill key={x}>{TAG_LABELS[x]?.emoji} {tagLabel(x, lang)}</Pill>)}
              </div>

              <Section title={t('ingredients')} aside={ev.missing.length === 0 ? <span className="text-xs font-bold text-emerald-600">{t('have_everything')}</span> : <span className="text-xs font-bold text-ink-400">{t('n_missing', { n: ev.missing.length })}</span>}>
                <ul className="divide-y divide-ink-100 dark:divide-white/6">
                  {m.ingredients.map(k => {
                    const sk = stockKey(app.home?.pantry, k)
                    const p = sk ? app.home?.pantry[sk] : undefined
                    const l = ingredientLabel(sk ?? k, m, app.home, lang)
                    return (
                      <li key={k} className="flex items-center gap-3 py-2.5">
                        <span className="text-xl">{l.emoji}</span>
                        <span className={cx('flex-1 font-medium', !p && 'text-ink-500 dark:text-ink-400')}>{l.name}</span>
                        {p ? (
                          <span className="flex items-center gap-2">
                            {p.qty != null && <span className="text-xs font-semibold text-ink-400">{formatQty({ qty: p.qty, unit: p.unit ?? null }, lang)}</span>}
                            <span className="flex size-6 items-center justify-center rounded-full bg-emerald-500 text-white"><Check className="size-3.5" strokeWidth={3} /></span>
                          </span>
                        ) : (
                          <button onClick={() => addToPantry(k)} className="flex items-center gap-1 rounded-full border border-ink-200 px-2.5 py-1 text-xs font-semibold text-ink-600 hover:bg-ink-100 dark:border-white/10 dark:text-ink-300 dark:hover:bg-white/8">
                            <Plus className="size-3" /> {t('i_have_it')}
                          </button>
                        )}
                      </li>
                    )
                  })}
                </ul>
                {!!m.optional?.length && (
                  <div className="mt-3">
                    <p className="mb-2 text-xs font-bold tracking-wide text-ink-400 uppercase">{t('nice_to_have')}</p>
                    <div className="flex flex-wrap gap-1.5">
                      {m.optional.map(k => {
                        const sk = stockKey(app.home?.pantry, k)
                        const l = ingredientLabel(sk ?? k, m, app.home, lang)
                        const have = !!sk
                        return (
                          <span key={k} className={cx('rounded-full px-2.5 py-1 text-xs font-semibold', have ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-400' : 'bg-ink-100 text-ink-500 dark:bg-white/5 dark:text-ink-400')}>
                            {l.emoji} {l.name}{have && ' ✓'}
                          </span>
                        )
                      })}
                    </div>
                  </div>
                )}
              </Section>

              <Section title={t('made_with')}>
                {m.appliances.length === 0 ? (
                  <p className="text-sm font-medium text-ink-500">{t('no_cooking')}</p>
                ) : (
                  <div className="flex flex-wrap gap-1.5">
                    {m.appliances.map(a => {
                      const have = !!app.home?.appliances[a]
                      return (
                        <span key={a} className={cx('rounded-full px-3 py-1.5 text-xs font-semibold', have ? 'bg-ink-900 text-white dark:bg-white dark:text-ink-900' : 'bg-ink-100 text-ink-400 line-through dark:bg-white/5')}>
                          {APPLIANCE_MAP[a]?.emoji} {applianceName(a, lang)}
                        </span>
                      )
                    })}
                    {m.appliances.length > 1 && <span className="self-center text-xs text-ink-400">{t('any_one_works')}</span>}
                  </div>
                )}
              </Section>

              {steps.length > 0 && (
                <Section title={t('how_to')}>
                  <ol className="space-y-3">
                    {steps.map((s, i) => (
                      <li key={i} className="flex gap-3">
                        <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-brand-500 text-xs font-bold text-white">{i + 1}</span>
                        <span className="text-[15px] leading-relaxed">{s}</span>
                      </li>
                    ))}
                  </ol>
                </Section>
              )}

              <div className="mt-7 flex flex-wrap gap-2 pb-2">
                <Button variant="primary" onClick={() => setCooking(m)}><ChefHat className="size-4" /> {t('we_cooked_it')}</Button>
                {m.custom && onEdit && (
                  <Button onClick={() => { onClose(); onEdit(m) }}><Pencil className="size-4" /> {t('edit')}</Button>
                )}
                {m.custom && (
                  <Button variant="danger" onClick={() => { if (confirm(t('delete_meal_confirm', { name: m.name }))) { app.deleteMeal(m.id); onClose() } }}>
                    <Trash2 className="size-4" /> {t('delete')}
                  </Button>
                )}
                <Button variant="ghost" className="ms-auto" onClick={ban}><ThumbsDown className="size-4" /> {t('not_for_me')}</Button>
              </div>
            </div>
          </div>
        )}
      </Sheet>
      <CookedSheet meal={cooking} onClose={() => setCooking(null)} onDone={() => { setCooking(null); onClose() }} />
    </>
  )
}

/** After cooking: what ran out leaves the kitchen; counted items can lose one. */
function CookedSheet({ meal, onClose, onDone }: { meal: Meal | null; onClose: () => void; onDone: () => void }) {
  const app = useApp()
  const toast = useToast()
  const { t, lang } = useI18n()
  const [choice, setChoice] = useState<Record<string, 'out' | 'one'>>({})
  // The pantry items actually used (a substitute counts, e.g. whole wheat flour for "flour").
  const keys = meal ? [...new Set([...meal.ingredients, ...(meal.optional ?? [])].map(k => stockKey(app.home?.pantry, k)).filter((k): k is string => !!k))] : []

  const toggle = (k: string, v: 'out' | 'one') => setChoice(c => {
    const n = { ...c }
    if (n[k] === v) delete n[k]
    else n[k] = v
    return n
  })
  const picked = Object.keys(choice).length
  const finish = () => {
    if (picked) {
      app.cooked(Object.keys(choice).filter(k => choice[k] === 'out'), Object.keys(choice).filter(k => choice[k] === 'one'))
      toast.success(t('cooked_done'))
    }
    setChoice({})
    onDone()
  }

  return (
    <Sheet
      open={!!meal}
      onClose={() => { setChoice({}); onClose() }}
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
              <span className="flex-1 font-semibold">
                {l.name}
                {p.qty != null && <span className="ms-2 text-xs font-medium text-ink-400">{formatQty({ qty: p.qty, unit: p.unit ?? null }, lang)}</span>}
              </span>
              {p.qty != null && (p.unit ?? 'unit') !== 'kg' && (p.unit ?? 'unit') !== 'g' && (p.unit ?? 'unit') !== 'l' && (p.unit ?? 'unit') !== 'ml' && p.qty > 1 && (
                <ChoiceChip active={choice[k] === 'one'} onClick={() => toggle(k, 'one')}>{t('used_one')}</ChoiceChip>
              )}
              <ChoiceChip danger active={choice[k] === 'out'} onClick={() => toggle(k, 'out')}>{t('ran_out')}</ChoiceChip>
            </li>
          )
        })}
      </ul>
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

function Pill({ children }: { children: ReactNode }) {
  return <span className="rounded-full bg-ink-100 px-2.5 py-1 text-xs font-semibold text-ink-600 dark:bg-white/6 dark:text-ink-300">{children}</span>
}

function Section({ title, children, aside }: { title: string; children: ReactNode; aside?: ReactNode }) {
  return (
    <section className="mt-6">
      <div className="mb-2 flex items-center justify-between">
        <h3 className="text-sm font-extrabold tracking-wide uppercase">{title}</h3>
        {aside}
      </div>
      {children}
    </section>
  )
}
