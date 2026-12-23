import { AnimatePresence, motion } from 'motion/react'
import { Check, ChevronDown, Home as HomeIcon, Plus, Refrigerator, Settings as SettingsIcon, ShoppingBasket, Sparkles, UtensilsCrossed } from 'lucide-react'
import { useState } from 'react'
import { Avatar, cx } from './components/ui'
import { usePersistent } from './lib/usePersistent'
import { Decide } from './screens/Decide'
import { Homes } from './screens/Homes'
import { Kitchen } from './screens/Kitchen'
import { Login } from './screens/Login'
import { Meals } from './screens/Meals'
import { Shop } from './screens/Shop'
import { Settings, useTheme } from './screens/Settings'
import { useApp } from './state/AppContext'
import { useI18n } from './i18n'
import type { StringKey } from './i18n/strings'

export type Tab = 'decide' | 'kitchen' | 'shop' | 'meals' | 'homes' | 'settings'

const NAV: { id: Tab; label: StringKey; icon: typeof Sparkles }[] = [
  { id: 'decide', label: 'nav_decide', icon: Sparkles },
  { id: 'kitchen', label: 'nav_kitchen', icon: Refrigerator },
  { id: 'shop', label: 'nav_shop', icon: ShoppingBasket },
  { id: 'meals', label: 'nav_meals', icon: UtensilsCrossed },
  { id: 'homes', label: 'nav_homes', icon: HomeIcon },
  { id: 'settings', label: 'nav_settings', icon: SettingsIcon },
]

export default function App() {
  useTheme()
  const app = useApp()
  const { t } = useI18n()
  const [tab, setTab] = usePersistent<Tab>('diners-tab', 'decide')

  if (app.user === undefined || (app.user && !app.ready)) return <Splash />
  if (!app.user) return <Login />

  const toBuy = Object.values(app.home?.shopping ?? {}).filter(i => !i.done).length
  const go = (t: Tab) => { setTab(t); window.scrollTo({ top: 0 }) }

  return (
    <div className="min-h-dvh md:flex">
      {/* Desktop sidebar */}
      <aside className="sticky top-0 hidden h-dvh w-64 shrink-0 flex-col border-e border-ink-100 px-4 py-6 md:flex dark:border-white/6">
        <div className="flex items-center gap-2.5 px-2">
          <img src="/icon.svg" alt="" className="size-9 rounded-xl" />
          <span className="text-xl font-extrabold tracking-tight">Diners</span>
        </div>
        <div className="mt-6"><HomeSwitcher onManage={() => go('homes')} /></div>
        <nav className="mt-6 space-y-1">
          {NAV.map(n => (
            <button
              key={n.id}
              onClick={() => go(n.id)}
              className={cx(
                'relative flex h-11 w-full items-center gap-3 rounded-2xl px-3 text-sm font-semibold transition',
                tab === n.id ? 'text-ink-900 dark:text-white' : 'text-ink-500 hover:bg-ink-100/60 hover:text-ink-800 dark:text-ink-400 dark:hover:bg-white/5 dark:hover:text-ink-100',
              )}
            >
              {tab === n.id && <motion.span layoutId="nav-pill" className="absolute inset-0 rounded-2xl bg-white shadow-soft dark:bg-white/8" transition={{ type: 'spring', bounce: 0.2, duration: 0.4 }} />}
              <n.icon className={cx('relative size-5', tab === n.id && 'text-brand-500')} />
              <span className="relative">{t(n.label)}</span>
              {n.id === 'shop' && toBuy > 0 && <span className="relative ms-auto text-xs font-bold text-ink-400">{toBuy}</span>}
            </button>
          ))}
        </nav>
        <div className="mt-auto flex items-center gap-3 rounded-2xl px-2 py-2">
          <Avatar name={app.user.name} photo={app.user.photo} size={34} />
          <div className="min-w-0">
            <p className="truncate text-sm font-bold">{app.user.name}</p>
            <p className="truncate text-xs text-ink-400">{app.mode === 'local' ? t('demo_mode') : app.user.email}</p>
          </div>
        </div>
      </aside>

      {/* Mobile top bar */}
      <div className="sticky top-0 z-30 flex items-center justify-between gap-3 border-b border-ink-100/80 bg-[#faf8f5]/85 px-4 py-2.5 backdrop-blur-xl md:hidden dark:border-white/6 dark:bg-ink-950/85">
        <img src="/icon.svg" alt="Diners" className="size-8 rounded-lg" />
        <div className="min-w-0 flex-1"><HomeSwitcher compact onManage={() => go('homes')} /></div>
        <button onClick={() => go('settings')} aria-label={t('nav_settings')}><Avatar name={app.user.name} photo={app.user.photo} size={32} /></button>
      </div>

      <main className="mx-auto w-full min-w-0 max-w-6xl flex-1 px-4 pt-5 pb-32 md:px-8 md:pt-10 md:pb-16">
        <motion.div key={tab} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.2 }}>
            {!app.home && tab !== 'homes' && tab !== 'settings' ? (
              <NoHome onGo={() => go('homes')} />
            ) : tab === 'decide' ? <Decide go={go} />
              : tab === 'kitchen' ? <Kitchen />
              : tab === 'shop' ? <Shop />
              : tab === 'meals' ? <Meals />
              : tab === 'homes' ? <Homes />
              : <Settings />}
        </motion.div>
      </main>

      {/* Mobile tab bar. Settings is behind the avatar in the top bar. */}
      <nav className="fixed inset-x-0 bottom-0 z-40 border-t border-ink-100/80 bg-[#faf8f5]/90 pb-safe backdrop-blur-xl md:hidden dark:border-white/6 dark:bg-ink-950/90">
        <div className="mx-auto flex max-w-md">
          {NAV.filter(n => n.id !== 'settings').map(n => (
            <button key={n.id} onClick={() => go(n.id)} className={cx('relative flex flex-1 flex-col items-center gap-1 pt-2.5 pb-1 text-[11px] font-semibold transition', tab === n.id ? 'text-ink-900 dark:text-white' : 'text-ink-400')}>
              <span className={cx('flex h-8 w-14 items-center justify-center rounded-full transition', tab === n.id && 'bg-brand-500 text-white')}>
                <n.icon className="size-5" />
              </span>
              {n.id === 'shop' && toBuy > 0 && <span className="absolute start-1/2 top-1.5 ms-2 flex h-4.5 min-w-4.5 items-center justify-center rounded-full bg-ink-900 px-1 text-[10px] font-bold text-white ring-2 ring-[#faf8f5] dark:bg-white dark:text-ink-900 dark:ring-ink-950">{toBuy}</span>}
              {t(n.label)}
            </button>
          ))}
        </div>
      </nav>
    </div>
  )
}

