import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { backend } from '../lib/getBackend'
import { firstName } from '../lib/backend'
import { BUILT_IN_MEALS } from '../data/meals'
import { INGREDIENT_MAP, isHousehold } from '../data/ingredients'
import { DAY, dayKey } from '../lib/dates'
import { LEFTOVER, allMeals, ingredientLabel } from '../lib/filters'
import { activePoll } from '../lib/planning'
import { mergeQty } from '../lib/inventory'
import type { AppUser, Diet, Home, Meal, PantryItem, Profile, QtyUnit, ShoppingItem } from '../types'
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

export type Food = Omit<PantryItem, 'addedAt' | 'addedBy'>

/** Catalog details for a food key; unknown foods keep the name they were given. */
export function foodInfo(key: string, home: Home | null, meal?: Meal): Food {
  const c = INGREDIENT_MAP[key]
  if (c) return { key, name: c.name, emoji: c.emoji, location: c.location, category: c.category }
  const own = home?.shopping?.[key]
  const l = own ?? ingredientLabel(key, meal, home)
  return { key, name: l.name, emoji: l.emoji, location: 'pantry', category: 'other' }
}

export interface CookResult {
  ranOut: string[]
  /** Pantry key -> how much was used, in the unit the kitchen counts it in. */
  used: Record<string, number>
  restock: boolean
  leftovers: boolean
  /** When it was made, if not just now. */
  at?: number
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
  /** Adds several things at once (first-time setup, a pasted list). Things already there are left alone. */
  addPantryMany(items: Food[]): void
  /** Overrides the freshness estimate; null goes back to it. */
  setUseBy(key: string, useBy: number | null): void
  toggleAppliance(id: string): void
  /** Records the meal, takes what was used off counted items, removes what ran out and keeps leftovers. */
  cooked(meal: Meal, result: CookResult): void
  removeHistory(id: string): void
  // shopping + planning
  addShopping(items: Pick<Food, 'key' | 'name' | 'emoji'>[], mealId?: string): void
  setShoppingDone(key: string, done: boolean): void
  removeShopping(keys: string[]): void
  /** Ticked items leave the list and go into the kitchen. */
  putAwayShopping(): void
  setPlan(days: Record<string, string | null>): void
  startPoll(mealIds: string[]): void
  addToPoll(mealId: string): void
  vote(picks: string[]): void
  endPoll(): void
  /** Adds a shopping trip to a home's kitchen and remembers that the home handled that receipt. */
  importPurchase(homeId: string, receiptIds: string[], items: IncomingItem[]): Promise<void>
  skipPurchase(homeId: string, receiptIds: string[]): Promise<void>
  // meals
  saveMeal(meal: Meal): void
  deleteMeal(id: string): void
  toggleFavorite(id: string): void
  setBanned(id: string, banned: boolean): void
  /** Remembers a "something else"; returns how many times this meal was passed on in a row. */
  passOn(id: string): number
  setDiet(diet: Diet): void
  // profile
  setProfileField(path: string[], value: unknown): Promise<void>
}

const sameDiet = (a: Diet | undefined, b: Diet) => {
  const sig = (d: Diet) => [!!d.kosher, !!d.vegetarian, !!d.vegan, ...Object.keys(d.avoid ?? {}).filter(k => d.avoid![k]).sort()].join()
  return !!a && sig(a) === sig(b)
}

type Write = [path: string[], value: unknown]

