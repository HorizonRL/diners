import { AnimatePresence, motion } from 'motion/react'
import { CalendarCheck, Check, ChefHat, CircleHelp, Clock, Dices, Flame, Heart, Leaf, Microwave, RefreshCw, ShoppingBasket, Sparkles } from 'lucide-react'
import type { ReactNode } from 'react'
import { useI18n } from '../i18n'
import { foodName, mealName, reasonText } from '../i18n/l10n'
import type { Ranked, Reason } from '../lib/rank'
import { foodInfo, useApp } from '../state/AppContext'
import type { Meal } from '../types'
import { useToast } from './Toast'
import { cx } from './ui'

const ICONS: Record<Reason['id'], ReactNode> = {
  planned: <CalendarCheck />, leftover: <Microwave />, soon: <Leaf />, ready: <Check />, check: <CircleHelp />, missing: <ShoppingBasket />,
  favorite: <Heart />, ours: <ChefHat />, ago: <RefreshCw />, new: <Sparkles />, quick: <Clock />,
}

/** Puts a meal's missing ingredients on the home's shopping list. */
export function useAddMissing() {
  const app = useApp()
  const toast = useToast()
  const { t } = useI18n()
  return (meal: Meal, keys: string[]) => {
    app.addShopping(keys.map(k => foodInfo(k, app.home, meal)), meal.id)
    toast.success(t('added_to_list'))
  }
}

/** The best few after the pick, one per category so they're real alternatives and not three kinds of eggs. */
export function runnersUp(list: Ranked[], n = 3): Ranked[] {
  const seen = new Set(list.slice(0, 1).map(e => e.meal.category))
  const out: Ranked[] = []
  for (const e of list.slice(1)) {
    if (out.length === n) break
    if (seen.has(e.meal.category)) continue
    seen.add(e.meal.category)
    out.push(e)
  }
  return out.length ? out : list.slice(1, 1 + n)
}

