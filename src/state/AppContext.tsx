import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { backend } from '../lib/getBackend'
import { firstName } from '../lib/backend'
import { BUILT_IN_MEALS } from '../data/meals'
import { allMeals } from '../lib/filters'
import { mergeQty } from '../lib/inventory'
import type { AppUser, Home, Meal, PantryItem, Profile, QtyUnit } from '../types'
import { useToast } from '../components/Toast'
import { useI18n, type T } from '../i18n'
import { en } from '../i18n/strings'

/** Items coming in from a shopping trip, already mapped to the kitchen. */
export interface IncomingItem {
  key: string
  name: string
  emoji: string
  location: PantryItem['location']
  category: PantryItem['category']
  qty: number | null
  unit: QtyUnit | null
}

interface AppState {
  user: AppUser | null | undefined // undefined = still loading
  profile: Profile | null
  homes: Home[]
  home: Home | null
  meals: Meal[]
  ready: boolean
  mode: 'firebase' | 'local'
  signIn(): Promise<void>
  signOut(): Promise<void>
  // home
  switchHome(id: string): void
  createHome(name: string, emoji: string): Promise<void>
  updateHome(patch: { name?: string; emoji?: string }): void
  createInvite(): Promise<string>
  joinHome(code: string): Promise<void>
  leaveHome(home: Home): Promise<void>
  deleteHome(home: Home): Promise<void>
  // kitchen
  addPantry(item: Omit<PantryItem, 'addedAt' | 'addedBy'>): void
  removePantry(key: string): void
  movePantry(key: string, location: PantryItem['location']): void
  setPantryQty(key: string, qty: number | null, unit?: QtyUnit | null): void
  toggleAppliance(id: string): void
  /** After cooking: removes what ran out and takes one off counted items that were used. */
  cooked(ranOut: string[], usedOne: string[]): void
  /** Adds a shopping trip to a home's kitchen and remembers that the home handled that receipt. */
  importPurchase(homeId: string, receiptIds: string[], items: IncomingItem[]): Promise<void>
  skipPurchase(homeId: string, receiptIds: string[]): Promise<void>
  // meals
  saveMeal(meal: Meal): void
  deleteMeal(id: string): void
  toggleFavorite(id: string): void
  setBanned(id: string, banned: boolean): void
  // profile
  setProfileField(path: string[], value: unknown): Promise<void>
}

const Ctx = createContext<AppState | null>(null)

const JOIN_KEY = 'diners-pending-join'

/** Error messages thrown with a string key are translated; anything else is shown as is. */
export function errText(e: unknown, t: T): string {
  const msg = (e as Error)?.message ?? String(e)
  return msg in en ? t(msg as keyof typeof en) : msg
}

