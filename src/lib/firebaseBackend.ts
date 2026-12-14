import { initializeApp } from 'firebase/app'
import {
  GoogleAuthProvider, getAuth, onAuthStateChanged, signInWithPopup, signInWithRedirect, signOut,
} from 'firebase/auth'
import {
  FieldPath, arrayRemove, arrayUnion, collection, deleteDoc, deleteField, doc, getDoc,
  initializeFirestore, onSnapshot, persistentLocalCache, persistentMultipleTabManager,
  query, setDoc, updateDoc, where,
} from 'firebase/firestore'
import type { AppUser, Home, Profile } from '../types'
import { homeWithDefaults, newHomeData, normalizeCode, randomCode, withDefaults, type Backend } from './backend'

export interface FirebaseEnv {
  apiKey: string
  authDomain: string
  projectId: string
  storageBucket?: string
  messagingSenderId?: string
  appId: string
}

export function createFirebaseBackend(config: FirebaseEnv): Backend {
  const app = initializeApp(config)
  const auth = getAuth(app)
  const db = initializeFirestore(app, {
    ignoreUndefinedProperties: true,
    localCache: persistentLocalCache({ tabManager: persistentMultipleTabManager() }),
  })
  const provider = new GoogleAuthProvider()
  provider.setCustomParameters({ prompt: 'select_account' })

  const toUser = (u: { uid: string; displayName: string | null; email: string | null; photoURL: string | null }): AppUser => ({
    uid: u.uid,
    name: u.displayName || u.email?.split('@')[0] || 'Friend',
    email: u.email,
    photo: u.photoURL,
  })

  const fieldValue = (v: unknown) => (v === undefined ? deleteField() : v)

  return {
    mode: 'firebase',

    onAuth(cb) {
      return onAuthStateChanged(auth, u => cb(u ? toUser(u) : null))
    },
    async signIn() {
      try {
        await signInWithPopup(auth, provider)
      } catch (e) {
        const code = (e as { code?: string }).code
        if (code === 'auth/popup-blocked' || code === 'auth/operation-not-supported-in-this-environment') {
          await signInWithRedirect(auth, provider)
        } else if (code !== 'auth/popup-closed-by-user' && code !== 'auth/cancelled-popup-request') {
          throw e
        }
      }
    },
    async signOut() {
      await signOut(auth)
    },

    async ensureProfile(user, defaultHomeName) {
      const ref = doc(db, 'users', user.uid)
      const snap = await getDoc(ref)
      if (snap.exists()) {
        await updateDoc(ref, { name: user.name, email: user.email ?? null, photo: user.photo ?? null })
        return
      }
      const homeId = await this.createHome(user, defaultHomeName, '🏠')
      await setDoc(ref, withDefaults({ uid: user.uid, name: user.name, email: user.email ?? null, photo: user.photo ?? null, activeHomeId: homeId }))
    },
    watchProfile(uid, cb) {
      return onSnapshot(doc(db, 'users', uid), s => cb(s.exists() ? withDefaults({ ...(s.data() as Profile), uid }) : null))
    },
    async setProfileField(uid, path, value) {
      await updateDoc(doc(db, 'users', uid), new FieldPath(...path), fieldValue(value))
    },

    watchHomes(uid, cb) {
      const q = query(collection(db, 'homes'), where('memberIds', 'array-contains', uid))
      return onSnapshot(q, s => cb(s.docs.map(d => homeWithDefaults(d.id, d.data() as Partial<Home>))))
    },
    async createHome(user, name, emoji) {
      const ref = doc(collection(db, 'homes'))
      await setDoc(ref, newHomeData(user, name, emoji))
      return ref.id
    },
    async setHomeField(homeId, path, value) {
      await updateDoc(doc(db, 'homes', homeId), new FieldPath(...path), fieldValue(value))
    },

    async updateHomeFields(homeId, writes) {
      if (!writes.length) return
      const args = writes.flatMap(([path, v]) => [new FieldPath(...path), fieldValue(v)])
      const [first, firstVal, ...rest] = args
      await updateDoc(doc(db, 'homes', homeId), first as FieldPath, firstVal, ...rest)
    },

    async createInvite(user, home) {
      const code = randomCode()
      await setDoc(doc(db, 'invites', code), { homeId: home.id, homeName: home.name, createdBy: user.uid, createdAt: Date.now() })
      await updateDoc(doc(db, 'homes', home.id), { inviteCode: code })
      if (home.inviteCode) {
        deleteDoc(doc(db, 'invites', home.inviteCode)).catch(() => { /* someone else created it; it just stays orphaned */ })
      }
      return code
    },
    async joinByCode(user, rawCode) {
      const code = normalizeCode(rawCode)
      if (!code) throw new Error('err_code_missing')
      const inv = await getDoc(doc(db, 'invites', code))
      if (!inv.exists()) throw new Error('err_code_invalid')
      const homeId = (inv.data() as { homeId: string }).homeId
      await updateDoc(
        doc(db, 'homes', homeId),
        'memberIds', arrayUnion(user.uid),
        new FieldPath('members', user.uid), { name: user.name, photo: user.photo ?? null },
        'joinCode', code,
      )
      return homeId
    },
    async leaveHome(user, home) {
      if (home.memberIds.length <= 1) {
        await this.deleteHome(home)
        return
      }
      await updateDoc(
        doc(db, 'homes', home.id),
        'memberIds', arrayRemove(user.uid),
        new FieldPath('members', user.uid), deleteField(),
      )
    },
    async deleteHome(home) {
      if (home.inviteCode) await deleteDoc(doc(db, 'invites', home.inviteCode)).catch(() => {})
      await deleteDoc(doc(db, 'homes', home.id))
    },
  }
}
