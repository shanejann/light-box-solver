import { describe, expect, it } from 'vitest'
import { deriveToggles, solve, toMask } from './solver'
import { LETTERS } from './types'
import {
  ALL_ON,
  bruteForceSolutions,
  buildGrids,
  fromMask,
  mulberry32,
  popcount
} from './test/helpers'

/** Convert a solver answer (letters) to a press bitmask (bit i = button i). */
const pressMask = (letters: string[]): number =>
  letters.reduce((mask, letter) => mask | (1 << LETTERS.indexOf(letter as never)), 0)

describe('toMask', () => {
  it('packs cells row-major, bit r*5+c', () => {
    const grid = fromMask(0)
    grid[1][2] = true
    expect(toMask(grid)).toBe(1 << 7)
  })

  it('round-trips with fromMask', () => {
    for (const mask of [0, 1, ALL_ON, 0b1010101010101010101010101]) {
      expect(toMask(fromMask(mask))).toBe(mask)
    }
  })
})

describe('deriveToggles', () => {
  it('recovers each button pattern from cumulative states', () => {
    const toggles = [1, 2, 4, 8, 16, 32, 64, 128].map((n) => n * 3)
    const grids = buildGrids(0b10110, toggles)
    expect(deriveToggles(grids)).toEqual(toggles)
  })

  it('returns zero patterns when no state changes', () => {
    expect(deriveToggles(buildGrids(0b111, Array(8).fill(0)))).toEqual(Array(8).fill(0))
  })
})

describe('solve', () => {
  const sparseToggles = [0b1, 0b10, 0b100, 0b1000, 0b10000, 0b100000, 0b1000000, 0b10000000]

  it('returns an empty list when the board is already solved', () => {
    // Default is all-on and no button changes anything.
    expect(solve(buildGrids(ALL_ON, Array(8).fill(0)))).toEqual([])
  })

  it('finds a single required press', () => {
    // After A–H the board is all-on except the cell button D controls.
    const defaultMask = ALL_ON ^ sparseToggles.reduce((a, b) => a ^ b, 0) ^ sparseToggles[3]
    expect(solve(buildGrids(defaultMask, sparseToggles))).toEqual(['D'])
  })

  it('returns buttons in A–H order', () => {
    const defaultMask =
      ALL_ON ^ sparseToggles.reduce((a, b) => a ^ b, 0) ^ sparseToggles[6] ^ sparseToggles[1]
    expect(solve(buildGrids(defaultMask, sparseToggles))).toEqual(['B', 'G'])
  })

  it('returns null when a cell cannot be reached by any button', () => {
    // Buttons only ever touch cell 0, but cell 24 is off.
    const toggles = Array(8).fill(1)
    expect(solve(buildGrids(ALL_ON ^ (1 << 24), toggles))).toBeNull()
  })

  it('returns null when nothing is lit and no button does anything', () => {
    expect(solve(buildGrids(0, Array(8).fill(0)))).toBeNull()
  })

  it('prefers the fewest presses when buttons are linearly dependent', () => {
    // C = A ⊕ B, so {C} and {A, B} both light cell 0 and 1; {C} is shorter. A first-found
    // brute force over ascending masks would have answered A, B.
    const toggles = [0b01, 0b10, 0b11, 0, 0, 0, 0, 0]
    const finalState = ALL_ON ^ 0b11
    const defaultMask = finalState ^ toggles.reduce((a, b) => a ^ b, 0)
    expect(solve(buildGrids(defaultMask, toggles))).toEqual(['C'])
  })

  it('ignores buttons that do nothing', () => {
    const toggles = [0b1, 0, 0, 0, 0, 0, 0, 0]
    const defaultMask = ALL_ON ^ 0b1 ^ toggles.reduce((a, b) => a ^ b, 0)
    expect(solve(buildGrids(defaultMask, toggles))).toEqual(['A'])
  })

  describe('against a brute-force oracle', () => {
    const random = mulberry32(0xc0ffee)
    const randomMask = (density: number): number => {
      let mask = 0
      for (let i = 0; i < 25; i++) if (random() < density) mask |= 1 << i
      return mask
    }

    it('agrees on solvability, validity and minimality for 1000 random puzzles', () => {
      let solvable = 0
      let unsolvable = 0

      for (let n = 0; n < 1000; n++) {
        const toggles = Array.from({ length: 8 }, () => randomMask(0.2 + random() * 0.4))
        // Occasionally duplicate or combine buttons to exercise dependent columns.
        if (random() < 0.3) toggles[1 + Math.floor(random() * 7)] = toggles[0]
        if (random() < 0.3) toggles[7] = toggles[2] ^ toggles[5]

        const allToggled = toggles.reduce((a, b) => a ^ b, 0)
        // Half the puzzles are built to be solvable, half are arbitrary.
        const finalState =
          random() < 0.5
            ? ALL_ON ^ toggles.reduce((acc, t) => (random() < 0.5 ? acc ^ t : acc), 0)
            : randomMask(0.6)
        const grids = buildGrids(finalState ^ allToggled, toggles)

        const expected = bruteForceSolutions(finalState, toggles)
        const actual = solve(grids)

        if (expected.length === 0) {
          unsolvable++
          expect(actual).toBeNull()
          continue
        }

        solvable++
        expect(actual).not.toBeNull()
        const presses = pressMask(actual!)
        expect(expected).toContain(presses)
        expect(popcount(presses)).toBe(Math.min(...expected.map(popcount)))
      }

      // Guard against the generator silently producing only one kind of puzzle.
      expect(solvable).toBeGreaterThan(200)
      expect(unsolvable).toBeGreaterThan(50)
    })
  })
})
