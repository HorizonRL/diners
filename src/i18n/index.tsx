import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import { en, he, type StringKey } from './strings'

export type Lang = 'en' | 'he'
const KEY = 'diners-lang'

function initialLang(): Lang {
  try {
    const saved = localStorage.getItem(KEY)
    if (saved === 'en' || saved === 'he') return saved
  } catch { /* ignore */ }
  return navigator.language?.toLowerCase().startsWith('he') ? 'he' : 'en'
}

type Vars = Record<string, string | number>
export type T = (key: StringKey, vars?: Vars) => string

function format(s: string, vars?: Vars) {
  if (!vars) return s
  return s.replace(/\{(\w+)\}/g, (_, k) => (vars[k] !== undefined ? String(vars[k]) : `{${k}}`))
}

interface I18n {
  lang: Lang
  setLang(l: Lang): void
  t: T
  dir: 'ltr' | 'rtl'
  /** "→" in English, "←" in Hebrew. */
  arrow: string
}

const Ctx = createContext<I18n | null>(null)

export function I18nProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Lang>(initialLang)
  const setLang = useCallback((l: Lang) => {
    setLangState(l)
    try { localStorage.setItem(KEY, l) } catch { /* ignore */ }
  }, [])

  useEffect(() => {
    document.documentElement.lang = lang
    document.documentElement.dir = lang === 'he' ? 'rtl' : 'ltr'
  }, [lang])

  const value = useMemo<I18n>(() => {
    const table = lang === 'he' ? he : en
    return {
      lang,
      setLang,
      t: (key, vars) => format(table[key] ?? en[key] ?? key, vars),
      dir: lang === 'he' ? 'rtl' : 'ltr',
      arrow: lang === 'he' ? '←' : '→',
    }
  }, [lang, setLang])

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}

export function useI18n() {
  const v = useContext(Ctx)
  if (!v) throw new Error('useI18n outside provider')
  return v
}
