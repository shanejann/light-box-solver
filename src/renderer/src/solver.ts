import { ALL_KEYS, GRID_SIZE, Grid, LETTERS, LetterKey, StateKey } from './types'

/**
 * A board (or a button's toggle pattern) packed into a bitmask: bit `r * 5 + c` is the cell at
 * row `r`, column `c`. Under this encoding, "toggle these cells" is just XOR.
 */
type Mask = number

const CELL_COUNT = GRID_SIZE * GRID_SIZE
const ALL_ON: Mask = (1 << CELL_COUNT) - 1

/** Pack a 5×5 grid into a bitmask. */
export function toMask(grid: Grid): Mask {
  let mask = 0
  grid.flat().forEach((on, i) => {
    if (on) mask |= 1 << i
  })
  return mask
}

function popcount(n: number): number {
  let count = 0
  for (; n; n &= n - 1) count++
  return count
}

/**
 * Recover each button's toggle pattern from the recorded grids.
 *
 * INPUT CONVENTION (cumulative states): each grid is the screen state after pressing buttons in
 * sequence:
 *   default = lights on before pressing anything
 *   A       = state after pressing A  (= default ⊕ A's toggle)
 *   B       = state after pressing B  (= default ⊕ A ⊕ B)
 *   …
 * so XOR-ing consecutive states isolates one button: A_toggle = default ⊕ A, B_toggle = A ⊕ B, …
 *
 * Returns the eight patterns in A–H order.
 */
export function deriveToggles(grids: Record<StateKey, Grid>): Mask[] {
  return LETTERS.map((_, i) => toMask(grids[ALL_KEYS[i]]) ^ toMask(grids[ALL_KEYS[i + 1]]))
}

interface LinearSolution {
  /** One combination of columns (bit i = column i) that XORs to the target. */
  particular: number
  /** Combinations of columns that XOR to zero; adding any of them keeps a solution valid. */
  nullspace: number[]
}

/**
 * Solve `x₀·c₀ ⊕ x₁·c₁ ⊕ … = target` over GF(2) by Gaussian elimination.
 *
 * Every vector is a bitmask, and each basis row carries a `combo` tag recording which original
 * columns were XOR-ed together to produce it, so the elimination also yields the actual button
 * combination instead of only a yes/no answer.
 *
 *  - A column that reduces to zero is a dependency between buttons: its `combo` is a nullspace
 *    vector (pressing exactly those buttons changes nothing).
 *  - After all columns are inserted, reducing the target either leaves a remainder (no solution)
 *    or reaches zero, and the accumulated `combo` is a particular solution.
 *
 * Returns null if the system is inconsistent.
 */
function solveGF2(columns: Mask[], target: Mask): LinearSolution | null {
  // basis[bit] is a row whose highest set bit is `bit`.
  const basis: ({ vec: Mask; combo: number } | undefined)[] = new Array(CELL_COUNT)
  const nullspace: number[] = []

  columns.forEach((column, i) => {
    let vec = column
    let combo = 1 << i
    for (let bit = CELL_COUNT - 1; bit >= 0 && vec !== 0; bit--) {
      if (!(vec & (1 << bit))) continue
      const row = basis[bit]
      if (row) {
        vec ^= row.vec
        combo ^= row.combo
      } else {
        basis[bit] = { vec, combo }
        return
      }
    }
    // Reduced to zero: this column is a combination of earlier ones.
    nullspace.push(combo)
  })

  let remainder = target
  let particular = 0
  for (let bit = CELL_COUNT - 1; bit >= 0 && remainder !== 0; bit--) {
    if (!(remainder & (1 << bit))) continue
    const row = basis[bit]
    if (!row) return null
    remainder ^= row.vec
    particular ^= row.combo
  }

  return { particular, nullspace }
}

/**
 * Of all solutions (the particular one plus every nullspace combination), pick the one with the
 * fewest button presses; ties go to the numerically smaller mask so the result is deterministic.
 * The nullspace has at most 8 vectors, so enumerating its span is at most 256 candidates.
 */
function fewestPresses({ particular, nullspace }: LinearSolution): number {
  let best = particular
  for (let subset = 1; subset < 1 << nullspace.length; subset++) {
    let candidate = particular
    nullspace.forEach((vector, i) => {
      if (subset & (1 << i)) candidate ^= vector
    })
    const better = popcount(candidate) - popcount(best) || candidate - best
    if (better < 0) best = candidate
  }
  return best
}

/**
 * Solve the Light Box puzzle given all 9 recorded grids.
 *
 * The player's current in-game state is `grids.H` (they pressed all 8 buttons while recording).
 * Pressing a set of buttons XORs the board with the union of their toggle patterns, so we need
 * the presses `x` where  H ⊕ Σ xᵢ·toggleᵢ = all-on,  i.e.  Σ xᵢ·toggleᵢ = H ⊕ all-on.
 * That is a linear system over GF(2), solved with `solveGF2`.
 *
 * Returns the smallest set of buttons to press (in A–H order), an empty list if the board is
 * already solved, or null if no combination of buttons can light every cell.
 */
export function solve(grids: Record<StateKey, Grid>): LetterKey[] | null {
  const toggles = deriveToggles(grids)
  const target = toMask(grids.H) ^ ALL_ON

  const solution = solveGF2(toggles, target)
  if (solution === null) return null

  const presses = fewestPresses(solution)
  return LETTERS.filter((_, i) => presses & (1 << i))
}
