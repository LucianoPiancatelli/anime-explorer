import { useId, useMemo, useRef, useState } from 'react'
import { Link, useSearchParams } from 'react-router'
import LibraryControl from '../components/LibraryControl.jsx'
import { useLibrary } from '../hooks/useLibrary.js'
import { useAnnounce } from '../layouts/RootLayout.jsx'
import {
  LIST_TABS,
  countByTab,
  filterEntries,
  parseListParams,
  statusLabel,
} from '../lib/library.js'
import { formatLabel, mediaPath } from '../lib/media.js'

const TYPE_OPTIONS = [
  ['ALL', 'Todo'],
  ['ANIME', 'Anime'],
  ['MANGA', 'Manga'],
]

function tabLabel(tab, type) {
  if (tab === 'ALL') return 'Todos'
  if (tab === 'LIKED') return 'Me gustaron'
  return statusLabel(tab, type)
}

const idsFor = (library, tab, type) => filterEntries(library, { tab, type }).map((entry) => entry.id)

export default function MyListPage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const { tab, type } = useMemo(() => parseListParams(searchParams), [searchParams])
  const { library, saveEntry, deleteEntry } = useLibrary()
  const announce = useAnnounce()
  const headingRef = useRef(null)
  const typeId = useId()

  // Which rows are shown, and in what order, is fixed while the person stays on a tab.
  // Otherwise each edit (each arrow key on a select, on Windows) would move or hide the
  // row being edited, taking keyboard focus with it. Choosing a tab or type refreshes it.
  const viewKey = `${tab}|${type}`
  const [view, setView] = useState(() => ({ key: viewKey, ids: idsFor(library, tab, type) }))
  let visibleIds = view.ids
  if (view.key !== viewKey) {
    visibleIds = idsFor(library, tab, type)
    setView({ key: viewKey, ids: visibleIds })
  }

  const entries = visibleIds.map((id) => library[id]).filter(Boolean)
  const counts = countByTab(library, type)
  const isEmpty = Object.keys(library).length === 0

  function updateParams(changes) {
    setSearchParams(
      (previous) => {
        const next = new URLSearchParams(previous)
        for (const [key, value] of Object.entries(changes)) {
          if (value === 'ALL') next.delete(key)
          else next.set(key, value)
        }
        return next
      },
      { replace: true },
    )
  }

  function handleSave(entry, values) {
    saveEntry(entry, values)
    announce(`${entry.title}: guardado`)
  }

  // The removed row disappears with the focused button: move focus to the heading.
  function handleRemove(entry) {
    deleteEntry(entry.id)
    announce(`${entry.title}: quitado de Mi lista`)
    headingRef.current?.focus()
  }

  return (
    <div className="space-y-6">
      <h1 ref={headingRef} tabIndex={-1} className="text-2xl font-semibold">
        Mi lista
      </h1>

      {isEmpty ? (
        <div className="rounded-lg border border-border bg-surface p-6 text-center">
          <p className="text-muted">Todavía no agregaste nada.</p>
          <Link to="/" className="mt-4 inline-block rounded-md bg-accent px-4 py-2 font-medium text-accent-ink">
            Ir a Explorar
          </Link>
        </div>
      ) : (
        <>
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div role="group" aria-label="Filtrar por estado" className="flex flex-wrap gap-2">
              {LIST_TABS.map((option) => (
                <button
                  key={option}
                  type="button"
                  aria-pressed={tab === option}
                  onClick={() => updateParams({ tab: option })}
                  className="min-h-11 rounded-full border border-border px-4 py-2 text-sm font-medium aria-pressed:border-accent aria-pressed:bg-accent aria-pressed:text-accent-ink"
                >
                  {tabLabel(option, type)} <span className="opacity-80">({counts[option]})</span>
                </button>
              ))}
            </div>

            <div>
              <label htmlFor={typeId} className="mb-1 block text-sm font-medium">
                Tipo
              </label>
              <select
                id={typeId}
                value={type}
                onChange={(event) => updateParams({ type: event.target.value })}
                className="rounded-md border border-border bg-surface px-3 py-2 text-text"
              >
                {TYPE_OPTIONS.map(([value, label]) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {entries.length === 0 ? (
            <p className="py-8 text-center text-muted">No hay títulos en esta sección.</p>
          ) : (
            <ul className="divide-y divide-border rounded-lg border border-border bg-surface">
              {entries.map((entry) => (
                <li key={entry.id} className="flex flex-col gap-4 p-4 sm:flex-row sm:items-center">
                  <div className="flex flex-1 items-center gap-4">
                    {entry.coverUrl ? (
                      <img
                        src={entry.coverUrl}
                        alt={entry.title}
                        width="64"
                        height="96"
                        loading="lazy"
                        className="h-24 w-16 shrink-0 rounded-md bg-surface-2 object-cover"
                      />
                    ) : (
                      <div className="h-24 w-16 shrink-0 rounded-md bg-surface-2" />
                    )}
                    <div>
                      <Link to={mediaPath(entry)} className="font-medium hover:underline">
                        {entry.title}
                      </Link>
                      <p className="text-sm text-muted">
                        {[...new Set([entry.type === 'MANGA' ? 'Manga' : 'Anime', formatLabel(entry.format)])]
                          .filter(Boolean)
                          .join(' · ')}
                      </p>
                    </div>
                  </div>
                  <div className="sm:w-96">
                    <LibraryControl
                      type={entry.type}
                      entry={entry}
                      titleForLabels={entry.title}
                      onSave={(values) => handleSave(entry, values)}
                      onRemove={() => handleRemove(entry)}
                    />
                  </div>
                </li>
              ))}
            </ul>
          )}
        </>
      )}
    </div>
  )
}