/** One answer to "what are we eating?", with the reasons, a way to say no, and a few runners-up. */
export function PickCard({ list, onOpen, onPass, onDice, children }: {
  list: Ranked[]
  onOpen: (m: Meal) => void
  onPass: (m: Meal) => void
  onDice: () => void
  children: ReactNode
}) {
  const app = useApp()
  const { t, lang, arrow } = useI18n()
  const addMissing = useAddMissing()
  const pick = list[0]
  const m = pick?.meal
  const others = runnersUp(list)
  const toBuy = pick?.missing.filter(k => !app.home?.shopping?.[k]) ?? []

  return (
    <section className="relative overflow-hidden rounded-[2rem] bg-ink-900 p-5 text-white md:p-7 dark:bg-ink-850 dark:ring-1 dark:ring-white/8">
      <div className="pointer-events-none absolute -end-16 -top-24 size-72 rounded-full bg-brand-500/40 blur-3xl" />
      <div className="pointer-events-none absolute -start-10 -bottom-28 size-64 rounded-full bg-amber-400/20 blur-3xl" />
      <div className="relative">
        {children}
        {!pick || !m ? (
          <div className="py-10 text-center">
            <p className="text-lg font-bold">{t('pick_none_title')}</p>
            <p className="mt-1 text-sm text-white/60">{t('pick_none_body')}</p>
          </div>
        ) : (
          <>
            <AnimatePresence mode="wait" initial={false}>
              <motion.div
                key={m.id}
                data-testid="pick"
                initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }}
                transition={{ duration: 0.16 }}
                className="mt-5 flex items-start gap-4 md:items-center md:gap-7"
              >
                <button onClick={() => onOpen(m)} aria-hidden tabIndex={-1} className="flex size-20 shrink-0 items-center justify-center rounded-3xl bg-white/10 text-5xl md:size-36 md:rounded-[1.75rem] md:text-8xl">
                  {m.emoji}
                </button>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold text-brand-300">{pick.reasons[0]?.id === 'planned' ? t('pick_planned') : t('pick_now')}</p>
                  <h2 className="mt-0.5 text-2xl leading-tight font-extrabold tracking-tight text-balance md:text-4xl">{mealName(m, lang)}</h2>
                  <p className="mt-2 flex items-center gap-4 text-sm font-medium text-white/60">
                    <span className="inline-flex items-center gap-1"><Clock className="size-4" /> {t('minutes', { n: m.minutes })}</span>
                    <span className="inline-flex items-center gap-1"><Flame className="size-4" /> <span dir="ltr">{m.estimated?.includes('calories') && '≈'}{m.calories}</span> {t('kcal')}</span>
                  </p>
                  <ul className="mt-3 flex flex-col gap-1.5">
                    {pick.reasons.filter(r => r.id !== 'planned' && r.id !== 'quick').slice(0, 3).map(r => (
                      <li key={r.id} className={cx(
                        'flex items-center gap-2 text-[15px] font-medium [&_svg]:size-4 [&_svg]:shrink-0',
                        r.id === 'soon' ? 'text-amber-300' : r.id === 'ready' ? 'text-emerald-300' : 'text-white/85',
                      )}>
                        {ICONS[r.id]} {reasonText(r, m, app.home, lang, t)}
                      </li>
                    ))}
                  </ul>
                </div>
              </motion.div>
            </AnimatePresence>

            <div className="mt-6 flex flex-wrap gap-2">
              <button onClick={() => onOpen(m)} className="flex h-13 flex-1 items-center justify-center gap-2 rounded-2xl bg-brand-500 px-6 font-bold whitespace-nowrap transition hover:bg-brand-400 active:scale-[0.97] md:flex-none">
                {t(m.leftoverOf ? 'pick_reheat' : 'pick_make')} {arrow}
              </button>
              <button onClick={() => onPass(m)} disabled={list.length < 2} className="flex h-13 flex-1 items-center justify-center gap-2 rounded-2xl bg-white/12 px-5 font-semibold whitespace-nowrap transition hover:bg-white/20 active:scale-[0.97] disabled:opacity-40 md:flex-none">
                <RefreshCw className="size-4" /> {t('pick_other')}
              </button>
              <button onClick={onDice} aria-label={t('pick_dice')} title={t('pick_dice')} className="flex size-13 items-center justify-center rounded-2xl bg-white/12 transition hover:bg-white/20 active:scale-[0.97]">
                <Dices className="size-5" />
              </button>
              {toBuy.length > 0 && (
                <button onClick={() => addMissing(m, toBuy)} className="flex h-13 w-full items-center justify-center gap-2 rounded-2xl border border-white/20 px-5 text-sm font-semibold transition hover:bg-white/10 active:scale-[0.97] md:w-auto">
                  <ShoppingBasket className="size-4 shrink-0" />
                  <span className="truncate">{toBuy.length === 1 ? t('add_missing_one', { name: foodName(toBuy[0], app.home, lang, m) }) : t('add_missing_many', { n: toBuy.length })}</span>
                </button>
              )}
            </div>

            {others.length > 0 && (
              <div className="mt-6 border-t border-white/10 pt-4">
                <p className="text-sm font-semibold text-white/50">{t('pick_or')}</p>
                <div className="mt-2 grid grid-cols-1 gap-1 md:grid-cols-3 md:gap-2">
                  {others.map(o => (
                    <button key={o.meal.id} onClick={() => onOpen(o.meal)} className="-mx-2 flex min-w-0 items-center gap-3 rounded-2xl p-2 text-start transition hover:bg-white/8 md:mx-0">
                      <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-white/10 text-2xl">{o.meal.emoji}</span>
                      <span className="min-w-0">
                        <span className="block truncate font-semibold">{mealName(o.meal, lang)}</span>
                        {o.reasons[0] && <span className="block truncate text-xs text-white/55">{reasonText(o.reasons[0], o.meal, app.home, lang, t)}</span>}
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </section>
  )
}
