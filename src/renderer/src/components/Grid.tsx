import React from 'react'
import { Grid } from '../types'

interface GridProps {
  grid: Grid
  onToggle: (row: number, col: number) => void
  disabled: boolean
}

const GridComponent: React.FC<GridProps> = ({ grid, onToggle, disabled }) => {
  return (
    <div className="grid-container">
      {grid.map((row, rowIdx) => (
        <div key={rowIdx} className="grid-row">
          {row.map((cell, colIdx) => (
            <button
              key={colIdx}
              className={`grid-cell ${cell ? 'cell-on' : 'cell-off'}`}
              onClick={() => !disabled && onToggle(rowIdx, colIdx)}
              disabled={disabled}
              aria-label={`Cell ${rowIdx},${colIdx} ${cell ? 'on' : 'off'}`}
            />
          ))}
        </div>
      ))}
    </div>
  )
}

export default GridComponent
