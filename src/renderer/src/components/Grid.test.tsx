import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { fromMask } from '../test/helpers'
import GridComponent from './Grid'

describe('Grid', () => {
  it('renders a 5×5 board of cells', () => {
    render(<GridComponent grid={fromMask(0)} onToggle={vi.fn()} disabled={false} />)
    expect(screen.getAllByRole('button')).toHaveLength(25)
  })

  it('reflects each cell state in its label and style', () => {
    // Only the cell at row 1, column 2 is on.
    render(<GridComponent grid={fromMask(1 << 7)} onToggle={vi.fn()} disabled={false} />)

    const on = screen.getByRole('button', { name: 'Cell 1,2 on' })
    const off = screen.getByRole('button', { name: 'Cell 0,0 off' })
    expect(on).toHaveClass('cell-on')
    expect(off).toHaveClass('cell-off')
    expect(screen.getAllByRole('button', { name: /on$/ })).toHaveLength(1)
  })

  it('reports the clicked cell as (row, column)', () => {
    const onToggle = vi.fn()
    render(<GridComponent grid={fromMask(0)} onToggle={onToggle} disabled={false} />)

    fireEvent.click(screen.getByRole('button', { name: 'Cell 3,4 off' }))

    expect(onToggle).toHaveBeenCalledOnce()
    expect(onToggle).toHaveBeenCalledWith(3, 4)
  })

  it('ignores clicks and disables every cell when disabled', () => {
    const onToggle = vi.fn()
    render(<GridComponent grid={fromMask(0)} onToggle={onToggle} disabled />)

    const cells = screen.getAllByRole('button')
    cells.forEach((cell) => expect(cell).toBeDisabled())
    fireEvent.click(cells[0])
    expect(onToggle).not.toHaveBeenCalled()
  })
})
