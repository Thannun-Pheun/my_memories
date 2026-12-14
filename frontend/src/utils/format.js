/**
 * Date helpers. Firestore stores dates as ISO strings ("2025-06-14" for dates,
 * "2025-06-14T08:00:00Z" for timestamps). Everything the visitor reads is
 * formatted here so the whole site speaks with one voice.
 */

const MONTHS = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
]

/** "14 June 2025" */
export function formatDate(value) {
  if (!value) return ''
  const date = toDate(value)
  if (!date) return ''
  return `${date.getDate()} ${MONTHS[date.getMonth()]} ${date.getFullYear()}`
}

/** "June 2025" — used on the timeline spine where the year is the anchor. */
export function formatMonthYear(value) {
  if (!value) return ''
  const date = toDate(value)
  if (!date) return ''
  return `${MONTHS[date.getMonth()]} ${date.getFullYear()}`
}

/** "14 Jun 2025" — compact, for tables. */
export function formatShortDate(value) {
  if (!value) return '—'
  const date = toDate(value)
  if (!date) return '—'
  return `${date.getDate()} ${MONTHS[date.getMonth()].slice(0, 3)} ${date.getFullYear()}`
}

/** Days from today, negatives for the past. */
export function daysFromToday(value) {
  const date = toDate(value)
  if (!date) return 0
  const today = new Date()
  today.setHours(0, 0, 0, 0)
  date.setHours(0, 0, 0, 0)
  return Math.round((date - today) / 86400000)
}

/** { days, hours, minutes, seconds } until the given date-time. */
export function countdown(target) {
  const date = toDate(target)
  if (!date) return { days: 0, hours: 0, minutes: 0, seconds: 0, done: true }
  const diff = date.getTime() - Date.now()
  if (diff <= 0) return { days: 0, hours: 0, minutes: 0, seconds: 0, done: true }
  return {
    days: Math.floor(diff / 86400000),
    hours: Math.floor((diff / 3600000) % 24),
    minutes: Math.floor((diff / 60000) % 60),
    seconds: Math.floor((diff / 1000) % 60),
    done: false,
  }
}

/** { days, hours, minutes, seconds } since the given date-time — a counter running up. */
export function elapsed(value) {
  const date = toDate(value)
  if (!date) return { days: 0, hours: 0, minutes: 0, seconds: 0, done: true }
  const diff = Date.now() - date.getTime()
  if (diff <= 0) return { days: 0, hours: 0, minutes: 0, seconds: 0, done: true }
  return {
    days: Math.floor(diff / 86400000),
    hours: Math.floor((diff / 3600000) % 24),
    minutes: Math.floor((diff / 60000) % 60),
    seconds: Math.floor((diff / 1000) % 60),
    done: false,
  }
}

/** The next occurrence of a yearly date, so an anniversary is always upcoming. */
export function nextOccurrence(value) {
  const date = toDate(value)
  if (!date) return null
  const today = new Date()
  today.setHours(0, 0, 0, 0)
  const next = new Date(date)
  next.setFullYear(today.getFullYear())
  if (next < today) next.setFullYear(today.getFullYear() + 1)
  return next
}

/** For <input type="date"> values. */
export function toInputDate(value) {
  if (!value) return ''
  return String(value).slice(0, 10)
}

function toDate(value) {
  if (!value) return null
  if (value instanceof Date) return new Date(value)
  // "2025-06-14" is parsed as UTC midnight; keep the calendar day intact.
  const date = new Date(value.length === 10 ? `${value}T00:00:00` : value)
  return Number.isNaN(date.getTime()) ? null : date
}

export const dateTypeLabels = {
  ANNIVERSARY: 'Anniversary',
  BIRTHDAY: 'Birthday',
  MEMORY: 'Memory',
  OTHER: 'Other',
}
