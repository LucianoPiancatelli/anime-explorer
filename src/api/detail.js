import { isAllowedMedia } from '../lib/media.js'
import { AniListError, cachedRequest, peekCache } from './anilist.js'
import { DETAIL_QUERY } from './queries.js'

const notAvailable = () => new AniListError('not-found', 'Not available', { status: 404 })

/** A title the demo does not show (adult, Ecchi) looks exactly like one that does not exist. */
export async function fetchDetail(id, options) {
  const data = await cachedRequest(DETAIL_QUERY, { id }, options)
  if (!isAllowedMedia(data.Media)) throw notAvailable()
  return data.Media
}

/** Cached detail for a synchronous first paint; null when missing or not allowed. */
export function peekDetail(id) {
  const media = peekCache(DETAIL_QUERY, { id })?.Media
  return isAllowedMedia(media) ? media : null
}
