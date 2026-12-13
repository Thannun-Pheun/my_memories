import { motion } from 'framer-motion'
import { PenLine } from 'lucide-react'
import useFetch from '../../hooks/useFetch'
import { messages as messageApi } from '../../services/content'
import { EmptyState, ErrorState, Loader } from '../../components/common/Feedback'
import { formatDate } from '../../utils/format'

const TILTS = ['-rotate-1', 'rotate-1', '-rotate-[0.5deg]', 'rotate-[1.5deg]']

export default function Messages() {
  const { data, loading, error, reload } = useFetch(() => messageApi.list(), [])
  const notes = data || []

  return (
    <section className="page-shell pt-12">
      <header className="mx-auto max-w-2xl text-center">
        <p className="eyebrow">Little notes</p>
        <h1 className="mt-2 font-display text-3xl leading-tight sm:text-4xl">
          Things we wrote down
        </h1>
        <p className="mt-3 text-sm leading-relaxed text-ink-soft sm:text-base">
          Short notes, kept on the fridge door of the internet.
        </p>
      </header>

      <div className="mt-12">
        {loading && <Loader label="Opening the drawer…" />}
        {error && <ErrorState message={error.message} onRetry={reload} />}
        {!loading && !error && notes.length === 0 && (
          <EmptyState
            title="No notes yet"
            description="Write the first one from the admin dashboard. It does not have to be long."
          />
        )}

        <div className="columns-1 gap-5 sm:columns-2 lg:columns-3 [&>*]:mb-5 [&>*]:break-inside-avoid">
          {notes.map((note, index) => (
            <motion.article
              key={note.id}
              initial={{ opacity: 0, y: 14 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: '-50px' }}
              transition={{ duration: 0.4, delay: Math.min(index * 0.05, 0.3) }}
              whileHover={{ rotate: 0, y: -3 }}
              className={`relative rounded-sm bg-surface p-6 shadow-polaroid transition-transform duration-300 ${
                TILTS[index % TILTS.length]
              }`}
            >
              <PenLine className="h-4 w-4 text-rose-300" />
              <p className="mt-3 whitespace-pre-line font-hand text-xl leading-relaxed text-ink-soft">
                {note.content}
              </p>
              <div className="mt-5 flex items-end justify-between gap-3 border-t border-dashed border-ink/10 pt-3">
                <span className="font-hand text-base text-rose-500">— {note.author}</span>
                {note.displayDate && (
                  <span className="text-[10px] uppercase tracking-wider text-ink-faint">
                    {formatDate(note.displayDate)}
                  </span>
                )}
              </div>
            </motion.article>
          ))}
        </div>
      </div>
    </section>
  )
}
