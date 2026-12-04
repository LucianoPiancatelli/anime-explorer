import { describe, expect, test, vi } from 'vitest'
import { LIBRARY_KEY } from './library.js'
import { createLibraryStore } from './libraryStore.js'

const entry = (id, extra = {}) => ({
  id,
  type: 'ANIME',
  title: `Title ${id}`,
  coverUrl: null,
  format: 'TV',
  status: 'COMPLETED',
  score: null,
  updatedAt: 1,
  ...extra,
})

function fakeStorage(initial = {}) {
  const data = { ...initial }
  return {
    data,
    getItem: (key) => data[key] ?? null,
    setItem: (key, value) => {
      data[key] = value
    },
  }
}

function storageEvent(key, newValue) {
  return Object.assign(new Event('storage'), { key, newValue })
}

describe('createLibraryStore', () => {
  test('re-reads storage when it gets its first subscriber again', () => {
    const storage = fakeStorage()
    const store = createLibraryStore({ storage, eventTarget: new EventTarget() })
    const unsubscribe = store.subscribe(() => {})
    unsubscribe()

    // Another tab writes while no component is listening.
    storage.setItem(LIBRARY_KEY, JSON.stringify({ 1: entry(1) }))
    store.subscribe(() => {})

    expect(store.getSnapshot()).toEqual({ 1: entry(1) })
  })

  test('without subscribers, getSnapshot sees writes from other tabs and stays stable otherwise', () => {
    const storage = fakeStorage()
    const store = createLibraryStore({ storage, eventTarget: new EventTarget() })
    store.subscribe(() => {})()
    const empty = store.getSnapshot()

    expect(store.getSnapshot()).toBe(empty)
    storage.setItem(LIBRARY_KEY, JSON.stringify({ 1: entry(1) }))

    expect(store.getSnapshot()).toEqual({ 1: entry(1) })
    expect(store.getSnapshot()).toBe(store.getSnapshot())
  })

  test('commit after a missed write keeps the other tab entry', () => {
    const storage = fakeStorage({ [LIBRARY_KEY]: JSON.stringify({ 1: entry(1) }) })
    const store = createLibraryStore({ storage, eventTarget: new EventTarget() })
    store.subscribe(() => {})()

    storage.setItem(LIBRARY_KEY, JSON.stringify({ 1: entry(1), 2: entry(2) }))
    store.subscribe(() => {})
    store.commit({ ...store.getSnapshot(), 3: entry(3) })

    expect(Object.keys(JSON.parse(storage.data[LIBRARY_KEY]))).toEqual(['1', '2', '3'])
  })

  test('storage events from other tabs update subscribers', () => {
    const eventTarget = new EventTarget()
    const store = createLibraryStore({ storage: fakeStorage(), eventTarget })
    const listener = vi.fn()
    store.subscribe(listener)

    eventTarget.dispatchEvent(storageEvent(LIBRARY_KEY, JSON.stringify({ 2: entry(2) })))

    expect(listener).toHaveBeenCalled()
    expect(store.getSnapshot()).toEqual({ 2: entry(2) })
  })

  test('keeps working in memory when storage throws', () => {
    const storage = {
      getItem: () => {
        throw new Error('blocked')
      },
      setItem: () => {
        throw new Error('full')
      },
    }
    const store = createLibraryStore({ storage, eventTarget: new EventTarget(), warn: () => {} })
    store.subscribe(() => {})

    store.commit({ 1: entry(1) })

    expect(store.getSnapshot()).toEqual({ 1: entry(1) })
  })
})
