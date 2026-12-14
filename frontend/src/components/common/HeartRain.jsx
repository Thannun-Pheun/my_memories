import { useMemo } from 'react'
import HeartMark from './HeartMark'

/**
 * Hearts drifting down behind the page, like slow rain.
 *
 * Decorative only: the layer is `pointer-events: none`, `aria-hidden`, sits at
 * z-index -1 so it paints above the page wash but under every card, and is
 * removed outright under prefers-reduced-motion (see `.heart-rain` in index.css).
 *
 * Geometry comes from a deterministic pseudo-random rather than Math.random, so
 * a re-render never reshuffles a field the visitor is already watching.
 */
const HEART_COUNT = 22
const SIZES = [10, 14, 18, 24]
const TONES = ['text-rose-200', 'text-rose-300', 'text-rose-400']

/** Stable 0..1 noise for one heart; the seed picks which "random" value to draw. */
function noise(index, seed) {
  const value = Math.sin(index * 12.9898 + seed * 78.233) * 43758.5453
  return value - Math.floor(value)
}

function heartAt(index) {
  return {
    tone: TONES[index % TONES.length],
    left: `${Math.round(noise(index, 1) * 96)}%`,
    size: SIZES[index % SIZES.length] + Math.round(noise(index, 2) * 6),
    // A negative delay starts each heart mid-flight, so the sky is never empty.
    duration: 11 + noise(index, 3) * 10,
    delay: -(noise(index, 4) * (11 + noise(index, 3) * 10)),
    sway: 40 - noise(index, 5) * 80,
    opacity: 0.25 + noise(index, 6) * 0.3,
  }
}

export default function HeartRain() {
  const hearts = useMemo(
    () => Array.from({ length: HEART_COUNT }, (_, index) => heartAt(index)),
    [],
  )

  return (
    <div className="heart-rain" aria-hidden="true">
      {hearts.map((heart, index) => (
        <span
          key={index}
          className={`heart-rain__heart ${heart.tone}`}
          style={{
            left: heart.left,
            width: `${heart.size}px`,
            height: `${heart.size}px`,
            '--fall-duration': `${heart.duration.toFixed(2)}s`,
            '--fall-delay': `${heart.delay.toFixed(2)}s`,
            '--fall-sway': `${heart.sway.toFixed(0)}px`,
            '--fall-opacity': heart.opacity.toFixed(2),
          }}
        >
          <HeartMark className="h-full w-full" />
        </span>
      ))}
    </div>
  )
}
