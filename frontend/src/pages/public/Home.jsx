import { useState } from 'react'
import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import { ArrowRight, CalendarHeart, Images, Quote } from 'lucide-react'
import useFetch from '../../hooks/useFetch'
import { photos as photoApi, specialDates as dateApi } from '../../services/content'
import { EmptyState, ErrorState, Loader } from '../../components/common/Feedback'
import PhotoCard, { PolaroidCard } from '../../components/public/PhotoCard'
import Lightbox from '../../components/public/Lightbox'
import SpecialDateCard from '../../components/public/SpecialDateCard'

export default function Home() {
  const featured = useFetch(() => photoApi.featured(), [])
  const dates = useFetch(() => dateApi.display(), [])
  const [active, setActive] = useState(null)

  const openPhoto = (photo) => setActive(photo)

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
            className="mt-4 font-display text-3xl leading-tight sm:text-5xl lg:text-6xl"
          >
            Our Little World
            <span className="ml-2 align-middle text-xl text-rose-400 sm:text-2xl lg:text-3xl">❤️</span>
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

      {/* ── Special dates ─────────────────────────────────────── */}
      <section className="page-shell mt-14">
        <div className="mb-6 flex items-end justify-between gap-4">
          <div>
            <p className="eyebrow">Days that mean something</p>
            <h2 className="mt-1 font-display text-2xl sm:text-3xl">
              Our birthdays, and the day it started
            </h2>
          </div>
          <Link
            to="/special-dates"
            className="hidden items-center gap-1 text-sm text-rose-500 transition hover:gap-2 hover:text-rose-600 sm:inline-flex"
          >
            All dates <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        {dates.loading && <Loader label="Counting the days…" />}
        {dates.error && (
          <ErrorState message={dates.error.message} onRetry={dates.reload} />
        )}
        {dates.data?.length > 0 && (
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {dates.data.map((item, index) => (
              <SpecialDateCard key={item.id} item={item} index={index} />
            ))}
          </div>
        )}
      </section>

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

            {/* two solid rows on phones, one five-wide strip on desktop */}
            <div className="mt-10 grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-5">
              {featured.data.slice(0, 5).map((photo, index) => (
                <div key={`p-${photo.id}`} className={index === 4 ? 'hidden lg:block' : ''}>
                  <PolaroidCard photo={photo} index={index} onOpen={openPhoto} />
                </div>
              ))}
            </div>
          </>
        )}
      </section>

      {/* ── Quick navigation ─────────────────────────────────── */}
      <section className="page-shell mt-20 grid grid-cols-1 gap-5 sm:grid-cols-3">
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
