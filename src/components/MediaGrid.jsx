import { useLibrary } from '../hooks/useLibrary.js'
import MediaCard, { MediaCardSkeleton } from './MediaCard.jsx'

const gridClass = 'grid grid-cols-2 gap-x-4 gap-y-8 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6'

export function MediaGridSkeleton() {
  return (
    <ul aria-hidden="true" className={gridClass}>
      {Array.from({ length: 12 }, (_, index) => (
        <li key={index}>
          <MediaCardSkeleton />
        </li>
      ))}
    </ul>
  )
}

/** `eagerCount`: covers above the fold, where lazy loading would delay the largest paint. */
export default function MediaGrid({ items, eagerCount = 0 }) {
  const { library } = useLibrary()

  return (
    <ul className={gridClass}>
      {items.map((media, index) => (
        <li key={media.id}>
          <MediaCard media={media} libraryEntry={library[media.id]} eager={index < eagerCount} />
        </li>
      ))}
    </ul>
  )
}
