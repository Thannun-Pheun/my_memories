import { AlertCircle, Loader2, Sparkles } from 'lucide-react'

/** A quiet spinner. Never a blank screen: the visitor should know something is coming. */
export function Loader({ label = 'Loading our little world…' }) {
  return (
    <div className="flex flex-col items-center justify-center gap-3 py-20 text-ink-faint">
      <Loader2 className="h-5 w-5 animate-spin text-rose-400" />
      <p className="text-sm">{label}</p>
    </div>
  )
}

/** Skeleton cards keep the layout from jumping when the data arrives. */
export function CardSkeletons({ count = 6, className = '' }) {
  return (
    <div className={className}>
      {Array.from({ length: count }).map((_, index) => (
        <div
          key={index}
          className="h-64 animate-pulse rounded-card border border-ink/5 bg-surface/60"
        />
      ))}
    </div>
  )
}

export function EmptyState({ title, description, action }) {
  return (
    <div className="surface flex flex-col items-center gap-3 px-6 py-16 text-center">
      <Sparkles className="h-6 w-6 text-rose-300" />
      <h3 className="font-display text-xl">{title}</h3>
      {description && <p className="max-w-md text-sm text-ink-soft">{description}</p>}
      {action}
    </div>
  )
}

export function ErrorState({ message, onRetry }) {
  return (
    <div className="surface flex flex-col items-center gap-3 px-6 py-16 text-center">
      <AlertCircle className="h-6 w-6 text-rose-400" />
      <h3 className="font-display text-xl">Something went quiet</h3>
      <p className="max-w-md text-sm text-ink-soft">
        {message || 'We could not reach the server just now.'}
      </p>
      {onRetry && (
        <button type="button" onClick={onRetry} className="btn-ghost mt-1">
          Try again
        </button>
      )}
    </div>
  )
}
