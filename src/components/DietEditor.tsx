import { X } from 'lucide-react'
import { useState } from 'react'
import { INGREDIENT_MAP, searchIngredients } from '../data/ingredients'
import { useI18n } from '../i18n'
import { useApp } from '../state/AppContext'
import type { Diet } from '../types'
import { Chip, cx, inputClass } from './ui'

const KINDS = [['kosher', '✡️'], ['vegetarian', '🌱'], ['vegan', '🌿']] as const

/** What this person does and doesn't eat. Saves as you go. */
export function DietEditor() {
  const app = useApp()
  const { t, lang } = useI18n()
  const [q, setQ] = useState('')
  const diet: Diet = app.profile?.diet ?? {}
  const avoid = Object.keys(diet.avoid ?? {}).filter(k => diet.avoid![k])
  const setAvoid = (keys: string[]) => app.setDiet({ ...diet, avoid: Object.fromEntries(keys.map(k => [k, true])) })
  const found = searchIngredients(q, 6).filter(i => !avoid.includes(i.key))
  const name = (k: string) => (lang === 'he' ? INGREDIENT_MAP[k]?.he : INGREDIENT_MAP[k]?.name) ?? k

  return (
    <div>
      <p className="text-sm text-ink-500 dark:text-ink-400">{t('diet_body')}</p>
      <div className="mt-4 flex flex-wrap gap-2">
        {KINDS.map(([id, emoji]) => (
          <Chip key={id} active={!!diet[id]} onClick={() => app.setDiet({ ...diet, [id]: !diet[id] })}>{emoji} {t(`diet_${id}`)}</Chip>
        ))}
      </div>
      <h3 className="mt-5 mb-2 text-sm font-bold">{t('diet_avoid')}</h3>
      {avoid.length > 0 && (
        <div className="mb-3 flex flex-wrap gap-2">
          {avoid.map(k => (
            <Chip key={k} active onClick={() => setAvoid(avoid.filter(x => x !== k))}>
              {INGREDIENT_MAP[k]?.emoji} {name(k)} <X className="size-4" aria-label={t('remove')} />
            </Chip>
          ))}
        </div>
      )}
      <input value={q} onChange={e => setQ(e.target.value)} placeholder={t('diet_avoid_ph')} aria-label={t('diet_avoid_ph')} className={cx(inputClass)} />
      {q.trim() && found.length > 0 && (
        <div className="mt-2 flex flex-wrap gap-2">
          {found.map(i => <Chip key={i.key} onClick={() => { setAvoid([...avoid, i.key]); setQ('') }}>{i.emoji} {name(i.key)}</Chip>)}
        </div>
      )}
      <p className="mt-3 text-xs text-ink-500 dark:text-ink-400">{t('diet_note')}</p>
    </div>
  )
}
