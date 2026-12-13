import { useEffect, useMemo, useState } from 'react'
import { AlertCircle, Search } from 'lucide-react'
import useFetch from '../../hooks/useFetch'
import { categories as categoryApi, photos as photoApi } from '../../services/content'
import { CardSkeletons, EmptyState, ErrorState } from '../../components/common/Feedback'
import GalleryGrid from '../../components/public/GalleryGrid'
import Lightbox from '../../components/public/Lightbox'

const PAGE_SIZE = 12

export default function Gallery() {
  const [query, setQuery] = useState('')
  const [debouncedQuery, setDebouncedQuery] = useState('')
  const [categoryId, setCategoryId] = useState('')
  const [page, setPage] = useState(0)
  const [items, setItems] = useState([])
  const [meta, setMeta] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [active, setActive] = useState(null)
  const [view, setView] = useState(() => localStorage.getItem('olw.galleryView') || 'grid')
  const [reloadTick, setReloadTick] = useState(0)

  const categories = useFetch(() => categoryApi.list(), [])

  // Typing should not fire a request per keystroke.
  useEffect(() => {
    const timer = window.setTimeout(() => setDebouncedQuery(query.trim()), 350)
    return () => window.clearTimeout(timer)
  }, [query])

  // Any filter change starts again from the first page.
  useEffect(() => {
    setPage(0)
    setItems([])
  }, [debouncedQuery, categoryId])

  useEffect(() => {
    let cancelled = false
    setLoading(true)
    setError(null)

    photoApi
      .list({
        q: debouncedQuery || undefined,
        categoryId: categoryId || undefined,
        page,
        size: PAGE_SIZE,
        sort: 'dateTaken,desc',
      })
      .then((response) => {
        if (cancelled) return
        setMeta(response)
        setItems((current) => (page === 0 ? response.content : [...current, ...response.content]))
      })
      .catch((err) => {
        if (cancelled) return
        setError(err)
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })

    return () => {
      cancelled = true
    }
  }, [debouncedQuery, categoryId, page, reloadTick])

  const changeView = (next) => {
    setView(next)
    localStorage.setItem('olw.galleryView', next)
  }

  const activeList = useMemo(() => items, [items])

  return (
    <>
      <section className="page-shell pt-12">
        <header className="max-w-2xl">
          <p className="eyebrow">The gallery</p>
          <h1 className="mt-2 font-display text-3xl leading-tight sm:text-4xl">
            All the little moments
          </h1>
          <p className="mt-3 text-sm leading-relaxed text-ink-soft sm:text-base">
            Nothing here is a highlight reel. It is just us, in the order it happened.
          </p>
        </header>

        {/* filters */}
        <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="relative w-full sm:max-w-xs">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-faint" />
            <input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search by title, place…"
              className="field-input pl-10"
              aria-label="Search photos"
            />
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setCategoryId('')}
              className={`rounded-full px-3.5 py-1.5 text-xs transition ${
                categoryId === ''
                  ? 'bg-brand text-on-brand shadow-card'
                  : 'bg-surface/70 text-ink-soft ring-1 ring-inset ring-ink/10 hover:text-rose-600'
              }`}
            >
              Everything
            </button>
            {(categories.data || []).map((category) => (
              <button
                key={category.id}
                type="button"
                onClick={() => setCategoryId(String(category.id))}
                className={`rounded-full px-3.5 py-1.5 text-xs transition ${
                  categoryId === String(category.id)
                    ? 'bg-brand text-on-brand shadow-card'
                    : 'bg-surface/70 text-ink-soft ring-1 ring-inset ring-ink/10 hover:text-rose-600'
                }`}
              >
                {category.name}
              </button>
            ))}
          </div>
        </div>
      </section>

      <section className="page-shell mt-8">
        {loading && page === 0 && (
          <CardSkeletons count={6} className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3" />
        )}

        {error && (
          <ErrorState message={error.message} onRetry={() => setReloadTick((value) => value + 1)} />
        )}

        {!loading && !error && items.length === 0 && (
          <EmptyState
            title={debouncedQuery || categoryId ? 'Nothing matches that' : 'The gallery is still empty'}
            description={
              debouncedQuery || categoryId
                ? 'Try a different word, or clear the filters to see everything.'
                : 'Photos added from the admin dashboard will appear here, newest first.'
            }
          />
        )}

        {items.length > 0 && (
          <>
            <GalleryGrid photos={items} view={view} onChangeView={changeView} onOpen={setActive} />

            {meta && !meta.last && (
              <div className="mt-8 flex flex-col items-center gap-2">
                <button
                  type="button"
                  className="btn-ghost"
                  onClick={() => setPage((value) => value + 1)}
                  disabled={loading}
                >
                  {loading ? 'Loading…' : `Show more (${meta.totalElements - items.length} left)`}
                </button>
              </div>
            )}

            {meta && (
              <p className="mt-6 inline-flex items-center gap-1.5 text-xs text-ink-faint">
                <AlertCircle className="h-3 w-3" />
                {meta.totalElements} photo{meta.totalElements === 1 ? '' : 's'} in this little world
              </p>
            )}
          </>
        )}
      </section>

      <Lightbox
        photo={active}
        photos={activeList}
        onClose={() => setActive(null)}
        onNavigate={setActive}
      />
    </>
  )
}
