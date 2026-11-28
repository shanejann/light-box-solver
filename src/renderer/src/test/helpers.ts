import { ALL_KEYS, GRID_SIZE, Grid, StateKey } from '../types'

export const ALL_ON = (1 << (GRID_SIZE * GRID_SIZE)) - 1

export function popcount(n: number): number {
  let count = 0
  for (; n; n &= n - 1) count++
  return count
}

/** Unpack a bitmask (bit `r * 5 + c` = cell at row r, column c) into a grid. */
export function fromMask(mask: number): Grid {
  return Array.from({ length: GRID_SIZE }, (_, r) =>
    Array.from({ length: GRID_SIZE }, (_, c) => Boolean(mask & (1 << (r * GRID_SIZE + c))))
  )
}

/**
 * Build the nine recorded grids a player would enter: the default board, then the cumulative
 * board after pressing A, A+B, A+B+C, … A–H.
 */
export function buildGrids(defaultMask: number, toggles: number[]): Record<StateKey, Grid> {
  const grids = {} as Record<StateKey, Grid>
  let state = defaultMask
  grids.default = fromMask(state)
  toggles.forEach((toggle, i) => {
    state ^= toggle
    grids[ALL_KEYS[i + 1]] = fromMask(state)
  })
  return grids
}

/**
 * Reference solver used as a test oracle: tries every one of the 2^8 press combinations and
 * returns all of them (as bitmasks, bit i = button i) that turn `finalState` all-on. Deliberately
 * shares no code with the production solver.
 */
export function bruteForceSolutions(finalState: number, toggles: number[]): number[] {
  const solutions: number[] = []
  for (let presses = 0; presses < 1 << toggles.length; presses++) {
    let state = finalState
    toggles.forEach((toggle, i) => {
      if (presses & (1 << i)) state ^= toggle
    })
    if (state === ALL_ON) solutions.push(presses)
  }
  return solutions
}

/** Small deterministic PRNG so randomized tests are reproducible. */
export function mulberry32(seed: number): () => number {
  let a = seed
  return () => {
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}
