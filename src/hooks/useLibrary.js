import { useCallback, useSyncExternalStore } from 'react'
import { removeEntry, toSnapshot, upsertEntry } from '../lib/library.js'
import { createLibraryStore } from '../lib/libraryStore.js'

// Accessing window.localStorage itself can throw, so every access goes through these wrappers.
const storage = {
  getItem: (key) => window.localStorage.getItem(key),
  setItem: (key, value) => window.localStorage.setItem(key, value),
}

// One store for the whole app: cards, detail and Mi lista always see the same library.
const store = createLibraryStore({ storage, eventTarget: window })

export function useLibrary() {
  const library = useSyncExternalStore(store.subscribe, store.getSnapshot)

  const getEntry = useCallback((id) => library[id] ?? null, [library])

  const saveEntry = useCallback((media, { status, score }) => {
    store.commit(upsertEntry(store.getSnapshot(), toSnapshot(media), { status, score }, Date.now()))
  }, [])

  const deleteEntry = useCallback((id) => {
    store.commit(removeEntry(store.getSnapshot(), id))
  }, [])

  return { library, getEntry, saveEntry, deleteEntry }
}
