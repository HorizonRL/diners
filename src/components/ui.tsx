import { AnimatePresence, motion } from 'motion/react'
import { X } from 'lucide-react'
import { useEffect, type ButtonHTMLAttributes, type ReactNode } from 'react'
import { useI18n } from '../i18n'

export function cx(...c: (string | false | null | undefined)[]) {
  return c.filter(Boolean).join(' ')
}

type Variant = 'primary' | 'secondary' | 'ghost' | 'danger' | 'dark'
const variants: Record<Variant, string> = {
  primary: 'bg-brand-500 text-white hover:bg-brand-600 shadow-[0_6px_20px_-6px_rgb(255_90_31/0.6)]',
  secondary: 'bg-ink-100 text-ink-900 hover:bg-ink-200 dark:bg-white/8 dark:text-ink-50 dark:hover:bg-white/12',
  ghost: 'text-ink-700 hover:bg-ink-100 dark:text-ink-200 dark:hover:bg-white/8',
  danger: 'bg-red-50 text-red-700 hover:bg-red-100 dark:bg-red-500/10 dark:text-red-400 dark:hover:bg-red-500/20',
  dark: 'bg-ink-900 text-white hover:bg-ink-800 dark:bg-white dark:text-ink-900 dark:hover:bg-ink-100',
}

export function Button({
  variant = 'secondary', size = 'md', className, children, ...rest
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant; size?: 'sm' | 'md' | 'lg' }) {
  return (
    <button
      {...rest}
      className={cx(
        'inline-flex items-center justify-center gap-2 rounded-2xl font-semibold transition active:scale-[0.97] disabled:opacity-50 disabled:active:scale-100',
        size === 'sm' && 'h-9 px-3 text-sm', size === 'md' && 'h-11 px-4 text-sm', size === 'lg' && 'h-14 px-6 text-base',
        variants[variant], className,
      )}
    >
      {children}
    </button>
  )
}

export function IconButton({ className, children, label, ...rest }: ButtonHTMLAttributes<HTMLButtonElement> & { label: string }) {
  return (
    <button
      aria-label={label}
      title={label}
      {...rest}
      className={cx('inline-flex size-10 items-center justify-center rounded-full text-ink-600 transition hover:bg-ink-100 active:scale-95 dark:text-ink-300 dark:hover:bg-white/10', className)}
    >
      {children}
    </button>
  )
}

export function Chip({
  active, onClick, children, className, size = 'md',
}: { active?: boolean; onClick?: () => void; children: ReactNode; className?: string; size?: 'sm' | 'md' }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={cx(
        'inline-flex shrink-0 items-center gap-1.5 rounded-full border font-semibold whitespace-nowrap transition active:scale-95',
        size === 'md' ? 'h-10 px-4 text-sm' : 'h-8 px-3 text-xs',
        active
          ? 'border-ink-900 bg-ink-900 text-white dark:border-white dark:bg-white dark:text-ink-900'
          : 'border-ink-200 bg-white text-ink-700 hover:border-ink-300 dark:border-white/10 dark:bg-white/5 dark:text-ink-200 dark:hover:border-white/20',
        className,
      )}
    >
      {children}
    </button>
  )
}

export function Segmented<T extends string>({
  value, onChange, options, className,
}: { value: T; onChange: (v: T) => void; options: { value: T; label: ReactNode }[]; className?: string }) {
  return (
    <div className={cx('inline-flex rounded-2xl bg-ink-100 p-1 dark:bg-white/6', className)}>
      {options.map(o => (
        <button
          key={o.value}
          type="button"
          onClick={() => onChange(o.value)}
          className={cx(
            'relative flex-1 rounded-xl px-3 py-2 text-sm font-semibold whitespace-nowrap transition',
            value === o.value ? 'text-ink-900 dark:text-white' : 'text-ink-500 hover:text-ink-800 dark:text-ink-400 dark:hover:text-ink-100',
          )}
        >
          {value === o.value && (
            <motion.span layoutId={`seg-${options.map(x => x.value).join()}`} className="absolute inset-0 rounded-xl bg-white shadow-sm dark:bg-white/12" transition={{ type: 'spring', bounce: 0.2, duration: 0.4 }} />
          )}
          <span className="relative">{o.label}</span>
        </button>
      ))}
    </div>
  )
}

