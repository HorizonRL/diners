import { AnimatePresence, motion } from 'motion/react'
import { ArrowLeft, ArrowRight, ListChecks, Timer, X } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { stockKey } from '../data/ingredients'
import { amountFor, formatAmount } from '../data/amounts'
import { useI18n } from '../i18n'
import { mealName, mealSteps } from '../i18n/l10n'
import { ingredientLabel } from '../lib/filters'
import { stepMinutes } from '../lib/stepTimer'
import { useApp } from '../state/AppContext'
import type { Meal } from '../types'
import { Button, IconButton, cx } from './ui'

const clock = (ms: number) => {
  const s = Math.max(0, Math.ceil(ms / 1000))
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`
}

/** Three short beeps. The audio context is made on the tap that starts a timer, which is when browsers allow sound. */
function beep(ctx: AudioContext | null) {
  if (!ctx) return
  for (let i = 0; i < 3; i++) {
    const osc = ctx.createOscillator()
    const gain = ctx.createGain()
    osc.frequency.value = 880
    gain.gain.value = 0.25
    osc.connect(gain).connect(ctx.destination)
    osc.start(ctx.currentTime + i * 0.45)
    osc.stop(ctx.currentTime + i * 0.45 + 0.25)
  }
}

/** One big step at a time, readable from the counter, with timers and the screen kept on. */
export function CookMode({ meal, servings, onClose, onDone }: { meal: Meal; servings: number; onClose: () => void; onDone: () => void }) {
  const app = useApp()
  const { t, lang, dir } = useI18n()
  const steps = mealSteps(meal, lang)
  const [i, setI] = useState(0)
  const [showList, setShowList] = useState(false)
  // step index -> when it ends. Kept while moving between steps, so the pasta can boil while you read on.
  const [timers, setTimers] = useState<Record<number, number>>({})
  const [now, setNow] = useState(Date.now)
  const audio = useRef<AudioContext | null>(null)
  const rung = useRef(new Set<number>())

  useEffect(() => {
    let lock: WakeLockSentinel | null = null
    let closed = false
    const ask = async () => {
      if (document.visibilityState !== 'visible') return
      try {
        const l = await navigator.wakeLock?.request('screen')
        if (closed) l?.release()
        else lock = l ?? null
      } catch { /* not supported or low battery: the screen just dims as usual */ }
    }
    ask()
    document.addEventListener('visibilitychange', ask)
    return () => { closed = true; document.removeEventListener('visibilitychange', ask); lock?.release(); audio.current?.close() }
  }, [])

  useEffect(() => {
    if (!Object.keys(timers).length) return
    const tick = () => {
      const n = Date.now()
      setNow(n)
      for (const end of Object.values(timers)) {
        if (end <= n && !rung.current.has(end)) {
          rung.current.add(end)
          beep(audio.current)
          navigator.vibrate?.([300, 150, 300, 150, 300])
        }
      }
    }
    const id = setInterval(tick, 500)
    return () => clearInterval(id)
  }, [timers])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') { e.stopImmediatePropagation(); onClose() } }
    // Capture, so Escape doesn't also close the recipe underneath.
    document.addEventListener('keydown', onKey, true)
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => { document.removeEventListener('keydown', onKey, true); document.body.style.overflow = prev }
  }, [onClose])

  const start = (step: number, min: number) => {
    try { audio.current ??= new AudioContext(); audio.current.resume() } catch { /* no sound */ }
    setNow(Date.now())
    setTimers(x => ({ ...x, [step]: Date.now() + min * 60_000 }))
  }
  const stop = (step: number) => setTimers(x => { const n = { ...x }; delete n[step]; return n })

  const min = stepMinutes(steps[i] ?? '')
  const end = timers[i]
  const last = i >= steps.length - 1
  const elsewhere = Object.entries(timers).filter(([k]) => Number(k) !== i)
  const Next = dir === 'rtl' ? ArrowLeft : ArrowRight
  const Back = dir === 'rtl' ? ArrowRight : ArrowLeft

  return (
    <motion.div
      role="dialog" aria-modal="true" aria-label={mealName(meal, lang)}
      initial={{ opacity: 0 }} animate={{ opacity: 1 }}
      className="fixed inset-0 z-[60] flex flex-col bg-[#faf8f5] dark:bg-ink-950"
    >
      <header className="flex items-center gap-2 px-4 pt-3">
        <span className="text-2xl">{meal.emoji}</span>
        <span className="min-w-0 flex-1 truncate font-bold">{mealName(meal, lang)}</span>
        <IconButton label={t('ingredients')} aria-pressed={showList} onClick={() => setShowList(s => !s)} className={cx(showList && 'bg-ink-900 text-white dark:bg-white dark:text-ink-900')}><ListChecks className="size-5" /></IconButton>
        <IconButton label={t('close')} onClick={onClose}><X className="size-5" /></IconButton>
      </header>
      <div className="mt-3 flex gap-1.5 px-5" aria-hidden>
        {steps.map((_, n) => <span key={n} className={cx('h-1.5 flex-1 rounded-full transition', n <= i ? 'bg-brand-500' : 'bg-ink-200 dark:bg-white/12')} />)}
      </div>

      <div className="mx-auto flex min-h-0 w-full max-w-2xl flex-1 flex-col justify-center overflow-y-auto px-6 py-6">
        {showList ? (
          <ul className="my-auto divide-y divide-ink-100 dark:divide-white/8">
            {[...meal.ingredients, ...(meal.optional ?? []).filter(k => stockKey(app.home?.pantry, k))].map(k => {
              const l = ingredientLabel(stockKey(app.home?.pantry, k) ?? k, meal, app.home, lang)
              const a = amountFor(meal, k, servings)
              return (
                <li key={k} className="flex items-center gap-3 py-3 text-lg font-semibold">
                  <span className="text-2xl">{l.emoji}</span><span className="flex-1">{l.name}</span>
                  {a && <span className="text-ink-500 dark:text-ink-300">{formatAmount(a, lang)}</span>}
                </li>
              )
            })}
          </ul>
        ) : (
          <AnimatePresence mode="wait" initial={false}>
            <motion.div key={i} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.14 }} className="my-auto">
              <p className="text-sm font-bold text-brand-600 dark:text-brand-300">{t('step_of', { i: i + 1, n: steps.length })}</p>
              <p className="mt-2 text-[1.75rem] leading-snug font-bold text-pretty md:text-4xl md:leading-snug">{steps[i]}</p>
              {min != null && (
                end ? (
                  <button onClick={() => stop(i)} className={cx('mt-8 flex h-16 items-center gap-3 rounded-2xl px-6 text-2xl font-extrabold text-white tabular-nums', end <= now ? 'bg-emerald-600' : 'bg-ink-900 dark:bg-white/12')}>
                    <Timer className="size-6" /> {end <= now ? t('timer_done') : <span dir="ltr">{clock(end - now)}</span>}
                    <X className="size-5 opacity-60" aria-label={t('timer_stop')} />
                  </button>
                ) : (
                  <Button size="lg" className="mt-8" onClick={() => start(i, min)}><Timer className="size-5" /> {t('timer_start', { n: min })}</Button>
                )
              )}
            </motion.div>
          </AnimatePresence>
        )}
      </div>

      {elsewhere.length > 0 && (
        <div className="flex flex-wrap justify-center gap-2 px-5 pb-3">
          {elsewhere.map(([k, e]) => (
            <button key={k} onClick={() => { setShowList(false); setI(Number(k)) }} className={cx('flex h-10 items-center gap-2 rounded-full px-4 text-sm font-bold text-white tabular-nums', e <= now ? 'bg-emerald-600' : 'bg-ink-900 dark:bg-white/12')}>
              <Timer className="size-4" /> {t('step_n', { n: Number(k) + 1 })} {e <= now ? t('timer_done') : <span dir="ltr">{clock(e - now)}</span>}
            </button>
          ))}
        </div>
      )}
      <footer className="mx-auto flex w-full max-w-2xl gap-2 px-5 pt-2 pb-5">
        <Button size="lg" disabled={i === 0} onClick={() => { setShowList(false); setI(n => n - 1) }} aria-label={t('back')}><Back className="size-5" /></Button>
        {last
          ? <Button size="lg" variant="primary" className="flex-1" onClick={onDone}>{t('we_cooked_it')}</Button>
          : <Button size="lg" variant="primary" className="flex-1" onClick={() => { if (showList) setShowList(false); else setI(n => n + 1) }}>{showList ? t('to_steps') : t('next_step')} <Next className="size-5" /></Button>}
      </footer>
    </motion.div>
  )
}
