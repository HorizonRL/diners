import { Plus, X } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { APPLIANCES } from '../data/appliances'
import { INGREDIENT_MAP, findIngredient, searchIngredients, slugify } from '../data/ingredients'
import { MEAL_CATEGORIES, MEAL_TIME_LABELS, TAG_LABELS } from '../data/meals'
import { ingredientLabel } from '../lib/filters'
import { estimateNutrition } from '../lib/nutrition'
import { useApp } from '../state/AppContext'
import type { Meal, MealSize, MealTag, MealTime } from '../types'
import { useToast } from './Toast'
import { useI18n } from '../i18n'
import { applianceName, mealCategory, mealTimeLabel, tagLabel } from '../i18n/l10n'
import { Button, Chip, Field, Segmented, Sheet, cx, inputClass } from './ui'

const EMOJIS = ['🍽️', '🍝', '🍜', '🍲', '🥗', '🥪', '🌯', '🌮', '🍔', '🍕', '🍳', '🥞', '🍗', '🥩', '🐟', '🍣', '🍛', '🍚', '🥘', '🥙', '🧆', '🥟', '🍱', '🥣', '🍰', '🍪', '🥤', '🍓', '🥑', '🧀']

const blank = (): Meal => ({
  id: `c-${Math.random().toString(36).slice(2, 10)}`,
  name: '', emoji: '🍽️', category: 'Bowls', mealTimes: ['dinner'], minutes: 20, calories: 500, protein: 20,
  size: 'medium', appliances: [], ingredients: [], optional: [], tags: [], steps: [], labels: {},
})

