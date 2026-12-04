import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { AniListError, clearCache } from './anilist.js'
import { fetchDetail, peekDetail } from './detail.js'

const respond = (media) =>
  new Response(JSON.stringify({ data: { Media: media } }), { headers: { 'content-type': 'application/json' } })

let fetchMock

beforeEach(() => {
  fetchMock = vi.fn()
  vi.stubGlobal('fetch', fetchMock)
  clearCache()
})

afterEach(() => {
  vi.unstubAllGlobals()
})

test('fetchDetail resolves an allowed media', async () => {
  fetchMock.mockResolvedValue(respond({ id: 21, type: 'ANIME', isAdult: false, genres: ['Action'] }))

  expect(await fetchDetail(21)).toMatchObject({ id: 21 })
  expect(JSON.parse(fetchMock.mock.calls[0][1].body).variables).toEqual({ id: 21 })
})

test('fetchDetail reports adult or Ecchi media as not-found', async () => {
  fetchMock.mockResolvedValue(respond({ id: 5, type: 'ANIME', isAdult: false, genres: ['Ecchi'] }))

  await expect(fetchDetail(5)).rejects.toMatchObject({ kind: 'not-found' })
  await expect(fetchDetail(5)).rejects.toBeInstanceOf(AniListError)
})

test('peekDetail returns cached allowed media, null otherwise', async () => {
  fetchMock.mockResolvedValue(respond({ id: 21, type: 'ANIME', isAdult: false, genres: [] }))

  expect(peekDetail(21)).toBeNull()
  await fetchDetail(21)

  expect(peekDetail(21)).toMatchObject({ id: 21 })
})
