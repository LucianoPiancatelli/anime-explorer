const ANILIST_URL = 'https://graphql.anilist.co'

/**
 * One error type for every way a request can fail, so the UI picks its
 * message from `kind` instead of parsing status codes in each component.
 */
export class AniListError extends Error {
  constructor(kind, message, { status = null, retryAfter = null } = {}) {
    super(message)
    this.name = 'AniListError'
    this.kind = kind // 'rate-limit' | 'not-found' | 'graphql' | 'http' | 'network'
    this.status = status
    this.retryAfter = retryAfter
  }
}

function parseRetryAfter(response) {
  const seconds = Number.parseInt(response.headers.get('retry-after') ?? '', 10)
  if (!Number.isNaN(seconds)) return seconds

  // AniList's CORS setup hides Retry-After but exposes X-RateLimit-Reset (a Unix timestamp).
  const resetAt = Number.parseInt(response.headers.get('x-ratelimit-reset') ?? '', 10)
  if (Number.isNaN(resetAt)) return null
  return Math.max(1, Math.ceil(resetAt - Date.now() / 1000))
}

async function readJson(response) {
  if (!response.headers.get('content-type')?.includes('application/json')) return null
  try {
    return await response.json()
  } catch (error) {
    // The request can be aborted while the body is still arriving.
    if (error.name === 'AbortError') throw error
    return null
  }
}

export async function anilistRequest(query, variables, { signal } = {}) {
  let response
  try {
    response = await fetch(ANILIST_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify({ query, variables }),
      signal,
    })
  } catch (error) {
    // Aborts are expected (a newer search replaced this one): let callers ignore them.
    if (error.name === 'AbortError') throw error
    throw new AniListError('network', 'Network error', { status: null })
  }

  if (response.status === 429) {
    throw new AniListError('rate-limit', 'Too many requests', {
      status: 429,
      retryAfter: parseRetryAfter(response),
    })
  }

  const body = await readJson(response)
  const firstError = body?.errors?.[0]

  if (firstError) {
    const kind = firstError.status === 404 || response.status === 404 ? 'not-found' : 'graphql'
    throw new AniListError(kind, firstError.message ?? 'GraphQL error', { status: response.status })
  }

  if (!response.ok || !body) {
    throw new AniListError('http', `HTTP ${response.status}`, { status: response.status })
  }

  return body.data
}

// Module-level so it survives route changes: going Back rebuilds pages without new requests.
const cache = new Map()

const cacheKey = (query, variables) => query + JSON.stringify(variables)

/** Synchronous read, so a screen can render cached results in its first paint (scroll restoration needs that). */
export function peekCache(query, variables) {
  return cache.get(cacheKey(query, variables))
}

export async function cachedRequest(query, variables, options) {
  const key = cacheKey(query, variables)
  if (cache.has(key)) return cache.get(key)

  const data = await anilistRequest(query, variables, options)
  // Only successful responses are stored, so a 429 or a network error can be retried.
  cache.set(key, data)
  return data
}

export function clearCache() {
  cache.clear()
}
