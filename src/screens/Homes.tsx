import { Check, Copy, Crown, DoorOpen, LogIn, Pencil, Plus, RefreshCw, Share2, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { useToast } from '../components/Toast'
import { Avatar, Button, Field, Sheet, cx, inputClass } from '../components/ui'
import { useApp } from '../state/AppContext'
import type { Home } from '../types'
import { useI18n } from '../i18n'
import { errText } from '../state/AppContext'

const HOME_EMOJIS = ['🏠', '🏡', '🏢', '🏖️', '🏕️', '🌆', '❤️', '👨‍👩‍👧', '🧑‍🤝‍🧑', '🐶', '🌵', '⭐']

export function Homes() {
  const app = useApp()
  const { t } = useI18n()
  const [creating, setCreating] = useState(false)
  const [joining, setJoining] = useState(false)
  const [editing, setEditing] = useState<Home | null>(null)

  return (
    <div className="space-y-6">
      <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-sm font-semibold text-ink-500 dark:text-ink-400">{t('homes_sub')}</p>
          <h1 className="mt-0.5 text-3xl font-extrabold tracking-tight md:text-4xl">{t('homes')}</h1>
        </div>
        <div className="flex gap-2">
          <Button onClick={() => setJoining(true)}><LogIn className="size-4" /> {t('join')}</Button>
          <Button variant="primary" onClick={() => setCreating(true)}><Plus className="size-4" /> {t('new_home')}</Button>
        </div>
      </header>

      <div className="grid gap-4 md:grid-cols-2">
        {app.homes.map(h => {
          const active = h.id === app.home?.id
          return (
            <div key={h.id} className={cx('card p-5 transition', active && 'ring-2 ring-brand-500')}>
              <div className="flex items-start gap-4">
                <span className="flex size-14 shrink-0 items-center justify-center rounded-2xl bg-brand-50 text-3xl dark:bg-brand-500/15">{h.emoji}</span>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <h3 className="truncate text-lg font-bold">{h.name}</h3>
                    {active && <span className="rounded-full bg-brand-500 px-2 py-0.5 text-[10px] font-bold tracking-wide text-white uppercase">{t('active')}</span>}
                  </div>
                  <p className="text-sm text-ink-500 dark:text-ink-400">
                    {t('home_stats', { foods: Object.keys(h.pantry).length, appliances: Object.values(h.appliances).filter(Boolean).length, meals: Object.keys(h.customMeals).length })}
                  </p>
                  <div className="mt-3 flex -space-x-2">
                    {h.memberIds.map(id => <Avatar key={id} name={h.members[id]?.name ?? '?'} photo={h.members[id]?.photo} size={30} />)}
                  </div>
                </div>
              </div>
              <div className="mt-5 flex gap-2">
                {!active && <Button variant="dark" size="sm" onClick={() => app.switchHome(h.id)}><Check className="size-4" /> {t('switch_here')}</Button>}
                <Button size="sm" onClick={() => setEditing(h)}>{active ? <><Share2 className="size-4" /> {t('share_manage')}</> : t('manage')}</Button>
              </div>
            </div>
          )
        })}
        {app.homes.length === 0 && (
          <div className="card p-8 text-center md:col-span-2">
            <div className="text-4xl">🏠</div>
            <p className="mt-3 font-bold">{t('no_homes_title')}</p>
            <p className="text-sm text-ink-500">{t('no_homes_body')}</p>
          </div>
        )}
      </div>

      <CreateHome open={creating} onClose={() => setCreating(false)} />
      <JoinHome open={joining} onClose={() => setJoining(false)} />
      <ManageHome home={editing ? app.homes.find(h => h.id === editing.id) ?? null : null} onClose={() => setEditing(null)} />
    </div>
  )
}

function EmojiRow({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  return (
    <div className="flex flex-wrap gap-1.5">
      {HOME_EMOJIS.map(e => (
        <button key={e} type="button" onClick={() => onChange(e)} className={cx('flex size-11 items-center justify-center rounded-2xl text-xl transition', value === e ? 'bg-ink-900 dark:bg-white' : 'bg-white shadow-soft hover:bg-ink-100 dark:bg-white/5')}>
          {e}
        </button>
      ))}
    </div>
  )
}

function CreateHome({ open, onClose }: { open: boolean; onClose: () => void }) {
  const app = useApp()
  const toast = useToast()
  const { t } = useI18n()
  const [name, setName] = useState('')
  const [emoji, setEmoji] = useState('🏡')
  const [busy, setBusy] = useState(false)
  const submit = async () => {
    if (!name.trim()) return
    setBusy(true)
    try { await app.createHome(name.trim(), emoji); setName(''); onClose() } catch (e) { toast.error(errText(e, t)) } finally { setBusy(false) }
  }
  return (
    <Sheet open={open} onClose={onClose} title={t('new_home')} footer={<Button variant="primary" className="w-full" disabled={!name.trim() || busy} onClick={submit}>{t('create_home')}</Button>}>
      <div className="space-y-5 pt-2">
        <Field label={t('name')}><input autoFocus className={inputClass} value={name} onChange={e => setName(e.target.value)} onKeyDown={e => e.key === 'Enter' && submit()} placeholder={t('home_name_ph')} maxLength={40} /></Field>
        <Field label={t('icon')}><EmojiRow value={emoji} onChange={setEmoji} /></Field>
        <p className="text-sm text-ink-500">{t('new_home_note')}</p>
      </div>
    </Sheet>
  )
}

function JoinHome({ open, onClose }: { open: boolean; onClose: () => void }) {
  const app = useApp()
  const toast = useToast()
  const { t } = useI18n()
  const [code, setCode] = useState('')
  const [busy, setBusy] = useState(false)
  const submit = async () => {
    setBusy(true)
    try { await app.joinHome(code); setCode(''); onClose() } catch (e) { toast.error(errText(e, t)) } finally { setBusy(false) }
  }
  return (
    <Sheet open={open} onClose={onClose} title={t('join_home')} footer={<Button variant="primary" className="w-full" disabled={code.trim().length < 6 || busy} onClick={submit}>{t('join')}</Button>}>
      <div className="space-y-3 pt-2">
        <p className="text-sm text-ink-500 dark:text-ink-400">{t('join_body')}</p>
        <input
          autoFocus
          className={cx(inputClass, 'h-16 text-center font-mono text-2xl font-bold tracking-[0.3em] uppercase')}
          value={code}
          onChange={e => setCode(e.target.value.toUpperCase())}
          onKeyDown={e => e.key === 'Enter' && submit()}
          placeholder="ABCD2345"
          maxLength={12}
        />
        {app.mode === 'local' && <p className="text-xs text-ink-400">{t('join_demo_note')}</p>}
      </div>
    </Sheet>
  )
}

function ManageHome({ home, onClose }: { home: Home | null; onClose: () => void }) {
  const app = useApp()
  const toast = useToast()
  const { t } = useI18n()
  const [renaming, setRenaming] = useState(false)
  const [name, setName] = useState('')
  const [busy, setBusy] = useState(false)
  const isActive = home?.id === app.home?.id
  const link = home?.inviteCode ? `${location.origin}/?join=${home.inviteCode}` : ''

  const makeCode = async () => {
    if (!home) return
    setBusy(true)
    try { await app.createInvite() } catch (e) { toast.error(errText(e, t)) } finally { setBusy(false) }
  }
  const copy = async (text: string, what: string) => {
    try { await navigator.clipboard.writeText(text); toast.success(t('copied', { what })) } catch { toast.error(t('copy_failed')) }
  }
  const share = async () => {
    if (navigator.share) {
      try { await navigator.share({ title: t('share_title'), text: t('share_text', { name: home?.name ?? '' }), url: link }) } catch { /* cancelled */ }
    } else copy(link, t('link'))
  }

  return (
    <Sheet open={!!home} onClose={() => { setRenaming(false); onClose() }} title={home ? `${home.emoji} ${home.name}` : ''}>
      {home && (
        <div className="space-y-7 pt-2">
          {isActive ? (
            <section>
              <h3 className="text-sm font-extrabold tracking-wide uppercase">{t('invite_people')}</h3>
              <p className="mt-1 text-sm text-ink-500 dark:text-ink-400">{t('invite_body')}</p>
              {home.inviteCode ? (
                <div className="mt-4 rounded-3xl bg-ink-900 p-5 text-white dark:bg-white/6">
                  <p className="text-xs font-bold tracking-widest text-white/50 uppercase">{t('invite_code')}</p>
                  <div className="mt-1 flex items-center justify-between gap-2">
                    <span dir="ltr" className="font-mono text-3xl font-bold tracking-[0.2em]">{home.inviteCode}</span>
                    <button onClick={() => copy(home.inviteCode!, t('code'))} className="flex size-10 items-center justify-center rounded-full bg-white/10 hover:bg-white/20" aria-label={t('copy_code')}><Copy className="size-4" /></button>
                  </div>
                  <div className="mt-4 flex gap-2">
                    <Button variant="primary" className="flex-1" onClick={share}><Share2 className="size-4" /> {t('share_link')}</Button>
                    <button onClick={makeCode} disabled={busy} title={t('new_code_title')} className="flex size-11 items-center justify-center rounded-2xl bg-white/10 hover:bg-white/20"><RefreshCw className={cx('size-4', busy && 'animate-spin')} /></button>
                  </div>
                </div>
              ) : (
                <Button variant="primary" className="mt-4 w-full" disabled={busy} onClick={makeCode}><Share2 className="size-4" /> {t('create_invite')}</Button>
              )}
            </section>
          ) : (
            <Button variant="dark" className="w-full" onClick={() => app.switchHome(home.id)}>{t('switch_to_invite')}</Button>
          )}

          <section>
            <h3 className="mb-3 text-sm font-extrabold tracking-wide uppercase">{t('members_n', { n: home.memberIds.length })}</h3>
            <ul className="space-y-2">
              {home.memberIds.map(id => (
                <li key={id} className="flex items-center gap-3 rounded-2xl bg-white p-3 shadow-soft dark:bg-white/5">
                  <Avatar name={home.members[id]?.name ?? t('member')} photo={home.members[id]?.photo} />
                  <span className="flex-1 font-semibold">{home.members[id]?.name ?? t('member')}{id === app.user?.uid && <span className="text-ink-400"> {t('you')}</span>}</span>
                  {id === home.ownerId && <Crown className="size-4 text-amber-500" aria-label={t('created_home')} />}
                </li>
              ))}
            </ul>
          </section>

          <section>
            <h3 className="mb-3 text-sm font-extrabold tracking-wide uppercase">{t('details')}</h3>
            {renaming ? (
              <div className="space-y-3">
                <input autoFocus className={inputClass} value={name} onChange={e => setName(e.target.value)} maxLength={40} />
                <EmojiRow value={home.emoji} onChange={e => app.updateHome({ emoji: e })} />
                <Button variant="dark" onClick={() => { if (name.trim()) app.updateHome({ name: name.trim() }); setRenaming(false) }}>{t('save')}</Button>
              </div>
            ) : (
              <Button onClick={() => { setName(home.name); setRenaming(true) }}><Pencil className="size-4" /> {t('rename')}</Button>
            )}
          </section>

          <section className="flex flex-wrap gap-2 border-t border-ink-100 pt-5 dark:border-white/8">
            <Button variant="danger" onClick={async () => {
              if (!confirm(home.memberIds.length > 1 ? t('leave_confirm', { name: home.name }) : t('leave_last_confirm', { name: home.name }))) return
              await app.leaveHome(home).catch(e => toast.error(errText(e, t)))
              onClose()
            }}>
              <DoorOpen className="size-4" /> {t('leave_home')}
            </Button>
            {home.ownerId === app.user?.uid && home.memberIds.length > 1 && (
              <Button variant="danger" onClick={async () => {
                if (!confirm(t('delete_home_confirm', { name: home.name, n: home.memberIds.length }))) return
                await app.deleteHome(home).catch(e => toast.error(errText(e, t)))
                onClose()
              }}>
                <Trash2 className="size-4" /> {t('delete_for_all')}
              </Button>
            )}
          </section>
        </div>
      )}
    </Sheet>
  )
}
