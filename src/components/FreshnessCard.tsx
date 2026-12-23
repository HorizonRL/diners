import { Check, Leaf, X } from 'lucide-react'
import { useI18n } from '../i18n'
import { timeAgo } from '../i18n/l10n'
import { DAY } from '../lib/dates'
import { kitchenFreshness } from '../lib/freshness'
import { LEFTOVER } from '../lib/filters'
import { pantryName } from '../screens/Kitchen'
import { useApp } from '../state/AppContext'
import { useToast } from './Toast'
import { Button, Chip } from './ui'

/** Food to use first, and a quick check on things that have been around too long to trust the list. */
export function FreshnessCard({ now, uses, onUses }: { now: number; uses?: string | null; onUses: (key: string | null) => void }) {
  const app = useApp()
  const toast = useToast()
  const { t, lang } = useI18n()
  const { soon, check } = kitchenFreshness(app.home, now)
  if (!soon.length && !check.length) return null
  const c = check[0]?.item
  const when = (d: number) => (d === 0 ? t('soon_today') : d === 1 ? t('soon_tomorrow') : t('soon_days', { n: d }))

  return (
    <section className="card p-4 md:p-5">
      {soon.length > 0 && (
        <>
          <h2 className="flex items-center gap-2 font-bold"><Leaf className="size-4 text-amber-500" /> {t('soon_title')}</h2>
          <div className="no-scrollbar -mx-4 mt-3 flex gap-2 overflow-x-auto px-4 md:mx-0 md:flex-wrap md:px-0">
            {soon.map(({ item, days }) => (
              <Chip key={item.key} active={uses === item.key} onClick={() => onUses(uses === item.key ? null : item.key)}>
                {item.emoji} {pantryName(item, lang)} <span className="font-medium opacity-60">{when(days)}</span>
              </Chip>
            ))}
          </div>
        </>
      )}
      {c && (
        <div className={soon.length ? 'mt-4 border-t border-ink-100 pt-4 dark:border-white/8' : ''}>
          <div className="flex flex-wrap items-center gap-3">
            <span className="text-3xl">{c.emoji}</span>
            <div className="min-w-40 flex-1">
              <p className="font-bold">{t('check_title')}</p>
              <p className="text-sm text-ink-500 dark:text-ink-400">
                {pantryName(c, lang)}, {t('added_ago', { when: timeAgo(c.freshAt ?? c.addedAt, t) }).toLowerCase()}. {t('check_body')}
              </p>
            </div>
            <div className="flex gap-2">
              <Button size="sm" onClick={() => app.setUseBy(c.key, Date.now() + 2 * DAY)}><Check className="size-4" /> {t('check_good')}</Button>
              <Button size="sm" onClick={() => {
                app.removePantry(c.key)
                if (c.key.startsWith(LEFTOVER)) return toast.info(t('leftovers_done'))
                toast.info(t('removed_item', { name: pantryName(c, lang) }), { label: t('add_to_list'), run: () => app.addShopping([c]) })
              }}><X className="size-4" /> {t('check_gone')}</Button>
            </div>
          </div>
          {check.length > 1 && <p className="mt-2 text-xs text-ink-400">{t('check_more', { n: check.length - 1 })}</p>}
        </div>
      )}
    </section>
  )
}
