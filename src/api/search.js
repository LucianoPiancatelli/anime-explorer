import { EXCLUDED_GENRES, FORMATS_BY_TYPE, MEDIA_TYPES, isAllowedMedia } from '../lib/media.js'
import { cachedRequest } from './anilist.js'
import { SEARCH_QUERY } from './queries.js'

export const MIN_QUERY_LENGTH = 2
export const PER_PAGE = 24
const MIN_YEAR = 1940

function parsePositiveInt(value) {
  return /^\d+$/.test(value ?? '') ? Number(value) : null
}

/**
 * The URL is the source of truth for the search. Anything a person can type
 * into the address bar falls back to a safe default instead of breaking the query.
 */
export function parseSearchParams(params) {
  const type = MEDIA_TYPES.includes(params.get('type')) ? params.get('type') : 'ANIME'

  const format = params.get('format')
  const validFormat = FORMATS_BY_TYPE[type].some((option) => option.value === format) ? format : null

  const genre = params.get('genre')?.trim() || null
  const validGenre = genre && !EXCLUDED_GENRES.includes(genre) ? genre : null

  const year = parsePositiveInt(params.get('year'))
  const maxYear = new Date().getFullYear() + 1
  const validYear = year && year >= MIN_YEAR && year <= maxYear ? year : null

  const page = parsePositiveInt(params.get('page'))

  return {
    q: params.get('q')?.trim() ?? '',
    type,
    genre: validGenre,
    format: validFormat,
    year: validYear,
    page: page && page >= 1 ? page : 1,
  }
}

export function buildSearchVariables(filters, page) {
  const hasQuery = filters.q.length >= MIN_QUERY_LENGTH
  const variables = {
    page,
    perPage: PER_PAGE,
    type: filters.type,
    sort: hasQuery ? ['SEARCH_MATCH'] : ['TRENDING_DESC'],
    isAdult: false,
    genre_not_in: ['Ecchi'],
  }

  if (hasQuery) variables.search = filters.q
  if (filters.genre) variables.genre = filters.genre
  if (filters.format) variables.format = filters.format
  if (filters.year) {
    // FuzzyDateInt is YYYYMMDD: "greater than 2020-00-00 and lesser than 2021-00-00" is the year 2020.
    variables.startDate_greater = filters.year * 10000
    variables.startDate_lesser = (filters.year + 1) * 10000
  }

  return variables
}

/**
 * Loads pages 1..pageCount one after the other. Coming Back from a detail
 * page rebuilds the same list from the cache without new requests.
 */
export async function fetchSearchPages(filters, pageCount, options) {
  const seen = new Set()
  const items = []
  let hasNextPage = false

  for (let page = 1; page <= pageCount; page += 1) {
    const data = await cachedRequest(SEARCH_QUERY, buildSearchVariables(filters, page), options)
    hasNextPage = data.Page.pageInfo.hasNextPage

    for (const media of data.Page.media) {
      // Trending order can shift between pages, so the same title may come twice.
      if (seen.has(media.id) || !isAllowedMedia(media)) continue
      seen.add(media.id)
      items.push(media)
    }

    if (!hasNextPage) break
  }

  return { items, hasNextPage }
}
