export type StateKey = 'default' | 'A' | 'B' | 'C' | 'D' | 'E' | 'F' | 'G' | 'H'

export type LetterKey = Exclude<StateKey, 'default'>

export type Phase = 'input' | 'solved' | 'no-solution'

export type Grid = boolean[][]

export const GRID_SIZE = 5

export const LETTERS: LetterKey[] = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H']

export const ALL_KEYS: StateKey[] = ['default', ...LETTERS]

export function makeEmptyGrid(): Grid {
  return Array.from({ length: GRID_SIZE }, () => Array(GRID_SIZE).fill(false))
}

export function makeInitialGrids(): Record<StateKey, Grid> {
  const result = {} as Record<StateKey, Grid>
  for (const key of ALL_KEYS) {
    result[key] = makeEmptyGrid()
  }
  return result
}
