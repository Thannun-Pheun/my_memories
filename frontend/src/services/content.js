import { deleteObject, getDownloadURL, ref, uploadBytes } from 'firebase/storage'
import { auth, storage } from '../lib/firebase'
import { OUR_DATES } from '../data/ourDates'
import {
  COLLECTIONS as C,
  createRow,
  deleteRow,
  paginate,
  readAll,
  readOne,
  readWhere,
  toFriendlyError,
  updateRow,
} from './db'

/* ------------------------------------------------------------------ photos */

/**
 * Photos are the only collection that pages server-side in the old API, so the
 * envelope is rebuilt here. Ordering and filtering happen in memory: a personal
 * gallery is hundreds of rows at most, and it keeps every combination of
 * search + category free of Firestore composite indexes.
 */
const PHOTO_SORT = { order: 'dateTaken', direction: 'desc' }

async function allPhotos() {
  return readAll(C.photos, PHOTO_SORT)
}

function matchesQuery(photo, needle) {
  return [photo.title, photo.location, photo.description].some(
    (value) => typeof value === 'string' && value.toLowerCase().includes(needle),
  )
}

/** A Storage object may already be gone; that is not worth failing a delete. */
async function removeImageFile(publicId) {
  if (!publicId) return
  try {
    await deleteObject(ref(storage, publicId))
  } catch (error) {
    if (error?.code !== 'storage/object-not-found') {
      console.warn('Could not delete stored image', publicId, error?.code)
    }
  }
}

/** A deleted photo must not leave dangling ids in memories or milestones. */
async function clearPhotoReferences(photoId) {
  const [memories, events] = await Promise.all([
    readWhere(C.memories, 'photoId', photoId),
    readWhere(C.timeline, 'photoId', photoId),
  ])

  await Promise.all([
    ...memories.map((memory) => updateRow(C.memories, memory.id, { photoId: null })),
    ...events.map((event) => updateRow(C.timeline, event.id, { photoId: null })),
  ])
}

export const photos = {
  list: async ({ q, categoryId, page = 0, size = 8 } = {}) => {
    const needle = q?.trim().toLowerCase()
    let rows = await allPhotos()

    if (categoryId) {
      rows = rows.filter((photo) => String(photo.categoryId) === String(categoryId))
    }
    if (needle) {
      rows = rows.filter((photo) => matchesQuery(photo, needle))
    }

    return paginate(rows, page, size)
  },

  get: (id) => readOne(C.photos, id),

  featured: async () => (await allPhotos()).filter((photo) => photo.featured).slice(0, 6),

  recent: async () => (await allPhotos()).slice(0, 6),

  create: (payload) => createRow(C.photos, { ...payload, categoryId: payload.categoryId ?? null }),

  update: (id, payload) => updateRow(C.photos, id, payload),

  remove: async (id) => {
    const photo = await readOne(C.photos, id)
    await clearPhotoReferences(id)
    if (photo?.publicId) await removeImageFile(photo.publicId)
    return deleteRow(C.photos, id)
  },
}

/* -------------------------------------------------------------- categories */

function slugify(value) {
  return String(value)
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60)
}

/** Two categories with the same name would be indistinguishable in the filters. */
async function assertNameFree(name, ignoreId) {
  const needle = name.trim().toLowerCase()
  const rows = await readAll(C.categories)
  const clash = rows.find(
    (row) => row.id !== ignoreId && String(row.name).trim().toLowerCase() === needle,
  )
  if (clash) {
    throw { status: 409, message: `A category called "${clash.name}" already exists.`, fieldErrors: { name: 'Already in use' } }
  }
}

export const categories = {
  /** photoCount powers the admin table and blocks deleting a category in use. */
  list: async () => {
    const [rows, photoRows] = await Promise.all([readAll(C.categories), readAll(C.photos)])
    const counts = photoRows.reduce((totals, photo) => {
      const key = String(photo.categoryId)
      totals[key] = (totals[key] || 0) + 1
      return totals
    }, {})

    return rows
      .map((row) => ({ ...row, photoCount: counts[row.id] || 0 }))
      .sort((a, b) => a.name.localeCompare(b.name))
  },

  get: (id) => readOne(C.categories, id),

  create: async (payload) => {
    await assertNameFree(payload.name)
    return createRow(C.categories, {
      name: payload.name.trim(),
      slug: slugify(payload.name),
      description: payload.description || null,
    })
  },

  update: async (id, payload) => {
    await assertNameFree(payload.name, id)
    return updateRow(C.categories, id, {
      name: payload.name.trim(),
      slug: slugify(payload.name),
      description: payload.description || null,
    })
  },

  remove: async (id) => {
    const photosInCategory = await readWhere(C.photos, 'categoryId', id)
    if (photosInCategory.length > 0) {
      throw {
        status: 409,
        message: `This category still has ${photosInCategory.length} photo(s). Move them to another category first.`,
        fieldErrors: {},
      }
    }
    return deleteRow(C.categories, id)
  },
}

