/** Minutes to time in a recipe step, or null. A range uses its lower end, so you look before it's overdone. */
export function stepMinutes(step: string): number | null {
  const m = /(\d+)(?:\s*[–-]\s*\d+)?\s*(?:more\s+)?(?:min\b|minutes?\b|ה?דקות|דק׳)/i.exec(step)
  if (m) return Number(m[1])
  return /(?:^|\s)(?:a minute|(?<!חביתה )דקה)(?=$|[\s,.])/i.test(step) ? 1 : null
}
