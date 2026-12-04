import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest'
import { AniListError, anilistRequest, cachedRequest, clearCache, peekCache } from './anilist.js'

const QUERY = 'query { Page { media { id } } }'

function jsonResponse(body, { status = 200, headers = {} } = {}) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json', ...headers },
  })
}

let fetchMock

beforeEach(() => {
  fetchMock = vi.fn()
  vi.stubGlobal('fetch', fetchMock)
  clearCache()
})

afterEach(() => {
  vi.unstubAllGlobals()
})

async function catchError(promise) {
  try {
    await promise
  } catch (error) {
    return error
  }
  throw new Error('expected the promise to reject')
}

describe('anilistRequest', () => {
  test('resolves json.data on 200', async () => {
    fetchMock.mockResolvedValue(jsonResponse({ data: { Page: {} } }))

    expect(await anilistRequest(QUERY, {})).toEqual({ Page: {} })
  })

  test('posts query and variables as JSON to the AniList endpoint', async () => {
    fetchMock.mockResolvedValue(jsonResponse({ data: {} }))

    await anilistRequest(QUERY, { id: 21 })

    const [url, init] = fetchMock.mock.calls[0]
    expect(url).toBe('https://graphql.anilist.co')
    expect(init.method).toBe('POST')
    expect(JSON.parse(init.body)).toEqual({ query: QUERY, variables: { id: 21 } })
  })

  test('429 with Retry-After → rate-limit with seconds', async () => {
    fetchMock.mockResolvedValue(
      jsonResponse({ data: null, errors: [{ status: 429, message: 'Too Many Requests.' }] }, {
        status: 429,
        headers: { 'retry-after': '30' },
      }),
    )

    const error = await catchError(anilistRequest(QUERY, {}))

    expect(error).toBeInstanceOf(AniListError)
    expect(error.kind).toBe('rate-limit')
    expect(error.retryAfter).toBe(30)
    expect(error.status).toBe(429)
  })

  test('429 without Retry-After → retryAfter null', async () => {
    fetchMock.mockResolvedValue(new Response('', { status: 429 }))

    const error = await catchError(anilistRequest(QUERY, {}))

    expect(error.kind).toBe('rate-limit')
    expect(error.retryAfter).toBeNull()
  })

  test('429 without Retry-After but with X-RateLimit-Reset → seconds until the reset', async () => {
    vi.useFakeTimers()
    vi.setSystemTime(new Date('2026-12-04T12:00:00Z'))
    const resetAt = Date.parse('2026-12-04T12:00:42Z') / 1000
    fetchMock.mockResolvedValue(new Response('', { status: 429, headers: { 'x-ratelimit-reset': String(resetAt) } }))

    const error = await catchError(anilistRequest(QUERY, {}))
    vi.useRealTimers()

    expect(error.kind).toBe('rate-limit')
    expect(error.retryAfter).toBe(42)
  })

  test('fetch TypeError → network', async () => {
    fetchMock.mockRejectedValue(new TypeError('Failed to fetch'))

    const error = await catchError(anilistRequest(QUERY, {}))

    expect(error).toBeInstanceOf(AniListError)
    expect(error.kind).toBe('network')
    expect(error.status).toBeNull()
  })

  test('errors[0].status 404 → not-found', async () => {
    fetchMock.mockResolvedValue(
      jsonResponse({ data: { Media: null }, errors: [{ status: 404, message: 'Not Found.' }] }, { status: 404 }),
    )

    const error = await catchError(anilistRequest(QUERY, { id: 999999999 }))

    expect(error.kind).toBe('not-found')
    expect(error.status).toBe(404)
  })

  test('other GraphQL errors → graphql', async () => {
    fetchMock.mockResolvedValue(jsonResponse({ data: null, errors: [{ status: 400, message: 'x' }] }, { status: 400 }))

    const error = await catchError(anilistRequest(QUERY, {}))

    expect(error.kind).toBe('graphql')
    expect(error.message).toBe('x')
  })

  test('500 without JSON body → http', async () => {
    fetchMock.mockResolvedValue(new Response('Internal Server Error', { status: 500 }))

    const error = await catchError(anilistRequest(QUERY, {}))

    expect(error.kind).toBe('http')
    expect(error.status).toBe(500)
  })

  test('AbortError is re-thrown untouched', async () => {
    fetchMock.mockRejectedValue(new DOMException('aborted', 'AbortError'))

    const error = await catchError(anilistRequest(QUERY, {}))

    expect(error).not.toBeInstanceOf(AniListError)
    expect(error.name).toBe('AbortError')
  })

  test('AbortError while reading the body is re-thrown, not turned into an http error', async () => {
    fetchMock.mockResolvedValue({
      status: 200,
      ok: true,
      headers: new Headers({ 'content-type': 'application/json' }),
      json: () => Promise.reject(new DOMException('aborted', 'AbortError')),
    })

    const error = await catchError(anilistRequest(QUERY, {}))

    expect(error).not.toBeInstanceOf(AniListError)
    expect(error.name).toBe('AbortError')
  })

  test('passes the signal to fetch', async () => {
    fetchMock.mockResolvedValue(jsonResponse({ data: {} }))
    const controller = new AbortController()

    await anilistRequest(QUERY, {}, { signal: controller.signal })

    expect(fetchMock.mock.calls[0][1].signal).toBe(controller.signal)
  })
})

describe('cachedRequest', () => {
  test('hits fetch once for equal args', async () => {
    fetchMock.mockImplementation(async () => jsonResponse({ data: { Media: { id: 21 } } }))

    const first = await cachedRequest(QUERY, { id: 21 })
    const second = await cachedRequest(QUERY, { id: 21 })

    expect(fetchMock).toHaveBeenCalledTimes(1)
    expect(second).toEqual(first)
  })

  test('peekCache returns cached data synchronously, undefined when missing', async () => {
    fetchMock.mockImplementation(async () => jsonResponse({ data: { Media: { id: 21 } } }))

    expect(peekCache(QUERY, { id: 21 })).toBeUndefined()
    await cachedRequest(QUERY, { id: 21 })

    expect(peekCache(QUERY, { id: 21 })).toEqual({ Media: { id: 21 } })
  })

  test('does not cache failures', async () => {
    fetchMock
      .mockResolvedValueOnce(new Response('', { status: 429 }))
      .mockResolvedValueOnce(jsonResponse({ data: { Media: { id: 21 } } }))

    await catchError(cachedRequest(QUERY, { id: 21 }))
    const data = await cachedRequest(QUERY, { id: 21 })

    expect(fetchMock).toHaveBeenCalledTimes(2)
    expect(data).toEqual({ Media: { id: 21 } })
  })
})
