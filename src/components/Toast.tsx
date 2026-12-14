import { AnimatePresence, motion } from 'motion/react'
import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react'

type Kind = 'success' | 'error' | 'info'
interface ToastItem { id: number; kind: Kind; text: string; action?: { label: string; run: () => void } }

interface ToastApi {
  success(text: string, action?: ToastItem['action']): void
  error(text: string): void
  info(text: string, action?: ToastItem['action']): void
}

const Ctx = createContext<ToastApi | null>(null)
let nextId = 1

export function ToastProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<ToastItem[]>([])

  const push = useCallback((kind: Kind, text: string, action?: ToastItem['action']) => {
    const id = nextId++
    setItems(list => [...list.slice(-2), { id, kind, text, action }])
    setTimeout(() => setItems(list => list.filter(t => t.id !== id)), action ? 5000 : 3200)
  }, [])

  const api = useMemo<ToastApi>(() => ({
    success: (t, a) => push('success', t, a),
    error: t => push('error', t),
    info: (t, a) => push('info', t, a),
  }), [push])

  return (
    <Ctx.Provider value={api}>
      {children}
      <div className="pointer-events-none fixed inset-x-0 bottom-24 z-[100] flex flex-col items-center gap-2 px-4 md:bottom-6">
        <AnimatePresence>
          {items.map(t => (
            <motion.div
              key={t.id}
              layout
              initial={{ opacity: 0, y: 16, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 8, scale: 0.96 }}
              className={`pointer-events-auto flex max-w-md items-center gap-3 rounded-2xl px-4 py-3 text-sm font-medium shadow-xl ${
                t.kind === 'error' ? 'bg-red-600 text-white' : 'bg-ink-900 text-white dark:bg-white dark:text-ink-900'
              }`}
            >
              <span>{t.text}</span>
              {t.action && (
                <button
                  className="rounded-lg px-2 py-1 font-semibold text-brand-400 hover:bg-white/10 dark:text-brand-600 dark:hover:bg-black/5"
                  onClick={() => { t.action!.run(); setItems(list => list.filter(x => x.id !== t.id)) }}
                >
                  {t.action.label}
                </button>
              )}
            </motion.div>
          ))}
        </AnimatePresence>
      </div>
    </Ctx.Provider>
  )
}

export function useToast() {
  const v = useContext(Ctx)
  if (!v) throw new Error('useToast outside provider')
  return v
}
