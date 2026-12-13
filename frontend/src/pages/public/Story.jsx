import { Link } from 'react-router-dom'
import useFetch from '../../hooks/useFetch'
import { timeline as timelineApi } from '../../services/content'
import { EmptyState, ErrorState, Loader } from '../../components/common/Feedback'
import StoryTimeline from '../../components/public/StoryTimeline'
import { daysFromToday } from '../../utils/format'

export default function Story() {
  const { data, loading, error, reload } = useFetch(() => timelineApi.list(), [])
  const events = data || []

  // The oldest milestone is usually "the day we met" — nice to name it.
  const firstEvent = events.length > 0 ? events[events.length - 1] : null

  return (
    <section className="page-shell pt-12">
      <header className="mx-auto max-w-2xl text-center">
        <p className="eyebrow">Our story</p>
        <h1 className="mt-2 font-display text-3xl leading-tight sm:text-4xl">
          How we got here
        </h1>
        <p className="mt-3 text-sm leading-relaxed text-ink-soft sm:text-base">
          {firstEvent
            ? `It started on ${new Date(`${firstEvent.eventDate}T00:00:00`).toLocaleDateString('en-GB', {
                day: 'numeric',
                month: 'long',
                year: 'numeric',
              })} — ${Math.abs(daysFromToday(firstEvent.eventDate))} days ago — and it has not stopped since.`
            : 'The milestones we wrote down, in the order they happened.'}
        </p>
      </header>

      <div className="mt-14">
        {loading && <Loader label="Unrolling the story…" />}
        {error && <ErrorState message={error.message} onRetry={reload} />}
        {!loading && !error && events.length === 0 && (
          <EmptyState
            title="The first page is blank"
            description="Add a milestone from the admin dashboard — the day you met is a good place to start."
            action={
              <Link to="/gallery" className="btn-ghost mt-1">
                Browse photos instead
              </Link>
            }
          />
        )}
        {events.length > 0 && <StoryTimeline events={events} />}
      </div>
    </section>
  )
}
