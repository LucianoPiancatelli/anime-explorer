import { describe, expect, test } from 'vitest'
import {
  countByTab,
  filterEntries,
  parseLibrary,
  parseListParams,
  removeEntry,
  statusLabel,
  toSnapshot,
  upsertEntry,
} from './library.js'

const frieren = { id: 154587, type: 'ANIME', title: 'Frieren', coverUrl: 'https://img/frieren.jpg', format: 'TV' }
const berserk = { id: 30002, type: 'MANGA', title: 'Berserk', coverUrl: 'https://img/berserk.jpg', format: 'MANGA' }
const onePiece = { id: 21, type: 'ANIME', title: 'ONE PIECE', coverUrl: 'https://img/op.jpg', format: 'TV' }

describe('toSnapshot', () => {
  test('keeps only what Mi lista needs to render without the API', () => {
    const media = {
      id: 21,
      type: 'ANIME',
      format: 'TV',
      title: { english: null, romaji: 'ONE PIECE' },
      coverImage: { large: 'https://img/op.jpg', extraLarge: 'https://img/op-xl.jpg' },
      genres: ['Action'],
    }

    expect(toSnapshot(media)).toEqual(onePiece)
  })

  test('a stored entry gives back the same snapshot (Mi lista saves from entries)', () => {
    const stored = { ...onePiece, status: 'DROPPED', score: 6, updatedAt: 5 }

    expect(toSnapshot(stored)).toEqual(onePiece)
  })
})

describe('upsertEntry', () => {
  test('adds a new entry with snapshot, status, score and updatedAt', () => {
    const library = upsertEntry({}, frieren, { status: 'COMPLETED', score: 10 }, 1000)

    expect(library).toEqual({ 154587: { ...frieren, status: 'COMPLETED', score: 10, updatedAt: 1000 } })
  })

  test('updates status/score and bumps updatedAt, keeps snapshot', () => {
    const before = upsertEntry({}, frieren, { status: 'CURRENT', score: null }, 1000)
    const after = upsertEntry(before, { ...frieren, title: 'Changed' }, { status: 'COMPLETED', score: 9 }, 2000)

    expect(after[154587]).toEqual({ ...frieren, status: 'COMPLETED', score: 9, updatedAt: 2000 })
  })

  test('does not mutate the input library', () => {
    const before = Object.freeze({})

    const after = upsertEntry(before, frieren, { status: 'PLANNING', score: null }, 1000)

    expect(before).toEqual({})
    expect(after).not.toBe(before)
  })

  test('rejects unknown status', () => {
    expect(() => upsertEntry({}, frieren, { status: 'WATCHING', score: null }, 1000)).toThrow(RangeError)
  })

  test('rejects score 0, 11, 7.5 and "8"; accepts null and 1..10', () => {
    for (const score of [0, 11, 7.5, '8']) {
      expect(() => upsertEntry({}, frieren, { status: 'COMPLETED', score }, 1000)).toThrow(RangeError)
    }
    for (const score of [null, 1, 10]) {
      expect(upsertEntry({}, frieren, { status: 'COMPLETED', score }, 1000)[154587].score).toBe(score)
    }
  })
})

describe('removeEntry', () => {
  test('removes by id and ignores missing ids', () => {
    const library = upsertEntry({}, frieren, { status: 'PLANNING', score: null }, 1000)

    expect(removeEntry(library, 154587)).toEqual({})
    expect(removeEntry(library, 999)).toEqual(library)
  })
})