export function MealEditor({ meal, open, onClose }: { meal: Meal | null; open: boolean; onClose: () => void }) {
  const app = useApp()
  const toast = useToast()
  const { t, lang } = useI18n()
  const [m, setM] = useState<Meal>(blank)
  const [stepsText, setStepsText] = useState('')
  // Empty = estimated from the ingredients.
  const [cal, setCal] = useState('')
  const [prot, setProt] = useState('')

  useEffect(() => {
    if (!open) return
    const base = meal ? structuredClone(meal) : blank()
    setM({ ...base, optional: base.optional ?? [], labels: base.labels ?? {} })
    setStepsText((base.steps ?? []).join('\n'))
    const est = meal?.estimated ?? (meal ? [] : ['calories', 'protein'])
    setCal(est.includes('calories') ? '' : String(base.calories))
    setProt(est.includes('protein') ? '' : String(base.protein))
  }, [open, meal])

  const est = useMemo(() => estimateNutrition(m), [m])

  const set = <K extends keyof Meal>(k: K, v: Meal[K]) => setM(p => ({ ...p, [k]: v }))
  const toggle = <T,>(list: T[], v: T) => (list.includes(v) ? list.filter(x => x !== v) : [...list, v])

  const save = () => {
    if (!m.name.trim()) { toast.error(t('err_name')); return }
    if (!m.mealTimes.length) { toast.error(t('err_time')); return }
    app.saveMeal({
      ...m,
      name: m.name.trim(),
      steps: stepsText.split('\n').map(s => s.trim()).filter(Boolean),
      minutes: Math.max(1, Number(m.minutes) || 1),
      calories: cal.trim() === '' ? est.calories : Math.max(0, Number(cal) || 0),
      protein: prot.trim() === '' ? est.protein : Math.max(0, Number(prot) || 0),
      estimated: [...(cal.trim() === '' ? ['calories' as const] : []), ...(prot.trim() === '' ? ['protein' as const] : [])],
    })
    toast.success(meal ? t('meal_updated') : t('meal_added', { name: `${m.emoji} ${m.name}` }))
    onClose()
  }

  return (
    <Sheet
      open={open}
      onClose={onClose}
      wide
      title={meal ? t('edit_meal') : t('new_meal')}
      footer={
        <div className="flex gap-2">
          <Button variant="ghost" onClick={onClose}>{t('cancel')}</Button>
          <Button variant="primary" className="flex-1" onClick={save}>{meal ? t('save_changes') : t('add_meal')}</Button>
        </div>
      }
    >
      <div className="space-y-6 pt-2">
        <div className="flex gap-3">
          <EmojiPicker value={m.emoji} onChange={v => set('emoji', v)} />
          <div className="flex-1">
            <Field label={t('name')}>
              <input autoFocus className={inputClass} value={m.name} onChange={e => set('name', e.target.value)} placeholder={t('name_ph')} maxLength={60} />
            </Field>
          </div>
        </div>

        <Field label={t('description_opt')}>
          <input className={inputClass} value={m.description ?? ''} onChange={e => set('description', e.target.value)} placeholder={t('description_ph')} maxLength={140} />
        </Field>

        <Field label={t('when')}>
          <div className="flex flex-wrap gap-2">
            {(Object.keys(MEAL_TIME_LABELS) as MealTime[]).map(x => (
              <Chip key={x} active={m.mealTimes.includes(x)} onClick={() => set('mealTimes', toggle(m.mealTimes, x))}>
                {MEAL_TIME_LABELS[x].emoji} {mealTimeLabel(x, lang)}
              </Chip>
            ))}
          </div>
        </Field>

        <div>
          <div className="grid grid-cols-3 gap-3">
            <Field label={t('minutes_label')}><input type="number" min={1} className={inputClass} value={m.minutes} onChange={e => set('minutes', +e.target.value)} /></Field>
            <Field label={t('calories_label')}><input type="number" min={0} step={10} className={inputClass} value={cal} placeholder={m.ingredients.length ? `≈ ${est.calories}` : t('auto')} onChange={e => setCal(e.target.value)} /></Field>
            <Field label={t('protein_label')}><input type="number" min={0} className={inputClass} value={prot} placeholder={m.ingredients.length ? `≈ ${est.protein}` : t('auto')} onChange={e => setProt(e.target.value)} /></Field>
          </div>
          <p className="mt-2 text-xs text-ink-400">{t('nutrition_auto_hint')}</p>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <Field label={t('size')}>
            <Segmented<MealSize> className="w-full" value={m.size} onChange={v => set('size', v)} options={[
              { value: 'small', label: t('small') }, { value: 'medium', label: t('medium') }, { value: 'big', label: t('big') },
            ]} />
          </Field>
          <Field label={t('f_category')}>
            <select className={inputClass} value={m.category} onChange={e => set('category', e.target.value)}>
              {MEAL_CATEGORIES.map(c => <option key={c} value={c}>{mealCategory(c, lang)}</option>)}
            </select>
          </Field>
        </div>

        <IngredientPicker
          label={t('ingredients_need')}
          hint={t('ingredients_need_hint')}
          keys={m.ingredients}
          meal={m}
          onChange={(keys, labels) => setM(p => ({ ...p, ingredients: keys, labels: { ...p.labels, ...labels } }))}
        />
        <IngredientPicker
          label={t('ingredients_optional')}
          keys={m.optional ?? []}
          meal={m}
          onChange={(keys, labels) => setM(p => ({ ...p, optional: keys, labels: { ...p.labels, ...labels } }))}
        />

        <Field label={t('made_with_any')} hint={t('made_with_hint')}>
          <div className="flex flex-wrap gap-2">
            {APPLIANCES.map(a => (
              <Chip key={a.id} size="sm" active={m.appliances.includes(a.id)} onClick={() => set('appliances', toggle(m.appliances, a.id))}>
                {a.emoji} {applianceName(a.id, lang)}
              </Chip>
            ))}
          </div>
        </Field>

        <Field label={t('tags')}>
          <div className="flex flex-wrap gap-2">
            {(Object.keys(TAG_LABELS) as MealTag[]).map(x => (
              <Chip key={x} size="sm" active={m.tags.includes(x)} onClick={() => set('tags', toggle(m.tags, x))}>
                {TAG_LABELS[x].emoji} {tagLabel(x, lang)}
              </Chip>
            ))}
          </div>
        </Field>

        <Field label={t('steps_opt')}>
          <textarea
            className={cx(inputClass, 'h-32 resize-none py-3 leading-relaxed')}
            value={stepsText}
            onChange={e => setStepsText(e.target.value)}
            placeholder={t('steps_ph')}
          />
        </Field>
      </div>
    </Sheet>
  )
}

