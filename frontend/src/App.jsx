import { Suspense, lazy, useEffect } from 'react'
import { Route, Routes, useLocation } from 'react-router-dom'
import PublicLayout from './components/common/Layout'
import ProtectedRoute from './components/common/ProtectedRoute'
import FirebaseSetupNotice from './components/common/FirebaseSetupNotice'
import { Loader } from './components/common/Feedback'
import { isFirebaseConfigured, missingSettings } from './lib/firebase'

// Route-level code splitting: the public site does not ship the admin bundle.
const Home = lazy(() => import('./pages/public/Home'))
const Gallery = lazy(() => import('./pages/public/Gallery'))
const Story = lazy(() => import('./pages/public/Story'))
const SpecialDates = lazy(() => import('./pages/public/SpecialDates'))
const Messages = lazy(() => import('./pages/public/Messages'))
const NotFound = lazy(() => import('./pages/public/NotFound'))

const Login = lazy(() => import('./pages/admin/Login'))
const AdminLayout = lazy(() => import('./components/admin/AdminLayout'))
const Dashboard = lazy(() => import('./pages/admin/Dashboard'))
const ManagePhotos = lazy(() => import('./pages/admin/ManagePhotos'))
const ManageCategories = lazy(() => import('./pages/admin/ManageCategories'))
const ManageMemories = lazy(() => import('./pages/admin/ManageMemories'))
const ManageTimeline = lazy(() => import('./pages/admin/ManageTimeline'))
const ManageSpecialDates = lazy(() => import('./pages/admin/ManageSpecialDates'))
const ManageMessages = lazy(() => import('./pages/admin/ManageMessages'))

/** A new page should always start at the top. */
function ScrollToTop() {
  const { pathname } = useLocation()
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' })
  }, [pathname])
  return null
}

export default function App() {
  // Nothing below can work without the project config, so say so plainly.
  if (!isFirebaseConfigured) {
    return <FirebaseSetupNotice missing={missingSettings} />
  }

  return (
    <>
      <ScrollToTop />
      <Suspense fallback={<Loader />}>
        <Routes>
          {/* public site */}
          <Route element={<PublicLayout />}>
            <Route index element={<Home />} />
            <Route path="/gallery" element={<Gallery />} />
            <Route path="/story" element={<Story />} />
            <Route path="/special-dates" element={<SpecialDates />} />
            <Route path="/messages" element={<Messages />} />
            <Route path="*" element={<NotFound />} />
          </Route>

          {/* admin */}
          <Route path="/admin/login" element={<Login />} />
          <Route
            path="/admin"
            element={
              <ProtectedRoute>
                <AdminLayout />
              </ProtectedRoute>
            }
          >
            <Route index element={<Dashboard />} />
            <Route path="photos" element={<ManagePhotos />} />
            <Route path="categories" element={<ManageCategories />} />
            <Route path="memories" element={<ManageMemories />} />
            <Route path="timeline" element={<ManageTimeline />} />
            <Route path="special-dates" element={<ManageSpecialDates />} />
            <Route path="messages" element={<ManageMessages />} />
          </Route>
        </Routes>
      </Suspense>
    </>
  )
}
