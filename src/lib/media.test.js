import { describe, expect, test } from 'vitest'
import {
  displayTitle,
  genreLabel,
  getAuthors,
  isAllowedMedia,
  mediaPath,
  parseMediaId,
  relationLabel,
  stripTags,
} from './media.js'

describe('displayTitle', () => {
  test('prefers english, then romaji, then empty', () => {
    expect(displayTitle({ english: 'Frieren', romaji: 'Sousou no Frieren' })).toBe('Frieren')
    expect(displayTitle({ english: null, romaji: 'Sousou no Frieren' })).toBe('Sousou no Frieren')
    expect(displayTitle({ english: null, romaji: null })).toBe('')
    expect(displayTitle(null)).toBe('')
  })
})

describe('genreLabel', () => {
  test('translates known genres and keeps the rest as they come', () => {
    expect(genreLabel('Slice of Life')).toBe('Vida cotidiana')
    expect(genreLabel('Drama')).toBe('Drama')
    expect(genreLabel('New Genre')).toBe('New Genre')
  })
})

describe('stripTags', () => {
  test('removes tags, turns <br> into newlines, decodes entities', () => {
    const raw = '<i>Frieren</i> &amp; Himmel<br><br>“Hi” &quot;quoted&quot; it&#039;s &lt;ok&gt;<br />end'

    expect(stripTags(raw)).toBe('Frieren & Himmel\n\n“Hi” "quoted" it\'s <ok>\nend')
  })

  test('stripTags(null) → ""', () => {
    expect(stripTags(null)).toBe('')
    expect(stripTags(undefined)).toBe('')
  })

  test('does not turn escaped markup into tags', () => {
    expect(stripTags('&lt;script&gt;alert(1)&lt;/script&gt;')).toBe('<script>alert(1)</script>')
  })
})

describe('getAuthors', () => {
  const staff = (...edges) => ({ edges: edges.map(([role, name]) => ({ role, node: { name: { full: name } } })) })

  test('manga → Story & Art / Story / Original Creator staff, deduped', () => {
    const manga = {
      type: 'MANGA',
      staff: staff(
        ['Story', 'Kanehito Yamada'],
        ['Art', 'Tsukasa Abe'],
        ['Story & Art', 'Someone Else'],
        ['Original Creator', 'Kanehito Yamada'],
        ['Story (ch 1-10)', 'Guest Writer'],
      ),
    }

    expect(getAuthors(manga)).toEqual(['Kanehito Yamada', 'Someone Else', 'Guest Writer'])
  })

  test('anime → main studio first, then Original Creator', () => {
    const anime = {
      type: 'ANIME',
      studios: { nodes: [{ name: 'Madhouse' }] },
      staff: staff(['Director', 'Keiichirou Saitou'], ['Original Creator', 'Kanehito Yamada']),
    }

    expect(getAuthors(anime)).toEqual(['Madhouse', 'Kanehito Yamada'])
  })

  test('anime → "Original Story" also counts as author', () => {
    const anime = {
      type: 'ANIME',
      studios: { nodes: [{ name: 'MADHOUSE' }] },
      staff: staff(['Original Story', 'Kanehito Yamada'], ['Original Character Design', 'Tsukasa Abe']),
    }

    expect(getAuthors(anime)).toEqual(['MADHOUSE', 'Kanehito Yamada'])
  })

  test('without staff or studios → []', () => {
    expect(getAuthors({ type: 'ANIME' })).toEqual([])
    expect(getAuthors({ type: 'MANGA', staff: { edges: [] } })).toEqual([])
  })
})

describe('relationLabel', () => {
  test('maps SEQUEL → "Secuela", unknown → "Relacionado"', () => {
    expect(relationLabel('SEQUEL')).toBe('Secuela')
    expect(relationLabel('ADAPTATION')).toBe('Adaptación')
    expect(relationLabel('SOMETHING_NEW')).toBe('Relacionado')
  })
})

describe('isAllowedMedia', () => {
  test('false for isAdult or Ecchi genre, true otherwise, true when genres missing', () => {
    expect(isAllowedMedia({ isAdult: true, genres: ['Drama'] })).toBe(false)
    expect(isAllowedMedia({ isAdult: false, genres: ['Comedy', 'Ecchi'] })).toBe(false)
    expect(isAllowedMedia({ isAdult: false, genres: ['Drama'] })).toBe(true)
    expect(isAllowedMedia({ isAdult: false })).toBe(true)
    expect(isAllowedMedia(null)).toBe(false)
  })
})

describe('parseMediaId', () => {
  test('accepts positive integers up to the GraphQL Int limit', () => {
    expect(parseMediaId('21')).toBe(21)
    expect(parseMediaId('2147483647')).toBe(2147483647)
  })

  test('rejects anything else', () => {
    for (const raw of ['0', '-1', '021', 'abc', '2.5', '', undefined, '2147483648', '99999999999']) {
      expect(parseMediaId(raw)).toBeNull()
    }
  })
})

describe('mediaPath', () => {
  test('builds /anime/:id and /manga/:id', () => {
    expect(mediaPath({ id: 21, type: 'ANIME' })).toBe('/anime/21')
    expect(mediaPath({ id: 30013, type: 'MANGA' })).toBe('/manga/30013')
  })
})
