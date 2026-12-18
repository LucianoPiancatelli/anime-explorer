import { useEffect, useRef, useState } from 'react'

/** A thumbnail that becomes the player on click: the YouTube player weighs too much to load it always. */
export default function Trailer({ trailer, title }) {
  const [isPlaying, setIsPlaying] = useState(false)
  const playerRef = useRef(null)

  // The button disappears when the player takes its place: keep the focus there.
  useEffect(() => {
    if (isPlaying) playerRef.current?.focus()
  }, [isPlaying])

  return (
    <section aria-labelledby="trailer-heading" className="max-w-prose">
      <h2 id="trailer-heading" className="mb-3 text-xl font-bold">
        Tráiler
      </h2>
      {isPlaying ? (
        <div className="trailer-frame">
          <iframe
            ref={playerRef}
            src={trailer.embedUrl}
            title={`Tráiler de ${title}`}
            allow="autoplay; encrypted-media; fullscreen; picture-in-picture"
            allowFullScreen
            // YouTube refuses to play (error 153) when it cannot see which site embeds it.
            referrerPolicy="strict-origin-when-cross-origin"
          />
        </div>
      ) : (
        <button
          type="button"
          onClick={() => setIsPlaying(true)}
          aria-label={`Reproducir el tráiler de ${title}`}
          className="trailer-frame"
        >
          {trailer.thumbnail && <img src={trailer.thumbnail} alt="" width="480" height="360" loading="lazy" />}
          <span className="trailer-play">
            <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" className="ml-1 w-7">
              <path d="M6 3.5v17a1 1 0 0 0 1.5.86l14-8.5a1 1 0 0 0 0-1.72l-14-8.5A1 1 0 0 0 6 3.5Z" />
            </svg>
          </span>
        </button>
      )}
      <a href={trailer.watchUrl} target="_blank" rel="noreferrer" className="mt-3 inline-block font-bold underline">
        Ver en YouTube
        <span className="sr-only"> (se abre en otra pestaña)</span>
      </a>
    </section>
  )
}
