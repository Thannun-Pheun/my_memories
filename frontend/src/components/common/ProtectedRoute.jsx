import { Navigate, useLocation } from 'react-router-dom'
import { ShieldAlert } from 'lucide-react'
import { useAuth } from '../../context/AuthContext'
import { Loader } from './Feedback'

/**
 * Cosmetic guard only — it keeps strangers from seeing an empty dashboard.
 * The real protection is on the server: every write needs ROLE_ADMIN, so
 * editing this component (or calling the API by hand) gains nothing.
 */
export default function ProtectedRoute({ children }) {
  const { isAuthenticated, isAdmin, initialising } = useAuth()
  const location = useLocation()

  if (initialising) {
    return <Loader label="Checking your key…" />
  }

  if (!isAuthenticated) {
    return <Navigate to="/admin/login" replace state={{ from: location.pathname }} />
  }

  if (!isAdmin) {
    return (
      <div className="flex min-h-screen items-center justify-center px-6">
        <div className="surface flex max-w-sm flex-col items-center gap-3 p-8 text-center">
          <ShieldAlert className="h-6 w-6 text-rose-400" />
          <h1 className="font-display text-xl">This part is private</h1>
          <p className="text-sm text-ink-soft">
            Your account does not have admin access.
          </p>
        </div>
      </div>
    )
  }

  return children
}
