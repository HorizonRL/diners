import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import { useToast } from '../../components/Toast'
import { useI18n } from '../../i18n'
import { errText, useApp } from '../../state/AppContext'
import { connect as smConnect, disconnect as smDisconnect, isEmulator, supermarkitAvailable, watchConnection, watchReceipts } from './client'
import { ImportSheet } from './ImportSheet'
import { groupTrips, type Receipt, type Trip } from './receipts'

interface SuperMarkitState {
  available: boolean
  /** Email signed in to SuperMarkit on this device; undefined while loading. */
  connectedEmail: string | null | undefined
  /** Saved on the profile: connected on some device. */
  linked: boolean
  autoPopup: boolean
  /** Trips the active home hasn't added or skipped yet. */
  pending: Trip[]
  connecting: boolean
  connect(): Promise<void>
  disconnect(): Promise<void>
  setAutoPopup(on: boolean): void
  openImport(): void
}

const noop = async () => {}
const Ctx = createContext<SuperMarkitState>({
  available: false, connectedEmail: null, linked: false, autoPopup: false, pending: [], connecting: false,
  connect: noop, disconnect: noop, setAutoPopup: () => {}, openImport: () => {},
})

/** Receipts older than this, or from before connecting (minus a grace period), are never offered. */
const WINDOW_DAYS = 30
const GRACE_MS = 3 * 86400000
const LATER_KEY = 'diners-sm-later'

export function SuperMarkitProvider({ children }: { children: ReactNode }) {
  if (!supermarkitAvailable) return <>{children}</>
  return <Connected>{children}</Connected>
}

function Connected({ children }: { children: ReactNode }) {
  const app = useApp()
  const toast = useToast()
  const { t } = useI18n()
  const [connectedEmail, setConnectedEmail] = useState<string | null | undefined>(undefined)
  const [receipts, setReceipts] = useState<Receipt[]>([])
  const [open, setOpen] = useState(false)
  const [connecting, setConnecting] = useState(false)

  const link = app.profile?.integrations?.supermarkit ?? null
  const myEmail = (app.user?.email ?? (isEmulator ? 'demo@diners.test' : '')).toLowerCase()

  useEffect(() => watchConnection(setConnectedEmail), [])

  // Only read receipts when this device is signed in to SuperMarkit with the same account as Diners.
  useEffect(() => {
    setReceipts([])
    if (!connectedEmail || !myEmail || connectedEmail !== myEmail) return
    return watchReceipts(connectedEmail, WINDOW_DAYS, setReceipts, e => console.warn('SuperMarkit receipts:', e))
  }, [connectedEmail, myEmail])

  const pending = useMemo(() => {
    const handled = app.home?.purchaseImports ?? {}
    const from = (link?.connectedAt ?? 0) - GRACE_MS
    return groupTrips(receipts.filter(r => !handled[r.id] && r.finishedAt >= from && r.items.length > 0))
  }, [receipts, app.home?.purchaseImports, link?.connectedAt])

  const autoPopup = link?.autoPopup !== false

  // The popup: once per app open, when there's something new to add.
  useEffect(() => {
    if (!autoPopup || !pending.length || open) return
    const later = Number(sessionStorage.getItem(LATER_KEY) ?? 0)
    if (pending.every(p => p.finishedAt <= later)) return
    setOpen(true)
  }, [pending, autoPopup, open])

  const connect = useCallback(async () => {
    if (!app.user || !myEmail) return
    setConnecting(true)
    try {
      const email = await smConnect(myEmail, app.user.name)
      if (email !== myEmail) {
        await smDisconnect()
        throw new Error('sm_mismatch')
      }
      await app.setProfileField(['integrations', 'supermarkit'], { email, connectedAt: link?.connectedAt ?? Date.now(), autoPopup: link?.autoPopup ?? true })
      toast.success(t('sm_connected_toast'))
    } catch (e) {
      const code = (e as { code?: string }).code
      if (code !== 'auth/popup-closed-by-user' && code !== 'auth/cancelled-popup-request') toast.error(errText(e, t))
    } finally {
      setConnecting(false)
    }
  }, [app, myEmail, link, toast, t])

  const value = useMemo<SuperMarkitState>(() => ({
    available: true,
    connectedEmail,
    linked: !!link,
    autoPopup,
    pending,
    connecting,
    connect,
    async disconnect() {
      await smDisconnect()
      await app.setProfileField(['integrations', 'supermarkit'], null)
    },
    setAutoPopup(on) {
      if (link) void app.setProfileField(['integrations', 'supermarkit', 'autoPopup'], on)
    },
    openImport: () => setOpen(true),
  }), [connectedEmail, link, autoPopup, pending, connecting, connect, app])

  const close = () => {
    sessionStorage.setItem(LATER_KEY, String(Math.max(0, ...pending.map(p => p.finishedAt))))
    setOpen(false)
  }

  return (
    <Ctx.Provider value={value}>
      {children}
      <ImportSheet open={open} trips={pending} onClose={close} />
    </Ctx.Provider>
  )
}

export const useSuperMarkit = () => useContext(Ctx)
