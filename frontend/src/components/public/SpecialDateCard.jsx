import { motion } from 'framer-motion'
import { CalendarHeart, Cake, HeartHandshake, Sparkles } from 'lucide-react'
import Countdown, { CountUp } from './Countdown'
import { dateTypeLabels, daysFromToday, formatDate, nextOccurrence } from '../../utils/format'

const ICONS = {
  ANNIVERSARY: HeartHandshake,
  BIRTHDAY: Cake,
  MEMORY: Sparkles,
  OTHER: CalendarHeart,
}

const TINTS = {
  ANNIVERSARY: 'from-rose-50 to-blush',
  BIRTHDAY: 'from-peach to-cream',
  MEMORY: 'from-lavender to-cream',
  OTHER: 'from-sage to-cream',
}

/**
 * One special date, tinted by type and topped with a live counter. Shared by
 * the Home strip and the Special Dates page so the two can never drift apart:
 * birthdays count down to their next turn, a started anniversary counts up.
 */
export default function SpecialDateCard({ item, index = 0 }) {
  const Icon = ICONS[item.type] || CalendarHeart
  const target = item.recurring ? nextOccurrence(item.eventDate) : new Date(`${item.eventDate}T00:00:00`)
  const passed = daysFromToday(item.eventDate) < 0
  // An anniversary is not something to wait for: it counts up from the day it
  // started. Everything else counts down to its next turn.
  const countingUp = item.type === 'ANNIVERSARY' && passed
  const suffix = countingUp
    ? ' · and counting'
    : item.recurring && item.type === 'BIRTHDAY'
      ? ' · every year'
      : item.recurring
        ? ' · yearly'
        : ''

  return (
    <motion.article
      initial={{ opacity: 0, y: 16 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: '-60px' }}
      transition={{ duration: 0.42, delay: Math.min(index * 0.05, 0.3) }}
      className={`surface grain relative overflow-hidden bg-gradient-to-br p-5 sm:p-6 ${
        TINTS[item.type] || TINTS.OTHER
      }`}
    >
      <div className="flex items-start justify-between gap-3">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-surface/70 px-2.5 py-1 text-[11px] font-medium uppercase tracking-wider text-rose-600">
            <Icon className="h-3.5 w-3.5" />
            {dateTypeLabels[item.type] || 'Special'}
          </span>
          <h2 className="mt-3 font-display text-xl leading-snug">{item.title}</h2>
          <p className="mt-1 text-xs text-ink-faint">
            {formatDate(item.eventDate)}
            {suffix}
          </p>
        </div>
      </div>

      {item.description && (
        <p className="mt-3 text-sm leading-relaxed text-ink-soft">{item.description}</p>
      )}

      <div className="mt-5">
        {countingUp ? (
          <CountUp since={item.eventDate} compact caption={`since ${formatDate(item.eventDate)}`} />
        ) : passed && !item.recurring ? (
          <p className="font-hand text-lg text-ink-soft">
            {Math.abs(daysFromToday(item.eventDate))} days ago
          </p>
        ) : (
          <Countdown target={target.toISOString()} compact />
        )}
      </div>
    </motion.article>
  )
}
