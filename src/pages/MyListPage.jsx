import { useId, useMemo, useRef, useState } from 'react'
import { Link, useSearchParams } from 'react-router'
import LibraryControl from '../components/LibraryControl.jsx'
import Plate from '../components/Plate.jsx'
import Select from '../components/Select.jsx'
import StatusStacks from '../components/StatusStacks.jsx'
import { useDocumentTitle } from '../hooks/useDocumentTitle.js'
import { useLibrary } from '../hooks/useLibrary.js'
import { useAnnounce } from '../layouts/announce.js'
import { countByTab, filterEntries, parseListParams } from '../lib/library.js'
import { formatLabel, mediaPath } from '../lib/media.js'

const TYPE_OPTIONS = [
  ['ALL', 'Todo'],
  ['ANIME', 'Anime'],
  ['MANGA', 'Manga'],
]

// These two cut across statuses, so they are not stacks.
const CROSS_TABS = [
  ['ALL', 'Todos'],
  ['LIKED', 'Me gustaron'],
]

const idsFor = (library, tab, type) => filterEntries(library, { tab, type }).map((entry) => entry.id)

export default function MyListPage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const { tab, type } = useMemo(() => parseListParams(searchParams), [searchParams])
  const { library, saveEntry, deleteEntry } = useLibrary()
  const announce = useAnnounce()
  const headingRef = useRef(null)
  const typeId = useId()
  useDocumentTitle('Mi lista')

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

  // Choosing the current tab again also refreshes the rows: an edit may have left one that no longer belongs.
  function selectTab(nextTab) {
    setView({ key: `${nextTab}|${type}`, ids: idsFor(library, nextTab, type) })
    updateParams({ tab: nextTab })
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
    <div className="space-y-8">
      <h1 ref={headingRef} tabIndex={-1} className="w-fit font-display text-3xl sm:text-5xl">
        Mi lista
      </h1>

      <StatusStacks
        counts={counts}
        type={type}
        activeTab={tab}
        onSelect={selectTab}
        disabled={isEmpty}
      />

      {isEmpty ? (
        <div className="space-y-4 text-lg">
          <p className="max-w-prose">
            Todavía no guardaste nada. Entrá a un título, elegí un estado y se suma a su pila.
          </p>
          <Link viewTransition to="/" className="button button-primary">
            Ver las tendencias
          </Link>
        </div>
      ) : (
        <>
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div role="group" aria-label="Filtrar por todos los estados" className="flex flex-wrap gap-2">
              {CROSS_TABS.map(([option, label]) => (
                <button
                  key={option}
                  type="button"
                  aria-pressed={tab === option}
                  onClick={() => selectTab(option)}
                  className="button"
                >
                  {label} ({counts[option]})
                </button>
              ))}
            </div>

            <div className="flex items-center gap-3">
              <label htmlFor={typeId} className="font-bold">
                Tipo
              </label>
              <Select
                id={typeId}
                value={type}
                onChange={(event) => updateParams({ type: event.target.value })}
                className="w-36"
              >
                {TYPE_OPTIONS.map(([value, label]) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}
              </Select>
            </div>
          </div>

          {entries.length === 0 ? (
            <p className="py-8 text-lg">No tenés títulos acá todavía.</p>
          ) : (
            <ul className="grid gap-x-10 lg:grid-cols-2">
              {entries.map((entry) => (
                <li key={entry.id} className="plate-host grid grid-cols-[6rem_1fr] gap-x-4 min-[360px]:grid-cols-[8rem_1fr] min-[360px]:gap-x-5 gap-y-4 border-t-2 border-ink py-5 grid-rows-[1fr_auto]">
                  <div className="row-span-2">
                    {/* Decorative: the selects next to it already say the status and the score. */}
                    <div aria-hidden="true">
                      <Plate entry={entry} type={entry.type} compact>
                        {entry.coverUrl && (
                          <img
                            src={entry.coverUrl}
                            alt=""
                            width="107"
                            height="161"
                            loading="lazy"
                            className="h-full w-full object-cover"
                          />
                        )}
                      </Plate>
                    </div>
                  </div>
                  <div>
                    <h2 className="font-bold leading-snug">
                      <Link viewTransition to={mediaPath(entry)} className="title-underline text-lg">
                        {entry.title}
                      </Link>
                    </h2>
                    <p className="text-sm text-muted">
                      {[...new Set([entry.type === 'MANGA' ? 'Manga' : 'Anime', formatLabel(entry.format)])]
                        .filter(Boolean)
                        .join(', ')}
                    </p>
                  </div>
                  <div>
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
