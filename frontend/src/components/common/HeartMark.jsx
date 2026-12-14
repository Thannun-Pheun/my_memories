/** The little heart used by the navbar, the footer and the falling-hearts layer. */
export default function HeartMark({ className = 'h-4 w-4' }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
      <path d="M12 21s-7.2-4.5-9.4-8.6C1 9.1 2.6 5.6 5.9 4.8c2-.5 3.9.4 5 2 .1.2.2.3.3.4.1-.1.2-.2.3-.4 1.1-1.6 3-2.5 5-2 3.3.8 4.9 4.3 3.3 7.6C19.2 16.5 12 21 12 21z" />
    </svg>
  )
}
