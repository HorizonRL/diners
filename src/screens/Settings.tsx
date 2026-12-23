import { ExternalLink, Languages, LogOut, Monitor, Moon, RotateCcw, ShoppingCart, Sun } from 'lucide-react'
import { useEffect } from 'react'
import { DietEditor } from '../components/DietEditor'
import { Avatar, Button, Segmented } from '../components/ui'
import { BUILT_IN_MEALS } from '../data/meals'
import { useI18n, type Lang } from '../i18n'
import { mealName } from '../i18n/l10n'
import { supermarkitUrl } from '../integrations/supermarkit/client'
import { useSuperMarkit } from '../integrations/supermarkit/SuperMarkitProvider'
import { usePersistent } from '../lib/usePersistent'
import { useApp } from '../state/AppContext'
import { Toggle } from './Decide'

type Theme = 'system' | 'light' | 'dark'

export function applyTheme(t: Theme) {
  const dark = t === 'dark' || (t === 'system' && matchMedia('(prefers-color-scheme: dark)').matches)
  document.documentElement.classList.toggle('dark', dark)
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', dark ? '#0c0b0a' : '#ff5a1f')
}

export function useTheme() {
  const [theme, setTheme] = usePersistent<Theme>('diners-theme', 'system', localStorage)
  useEffect(() => {
    applyTheme(theme)
    if (theme !== 'system') return
    const mq = matchMedia('(prefers-color-scheme: dark)')
    const on = () => applyTheme('system')
    mq.addEventListener('change', on)
    return () => mq.removeEventListener('change', on)
  }, [theme])
  return [theme, setTheme] as const
}

export function Settings() {
  const app = useApp()
  const { t, lang, setLang } = useI18n()
  const [theme, setTheme] = useTheme()
  const bannedIds = Object.keys(app.profile?.banned ?? {}).filter(id => app.profile?.banned[id])
  const byId = new Map([...BUILT_IN_MEALS, ...Object.values(app.home?.customMeals ?? {})].map(m => [m.id, m]))
  const favCount = Object.values(app.profile?.favorites ?? {}).filter(Boolean).length

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <h1 className="text-3xl font-extrabold tracking-tight md:text-4xl">{t('settings')}</h1>

      <section className="card flex items-center gap-4 p-5">
        <Avatar name={app.user?.name ?? ''} photo={app.user?.photo} size={56} />
        <div className="min-w-0 flex-1">
          <p className="truncate text-lg font-bold">{app.user?.name}</p>
          <p className="truncate text-sm text-ink-500 dark:text-ink-400">{app.user?.email ?? t('demo_account')}</p>
          <p className="mt-1 text-xs text-ink-400">{t('settings_stats', { homes: app.homes.length, fav: favCount, hidden: bannedIds.length })}</p>
        </div>
        <Button variant="ghost" onClick={() => app.signOut()}><LogOut className="size-4" /> <span className="hidden sm:inline">{t('sign_out')}</span></Button>
      </section>

      <section className="card grid gap-5 p-5 sm:grid-cols-2">
        <div>
          <h2 className="flex items-center gap-2 font-bold"><Languages className="size-4" /> {t('language')}</h2>
          <Segmented<Lang>
            className="mt-3 w-full"
            value={lang}
            onChange={setLang}
            options={[{ value: 'he', label: 'עברית' }, { value: 'en', label: 'English' }]}
          />
        </div>
        <div>
          <h2 className="font-bold">{t('appearance')}</h2>
          <Segmented<Theme>
            className="mt-3 w-full"
            value={theme}
            onChange={setTheme}
            options={[
              { value: 'system', label: <span className="inline-flex items-center gap-1.5"><Monitor className="size-4" /> {t('theme_auto')}</span> },
              { value: 'light', label: <span className="inline-flex items-center gap-1.5"><Sun className="size-4" /> {t('theme_light')}</span> },
              { value: 'dark', label: <span className="inline-flex items-center gap-1.5"><Moon className="size-4" /> {t('theme_dark')}</span> },
            ]}
          />
        </div>
      </section>

      <section className="card p-5">
        <h2 className="font-bold">{t('diet_title')}</h2>
        <DietEditor />
      </section>

      <SuperMarkitCard />

      <section className="card p-5">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="font-bold">{t('not_for_me_section')}</h2>
            <p className="text-sm text-ink-500 dark:text-ink-400">{t('not_for_me_body')}</p>
          </div>
          {bannedIds.length > 1 && (
            <Button size="sm" variant="ghost" onClick={() => bannedIds.forEach(id => app.setBanned(id, false))}>{t('restore_all')}</Button>
          )}
        </div>
        {bannedIds.length === 0 ? (
          <p className="mt-4 rounded-2xl bg-ink-50 p-4 text-center text-sm text-ink-400 dark:bg-white/5">{t('nothing_hidden')}</p>
        ) : (
          <ul className="mt-4 divide-y divide-ink-100 dark:divide-white/6">
            {bannedIds.map(id => {
              const m = byId.get(id)
              return (
                <li key={id} className="flex items-center gap-3 py-3">
                  <span className="text-2xl">{m?.emoji ?? '🍽️'}</span>
                  <span className="flex-1 font-semibold">{m ? mealName(m, lang) : t('removed_meal')}</span>
                  <Button size="sm" onClick={() => app.setBanned(id, false)}><RotateCcw className="size-3.5" /> {t('restore')}</Button>
                </li>
              )
            })}
          </ul>
        )}
      </section>

      {app.mode === 'local' && (
        <section className="rounded-3xl border border-dashed border-brand-300 bg-brand-50 p-5 text-sm text-brand-900 dark:border-brand-500/30 dark:bg-brand-500/10 dark:text-brand-200">
          <p className="font-bold">{t('demo_title')}</p>
          <p className="mt-1">{t('demo_body')}</p>
        </section>
      )}

      <p className="pb-4 text-center text-xs text-ink-400">{t('footer')}</p>
    </div>
  )
}