function HomeSwitcher({ compact, onManage }: { compact?: boolean; onManage: () => void }) {
  const app = useApp()
  const { t } = useI18n()
  const [open, setOpen] = useState(false)
  const h = app.home
  return (
    <div className="relative">
      <button
        onClick={() => setOpen(o => !o)}
        className={cx(
          'flex w-full items-center gap-2.5 rounded-2xl text-start transition',
          compact ? 'mx-auto max-w-56 justify-center px-2 py-1.5 hover:bg-ink-100 dark:hover:bg-white/8' : 'card p-2.5 hover:shadow-lift',
        )}
      >
        <span className={cx('flex shrink-0 items-center justify-center rounded-xl bg-brand-50 dark:bg-brand-500/15', compact ? 'size-7 text-base' : 'size-10 text-xl')}>{h?.emoji ?? '🏠'}</span>
        <span className={cx('min-w-0', !compact && 'flex-1')}>
          {!compact && <span className="block text-[11px] font-bold tracking-wide text-ink-400 uppercase">{t('home_label')}</span>}
          <span className="block truncate text-sm font-bold">{h?.name ?? t('no_home')}</span>
        </span>
        <ChevronDown className={cx('size-4 shrink-0 text-ink-400 transition', open && 'rotate-180')} />
      </button>
      <AnimatePresence>
        {open && (
          <>
            <div className="fixed inset-0 z-40" onClick={() => setOpen(false)} />
            <motion.div
              initial={{ opacity: 0, y: -6, scale: 0.98 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: -6, scale: 0.98 }}
              transition={{ duration: 0.15 }}
              className={cx('absolute z-50 mt-2 w-72 rounded-3xl bg-white p-2 shadow-lift dark:bg-ink-800', compact ? 'left-1/2 -translate-x-1/2' : 'start-0')}
            >
              {app.homes.map(x => (
                <button key={x.id} onClick={() => { app.switchHome(x.id); setOpen(false) }} className="flex w-full items-center gap-3 rounded-2xl p-2.5 text-start hover:bg-ink-50 dark:hover:bg-white/6">
                  <span className="flex size-9 items-center justify-center rounded-xl bg-brand-50 text-lg dark:bg-brand-500/15">{x.emoji}</span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-bold">{x.name}</span>
                    <span className="block text-xs text-ink-400">{x.memberIds.length > 1 ? t('members_foods', { members: x.memberIds.length, foods: Object.keys(x.pantry).length }) : t('members_foods_one', { foods: Object.keys(x.pantry).length })}</span>
                  </span>
                  {x.id === h?.id && <Check className="size-4 text-brand-500" />}
                </button>
              ))}
              <button onClick={() => { setOpen(false); onManage() }} className="mt-1 flex w-full items-center gap-3 rounded-2xl border-t border-ink-100 p-2.5 text-sm font-semibold text-ink-600 hover:bg-ink-50 dark:border-white/8 dark:text-ink-300 dark:hover:bg-white/6">
                <span className="flex size-9 items-center justify-center rounded-xl bg-ink-100 dark:bg-white/8"><Plus className="size-4" /></span>
                {t('manage_homes')}
              </button>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </div>
  )
}

function NoHome({ onGo }: { onGo: () => void }) {
  const { t } = useI18n()
  return (
    <div className="flex flex-col items-center py-20 text-center">
      <div className="text-6xl">🏠</div>
      <h1 className="mt-4 text-2xl font-extrabold">{t('no_home_title')}</h1>
      <p className="mt-2 max-w-sm text-ink-500">{t('no_home_body')}</p>
      <button onClick={onGo} className="mt-6 h-12 rounded-2xl bg-brand-500 px-6 font-bold text-white">{t('go_to_homes')}</button>
    </div>
  )
}

function Splash() {
  return (
    <div className="flex min-h-dvh items-center justify-center">
      <motion.img
        src="/icon.svg"
        alt="Loading Diners"
        className="size-16 rounded-2xl"
        animate={{ scale: [1, 1.08, 1] }}
        transition={{ duration: 1.2, repeat: Infinity }}
      />
    </div>
  )
}
