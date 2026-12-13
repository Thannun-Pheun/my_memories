import { ChevronLeft, ChevronRight, Search } from 'lucide-react'
import { EmptyState, ErrorState, Loader } from '../common/Feedback'

/**
 * One table for all six resources: toolbar (search + filters + primary action),
 * responsive rows, empty/error states and pagination.
 *
 * columns: [{ key, header, className, render(row) }]
 * pagination: { page, pageSize, total, onPageChange, onPageSizeChange }
 */
export default function DataTable({
  columns,
  rows,
  keyField = 'id',
  loading,
  error,
  onRetry,
  search,
  toolbar,
  actions,
  pagination,
  emptyTitle = 'Nothing here yet',
  emptyDescription,
  emptyAction,
}) {
  return (
    <div className="surface overflow-hidden">
      {/* toolbar */}
      <div className="flex flex-col gap-3 border-b border-ink/5 p-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative w-full sm:max-w-xs">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-faint" />
          <input
            value={search?.value || ''}
            onChange={(event) => search?.onChange(event.target.value)}
            placeholder={search?.placeholder || 'Search…'}
            className="field-input pl-10"
            aria-label="Search table"
          />
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {toolbar}
        </div>
      </div>

      {loading && <Loader label="Loading…" />}
      {error && <ErrorState message={error.message} onRetry={onRetry} />}

      {!loading && !error && rows.length === 0 && (
        <EmptyState title={emptyTitle} description={emptyDescription} action={emptyAction} />
      )}

      {!loading && !error && rows.length > 0 && (
        <>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[42rem] text-left text-sm">
              <thead>
                <tr className="border-b border-ink/5 bg-surface/60 text-[11px] uppercase tracking-wider text-ink-faint">
                  {columns.map((column) => (
                    <th key={column.key} className={`px-4 py-3 font-medium ${column.className || ''}`}>
                      {column.header}
                    </th>
                  ))}
                  {actions && <th className="px-4 py-3 text-right font-medium">Actions</th>}
                </tr>
              </thead>
              <tbody>
                {rows.map((row) => (
                  <tr
                    key={row[keyField]}
                    className="border-b border-ink/5 transition-colors last:border-0 hover:bg-rose-50/40"
                  >
                    {columns.map((column) => (
                      <td key={column.key} className={`px-4 py-3 align-middle ${column.className || ''}`}>
                        {column.render ? column.render(row) : row[column.key]}
                      </td>
                    ))}
                    {actions && (
                      <td className="px-4 py-3 text-right">
                        <div className="flex justify-end gap-1">{actions(row)}</div>
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {pagination && (
            <div className="flex flex-col items-center justify-between gap-3 border-t border-ink/5 px-4 py-3 sm:flex-row">
              <p className="text-xs text-ink-faint">
                {pagination.total} item{pagination.total === 1 ? '' : 's'}
                {pagination.totalPages > 1 && ` · page ${pagination.page + 1} of ${pagination.totalPages}`}
              </p>

              <div className="flex items-center gap-2">
                {pagination.onPageSizeChange && (
                  <select
                    value={pagination.pageSize}
                    onChange={(event) => pagination.onPageSizeChange(Number(event.target.value))}
                    className="rounded-lg border border-ink/10 bg-surface px-2 py-1 text-xs text-ink-soft focus:outline-none"
                    aria-label="Rows per page"
                  >
                    {[5, 8, 12, 24].map((size) => (
                      <option key={size} value={size}>
                        {size} / page
                      </option>
                    ))}
                  </select>
                )}

                <button
                  type="button"
                  onClick={() => pagination.onPageChange(pagination.page - 1)}
                  disabled={pagination.page === 0}
                  className="rounded-lg border border-ink/10 bg-surface p-1.5 text-ink-soft transition hover:border-rose-200 hover:text-rose-600 disabled:opacity-40"
                  aria-label="Previous page"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => pagination.onPageChange(pagination.page + 1)}
                  disabled={pagination.page >= pagination.totalPages - 1}
                  className="rounded-lg border border-ink/10 bg-surface p-1.5 text-ink-soft transition hover:border-rose-200 hover:text-rose-600 disabled:opacity-40"
                  aria-label="Next page"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  )
}