function SuperMarkitCard() {
  const sm = useSuperMarkit()
  const { t } = useI18n()
  if (!sm.available) return null
  const here = !!sm.connectedEmail

  return (
    <section className="card p-5">
      <div className="flex items-start gap-4">
        <span className="flex size-12 shrink-0 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-600 dark:bg-emerald-500/15"><ShoppingCart className="size-6" /></span>
        <div className="min-w-0 flex-1">
          <h2 className="font-bold">{t('sm_name')}</h2>
          <p className="text-sm text-ink-500 dark:text-ink-400">
            {here ? t('sm_connected_as', { email: sm.connectedEmail! }) : sm.linked ? t('sm_reconnect_device') : t('sm_body')}
          </p>
        </div>
      </div>
      {here ? (
        <div className="mt-4 space-y-3">
          <label className="flex cursor-pointer items-center justify-between gap-4 rounded-2xl bg-ink-50 p-4 dark:bg-white/5">
            <span>
              <span className="block font-semibold">{t('sm_auto_popup')}</span>
              <span className="block text-sm text-ink-500 dark:text-ink-400">{t('sm_auto_popup_hint')}</span>
            </span>
            <Toggle checked={sm.autoPopup} onChange={sm.setAutoPopup} />
          </label>
          <div className="flex flex-wrap gap-2">
            <Button variant="dark" onClick={sm.openImport}>{t('sm_review')}{sm.pending.length > 0 && ` · ${sm.pending.length}`}</Button>
            <a href={supermarkitUrl} target="_blank" rel="noreferrer" className="inline-flex h-11 items-center gap-2 rounded-2xl px-4 text-sm font-semibold text-ink-700 hover:bg-ink-100 dark:text-ink-200 dark:hover:bg-white/8">
              <ExternalLink className="size-4" /> {t('sm_open')}
            </a>
            <Button variant="ghost" className="ms-auto" onClick={() => sm.disconnect()}>{t('sm_disconnect')}</Button>
          </div>
        </div>
      ) : (
        <Button variant="primary" className="mt-4 w-full" disabled={sm.connecting || sm.connectedEmail === undefined} onClick={sm.connect}>
          <ShoppingCart className="size-4" /> {sm.connecting ? t('sm_connecting') : t('sm_connect')}
        </Button>
      )}
    </section>
  )
}
