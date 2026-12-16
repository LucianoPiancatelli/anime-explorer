import { STATUSES, statusLabel } from '../lib/library.js'
import { plateStyle } from '../lib/plateStyle.js'
import PlateArt from './PlateArt.jsx'

const SCORES = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10]

/**
 * Status and score of the title on the detail page.
 * Buttons and not radios: with radios every arrow key would already save a status.
 */
export default function StatusPicker({ type, entry, onSave, onRemove }) {
  const score = entry?.score ?? null

  return (
    <div className="space-y-5">
      <div role="group" aria-label="Estado" className="grid grid-cols-2 gap-3 sm:grid-cols-4 md:grid-cols-2 lg:grid-cols-4">
        {STATUSES.map((status) => {
          const isCurrent = entry?.status === status
          return (
            <button
              key={status}
              type="button"
              aria-pressed={isCurrent}
              onClick={() => onSave({ status, score })}
              style={plateStyle(status)}
              className="plate-option plate-host"
            >
              <PlateArt />
              <span className="plate-option-label">
              {isCurrent && (
                <svg viewBox="0 0 24 24" aria-hidden="true" className="fill-none stroke-current stroke-4">
                  <path d="M4 13l5 5L20 6" />
                </svg>
              )}
              {statusLabel(status, type)}
              </span>
            </button>
          )
        })}
      </div>

      {entry ? (
        <>
          <div role="group" aria-labelledby="score-label">
            <p id="score-label" className="mb-2 font-bold">
              Puntaje
            </p>
            <div className="grid grid-cols-5 gap-2 sm:grid-cols-10 md:grid-cols-5 lg:grid-cols-10">
              {SCORES.map((value) => (
                <button
                  key={value}
                  type="button"
                  aria-pressed={score === value}
                  onClick={() => onSave({ status: entry.status, score: value })}
                  className="button px-0 font-display font-normal"
                >
                  {value}
                </button>
              ))}
            </div>
          </div>
          <div className="flex flex-wrap gap-6">
            {/* Always rendered: hiding it on click would drop keyboard focus. */}
            <button
              type="button"
              aria-disabled={score === null}
              onClick={() => score !== null && onSave({ status: entry.status, score: null })}
              className="text-button"
            >
              Borrar puntaje
            </button>
            <button type="button" onClick={onRemove} className="text-button">
              Quitar de mi lista
            </button>
          </div>
        </>
      ) : (
        <p className="text-muted">Elegí un estado para guardarlo. Después le ponés puntaje.</p>
      )}
    </div>
  )
}
