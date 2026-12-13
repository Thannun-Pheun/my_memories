import { useEffect, useState } from 'react'
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom'
import {
  CalendarHeart,
  ExternalLink,
  Images,
  LayoutDashboard,
  LogOut,
  Menu,
  MessageSquare,
  Milestone,
  NotebookPen,
  Sparkles,
  Tags,
  X,
} from 'lucide-react'
import { useAuth } from '../../context/AuthContext'
import { HeartMark } from '../common/Layout'
import ThemeToggle from '../common/ThemeToggle'

const NAV = [
  { to: '/admin', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/admin/photos', label: 'Photos', icon: Images },
  { to: '/admin/categories', label: 'Categories', icon: Tags },
  { to: '/admin/memories', label: 'Memories', icon: Sparkles },
  { to: '/admin/timeline', label: 'Timeline', icon: Milestone },
  { to: '/admin/special-dates', label: 'Special dates', icon: CalendarHeart },
  { to: '/admin/messages', label: 'Messages', icon: MessageSquare },
]

export default function AdminLayout() {
  const { user, logout } = useAuth()
  const [open, setOpen] = useState(false)
  const location = useLocation()

  useEffect(() => {
    setOpen(false)
  }, [location.pathname])

  return (
    <div className="flex min-h-screen bg-paper">
      {/* sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-40 w-64 border-r border-ink/5 bg-cream px-4 py-6 transition-transform
                    duration-300 ease-soft lg:translate-x-0 ${open ? 'translate-x-0' : '-translate-x-full'}`}
      >
        <div className="flex items-center justify-between px-2">
          <Link to="/admin" className="flex items-center gap-2">
            <HeartMark className="h-4 w-4 text-rose-500" />
            <span className="font-display text-base">Our Little World</span>
          </Link>
          <button
            type="button"
            onClick={() => setOpen(false)}
            className="rounded-full p-1.5 text-ink-faint lg:hidden"
            aria-label="Close menu"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <p className="mt-1 px-2 text-[10px] uppercase tracking-widest2 text-ink-faint">
          Backstage
        </p>

        <nav className="mt-6 space-y-1">
          {NAV.map(({ to, label, icon: Icon, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              className={({ isActive }) =>
                `flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm transition ${
                  isActive
                    ? 'bg-rose-50 font-medium text-rose-600'
                    : 'text-ink-soft hover:bg-surface hover:text-ink'
                }`
              }
            >
              <Icon className="h-4 w-4" />
              {label}
            </NavLink>
          ))}
        </nav>

        <div className="absolute inset-x-4 bottom-6 space-y-1">
          <Link
            to="/"
            className="flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm text-ink-soft transition hover:bg-surface"
          >
            <ExternalLink className="h-4 w-4" /> View public site
          </Link>
          <button
            type="button"
            onClick={logout}
            className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm text-ink-soft transition hover:bg-rose-50 hover:text-rose-600"
          >
            <LogOut className="h-4 w-4" /> Sign out
          </button>
        </div>
      </aside>

      {open && (
        <div
          onClick={() => setOpen(false)}
          className="fixed inset-0 z-30 bg-scrim/40 backdrop-blur-sm lg:hidden"
        />
      )}

      {/* content */}
      <div className="flex min-w-0 flex-1 flex-col lg:pl-64">
        <header className="sticky top-0 z-20 flex h-16 items-center justify-between gap-3 border-b border-ink/5 bg-paper/85 px-4 backdrop-blur-md sm:px-6">
          <button
            type="button"
            onClick={() => setOpen(true)}
            className="rounded-full p-2 text-ink-soft lg:hidden"
            aria-label="Open menu"
          >
            <Menu className="h-5 w-5" />
          </button>

          <div className="hidden items-center gap-2 text-xs text-ink-faint sm:flex">
            <NotebookPen className="h-3.5 w-3.5" />
            Everything you change here shows up on the public site.
          </div>

          <div className="ml-auto flex items-center gap-2">
            <ThemeToggle />
            <div className="text-right">
              <p className="text-xs font-medium text-ink">{user?.displayName || 'Admin'}</p>
              <p className="text-[10px] text-ink-faint">{user?.email}</p>
            </div>
            <div className="flex h-8 w-8 items-center justify-center rounded-full bg-rose-100 text-xs font-medium text-rose-600">
              {(user?.displayName || 'A').slice(0, 1).toUpperCase()}
            </div>
          </div>
        </header>

        <main className="flex-1 px-4 py-6 sm:px-6 lg:px-8">
          <Outlet />
        </main>
      </div>
    </div>
  )
}
