import { STATUSES, statusLabel } from '../lib/library.js'
import { plateStyle } from '../lib/plateStyle.js'
import PlateArt from './PlateArt.jsx'

/** Shown while the list is empty: with nothing saved every plate is white and the colors mean nothing. */
export default function StatusLegend({ type }) {
  return (
    <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
      <p>Guardá un título y su plato toma el color del estado:</p>
      <ul className="flex flex-wrap gap-x-5 gap-y-2 text-sm font-bold">
        {STATUSES.map((status) => (
          <li key={status} style={plateStyle(status)} className="flex items-center gap-2">
            <PlateArt className="w-11" />
            {statusLabel(status, type)}
          </li>
        ))}
      </ul>
    </div>
  )
}
