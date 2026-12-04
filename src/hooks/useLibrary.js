import { useCallback, useSyncExternalStore } from 'react'
import { LIBRARY_KEY, parseLibrary, removeEntry, toSnapshot, upsertEntry } from '../lib/library.js'

// One shared store for the whole app: the cards, the detail page and Mi lista
// always see the same library, and other tabs are kept in sync via the storage event.
let library = null
const listeners = new Set()

function readStorage() {
  try {
    return parseLibrary(window.localStorage.getItem(LIBRARY_KEY))
  } catch {
    // localStorage can be unavailable (blocked cookies, some private modes).
    return {}
  }
}

function getSnapshot() {
  if (library === null) library = readStorage()
  return library
}

function notify() {
  listeners.forEach((listener) => listener())
}

function commit(next) {
  library = next
  try {
    window.localStorage.setItem(LIBRARY_KEY, JSON.stringify(next))
  } catch (error) {
    // Full or blocked storage: keep working in memory for this visit.
    console.warn('Could not save the library to localStorage', error)
  }
  notify()
}

function onStorage(event) {
  if (event.key !== LIBRARY_KEY) return
  library = parseLibrary(event.newValue)
  notify()
}

function subscribe(listener) {
  listeners.add(listener)
  if (listeners.size === 1) window.addEventListener('storage', onStorage)
  return () => {
    listeners.delete(listener)
    if (listeners.size === 0) window.removeEventListener('storage', onStorage)
  }
}

export function useLibrary() {
  const current = useSyncExternalStore(subscribe, getSnapshot)

  const getEntry = useCallback((id) => current[id] ?? null, [current])

  const saveEntry = useCallback((media, { status, score }) => {
    commit(upsertEntry(getSnapshot(), toSnapshot(media), { status, score }, Date.now()))
  }, [])

  const deleteEntry = useCallback((id) => {
    commit(removeEntry(getSnapshot(), id))
  }, [])

  return { library: current, getEntry, saveEntry, deleteEntry }
}
