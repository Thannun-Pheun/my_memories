import { useEffect } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { ChevronLeft, ChevronRight, MapPin, X } from 'lucide-react'
import { formatDate } from '../../utils/format'

/**
 * Full-screen photo viewer.
 * Arrow keys move between photos, Escape closes — the same habits as any gallery.
 */
export default function Lightbox({ photo, photos = [], onClose, onNavigate }) {
  const index = photos.findIndex((item) => item.id === photo?.id)
  const hasPrev = index > 0
  const hasNext = index >= 0 && index < photos.length - 1

  useEffect(() => {
    if (!photo) return
    const onKey = (event) => {
      if (event.key === 'Escape') onClose()
      if (event.key === 'ArrowLeft' && hasPrev) onNavigate(photos[index - 1])
      if (event.key === 'ArrowRight' && hasNext) onNavigate(photos[index + 1])
    }
    document.addEventListener('keydown', onKey)
    const previous = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.removeEventListener('keydown', onKey)
      document.body.style.overflow = previous
    }
  }, [photo, photos, index, hasPrev, hasNext, onClose, onNavigate])

  return (
    <AnimatePresence>
      {photo && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.22 }}
          className="fixed inset-0 z-50 flex flex-col bg-scrim/90 backdrop-blur-md"
        >
          <div className="flex items-center justify-between px-5 py-4 text-white">
            <span className="font-hand text-lg opacity-80">
              {index + 1} / {photos.length}
            </span>
            <button
              type="button"
              onClick={onClose}
              className="rounded-full p-2 transition hover:bg-white/10"
              aria-label="Close viewer"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          <div className="relative flex flex-1 items-center justify-center px-4 pb-4">
            {hasPrev && (
              <button
                type="button"
                onClick={() => onNavigate(photos[index - 1])}
                className="absolute left-3 z-10 rounded-full bg-white/10 p-3 text-white transition hover:bg-white/20 sm:left-6"
                aria-label="Previous photo"
              >
                <ChevronLeft className="h-5 w-5" />
              </button>
            )}

            <motion.figure
              key={photo.id}
              initial={{ opacity: 0, scale: 0.98 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.28, ease: [0.22, 0.61, 0.36, 1] }}
              className="flex max-h-full w-full max-w-4xl flex-col items-center"
            >
              <img
                src={photo.imageUrl}
                alt={photo.title}
                className="max-h-[68vh] w-auto max-w-full rounded-lg object-contain shadow-lift"
              />
              <figcaption className="mt-5 max-w-xl text-center text-white">
                <h2 className="font-display text-2xl">{photo.title}</h2>
                <div className="mt-1 flex flex-wrap items-center justify-center gap-x-3 text-xs opacity-80">
                  <span>{formatDate(photo.dateTaken)}</span>
                  {photo.location && (
                    <span className="inline-flex items-center gap-1">
                      <MapPin className="h-3 w-3" /> {photo.location}
                    </span>
                  )}
                  {photo.categoryName && <span>· {photo.categoryName}</span>}
                </div>
                {photo.description && (
                  <p className="mt-3 text-sm leading-relaxed opacity-85">{photo.description}</p>
                )}
              </figcaption>
            </motion.figure>

            {hasNext && (
              <button
                type="button"
                onClick={() => onNavigate(photos[index + 1])}
                className="absolute right-3 z-10 rounded-full bg-white/10 p-3 text-white transition hover:bg-white/20 sm:right-6"
                aria-label="Next photo"
              >
                <ChevronRight className="h-5 w-5" />
              </button>
            )}
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