/* ------------------------------------------- memories, timeline, messages */

/** Joined photos, so the cards and tables can render a thumbnail. */
async function withPhotoUrls(rows) {
  if (rows.length === 0) return rows
  const photoRows = await readAll(C.photos)
  const urls = new Map(photoRows.map((photo) => [photo.id, photo.imageUrl]))
  return rows.map((row) => ({
    ...row,
    photoImageUrl: row.photoId ? urls.get(row.photoId) || null : null,
  }))
}

export const memories = {
  list: async () => withPhotoUrls(await readAll(C.memories, { order: 'dateTaken', direction: 'desc' })),
  get: (id) => readOne(C.memories, id),
  create: (payload) => createRow(C.memories, payload),
  update: (id, payload) => updateRow(C.memories, id, payload),
  remove: (id) => deleteRow(C.memories, id),
}

export const timeline = {
  list: async () => withPhotoUrls(await readAll(C.timeline, { order: 'eventDate', direction: 'desc' })),
  get: (id) => readOne(C.timeline, id),
  create: (payload) => createRow(C.timeline, payload),
  update: (id, payload) => updateRow(C.timeline, id, payload),
  remove: (id) => deleteRow(C.timeline, id),
}

export const messages = {
  list: () => readAll(C.messages, { order: 'createdAt', direction: 'desc' }),
  get: (id) => readOne(C.messages, id),
  create: (payload) => createRow(C.messages, payload),
  update: (id, payload) => updateRow(C.messages, id, payload),
  remove: (id) => deleteRow(C.messages, id),
}

const readDates = () => readAll(C.specialDates, { order: 'eventDate', direction: 'asc' })

/** Month and day only, so a row saved under a different year still wins. */
function monthDay(value) {
  return String(value ?? '').slice(5, 10)
}

/** A date and its type, ignoring the year: the key a built-in is matched on. */
function dateKey(date) {
  return `${date.type}:${monthDay(date.eventDate)}`
}

export const specialDates = {
  /** What the admin table edits: only rows that really exist in Firestore. */
  list: readDates,

  /**
   * What the public cards render: the saved rows plus the dates kept in
   * src/data/ourDates.js. A saved date of the same type on the same day of the
   * year replaces its built-in card, so nothing is ever shown twice.
   */
  display: async () => {
    const rows = await readDates()
    const savedKeys = new Set(rows.map(dateKey))
    const missing = OUR_DATES.filter((date) => !savedKeys.has(dateKey(date)))

    // Calendar order, not year order: February, August, November reads better
    // than whichever date happens to be the oldest.
    return [...rows, ...missing].sort((a, b) =>
      monthDay(a.eventDate).localeCompare(monthDay(b.eventDate)),
    )
  },

  get: (id) => readOne(C.specialDates, id),
  create: (payload) => createRow(C.specialDates, payload),
  update: (id, payload) => updateRow(C.specialDates, id, payload),
  remove: (id) => deleteRow(C.specialDates, id),
}

/* ------------------------------------------------------------------- admin */

export const admin = {
  /** Six counters plus the last five photos, for the dashboard. */
  stats: async () => {
    const [photoRows, categoryRows, memoryRows, timelineRows, dateRows, messageRows] = await Promise.all([
      allPhotos(),
      readAll(C.categories),
      readAll(C.memories),
      readAll(C.timeline),
      readAll(C.specialDates),
      readAll(C.messages),
    ])

    return {
      photos: photoRows.length,
      categories: categoryRows.length,
      memories: memoryRows.length,
      timelineEvents: timelineRows.length,
      specialDates: dateRows.length,
      messages: messageRows.length,
      recentPhotos: photoRows.slice(0, 5),
    }
  },
}

/* ----------------------------------------------------------------- uploads */

export const MAX_UPLOAD_MB = 300

const IMAGE_TYPES = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
}

/**
 * Cloud Storage refuses to create a bucket until the project is on the Blaze
 * plan, and every upload then fails with `storage/unknown`. Rather than block
 * the whole gallery on a billing setting, the picture falls back to a
 * downscaled JPEG carried inside the Firestore document.
 *
 * A Firestore document may not exceed 1 MiB, and base64 costs ~4/3 of the bytes,
 * so the data URL is kept under EMBED_BUDGET to leave room for the other fields.
 */
