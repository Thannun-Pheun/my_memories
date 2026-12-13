import { useState } from 'react'
import { Navigate, useLocation, useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import { Eye, EyeOff, Loader2, LockKeyhole } from 'lucide-react'
import { useAuth } from '../../context/AuthContext'
import { HeartMark } from '../../components/common/Layout'
import ThemeToggle from '../../components/common/ThemeToggle'

export default function Login() {
  const { login, isAuthenticated, isAdmin } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [errors, setErrors] = useState({})
  const [formError, setFormError] = useState('')
  const [busy, setBusy] = useState(false)

  if (isAuthenticated && isAdmin) {
    return <Navigate to="/admin" replace />
  }

  const submit = async (event) => {
    event.preventDefault()
    setFormError('')

    // Client-side check first: no point sending an empty form to the server.
    const nextErrors = {}
    if (!email.trim()) nextErrors.email = 'Email is required'
    if (!password) nextErrors.password = 'Password is required'
    setErrors(nextErrors)
    if (Object.keys(nextErrors).length > 0) return

    setBusy(true)
    try {
      await login(email.trim(), password)
      navigate(location.state?.from || '/admin', { replace: true })
    } catch (err) {
      // Firebase returns one vague message for a wrong email or password, on purpose.
      setFormError(err.message || 'Could not sign in')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="flex min-h-screen">
      {/* decorative half — hidden on small screens */}
      <div className="relative hidden w-1/2 overflow-hidden bg-gradient-to-br from-blush via-cream to-lavender lg:flex">
        <div className="grain absolute inset-0" />
        <div className="relative z-10 flex flex-col justify-between p-12">
          <div className="flex items-center gap-2">
            <HeartMark className="h-5 w-5 text-rose-500" />
            <span className="font-display text-lg">Our Little World</span>
          </div>
          <div>
            <h1 className="max-w-sm font-display text-4xl leading-tight">
              The backstage of a very small, very loved universe.
            </h1>
            <p className="mt-4 max-w-sm text-sm leading-relaxed text-ink-soft">
              Photographs, milestones, dates and notes. Only the two of us can change
              anything here — everyone else can only look.
            </p>
          </div>
          <p className="font-hand text-lg text-ink-faint">Only for us.</p>
        </div>
      </div>

      {/* form half */}
      <div className="relative flex w-full items-center justify-center px-6 py-12 lg:w-1/2">
        <div className="absolute right-4 top-4 sm:right-6 sm:top-6">
          <ThemeToggle />
        </div>
        <motion.div
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45 }}
          className="w-full max-w-sm"
        >
          <div className="mb-8 flex items-center gap-2 lg:hidden">
            <HeartMark className="h-5 w-5 text-rose-500" />
            <span className="font-display text-lg">Our Little World</span>
          </div>

          <div className="mb-8 flex h-11 w-11 items-center justify-center rounded-2xl bg-rose-50">
            <LockKeyhole className="h-5 w-5 text-rose-500" />
          </div>

          <h2 className="font-display text-2xl">Welcome back</h2>
          <p className="mt-1.5 text-sm text-ink-soft">Sign in to add or edit memories.</p>

          <form onSubmit={submit} className="mt-8 space-y-4" noValidate>
            <div>
              <label className="field-label" htmlFor="email">
                Email
              </label>
              <input
                id="email"
                type="email"
                autoComplete="username"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                className="field-input"
                placeholder="you@example.com"
                aria-invalid={Boolean(errors.email)}
              />
              {errors.email && <p className="field-error">{errors.email}</p>}
            </div>

            <div>
              <label className="field-label" htmlFor="password">
                Password
              </label>
              <div className="relative">
                <input
                  id="password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  className="field-input pr-11"
                  placeholder="••••••••"
                  aria-invalid={Boolean(errors.password)}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((value) => !value)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-ink-faint transition hover:text-ink-soft"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
              {errors.password && <p className="field-error">{errors.password}</p>}
            </div>

            {formError && (
              <div className="rounded-xl bg-rose-50 px-3.5 py-2.5 text-xs text-rose-600">
                {formError}
              </div>
            )}

            <button type="submit" className="btn-primary w-full" disabled={busy}>
              {busy ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" /> Signing in…
                </>
              ) : (
                'Sign in'
              )}
            </button>
          </form>

          {/* Only in `npm run dev`: a production build must never print an address. */}
          {import.meta.env.DEV && (
            <p className="mt-8 text-center text-[11px] leading-relaxed text-ink-faint">
              Sign in with an account created in
              <br />
              <span className="font-medium text-ink-soft">Firebase → Authentication → Users</span>
            </p>
          )}
        </motion.div>
      </div>
    </div>
  )
}
