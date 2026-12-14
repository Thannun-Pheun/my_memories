import useFetch from '../../hooks/useFetch'
import { specialDates as dateApi } from '../../services/content'
import { EmptyState, ErrorState, Loader } from '../../components/common/Feedback'
import SpecialDateCard from '../../components/public/SpecialDateCard'

export default function SpecialDates() {
  const { data, loading, error, reload } = useFetch(() => dateApi.display(), [])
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

        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {dates.map((item, index) => (
            <SpecialDateCard key={item.id} item={item} index={index} />
          ))}
        </div>
      </div>
    </section>
  )
}
