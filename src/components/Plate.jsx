import { statusLabel } from '../lib/library.js'
import { plateStyle } from '../lib/plateStyle.js'
import PlateArt from './PlateArt.jsx'

/**
 * A cover standing on its plate: white, or in the color of a saved title's status,
 * which is written on the plate. The score hangs over the corner of the cover.
 */
export default function Plate({ entry, type, children }) {
  const score = entry?.score ?? null

  return (
    <div style={plateStyle(entry?.status)} className="plate">
      {/* key: a new status mounts the cover again, which replays its landing. */}
      <div key={entry?.status ?? 'none'} className="plate-cover">
        <div className="plate-picture">{children}</div>
        {score !== null && (
          <p key={score} className="plate-score">
            <span className="sr-only">Puntaje </span>
            {score}
          </p>
        )}
      </div>
      <PlateArt />
      {entry && <p className="plate-label">{statusLabel(entry.status, type)}</p>}
    </div>
  )
}
