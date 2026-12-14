import { useEffect, useState } from 'react'
import { countdown, elapsed } from '../../utils/format'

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

  if (remaining.done) {
    return (
      <p className="font-hand text-xl text-rose-500">
        Today is the day ❤️
      </p>
    )
  }

  return <Cells compact={compact} values={remaining} />
}

/**
 * The same four boxes in the other direction: time since a date, ticking up.
 * Used where a countdown would be wrong — an anniversary keeps counting from
 * the day it started instead of rewinding to the next one.
 */
export function CountUp({ since, compact = false, caption }) {
  const [passed, setPassed] = useState(() => elapsed(since))

  useEffect(() => {
    setPassed(elapsed(since))
    const timer = window.setInterval(() => setPassed(elapsed(since)), 1000)
    return () => window.clearInterval(timer)
  }, [since])

  if (passed.done) {
    return <p className="font-hand text-xl text-rose-500">It starts today ❤️</p>
  }

  return (
    <div>
      <Cells compact={compact} values={passed} />
      {caption && <p className="mt-2 text-[11px] uppercase tracking-wider text-ink-faint">{caption}</p>}
    </div>
  )
}

function Cells({ values, compact }) {
  const cells = [
    { value: values.days, label: 'days' },
    { value: values.hours, label: 'hours' },
    { value: values.minutes, label: 'mins' },
    { value: values.seconds, label: 'secs' },
  ]

  return (
    <div className="grid grid-cols-4 gap-1.5 sm:gap-2 md:gap-3">
      {cells.map((cell) => (
        <div
          key={cell.label}
          className={`flex min-w-0 flex-col items-center rounded-xl bg-surface/80 ${
            compact ? 'px-1.5 py-1.5 sm:px-2' : 'px-2 py-2.5 sm:px-3'
          } shadow-card ring-1 ring-inset ring-ink/5`}
        >
          <span
            className={`font-display tabular-nums ${
              compact ? 'text-base sm:text-lg' : 'text-xl sm:text-2xl'
            } leading-none text-ink`}
          >
            {String(cell.value).padStart(2, '0')}
          </span>
          <span className="mt-1 text-[9px] uppercase tracking-wider text-ink-faint sm:text-[10px]">
            {cell.label}
          </span>
        </div>
      ))}
    </div>
  )
}
