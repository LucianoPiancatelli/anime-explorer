import { Fragment } from 'react'
import { STATUSES, statusLabel } from '../lib/library.js'
import { plateStyle } from '../lib/plateStyle.js'

// Past this height a stack says "many"; the exact number is written below it.
const MAX_PLATES = 10

/** "Viendo/Leyendo" may break after the slash: four stacks share a phone's width. */
function StackLabel({ text }) {
  return text.split('/').map((part, index) => (
    <Fragment key={part}>
      {index > 0 && (
        <>
          /<wbr />
        </>
      )}
      {part}
    </Fragment>
  ))
}

/** One stack of plates per status. Each stack is also the filter for its status. */
export default function StatusStacks({ counts, type, activeTab, onSelect, disabled = false }) {
  return (
    <div role="group" aria-label="Filtrar por estado" className="grid grid-cols-4 items-end gap-1 min-[360px]:gap-2 sm:gap-6">
      {STATUSES.map((status) => {
        const count = counts[status]
        return (
          <button
            key={status}
            type="button"
            disabled={disabled}
            aria-pressed={activeTab === status}
            onClick={() => onSelect(status)}
            className="group flex flex-col justify-end text-left"
          >
            <span aria-hidden="true" className="flex flex-col px-1 sm:px-4">
              {count === 0 ? (
                <span style={plateStyle(status)} className="plate plate-option h-5" />
              ) : (
                Array.from({ length: Math.min(count, MAX_PLATES) }, (_, index) => (
                  <span key={index} style={plateStyle(status)} className="plate -mt-1 h-5" />
                ))
              )}
            </span>
            <span className="block rounded-b-sm border-2 border-ink bg-paper px-1 py-2 group-hover:bg-planning group-aria-pressed:bg-ink group-aria-pressed:text-paper group-disabled:border-transparent group-disabled:border-t-ink group-disabled:bg-transparent sm:px-4">
              <span className="block font-display text-3xl leading-none sm:text-5xl">{count}</span>
              <span className="mt-1 block min-h-8 text-[0.6875rem] font-bold min-[360px]:text-xs sm:min-h-0 sm:text-base">
                <StackLabel text={statusLabel(status, type)} />
              </span>
            </span>
          </button>
        )
      })}
    </div>
  )
}
