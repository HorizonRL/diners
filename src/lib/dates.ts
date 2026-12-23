export const DAY = 86_400_000

/** Local calendar date as YYYY-MM-DD. */
export function dayKey(d: Date | number = Date.now()): string {
  const x = new Date(d)
  return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}-${String(x.getDate()).padStart(2, '0')}`
}

/** The next `n` calendar days starting today, as local noon (safe across clock changes). */
export function nextDays(n: number, from: number = Date.now()): Date[] {
  const x = new Date(from)
  return Array.from({ length: n }, (_, i) => new Date(x.getFullYear(), x.getMonth(), x.getDate() + i, 12))
}

/** Whole calendar days between two moments (yesterday evening -> this morning = 1). */
export function daysBetween(a: number, b: number): number {
  const mid = (t: number) => { const d = new Date(t); return Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) }
  return Math.round((mid(b) - mid(a)) / DAY)
}
