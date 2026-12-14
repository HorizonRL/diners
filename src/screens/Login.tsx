import { motion } from 'motion/react'
import { useState } from 'react'
import { useApp } from '../state/AppContext'
import { useI18n } from '../i18n'

const FLOATERS = ['🍝', '🥑', '🍳', '🌮', '🍜', '🥗', '🍕', '🥞', '🍣', '🥙']

export function Login() {
  const app = useApp()
  const { t, lang, setLang } = useI18n()
  const [busy, setBusy] = useState(false)
  const hasInvite = !!sessionStorage.getItem('diners-pending-join')

  return (
    <div className="relative flex min-h-dvh flex-col overflow-hidden bg-ink-900 text-white">
      <div className="pointer-events-none absolute -end-40 -top-40 size-[36rem] rounded-full bg-brand-500/40 blur-[120px]" />
      <div className="pointer-events-none absolute -start-40 -bottom-48 size-[30rem] rounded-full bg-amber-400/20 blur-[120px]" />
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        {FLOATERS.map((e, i) => (
          <motion.span
            key={i}
            className="absolute text-4xl opacity-70 md:text-5xl"
            style={{ left: `${(i * 37) % 92 + 2}%`, top: `${(i * 53) % 80 + 6}%` }}
            animate={{ y: [0, -14, 0], rotate: [0, i % 2 ? 8 : -8, 0] }}
            transition={{ duration: 4 + (i % 4), repeat: Infinity, ease: 'easeInOut', delay: i * 0.3 }}
          >
            {e}
          </motion.span>
        ))}
      </div>

      <button onClick={() => setLang(lang === 'he' ? 'en' : 'he')} className="absolute end-4 top-4 z-20 rounded-full bg-white/10 px-4 py-2 text-sm font-semibold backdrop-blur hover:bg-white/20">
        {lang === 'he' ? 'English' : 'עברית'}
      </button>
      <div className="relative z-10 flex flex-1 flex-col items-center justify-center px-6 text-center">
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6 }} className="max-w-md rounded-[2.5rem] bg-ink-900/60 px-8 py-10 backdrop-blur-xl ring-1 ring-white/10">
          <img src="/icon.svg" alt="" className="mx-auto size-16 rounded-2xl shadow-lg" />
          <h1 className="mt-6 text-5xl font-extrabold tracking-tight">Diners</h1>
          <p className="mt-3 text-lg text-white/70">
            {t('login_tagline_q')}<br />
            <span className="text-white">{t('login_tagline_a')}</span>
          </p>
          <ul className="mt-6 space-y-2 text-start text-sm text-white/70">
            <li>{t('login_point1')}</li>
            <li>{t('login_point2')}</li>
            <li>{t('login_point3')}</li>
          </ul>
          {hasInvite && <p className="mt-6 rounded-2xl bg-brand-500/20 px-4 py-3 text-sm font-semibold text-brand-200">{t('login_invited')}</p>}
          <button
            disabled={busy}
            onClick={async () => { setBusy(true); try { await app.signIn() } finally { setBusy(false) } }}
            className="mt-8 flex h-14 w-full items-center justify-center gap-3 rounded-2xl bg-white text-base font-bold text-ink-900 shadow-xl transition hover:bg-ink-100 active:scale-[0.98] disabled:opacity-60"
          >
            {app.mode === 'firebase' ? (
              <>
                <svg className="size-5" viewBox="0 0 48 48" aria-hidden><path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z"/><path fill="#FF3D00" d="m6.3 14.7 6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z"/><path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-7.9l-6.5 5C9.5 39.6 16.2 44 24 44z"/><path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z"/></svg>
                {t('login_google')}
              </>
            ) : (
              <>{t('login_demo')}</>
            )}
          </button>
          {app.mode === 'local' && (
            <p className="mt-3 text-xs text-white/40">{t('login_demo_note')}</p>
          )}
        </motion.div>
      </div>
    </div>
  )
}
