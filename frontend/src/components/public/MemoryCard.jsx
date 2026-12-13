import { motion } from 'framer-motion'
import { formatDate } from '../../utils/format'

/**
 * A memory is text first and photo second. When there is no photo the card
 * still works, because most memories happen before anyone thinks to take one.
 */
export default function MemoryCard({ memory, index = 0, onOpen }) {
  return (
    <motion.article
      initial={{ opacity: 0, y: 16 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: '-60px' }}
      transition={{ duration: 0.42, delay: Math.min(index * 0.05, 0.3) }}
      className="surface group overflow-hidden"
    >
      <div className={memory.photoImageUrl ? 'sm:flex' : ''}>
        {memory.photoImageUrl && (
          <button
            type="button"
            onClick={() => onOpen?.(memory)}
            className="block w-full shrink-0 overflow-hidden bg-paper sm:w-52"
            aria-label={`Open ${memory.title}`}
          >
            <img
              src={memory.photoImageUrl}
              alt={memory.title}
              loading="lazy"
              className="h-44 w-full object-cover transition-transform duration-500 ease-soft group-hover:scale-[1.03] sm:h-full"
            />
          </button>
        )}

        <div className="flex-1 p-5">
          <p className="eyebrow">{formatDate(memory.dateTaken)}</p>
          <h3 className="mt-1.5 font-display text-lg leading-snug">{memory.title}</h3>
          <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-ink-soft">
            {memory.description}
          </p>
        </div>
      </div>
    </motion.article>
  )
}
