import React from 'react'
import { LETTERS, LetterKey, Phase, StateKey } from '../types'

interface ControlsProps {
  currentView: StateKey
  phase: Phase
  solution: LetterKey[] | null
  onLetterClick: (letter: LetterKey) => void
  onReset: () => void
  onDone: () => void
}

const Controls: React.FC<ControlsProps> = ({
  currentView,
  phase,
  solution,
  onLetterClick,
  onReset,
  onDone
}) => {
  const isInput = phase === 'input'

  return (
    <div className="controls-container">
      {/* State instruction */}
      <div className="state-label">
        {isInput
          ? currentView === 'default'
            ? 'Fill in the lights that are ON before pressing any button'
            : `Fill in the lights you see on screen after pressing ${currentView} (cumulative state)`
          : null}
      </div>

      {/* Letter buttons */}
      <div className="letter-buttons">
        {LETTERS.map((letter) => (
          <button
            key={letter}
            className={`letter-btn ${currentView === letter ? 'letter-btn-active' : ''}`}
            onClick={() => isInput && onLetterClick(letter as LetterKey)}
            disabled={!isInput}
          >
            {letter}
          </button>
        ))}
      </div>

      {/* Action buttons */}
      <div className="action-buttons">
        <button className="action-btn reset-btn" onClick={onReset}>
          Reset
        </button>
        <button className="action-btn done-btn" onClick={onDone} disabled={!isInput}>
          Done
        </button>
      </div>

      {/* Result area */}
      {phase === 'solved' && solution !== null && (
        <div className="result result-success">
          {solution.length === 0
            ? 'No buttons need to be pressed — the puzzle is already solved!'
            : `Press: ${solution.join(', ')}`}
        </div>
      )}
      {phase === 'no-solution' && (
        <div className="result result-failure">
          No solution found. Please check your inputs and try again.
        </div>
      )}
    </div>
  )
}

export default Controls
