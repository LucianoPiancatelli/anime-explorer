import { useEffect, useMemo, useState } from 'react'
import { useSearchParams } from 'react-router'
import { MIN_QUERY_LENGTH, parseSearchParams, withKnownGenre } from '../api/search.js'
import { MediaBeltSkeleton, TrendingBelt } from '../components/MediaBelt.jsx'
import MediaGrid, { MediaGridSkeleton } from '../components/MediaGrid.jsx'
import SearchForm from '../components/SearchForm.jsx'
import StatusLegend from '../components/StatusLegend.jsx'
import StatusMessage from '../components/StatusMessage.jsx'
import { useDebouncedValue } from '../hooks/useDebouncedValue.js'
import { useGenres } from '../hooks/useGenres.js'
import { useLibrary } from '../hooks/useLibrary.js'
import { useMediaSearch } from '../hooks/useMediaSearch.js'
import { useAnnounce } from '../layouts/announce.js'

const DEBOUNCE_MS = 400
const BELT_COUNT = 12
// Covers visible on a phone. More eager ones would compete with them for bandwidth.
const EAGER_COUNT = 3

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
  const { library } = useLibrary()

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
  const hasFilters = Boolean(filters.genre || filters.format || filters.year)
  // The belt is for browsing. Someone who searched or filtered wants to compare: only the grid.
  const showsBelt = !filters.q && !hasFilters
  const heading = (
    <h2 id="results-heading" className="font-display text-xl sm:text-3xl">
      {filters.q ? `Resultados para «${filters.q}»` : `Tendencias en ${typeLabel}`}
    </h2>
  )

  return (
    <div className="space-y-5 sm:space-y-8">
      <h1 className="font-display text-2xl leading-tight sm:text-5xl">
        Buscá anime y manga, <span className="block">y armá tu lista</span>
      </h1>

      <SearchForm
        text={text}
        onTextChange={setText}
        filters={filters}
        genres={genres}
        onFilterChange={updateParams}
      />

      {Object.keys(library).length === 0 && <StatusLegend type={filters.type} />}

      <section aria-labelledby="results-heading" aria-busy={status === 'loading'} className="pt-2 sm:pt-4">
        {!showsBelt && <div className="mb-5">{heading}</div>}

        {items.length > 0 && !showsBelt && <MediaGrid items={items} eagerCount={EAGER_COUNT} />}
        {items.length > 0 && showsBelt && (
          <>
            <TrendingBelt
              key={filters.type}
              id={`trending-${filters.type}`}
              heading={heading}
              items={items.slice(0, BELT_COUNT)}
              eagerCount={EAGER_COUNT}
            />
            <h2 className="mb-5 mt-10 font-display text-xl sm:text-3xl">Más tendencias</h2>
            <MediaGrid items={items.slice(BELT_COUNT)} />
          </>
        )}

        {status === 'loading' && !isLoadingMore && (
          <>
            <p className="sr-only">Cargando…</p>
            {showsBelt && (
              <div className="mb-20">
                <MediaBeltSkeleton heading={heading} />
              </div>
            )}
            {/* Also under the belt: it keeps the footer from jumping when the titles arrive. */}
            <MediaGridSkeleton />
          </>
        )}
        {status === 'success' && items.length === 0 && (
          <StatusMessage kind="empty">
            <p className="font-bold">No encontramos ningún {typeLabel} así.</p>
            <p>
              {hasFilters
                ? 'Probá sacando algún filtro.'
                : 'Revisá cómo está escrito o probá con el título en inglés o en japonés.'}
            </p>
          </StatusMessage>
        )}
        {status === 'error' && (
          <div className="mt-6">
            {showsBelt && items.length === 0 && <div className="mb-5">{heading}</div>}
            <StatusMessage kind="error" error={error} onRetry={retry} />
          </div>
        )}

        {(hasNextPage || isLoadingMore) && (
          <div className="mt-10 text-center">
            <button
              type="button"
              aria-disabled={isLoadingMore} // not `disabled`, which would drop keyboard focus
              onClick={() => !isLoadingMore && updateParams({ page: filters.page + 1 })}
              className="button button-primary px-8 text-lg"
            >
              {isLoadingMore ? 'Cargando…' : 'Cargar más'}
            </button>
          </div>
        )}
      </section>
    </div>
  )
}
