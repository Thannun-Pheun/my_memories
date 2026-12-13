import { useCallback, useEffect, useRef, useState } from 'react'

/**
 * The four states every screen must handle — loading, error, empty, data —
 * are decided here once, instead of being re-implemented in every page.
 *
 * @param {Function} fetcher async function returning the data
 * @param {Array} deps values that should trigger a refetch
 */
export default function useFetch(fetcher, deps = []) {
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [tick, setTick] = useState(0)

  // Keep the latest fetcher without making it a dependency (avoids fetch loops
  // when the caller passes an inline arrow function).
  const fetcherRef = useRef(fetcher)
  fetcherRef.current = fetcher

  const reload = useCallback(() => setTick((value) => value + 1), [])

  useEffect(() => {
    let cancelled = false
    setLoading(true)
    setError(null)

    fetcherRef
      .current()
      .then((result) => {
        if (!cancelled) setData(result)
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
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [...deps, tick])

  return { data, loading, error, reload }
}
