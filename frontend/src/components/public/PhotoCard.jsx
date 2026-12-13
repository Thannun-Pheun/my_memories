import { motion } from 'framer-motion'
import { MapPin } from 'lucide-react'
import { formatDate } from '../../utils/format'

/**
 * Gallery card. The caption slides up on hover, and the image lifts 3–4px —
 * enough to feel alive, small enough to stay calm.
 */
export default function PhotoCard({ photo, onOpen, index = 0 }) {
  return (
    <motion.button
      type="button"
      onClick={() => onOpen?.(photo)}
      initial={{ opacity: 0, y: 14 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: '-60px' }}
      transition={{ duration: 0.42, delay: Math.min(index * 0.04, 0.3), ease: [0.22, 0.61, 0.36, 1] }}
      whileHover={{ y: -4 }}
      className="group relative block w-full overflow-hidden rounded-card bg-surface text-left shadow-card
                 transition-shadow duration-300 hover:shadow-lift focus:outline-none
                 focus-visible:ring-2 focus-visible:ring-rose-400"
    >
      <div className="aspect-[4/3] overflow-hidden bg-paper">
        <img
          src={photo.imageUrl}
          alt={photo.title}
          loading="lazy"
          className="h-full w-full object-cover transition-transform duration-500 ease-soft group-hover:scale-[1.04]"
        />
      </div>

      <div className="space-y-1 p-4">
        <div className="flex items-center justify-between gap-2">
          <h3 className="truncate font-display text-base leading-snug">{photo.title}</h3>
          {photo.featured && <span className="chip shrink-0">Featured</span>}
        </div>
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-ink-faint">
          {photo.dateTaken && <span>{formatDate(photo.dateTaken)}</span>}
          {photo.location && (
            <span className="inline-flex items-center gap-1">
              <MapPin className="h-3 w-3" /> {photo.location}
            </span>
          )}
          {photo.categoryName && <span className="text-rose-400">· {photo.categoryName}</span>}
        </div>
      </div>
    </motion.button>
  )
}

/** The same photo as a polaroid: white border, slight tilt, handwritten caption. */
export function PolaroidCard({ photo, onOpen, index = 0 }) {
  const tilt = ['-rotate-2', 'rotate-1', '-rotate-1', 'rotate-2'][index % 4]

  return (
    <motion.button
      type="button"
      onClick={() => onOpen?.(photo)}
      initial={{ opacity: 0, y: 16 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: '-60px' }}
      transition={{ duration: 0.45, delay: Math.min(index * 0.05, 0.35) }}
      whileHover={{ rotate: 0, y: -5, scale: 1.015 }}
      className={`group block w-full rounded-sm bg-surface p-3 pb-4 text-left shadow-polaroid
                  transition-transform duration-300 ease-soft ${tilt}`}
    >
      <div className="aspect-square overflow-hidden bg-paper">
        <img
          src={photo.imageUrl}
          alt={photo.title}
          loading="lazy"
          className="h-full w-full object-cover"
        />
      </div>
      <p className="mt-3 truncate font-hand text-lg leading-none text-ink-soft">{photo.title}</p>
      <p className="mt-1 text-[10px] uppercase tracking-wider text-ink-faint">
        {formatDate(photo.dateTaken)}
      </p>
    </motion.button>
  )
}
