import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest'
import { clearCache } from './anilist.js'
import { buildSearchVariables, fetchSearchPages, parseSearchParams, peekSearchPages, withKnownGenre } from './search.js'

const params = (query) => new URLSearchParams(query)
const CURRENT_YEAR = new Date().getFullYear()

describe('parseSearchParams', () => {
  test('defaults', () => {
    expect(parseSearchParams(params(''))).toEqual({
      q: '',
      type: 'ANIME',
      genre: null,
      format: null,
      year: null,
      page: 1,
    })
  })

  test('sanitizes junk', () => {
    const filters = parseSearchParams(params('?type=movie&page=abc&year=1800'))

    expect(filters.type).toBe('ANIME')
    expect(filters.page).toBe(1)
    expect(filters.year).toBeNull()
  })

  test('rejects negative, zero and fractional pages', () => {
    expect(parseSearchParams(params('?page=-2')).page).toBe(1)
    expect(parseSearchParams(params('?page=0')).page).toBe(1)
    expect(parseSearchParams(params('?page=2.5')).page).toBe(1)
  })

  test('caps the page so a shared link cannot fire a burst of requests', () => {
    expect(parseSearchParams(params('?page=40')).page).toBe(10)
    expect(parseSearchParams(params('?page=10')).page).toBe(10)
  })

  test('accepts valid values', () => {
    expect(parseSearchParams(params('?q=frieren&type=MANGA&genre=Drama&format=NOVEL&year=2020&page=3'))).toEqual({
      q: 'frieren',
      type: 'MANGA',
      genre: 'Drama',
      format: 'NOVEL',
      year: 2020,
      page: 3,
    })
  })

  test('year range is 1940..current year + 1', () => {
    expect(parseSearchParams(params('?year=1940')).year).toBe(1940)
    expect(parseSearchParams(params('?year=1939')).year).toBeNull()
    expect(parseSearchParams(params(`?year=${CURRENT_YEAR + 1}`)).year).toBe(CURRENT_YEAR + 1)
    expect(parseSearchParams(params(`?year=${CURRENT_YEAR + 2}`)).year).toBeNull()
  })

  test('format not valid for type → null', () => {
    expect(parseSearchParams(params('?type=MANGA&format=TV')).format).toBeNull()
  })

  test('excluded genres are dropped', () => {
    expect(parseSearchParams(params('?genre=Ecchi')).genre).toBeNull()
    expect(parseSearchParams(params('?genre=Hentai')).genre).toBeNull()
  })
})

describe('withKnownGenre', () => {
  const filters = { q: '', type: 'ANIME', genre: 'Foo', format: null, year: null, page: 1 }

  test('drops a genre that is not in the loaded list', () => {
    expect(withKnownGenre(filters, ['Action', 'Drama']).genre).toBeNull()
  })

  test('keeps a known genre, and any genre while the list is not loaded yet', () => {
    expect(withKnownGenre({ ...filters, genre: 'Drama' }, ['Action', 'Drama']).genre).toBe('Drama')
    expect(withKnownGenre(filters, []).genre).toBe('Foo')
  })

  test('returns the same object when nothing changes', () => {
    const known = { ...filters, genre: 'Drama' }

    expect(withKnownGenre(known, ['Drama'])).toBe(known)
  })
})

describe('buildSearchVariables', () => {
  const base = { q: '', type: 'ANIME', genre: null, format: null, year: null }

  test('with query', () => {
    const variables = buildSearchVariables({ ...base, q: 'frieren' }, 1)

    expect(variables.search).toBe('frieren')
    expect(variables.sort).toEqual(['SEARCH_MATCH'])
  })

  test('under 2 chars → trending', () => {
    const variables = buildSearchVariables({ ...base, q: 'f' }, 1)

    expect(variables).not.toHaveProperty('search')
    expect(variables.sort).toEqual(['TRENDING_DESC'])
  })

  test('year → fuzzy date range', () => {
    const variables = buildSearchVariables({ ...base, year: 2020 }, 1)

    expect(variables.startDate_greater).toBe(20200000)
    expect(variables.startDate_lesser).toBe(20210000)
  })

  test('always excludes adult', () => {
    const variables = buildSearchVariables(base, 2)

    expect(variables.isAdult).toBe(false)
    expect(variables.genre_not_in).toEqual(['Ecchi'])
    expect(variables.perPage).toBe(24)
    expect(variables.page).toBe(2)
    expect(variables.type).toBe('ANIME')
  })

  test('omits unset filters', () => {
    const variables = buildSearchVariables(base, 1)

    expect(variables).not.toHaveProperty('genre')
    expect(variables).not.toHaveProperty('format')
    expect(variables).not.toHaveProperty('startDate_greater')
  })
})

describe('fetchSearchPages', () => {
  const media = (id, extra = {}) => ({ id, type: 'ANIME', genres: ['Action'], isAdult: false, ...extra })
  const page = (items, hasNextPage) =>
    new Response(JSON.stringify({ data: { Page: { pageInfo: { hasNextPage }, media: items } } }), {
      headers: { 'content-type': 'application/json' },
    })

  let fetchMock

  beforeEach(() => {
    fetchMock = vi.fn()
    vi.stubGlobal('fetch', fetchMock)
    clearCache()
  })

  afterEach(() => {
    vi.unstubAllGlobals()
  })

  test('merges, filters and dedupes', async () => {
    fetchMock
      .mockResolvedValueOnce(page([media(1), media(2)], true))
      .mockResolvedValueOnce(page([media(2), media(3, { genres: ['Ecchi'] }), media(4)], false))

    const result = await fetchSearchPages({ q: '', type: 'ANIME', genre: null, format: null, year: null }, 2)

    expect(result.items.map((item) => item.id)).toEqual([1, 2, 4])
    expect(result.hasNextPage).toBe(false)
    const requestedPages = fetchMock.mock.calls.map(([, init]) => JSON.parse(init.body).variables.page)
    expect(requestedPages).toEqual([1, 2])
  })

  test('peekSearchPages returns the merged result only when every page is cached', async () => {
    const filters = { q: '', type: 'ANIME', genre: null, format: null, year: null }
    fetchMock
      .mockResolvedValueOnce(page([media(1), media(2)], true))
      .mockResolvedValueOnce(page([media(3)], true))

    expect(peekSearchPages(filters, 1)).toBeNull()
    await fetchSearchPages(filters, 2)

    expect(peekSearchPages(filters, 2)).toEqual({ items: [media(1), media(2), media(3)], hasNextPage: true })
    expect(peekSearchPages(filters, 3)).toBeNull()
  })
})
