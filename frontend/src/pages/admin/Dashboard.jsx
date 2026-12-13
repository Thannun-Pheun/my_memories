import { Link } from 'react-router-dom'
import {
  CalendarHeart,
  Images,
  MessageSquare,
  Milestone,
  Plus,
  Sparkles,
  Tags,
} from 'lucide-react'
import useFetch from '../../hooks/useFetch'
import { admin as adminApi } from '../../services/content'
import { ErrorState, Loader } from '../../components/common/Feedback'
import DashboardCard from '../../components/admin/DashboardCard'
import AdminPageHeader from '../../components/admin/AdminPageHeader'
import { useAuth } from '../../context/AuthContext'
import { formatShortDate } from '../../utils/format'

export default function Dashboard() {
  const { user } = useAuth()
  const { data, loading, error, reload } = useFetch(() => adminApi.stats(), [])

  return (
    <>
      <AdminPageHeader
        title={`Hello, ${user?.displayName || 'you'}`}
        description="Everything you add here appears on the public site immediately."
        action={
          <Link to="/admin/photos" className="btn-primary">
            <Plus className="h-4 w-4" /> Add a photo
          </Link>
        }
      />

      {loading && <Loader label="Counting everything…" />}
      {error && <ErrorState message={error.message} onRetry={reload} />}

      {data && (
        <>
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-3">
            <DashboardCard icon={Images} label="Photos" value={data.photos} to="/admin/photos" tone="rose" index={0} />
            <DashboardCard icon={Tags} label="Categories" value={data.categories} to="/admin/categories" tone="lavender" index={1} />
            <DashboardCard icon={Sparkles} label="Memories" value={data.memories} to="/admin/memories" tone="peach" index={2} />
            <DashboardCard icon={Milestone} label="Timeline" value={data.timelineEvents} to="/admin/timeline" tone="sage" index={3} />
            <DashboardCard icon={CalendarHeart} label="Special dates" value={data.specialDates} to="/admin/special-dates" tone="blush" index={4} />
            <DashboardCard icon={MessageSquare} label="Messages" value={data.messages} to="/admin/messages" tone="cream" index={5} />
          </div>

          <section className="mt-8">
            <div className="mb-3 flex items-end justify-between">
              <h2 className="font-display text-lg">Recently added</h2>
              <Link to="/admin/photos" className="text-xs text-rose-500 hover:text-rose-600">
                Manage photos
              </Link>
            </div>

            {data.recentPhotos?.length > 0 ? (
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
                {data.recentPhotos.map((photo) => (
                  <Link
                    key={photo.id}
                    to="/admin/photos"
                    className="group overflow-hidden rounded-card border border-ink/5 bg-surface shadow-card"
                  >
                    <img
                      src={photo.imageUrl}
                      alt={photo.title}
                      className="h-28 w-full object-cover transition group-hover:scale-105"
                    />
                    <div className="p-2.5">
                      <p className="truncate text-xs font-medium">{photo.title}</p>
                      <p className="text-[10px] text-ink-faint">{formatShortDate(photo.dateTaken)}</p>
                    </div>
                  </Link>
                ))}
              </div>
            ) : (
              <div className="surface p-6 text-sm text-ink-soft">
                No photos yet. The gallery stays empty until the first one is uploaded.
              </div>
            )}
          </section>
        </>
      )}
    </>
  )
}
