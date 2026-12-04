import { Link } from 'react-router'
import { statusLabel } from '../lib/library.js'
import { displayTitle, formatLabel, mediaPath } from '../lib/media.js'

export default function MediaCard({ media, libraryEntry, eager = false }) {
  const title = displayTitle(media.title)
  const details = [media.startDate?.year, formatLabel(media.format)].filter(Boolean).join(' · ')

  return (
    <Link to={mediaPath(media)} className="group block rounded-lg focus-visible:outline-offset-4">
      <div className="relative aspect-[2/3] overflow-hidden rounded-lg bg-surface-2">
        {media.coverImage?.large ? (
          <img
            src={media.coverImage.large}
            alt={title}
            width="230"
            height="345"
            loading={eager ? 'eager' : 'lazy'}
            className="h-full w-full object-cover transition-transform group-hover:scale-105"
          />
        ) : (
          <span className="flex h-full items-center justify-center p-2 text-center text-sm text-muted">Sin portada</span>
        )}
        {libraryEntry && (
          <span className="absolute left-2 top-2 rounded-md bg-accent px-2 py-1 text-xs font-semibold text-accent-ink">
            {statusLabel(libraryEntry.status, media.type)}
          </span>
        )}
      </div>
      <h3 className="mt-2 line-clamp-2 font-medium text-text group-hover:underline">{title}</h3>
      {details && <p className="text-sm text-muted">{details}</p>}
    </Link>
  )
}
