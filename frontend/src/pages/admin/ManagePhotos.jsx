import { useEffect, useState } from 'react'
import { Pencil, Plus, Star, StarOff, Trash2 } from 'lucide-react'
import { categories as categoryApi, photos as photoApi } from '../../services/content'
import { useToast } from '../../context/ToastContext'
import useFetch from '../../hooks/useFetch'
import { formatShortDate, toInputDate } from '../../utils/format'
import AdminPageHeader from '../../components/admin/AdminPageHeader'
import DataTable from '../../components/admin/DataTable'
import ImageUpload from '../../components/admin/ImageUpload'
import Modal, { ConfirmDialog } from '../../components/common/Modal'

const PAGE_SIZE = 8

const EMPTY_FORM = {
  title: '',
  description: '',
  dateTaken: '',
  location: '',
  categoryId: '',
  featured: false,
  image: null,
}

export default function ManagePhotos() {
  const toast = useToast()
  const categories = useFetch(() => categoryApi.list(), [])

  const [query, setQuery] = useState('')
  const [debounced, setDebounced] = useState('')
  const [categoryId, setCategoryId] = useState('')
  const [page, setPage] = useState(0)
  const [size, setSize] = useState(PAGE_SIZE)
  const [result, setResult] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [tick, setTick] = useState(0)

  const [modalOpen, setModalOpen] = useState(false)
  const [editing, setEditing] = useState(null)
  const [form, setForm] = useState(EMPTY_FORM)
  const [fieldErrors, setFieldErrors] = useState({})
  const [saving, setSaving] = useState(false)

  const [deleting, setDeleting] = useState(null)
  const [removing, setRemoving] = useState(false)

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebounced(query.trim())
      setPage(0)
    }, 350)
    return () => window.clearTimeout(timer)
  }, [query])

  useEffect(() => {
    let cancelled = false
    setLoading(true)
    setError(null)

    photoApi
      .list({
        q: debounced || undefined,
        categoryId: categoryId || undefined,
        page,
        size,
        sort: 'dateTaken,desc',
      })
      .then((response) => {
        if (!cancelled) setResult(response)
      })
      .catch((err) => {
        if (!cancelled) setError(err)
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })

    return () => {
      cancelled = true
    }
  }, [debounced, categoryId, page, size, tick])

  const openCreate = () => {
    setEditing(null)
    setForm(EMPTY_FORM)
    setFieldErrors({})
    setModalOpen(true)
  }

  const openEdit = (photo) => {
    setEditing(photo)
    setForm({
      title: photo.title || '',
      description: photo.description || '',
      dateTaken: toInputDate(photo.dateTaken),
      location: photo.location || '',
      categoryId: photo.categoryId ? String(photo.categoryId) : '',
      featured: Boolean(photo.featured),
      image: { url: photo.imageUrl, publicId: photo.publicId, width: photo.width, height: photo.height, format: photo.format },
    })
    setFieldErrors({})
    setModalOpen(true)
  }

  const setValue = (field, value) => {
    setForm((current) => ({ ...current, [field]: value }))
    if (fieldErrors[field]) {
      setFieldErrors((current) => ({ ...current, [field]: undefined }))
    }
  }

  const save = async (event) => {
    event.preventDefault()

    const errors = {}
    if (!form.title.trim()) errors.title = 'Give the photo a title'
    if (!form.image?.url) errors.imageUrl = 'Upload an image first'
    if (!form.dateTaken) errors.dateTaken = 'Pick the date it was taken'
    setFieldErrors(errors)
    if (Object.keys(errors).length > 0) return

    const payload = {
      title: form.title.trim(),
      description: form.description.trim() || null,
      imageUrl: form.image.url,
      publicId: form.image.publicId,
      width: form.image.width ?? null,
      height: form.image.height ?? null,
      format: form.image.format ?? null,
      dateTaken: form.dateTaken,
      location: form.location.trim() || null,
      featured: form.featured,
      categoryId: form.categoryId || null,
    }

    setSaving(true)
    try {
      if (editing) {
        await photoApi.update(editing.id, payload)
        toast.success('Photo updated.')
      } else {
        await photoApi.create(payload)
        toast.success('Photo added.')
      }
      setModalOpen(false)
      setTick((value) => value + 1)
    } catch (err) {
      if (err.fieldErrors && Object.keys(err.fieldErrors).length > 0) {
        setFieldErrors(err.fieldErrors)
      }
      toast.error(err.message)
    } finally {
      setSaving(false)
    }
  }

  const confirmDelete = async () => {
    setRemoving(true)
    try {
      await photoApi.remove(deleting.id)
      toast.success('Photo deleted.')
      setDeleting(null)
      setTick((value) => value + 1)
    } catch (err) {
      toast.error(err.message)
    } finally {
      setRemoving(false)
    }
  }

  const toggleFeatured = async (photo) => {
    try {
      await photoApi.update(photo.id, {
        title: photo.title,
        description: photo.description,
        imageUrl: photo.imageUrl,
        publicId: photo.publicId,
        width: photo.width,
        height: photo.height,
        format: photo.format,
        dateTaken: photo.dateTaken,
        location: photo.location,
        featured: !photo.featured,
        categoryId: photo.categoryId,
      })
      toast.success(photo.featured ? 'Removed from featured.' : 'Marked as featured.')
      setTick((value) => value + 1)
    } catch (err) {
      toast.error(err.message)
    }
  }

  const columns = [
    {
      key: 'photo',
      header: 'Photo',
      render: (row) => (
        <div className="flex items-center gap-3">
          <img src={row.imageUrl} alt="" className="h-11 w-11 rounded-lg object-cover" />
          <div className="min-w-0">
            <p className="truncate font-medium">{row.title}</p>
            <p className="truncate text-xs text-ink-faint">{row.categoryName || 'No category'}</p>
          </div>
        </div>
      ),
    },
    {
      key: 'dateTaken',
      header: 'Taken',
      render: (row) => <span className="text-xs text-ink-soft">{formatShortDate(row.dateTaken)}</span>,
    },
    {
      key: 'location',
      header: 'Place',
      render: (row) => <span className="text-xs text-ink-soft">{row.location || '—'}</span>,
    },
    {
      key: 'featured',
      header: 'Featured',
      render: (row) =>
        row.featured ? (
          <span className="chip">Yes</span>
        ) : (
          <span className="text-xs text-ink-faint">No</span>
        ),
    },
  ]

  return (
    <>
      <AdminPageHeader
        title="Photos"
        description="Upload, edit and organise the photographs in the gallery."
        action={
          <button type="button" className="btn-primary" onClick={openCreate}>
            <Plus className="h-4 w-4" /> New photo
          </button>
        }
      />

      <DataTable
        columns={columns}
        rows={result?.content || []}
        loading={loading}
        error={error}
        onRetry={() => setTick((value) => value + 1)}
        search={{ value: query, onChange: setQuery, placeholder: 'Search title, place…' }}
        toolbar={
          <select
            value={categoryId}
            onChange={(event) => {
              setCategoryId(event.target.value)
              setPage(0)
            }}
            className="rounded-xl border border-ink/10 bg-surface px-3 py-2 text-xs text-ink-soft focus:outline-none"
            aria-label="Filter by category"
          >
            <option value="">All categories</option>
            {(categories.data || []).map((category) => (
              <option key={category.id} value={category.id}>
                {category.name}
              </option>
            ))}
          </select>
        }
        pagination={{
          page: result?.page ?? 0,
          pageSize: size,
          total: result?.totalElements ?? 0,
          totalPages: Math.max(1, result?.totalPages ?? 1),
          onPageChange: setPage,
          onPageSizeChange: (value) => {
            setSize(value)
            setPage(0)
          },
        }}
        emptyTitle="No photos yet"
        emptyDescription="Add the first one — it will appear in the gallery straight away."
        emptyAction={
          <button type="button" className="btn-primary mt-1" onClick={openCreate}>
            <Plus className="h-4 w-4" /> New photo
          </button>
        }
        actions={(row) => (
          <>
            <button
              type="button"
              onClick={() => toggleFeatured(row)}
              className="rounded-lg p-1.5 text-ink-faint transition hover:bg-rose-50 hover:text-amber-500"
              title={row.featured ? 'Remove from featured' : 'Mark as featured'}
            >
              {row.featured ? <StarOff className="h-4 w-4" /> : <Star className="h-4 w-4" />}
            </button>
            <button
              type="button"
              onClick={() => openEdit(row)}
              className="rounded-lg p-1.5 text-ink-faint transition hover:bg-rose-50 hover:text-rose-600"
              title="Edit"
            >
              <Pencil className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => setDeleting(row)}
              className="rounded-lg p-1.5 text-ink-faint transition hover:bg-rose-50 hover:text-rose-600"
              title="Delete"
            >
              <Trash2 className="h-4 w-4" />
            </button>
          </>
        )}
      />

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? 'Edit photo' : 'New photo'}
      >
        <form onSubmit={save} className="space-y-4" noValidate>
          <ImageUpload
            value={form.image}
            onChange={(image) => setValue('image', image)}
            label="Image"
          />
          {fieldErrors.imageUrl && <p className="field-error">{fieldErrors.imageUrl}</p>}

          <div>
            <label className="field-label" htmlFor="photo-title">
              Title
            </label>
            <input
              id="photo-title"
              value={form.title}
              onChange={(event) => setValue('title', event.target.value)}
              className="field-input"
              placeholder="Sunset at the beach"
            />
            {fieldErrors.title && <p className="field-error">{fieldErrors.title}</p>}
          </div>

          <div>
            <label className="field-label" htmlFor="photo-description">
              Description
            </label>
            <textarea
              id="photo-description"
              value={form.description}
              onChange={(event) => setValue('description', event.target.value)}
              rows={3}
              className="field-input resize-none"
              placeholder="What do you remember about this day?"
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="field-label" htmlFor="photo-date">
                Date taken
              </label>
              <input
                id="photo-date"
                type="date"
                value={form.dateTaken}
                onChange={(event) => setValue('dateTaken', event.target.value)}
                className="field-input"
              />
              {fieldErrors.dateTaken && <p className="field-error">{fieldErrors.dateTaken}</p>}
            </div>

            <div>
              <label className="field-label" htmlFor="photo-location">
                Place
              </label>
              <input
                id="photo-location"
                value={form.location}
                onChange={(event) => setValue('location', event.target.value)}
                className="field-input"
                placeholder="Da Nang"
              />
            </div>
          </div>

          <div>
            <label className="field-label" htmlFor="photo-category">
              Category
            </label>
            <select
              id="photo-category"
              value={form.categoryId}
              onChange={(event) => setValue('categoryId', event.target.value)}
              className="field-input"
            >
              <option value="">No category</option>
              {(categories.data || []).map((category) => (
                <option key={category.id} value={category.id}>
                  {category.name}
                </option>
              ))}
            </select>
          </div>

          <label className="flex items-center gap-2 text-sm text-ink-soft">
            <input
              type="checkbox"
              checked={form.featured}
              onChange={(event) => setValue('featured', event.target.checked)}
              className="h-4 w-4 rounded border-ink/20 text-rose-500 focus:ring-rose-300"
            />
            Show this photo on the home page
          </label>

          <div className="flex justify-end gap-2 pt-2">
            <button type="button" className="btn-ghost" onClick={() => setModalOpen(false)} disabled={saving}>
              Cancel
            </button>
            <button type="submit" className="btn-primary" disabled={saving}>
              {saving ? 'Saving…' : editing ? 'Save changes' : 'Add photo'}
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleting)}
        title="Delete this photo?"
        message={`"${deleting?.title}" will be removed from the gallery and the image file will be deleted. Memories and milestones that use it will stay, without the picture.`}
        onCancel={() => setDeleting(null)}
        onConfirm={confirmDelete}
        busy={removing}
      />
    </>
  )
}
