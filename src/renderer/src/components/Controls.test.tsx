import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi, type Mock } from 'vitest'
import { LetterKey, Phase, StateKey } from '../types'
import Controls from './Controls'

interface Options {
  currentView?: StateKey
  phase?: Phase
  solution?: LetterKey[] | null
}

function setup({ currentView = 'default', phase = 'input', solution = null }: Options = {}): {
  onLetterClick: Mock
  onReset: Mock
  onDone: Mock
} {
  const handlers = { onLetterClick: vi.fn(), onReset: vi.fn(), onDone: vi.fn() }
  render(<Controls currentView={currentView} phase={phase} solution={solution} {...handlers} />)
  return handlers
}

describe('Controls', () => {
  describe('instructions', () => {
    it('asks for the starting board on the default view', () => {
      setup({ currentView: 'default' })
      expect(screen.getByText(/before pressing any button/i)).toBeInTheDocument()
    })

    it('names the button on a letter view', () => {
      setup({ currentView: 'C' })
      expect(screen.getByText(/after pressing C \(cumulative state\)/i)).toBeInTheDocument()
    })

    it('shows no instruction once the puzzle has been solved', () => {
      setup({ phase: 'solved', solution: ['A'] })
      expect(screen.queryByText(/fill in/i)).not.toBeInTheDocument()
    })
  })

  describe('letter buttons', () => {
    it('renders A through H', () => {
      setup()
      for (const letter of 'ABCDEFGH') {
        expect(screen.getByRole('button', { name: letter })).toBeInTheDocument()
      }
    })

    it('highlights only the current view', () => {
      setup({ currentView: 'E' })
      expect(screen.getByRole('button', { name: 'E' })).toHaveClass('letter-btn-active')
      expect(screen.getByRole('button', { name: 'D' })).not.toHaveClass('letter-btn-active')
    })

    it('calls onLetterClick with the letter', () => {
      const { onLetterClick } = setup()
      fireEvent.click(screen.getByRole('button', { name: 'F' }))
      expect(onLetterClick).toHaveBeenCalledWith('F')
    })

    it.each<Phase>(['solved', 'no-solution'])('are disabled in the %s phase', (phase) => {
      const { onLetterClick } = setup({ phase, solution: phase === 'solved' ? [] : null })
      const button = screen.getByRole('button', { name: 'A' })
      expect(button).toBeDisabled()
      fireEvent.click(button)
      expect(onLetterClick).not.toHaveBeenCalled()
    })
  })

  describe('action buttons', () => {
    it('calls onDone while entering grids', () => {
      const { onDone } = setup()
      fireEvent.click(screen.getByRole('button', { name: 'Done' }))
      expect(onDone).toHaveBeenCalledOnce()
    })

    it('disables Done after a result, but keeps Reset available', () => {
      const { onReset } = setup({ phase: 'no-solution' })
      expect(screen.getByRole('button', { name: 'Done' })).toBeDisabled()

      fireEvent.click(screen.getByRole('button', { name: 'Reset' }))
      expect(onReset).toHaveBeenCalledOnce()
    })
  })

  describe('results', () => {
    it('lists the buttons to press', () => {
      setup({ phase: 'solved', solution: ['B', 'D', 'H'] })
      expect(screen.getByText('Press: B, D, H')).toHaveClass('result-success')
    })

    it('says so when no presses are needed', () => {
      setup({ phase: 'solved', solution: [] })
      expect(screen.getByText(/no buttons need to be pressed/i)).toHaveClass('result-success')
    })

    it('reports when there is no solution', () => {
      setup({ phase: 'no-solution' })
      expect(screen.getByText(/no solution found/i)).toHaveClass('result-failure')
    })

    it('shows no result while entering grids', () => {
      setup({ phase: 'input' })
      expect(screen.queryByText(/press:/i)).not.toBeInTheDocument()
      expect(screen.queryByText(/no solution found/i)).not.toBeInTheDocument()
    })
  })
})