export function AppProvider({ children }: { children: ReactNode }) {
  const toast = useToast()
  const { t } = useI18n()
  const tRef = useRef(t)
  tRef.current = t
  const [user, setUser] = useState<AppUser | null | undefined>(undefined)
  const [profile, setProfile] = useState<Profile | null>(null)
  const [homes, setHomes] = useState<Home[] | null>(null)
  const [ensured, setEnsured] = useState(false)
  const joining = useRef(false)

  // Remember ?join=CODE until after sign-in.
  useEffect(() => {
    const code = new URLSearchParams(location.search).get('join')
    if (code) {
      sessionStorage.setItem(JOIN_KEY, code)
      history.replaceState(null, '', location.pathname)
    }
  }, [])

  useEffect(() => backend.onAuth(setUser), [])

  useEffect(() => {
    setProfile(null); setHomes(null); setEnsured(false)
    if (!user) return
    let cancelled = false
    const unsubs: (() => void)[] = []
    backend.ensureProfile(user, tRef.current('default_home', { name: firstName(user.name) }))
      .then(() => {
        if (cancelled) return
        setEnsured(true)
        unsubs.push(backend.watchProfile(user.uid, setProfile))
        unsubs.push(backend.watchHomes(user.uid, setHomes))
      })
      .catch(e => toast.error(errText(e, tRef.current)))
    return () => { cancelled = true; unsubs.forEach(u => u()) }
  }, [user, toast])

  const sortedHomes = useMemo(() => (homes ?? []).slice().sort((a, b) => a.createdAt - b.createdAt), [homes])
  const home = useMemo(
    () => sortedHomes.find(h => h.id === profile?.activeHomeId) ?? sortedHomes[0] ?? null,
    [sortedHomes, profile?.activeHomeId],
  )
  const meals = useMemo(() => allMeals(BUILT_IN_MEALS, home), [home])

  const run = useCallback((p: Promise<unknown>) => {
    p.catch(e => toast.error(errText(e, tRef.current)))
  }, [toast])

  const switchHome = useCallback((id: string) => {
    if (user) run(backend.setProfileField(user.uid, ['activeHomeId'], id))
  }, [user, run])

  const joinHome = useCallback(async (code: string) => {
    if (!user) return
    const id = await backend.joinByCode(user, code)
    await backend.setProfileField(user.uid, ['activeHomeId'], id)
    toast.success(tRef.current('joined_home'))
  }, [user, toast])

  // Handle a pending invite link once the account is ready.
  useEffect(() => {
    const code = sessionStorage.getItem(JOIN_KEY)
    if (!user || !ensured || !code || joining.current) return
    joining.current = true
    sessionStorage.removeItem(JOIN_KEY)
    joinHome(code).catch(e => toast.error(errText(e, tRef.current))).finally(() => { joining.current = false })
  }, [user, ensured, joinHome, toast])

  const value: AppState = useMemo(() => {
    const h = home
    const tr = tRef.current
    const setHome = (path: string[], v: unknown) => { if (h) run(backend.setHomeField(h.id, path, v)) }
    const setProf = (path: string[], v: unknown) => { if (user) run(backend.setProfileField(user.uid, path, v)) }
    return {
      user,
      profile,
      homes: sortedHomes,
      home: h,
      meals,
      ready: user === null || (ensured && profile !== null && homes !== null),
      mode: backend.mode,
      signIn: () => backend.signIn().catch(e => toast.error(errText(e, tr))),
      signOut: () => backend.signOut(),
      switchHome,
      async createHome(name, emoji) {
        if (!user) return
        const id = await backend.createHome(user, name, emoji)
        await backend.setProfileField(user.uid, ['activeHomeId'], id)
        toast.success(tr('home_created', { name: `${emoji} ${name}` }))
      },
      updateHome(patch) {
        if (patch.name !== undefined) setHome(['name'], patch.name)
        if (patch.emoji !== undefined) setHome(['emoji'], patch.emoji)
      },
      async createInvite() {
        if (!user || !h) throw new Error('No home selected')
        return backend.createInvite(user, h)
      },
      joinHome,
      async leaveHome(target) {
        if (!user) return
        await backend.leaveHome(user, target)
        toast.info(tr('left_home', { name: target.name }))
      },
      async deleteHome(target) {
        await backend.deleteHome(target)
        toast.info(tr('home_deleted', { name: target.name }))
      },
      addPantry(item) {
        const now = Date.now()
        setHome(['pantry', item.key], { source: 'manual', ...item, addedAt: now, updatedAt: now, addedBy: user?.uid })
      },
      removePantry(key) { setHome(['pantry', key], undefined) },
      movePantry(key, location) { setHome(['pantry', key, 'location'], location) },
      setPantryQty(key, qty, unit) {
        if (!h?.pantry[key]) return
        const writes: [string[], unknown][] = [
          [['pantry', key, 'qty'], qty ?? null],
          [['pantry', key, 'updatedAt'], Date.now()],
        ]
        if (unit !== undefined) writes.push([['pantry', key, 'unit'], unit])
        run(backend.updateHomeFields(h.id, writes))
      },
      toggleAppliance(id) { setHome(['appliances', id], h?.appliances[id] ? undefined : true) },
      cooked(ranOut, usedOne) {
        if (!h) return
        const writes: [string[], unknown][] = []
        for (const k of ranOut) writes.push([['pantry', k], undefined])
        for (const k of usedOne) {
          const p = h.pantry[k]
          if (!p || ranOut.includes(k) || p.qty == null) continue
          const left = Math.round((p.qty - 1) * 1000) / 1000
          writes.push(left > 0 ? [['pantry', k, 'qty'], left] : [['pantry', k], undefined])
        }
        run(backend.updateHomeFields(h.id, writes))
      },
      async importPurchase(homeId, receiptIds, items) {
        const target = sortedHomes.find(x => x.id === homeId)
        if (!target || !user) return
        const now = Date.now()
        const writes: [string[], unknown][] = []
        // The same product can appear twice in one import (two lists); merge before writing.
        const merged = new Map<string, IncomingItem>()
        for (const it of items) {
          const prev = merged.get(it.key)
          merged.set(it.key, prev ? { ...prev, ...mergeQty(prev, it) } : it)
        }
        for (const it of merged.values()) {
          const existing = target.pantry[it.key]
          if (existing) {
            const q = mergeQty({ qty: existing.qty ?? null, unit: existing.unit ?? null }, it)
            writes.push([['pantry', it.key, 'qty'], q.qty], [['pantry', it.key, 'unit'], q.unit], [['pantry', it.key, 'updatedAt'], now])
          } else {
            writes.push([['pantry', it.key], {
              key: it.key, name: it.name, emoji: it.emoji, location: it.location, category: it.category,
              qty: it.qty, unit: it.unit, source: 'supermarkit', addedAt: now, updatedAt: now, addedBy: user.uid,
            }])
          }
        }
        for (const id of receiptIds) writes.push([['purchaseImports', id], { status: 'added', by: user.uid, at: now, count: merged.size }])
        await backend.updateHomeFields(homeId, writes)
        toast.success(tr('sm_added_toast', { n: merged.size }))
      },
      async skipPurchase(homeId, receiptIds) {
        if (!user) return
        const now = Date.now()
        await backend.updateHomeFields(homeId, receiptIds.map(id => [['purchaseImports', id], { status: 'skipped', by: user.uid, at: now }]))
      },
      saveMeal(meal) {
        setHome(['customMeals', meal.id], {
          ...meal, custom: true, updatedAt: Date.now(),
          createdBy: meal.createdBy ?? user?.uid, createdByName: meal.createdByName ?? user?.name,
        })
      },
      deleteMeal(id) { setHome(['customMeals', id], undefined) },
      toggleFavorite(id) { setProf(['favorites', id], profile?.favorites?.[id] ? undefined : true) },
      setBanned(id, banned) { setProf(['banned', id], banned ? true : undefined) },
      async setProfileField(path, v) {
        if (user) await backend.setProfileField(user.uid, path, v)
      },
    }
  }, [user, profile, sortedHomes, home, meals, ensured, homes, run, switchHome, joinHome, toast])

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}

export function useApp() {
  const v = useContext(Ctx)
  if (!v) throw new Error('useApp outside provider')
  return v
}
