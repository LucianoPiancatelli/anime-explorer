import { LIBRARY_KEY, parseLibrary } from './library.js'

/**
 * The library as one shared store over localStorage, for useSyncExternalStore.
 *
 * Storage and the event target are injected so the store can be tested
 * without a browser. While nobody is subscribed, the store is not hearing
 * `storage` events, so it checks storage itself: another tab may have written,
 * and saving from a stale copy would delete that tab's changes.
 */
export function createLibraryStore({ storage, eventTarget, warn = console.warn }) {
  let library = {}
  let lastRaw // the stored text `library` was parsed from; undefined = never read
  const listeners = new Set()

  function readRaw() {
    try {
      return storage.getItem(LIBRARY_KEY)
    } catch {
      // localStorage can be unavailable (blocked cookies, some private modes).
      return null
    }
  }

  // Re-parses only when the stored text changed, so the snapshot keeps its identity.
  function syncFrom(raw) {
    if (raw === lastRaw) return
    lastRaw = raw
    library = parseLibrary(raw)
  }

  function notify() {
    listeners.forEach((listener) => listener())
  }

  function onStorage(event) {
    if (event.key !== LIBRARY_KEY) return
    syncFrom(event.newValue)
    notify()
  }

  function getSnapshot() {
    if (listeners.size === 0) syncFrom(readRaw())
    return library
  }

  function subscribe(listener) {
    if (listeners.size === 0) {
      syncFrom(readRaw())
      eventTarget.addEventListener('storage', onStorage)
    }
    listeners.add(listener)
    return () => {
      listeners.delete(listener)
      if (listeners.size === 0) eventTarget.removeEventListener('storage', onStorage)
    }
  }

  function commit(next) {
    library = next
    try {
      const raw = JSON.stringify(next)
      storage.setItem(LIBRARY_KEY, raw)
      lastRaw = raw
    } catch (error) {
      // Full or blocked storage: keep working in memory for this visit.
      warn('Could not save the library to localStorage', error)
    }
    notify()
  }

  return { getSnapshot, subscribe, commit }
}
