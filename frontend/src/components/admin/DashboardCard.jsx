import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'

const TONES = {
  rose: 'bg-rose-50 text-rose-600',
  blush: 'bg-blush text-rose-700',
  lavender: 'bg-lavender text-tone-indigo',
  peach: 'bg-peach text-tone-amber',
  sage: 'bg-sage text-tone-emerald',
  cream: 'bg-surface text-ink-soft',
}

/** One number, one label, one accent colour. Six of these make the dashboard. */
export default function DashboardCard({ icon: Icon, label, value, to, tone = 'rose', index = 0 }) {
  const body = (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35, delay: index * 0.05 }}
      className="surface flex items-center gap-4 p-5 transition-shadow hover:shadow-lift"
    >
      <span className={`flex h-11 w-11 items-center justify-center rounded-2xl ${TONES[tone]}`}>
        <Icon className="h-5 w-5" />
      </span>
      <div>
        <p className="text-[11px] uppercase tracking-wider text-ink-faint">{label}</p>
        <p className="font-display text-2xl leading-tight tabular-nums">{value ?? '—'}</p>
      </div>
    </motion.div>
  )

  return to ? <Link to={to}>{body}</Link> : body
}
