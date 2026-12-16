import { useLibrary } from '../hooks/useLibrary.js'
import Belt from './Belt.jsx'
import LoopingBelt from './LoopingBelt.jsx'
import MediaCard, { MediaCardSkeleton } from './MediaCard.jsx'

const itemClass = 'w-36 shrink-0 sm:w-48'
const SKELETON_COUNT = 8

/** The trending titles, going round forever. */
export function TrendingBelt({ id, heading, items, eagerCount = 0 }) {
  const { library } = useLibrary()

  return (
    <LoopingBelt
      id={id}
      heading={heading}
      items={items}
      itemClass={itemClass}
      renderItem={(media, index, isCopy) => (
        <MediaCard
          media={media}
          libraryEntry={library[media.id]}
          eager={!isCopy && index < eagerCount}
          tabIndex={isCopy ? -1 : undefined}
          onBelt
        />
      )}
    />
  )
}

/** A still belt. `notes` maps a media id to the text shown under its title instead of format and year. */
export default function MediaBelt({ id, heading, items, notes }) {
  const { library } = useLibrary()

  return (
    <Belt id={id} heading={heading}>
      {items.map((media) => (
        <li key={media.id} className={`${itemClass} snap-start`}>
          <MediaCard media={media} libraryEntry={library[media.id]} note={notes[media.id]} onBelt />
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
