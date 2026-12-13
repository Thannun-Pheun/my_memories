import { useEffect, useState } from 'react'
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom'
import { motion } from 'framer-motion'
import { Lock, Menu, X } from 'lucide-react'
import ThemeToggle from './ThemeToggle'

const LINKS = [
  { to: '/', label: 'Home' },
  { to: '/gallery', label: 'Gallery' },
  { to: '/story', label: 'Our Story' },
  { to: '/special-dates', label: 'Special Dates' },
  { to: '/messages', label: 'Messages' },
]

export function HeartMark({ className = 'h-4 w-4' }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
      <path d="M12 21s-7.2-4.5-9.4-8.6C1 9.1 2.6 5.6 5.9 4.8c2-.5 3.9.4 5 2 .1.2.2.3.3.4.1-.1.2-.2.3-.4 1.1-1.6 3-2.5 5-2 3.3.8 4.9 4.3 3.3 7.6C19.2 16.5 12 21 12 21z" />
    </svg>
  )
}

function Navbar() {
  const [open, setOpen] = useState(false)
  const [scrolled, setScrolled] = useState(false)
  const location = useLocation()

  useEffect(() => {
    setOpen(false)
  }, [location.pathname])

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  return (
    <header
      className={`sticky top-0 z-40 transition-all duration-300 ${
        scrolled ? 'border-b border-ink/5 bg-cream/85 backdrop-blur-md' : 'bg-transparent'
      }`}
    >
      <nav className="page-shell flex h-16 items-center justify-between">
        <Link to="/" className="group flex items-center gap-2">
          <HeartMark className="h-5 w-5 text-rose-500 transition group-hover:scale-110" />
          <span className="font-display text-lg tracking-tight">Our Little World</span>
        </Link>

        <div className="hidden items-center gap-1 md:flex">
          {LINKS.map((link) => (
            <NavLink
              key={link.to}
              to={link.to}
              end={link.to === '/'}
              className={({ isActive }) =>
                `rounded-full px-3.5 py-2 text-sm transition ${
                  isActive
                    ? 'bg-rose-50 text-rose-600'
                    : 'text-ink-soft hover:bg-surface/70 hover:text-ink'
                }`
              }
            >
              {link.label}
            </NavLink>
          ))}
          <ThemeToggle className="ml-1" />
          <Link
            to="/admin"
            title="Only for us"
            className="rounded-full p-2 text-ink-faint transition hover:bg-surface/70 hover:text-rose-500"
          >
            <Lock className="h-4 w-4" />
          </Link>
        </div>

        <div className="flex items-center gap-1 md:hidden">
          <ThemeToggle />
          <button
            type="button"
            onClick={() => setOpen((value) => !value)}
            className="rounded-full p-2 text-ink-soft"
            aria-label="Toggle menu"
          >
            {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </nav>
      {open && (
        <motion.div
          initial={{ opacity: 0, height: 0 }}
          animate={{ opacity: 1, height: 'auto' }}
          className="overflow-hidden border-t border-ink/5 bg-cream/95 md:hidden"
        >
          <div className="page-shell flex flex-col gap-1 py-3">
            {LINKS.map((link) => (
              <NavLink
                key={link.to}
                to={link.to}
                end={link.to === '/'}
                className={({ isActive }) =>
                  `rounded-xl px-3 py-2.5 text-sm ${
                    isActive ? 'bg-rose-50 text-rose-600' : 'text-ink-soft'
                  }`
                }
              >
                {link.label}
              </NavLink>
            ))}
            <NavLink to="/admin" className="rounded-xl px-3 py-2.5 text-sm text-ink-faint">
              Admin
            </NavLink>
          </div>
        </motion.div>
      )}
    </header>
  )
}

function Footer() {
  return (
    <footer className="mt-24 border-t border-ink/5 py-10">
      <div className="page-shell flex flex-col items-center gap-2 text-center">
        <HeartMark className="h-4 w-4 text-rose-300" />
        <p className="font-hand text-lg text-ink-soft">Made with far too much love.</p>
        <p className="text-xs text-ink-faint">
          Our Little World · {new Date().getFullYear()}
        </p>
      </div>
    </footer>
  )
}

/** Public shell: everything a visitor sees sits inside this. */
export default function PublicLayout() {
  return (
    <div className="flex min-h-screen flex-col">
      <Navbar />
      <main className="flex-1">
        <Outlet />
      </main>
      <Footer />
    </div>
  )
}
