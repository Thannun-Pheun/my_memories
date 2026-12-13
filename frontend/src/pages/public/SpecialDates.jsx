import { motion } from 'framer-motion'
import { CalendarHeart, Cake, HeartHandshake, Sparkles } from 'lucide-react'
import useFetch from '../../hooks/useFetch'
import { specialDates as dateApi } from '../../services/content'
import { EmptyState, ErrorState, Loader } from '../../components/common/Feedback'
import Countdown from '../../components/public/Countdown'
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

export default function SpecialDates() {
  const { data, loading, error, reload } = useFetch(() => dateApi.list(), [])
  const dates = data || []

  return (
    <section className="page-shell pt-12">
      <header className="mx-auto max-w-2xl text-center">
        <p className="eyebrow">Special dates</p>
        <h1 className="mt-2 font-display text-3xl leading-tight sm:text-4xl">
          Days that mean something
        </h1>
        <p className="mt-3 text-sm leading-relaxed text-ink-soft sm:text-base">
          The ones we never want to forget, with a quiet countdown running underneath.
        </p>
      </header>

      <div className="mt-12">
        {loading && <Loader label="Counting the days…" />}
        {error && <ErrorState message={error.message} onRetry={reload} />}
        {!loading && !error && dates.length === 0 && (
          <EmptyState
            title="No dates saved yet"
            description="Add your anniversary, birthdays or the day you met from the admin dashboard."
          />
        )}

        <div className="grid gap-5 sm:grid-cols-2">
          {dates.map((item, index) => {
            const Icon = ICONS[item.type] || CalendarHeart
            const target = item.recurring ? nextOccurrence(item.eventDate) : new Date(`${item.eventDate}T00:00:00`)
            const passed = daysFromToday(item.eventDate) < 0

            return (
              <motion.article
                key={item.id}
                initial={{ opacity: 0, y: 16 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: '-60px' }}
                transition={{ duration: 0.42, delay: Math.min(index * 0.05, 0.3) }}
                className={`surface grain relative overflow-hidden bg-gradient-to-br p-6 ${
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
                      {item.recurring && item.type === 'BIRTHDAY' ? ' · every year' : ''}
                      {item.recurring && item.type !== 'BIRTHDAY' ? ' · yearly' : ''}
                    </p>
                  </div>
                </div>

                {item.description && (
                  <p className="mt-3 text-sm leading-relaxed text-ink-soft">{item.description}</p>
                )}

                <div className="mt-5">
                  {passed && !item.recurring ? (
                    <p className="font-hand text-lg text-ink-soft">
                      {Math.abs(daysFromToday(item.eventDate))} days ago
                    </p>
                  ) : (
                    <Countdown target={target.toISOString()} compact />
                  )}
                </div>
              </motion.article>
            )
          })}
        </div>
      </div>
    </section>
  )
}
