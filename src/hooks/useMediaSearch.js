import { useCallback, useEffect, useRef, useState } from 'react'
import { fetchSearchPages, peekSearchPages } from '../api/search.js'

const FILTER_SETTLE_MS = 350

/**
 * Results for the search in the URL, pages 1..pageCount.
 *
 * The cache is the single place where results live: what is cached is read
 * synchronously during render, so coming Back paints the full list in the
 * first frame and <ScrollRestoration /> can scroll to where the person was.
 * The effect only fetches what is missing, and aborts it if the search changes.
 */
export function useMediaSearch(filters, pageCount) {
  const { q, type, genre, format, year } = filters
  const requestKey = JSON.stringify([q, type, genre, format, year, pageCount])

  const [attempt, setAttempt] = useState(0)
  const [failure, setFailure] = useState(null)
  const [, setLoadedCount] = useState(0)

  const lastRunRef = useRef(null)

  // An error belongs to one search: once the search changes it must not come back later.
  if (failure && failure.requestKey !== requestKey) setFailure(null)

  const cached = peekSearchPages(filters, pageCount)
  // While "Cargar más" loads page N, keep showing pages 1..N-1.
  const previous = !cached && pageCount > 1 ? peekSearchPages(filters, pageCount - 1) : null

  useEffect(() => {
    const current = { q, type, genre, format, year }
    const lastRun = lastRunRef.current
    lastRunRef.current = { q, pageCount }
    if (peekSearchPages(current, pageCount)) return undefined

    // Text is already debounced and "Cargar más" is one click. A filter change is not:
    // on Windows each arrow key on a focused <select> is a change, so wait for it to settle.
    const isFilterChange = lastRun !== null && lastRun.q === q && lastRun.pageCount === pageCount
    const controller = new AbortController()
    const timeout = setTimeout(
      () => {
        fetchSearchPages(current, pageCount, { signal: controller.signal })
          .then(() => setLoadedCount((count) => count + 1)) // re-render to read the fresh cache
          .catch((error) => {
            // An aborted request was replaced by a newer search: not an error to show.
            if (error.name === 'AbortError') return
            setFailure({ requestKey, error })
          })
      },
      isFilterChange ? FILTER_SETTLE_MS : 0,
    )

    return () => {
      clearTimeout(timeout)
      controller.abort()
    }
    // requestKey covers every field used here.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [requestKey, attempt])

  const error = !cached && failure?.requestKey === requestKey ? failure.error : null

  const retry = useCallback(() => {
    setFailure(null)
    setAttempt((count) => count + 1)
  }, [])

  return {
    items: cached?.items ?? previous?.items ?? [],
    hasNextPage: cached?.hasNextPage ?? false,
    status: cached ? 'success' : error ? 'error' : 'loading',
    isLoadingMore: !cached && !error && Boolean(previous),
    error,
    retry,
  }
}
