import { Check, PartyPopper, Share2, Vote, X } from 'lucide-react'
import { BUILT_IN_MEALS } from '../data/meals'
import { useI18n } from '../i18n'
import { mealName } from '../i18n/l10n'
import { activePoll, tally } from '../lib/planning'
import type { Ranked } from '../lib/rank'
import { useApp } from '../state/AppContext'
import type { Meal } from '../types'
import { runnersUp } from './PickCard'
import { useToast } from './Toast'
import { Avatar, Button, IconButton, cx } from './ui'

/** Deciding together: everyone at home ticks what they'd eat, and the shared answer shows up for all of them. */
export function PollCard({ list, now, onOpen }: { list: Ranked[]; now: number; onOpen: (m: Meal) => void }) {
  const app = useApp()
  const toast = useToast()
  const { t, lang } = useI18n()
  const home = app.home
  const poll = activePoll(home, now)
  if (!home || !app.user) return null

  if (!poll) {
    if (home.memberIds.length < 2 || list.length < 2) return null
    return (
      <section className="card flex flex-wrap items-center gap-3 p-4 md:p-5">
        <span className="flex size-11 shrink-0 items-center justify-center rounded-2xl bg-brand-50 text-brand-500 dark:bg-brand-500/15"><Vote className="size-5" /></span>
        <div className="min-w-40 flex-1">
          <p className="font-bold">{t('poll_start_title')}</p>
          <p className="text-sm text-ink-500 dark:text-ink-400">{t('poll_start_body')}</p>
        </div>
        <Button variant="dark" onClick={() => app.startPoll([list[0], ...runnersUp(list)].map(e => e.meal.id))}>{t('poll_start')}</Button>
      </section>
    )
  }

  const meals = new Map([...BUILT_IN_MEALS, ...Object.values(home.customMeals)].map(m => [m.id, m]))
  const { rows, voted, match } = tally(poll, home.memberIds)
  const mine = poll.votes?.[app.user.uid]?.picks
  const options = Object.entries(poll.options).sort((a, b) => a[1] - b[1]).map(([id]) => meals.get(id)).filter((m): m is Meal => !!m)
  const lead = voted.length > 1 && rows[0]?.voters.length ? rows[0].voters.length : Infinity
  const winner = match ? meals.get(match) : undefined

  const share = async () => {
    const text = t('poll_share_text')
    try {
      if (navigator.share) await navigator.share({ text, url: location.origin })
      else { await navigator.clipboard.writeText(`${text} ${location.origin}`); toast.success(t('copied', { what: t('link') })) }
    } catch { /* closed the share sheet */ }
  }

  return (
    <section className="card p-4 md:p-5">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold">{t('poll_title')}</h2>
          <p className="text-sm text-ink-500 dark:text-ink-400">{t('poll_body')} {t('poll_status', { n: voted.length, total: home.memberIds.length })}</p>
        </div>
        <IconButton label={t('poll_end')} onClick={app.endPoll} className="-me-2 -mt-1"><X className="size-5" /></IconButton>
      </div>

      {winner && (
        <button onClick={() => onOpen(winner)} className="mt-3 flex w-full items-center gap-3 rounded-2xl bg-emerald-600 p-3 text-start font-bold text-white transition active:scale-[0.99]">
          <PartyPopper className="size-5 shrink-0" /> {t('poll_match', { name: mealName(winner, lang) })}
        </button>
      )}

      <ul className="mt-3 grid grid-cols-1 gap-2 md:grid-cols-2">
        {options.map(m => {
          const on = !!mine?.includes(m.id)
          const voters = rows.find(r => r.mealId === m.id)!.voters
          return (
            <li key={m.id} className={cx('flex items-center gap-2 rounded-2xl p-1.5 pe-3 transition', on ? 'bg-brand-50 dark:bg-brand-500/15' : 'bg-ink-50 dark:bg-white/5')}>
              <button
                role="checkbox"
                aria-checked={on}
                aria-label={mealName(m, lang)}
                onClick={() => app.vote(on ? mine!.filter(x => x !== m.id) : [...(mine ?? []), m.id])}
                className="flex size-11 shrink-0 items-center justify-center"
              >
                <span className={cx('flex size-6 items-center justify-center rounded-lg border-2 transition', on ? 'border-brand-500 bg-brand-500 text-white' : 'border-ink-300 dark:border-white/25')}>
                  {on && <Check className="size-4" strokeWidth={3} />}
                </span>
              </button>
              <button onClick={() => onOpen(m)} className="flex min-w-0 flex-1 items-center gap-2 text-start">
                <span className="text-2xl">{m.emoji}</span>
                <span className={cx('truncate font-semibold', voters.length === lead && 'text-brand-600 dark:text-brand-300')}>{mealName(m, lang)}</span>
              </button>
              <span className="flex shrink-0 -space-x-2 rtl:space-x-reverse">
                {voters.map(id => <Avatar key={id} name={home.members[id]?.name ?? '?'} photo={home.members[id]?.photo} size={24} />)}
              </span>
            </li>
          )
        })}
      </ul>
      <div className="mt-3 flex flex-wrap gap-2">
        <Button size="sm" variant={mine && !mine.length ? 'dark' : 'secondary'} onClick={() => app.vote([])}>{t('poll_none')}</Button>
        <Button size="sm" variant="ghost" onClick={share}><Share2 className="size-4" /> {t('poll_share')}</Button>
      </div>
    </section>
  )
}
