import { describe, expect, it } from 'vitest'
import { ALL_KEYS, GRID_SIZE, LETTERS, makeEmptyGrid, makeInitialGrids } from './types'

describe('constants', () => {
  it('has the eight buttons A–H in order', () => {
    expect(LETTERS).toEqual(['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H'])
  })

  it('lists the default state before the buttons', () => {
    expect(ALL_KEYS).toEqual(['default', ...LETTERS])
  })
})

describe('makeEmptyGrid', () => {
  it('is a 5×5 grid with every light off', () => {
    const grid = makeEmptyGrid()
    expect(grid).toHaveLength(GRID_SIZE)
    for (const row of grid) {
      expect(row).toEqual(Array(GRID_SIZE).fill(false))
    }
  })

  it('does not share rows between calls or within a grid', () => {
    const [a, b] = [makeEmptyGrid(), makeEmptyGrid()]
    a[0][0] = true
    expect(b[0][0]).toBe(false)
    expect(a[1][0]).toBe(false)
  })
})

describe('makeInitialGrids', () => {
  it('creates an empty grid for every state', () => {
    const grids = makeInitialGrids()
    expect(Object.keys(grids)).toEqual(ALL_KEYS)
    for (const key of ALL_KEYS) {
      expect(grids[key].flat().some(Boolean)).toBe(false)
    }
  })

  it('gives each state its own grid', () => {
    const grids = makeInitialGrids()
    grids.A[2][2] = true
    expect(grids.B[2][2]).toBe(false)
  })
})
