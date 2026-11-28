import { Grid, LETTERS, StateKey } from './types'

type LetterKey = (typeof LETTERS)[number]

/**
 * Flatten a 5×5 grid into a row-major boolean[25].
 */
function flattenGrid(grid: Grid): boolean[] {
  return grid.flat()
}

/**
 * Solve the Light Box puzzle given all 9 recorded grids.
 *
 * INPUT CONVENTION (cumulative states):
 *   Each grid the user fills in represents the CURRENT SCREEN STATE in the game
 *   after pressing buttons in sequence:
 *     default  = lights on before pressing anything
 *     A        = screen state after pressing A  (= default ⊕ A's toggle)
 *     B        = screen state after pressing B  (= default ⊕ A ⊕ B)
 *     …
 *     H        = screen state after pressing H  (= default ⊕ A ⊕ … ⊕ H)
 *
 * ALGORITHM:
 *   1. Recover each button's individual toggle pattern by XOR-diffing
 *      consecutive recorded states:
 *        A_toggle = default ⊕ A
 *        B_toggle = A      ⊕ B
 *        …
 *        H_toggle = G      ⊕ H
 *   2. The player's current in-game state is grids['H'] (they pressed all 8
 *      buttons while documenting).  Brute-force all 2^8 = 256 subsets of
 *      further button presses and return the subset that yields all-lights-on,
 *      or null if none exists.
 */
export function solve(grids: Record<StateKey, Grid>): LetterKey[] | null {
  // Step 1: derive individual toggle patterns from consecutive XOR differences.
  const stateKeys: StateKey[] = ['default', ...LETTERS]
  const toggles: boolean[][] = []

  for (let i = 0; i < LETTERS.length; i++) {
    const prev = flattenGrid(grids[stateKeys[i]]) // state before this letter
    const curr = flattenGrid(grids[stateKeys[i + 1]]) // state after this letter
    toggles.push(prev.map((v, idx) => v !== curr[idx]))
  }

  // Step 2: start from grids['H'] — the current in-game state after all 8 presses.
  const startFlat = flattenGrid(grids['H'])

  for (let mask = 0; mask < 256; mask++) {
    const state = [...startFlat]

    for (let bit = 0; bit < 8; bit++) {
      if (mask & (1 << bit)) {
        const toggle = toggles[bit]
        for (let i = 0; i < 25; i++) {
          if (toggle[i]) state[i] = !state[i]
        }
      }
    }

    if (state.every(Boolean)) {
      const solution: LetterKey[] = []
      for (let bit = 0; bit < 8; bit++) {
        if (mask & (1 << bit)) solution.push(LETTERS[bit])
      }
      return solution
    }
  }

  return null
}
