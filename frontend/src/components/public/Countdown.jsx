import { useEffect, useState } from 'react'
import { countdown } from '../../utils/format'

/**
 * A live countdown. It re-renders every second, so it is deliberately tiny:
 * four boxes and no layout thrash.
 */
export default function Countdown({ target, compact = false }) {
  const [remaining, setRemaining] = useState(() => countdown(target))

  useEffect(() => {
    setRemaining(countdown(target))
    const timer = window.setInterval(() => setRemaining(countdown(target)), 1000)
    return () => window.clearInterval(timer)
  }, [target])

  const cells = [
    { value: remaining.days, label: 'days' },
    { value: remaining.hours, label: 'hours' },
    { value: remaining.minutes, label: 'mins' },
    { value: remaining.seconds, label: 'secs' },
  ]

  if (remaining.done) {
    return (
      <p className="font-hand text-xl text-rose-500">
        Today is the day ❤️
      </p>
    )
  }

  return (
    <div className={`flex ${compact ? 'gap-2' : 'gap-3'}`}>
      {cells.map((cell) => (
        <div
          key={cell.label}
          className={`flex flex-col items-center rounded-xl bg-surface/80 ${
            compact ? 'min-w-[3rem] px-2 py-1.5' : 'min-w-[4rem] px-3 py-2.5'
          } shadow-card ring-1 ring-inset ring-ink/5`}
        >
          <span
            className={`font-display tabular-nums ${compact ? 'text-lg' : 'text-2xl'} leading-none text-ink`}
          >
            {String(cell.value).padStart(2, '0')}
          </span>
          <span className="mt-1 text-[10px] uppercase tracking-wider text-ink-faint">
            {cell.label}
          </span>
        </div>
      ))}
    </div>
  )
}
