import type { AppUser, Home, Profile } from '../types'
import { homeWithDefaults, newHomeData, normalizeCode, randomCode, withDefaults, type Backend } from './backend'

/** Demo backend: everything is kept in this browser's localStorage. */
interface DB {
  users: Record<string, Profile>
  homes: Record<string, Omit<Home, 'id'>>
  invites: Record<string, { homeId: string; homeName: string; createdBy: string }>
}

const DB_KEY = 'diners-db'
const AUTH_KEY = 'diners-auth'
const DEMO_USER: AppUser = { uid: 'demo-user', name: 'Demo Chef', email: null, photo: null }

let db: DB = load()
const listeners = new Set<() => void>()
const authListeners = new Set<(u: AppUser | null) => void>()

function load(): DB {
  try {
    const raw = localStorage.getItem(DB_KEY)
    if (raw) return JSON.parse(raw)
  } catch { /* ignore */ }
  return { users: {}, homes: {}, invites: {} }
}

function commit() {
  localStorage.setItem(DB_KEY, JSON.stringify(db))
  listeners.forEach(l => l())
}

window.addEventListener('storage', e => {
  if (e.key === DB_KEY) { db = load(); listeners.forEach(l => l()) }
  if (e.key === AUTH_KEY) authListeners.forEach(l => l(currentUser()))
})

function currentUser(): AppUser | null {
  return localStorage.getItem(AUTH_KEY) ? DEMO_USER : null
}

function setPath(obj: Record<string, unknown>, path: string[], value: unknown) {
  let o = obj
  for (const k of path.slice(0, -1)) {
    if (typeof o[k] !== 'object' || o[k] === null) o[k] = {}
    o = o[k] as Record<string, unknown>
  }
  const last = path[path.length - 1]
  if (value === undefined) delete o[last]
  else o[last] = structuredClone(value)
}

function watch(fn: () => void) {
  const l = () => fn()
  listeners.add(l)
  queueMicrotask(l)
  return () => { listeners.delete(l) }
}

function newId() {
  return Math.random().toString(36).slice(2, 12)
}

export const localBackend: Backend = {
  mode: 'local',

  onAuth(cb) {
    authListeners.add(cb)
    queueMicrotask(() => cb(currentUser()))
    return () => { authListeners.delete(cb) }
  },
  async signIn() {
    localStorage.setItem(AUTH_KEY, '1')
    authListeners.forEach(l => l(DEMO_USER))
  },
  async signOut() {
    localStorage.removeItem(AUTH_KEY)
    authListeners.forEach(l => l(null))
  },

  async ensureProfile(user, defaultHomeName) {
    if (db.users[user.uid]) return
    const homeId = newId()
    db.homes[homeId] = newHomeData(user, defaultHomeName, '🏠')
    db.users[user.uid] = withDefaults({ uid: user.uid, name: user.name, email: user.email, photo: user.photo, activeHomeId: homeId })
    commit()
  },
  watchProfile(uid, cb) {
    return watch(() => cb(db.users[uid] ? structuredClone(db.users[uid]) : null))
  },
  async setProfileField(uid, path, value) {
    setPath(db.users[uid] as unknown as Record<string, unknown>, path, value)
    commit()
  },

  watchHomes(uid, cb) {
    return watch(() => cb(
      Object.entries(db.homes)
        .filter(([, h]) => h.memberIds.includes(uid))
        .map(([id, h]) => homeWithDefaults(id, structuredClone(h))),
    ))
  },
  async createHome(user, name, emoji) {
    const id = newId()
    db.homes[id] = newHomeData(user, name, emoji)
    commit()
    return id
  },
  async setHomeField(homeId, path, value) {
    const h = db.homes[homeId]
    if (!h) return
    setPath(h as unknown as Record<string, unknown>, path, value)
    commit()
  },

  async updateHomeFields(homeId, writes) {
    const h = db.homes[homeId]
    if (!h) return
    for (const [path, value] of writes) setPath(h as unknown as Record<string, unknown>, path, value)
    commit()
  },

  async createInvite(user, home) {
    if (home.inviteCode) delete db.invites[home.inviteCode]
    const code = randomCode()
    db.invites[code] = { homeId: home.id, homeName: home.name, createdBy: user.uid }
    db.homes[home.id].inviteCode = code
    commit()
    return code
  },
  async joinByCode(user, rawCode) {
    const inv = db.invites[normalizeCode(rawCode)]
    const h = inv && db.homes[inv.homeId]
    if (!h) throw new Error('err_code_invalid')
    if (!h.memberIds.includes(user.uid)) h.memberIds.push(user.uid)
    h.members[user.uid] = { name: user.name, photo: user.photo ?? null }
    commit()
    return inv.homeId
  },
  async leaveHome(user, home) {
    const h = db.homes[home.id]
    if (!h) return
    h.memberIds = h.memberIds.filter(id => id !== user.uid)
    delete h.members[user.uid]
    if (h.memberIds.length === 0) delete db.homes[home.id]
    commit()
  },
  async deleteHome(home) {
    if (home.inviteCode) delete db.invites[home.inviteCode]
    delete db.homes[home.id]
    commit()
  },
}
