import { STATUSES, statusLabel } from '../lib/library.js'
import { plateStyle } from '../lib/plateStyle.js'

/** Shown while the list is empty: with nothing saved every plate is white and the colors mean nothing. */
export default function StatusLegend({ type }) {
  return (
    <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
      <p>Guardá un título y su plato toma el color del estado:</p>
      <ul className="flex flex-wrap gap-x-5 gap-y-2 text-sm font-bold">
        {STATUSES.map((status) => (
          <li key={status} className="flex items-center gap-2">
            <span style={plateStyle(status)} className="plate h-3.5 w-9" />
            {statusLabel(status, type)}
          </li>
        ))}
      </ul>
    </div>
  )
}
