import { useEffect, useState } from 'react'
import { cachedRequest, peekCache } from '../api/anilist.js'
import { GENRES_QUERY } from '../api/queries.js'
import { EXCLUDED_GENRES } from '../lib/media.js'

const allowed = (data) => (data?.GenreCollection ?? []).filter((genre) => !EXCLUDED_GENRES.includes(genre))

/** AniList's genre list without the excluded ones; [] while loading or if it fails. */
export function useGenres() {
  const [genres, setGenres] = useState(() => allowed(peekCache(GENRES_QUERY, {})))

  useEffect(() => {
    if (genres.length > 0) return undefined
    const controller = new AbortController()
    cachedRequest(GENRES_QUERY, {}, { signal: controller.signal })
      .then((data) => setGenres(allowed(data)))
      .catch(() => {}) // Without genres the select stays disabled on "Todos".
    return () => controller.abort()
  }, [genres.length])

  return genres
}
