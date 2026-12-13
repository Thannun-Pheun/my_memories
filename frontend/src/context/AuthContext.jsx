import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import authService from '../services/auth'

const AuthContext = createContext(null)

/**
 * Firebase owns the session now: it survives reloads by itself and refreshes
 * tokens under the hood, so this provider only mirrors `onAuthStateChanged`
 * into React state. `initialising` is true until the first callback fires,
 * which is what keeps ProtectedRoute from bouncing to /admin/login on reload.
 */
export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [initialising, setInitialising] = useState(true)

  useEffect(() => {
    const unsubscribe = authService.subscribe((nextUser) => {
      setUser(nextUser)
      setInitialising(false)
    })
    return unsubscribe
  }, [])

  const login = useCallback(async (email, password) => {
    const { user: signedIn } = await authService.login(email, password)
    setUser(signedIn)
    return signedIn
  }, [])

  const logout = useCallback(async () => {
    await authService.logout()
    setUser(null)
  }, [])

  const value = useMemo(
    () => ({
      user,
      initialising,
      isAuthenticated: Boolean(user),
      isAdmin: user?.role === 'ROLE_ADMIN',
      login,
      logout,
    }),
    [user, initialising, login, logout],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const context = useContext(AuthContext)
  if (!context) {
    throw new Error('useAuth must be used inside <AuthProvider>')
  }
  return context
}
