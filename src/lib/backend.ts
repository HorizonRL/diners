import type { AppUser, Home, Profile } from '../types'
import { DEFAULT_APPLIANCES } from '../data/appliances'

export type Unsub = () => void

/**
 * Storage + auth abstraction. Diners runs on Firebase when configured,
 * otherwise on a local (single-browser) demo backend with the same API.
 *
 * Nested fields are written by path (e.g. ['pantry', 'eggs']) so two people
 * editing the same home at once never overwrite each other's changes.
 * Writing `undefined` deletes the field.
 */
export interface Backend {
  mode: 'firebase' | 'local'
  onAuth(cb: (user: AppUser | null) => void): Unsub
  signIn(): Promise<void>
  signOut(): Promise<void>
  /** Creates the profile (and a first home) on first login. Returns the profile. */
  ensureProfile(user: AppUser, defaultHomeName: string): Promise<void>
  watchProfile(uid: string, cb: (p: Profile | null) => void): Unsub
  setProfileField(uid: string, path: string[], value: unknown): Promise<void>
  watchHomes(uid: string, cb: (homes: Home[]) => void): Unsub
  createHome(user: AppUser, name: string, emoji: string): Promise<string>
  setHomeField(homeId: string, path: string[], value: unknown): Promise<void>
  /** Several field writes applied together (atomically on Firebase). */
  updateHomeFields(homeId: string, writes: [path: string[], value: unknown][]): Promise<void>
  createInvite(user: AppUser, home: Home): Promise<string>
  joinByCode(user: AppUser, code: string): Promise<string>
  leaveHome(user: AppUser, home: Home): Promise<void>
  deleteHome(home: Home): Promise<void>
}

export function newHomeData(user: AppUser, name: string, emoji: string): Omit<Home, 'id'> {
  return {
    name,
    emoji,
    ownerId: user.uid,
    memberIds: [user.uid],
    members: { [user.uid]: { name: user.name, photo: user.photo ?? null } },
    pantry: {},
    appliances: Object.fromEntries(DEFAULT_APPLIANCES.map(a => [a, true])),
    customMeals: {},
    inviteCode: null,
    createdAt: Date.now(),
  }
}

export function firstName(name: string) {
  return name.split(' ')[0] || name
}

const CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
export function randomCode(len = 8) {
  const bytes = crypto.getRandomValues(new Uint8Array(len))
  return [...bytes].map(b => CODE_ALPHABET[b % CODE_ALPHABET.length]).join('')
}

export function normalizeCode(code: string) {
  return code.toUpperCase().replace(/[^A-Z0-9]/g, '')
}

export function withDefaults(p: Partial<Profile> & { uid: string }): Profile {
  return { name: '', banned: {}, favorites: {}, ...p }
}

export function homeWithDefaults(id: string, d: Partial<Home>): Home {
  return {
    name: 'Home', emoji: '🏠', ownerId: '', memberIds: [], members: {}, pantry: {},
    appliances: {}, customMeals: {}, createdAt: 0, ...d, id,
  }
}