const EMBED_MAX_DIMENSION = 1600
const EMBED_BUDGET = 620 * 1024
const NO_BUCKET_CODES = ['storage/unknown', 'storage/not-found', 'storage/project-not-found']

/** Reads width/height from the file itself — the same numbers the old API sent. */
function readImageSize(file) {
  return new Promise((resolve) => {
    const url = URL.createObjectURL(file)
    const image = new Image()

    image.onload = () => {
      URL.revokeObjectURL(url)
      resolve({ width: image.naturalWidth, height: image.naturalHeight })
    }
    image.onerror = () => {
      URL.revokeObjectURL(url)
      resolve({ width: null, height: null })
    }
    image.src = url
  })
}

function loadImage(file) {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file)
    const image = new Image()

    image.onload = () => resolve({ image, url })
    image.onerror = () => {
      URL.revokeObjectURL(url)
      reject({ status: 400, message: 'That file is not an image the browser can read.', fieldErrors: {} })
    }
    image.src = url
  })
}

/**
 * Shrinks the picture and encodes it as a JPEG data URL small enough for one
 * Firestore document. Returns the final size, since the canvas may have had to
 * shrink a second time to fit the budget.
 */
async function embedImage(file) {
  const { image, url } = await loadImage(file)
  const shortest = Math.min(EMBED_MAX_DIMENSION / image.naturalWidth, EMBED_MAX_DIMENSION / image.naturalHeight)
  const scale = Math.min(1, shortest)

  const canvas = document.createElement('canvas')
  canvas.width = Math.max(1, Math.round(image.naturalWidth * scale))
  canvas.height = Math.max(1, Math.round(image.naturalHeight * scale))

  const context = canvas.getContext('2d')
  context.drawImage(image, 0, 0, canvas.width, canvas.height)
  URL.revokeObjectURL(url)

  let quality = 0.82
  let dataUrl = canvas.toDataURL('image/jpeg', quality)
  while (dataUrl.length > EMBED_BUDGET && quality > 0.45) {
    quality -= 0.08
    dataUrl = canvas.toDataURL('image/jpeg', quality)
  }

  if (dataUrl.length > EMBED_BUDGET) {
    const shrink = Math.sqrt(EMBED_BUDGET / dataUrl.length)
    canvas.width = Math.max(1, Math.round(canvas.width * shrink))
    canvas.height = Math.max(1, Math.round(canvas.height * shrink))
    canvas.getContext('2d').drawImage(image, 0, 0, canvas.width, canvas.height)
    dataUrl = canvas.toDataURL('image/jpeg', 0.7)
  }

  if (dataUrl.length > EMBED_BUDGET) {
    throw { status: 413, message: 'That image is too large to store. Try a smaller one.', fieldErrors: {} }
  }

  return { dataUrl, width: canvas.width, height: canvas.height }
}

/**
 * Step 1 of the two-step upload. The file goes to Firebase Storage when a
 * bucket exists, and the coordinates come back; step 2 is photos.create() with
 * those values, so cancelling the form leaves an unused file rather than a
 * broken row.
 */
export const uploads = {
  image: async (file) => {
    const format = IMAGE_TYPES[file.type]
    if (!format) {
      throw { status: 400, message: 'Only JPG, PNG and WebP images are allowed.', fieldErrors: {} }
    }
    if (file.size > MAX_UPLOAD_MB * 1024 * 1024) {
      throw { status: 400, message: `That image is larger than ${MAX_UPLOAD_MB} MB.`, fieldErrors: {} }
    }

    const user = auth?.currentUser
    if (!user) {
      throw { status: 401, message: 'Sign in before uploading photos.', fieldErrors: {} }
    }

    const { width, height } = await readImageSize(file)
    const unique = `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`
    const path = `photos/${user.uid}/${unique}.${format}`

    try {
      const fileRef = ref(storage, path)
      await uploadBytes(fileRef, file, { contentType: file.type })
      const url = await getDownloadURL(fileRef)
      return { url, publicId: path, width, height, format, storage: 'bucket' }
    } catch (error) {
      // No bucket yet: keep the photo in the document instead of failing.
      if (!NO_BUCKET_CODES.includes(error?.code)) throw toFriendlyError(error)

      const embedded = await embedImage(file)
      return {
        url: embedded.dataUrl,
        publicId: '',
        width: embedded.width,
        height: embedded.height,
        format: 'jpeg',
        storage: 'firestore',
      }
    }
  },
}
