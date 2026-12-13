import { getApp, getApps, initializeApp } from 'firebase/app'
import { getAuth } from 'firebase/auth'
import { getFirestore } from 'firebase/firestore'
import { getStorage } from 'firebase/storage'

/**
 * Firebase is the whole backend now: Firestore holds the content, Storage holds
 * the photo files, Authentication holds the admin session.
 *
 * Every value below is a VITE_ variable, because the web config is public by
 * design — it identifies the project, it does not authorise anything. Access is
 * decided by firestore.rules and storage.rules, never by hiding this file.
 *
 * Put the real values in frontend/.env.local (git-ignored):
 *   VITE_FIREBASE_API_KEY=…
 *   VITE_FIREBASE_AUTH_DOMAIN=…
 *   VITE_FIREBASE_PROJECT_ID=…
 *   VITE_FIREBASE_STORAGE_BUCKET=…
 *   VITE_FIREBASE_MESSAGING_SENDER_ID=…
 *   VITE_FIREBASE_APP_ID=…
 */
const config = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID,
}

/** Which of the six settings are still empty — shown by the setup screen. */
export const missingSettings = Object.entries(config)
  .filter(([key, value]) => key !== 'messagingSenderId' && !value)
  .map(([key]) => `VITE_FIREBASE_${key.replace(/[A-Z]/g, (letter) => `_${letter}`).toUpperCase()}`)

export const isFirebaseConfigured = missingSettings.length === 0

/**
 * A missing config must not crash the app: index.html still has to render so
 * the setup instructions can be shown instead of a blank page.
 */
const app = isFirebaseConfigured
  ? getApps().length > 0
    ? getApp()
    : initializeApp(config)
  : null

export const firebaseApp = app
export const auth = app ? getAuth(app) : null
export const db = app ? getFirestore(app) : null
export const storage = app ? getStorage(app) : null

/**
 * Optional allowlist. Leave VITE_FIREBASE_ADMIN_EMAILS empty and every signed-in
 * account is an admin (one couple, one account). Set it — comma separated — and
 * only those emails see the dashboard. The security rules are the real gate.
 */
const adminEmails = (import.meta.env.VITE_FIREBASE_ADMIN_EMAILS || '')
  .split(',')
  .map((email) => email.trim().toLowerCase())
  .filter(Boolean)

export function isAdminEmail(email) {
  if (!email) return false
  return adminEmails.length === 0 || adminEmails.includes(email.toLowerCase())
}
