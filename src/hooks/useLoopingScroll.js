import { useLayoutEffect, useRef } from 'react'
import { wrapPosition } from '../lib/loop.js'

// One pixel per frame on a 60 Hz screen: scroll positions are whole pixels, so other speeds stutter.
const PIXELS_PER_SECOND = 60
// After a swipe or a wheel turn the belt waits this long before moving again.
const RESUME_AFTER_MS = 1500

// Survives leaving the page, so Back finds the belt where it was.
const positions = new Map()

/**
 * Moves a horizontal scroller forever. It uses the real scroll position (not a transform),
 * so swiping, the trackpad and keyboard focus work on the same belt.
 * The track must hold LOOP_COPIES copies of `itemCount` items.
 */
export function useLoopingScroll(trackRef, { id, itemCount, isPaused, hasFocus }) {
  const copyWidthRef = useRef(0)

  useLayoutEffect(() => {
    const track = trackRef.current

    function measure() {
      const [first, second] = [track.children[0], track.children[itemCount]]
      copyWidthRef.current = second.offsetLeft - first.offsetLeft
      track.scrollLeft = wrapPosition(positions.get(id) ?? copyWidthRef.current, copyWidthRef.current)
    }

    measure()
    window.addEventListener('resize', measure)
    return () => window.removeEventListener('resize', measure)
  }, [trackRef, id, itemCount])

  // Layout effect: its cleanup runs before the track leaves the page. A later one would
  // let a last frame read the removed track (always 0) and forget the position.
  useLayoutEffect(() => {
    const track = trackRef.current
    let position = track.scrollLeft
    let written = track.scrollLeft
    let previousTime = performance.now()
    let resumeAt = 0
    let frame = requestAnimationFrame(step)

    function step(time) {
      // A position this loop did not write means the person is moving the belt.
      if (Math.abs(track.scrollLeft - written) > 1) {
        position = track.scrollLeft
        resumeAt = time + RESUME_AFTER_MS
      } else if (!isPaused && !hasFocus && time >= resumeAt) {
        // Capped: coming back from another tab must not make the belt leap.
        position += (Math.min(time - previousTime, 50) / 1000) * PIXELS_PER_SECOND
      }
      previousTime = time

      // With focus inside there is no jump: it would show a copy and hide the focused title.
      if (!hasFocus) position = wrapPosition(position, copyWidthRef.current)
      if (Math.abs(track.scrollLeft - position) >= 0.5) track.scrollLeft = position
      written = track.scrollLeft
      positions.set(id, position)
      frame = requestAnimationFrame(step)
    }

    return () => cancelAnimationFrame(frame)
  }, [trackRef, id, isPaused, hasFocus])
}