/** Buying more of something restarts its freshness clock; an amount of 0 goes back to "some". */
const restocked = (p: PantryItem, now: number): Write[] => [
  [['pantry', p.key, 'freshAt'], now],
  [['pantry', p.key, 'useBy'], null],
  [['pantry', p.key, 'updatedAt'], now],
  ...(p.qty === 0 ? [[['pantry', p.key, 'qty'], null] as Write] : []),
]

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

  // Copy my diet to every home I'm in, so the others' suggestions suit me too.
  const diet = profile?.diet
  useEffect(() => {
    if (!user || !diet) return
    for (const h of sortedHomes) {
      if (!sameDiet(h.diets?.[user.uid], diet)) run(backend.setHomeField(h.id, ['diets', user.uid], diet))
    }
  }, [user, diet, sortedHomes, run])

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
    const update = (writes: Write[]) => { if (h && writes.length) run(backend.updateHomeFields(h.id, writes)) }
    const offList = (keys: string[]): Write[] => keys.filter(k => h?.shopping?.[k]).map(k => [['shopping', k], undefined])
    const shoppingEntry = (i: Pick<Food, 'key' | 'name' | 'emoji'>, mealId?: string): ShoppingItem =>
      ({ key: i.key, name: i.name, emoji: i.emoji, addedAt: Date.now(), addedBy: user?.uid, done: false, mealId: mealId ?? null })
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
        update([
          [['pantry', item.key], { source: 'manual', ...item, addedAt: now, updatedAt: now, addedBy: user?.uid }],
          ...offList([item.key]),
        ])
      },
      addPantryMany(items) {
        const now = Date.now()
        const fresh = items.filter(i => !h?.pantry[i.key])
        update([
          ...fresh.map((i): Write => [['pantry', i.key], { source: 'manual', ...i, addedAt: now, updatedAt: now, addedBy: user?.uid }]),
          ...offList(fresh.map(i => i.key)),
        ])
      },
      removePantry(key) { setHome(['pantry', key], undefined) },
      movePantry(key, location) {
        const p = h?.pantry[key]
        if (!p || p.location === location) return
        const writes: Write[] = [[['pantry', key, 'location'], location]]
        // Freezing stops the clock; taking something out starts it again.
        if (location === 'freezer') writes.push([['pantry', key, 'useBy'], null])
        else if (p.location === 'freezer') writes.push([['pantry', key, 'freshAt'], Date.now()], [['pantry', key, 'useBy'], null])
        update(writes)
      },
      setUseBy(key, useBy) { if (h?.pantry[key]) setHome(['pantry', key, 'useBy'], useBy) },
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
      cooked(meal, { ranOut, used, restock, leftovers, at }) {
        if (!h || !user) return
        const now = Date.now()
        const madeAt = at ?? now
        const writes: Write[] = [[['history', String(madeAt)], {
          mealId: meal.id, name: meal.name, emoji: meal.emoji, category: meal.category, at: madeAt, by: user.uid,
        }]]
        // Keep the last 4 months; older meals don't affect suggestions.
        for (const [id, e] of Object.entries(h.history ?? {})) if (now - e.at > 120 * DAY) writes.push([['history', id], undefined])
        for (const k of ranOut) {
          writes.push([['pantry', k], undefined])
          if (restock) writes.push([['shopping', k], shoppingEntry(h.pantry[k] ?? foodInfo(k, h, meal))])
        }
        for (const [k, n] of Object.entries(used)) {
          const p = h.pantry[k]
          if (!p || ranOut.includes(k) || p.qty == null) continue
          const left = Math.round((p.qty - n) * 1000) / 1000
          if (left > 0) writes.push([['pantry', k, 'qty'], left])
          else {
            writes.push([['pantry', k], undefined])
            if (restock) writes.push([['shopping', k], shoppingEntry(p)])
          }
        }
        if (leftovers) {
          const key = LEFTOVER + meal.id
          writes.push([['pantry', key], {
            key, name: meal.name, emoji: meal.emoji, location: 'fridge', category: 'other', source: 'manual',
            addedAt: madeAt, updatedAt: now, useBy: madeAt + 3 * DAY, addedBy: user.uid,
          }])
        }
        if (profile?.passes?.[meal.id]) setProf(['passes', meal.id], undefined)
        // Dinner is settled, so the vote is over.
        if (activePoll(h)?.options[meal.id] !== undefined) writes.push([['poll'], null])
        update(writes)
      },
      removeHistory(id) { setHome(['history', id], undefined) },
      addShopping(items, mealId) {
        update(items.filter(i => !h?.shopping?.[i.key]).map((i): Write => [['shopping', i.key], shoppingEntry(i, mealId)]))
      },
      setShoppingDone(key, done) { if (h?.shopping?.[key]) setHome(['shopping', key, 'done'], done) },
      removeShopping(keys) { update(offList(keys)) },
      putAwayShopping() {
        if (!h) return
        const now = Date.now()
        const done = Object.values(h.shopping ?? {}).filter(i => i.done)
        update(done.flatMap((i): Write[] => [
          ...(isHousehold(i.key, i.name) ? [] : h.pantry[i.key]
            ? restocked(h.pantry[i.key], now)
            : [[['pantry', i.key], { ...foodInfo(i.key, h), source: 'manual', addedAt: now, updatedAt: now, addedBy: user?.uid }] as Write]),
          [['shopping', i.key], undefined],
        ]))
      },
      setPlan(days) {
        if (!h || !user) return
        // Yesterday stays, so the app can ask whether it was made.
        const yesterday = dayKey(Date.now() - DAY)
        const writes = Object.entries(days).map(([d, mealId]): Write => [['plan', d], mealId ? { mealId, by: user.uid } : undefined])
        for (const d of Object.keys(h.plan ?? {})) if (d < yesterday && !(d in days)) writes.push([['plan', d], undefined])
        update(writes)
      },
      startPoll(mealIds) {
        if (user) setHome(['poll'], { at: Date.now(), by: user.uid, options: Object.fromEntries(mealIds.map((id, i) => [id, i])), votes: {} })
      },
      addToPoll(mealId) {
        const poll = activePoll(h)
        if (poll && poll.options[mealId] === undefined) setHome(['poll', 'options', mealId], Math.max(-1, ...Object.values(poll.options)) + 1)
      },
      vote(picks) { if (user && activePoll(h)) setHome(['poll', 'votes', user.uid], { at: Date.now(), picks }) },
      endPoll() { setHome(['poll'], null) },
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
            writes.push([['pantry', it.key, 'qty'], q.qty], [['pantry', it.key, 'unit'], q.unit], [['pantry', it.key, 'updatedAt'], now],
              [['pantry', it.key, 'freshAt'], now], [['pantry', it.key, 'useBy'], null])
          } else {
            writes.push([['pantry', it.key], {
              key: it.key, name: it.name, emoji: it.emoji, location: it.location, category: it.category,
              qty: it.qty, unit: it.unit, source: 'supermarkit', addedAt: now, updatedAt: now, addedBy: user.uid,
            }])
          }
        }
        // Bought, so off the shopping list.
        for (const k of merged.keys()) if (target.shopping?.[k]) writes.push([['shopping', k], undefined])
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
      passOn(id) {
        const n = (profile?.passes?.[id]?.n ?? 0) + 1
        setProf(['passes', id], { n, at: Date.now() })
        return n
      },
      setDiet(diet) { setProf(['diet'], diet) },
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
