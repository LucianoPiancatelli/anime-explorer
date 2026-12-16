import { statusLabel } from '../lib/library.js'
import { plateStyle } from '../lib/plateStyle.js'

/** The plate a cover stands on: blank, or colored with the status and score of a saved title. */
export default function Plate({ entry, type }) {
  return (
    <div
      style={plateStyle(entry?.status)}
      className="plate flex h-9 items-center justify-center gap-2 pb-1 text-sm leading-none text-ink"
    >
      {entry && (
        <>
          <span className="font-bold">{statusLabel(entry.status, type)}</span>
          {entry.score !== null && (
            <span className="font-display">
              <span className="sr-only">puntaje </span>
              {entry.score}
            </span>
          )}
        </>
      )}
    </div>
  )
}