/** Bottom sheet on mobile, centered dialog on desktop. */
export function Sheet({
  open, onClose, children, title, wide, footer,
}: { open: boolean; onClose: () => void; children: ReactNode; title?: ReactNode; wide?: boolean; footer?: ReactNode }) {
  const { t } = useI18n()
  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    document.addEventListener('keydown', onKey)
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => { document.removeEventListener('keydown', onKey); document.body.style.overflow = prev }
  }, [open, onClose])

  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-50 flex items-end justify-center md:items-center md:p-6">
          <motion.div
            className="absolute inset-0 bg-ink-950/40 backdrop-blur-[2px]"
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            onClick={onClose}
          />
          <motion.div
            role="dialog"
            aria-modal="true"
            initial={{ y: 40, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 40, opacity: 0 }}
            transition={{ type: 'spring', bounce: 0.15, duration: 0.45 }}
            className={cx(
              'relative flex max-h-[92dvh] w-full flex-col overflow-hidden rounded-t-[2rem] bg-[#faf8f5] shadow-2xl md:rounded-[2rem] dark:bg-ink-900',
              wide ? 'md:max-w-2xl' : 'md:max-w-lg',
            )}
          >
            <div className="mx-auto mt-2.5 h-1.5 w-10 rounded-full bg-ink-200 md:hidden dark:bg-white/15" />
            {title !== undefined && (
              <div className="flex items-center justify-between gap-4 px-6 pt-4 pb-2 md:pt-6">
                <h2 className="text-xl font-bold tracking-tight">{title}</h2>
                <IconButton label={t('close')} onClick={onClose} className="-me-2"><X className="size-5" /></IconButton>
              </div>
            )}
            <div className="min-h-0 flex-1 overflow-y-auto px-6 pb-6">{children}</div>
            {footer && <div className="border-t border-ink-100 px-6 py-4 pb-safe dark:border-white/8">{footer}</div>}
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  )
}

export function Avatar({ name, photo, size = 36, className }: { name: string; photo?: string | null; size?: number; className?: string }) {
  const initials = name.split(' ').map(s => s[0]).slice(0, 2).join('').toUpperCase()
  return photo ? (
    <img src={photo} alt={name} referrerPolicy="no-referrer" width={size} height={size} className={cx('rounded-full object-cover ring-2 ring-white dark:ring-ink-900', className)} style={{ width: size, height: size }} />
  ) : (
    <span
      className={cx('inline-flex items-center justify-center rounded-full bg-gradient-to-br from-brand-300 to-brand-600 font-bold text-white ring-2 ring-white dark:ring-ink-900', className)}
      style={{ width: size, height: size, fontSize: size * 0.38 }}
    >
      {initials || '🙂'}
    </span>
  )
}

export function Empty({ emoji, title, children, action }: { emoji: string; title: string; children?: ReactNode; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-center px-6 py-14 text-center">
      <div className="mb-4 flex size-20 items-center justify-center rounded-[1.75rem] bg-white text-4xl shadow-soft dark:bg-white/6">{emoji}</div>
      <h3 className="text-lg font-bold">{title}</h3>
      {children && <p className="mt-1 max-w-sm text-sm text-ink-500 dark:text-ink-400">{children}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  )
}

export function Field({ label, children, hint }: { label: string; children: ReactNode; hint?: string }) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-xs font-bold tracking-wide text-ink-500 uppercase dark:text-ink-400">{label}</span>
      {children}
      {hint && <span className="mt-1 block text-xs text-ink-400">{hint}</span>}
    </label>
  )
}

export const inputClass =
  'h-12 w-full rounded-2xl border border-ink-200 bg-white px-4 text-[15px] font-medium outline-none transition placeholder:text-ink-400 focus:border-brand-400 focus:ring-4 focus:ring-brand-500/15 dark:border-white/10 dark:bg-white/5 dark:focus:border-brand-500'

export function Stat({ icon, children }: { icon: ReactNode; children: ReactNode }) {
  return (
    <span className="inline-flex items-center gap-1 text-xs font-semibold text-ink-500 dark:text-ink-400">
      {icon}
      {children}
    </span>
  )
}
