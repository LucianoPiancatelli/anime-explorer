import { useCallback, useEffect, useState } from 'react'
import { fetchDetail, peekDetail } from '../api/detail.js'

/** Same pattern as useMediaSearch: cached detail renders immediately, the effect fetches what is missing. */
export function useMediaDetail(id) {
  const [attempt, setAttempt] = useState(0)
  const [failure, setFailure] = useState(null)
  const [, setLoadedCount] = useState(0)

  const cached = peekDetail(id)

  useEffect(() => {
    if (peekDetail(id)) return undefined
    const controller = new AbortController()
    fetchDetail(id, { signal: controller.signal })
      .then(() => setLoadedCount((count) => count + 1))
      .catch((error) => {
        if (error.name === 'AbortError') return
        setFailure({ id, error })
      })
    return () => controller.abort()
  }, [id, attempt])

  const error = !cached && failure?.id === id ? failure.error : null

  const retry = useCallback(() => {
    setFailure(null)
    setAttempt((count) => count + 1)
  }, [])

  return {
    media: cached,
    status: cached ? 'success' : error ? 'error' : 'loading',
    error,
    retry,
  }
}
