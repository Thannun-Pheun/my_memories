import { useState } from 'react'
import { Pencil, Plus, Trash2 } from 'lucide-react'
import { messages as messageApi } from '../../services/content'
import { useToast } from '../../context/ToastContext'
import useFetch from '../../hooks/useFetch'
import useTableState from '../../hooks/useTableState'
import { formatShortDate, toInputDate } from '../../utils/format'
import AdminPageHeader from '../../components/admin/AdminPageHeader'
import DataTable from '../../components/admin/DataTable'
import Modal, { ConfirmDialog } from '../../components/common/Modal'

const EMPTY = { author: '', content: '', displayDate: '' }

export default function ManageMessages() {
  const toast = useToast()
  const { data, loading, error, reload } = useFetch(() => messageApi.list(), [])
  const messages = data || []
  const table = useTableState(messages, { pageSize: 8, searchFields: ['author', 'content'] })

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

  const openEdit = (message) => {
    setEditing(message)
    setForm({
      author: message.author,
      content: message.content,
      displayDate: toInputDate(message.displayDate),
    })
    setFieldErrors({})
    setModalOpen(true)
  }

  const save = async (event) => {
    event.preventDefault()
    const errors = {}
    if (!form.author.trim()) errors.author = 'Who is this from?'
    if (!form.content.trim()) errors.content = 'Write the note first'
    setFieldErrors(errors)
    if (Object.keys(errors).length > 0) return

    const payload = {
      author: form.author.trim(),
      content: form.content.trim(),
      displayDate: form.displayDate || null,
    }

    setSaving(true)
    try {
      if (editing) {
        await messageApi.update(editing.id, payload)
        toast.success('Note updated.')
      } else {
        await messageApi.create(payload)
        toast.success('Note added.')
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
      await messageApi.remove(deleting.id)
      toast.success('Note deleted.')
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
      key: 'content',
      header: 'Note',
      render: (row) => (
        <div className="max-w-md">
          <p className="line-clamp-2 text-sm text-ink">{row.content}</p>
          <p className="mt-1 text-xs text-ink-faint">— {row.author}</p>
        </div>
      ),
    },
    {
      key: 'displayDate',
      header: 'Date',
      render: (row) => (
        <span className="text-xs text-ink-soft">
          {row.displayDate ? formatShortDate(row.displayDate) : '—'}
        </span>
      ),
    },
  ]

  return (
    <>
      <AdminPageHeader
        title="Messages"
        description="Short notes to each other, pinned to the messages wall."
        action={
          <button type="button" className="btn-primary" onClick={openCreate}>
            <Plus className="h-4 w-4" /> New note
          </button>
        }
      />

      <DataTable
        columns={columns}
        rows={table.visible}
        loading={loading}
        error={error}
        onRetry={reload}
        search={{ value: table.query, onChange: table.setQuery, placeholder: 'Search notes…' }}
        pagination={{
          page: table.page,
          pageSize: table.size,
          total: table.total,
          totalPages: table.totalPages,
          onPageChange: table.setPage,
          onPageSizeChange: table.setSize,
        }}
        emptyTitle="No notes yet"
        emptyDescription="A sentence is enough. It does not have to be a poem."
        emptyAction={
          <button type="button" className="btn-primary mt-1" onClick={openCreate}>
            <Plus className="h-4 w-4" /> New note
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

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title={editing ? 'Edit note' : 'New note'} size="sm">
        <form onSubmit={save} className="space-y-4" noValidate>
          <div>
            <label className="field-label" htmlFor="message-author">
              From
            </label>
            <input
              id="message-author"
              value={form.author}
              onChange={(event) => setForm((current) => ({ ...current, author: event.target.value }))}
              className="field-input"
              placeholder="Me"
            />
            {fieldErrors.author && <p className="field-error">{fieldErrors.author}</p>}
          </div>

          <div>
            <label className="field-label" htmlFor="message-content">
              Note
            </label>
            <textarea
              id="message-content"
              value={form.content}
              onChange={(event) => setForm((current) => ({ ...current, content: event.target.value }))}
              rows={5}
              className="field-input resize-none"
              placeholder="Thank you for every ordinary day."
            />
            {fieldErrors.content && <p className="field-error">{fieldErrors.content}</p>}
          </div>

          <div>
            <label className="field-label" htmlFor="message-date">
              Date shown on the card (optional)
            </label>
            <input
              id="message-date"
              type="date"
              value={form.displayDate}
              onChange={(event) =>
                setForm((current) => ({ ...current, displayDate: event.target.value }))
              }
              className="field-input"
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button type="button" className="btn-ghost" onClick={() => setModalOpen(false)} disabled={saving}>
              Cancel
            </button>
            <button type="submit" className="btn-primary" disabled={saving}>
              {saving ? 'Saving…' : editing ? 'Save changes' : 'Add note'}
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleting)}
        title="Delete this note?"
        message="The note will be removed from the messages wall."
        onCancel={() => setDeleting(null)}
        onConfirm={confirmDelete}
        busy={removing}
      />
    </>
  )
}
