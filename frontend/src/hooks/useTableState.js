import { useMemo, useState } from 'react'

/**
 * Client-side search + pagination for tables whose endpoint returns a whole list
 * (categories, memories, timeline, dates, messages).
 * Photos use server-side paging instead, because there can be hundreds of them.
 */
export default function useTableState(rows = [], { pageSize = 8, searchFields } = {}) {
  const [query, setQuery] = useState('')
  const [page, setPage] = useState(0)
  const [size, setSize] = useState(pageSize)

  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase()
    if (!needle) return rows

    const fields = searchFields || Object.keys(rows[0] || {})
    return rows.filter((row) =>
      fields.some((field) => {
        const value = row[field]
        return value != null && String(value).toLowerCase().includes(needle)
      }),
    )
  }, [rows, query, searchFields])

  const totalPages = Math.max(1, Math.ceil(filtered.length / size))
  // Clamp instead of resetting: deleting the last row of page 3 should land on page 2.
  const safePage = Math.min(page, totalPages - 1)

  const visible = filtered.slice(safePage * size, safePage * size + size)

  const changeQuery = (value) => {
    setQuery(value)
    setPage(0)
  }

  const changeSize = (value) => {
    setSize(value)
    setPage(0)
  }

  return {
    query,
    setQuery: changeQuery,
    page: safePage,
    setPage,
    size,
    setSize: changeSize,
    totalPages,
    total: filtered.length,
    visible,
  }
}
