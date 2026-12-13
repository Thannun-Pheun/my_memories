import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  orderBy,
  query,
  updateDoc,
  where,
} from 'firebase/firestore'
import { db } from '../lib/firebase'

/**
 * The six content collections. Names double as Firestore collection ids, so a
 * typo is one string away — hence the constant instead of passing strings around.
 */
export const COLLECTIONS = {
  photos: 'photos',
  categories: 'categories',
  memories: 'memories',
  timeline: 'timeline',
  specialDates: 'specialDates',
  messages: 'messages',
}

/**
 * The UI reads `error.message` and `error.fieldErrors` everywhere, so every
 * Firestore/Storage failure is translated here instead of leaking Firebase
 * internals into a toast.
 */
export function toFriendlyError(error) {
  const code = error?.code || ''

  let message = error?.message || 'Something went wrong, please try again.'

  if (code === 'permission-denied') {
    message =
      'Firestore refused this. Either you are signed out, or the security rules have not been published: console → Firestore Database → Rules.'
  } else if (code === 'storage/unauthorized') {
    message = 'You are not signed in, or this account is not allowed to change anything.'
  } else if (code === 'unauthenticated') {
    message = 'Your session expired. Sign in again to continue.'
  } else if (code === 'unavailable' || code === 'storage/retry-limit-exceeded') {
    message = 'Firebase could not be reached. Check your internet connection and try again.'
  } else if (code === 'not-found') {
    message = 'That item no longer exists. Refresh the page to see the current list.'
  } else if (code === 'storage/canceled') {
    message = 'The upload was cancelled.'
  }

  return { status: code || 'error', message, fieldErrors: {}, original: error }
}

/** Firestore docs carry their id; the pages expect it on the object itself. */
function toRow(snapshot) {
  return { id: snapshot.id, ...snapshot.data() }
}

/**
 * A Firebase project without a Firestore database answers every read and write
 * with a retryable error, and the SDK keeps retrying — which leaves "Saving…"
 * on screen forever. Stop waiting after a few seconds and say what is wrong.
 */
const REQUEST_TIMEOUT_MS = 12000

const NO_DATABASE = {
  status: 503,
  message:
    'Firebase did not answer. This project most likely has no Firestore database yet — create one: console → Firestore Database → Create database, then publish firestore.rules.',
  fieldErrors: {},
}

/**
 * Races the request against a timer, and translates failures in one place so
 * every caller gets `{status, message, fieldErrors}` and nothing hangs.
 */
function withTimeout(work) {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(NO_DATABASE), REQUEST_TIMEOUT_MS)

    work.then(
      (value) => {
        clearTimeout(timer)
        resolve(value)
      },
      (error) => {
        clearTimeout(timer)
        reject(toFriendlyError(error))
      },
    )
  })
}

/** Whole collection, sorted server-side when a field is given. */
export function readAll(name, { order, direction = 'desc' } = {}) {
  const base = collection(db, name)
  const request = getDocs(order ? query(base, orderBy(order, direction)) : base)
  return withTimeout(request).then((snapshot) => snapshot.docs.map(toRow))
}

export function readOne(name, id) {
  return withTimeout(getDoc(doc(db, name, id))).then((snapshot) =>
    snapshot.exists() ? toRow(snapshot) : null,
  )
}

/** Rows matching one equality filter — a single field, so no composite index. */
export function readWhere(name, field, value) {
  const request = getDocs(query(collection(db, name), where(field, '==', value)))
  return withTimeout(request).then((snapshot) => snapshot.docs.map(toRow))
}

export function createRow(name, payload) {
  const request = addDoc(collection(db, name), {
    ...payload,
    createdAt: new Date().toISOString(),
  })
  return withTimeout(request).then((reference) => ({ id: reference.id, ...payload }))
}

export function updateRow(name, id, payload) {
  return withTimeout(updateDoc(doc(db, name, id), payload)).then(() => ({ id, ...payload }))
}

export function deleteRow(name, id) {
  return withTimeout(deleteDoc(doc(db, name, id))).then(() => id)
}

/**
 * Photos need real paging (a couple can upload hundreds), so the service slices
 * the list and returns the same envelope the Spring Boot API used:
 * { content, page, size, totalElements, totalPages, first, last }.
 */
export function paginate(rows, page = 0, size = 8) {
  const totalElements = rows.length
  const totalPages = Math.max(1, Math.ceil(totalElements / size))
  const safePage = Math.min(Math.max(0, Number(page) || 0), totalPages - 1)
  const start = safePage * size

  return {
    content: rows.slice(start, start + size),
    page: safePage,
    size,
    totalElements,
    totalPages,
    first: safePage === 0,
    last: safePage >= totalPages - 1,
  }
}
