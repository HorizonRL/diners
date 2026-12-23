import { motion } from 'motion/react'
import { Clock, Flame, Heart, Dumbbell } from 'lucide-react'
import type { Evaluated } from '../lib/filters'
import { ingredientLabel } from '../lib/filters'
import { useI18n } from '../i18n'
import { mealName } from '../i18n/l10n'
import { useApp } from '../state/AppContext'
import { Stat, cx } from './ui'

/** Soft background tint per category so the grid feels lively without images. */
const TINTS: Record<string, string> = {
  Eggs: 'from-amber-100 to-yellow-50 dark:from-amber-500/15 dark:to-amber-500/5',
  Pasta: 'from-orange-100 to-amber-50 dark:from-orange-500/15 dark:to-orange-500/5',
  Sandwiches: 'from-yellow-100 to-orange-50 dark:from-yellow-500/15 dark:to-yellow-500/5',
  Bowls: 'from-lime-100 to-emerald-50 dark:from-lime-500/15 dark:to-lime-500/5',
  Salads: 'from-green-100 to-lime-50 dark:from-green-500/15 dark:to-green-500/5',
  Soups: 'from-orange-100 to-red-50 dark:from-orange-500/15 dark:to-red-500/5',
  Meat: 'from-red-100 to-orange-50 dark:from-red-500/15 dark:to-red-500/5',
  Fish: 'from-sky-100 to-cyan-50 dark:from-sky-500/15 dark:to-sky-500/5',
  Asian: 'from-rose-100 to-orange-50 dark:from-rose-500/15 dark:to-rose-500/5',
  Mexican: 'from-amber-100 to-lime-50 dark:from-amber-500/15 dark:to-lime-500/5',
  'Middle Eastern': 'from-yellow-100 to-lime-50 dark:from-yellow-500/15 dark:to-lime-500/5',
  Breakfast: 'from-sky-100 to-amber-50 dark:from-sky-500/15 dark:to-amber-500/5',
  Snacks: 'from-violet-100 to-pink-50 dark:from-violet-500/15 dark:to-pink-500/5',
  Sweet: 'from-pink-100 to-rose-50 dark:from-pink-500/15 dark:to-pink-500/5',
  'Frozen & easy': 'from-cyan-100 to-indigo-50 dark:from-cyan-500/15 dark:to-indigo-500/5',
}
export const tintFor = (cat: string) => TINTS[cat] ?? 'from-brand-100 to-brand-50 dark:from-brand-500/15 dark:to-brand-500/5'

export function MealCard({ ev, onOpen }: { ev: Evaluated; onOpen: () => void }) {
  const { home, toggleFavorite } = useApp()
  const { t, lang } = useI18n()
  const { meal, missing, favorite } = ev
  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0 }}
      className="card group relative flex cursor-pointer flex-col overflow-hidden transition hover:-translate-y-0.5 hover:shadow-lift"
      onClick={onOpen}
    >
      <div className={cx('relative flex h-28 items-center justify-center bg-gradient-to-br', tintFor(meal.category))}>
        <span className="text-6xl drop-shadow-sm transition group-hover:scale-110">{meal.emoji}</span>
        {!meal.leftoverOf && (
        <button
          aria-label={favorite ? t('remove_favorite') : t('add_favorite')}
          onClick={e => { e.stopPropagation(); toggleFavorite(meal.id) }}
          className="absolute end-3 top-3 flex size-9 items-center justify-center rounded-full bg-white/80 backdrop-blur transition hover:scale-110 active:scale-90 dark:bg-black/30"
        >
          <Heart className={cx('size-4.5', favorite ? 'fill-brand-500 text-brand-500' : 'text-ink-500 dark:text-ink-200')} />
        </button>
        )}
        <span className={cx(
          'absolute start-3 top-3 rounded-full px-2.5 py-1 text-[11px] font-bold',
          missing.length === 0
            ? 'bg-emerald-500 text-white'
            : 'bg-white/85 text-ink-700 backdrop-blur dark:bg-black/40 dark:text-ink-100',
        )}>
          {missing.length === 0 ? t('ready') : t('missing_n', { n: missing.length })}
        </span>
      </div>
      <div className="flex flex-1 flex-col p-4">
        <div className="flex items-start justify-between gap-2">
          <h3 className="leading-snug font-bold">{mealName(meal, lang)}</h3>
          {meal.custom && <span className="mt-0.5 shrink-0 rounded-md bg-brand-50 px-1.5 py-0.5 text-[10px] font-bold text-brand-600 uppercase dark:bg-brand-500/15 dark:text-brand-300">{t('mine')}</span>}
        </div>
        <div className="mt-2 flex flex-wrap gap-x-3 gap-y-1">
          <Stat icon={<Clock className="size-3.5" />}>{t('minutes_short', { n: meal.minutes })}</Stat>
          <Stat icon={<Flame className="size-3.5" />}><span dir="ltr">{meal.estimated?.includes('calories') && '≈'}{meal.calories}</span></Stat>
          <Stat icon={<Dumbbell className="size-3.5" />}><span dir="ltr">{meal.estimated?.includes('protein') && '≈'}{meal.protein}g</span></Stat>
        </div>
        {missing.length > 0 && (
          <p className="mt-2 truncate text-xs text-ink-400">
            {t('need', { list: missing.map(k => ingredientLabel(k, meal, home, lang).name.toLowerCase()).join(', ') })}
          </p>
        )}
      </div>
    </motion.div>
  )
}
