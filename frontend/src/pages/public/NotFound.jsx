import { Link } from 'react-router-dom'
import { Home as HomeIcon } from 'lucide-react'
import { HeartMark } from '../../components/common/Layout'

export default function NotFound() {
  return (
    <section className="page-shell flex min-h-[60vh] flex-col items-center justify-center gap-4 text-center">
      <HeartMark className="h-8 w-8 text-rose-200" />
      <h1 className="font-display text-4xl">This page wandered off</h1>
      <p className="max-w-sm text-sm leading-relaxed text-ink-soft">
        The link may be old, or the page may never have existed. Either way, everything
        worth seeing is a step away.
      </p>
      <Link to="/" className="btn-primary mt-2">
        <HomeIcon className="h-4 w-4" /> Back home
      </Link>
    </section>
  )
}
