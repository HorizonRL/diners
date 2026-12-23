import { AnimatePresence, motion } from 'motion/react'
import { Clock, Dumbbell, Flame, RefreshCw, ThumbsDown, X } from 'lucide-react'
import { useCallback, useEffect, useRef, useState } from 'react'
import { pickRandom } from '../lib/filters'
import type { Ranked } from '../lib/rank'
import { useApp } from '../state/AppContext'
import type { Meal } from '../types'
import { tintFor } from './MealCard'
import { useToast } from './Toast'
import { Button, Stat, cx } from './ui'
import { useI18n } from '../i18n'
import { mealName } from '../i18n/l10n'

/** Full-screen "slot machine" that lands on a random meal from the current filters. */
export function Surprise({ open, pool, onClose, onOpenMeal }: {
  open: boolean
  pool: Ranked[]
  onClose: () => void
  onOpenMeal: (m: Meal) => void
}) {
  const app = useApp()
  const toast = useToast()
  const { t, lang, arrow } = useI18n()
  const [current, setCurrent] = useState<Ranked | null>(null)
  const [spinning, setSpinning] = useState(false)
  const timer = useRef<number | null>(null)
  const poolRef = useRef(pool)
  poolRef.current = pool

  const spin = useCallback((excludeId?: string) => {
    const list = poolRef.current
    if (!list.length) { setCurrent(null); return }
    const final = pickRandom(list, excludeId)
    setSpinning(true)
    let ticks = 0
    const total = Math.min(14, list.length > 1 ? 14 : 1)
    const step = () => {
      ticks++
      if (ticks >= total) {
        setCurrent(final)
        setSpinning(false)
        return
      }
      setCurrent(list[Math.floor(Math.random() * list.length)])
      timer.current = window.setTimeout(step, 40 + ticks * ticks * 1.6)
    }
    step()
  }, [])

  useEffect(() => {
    if (open) spin()
    return () => { if (timer.current) clearTimeout(timer.current) }
  }, [open, spin])

  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
      if (e.key === ' ' && !spinning) { e.preventDefault(); spin(current?.meal.id) }
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [open, onClose, spin, spinning, current])

  const ban = () => {
    if (!current) return
    const m = current.meal
    app.setBanned(m.id, true)
    toast.info(t('wont_be_suggested', { name: `${m.emoji} ${mealName(m, lang)}` }), { label: t('undo'), run: () => app.setBanned(m.id, false) })
    poolRef.current = poolRef.current.filter(e => e.meal.id !== m.id)
    spin(m.id)
  }

  const m = current?.meal

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className="fixed inset-0 z-50 flex items-center justify-center bg-ink-950/60 p-4 backdrop-blur-md"
          initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
          onClick={onClose}
        >
          <motion.div
            initial={{ scale: 0.9, y: 20 }} animate={{ scale: 1, y: 0 }} exit={{ scale: 0.95, opacity: 0 }}
            transition={{ type: 'spring', bounce: 0.3, duration: 0.5 }}
            onClick={e => e.stopPropagation()}
            className="relative w-full max-w-sm overflow-hidden rounded-[2.25rem] bg-[#faf8f5] shadow-2xl dark:bg-ink-900"
          >
            <button onClick={onClose} aria-label={t('close')} className="absolute end-4 top-4 z-10 flex size-9 items-center justify-center rounded-full bg-white/80 backdrop-blur dark:bg-black/40">
              <X className="size-4" />
            </button>
            {!m ? (
              <div className="p-10 text-center">
                <div className="text-5xl">🤷</div>
                <p className="mt-4 font-bold">{t('nothing_matches')}</p>
                <p className="mt-1 text-sm text-ink-500">{t('nothing_matches_body')}</p>
                <Button className="mt-6" onClick={onClose}>{t('back')}</Button>
              </div>
            ) : (
              <>
                <div className={cx('flex h-60 items-center justify-center bg-gradient-to-br', tintFor(m.category))}>
                  <motion.span
                    key={m.id + String(spinning)}
                    initial={spinning ? { y: -30, opacity: 0.4 } : { scale: 0.6, rotate: -12 }}
                    animate={spinning ? { y: 0, opacity: 1 } : { scale: 1, rotate: 0 }}
                    transition={spinning ? { duration: 0.08 } : { type: 'spring', bounce: 0.6, duration: 0.6 }}
                    className={cx('text-[7.5rem] drop-shadow-lg', spinning && 'blur-[1px]')}
                  >
                    {m.emoji}
                  </motion.span>
                </div>
                <div className="p-6 text-center">
                  <p className="text-xs font-bold tracking-[0.2em] text-brand-500 uppercase">{spinning ? t('picking') : t('how_about')}</p>
                  <h2 className="mt-1 text-[1.75rem] leading-tight font-extrabold tracking-tight">{mealName(m, lang)}</h2>
                  <div className={cx('mt-3 flex justify-center gap-4 transition', spinning && 'opacity-0')}>
                    <Stat icon={<Clock className="size-3.5" />}>{t('minutes', { n: m.minutes })}</Stat>
                    <Stat icon={<Flame className="size-3.5" />}>{m.calories} {t('kcal')}</Stat>
                    <Stat icon={<Dumbbell className="size-3.5" />}>{m.protein}g</Stat>
                  </div>
                  <p className={cx('mt-2 h-5 text-sm font-semibold transition', spinning && 'opacity-0', current!.missing.length ? 'text-ink-400' : 'text-emerald-600')}>
                    {current!.missing.length === 0 ? t('have_everything') : current!.missing.length === 1 ? t('missing_ingredients_one') : t('missing_ingredients_many', { n: current!.missing.length })}
                  </p>
                  <div className="mt-6 grid grid-cols-[auto_1fr] gap-2">
                    <Button variant="secondary" size="lg" disabled={spinning} onClick={ban} aria-label={t('not_for_me')} title={t('not_for_me_title')} className="px-4">
                      <ThumbsDown className="size-5" />
                    </Button>
                    <Button variant="dark" size="lg" disabled={spinning} onClick={() => spin(m.id)}>
                      <RefreshCw className={cx('size-5', spinning && 'animate-spin')} /> {t('another_one')}
                    </Button>
                  </div>
                  <Button variant="primary" size="lg" disabled={spinning} className="mt-2 w-full" onClick={() => { onClose(); onOpenMeal(m) }}>
                    {t('lets_make_it')} {arrow}
                  </Button>
                </div>
              </>
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
