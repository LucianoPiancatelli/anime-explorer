import { useLayoutEffect, useRef, useState } from 'react'

// <ScrollRestoration /> only restores the window. The belt remembers its own position,
// so Back from a detail shows the cover the person had clicked.
const positions = new Map()

/**
 * Full-width horizontal strip. It moves with native scroll (touch, trackpad, keyboard focus)
 * or with the buttons, never by itself. `children` are <li> elements.
 */
export default function Belt({ id, heading, children }) {
  const trackRef = useRef(null)
  const [edges, setEdges] = useState({ start: true, end: false })
  const [arriving] = useState(() => !positions.has(id))

  function updateEdges() {
    const { scrollLeft, clientWidth, scrollWidth } = trackRef.current
    const start = scrollLeft <= 1
    const end = scrollLeft + clientWidth >= scrollWidth - 1
    setEdges((current) => (current.start === start && current.end === end ? current : { start, end }))
  }

  useLayoutEffect(() => {
    trackRef.current.scrollLeft = positions.get(id) ?? 0
    positions.set(id, trackRef.current.scrollLeft) // Seen: the entrance does not replay on Back.
    updateEdges()
    window.addEventListener('resize', updateEdges)
    return () => window.removeEventListener('resize', updateEdges)
  }, [id])

  function handleScroll() {
    positions.set(id, trackRef.current.scrollLeft)
    updateEdges()
  }

  function move(direction) {
    const track = trackRef.current
    // An explicit 'smooth' ignores the reduced-motion rule in the CSS, so it is checked here.
    const reducesMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    track.scrollBy({ left: direction * track.clientWidth * 0.7, behavior: reducesMotion ? 'auto' : 'smooth' })
  }

  return (
    <>
      <div className="mb-4 flex items-end justify-between gap-4">
        {heading}
        {!(edges.start && edges.end) && (
          <div className="hidden shrink-0 gap-2 sm:flex">
            <BeltButton label="Ver anteriores" isOff={edges.start} onClick={() => move(-1)} path="M15 5l-7 7 7 7" />
            <BeltButton label="Ver siguientes" isOff={edges.end} onClick={() => move(1)} path="M9 5l7 7-7 7" />
          </div>
        )}
      </div>
      <div className="belt overflow-hidden text-paper">
        <ul
          ref={trackRef}
          onScroll={handleScroll}
          className={`belt-track flex snap-x gap-4 overflow-x-auto py-6 sm:gap-6 sm:py-8 ${arriving ? 'belt-arrive' : ''}`}
        >
          {children}
        </ul>
      </div>
    </>
  )
}

/** aria-disabled instead of disabled: reaching the end must not drop keyboard focus. */
function BeltButton({ label, isOff, onClick, path }) {
  return (
    <button type="button" aria-label={label} aria-disabled={isOff} onClick={onClick} className="button w-11 px-0">
      <svg viewBox="0 0 24 24" aria-hidden="true" className="size-5 fill-none stroke-current stroke-3">
        <path d={path} />
      </svg>
    </button>
  )
}