function EmojiPicker({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  const [open, setOpen] = useState(false)
  const { t } = useI18n()
  return (
    <div className="relative">
      <span className="mb-1.5 block text-xs font-bold tracking-wide text-ink-500 uppercase dark:text-ink-400">{t('icon')}</span>
      <button type="button" onClick={() => setOpen(o => !o)} className="flex size-12 items-center justify-center rounded-2xl border border-ink-200 bg-white text-2xl transition hover:border-brand-400 dark:border-white/10 dark:bg-white/5">
        {value}
      </button>
      {open && (
        <div className="absolute start-0 top-full z-10 mt-2 grid w-72 grid-cols-6 gap-1 rounded-2xl bg-white p-2 shadow-lift dark:bg-ink-800">
          {EMOJIS.map(e => (
            <button key={e} type="button" onClick={() => { onChange(e); setOpen(false) }} className="flex size-10 items-center justify-center rounded-xl text-xl hover:bg-ink-100 dark:hover:bg-white/10">{e}</button>
          ))}
        </div>
      )}
    </div>
  )
}

function IngredientPicker({
  label, hint, keys, meal, onChange,
}: { label: string; hint?: string; keys: string[]; meal: Meal; onChange: (keys: string[], labels: Record<string, string>) => void }) {
  const { home } = useApp()
  const { t, lang } = useI18n()
  const [q, setQ] = useState('')
  const results = useMemo(() => searchIngredients(q, 6).filter(i => !keys.includes(i.key)), [q, keys])
  const pantryMatches = useMemo(() => {
    const s = q.toLowerCase().trim()
    if (!s) return []
    return Object.values(home?.pantry ?? {}).filter(p => !INGREDIENT_MAP[p.key] && !keys.includes(p.key) && p.name.toLowerCase().includes(s)).slice(0, 3)
  }, [q, keys, home])

  const add = (text: string) => {
    const found = findIngredient(text)
    const key = found?.key ?? slugify(text)
    if (!key || keys.includes(key)) { setQ(''); return }
    onChange([...keys, key], found ? {} : { [key]: text.trim() })
    setQ('')
  }

  return (
    <Field label={label} hint={hint}>
      <div className="rounded-2xl border border-ink-200 bg-white p-2 dark:border-white/10 dark:bg-white/5">
        <div className="flex flex-wrap gap-1.5">
          {keys.map(k => {
            const l = ingredientLabel(k, meal, home, lang)
            return (
              <span key={k} className="inline-flex items-center gap-1 rounded-full bg-ink-100 py-1 ps-2.5 pe-1 text-sm font-semibold dark:bg-white/8">
                {l.emoji} {l.name}
                <button type="button" aria-label={t('remove_item', { name: l.name })} onClick={() => onChange(keys.filter(x => x !== k), {})} className="flex size-5 items-center justify-center rounded-full hover:bg-ink-200 dark:hover:bg-white/15">
                  <X className="size-3" />
                </button>
              </span>
            )
          })}
          <input
            className="h-8 min-w-40 flex-1 bg-transparent px-2 text-sm outline-none placeholder:text-ink-400"
            placeholder={t('type_ingredient')}
            value={q}
            onChange={e => setQ(e.target.value)}
            onKeyDown={e => {
              if (e.key === 'Enter' && q.trim()) { e.preventDefault(); add(results[0]?.key ?? q) }
              if (e.key === 'Backspace' && !q && keys.length) onChange(keys.slice(0, -1), {})
            }}
          />
        </div>
        {q.trim() && (
          <div className="mt-2 flex flex-wrap gap-1.5 border-t border-ink-100 pt-2 dark:border-white/8">
            {results.map(i => (
              <button key={i.key} type="button" onClick={() => add(i.key)} className="rounded-full border border-ink-200 px-2.5 py-1 text-xs font-semibold hover:border-brand-400 hover:bg-brand-50 dark:border-white/10 dark:hover:bg-brand-500/10">
                {i.emoji} {lang === 'he' ? i.he : i.name}
              </button>
            ))}
            {pantryMatches.map(p => (
              <button key={p.key} type="button" onClick={() => add(p.name)} className="rounded-full border border-ink-200 px-2.5 py-1 text-xs font-semibold hover:border-brand-400 hover:bg-brand-50 dark:border-white/10 dark:hover:bg-brand-500/10">
                {p.emoji} {p.name}
              </button>
            ))}
            {!findIngredient(q) && (
              <button type="button" onClick={() => add(q)} className="inline-flex items-center gap-1 rounded-full bg-brand-500 px-2.5 py-1 text-xs font-semibold text-white">
                <Plus className="size-3" /> {t('add_quoted', { q: q.trim() })}
              </button>
            )}
          </div>
        )}
      </div>
    </Field>
  )
}
