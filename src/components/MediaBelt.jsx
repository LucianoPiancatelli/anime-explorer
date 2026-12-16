import { useLibrary } from '../hooks/useLibrary.js'
import Belt from './Belt.jsx'
import MediaCard, { MediaCardSkeleton } from './MediaCard.jsx'

const itemClass = 'w-36 shrink-0 snap-start sm:w-48'
const SKELETON_COUNT = 8

/** `notes` maps a media id to the text shown under its title instead of format and year. */
export default function MediaBelt({ id, heading, items, eagerCount = 0, notes = {} }) {
  const { library } = useLibrary()

  return (
    <Belt id={id} heading={heading}>
      {items.map((media, index) => (
        <li key={media.id} className={itemClass}>
          <MediaCard
            media={media}
            libraryEntry={library[media.id]}
            eager={index < eagerCount}
            note={notes[media.id]}
            onBelt
          />
        </li>
      ))}
    </Belt>
  )
}

export function MediaBeltSkeleton({ heading }) {
  return (
    <>
      <div className="mb-4 flex min-h-11 items-end">{heading}</div>
      <div aria-hidden="true" className="belt overflow-hidden">
        <ul className="belt-track flex gap-4 overflow-hidden py-6 sm:gap-6 sm:py-8">
          {Array.from({ length: SKELETON_COUNT }, (_, index) => (
            <li key={index} className={itemClass}>
              <MediaCardSkeleton />
            </li>
          ))}
        </ul>
      </div>
    </>
  )
}
