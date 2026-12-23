import { AnimatePresence } from 'motion/react'
import { Plus, Search } from 'lucide-react'
import { useMemo, useState } from 'react'
import { MealCard } from '../components/MealCard'
import { MealDetail } from '../components/MealDetail'
import { MealEditor } from '../components/MealEditor'
import { Button, Chip, Empty, Segmented, cx, inputClass } from '../components/ui'
import { MEAL_CATEGORIES } from '../data/meals'
import { evaluate } from '../lib/filters'
import { usePersistent } from '../lib/usePersistent'
import { useApp } from '../state/AppContext'
import type { Meal } from '../types'
import { useI18n } from '../i18n'
import { mealCategory } from '../i18n/l10n'
import { matchesSearch } from '../lib/filters'

type View = 'all' | 'mine' | 'favorites'

export function Meals() {
  const app = useApp()
  const { t, lang } = useI18n()
  const [view, setView] = usePersistent<View>('diners-meals-view', 'all')
  const [q, setQ] = useState('')
  const [cat, setCat] = useState<string | null>(null)
  const [open, setOpen] = useState<Meal | null>(null)
  const [editor, setEditor] = useState<{ meal: Meal | null } | null>(null)

  const list = useMemo(() => {
    const s = q.trim().toLowerCase()
    return app.meals
      .filter(m => !m.leftoverOf && !app.profile?.banned[m.id])
      .filter(m => view === 'all' || (view === 'mine' ? m.custom : app.profile?.favorites[m.id]))
      .filter(m => !cat || m.category === cat)
      .filter(m => !s || matchesSearch(m, s, app.home, lang))
      .map(m => evaluate(m, app.home, app.profile))
  }, [app.meals, app.profile, app.home, view, q, cat, lang])

  const mineCount = app.meals.filter(m => m.custom).length

  return (
    <div className="space-y-6">
      <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-sm font-semibold text-ink-500 dark:text-ink-400">{t('meals_summary', { n: app.meals.filter(m => !m.leftoverOf).length, mine: mineCount })}</p>
          <h1 className="mt-0.5 text-3xl font-extrabold tracking-tight md:text-4xl">{t('meals')}</h1>
        </div>
        <Button variant="primary" onClick={() => setEditor({ meal: null })}><Plus className="size-4" /> {t('new_meal')}</Button>
      </header>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <Segmented<View>
          value={view}
          onChange={setView}
          options={[
            { value: 'all', label: t('all') },
            { value: 'mine', label: <>{t('our_meals')} <span className="ms-1 text-xs opacity-50">{mineCount}</span></> },
            { value: 'favorites', label: t('favorites_tab') },
          ]}
        />
        <div className="relative sm:w-72">
          <Search className="pointer-events-none absolute start-3.5 top-1/2 size-4 -translate-y-1/2 text-ink-400" />
          <input value={q} onChange={e => setQ(e.target.value)} placeholder={t('search')} className={cx(inputClass, 'h-11 ps-10 text-sm')} />
        </div>
      </div>

      <div className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4 md:mx-0 md:flex-wrap md:px-0">
        <Chip size="sm" active={!cat} onClick={() => setCat(null)}>{t('all_categories')}</Chip>
        {MEAL_CATEGORIES.map(c => <Chip size="sm" key={c} active={cat === c} onClick={() => setCat(cat === c ? null : c)}>{mealCategory(c, lang)}</Chip>)}
      </div>

      {list.length === 0 ? (
        view === 'mine' ? (
          <Empty emoji="👩‍🍳" title={t('no_recipes_title')} action={<Button variant="primary" onClick={() => setEditor({ meal: null })}><Plus className="size-4" /> {t('add_first_meal')}</Button>}>
            {t('no_recipes_body')}
          </Empty>
        ) : view === 'favorites' ? (
          <Empty emoji="❤️" title={t('no_favorites_title')}>{t('no_favorites_body')}</Empty>
        ) : (
          <Empty emoji="🔍" title={t('nothing_found')}>{t('try_other_search')}</Empty>
        )
      ) : (
        <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-3 xl:grid-cols-4">
          <AnimatePresence mode="popLayout">
            {list.map(ev => <MealCard key={ev.meal.id} ev={ev} onOpen={() => setOpen(ev.meal)} />)}
          </AnimatePresence>
        </div>
      )}

      <MealDetail meal={open} onClose={() => setOpen(null)} onEdit={m => setEditor({ meal: m })} />
      <MealEditor open={!!editor} meal={editor?.meal ?? null} onClose={() => setEditor(null)} />
    </div>
  )
}