describe('filterEntries', () => {
  let library = {}
  library = upsertEntry(library, frieren, { status: 'COMPLETED', score: 10 }, 1000)
  library = upsertEntry(library, berserk, { status: 'CURRENT', score: 9 }, 3000)
  library = upsertEntry(library, onePiece, { status: 'DROPPED', score: 6 }, 2000)

  test('by status and type, newest first', () => {
    expect(filterEntries(library, { tab: 'ALL', type: 'ALL' }).map((entry) => entry.id)).toEqual([30002, 21, 154587])
    expect(filterEntries(library, { tab: 'COMPLETED', type: 'ALL' }).map((entry) => entry.id)).toEqual([154587])
    expect(filterEntries(library, { tab: 'ALL', type: 'ANIME' }).map((entry) => entry.id)).toEqual([21, 154587])
    expect(filterEntries(library, { tab: 'CURRENT', type: 'ANIME' })).toEqual([])
  })

  test('LIKED returns score >= 8 regardless of status', () => {
    expect(filterEntries(library, { tab: 'LIKED', type: 'ALL' }).map((entry) => entry.id)).toEqual([30002, 154587])
  })
})

describe('countByTab', () => {
  test('counts every tab for the chosen type', () => {
    let library = {}
    library = upsertEntry(library, frieren, { status: 'COMPLETED', score: 10 }, 1000)
    library = upsertEntry(library, berserk, { status: 'CURRENT', score: 9 }, 3000)
    library = upsertEntry(library, onePiece, { status: 'DROPPED', score: null }, 2000)

    expect(countByTab(library, 'ALL')).toEqual({ ALL: 3, PLANNING: 0, CURRENT: 1, COMPLETED: 1, DROPPED: 1, LIKED: 2 })
    expect(countByTab(library, 'ANIME')).toEqual({ ALL: 2, PLANNING: 0, CURRENT: 0, COMPLETED: 1, DROPPED: 1, LIKED: 1 })
  })
})

describe('parseListParams', () => {
  test('defaults and junk → ALL', () => {
    expect(parseListParams(new URLSearchParams(''))).toEqual({ tab: 'ALL', type: 'ALL' })
    expect(parseListParams(new URLSearchParams('?tab=WATCHING&type=GAME'))).toEqual({ tab: 'ALL', type: 'ALL' })
  })

  test('accepts valid tabs and types', () => {
    expect(parseListParams(new URLSearchParams('?tab=LIKED&type=MANGA'))).toEqual({ tab: 'LIKED', type: 'MANGA' })
    expect(parseListParams(new URLSearchParams('?tab=PLANNING&type=ANIME'))).toEqual({ tab: 'PLANNING', type: 'ANIME' })
  })
})

describe('statusLabel', () => {
  test('CURRENT → Viendo / Leyendo / Viendo/Leyendo', () => {
    expect(statusLabel('CURRENT', 'ANIME')).toBe('Viendo')
    expect(statusLabel('CURRENT', 'MANGA')).toBe('Leyendo')
    expect(statusLabel('CURRENT', 'ALL')).toBe('Viendo/Leyendo')
    expect(statusLabel('PLANNING', 'ANIME')).toBe('Planeado')
    expect(statusLabel('COMPLETED', 'MANGA')).toBe('Completado')
    expect(statusLabel('DROPPED', 'ALL')).toBe('Dropeado')
  })
})

describe('parseLibrary', () => {
  test('null and invalid JSON → {}', () => {
    expect(parseLibrary(null)).toEqual({})
    expect(parseLibrary('{')).toEqual({})
  })

  test('non-object JSON (array, number) → {}', () => {
    expect(parseLibrary('[]')).toEqual({})
    expect(parseLibrary('42')).toEqual({})
    expect(parseLibrary('null')).toEqual({})
  })

  test('drops entries with bad shape, keeps valid ones', () => {
    const valid = { ...frieren, status: 'COMPLETED', score: 10, updatedAt: 1000 }
    const raw = JSON.stringify({
      154587: valid,
      1: { ...valid, id: 1, status: 'WATCHING' },
      2: { ...valid, id: 2, score: 42 },
      3: { ...valid, id: 3, type: 'GAME' },
      4: 'not an entry',
      5: { ...valid, id: 6 },
    })

    expect(parseLibrary(raw)).toEqual({ 154587: valid })
  })
})
