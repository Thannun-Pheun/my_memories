import { onAuthStateChanged, signInWithEmailAndPassword, signOut } from 'firebase/auth'
import { auth, isAdminEmail } from '../lib/firebase'

/**
 * Firebase Auth replaces the Spring Boot JWT endpoint. The session lives in
 * IndexedDB (persisted between reloads) and Firestore/Storage pick it up
 * automatically, so there is no token to attach to requests any more.
 */

/** Firebase users have no `role` field; the allowlist in lib/firebase decides. */
function toAppUser(user) {
  if (!user) return null
  const email = user.email || ''

  return {
    id: user.uid,
    email,
    displayName: user.displayName || email.split('@')[0] || 'you',
    role: isAdminEmail(email) ? 'ROLE_ADMIN' : 'ROLE_USER',
    emailVerified: Boolean(user.emailVerified),
  }
}

/**
 * Firebase deliberately returns vague errors for sign-in; map the codes we care
 * about so the login page can say something a human understands.
 */
const SIGN_IN_MESSAGES = {
  'auth/invalid-email': 'That does not look like an email address.',
  'auth/user-not-found': 'Wrong email or password.',
  'auth/wrong-password': 'Wrong email or password.',
  'auth/invalid-credential': 'Wrong email or password.',
  'auth/user-disabled': 'This account has been disabled.',
  'auth/too-many-requests': 'Too many attempts. Wait a minute and try again.',
  'auth/network-request-failed': 'Cannot reach Firebase. Check your internet connection.',
  'auth/operation-not-allowed':
    'Email/password sign-in is switched off. Firebase console → Authentication → Sign-in method → Email/Password → Enable.',
  'auth/invalid-api-key': 'The apiKey in frontend/.env.local is not valid for this project.',
  'auth/configuration-not-found':
    'Authentication has never been set up in this project. Firebase console → Authentication → Get started → Email/Password → Enable, then add a user.',
  'auth/unauthorized-domain':
    'This domain is not authorised for sign-in. Firebase console → Authentication → Settings → Authorized domains.',
}

const notConfigured = {
  status: 503,
  message: 'Firebase is not configured yet. Fill in frontend/.env.local, then restart the dev server.',
  fieldErrors: {},
}

const authService = {
  login: async (email, password) => {
    if (!auth) throw notConfigured

    try {
      const credential = await signInWithEmailAndPassword(auth, email.trim(), password)
      return { user: toAppUser(credential.user) }
    } catch (error) {
      throw {
        status: 401,
        message: SIGN_IN_MESSAGES[error?.code] || 'Could not sign in. Please try again.',
        fieldErrors: {},
        original: error,
      }
    }
  },

  me: () => toAppUser(auth?.currentUser),

  logout: () => (auth ? signOut(auth) : Promise.resolve()),

  /**
   * Firebase restores the session on its own, so the app only has to listen.
   * Returns an unsubscribe function for the effect cleanup.
   */
  subscribe: (onChange) => {
    if (!auth) {
      onChange(null)
      return () => {}
    }
    return onAuthStateChanged(auth, (user) => onChange(toAppUser(user)))
  },
}

export default authService
