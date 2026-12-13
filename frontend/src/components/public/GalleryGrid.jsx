import { LayoutGrid, Columns3 } from 'lucide-react'
import PhotoCard, { PolaroidCard } from './PhotoCard'

const GRID = 'grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3'
const MASONRY = 'columns-1 gap-5 sm:columns-2 lg:columns-3 [&>*]:mb-5 [&>*]:break-inside-avoid'

/**
 * Two ways to look at the same photographs:
 *  - Grid: even cards, easy to scan
 *  - Masonry: polaroid stack, portrait and landscape sit together naturally
 * The switch is a view preference, not a different data request.
 */
export default function GalleryGrid({ photos, view, onChangeView, onOpen }) {
  return (
    <div className="space-y-6">
      <div className="flex justify-end">
        <div className="inline-flex rounded-full border border-ink/10 bg-surface/70 p-1">
          <button
            type="button"
            onClick={() => onChangeView('grid')}
            className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs transition ${
              view === 'grid' ? 'bg-brand text-on-brand shadow-card' : 'text-ink-soft hover:text-rose-600'
            }`}
          >
            <LayoutGrid className="h-3.5 w-3.5" /> Grid
          </button>
          <button
            type="button"
            onClick={() => onChangeView('masonry')}
            className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs transition ${
              view === 'masonry' ? 'bg-brand text-on-brand shadow-card' : 'text-ink-soft hover:text-rose-600'
            }`}
          >
            <Columns3 className="h-3.5 w-3.5" /> Masonry
          </button>
        </div>
      </div>

      {view === 'masonry' ? (
        <div className={MASONRY}>
          {photos.map((photo, index) => (
            <PolaroidCard key={photo.id} photo={photo} index={index} onOpen={onOpen} />
          ))}
        </div>
      ) : (
        <div className={GRID}>
          {photos.map((photo, index) => (
            <PhotoCard key={photo.id} photo={photo} index={index} onOpen={onOpen} />
          ))}
        </div>
      )}
    </div>
  )
}
