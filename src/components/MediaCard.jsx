import { Link } from 'react-router'
import { displayTitle, formatLabel, mediaPath } from '../lib/media.js'
import Plate from './Plate.jsx'

/** A cover standing on its plate. `note` replaces the format and year (relations use it). */
export default function MediaCard({ media, libraryEntry, eager = false, onBelt = false, note }) {
  const title = displayTitle(media.title)
  const details = note ?? [formatLabel(media.format), media.startDate?.year].filter(Boolean).join(', ')

  return (
    <Link to={mediaPath(media)} className="group block rounded-sm">
      <div className="mx-[8%] aspect-[2/3] bg-paper">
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
      </div>
      <Plate entry={libraryEntry} type={media.type} />
      <h3 className="mt-2 line-clamp-2 font-bold leading-snug group-hover:underline">{title}</h3>
      {details && <p className={`text-sm ${onBelt ? 'text-counter' : 'text-muted'}`}>{details}</p>}
    </Link>
  )
}

export function MediaCardSkeleton() {
  return (
    <div>
      <div className="mx-[8%] aspect-[2/3] animate-pulse bg-paper/60" />
      <Plate />
      <div className="mt-2 h-16" />
    </div>
  )
}
