import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import App from './App'
import { ALL_ON, buildGrids } from './test/helpers'
import { ALL_KEYS, Grid, StateKey } from './types'

const cells = (): HTMLElement[] => screen.getAllByRole('button', { name: /^Cell / })

/** Click cells on the visible grid until it matches `grid` (assumes it starts blank). */
function enterGrid(grid: Grid): void {
  const visible = cells()
  grid.flat().forEach((on, i) => {
    if (on) fireEvent.click(visible[i])
  })
}

/** Walk through the real UI flow: fill the default grid, then each letter's grid, in order. */
function enterAllGrids(grids: Record<StateKey, Grid>): void {
  for (const key of ALL_KEYS) {
    if (key !== 'default') fireEvent.click(screen.getByRole('button', { name: key }))
    enterGrid(grids[key])
  }
}

const clickDone = (): void => {
  fireEvent.click(screen.getByRole('button', { name: 'Done' }))
}

describe('App', () => {
  it('starts on a blank default grid with instructions', () => {
    render(<App />)
    expect(screen.getByRole('heading', { name: 'Light Box Solver' })).toBeInTheDocument()
    expect(screen.getByText(/fill the default state/i)).toBeInTheDocument()
    expect(cells()).toHaveLength(25)
    expect(screen.queryAllByRole('button', { name: /on$/ })).toHaveLength(0)
  })

  it('toggles a cell on and off', () => {
    render(<App />)
    fireEvent.click(cells()[6])
    expect(screen.getByRole('button', { name: 'Cell 1,1 on' })).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Cell 1,1 on' }))
    expect(screen.getByRole('button', { name: 'Cell 1,1 off' })).toBeInTheDocument()
  })

  it('keeps a separate grid for each state', () => {
    render(<App />)
    fireEvent.click(cells()[0]) // default view: cell 0,0 on

    fireEvent.click(screen.getByRole('button', { name: 'B' }))
    expect(screen.getByRole('button', { name: 'Cell 0,0 off' })).toBeInTheDocument()
    fireEvent.click(cells()[24])

    fireEvent.click(screen.getByRole('button', { name: 'A' }))
    expect(screen.getByRole('button', { name: 'Cell 0,0 off' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Cell 4,4 off' })).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: 'B' }))
    expect(screen.getByRole('button', { name: 'Cell 4,4 on' })).toBeInTheDocument()
  })

  it('solves a puzzle entered through the UI', () => {
    // Button i toggles cell i; after A–H the board is one cell short of solved on button C.
    const toggles = [1, 2, 4, 8, 16, 32, 64, 128]
    const defaultMask = ALL_ON ^ 0xff ^ toggles[2] ^ toggles[5]
    render(<App />)

    enterAllGrids(buildGrids(defaultMask, toggles))
    clickDone()

    expect(screen.getByText('Press: C, F')).toBeInTheDocument()
    expect(screen.getByText('Solution found!')).toBeInTheDocument()
  })

  it('reports that an already-solved board needs no presses', () => {
    render(<App />)
    enterAllGrids(buildGrids(ALL_ON, Array(8).fill(0)))
    clickDone()
    expect(screen.getByText(/no buttons need to be pressed/i)).toBeInTheDocument()
  })

  it('reports when the entered grids have no solution', () => {
    render(<App />)
    clickDone() // every grid blank: no button does anything and nothing is lit
    expect(screen.getByText('No solution could be found.')).toBeInTheDocument()
    expect(screen.getByText(/no solution found/i)).toBeInTheDocument()
  })

  it('locks the grid and letters once a result is shown', () => {
    render(<App />)
    clickDone()
    cells().forEach((cell) => expect(cell).toBeDisabled())
    expect(screen.getByRole('button', { name: 'A' })).toBeDisabled()
    expect(screen.getByRole('button', { name: 'Done' })).toBeDisabled()
  })

  it('reset clears every grid and returns to input', () => {
    render(<App />)
    fireEvent.click(cells()[0])
    fireEvent.click(screen.getByRole('button', { name: 'D' }))
    fireEvent.click(cells()[12])
    clickDone()

    fireEvent.click(screen.getByRole('button', { name: 'Reset' }))

    expect(screen.getByText(/fill the default state/i)).toBeInTheDocument()
    expect(screen.getByText(/before pressing any button/i)).toBeInTheDocument()
    expect(screen.queryAllByRole('button', { name: /on$/ })).toHaveLength(0)
    fireEvent.click(screen.getByRole('button', { name: 'D' }))
    expect(screen.queryAllByRole('button', { name: /on$/ })).toHaveLength(0)
    expect(screen.getByRole('button', { name: 'Done' })).toBeEnabled()
  })
})
