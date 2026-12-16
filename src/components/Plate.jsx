import { statusLabel } from '../lib/library.js'
import { plateStyle } from '../lib/plateStyle.js'
import PlateArt from './PlateArt.jsx'

/**
 * A cover standing on its plate: white, or colored with the status and score of a saved title.
 * `compact` writes only the score, for places where the status is already next to it.
 */
export default function Plate({ entry, type, compact = false, children }) {
  return (
    <div style={plateStyle(entry?.status)} className="plate">
      {/* key: a new status mounts the cover again, which replays its landing. */}
      <div key={entry?.status ?? 'none'} className="plate-cover">
        {children}
      </div>
      <PlateArt />
      {entry && (
        <p className="plate-label">
          {!compact && <span>{statusLabel(entry.status, type)}</span>}
          {entry.score !== null && (
            <span className="font-display">
              <span className="sr-only">puntaje </span>
              {entry.score}
            </span>
          )}
        </p>
      )}
    </div>
  )
}
