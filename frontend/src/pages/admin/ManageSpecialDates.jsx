import { useState } from 'react'
import { Pencil, Plus, Trash2 } from 'lucide-react'
import { specialDates as dateApi } from '../../services/content'
import { useToast } from '../../context/ToastContext'
import useFetch from '../../hooks/useFetch'
import useTableState from '../../hooks/useTableState'
import { dateTypeLabels, formatShortDate, toInputDate } from '../../utils/format'
import AdminPageHeader from '../../components/admin/AdminPageHeader'
import DataTable from '../../components/admin/DataTable'
import Modal, { ConfirmDialog } from '../../components/common/Modal'

const EMPTY = { title: '', eventDate: '', type: 'ANNIVERSARY', recurring: true, description: '' }

export default function ManageSpecialDates() {
  const toast = useToast()
  const { data, loading, error, reload } = useFetch(() => dateApi.list(), [])
  const dates = data || []
  const table = useTableState(dates, { pageSize: 8, searchFields: ['title', 'description', 'type'] })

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

  const openEdit = (item) => {
    setEditing(item)
    setForm({
      title: item.title,
      eventDate: toInputDate(item.eventDate),
      type: item.type,
      recurring: item.recurring,
      description: item.description || '',
    })
    setFieldErrors({})
    setModalOpen(true)
  }

  const save = async (event) => {
    event.preventDefault()
    const errors = {}
    if (!form.title.trim()) errors.title = 'A title is required'
    if (!form.eventDate) errors.eventDate = 'Pick the date'
    setFieldErrors(errors)
    if (Object.keys(errors).length > 0) return

    const payload = {
      title: form.title.trim(),
      eventDate: form.eventDate,
      type: form.type,
      recurring: form.recurring,
      description: form.description.trim() || null,
    }

    setSaving(true)
    try {
      if (editing) {
        await dateApi.update(editing.id, payload)
        toast.success('Date updated.')
      } else {
        await dateApi.create(payload)
        toast.success('Date added.')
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
      await dateApi.remove(deleting.id)
      toast.success('Date deleted.')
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
      header: 'Date',
      render: (row) => (
        <div>
          <p className="font-medium">{row.title}</p>
          {row.description && (
            <p className="line-clamp-1 max-w-xs text-xs text-ink-faint">{row.description}</p>
          )}
        </div>
      ),
    },
    {
      key: 'type',
      header: 'Type',
      render: (row) => <span className="chip">{dateTypeLabels[row.type] || row.type}</span>,
    },
    {
      key: 'eventDate',
      header: 'When',
      render: (row) => <span className="text-xs text-ink-soft">{formatShortDate(row.eventDate)}</span>,
    },
    {
      key: 'recurring',
      header: 'Yearly',
      render: (row) => (
        <span className="text-xs text-ink-soft">{row.recurring ? 'Yes' : 'No'}</span>
      ),
    },
  ]

  return (
    <>
      <AdminPageHeader
        title="Special dates"
        description="Anniversaries, birthdays and memories that deserve a countdown."
        action={
          <button type="button" className="btn-primary" onClick={openCreate}>
            <Plus className="h-4 w-4" /> New date
          </button>
        }
      />

      <DataTable
        columns={columns}
        rows={table.visible}
        loading={loading}
        error={error}
        onRetry={reload}
        search={{ value: table.query, onChange: table.setQuery, placeholder: 'Search dates…' }}
        pagination={{
          page: table.page,
          pageSize: table.size,
          total: table.total,
          totalPages: table.totalPages,
          onPageChange: table.setPage,
          onPageSizeChange: table.setSize,
        }}
        emptyTitle="No special dates yet"
        emptyDescription="The anniversary is the obvious first one. Birthdays are a good second."
        emptyAction={
          <button type="button" className="btn-primary mt-1" onClick={openCreate}>
            <Plus className="h-4 w-4" /> New date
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

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title={editing ? 'Edit date' : 'New date'}>
        <form onSubmit={save} className="space-y-4" noValidate>
          <div>
            <label className="field-label" htmlFor="date-title">
              Title
            </label>
            <input
              id="date-title"
              value={form.title}
              onChange={(event) => setForm((current) => ({ ...current, title: event.target.value }))}
              className="field-input"
              placeholder="Our anniversary"
            />
            {fieldErrors.title && <p className="field-error">{fieldErrors.title}</p>}
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="field-label" htmlFor="date-when">
                Date
              </label>
              <input
                id="date-when"
                type="date"
                value={form.eventDate}
                onChange={(event) => setForm((current) => ({ ...current, eventDate: event.target.value }))}
                className="field-input"
              />
              {fieldErrors.eventDate && <p className="field-error">{fieldErrors.eventDate}</p>}
            </div>

            <div>
              <label className="field-label" htmlFor="date-type">
                Type
              </label>
              <select
                id="date-type"
                value={form.type}
                onChange={(event) => setForm((current) => ({ ...current, type: event.target.value }))}
                className="field-input"
              >
                {Object.entries(dateTypeLabels).map(([value, label]) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="field-label" htmlFor="date-description">
              Note
            </label>
            <textarea
              id="date-description"
              value={form.description}
              onChange={(event) =>
                setForm((current) => ({ ...current, description: event.target.value }))
              }
              rows={3}
              className="field-input resize-none"
              placeholder="Two years of this."
            />
          </div>

          <label className="flex items-center gap-2 text-sm text-ink-soft">
            <input
              type="checkbox"
              checked={form.recurring}
              onChange={(event) => setForm((current) => ({ ...current, recurring: event.target.checked }))}
              className="h-4 w-4 rounded border-ink/20 text-rose-500 focus:ring-rose-300"
            />
            Repeats every year (the countdown will always point at the next one)
          </label>

          <div className="flex justify-end gap-2 pt-2">
            <button type="button" className="btn-ghost" onClick={() => setModalOpen(false)} disabled={saving}>
              Cancel
            </button>
            <button type="submit" className="btn-primary" disabled={saving}>
              {saving ? 'Saving…' : editing ? 'Save changes' : 'Add date'}
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleting)}
        title="Delete this date?"
        message={`"${deleting?.title}" will be removed, and its countdown with it.`}
        onCancel={() => setDeleting(null)}
        onConfirm={confirmDelete}
        busy={removing}
      />
    </>
  )
}
