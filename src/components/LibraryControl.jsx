import { useId } from 'react'
import { STATUSES, statusLabel } from '../lib/library.js'

const SCORES = [10, 9, 8, 7, 6, 5, 4, 3, 2, 1]
const fieldClass =
  'w-full rounded-md border border-border bg-surface px-3 py-2 text-text disabled:cursor-not-allowed disabled:opacity-60'

/**
 * Status + score for one title. Used on the detail page and in each row of Mi lista.
 * The score needs a status first: a title is added to the list by giving it a status.
 */
export default function LibraryControl({ type, entry, onSave, onRemove, titleForLabels }) {
  const id = useId()
  const suffix = titleForLabels ? ` de ${titleForLabels}` : ''

  // Removing is only done with the button: on Windows an arrow key on the select
  // already counts as a choice, and passing over "Sin agregar" must not delete anything.
  function handleStatus(event) {
    const status = event.target.value
    if (status) onSave({ status, score: entry?.score ?? null })
  }

  function handleScore(event) {
    const score = event.target.value ? Number(event.target.value) : null
    onSave({ status: entry.status, score })
  }

  return (
    <div className="flex flex-wrap items-end gap-3">
      <div className="min-w-40 flex-1">
        <label htmlFor={`${id}-status`} className="mb-1 block text-sm font-medium">
          Estado<span className="sr-only">{suffix}</span>
        </label>
        <select id={`${id}-status`} value={entry?.status ?? ''} onChange={handleStatus} className={fieldClass}>
          {!entry && <option value="">Sin agregar</option>}
          {STATUSES.map((status) => (
            <option key={status} value={status}>
              {statusLabel(status, type)}
            </option>
          ))}
        </select>
      </div>

      <div className="min-w-32 flex-1">
        <label htmlFor={`${id}-score`} className="mb-1 block text-sm font-medium">
          Puntaje<span className="sr-only">{suffix}</span>
        </label>
        <select
          id={`${id}-score`}
          value={entry?.score ?? ''}
          onChange={handleScore}
          disabled={!entry}
          aria-describedby={entry ? undefined : `${id}-score-hint`}
          className={fieldClass}
        >
          <option value="">Sin puntaje</option>
          {SCORES.map((score) => (
            <option key={score} value={score}>
              {score}
            </option>
          ))}
        </select>
        {!entry && (
          <p id={`${id}-score-hint`} className="sr-only">
            Elegí un estado para poder puntuar.
          </p>
        )}
      </div>

      {entry && (
        <button
          type="button"
          onClick={onRemove}
          className="min-h-11 rounded-md border border-border px-4 py-2 text-sm font-medium text-text hover:bg-surface-2"
        >
          Quitar de mi lista<span className="sr-only">{suffix}</span>
        </button>
      )}
    </div>
  )
}
