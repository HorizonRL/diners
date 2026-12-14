import { initializeApp, type FirebaseApp } from 'firebase/app'
import {
  browserPopupRedirectResolver, connectAuthEmulator, GoogleAuthProvider, initializeAuth, indexedDBLocalPersistence,
  onAuthStateChanged, signInWithCredential, signInWithPopup, signOut, type Auth,
} from 'firebase/auth'
import {
  collection, connectFirestoreEmulator, getFirestore, limit, onSnapshot, orderBy, query, where, type Firestore,
} from 'firebase/firestore'
import { parseReceipt, type Receipt } from './receipts'

/**
 * A second, independent Firebase app pointed at SuperMarkit's project. Diners signs in to it through
 * SuperMarkit's own Google sign-in (so SuperMarkit's project needs Diners' domain in its authorized domains),
 * and only ever reads `receipts`.
 */
const env = import.meta.env
/** For local testing: `host` or `host:authPort:firestorePort` of SuperMarkit's emulators (default ports 9099 / 8080). */
const emulator = (env.VITE_SUPERMARKIT_EMULATOR as string | undefined)?.split(':')
const emulatorHost = emulator?.[0]
const authPort = emulator?.[1] ?? '9099'
const firestorePort = Number(emulator?.[2] ?? 8080)

export const supermarkitConfig = emulatorHost
  ? { apiKey: 'demo-key', authDomain: 'localhost', projectId: 'demo-supermarkit', appId: 'demo' }
  : {
      apiKey: env.VITE_SUPERMARKIT_API_KEY as string | undefined,
      authDomain: env.VITE_SUPERMARKIT_AUTH_DOMAIN as string | undefined,
      projectId: env.VITE_SUPERMARKIT_PROJECT_ID as string | undefined,
      appId: env.VITE_SUPERMARKIT_APP_ID as string | undefined,
    }

export const supermarkitAvailable = !!(supermarkitConfig.apiKey && supermarkitConfig.projectId && supermarkitConfig.appId)
export const supermarkitUrl = (env.VITE_SUPERMARKIT_URL as string | undefined)
  ?? (emulatorHost ? `http://${emulatorHost}:5174` : `https://${supermarkitConfig.authDomain}`)
export const isEmulator = !!emulatorHost

let inst: { app: FirebaseApp; auth: Auth; db: Firestore } | null = null
function client() {
  if (!inst) {
    const app = initializeApp(supermarkitConfig as Required<typeof supermarkitConfig>, 'supermarkit')
    // Persisted separately from Diners' own session (named app), so it survives reloads on this device.
    const auth = initializeAuth(app, { persistence: indexedDBLocalPersistence, popupRedirectResolver: browserPopupRedirectResolver })
    const db = getFirestore(app)
    if (emulatorHost) {
      connectAuthEmulator(auth, `http://${emulatorHost}:${authPort}`, { disableWarnings: true })
      connectFirestoreEmulator(db, emulatorHost, firestorePort)
    }
    inst = { app, auth, db }
  }
  return inst
}

export function watchConnection(cb: (email: string | null) => void): () => void {
  return onAuthStateChanged(client().auth, u => cb(u?.email?.toLowerCase() ?? null))
}

/** Signs in to SuperMarkit's project with Google, suggesting [email]. In emulator mode a fake account for [email] is used. */
export async function connect(email: string, name: string): Promise<string> {
  const { auth } = client()
  const cred = emulatorHost
    ? await signInWithCredential(auth, GoogleAuthProvider.credential(JSON.stringify({ sub: `g-${email}`, email, email_verified: true, name })))
    : await signInWithPopup(auth, new GoogleAuthProvider().setCustomParameters({ login_hint: email, prompt: 'select_account' }))
  return cred.user.email?.toLowerCase() ?? ''
}

export const disconnect = () => signOut(client().auth)

/** Receipts addressed to [email] from the last [days] days, newest first. */
export function watchReceipts(email: string, days: number, cb: (r: Receipt[]) => void, onError: (e: unknown) => void) {
  const since = Date.now() - days * 86400000
  const q = query(
    collection(client().db, 'receipts'),
    where('recipients', 'array-contains', email.toLowerCase()),
    where('finishedAt', '>=', since),
    orderBy('finishedAt', 'desc'),
    limit(40),
  )
  return onSnapshot(q, snap => cb(snap.docs.map(d => parseReceipt(d.id, d.data())).filter((r): r is Receipt => !!r)), onError)
}
