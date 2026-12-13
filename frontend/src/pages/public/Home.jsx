import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import { ArrowRight, CalendarHeart, Images, Quote } from 'lucide-react'
import useFetch from '../../hooks/useFetch'
import { photos as photoApi, specialDates as dateApi } from '../../services/content'
import { EmptyState, ErrorState, Loader } from '../../components/common/Feedback'
import PhotoCard, { PolaroidCard } from '../../components/public/PhotoCard'
import Countdown from '../../components/public/Countdown'
import Lightbox from '../../components/public/Lightbox'
import { nextOccurrence } from '../../utils/format'

export default function Home() {
  const featured = useFetch(() => photoApi.featured(), [])
  const dates = useFetch(() => dateApi.list(), [])
  const [active, setActive] = useState(null)

  const openPhoto = (photo) => setActive(photo)

  const upcoming = useMemo(() => {
    const list = dates.data || []
    if (list.length === 0) return null
    return list
      .map((item) => ({
        ...item,
        when: item.recurring ? nextOccurrence(item.eventDate) : new Date(`${item.eventDate}T00:00:00`),
      }))
      .filter((item) => item.when && item.when >= new Date(new Date().toDateString()))
      .sort((a, b) => a.when - b.when)[0] || null
  }, [dates.data])

  return (
    <>
      {/* ── Hero ─────────────────────────────────────────────── */}
      <section className="page-shell relative pt-10 sm:pt-16">
        <div className="mx-auto max-w-3xl text-center">
          <motion.p
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
            className="eyebrow"
          >
            A quiet place, just for us
          </motion.p>

          <motion.h1
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.08 }}
            className="mt-4 font-display text-4xl leading-tight sm:text-6xl"
          >
            Our Little World
            <span className="ml-2 align-middle text-2xl text-rose-400 sm:text-3xl">❤️</span>
          </motion.h1>

          <motion.p
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.16 }}
            className="mx-auto mt-5 max-w-xl text-base leading-relaxed text-ink-soft sm:text-lg"
          >
            Every photo, every ordinary Tuesday, every date worth counting down to —
            kept in one warm little corner of the internet.
          </motion.p>

          <motion.div
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.24 }}
            className="mt-8 flex flex-wrap items-center justify-center gap-3"
          >
            <Link to="/gallery" className="btn-primary">
              Explore memories <ArrowRight className="h-4 w-4" />
            </Link>
            <Link to="/story" className="btn-ghost">
              Read our story
            </Link>
          </motion.div>
        </div>
      </section>

      {/* ── Countdown teaser ─────────────────────────────────── */}
      {upcoming && (
        <section className="page-shell mt-14">
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.5 }}
            className="surface grain relative flex flex-col items-center gap-4 overflow-hidden p-7 text-center sm:flex-row sm:justify-between sm:text-left"
          >
            <div>
              <p className="eyebrow inline-flex items-center gap-1.5">
                <CalendarHeart className="h-3.5 w-3.5" /> Coming up
              </p>
              <h2 className="mt-1.5 font-display text-2xl">{upcoming.title}</h2>
            </div>
            <Countdown target={upcoming.when.toISOString()} />
          </motion.div>
        </section>
      )}

      {/* ── Featured photos ──────────────────────────────────── */}
      <section className="page-shell mt-16">
        <div className="mb-6 flex items-end justify-between gap-4">
          <div>
            <p className="eyebrow">Featured</p>
            <h2 className="mt-1 font-display text-2xl sm:text-3xl">Moments we keep coming back to</h2>
          </div>
          <Link
            to="/gallery"
            className="hidden items-center gap-1 text-sm text-rose-500 transition hover:gap-2 hover:text-rose-600 sm:inline-flex"
          >
            All photos <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        {featured.loading && <Loader label="Fetching our favourites…" />}
        {featured.error && (
          <ErrorState message={featured.error.message} onRetry={featured.reload} />
        )}
        {!featured.loading && !featured.error && featured.data?.length === 0 && (
          <EmptyState
            title="No featured photos yet"
            description="Mark a photo as featured in the admin dashboard and it will greet you here."
            action={
              <Link to="/gallery" className="btn-ghost mt-1">
                <Images className="h-4 w-4" /> Open the gallery
              </Link>
            }
          />
        )}
        {featured.data?.length > 0 && (
          <>
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {featured.data.slice(0, 6).map((photo, index) => (
                <PhotoCard key={photo.id} photo={photo} index={index} onOpen={openPhoto} />
              ))}
            </div>

            {/* a small polaroid strip, for texture */}
            <div className="mt-10 grid grid-cols-3 gap-4 sm:grid-cols-4 lg:grid-cols-5">
              {featured.data.slice(0, 5).map((photo, index) => (
                <PolaroidCard key={`p-${photo.id}`} photo={photo} index={index} onOpen={openPhoto} />
              ))}
            </div>
          </>
        )}
      </section>

      {/* ── Quick navigation ─────────────────────────────────── */}
      <section className="page-shell mt-20 grid gap-5 sm:grid-cols-3">
        {[
          {
            to: '/story',
            icon: Quote,
            title: 'Our story',
            text: 'The milestones, in the order they happened.',
          },
          {
            to: '/special-dates',
            icon: CalendarHeart,
            title: 'Special dates',
            text: 'Anniversaries and birthdays, with a live countdown.',
          },
          {
            to: '/messages',
            icon: Images,
            title: 'Little notes',
            text: 'The things we wrote down for each other.',
          },
        ].map(({ to, icon: Icon, title, text }, index) => (
          <motion.div
            key={to}
            initial={{ opacity: 0, y: 14 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.42, delay: index * 0.06 }}
          >
            <Link
              to={to}
              className="surface group flex h-full flex-col gap-2 p-6 transition-shadow hover:shadow-lift"
            >
              <Icon className="h-5 w-5 text-rose-400" />
              <h3 className="font-display text-lg">{title}</h3>
              <p className="text-sm leading-relaxed text-ink-soft">{text}</p>
              <span className="mt-auto inline-flex items-center gap-1 pt-3 text-xs text-rose-500">
                Take a look <ArrowRight className="h-3.5 w-3.5 transition group-hover:translate-x-0.5" />
              </span>
            </Link>
          </motion.div>
        ))}
      </section>

      <Lightbox
        photo={active}
        photos={featured.data || []}
        onClose={() => setActive(null)}
        onNavigate={setActive}
      />
    </>
  )
}
