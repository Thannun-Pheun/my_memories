import { motion } from 'framer-motion'
import { formatMonthYear, formatDate } from '../../utils/format'

/**
 * Vertical timeline. On desktop the milestones alternate left and right of the
 * spine; on mobile everything sits to the right of a single line so nothing
 * alternates off screen.
 */
export default function StoryTimeline({ events }) {
  return (
    <div className="relative">
      {/* the spine */}
      <span className="absolute left-4 top-2 h-full w-px bg-gradient-to-b from-rose-200 via-rose-100 to-transparent sm:left-1/2" />

      <ol className="space-y-10">
        {events.map((event, index) => {
          const alignRight = index % 2 === 1
          return (
            <motion.li
              key={event.id}
              initial={{ opacity: 0, y: 18 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: '-70px' }}
              transition={{ duration: 0.45, ease: [0.22, 0.61, 0.36, 1] }}
              className={`relative pl-12 sm:w-1/2 sm:pl-0 ${
                alignRight ? 'sm:ml-auto sm:pl-12' : 'sm:pr-12 sm:text-right'
              }`}
            >
              {/* the dot */}
              <span
                className={`absolute top-3 h-2.5 w-2.5 rounded-full bg-rose-400 ring-4 ring-rose-100 ${
                  alignRight ? 'left-[11px] sm:left-[-5px]' : 'left-[11px] sm:right-[-5px]'
                }`}
              />

              <div className="surface p-5">
                <p className="eyebrow">{formatMonthYear(event.eventDate)}</p>
                <h3 className="mt-1.5 font-display text-lg leading-snug">{event.title}</h3>
                {event.description && (
                  <p className="mt-2 text-sm leading-relaxed text-ink-soft">{event.description}</p>
                )}
                {event.photoImageUrl && (
                  <img
                    src={event.photoImageUrl}
                    alt={event.title}
                    loading="lazy"
                    className="mt-4 h-44 w-full rounded-xl object-cover"
                  />
                )}
                <p className="mt-3 text-[11px] uppercase tracking-wider text-ink-faint">
                  {formatDate(event.eventDate)}
                </p>
              </div>
            </motion.li>
          )
        })}
      </ol>
    </div>
  )
}
