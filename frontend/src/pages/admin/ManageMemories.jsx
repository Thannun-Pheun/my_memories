import { useEffect, useState } from 'react'
import { Pencil, Plus, Trash2 } from 'lucide-react'
import { memories as memoryApi, photos as photoApi } from '../../services/content'
import { useToast } from '../../context/ToastContext'
import useFetch from '../../hooks/useFetch'
import useTableState from '../../hooks/useTableState'
import { formatShortDate, toInputDate } from '../../utils/format'
import AdminPageHeader from '../../components/admin/AdminPageHeader'
import DataTable from '../../components/admin/DataTable'
import Modal, { ConfirmDialog } from '../../components/common/Modal'

const EMPTY = { title: '', description: '', dateTaken: '', photoId: '' }

export default function ManageMemories() {
  const toast = useToast()
  const { data, loading, error, reload } = useFetch(() => memoryApi.list(), [])
  const memories = data || []
  const table = useTableState(memories, { pageSize: 8, searchFields: ['title', 'description'] })

  // Only used to fill the "attach a photo" dropdown.
  const [photoOptions, setPhotoOptions] = useState([])
  useEffect(() => {
    photoApi
      .list({ size: 200, sort: 'dateTaken,desc' })
      .then((response) => setPhotoOptions(response.content))
      .catch(() => setPhotoOptions([]))
  }, [])

  const [modalOpen, setModalOpen] = useState(false)
  const [editing, setEditing] = useState(null)
  const [form, setForm] = useState(EMPTY)
  const [fieldErrors, setFieldErrors] = useState({})
  const [saving, setSaving] = useState(false)
  const [deleting, setDeleting] = useState(null)
  const [removing, setRemoving] = useState(false)

  const openCreate = () => {
    setEditing(null)
    setForm(EMPTY)
    setFieldErrors({})
    setModalOpen(true)
  }

  const openEdit = (memory) => {
    setEditing(memory)
    setForm({
      title: memory.title,
      description: memory.description,
      dateTaken: toInputDate(memory.dateTaken),
      photoId: memory.photoId ? String(memory.photoId) : '',
    })
    setFieldErrors({})
    setModalOpen(true)
  }

  const save = async (event) => {
    event.preventDefault()
    const errors = {}
    if (!form.title.trim()) errors.title = 'A title is required'
    if (!form.description.trim()) errors.description = 'Write at least a sentence'
    if (!form.dateTaken) errors.dateTaken = 'Pick a date'
    setFieldErrors(errors)
    if (Object.keys(errors).length > 0) return

    const payload = {
      title: form.title.trim(),
      description: form.description.trim(),
      dateTaken: form.dateTaken,
      photoId: form.photoId || null,
    }

    setSaving(true)
    try {
      if (editing) {
        await memoryApi.update(editing.id, payload)
        toast.success('Memory updated.')
      } else {
        await memoryApi.create(payload)
        toast.success('Memory saved.')
      }
      setModalOpen(false)
      reload()
    } catch (err) {
      if (err.fieldErrors && Object.keys(err.fieldErrors).length > 0) setFieldErrors(err.fieldErrors)
      toast.error(err.message)
    } finally {
      setSaving(false)
    }
  }

  const confirmDelete = async () => {
    setRemoving(true)
    try {
      await memoryApi.remove(deleting.id)
      toast.success('Memory deleted.')
      setDeleting(null)
      reload()
    } catch (err) {
      toast.error(err.message)
    } finally {
      setRemoving(false)
    }
  }

  const columns = [
    {
      key: 'title',
      header: 'Memory',
      render: (row) => (
        <div className="flex items-center gap-3">
          {row.photoImageUrl ? (
            <img src={row.photoImageUrl} alt="" className="h-10 w-10 rounded-lg object-cover" />
          ) : (
            <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-paper text-[10px] text-ink-faint">
              no photo
            </span>
          )}
          <div className="min-w-0">
            <p className="truncate font-medium">{row.title}</p>
            <p className="line-clamp-1 max-w-xs text-xs text-ink-faint">{row.description}</p>
          </div>
        </div>
      ),
    },
    {
      key: 'dateTaken',
      header: 'Date',
      render: (row) => <span className="text-xs text-ink-soft">{formatShortDate(row.dateTaken)}</span>,
    },
  ]

  return (
    <>
      <AdminPageHeader
        title="Memories"
        description="The stories that go with the photographs — or stand on their own."
        action={
          <button type="button" className="btn-primary" onClick={openCreate}>
            <Plus className="h-4 w-4" /> New memory
          </button>
        }
      />

      <DataTable
        columns={columns}
        rows={table.visible}
        loading={loading}
        error={error}
        onRetry={reload}
        search={{ value: table.query, onChange: table.setQuery, placeholder: 'Search memories…' }}
        pagination={{
          page: table.page,
          pageSize: table.size,
          total: table.total,
          totalPages: table.totalPages,
          onPageChange: table.setPage,
          onPageSizeChange: table.setSize,
        }}
        emptyTitle="No memories yet"
        emptyDescription="Start with something small — the first coffee, the walk home."
        emptyAction={
          <button type="button" className="btn-primary mt-1" onClick={openCreate}>
            <Plus className="h-4 w-4" /> New memory
          </button>
        }
        actions={(row) => (
          <>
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

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title={editing ? 'Edit memory' : 'New memory'}>
        <form onSubmit={save} className="space-y-4" noValidate>
          <div>
            <label className="field-label" htmlFor="memory-title">
              Title
            </label>
            <input
              id="memory-title"
              value={form.title}
              onChange={(event) => setForm((current) => ({ ...current, title: event.target.value }))}
              className="field-input"
              placeholder="The first coffee"
            />
            {fieldErrors.title && <p className="field-error">{fieldErrors.title}</p>}
          </div>

          <div>
            <label className="field-label" htmlFor="memory-description">
              The memory
            </label>
            <textarea
              id="memory-description"
              value={form.description}
              onChange={(event) =>
                setForm((current) => ({ ...current, description: event.target.value }))
              }
              rows={5}
              className="field-input resize-none"
              placeholder="You ordered the wrong thing and we laughed for ten minutes."
            />
            {fieldErrors.description && <p className="field-error">{fieldErrors.description}</p>}
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="field-label" htmlFor="memory-date">
                Date
              </label>
              <input
                id="memory-date"
                type="date"
                value={form.dateTaken}
                onChange={(event) =>
                  setForm((current) => ({ ...current, dateTaken: event.target.value }))
                }
                className="field-input"
              />
              {fieldErrors.dateTaken && <p className="field-error">{fieldErrors.dateTaken}</p>}
            </div>

            <div>
              <label className="field-label" htmlFor="memory-photo">
                Photo (optional)
              </label>
              <select
                id="memory-photo"
                value={form.photoId}
                onChange={(event) => setForm((current) => ({ ...current, photoId: event.target.value }))}
                className="field-input"
              >
                <option value="">No photo</option>
                {photoOptions.map((photo) => (
                  <option key={photo.id} value={photo.id}>
                    {photo.title}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button type="button" className="btn-ghost" onClick={() => setModalOpen(false)} disabled={saving}>
              Cancel
            </button>
            <button type="submit" className="btn-primary" disabled={saving}>
              {saving ? 'Saving…' : editing ? 'Save changes' : 'Save memory'}
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleting)}
        title="Delete this memory?"
        message={`"${deleting?.title}" will be gone. The photo it points at is not deleted.`}
        onCancel={() => setDeleting(null)}
        onConfirm={confirmDelete}
        busy={removing}
      />
    </>
  )
}
