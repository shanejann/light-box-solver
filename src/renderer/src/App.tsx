import React, { useState, useCallback } from 'react'
import './app.css'
import { StateKey, LetterKey, Phase, makeInitialGrids, Grid } from './types'
import GridComponent from './components/Grid'
import Controls from './components/Controls'
import { solve } from './solver'

function App(): React.JSX.Element {
  const [grids, setGrids] = useState<Record<StateKey, Grid>>(makeInitialGrids)
  const [currentView, setCurrentView] = useState<StateKey>('default')
  const [phase, setPhase] = useState<Phase>('input')
  const [solution, setSolution] = useState<LetterKey[] | null>(null)

  const handleCellToggle = useCallback(
    (row: number, col: number) => {
      setGrids((prev) => {
        const newGrid = prev[currentView].map((r, ri) =>
          r.map((cell, ci) => (ri === row && ci === col ? !cell : cell))
        )
        return { ...prev, [currentView]: newGrid }
      })
    },
    [currentView]
  )

  const handleLetterClick = useCallback((letter: LetterKey) => {
    setCurrentView(letter)
  }, [])

  const handleReset = useCallback(() => {
    setGrids(makeInitialGrids())
    setCurrentView('default')
    setPhase('input')
    setSolution(null)
  }, [])

  const handleDone = useCallback(() => {
    const result = solve(grids)
    if (result !== null) {
      setSolution(result)
      setPhase('solved')
    } else {
      setSolution(null)
      setPhase('no-solution')
    }
  }, [grids])

  return (
    <div className="app">
      <h1 className="app-title">Light Box Solver</h1>
      <p className="app-subtitle">
        {phase === 'input'
          ? 'Fill the default state, then click each letter and copy the cumulative screen state after each press, then Done.'
          : phase === 'solved'
            ? 'Solution found!'
            : 'No solution could be found.'}
      </p>

      <GridComponent
        grid={grids[currentView]}
        onToggle={handleCellToggle}
        disabled={phase !== 'input'}
      />

      <Controls
        currentView={currentView}
        phase={phase}
        solution={solution}
        onLetterClick={handleLetterClick}
        onReset={handleReset}
        onDone={handleDone}
      />
    </div>
  )
}

export default App
