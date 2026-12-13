import { useEffect, useRef, useState } from 'react'
import { Moon, MoonStar, Sun } from 'lucide-react'
import { THEMES, useTheme } from '../../context/ThemeContext'

const OPTIONS = {
  light: { label: 'Light', icon: Sun, hint: 'Warm paper' },
  dark: { label: 'Dark', icon: Moon, hint: 'Plum charcoal' },
  night: { label: 'Night', icon: MoonStar, hint: 'Dim amber' },
}

/**
 * Three-way theme picker. A menu rather than a cycle button: "Night" is a
 * deliberate choice, not something you should have to click through to find.
 */
export default function ThemeToggle({ className = '' }) {
  const { theme, setTheme } = useTheme()
  const [open, setOpen] = useState(false)
  const wrapper = useRef(null)

  useEffect(() => {
    if (!open) return undefined

    const onPointerDown = (event) => {
      if (wrapper.current && !wrapper.current.contains(event.target)) setOpen(false)
    }
    const onKeyDown = (event) => {
      if (event.key === 'Escape') setOpen(false)
    }

    document.addEventListener('pointerdown', onPointerDown)
    document.addEventListener('keydown', onKeyDown)
    return () => {
      document.removeEventListener('pointerdown', onPointerDown)
      document.removeEventListener('keydown', onKeyDown)
    }
  }, [open])

  const Current = OPTIONS[theme].icon

  return (
    <div ref={wrapper} className={`relative ${className}`}>
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        className="flex h-9 w-9 items-center justify-center rounded-full text-ink-faint transition
                   hover:bg-surface/70 hover:text-rose-500 focus:outline-none focus-visible:ring-2
                   focus-visible:ring-rose-400 focus-visible:ring-offset-2 focus-visible:ring-offset-cream"
        aria-label={`Theme: ${OPTIONS[theme].label}. Change theme`}
        aria-expanded={open}
        aria-haspopup="menu"
        title={`Theme: ${OPTIONS[theme].label}`}
      >
        <Current className="h-4 w-4" />
      </button>

      {open && (
        <div
          role="menu"
          className="absolute right-0 top-11 z-50 w-44 overflow-hidden rounded-2xl border border-ink/10
                     bg-panel p-1 shadow-lift"
        >
          {THEMES.map((name) => {
            const { label, icon: Icon, hint } = OPTIONS[name]
            const active = name === theme
            return (
              <button
                key={name}
                type="button"
                role="menuitemradio"
                aria-checked={active}
                onClick={() => {
                  setTheme(name)
                  setOpen(false)
                }}
                className={`flex w-full items-center gap-2.5 rounded-xl px-2.5 py-2 text-left text-sm transition ${
                  active
                    ? 'bg-rose-50 font-medium text-rose-600'
                    : 'text-ink-soft hover:bg-rose-50/60 hover:text-ink'
                }`}
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span className="flex-1">{label}</span>
                <span className="text-[10px] uppercase tracking-wider text-ink-faint">{hint}</span>
              </button>
            )
          })}
        </div>
      )}
    </div>
  )
}
