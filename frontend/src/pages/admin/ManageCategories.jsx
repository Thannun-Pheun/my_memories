import { useState } from 'react'
import { Pencil, Plus, Trash2 } from 'lucide-react'
import { categories as categoryApi } from '../../services/content'
import { useToast } from '../../context/ToastContext'
import useFetch from '../../hooks/useFetch'
import useTableState from '../../hooks/useTableState'
import AdminPageHeader from '../../components/admin/AdminPageHeader'
import DataTable from '../../components/admin/DataTable'
import Modal, { ConfirmDialog } from '../../components/common/Modal'

export default function ManageCategories() {
  const toast = useToast()
  const { data, loading, error, reload } = useFetch(() => categoryApi.list(), [])
  const categories = data || []

  const table = useTableState(categories, { pageSize: 8, searchFields: ['name', 'description', 'slug'] })

  const [modalOpen, setModalOpen] = useState(false)
  const [editing, setEditing] = useState(null)
  const [form, setForm] = useState({ name: '', description: '' })
  const [fieldErrors, setFieldErrors] = useState({})
  const [saving, setSaving] = useState(false)
  const [deleting, setDeleting] = useState(null)
  const [removing, setRemoving] = useState(false)

  const openCreate = () => {
    setEditing(null)
    setForm({ name: '', description: '' })
    setFieldErrors({})
    setModalOpen(true)
  }

  const openEdit = (category) => {
    setEditing(category)
    setForm({ name: category.name, description: category.description || '' })
    setFieldErrors({})
    setModalOpen(true)
  }

  const save = async (event) => {
    event.preventDefault()
    if (!form.name.trim()) {
      setFieldErrors({ name: 'A name is required' })
      return
    }

    setSaving(true)
    try {
      const payload = { name: form.name.trim(), description: form.description.trim() || null }
      if (editing) {
        await categoryApi.update(editing.id, payload)
        toast.success('Category updated.')
      } else {
        await categoryApi.create(payload)
        toast.success('Category created.')
      }
      setModalOpen(false)
      reload()
    } catch (err) {
      // A duplicate name comes back as a message that names the clash; show it as-is.
      if (err.fieldErrors?.name) setFieldErrors(err.fieldErrors)
      toast.error(err.message)
    } finally {
      setSaving(false)
    }
  }

  const confirmDelete = async () => {
    setRemoving(true)
    try {
      await categoryApi.remove(deleting.id)
      toast.success('Category deleted.')
      setDeleting(null)
      reload()
    } catch (err) {
      // The server refuses when photos still point at this category.
      toast.error(err.message)
    } finally {
      setRemoving(false)
    }
  }

  const columns = [
    {
      key: 'name',
      header: 'Category',
      render: (row) => (
        <div>
          <p className="font-medium">{row.name}</p>
          <p className="text-xs text-ink-faint">/{row.slug}</p>
        </div>
      ),
    },
    {
      key: 'description',
      header: 'Description',
      render: (row) => (
        <span className="text-xs text-ink-soft">{row.description || '—'}</span>
      ),
    },
    {
      key: 'photoCount',
      header: 'Photos',
      render: (row) => (
        <span className={row.photoCount > 0 ? 'chip' : 'text-xs text-ink-faint'}>
          {row.photoCount}
        </span>
      ),
    },
  ]

  return (
    <>
      <AdminPageHeader
        title="Categories"
        description="Small labels that keep the gallery browsable as it grows."
        action={
          <button type="button" className="btn-primary" onClick={openCreate}>
            <Plus className="h-4 w-4" /> New category
          </button>
        }
      />

      <DataTable
        columns={columns}
        rows={table.visible}
        loading={loading}
        error={error}
        onRetry={reload}
        search={{ value: table.query, onChange: table.setQuery, placeholder: 'Search categories…' }}
        pagination={{
          page: table.page,
          pageSize: table.size,
          total: table.total,
          totalPages: table.totalPages,
          onPageChange: table.setPage,
          onPageSizeChange: table.setSize,
        }}
        emptyTitle="No categories yet"
        emptyDescription="Try Trips, Everyday, Us — whatever helps you find things later."
        emptyAction={
          <button type="button" className="btn-primary mt-1" onClick={openCreate}>
            <Plus className="h-4 w-4" /> New category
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

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? 'Edit category' : 'New category'}
        size="sm"
      >
        <form onSubmit={save} className="space-y-4" noValidate>
          <div>
            <label className="field-label" htmlFor="category-name">
              Name
            </label>
            <input
              id="category-name"
              value={form.name}
              onChange={(event) => setForm((current) => ({ ...current, name: event.target.value }))}
              className="field-input"
              placeholder="Trips"
            />
            {fieldErrors.name && <p className="field-error">{fieldErrors.name}</p>}
          </div>

          <div>
            <label className="field-label" htmlFor="category-description">
              Description
            </label>
            <textarea
              id="category-description"
              value={form.description}
              onChange={(event) =>
                setForm((current) => ({ ...current, description: event.target.value }))
              }
              rows={3}
              className="field-input resize-none"
              placeholder="Places we went together"
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button type="button" className="btn-ghost" onClick={() => setModalOpen(false)} disabled={saving}>
              Cancel
            </button>
            <button type="submit" className="btn-primary" disabled={saving}>
              {saving ? 'Saving…' : editing ? 'Save changes' : 'Create'}
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleting)}
        title="Delete this category?"
        message={
          deleting?.photoCount > 0
            ? `"${deleting.name}" still has ${deleting.photoCount} photo(s). Move them to another category first — the server will refuse otherwise.`
            : `"${deleting?.name}" will be removed. Photos are never deleted this way.`
        }
        onCancel={() => setDeleting(null)}
        onConfirm={confirmDelete}
        busy={removing}
      />
    </>
  )
}
