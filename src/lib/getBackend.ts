import type { Backend } from './backend'
import { createFirebaseBackend } from './firebaseBackend'
import { localBackend } from './localBackend'

const env = import.meta.env
const config = {
  apiKey: env.VITE_FIREBASE_API_KEY as string | undefined,
  authDomain: env.VITE_FIREBASE_AUTH_DOMAIN as string | undefined,
  projectId: env.VITE_FIREBASE_PROJECT_ID as string | undefined,
  storageBucket: env.VITE_FIREBASE_STORAGE_BUCKET as string | undefined,
  messagingSenderId: env.VITE_FIREBASE_MESSAGING_SENDER_ID as string | undefined,
  appId: env.VITE_FIREBASE_APP_ID as string | undefined,
}

export const firebaseConfigured = !!(config.apiKey && config.projectId && config.authDomain && config.appId)

export const backend: Backend = firebaseConfigured
  ? createFirebaseBackend(config as Parameters<typeof createFirebaseBackend>[0])
  : localBackend
