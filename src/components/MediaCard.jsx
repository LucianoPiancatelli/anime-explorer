import { Link } from 'react-router'
import { displayTitle, formatLabel, mediaPath } from '../lib/media.js'
import Plate from './Plate.jsx'

/** A cover on its plate. `note` replaces the format and year (relations use it). */
export default function MediaCard({ media, libraryEntry, eager = false, onBelt = false, note, tabIndex }) {
  const title = displayTitle(media.title)
  const details = note ?? [formatLabel(media.format), media.startDate?.year].filter(Boolean).join(', ')

  return (
    <Link viewTransition to={mediaPath(media)} tabIndex={tabIndex} className="plate-host group block rounded-sm">
      <Plate entry={libraryEntry} type={media.type}>
        {media.coverImage?.large ? (
          <img
            src={media.coverImage.large}
            alt=""
            width="230"
            height="345"
            loading={eager ? 'eager' : 'lazy'}
            fetchPriority={eager ? 'high' : 'auto'}
            className="h-full w-full object-cover"
          />
        ) : (
          <span className="flex h-full items-center justify-center p-2 text-center text-sm text-muted">Sin portada</span>
        )}
      </Plate>
      <h3 className="mt-2 line-clamp-2 font-bold leading-snug">
        <span className="title-underline">{title}</span>
      </h3>
      {details && <p className={`text-sm ${onBelt ? 'text-counter' : 'text-muted'}`}>{details}</p>}
    </Link>
  )
}

/** The empty plates turn while the titles are on their way. */
export function MediaCardSkeleton() {
  return (
    <div className="plate-turning">
      <Plate>
        <div className="h-full" />
      </Plate>
      <div className="mt-2 h-16" />
    </div>
  )
}
