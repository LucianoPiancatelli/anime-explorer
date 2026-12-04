import { useLibrary } from '../hooks/useLibrary.js'
import MediaCard from './MediaCard.jsx'

// The first row is above the fold: loading it lazily delays the largest paint.
const EAGER_COUNT = 6

export function MediaGridSkeleton() {
  return (
    <ul aria-hidden="true" className="grid grid-cols-2 gap-x-4 gap-y-6 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
      {Array.from({ length: 12 }, (_, index) => (
        <li key={index}>
          <div className="aspect-[2/3] animate-pulse rounded-lg bg-surface-2" />
          <div className="mt-2 h-4 w-3/4 rounded bg-surface-2" />
        </li>
      ))}
    </ul>
  )
}

export default function MediaGrid({ items }) {
  const { library } = useLibrary()

  return (
    <ul className="grid grid-cols-2 gap-x-4 gap-y-6 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
      {items.map((media, index) => (
        <li key={media.id}>
          <MediaCard media={media} libraryEntry={library[media.id]} eager={index < EAGER_COUNT} />
        </li>
      ))}
    </ul>
  )
}
