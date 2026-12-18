// Genres hidden from a public portfolio demo; AniList's isAdult flag alone does not cover Ecchi.
export const EXCLUDED_GENRES = ['Ecchi', 'Hentai']

export const MEDIA_TYPES = ['ANIME', 'MANGA']

export const FORMATS_BY_TYPE = {
  ANIME: [
    { value: 'TV', label: 'Serie' },
    { value: 'TV_SHORT', label: 'Serie corta' },
    { value: 'MOVIE', label: 'Película' },
    { value: 'SPECIAL', label: 'Especial' },
    { value: 'OVA', label: 'OVA' },
    { value: 'ONA', label: 'Serie web' },
    { value: 'MUSIC', label: 'Video musical' },
  ],
  MANGA: [
    { value: 'MANGA', label: 'Manga' },
    { value: 'NOVEL', label: 'Novela ligera' },
    { value: 'ONE_SHOT', label: 'One shot' },
  ],
}

// AniList only serves genres in English. Unknown ones are shown as they come.
const GENRE_LABELS = {
  Action: 'Acción',
  Adventure: 'Aventura',
  Comedy: 'Comedia',
  Fantasy: 'Fantasía',
  Horror: 'Terror',
  'Mahou Shoujo': 'Chicas mágicas',
  Music: 'Música',
  Mystery: 'Misterio',
  Psychological: 'Psicológico',
  'Sci-Fi': 'Ciencia ficción',
  'Slice of Life': 'Vida cotidiana',
  Sports: 'Deportes',
  Supernatural: 'Sobrenatural',
}

const RELATION_LABELS = {
  ADAPTATION: 'Adaptación',
  PREQUEL: 'Precuela',
  SEQUEL: 'Secuela',
  PARENT: 'Historia principal',
  SIDE_STORY: 'Historia paralela',
  SPIN_OFF: 'Spin-off',
  ALTERNATIVE: 'Versión alternativa',
  SUMMARY: 'Resumen',
  COMPILATION: 'Compilación',
  CONTAINS: 'Contiene',
  SOURCE: 'Obra original',
  CHARACTER: 'Comparte personajes',
  OTHER: 'Otro',
}

const MANGA_AUTHOR_ROLES = ['Story & Art', 'Story', 'Original Creator']
const ANIME_AUTHOR_ROLES = ['Original Creator', 'Original Story']

const ENTITIES = { amp: '&', quot: '"', '#039': "'", '#39': "'", lt: '<', gt: '>' }

export function displayTitle(title) {
  return title?.english || title?.romaji || ''
}

export function formatLabel(format) {
  const all = [...FORMATS_BY_TYPE.ANIME, ...FORMATS_BY_TYPE.MANGA]
  return all.find((option) => option.value === format)?.label ?? format ?? ''
}

export function genreLabel(genre) {
  return GENRE_LABELS[genre] ?? genre
}

/** Plain text from AniList's description: tags out first, entities decoded last (in one pass). */
export function stripTags(text) {
  if (!text) return ''
  return text
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<[^>]*>/g, '')
    .replace(/&(amp|quot|#0?39|lt|gt);/g, (_, name) => ENTITIES[name])
    .trim()
}

// "Story (ch 1-10)" counts as Story, but "Storyboard" does not.
const hasRole = (role, roles) => roles.some((wanted) => role === wanted || role?.startsWith(`${wanted} `))

export function getAuthors(media) {
  const roles = media?.type === 'MANGA' ? MANGA_AUTHOR_ROLES : ANIME_AUTHOR_ROLES
  const studios = media?.type === 'ANIME' ? (media.studios?.nodes ?? []).map((studio) => studio.name) : []
  const people = (media?.staff?.edges ?? [])
    .filter((edge) => hasRole(edge.role, roles))
    .map((edge) => edge.node?.name?.full)

  return [...new Set([...studios, ...people].filter(Boolean))]
}

export function relationLabel(relationType) {
  return RELATION_LABELS[relationType] ?? 'Relacionado'
}

/** What the page needs to play a trailer, or null when there is none that can be embedded. */
export function getTrailer(media) {
  const { id, site, thumbnail } = media?.trailer ?? {}
  // The id ends up inside an iframe address: only the characters YouTube uses are accepted.
  if (site !== 'youtube' || !/^[\w-]+$/.test(id ?? '')) return null

  return {
    embedUrl: `https://www.youtube-nocookie.com/embed/${id}?autoplay=1&hl=es`,
    watchUrl: `https://www.youtube.com/watch?v=${id}`,
    thumbnail,
  }
}

export function isAllowedMedia(media) {
  if (!media || media.isAdult) return false
  return !(media.genres ?? []).some((genre) => EXCLUDED_GENRES.includes(genre))
}

// AniList ids are GraphQL Int: anything larger is rejected by the API, so it is a 404 here.
const MAX_GRAPHQL_INT = 2147483647

/** The id from a URL segment, or null when it cannot be an AniList id. */
export function parseMediaId(raw) {
  if (!/^[1-9]\d*$/.test(raw ?? '')) return null
  const id = Number(raw)
  return id <= MAX_GRAPHQL_INT ? id : null
}

export function mediaPath(media) {
  return `/${media.type.toLowerCase()}/${media.id}`
}
