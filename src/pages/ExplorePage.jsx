import { useEffect, useMemo, useState } from 'react'
import { useSearchParams } from 'react-router'
import { MIN_QUERY_LENGTH, parseSearchParams, withKnownGenre } from '../api/search.js'
import MediaGrid, { MediaGridSkeleton } from '../components/MediaGrid.jsx'
import SearchForm from '../components/SearchForm.jsx'
import StatusMessage from '../components/StatusMessage.jsx'
import { useDebouncedValue } from '../hooks/useDebouncedValue.js'
import { useGenres } from '../hooks/useGenres.js'
import { useMediaSearch } from '../hooks/useMediaSearch.js'
import { useAnnounce } from '../layouts/announce.js'

const DEBOUNCE_MS = 400

// Under the minimum length the query is ignored and trending titles are shown.
const toQuery = (text) => {
  const trimmed = text.trim()
  return trimmed.length >= MIN_QUERY_LENGTH ? trimmed : ''
}

export default function ExplorePage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const genres = useGenres()
  const filters = useMemo(() => withKnownGenre(parseSearchParams(searchParams), genres), [searchParams, genres])
  const announce = useAnnounce()

  const [text, setText] = useState(filters.q)
  const debouncedText = useDebouncedValue(text, DEBOUNCE_MS)

  // URL → input, when the URL changes from outside (Back, a shared link).
  // Adjusted during render (not in an effect) so the input never shows a stale value.
  const [syncedQ, setSyncedQ] = useState(filters.q)
  if (filters.q !== syncedQ) {
    setSyncedQ(filters.q)
    if (toQuery(text) !== filters.q) setText(filters.q)
  }

  // Any change other than "Cargar más" starts again from page 1.
  // `replace` keeps typing and filtering out of the history, so Back leaves the page.
  function updateParams(changes) {
    setSearchParams(
      (previous) => {
        const next = new URLSearchParams(previous)
        for (const [key, value] of Object.entries(changes)) {
          if (value === null || value === '') next.delete(key)
          else next.set(key, String(value))
        }
        if (!('page' in changes)) next.delete('page')
        return next
      },
      { replace: true },
    )
  }

  // Typing → URL, once the person pauses.
  useEffect(() => {
    const q = toQuery(debouncedText)
    if (q !== filters.q) updateParams({ q })
    // Only the debounced text should trigger this.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [debouncedText])

  const { items, hasNextPage, status, isLoadingMore, error, retry } = useMediaSearch(filters, filters.page)

  // Errors are announced by the role="alert" of StatusMessage; this only announces results.
  useEffect(() => {
    if (status === 'success') {
      announce(items.length === 0 ? 'No hay resultados' : `${items.length} resultados`)
    }
  }, [status, items.length, announce])

  const typeLabel = filters.type === 'MANGA' ? 'manga' : 'anime'
  const heading = filters.q ? `Resultados para «${filters.q}»` : `Tendencias en ${typeLabel}`

  return (
    <div className="space-y-8">
      <h1 className="text-2xl font-semibold">Explorar anime y manga</h1>

      <SearchForm
        text={text}
        onTextChange={setText}
        filters={filters}
        genres={genres}
        onFilterChange={updateParams}
      />

      <section aria-labelledby="results-heading" aria-busy={status === 'loading'}>
        <h2 id="results-heading" className="mb-4 text-xl font-semibold">
          {heading}
        </h2>

        {items.length > 0 && <MediaGrid items={items} />}

        {status === 'loading' && !isLoadingMore && (
          <>
            <p className="sr-only">Cargando…</p>
            <MediaGridSkeleton />
          </>
        )}
        {status === 'success' && items.length === 0 && (
          <StatusMessage kind="empty">No encontramos títulos con esos filtros.</StatusMessage>
        )}
        {status === 'error' && (
          <div className="mt-6">
            <StatusMessage kind="error" error={error} onRetry={retry} />
          </div>
        )}

        {(hasNextPage || isLoadingMore) && (
          <div className="mt-8 text-center">
            <button
              type="button"
              disabled={isLoadingMore}
              onClick={() => updateParams({ page: filters.page + 1 })}
              className="rounded-md bg-accent px-6 py-3 font-medium text-accent-ink hover:brightness-110 disabled:opacity-70"
            >
              {isLoadingMore ? 'Cargando…' : 'Cargar más'}
            </button>
          </div>
        )}
      </section>
    </div>
  )
}
