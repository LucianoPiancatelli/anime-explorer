import { describe, expect, test } from 'vitest'
import { wrapPosition } from './loop.js'

describe('wrapPosition', () => {
  test('leaves positions around the middle copy alone', () => {
    expect(wrapPosition(1000, 1000)).toBe(1000)
    expect(wrapPosition(500, 1000)).toBe(500)
    expect(wrapPosition(1499, 1000)).toBe(1499)
  })

  test('jumps one copy back or forward at the ends', () => {
    expect(wrapPosition(1500, 1000)).toBe(500)
    expect(wrapPosition(499, 1000)).toBe(1499)
    expect(wrapPosition(0, 1000)).toBe(1000)
  })

  test('does nothing before the belt has a width', () => {
    expect(wrapPosition(120, 0)).toBe(120)
  })
})
