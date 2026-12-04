import { MEDIA_TYPES, displayTitle } from './media.js'

// Versioned key: if the entry shape changes, a v2 can migrate from v1 instead of crashing on it.
export const LIBRARY_KEY = 'anime-explorer:library:v1'
export const STATUSES = ['PLANNING', 'CURRENT', 'COMPLETED', 'DROPPED']
// "Me gustaron" is derived from the score instead of stored, so it can never contradict it.
export const LIKED_MIN_SCORE = 8

const STATUS_LABELS = {
  PLANNING: 'Planeado',
  COMPLETED: 'Completado',
  DROPPED: 'Dropeado',
}
const CURRENT_LABELS = { ANIME: 'Viendo', MANGA: 'Leyendo', ALL: 'Viendo/Leyendo' }

export function statusLabel(status, type) {
  return status === 'CURRENT' ? CURRENT_LABELS[type] : STATUS_LABELS[status]
}

const isValidScore = (score) => score === null || (Number.isInteger(score) && score >= 1 && score <= 10)

/**
 * The minimum Mi lista needs to render without calling the API.
 * Accepts AniList media or an entry already stored (Mi lista saves from those).
 */
export function toSnapshot(media) {
  const isStored = typeof media.title === 'string'
  return {
    id: media.id,
    type: media.type,
    title: isStored ? media.title : displayTitle(media.title),
    coverUrl: (isStored ? media.coverUrl : media.coverImage?.large) ?? null,
    format: media.format ?? null,
  }
}

export function upsertEntry(library, snapshot, { status, score }, now) {
  if (!STATUSES.includes(status)) throw new RangeError(`Unknown status: ${status}`)
  if (!isValidScore(score)) throw new RangeError(`Score must be null or an integer from 1 to 10: ${score}`)

  const current = library[snapshot.id]
  const base = current
    ? { id: current.id, type: current.type, title: current.title, coverUrl: current.coverUrl, format: current.format }
    : snapshot

  return { ...library, [snapshot.id]: { ...base, status, score, updatedAt: now } }
}

export function removeEntry(library, id) {
  if (!(id in library)) return library
  const next = { ...library }
  delete next[id]
  return next
}

export function filterEntries(library, { tab, type }) {
  return Object.values(library)
    .filter((entry) => type === 'ALL' || entry.type === type)
    .filter((entry) => {
      if (tab === 'ALL') return true
      if (tab === 'LIKED') return entry.score !== null && entry.score >= LIKED_MIN_SCORE
      return entry.status === tab
    })
    .sort((a, b) => b.updatedAt - a.updatedAt)
}

export const LIST_TABS = ['ALL', ...STATUSES, 'LIKED']
const LIST_TYPES = ['ALL', ...MEDIA_TYPES]

export function countByTab(library, type) {
  return Object.fromEntries(LIST_TABS.map((tab) => [tab, filterEntries(library, { tab, type }).length]))
}

/** Mi lista keeps its tab and type in the URL; anything unknown falls back to "Todos". */
export function parseListParams(params) {
  const tab = params.get('tab')
  const type = params.get('type')
  return {
    tab: LIST_TABS.includes(tab) ? tab : 'ALL',
    type: LIST_TYPES.includes(type) ? type : 'ALL',
  }
}

function isValidEntry(key, entry) {
  return (
    entry !== null &&
    typeof entry === 'object' &&
    Number.isInteger(entry.id) &&
    String(entry.id) === key &&
    MEDIA_TYPES.includes(entry.type) &&
    typeof entry.title === 'string' &&
    (entry.coverUrl === null || typeof entry.coverUrl === 'string') &&
    (entry.format === null || typeof entry.format === 'string') &&
    STATUSES.includes(entry.status) &&
    isValidScore(entry.score) &&
    Number.isFinite(entry.updatedAt)
  )
}

/** Never throws: whatever is stored (broken JSON, another app's data) becomes a usable library. */
export function parseLibrary(raw) {
  let data
  try {
    data = JSON.parse(raw)
  } catch {
    return {}
  }
  if (data === null || typeof data !== 'object' || Array.isArray(data)) return {}

  return Object.fromEntries(Object.entries(data).filter(([key, entry]) => isValidEntry(key, entry)))
}
