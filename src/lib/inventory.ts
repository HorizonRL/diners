import type { QtyUnit } from '../types'

export interface Qty { qty: number | null; unit: QtyUnit | null }

const round = (n: number) => Math.round(n * 1000) / 1000

/** Converts between units of the same kind (g<->kg, ml<->l); null if they don't convert. */
function convert(qty: number, from: QtyUnit, to: QtyUnit): number | null {
  if (from === to) return qty
  if (from === 'g' && to === 'kg') return qty / 1000
  if (from === 'kg' && to === 'g') return qty * 1000
  if (from === 'ml' && to === 'l') return qty / 1000
  if (from === 'l' && to === 'ml') return qty * 1000
  return null
}

/**
 * Adds a bought amount to what's at home. An untracked amount ("some") becomes the bought amount;
 * amounts in different, non-convertible units are replaced by the newest one.
 */
export function mergeQty(have: Qty, add: Qty): Qty {
  if (add.qty == null) return have
  if (have.qty == null || !have.unit || !add.unit) return { qty: add.qty, unit: add.unit ?? have.unit ?? 'unit' }
  const conv = convert(add.qty, add.unit, have.unit)
  if (conv == null) return { qty: add.qty, unit: add.unit }
  return { qty: round(have.qty + conv), unit: have.unit }
}

export const UNIT_LABELS: Record<QtyUnit, { en: string; he: string }> = {
  unit: { en: '', he: '' },
  kg: { en: 'kg', he: 'ק"ג' },
  g: { en: 'g', he: 'גר׳' },
  l: { en: 'L', he: 'ל׳' },
  ml: { en: 'ml', he: 'מ"ל' },
  pack: { en: 'pk', he: 'חב׳' },
}

export function formatQty(q: Qty, lang: 'en' | 'he'): string {
  if (q.qty == null) return ''
  const n = q.qty % 1 === 0 ? String(q.qty) : q.qty.toFixed(2).replace(/0+$/, '').replace(/\.$/, '')
  const u = q.unit ? UNIT_LABELS[q.unit][lang] : ''
  return u ? `${n} ${u}` : `×${n}`
}

/** Step for +/- buttons. */
export function qtyStep(unit: QtyUnit | null | undefined): number {
  if (unit === 'kg' || unit === 'l') return 0.5
  if (unit === 'g' || unit === 'ml') return 100
  return 1
}
