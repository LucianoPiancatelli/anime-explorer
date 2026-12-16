import { useId } from 'react'
import { STATUSES, statusLabel } from '../lib/library.js'
import Select from './Select.jsx'

const SCORES = [10, 9, 8, 7, 6, 5, 4, 3, 2, 1]

/**
 * Status + score of a saved title, compact enough for a row of Mi lista.
 * The detail page uses StatusPicker, which has room to show every option.
 */
export default function LibraryControl({ type, entry, onSave, onRemove, titleForLabels }) {
  const id = useId()
  const suffix = ` de ${titleForLabels}`

  // Removing is only done with the button: on Windows an arrow key on the select
  // already counts as a choice, and moving through the options must not delete anything.
  function handleStatus(event) {
    onSave({ status: event.target.value, score: entry.score })
  }

  function handleScore(event) {
    const score = event.target.value ? Number(event.target.value) : null
    onSave({ status: entry.status, score })
  }

  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
      <div className="flex-1">
        <label htmlFor={`${id}-status`} className="mb-1 block text-sm font-bold">
          Estado<span className="sr-only">{suffix}</span>
        </label>
        <Select id={`${id}-status`} value={entry.status} onChange={handleStatus} className="font-sans font-bold">
          {STATUSES.map((status) => (
            <option key={status} value={status}>
              {statusLabel(status, type)}
            </option>
          ))}
        </Select>
      </div>

      <div className="flex-1">
        <label htmlFor={`${id}-score`} className="mb-1 block text-sm font-bold">
          Puntaje<span className="sr-only">{suffix}</span>
        </label>
        <Select
          id={`${id}-score`}
          value={entry.score ?? ''}
          onChange={handleScore}
          className="font-sans font-bold"
        >
          <option value="">Sin puntaje</option>
          {SCORES.map((score) => (
            <option key={score} value={score}>
              {score}
            </option>
          ))}
        </Select>
      </div>

      <button type="button" onClick={onRemove} className="text-button self-start sm:self-auto">
        Quitar<span className="sr-only">{suffix} de mi lista</span>
      </button>
    </div>
  )
}
