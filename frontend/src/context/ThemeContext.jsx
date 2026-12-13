import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'

export const THEMES = ['light', 'dark', 'night']
export const THEME_STORAGE_KEY = 'olw.theme'

const ThemeContext = createContext(null)

/** What the visitor's OS asks for, mapped onto our two closest themes. */
function systemTheme() {
  if (typeof window === 'undefined' || !window.matchMedia) return 'light'
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'
}

function readStoredTheme() {
  try {
    const stored = localStorage.getItem(THEME_STORAGE_KEY)
    return THEMES.includes(stored) ? stored : null
  } catch {
    return null
  }
}

/**
 * Owns the theme. The palette itself lives in index.css as `data-theme`
 * variables, so all this does is set that attribute and remember the choice.
 *
 * index.html runs the same lookup before React mounts, which is what keeps the
 * first paint from flashing the wrong palette.
 */
export function ThemeProvider({ children }) {
  const [theme, setThemeState] = useState(() => readStoredTheme() || systemTheme())

  useEffect(() => {
    document.documentElement.dataset.theme = theme
  }, [theme])

  // Until the visitor picks a theme explicitly, follow the OS if it changes
  // (e.g. macOS switches to dark at sunset).
  useEffect(() => {
    if (readStoredTheme()) return undefined
    const query = window.matchMedia('(prefers-color-scheme: dark)')
    const onChange = () => setThemeState(systemTheme())
    query.addEventListener('change', onChange)
    return () => query.removeEventListener('change', onChange)
  }, [theme])

  const setTheme = useCallback((next) => {
    if (!THEMES.includes(next)) return
    setThemeState(next)
    try {
      localStorage.setItem(THEME_STORAGE_KEY, next)
    } catch {
      // Private browsing: the choice just won't survive a reload.
    }
  }, [])

  const value = useMemo(
    () => ({
      theme,
      setTheme,
      isDark: theme === 'dark' || theme === 'night',
      /** light → dark → night → light, for a single-button toggle. */
      cycle: () => setTheme(THEMES[(THEMES.indexOf(theme) + 1) % THEMES.length]),
    }),
    [theme, setTheme],
  )

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>
}

export function useTheme() {
  const context = useContext(ThemeContext)
  if (!context) throw new Error('useTheme must be used inside <ThemeProvider>')
  return context
}
