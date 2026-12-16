import { useRef, useState } from 'react'
import { useLoopingScroll } from '../hooks/useLoopingScroll.js'
import { LOOP_COPIES } from '../lib/loop.js'

// Remembered while the app is open: whoever paused the belt does not want it moving on the way back.
let pausedByPerson = null

const prefersReducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches

/**
 * A belt that never stops and never ends. It waits while the mouse or the keyboard focus is on it,
 * and the button stops it for good (WCAG 2.2.2). With reduced motion it starts stopped.
 * `renderItem(item, index, isCopy)`: copies are only for the eye and the mouse, so they must not be focusable.
 */
export default function LoopingBelt({ id, heading, items, itemClass, renderItem }) {
  const trackRef = useRef(null)
  const [isStopped, setIsStopped] = useState(() => pausedByPerson ?? prefersReducedMotion())
  const [isHovered, setIsHovered] = useState(false)
  const [hasFocus, setHasFocus] = useState(false)

  useLoopingScroll(trackRef, { id, itemCount: items.length, isPaused: isStopped || isHovered, hasFocus })

  function toggle() {
    pausedByPerson = !isStopped
    setIsStopped(!isStopped)
  }

  function handleFocus(event) {
    setHasFocus(true)
    // Keyboard only: the browser leaves a half-hidden title where it is, and the focused one has to
    // be seen whole. A mouse press also focuses, and moving the belt then would lose the click.
    if (event.target.matches(':focus-visible')) {
      event.target.scrollIntoView({ block: 'nearest', inline: 'center' })
    }
  }

  return (
    <>
      <div className="mb-4 flex items-end justify-between gap-4">
        {heading}
        <button
          type="button"
          aria-label={isStopped ? 'Hacer girar la cinta' : 'Pausar la cinta'}
          onClick={toggle}
          className="button w-11 shrink-0 px-0"
        >
          <svg viewBox="0 0 24 24" aria-hidden="true" className="size-5 fill-current">
            <path d={isStopped ? 'M7 4v16l13-8z' : 'M6 4h4v16H6zM14 4h4v16h-4z'} />
          </svg>
        </button>
      </div>
      <div className="belt overflow-hidden text-paper">
        <ul
          ref={trackRef}
          onPointerEnter={(event) => event.pointerType === 'mouse' && setIsHovered(true)}
          onPointerLeave={() => setIsHovered(false)}
          onFocus={handleFocus}
          onBlur={(event) => setHasFocus(event.currentTarget.contains(event.relatedTarget))}
          className="belt-track flex gap-4 overflow-x-auto py-6 sm:gap-6 sm:py-8"
        >
          {Array.from({ length: LOOP_COPIES }, (_, copy) => {
            const isCopy = copy !== 1 // The real one is in the middle, with titles on both sides.
            return items.map((item, index) => (
              <li key={`${copy}-${item.id}`} aria-hidden={isCopy || undefined} className={itemClass}>
                {renderItem(item, index, isCopy)}
              </li>
            ))
          })}
        </ul>
      </div>
    </>
  )
}
