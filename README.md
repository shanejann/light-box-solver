# Light Box Solver

A small desktop app that assists in solving the **light box puzzle** from Old School RuneScape.

The puzzle is a 5×5 grid of lights controlled by eight buttons (A–H). Each button toggles a hidden
pattern of lights, and the goal is to get every light on. The patterns aren't shown, so you normally
have to work them out by trial and error. Light Box Solver does that for you: record what the board
looks like after each button press, and it tells you exactly which buttons to press to finish.

<!-- TODO: add a screenshot or GIF here, e.g. ![Light Box Solver](docs/screenshot.png) -->

## How to use it

1. **Default state:** on the default view, click the cells that are lit on the in-game board before
   you press anything.
2. **Record each press:** press button A in game, select **A** in the app, and copy the board as it
   now appears. Repeat for B through H, in order. Each grid is the _cumulative_ screen state after
   that press, not just what the single button changed.
3. **Done:** the app shows the buttons you still need to press to turn every light on, or tells you
   that no solution exists (usually a sign of a typo in one of the grids).

## How it works

Every button toggles a fixed set of lights, so pressing it flips those lights regardless of the
current board, and pressing it twice cancels out. That makes each button a vector over GF(2), and
the board a sum (XOR) of the default state and whichever buttons have been pressed.

The solver ([`solver.ts`](src/renderer/src/solver.ts)) works in three steps:

1. **Recover each button's pattern.** Since the grids are cumulative, XOR-ing two consecutive
   recorded states isolates what one button does (`A_toggle = default ⊕ A`, `B_toggle = A ⊕ B`, and
   so on).
2. **Solve the linear system.** Starting from the final recorded state (all eight buttons pressed),
   the presses `x` that light every cell satisfy `Σ xᵢ · toggleᵢ = state ⊕ all-on`. That is a
   linear system over GF(2), solved with Gaussian elimination on 25-bit masks, where XOR is
   addition. The elimination also reports which buttons are redundant (combinations that change
   nothing), or that no solution exists.
3. **Pick the shortest answer.** When buttons are redundant there are several valid answers, so the
   solver enumerates them (at most 2⁸) and returns the one with the fewest presses.

The solver is a pure function with no UI or Electron dependencies, so it can be tested and reused
on its own. An earlier version brute-forced all 256 press combinations; that approach now lives on
in the tests as an independent oracle (see below).

## Testing

```bash
npm test
```

- **Solver:** unit tests for the edge cases, plus a randomized comparison against a brute-force
  reference over 1,000 seeded puzzles. It checks that the solver agrees on solvability, that its
  answer really lights every cell, and that no shorter answer exists.
- **UI:** component tests for the grid and controls, and integration tests that drive the whole app
  through the real flow (entering nine grids, solving, resetting).
- **Main process:** Electron is mocked to verify the window's security settings (sandbox, context
  isolation, no Node integration, blocked pop-ups) and its lifecycle behaviour.

Built with [Vitest](https://vitest.dev/) and [Testing Library](https://testing-library.com/).
GitHub Actions runs lint, type-check, tests with coverage, and a build on Linux and Windows for
every push and pull request.

## Tech stack

- [Electron](https://www.electronjs.org/) for the desktop shell, with the sandbox and context
  isolation enabled and a strict Content Security Policy
- [React](https://react.dev/) 19 and TypeScript for the UI
- [electron-vite](https://electron-vite.org/) for the build and dev server
- [electron-builder](https://www.electron.build/) for Windows, macOS, and Linux packaging
- [Vitest](https://vitest.dev/) and Testing Library for tests, GitHub Actions for CI
- ESLint and Prettier for linting and formatting

## Project structure

```
src/
  main/       Electron main process (window creation and security settings)
  preload/    Preload script (intentionally empty; the renderer needs no Node APIs)
  renderer/
    src/
      solver.ts          Pure solving logic (GF(2) Gaussian elimination)
      types.ts           Shared types and grid helpers
      App.tsx            State management and phases (input, solved, no solution)
      components/        Grid and Controls
      test/              Shared test helpers, including the brute-force oracle
  *.test.ts(x)           Tests live next to the code they cover
```

## Getting started

Requires [Node.js](https://nodejs.org/) 20.19 or newer.

```bash
npm install
npm run dev
```

### Scripts

| Command                 | What it does                               |
| ----------------------- | ------------------------------------------ |
| `npm run dev`           | Start the app with hot reload              |
| `npm test`              | Run the test suite                         |
| `npm run test:coverage` | Run tests with a coverage report           |
| `npm run typecheck`     | Type-check the main and renderer code      |
| `npm run lint`          | Lint with ESLint                           |
| `npm run format`        | Format with Prettier                       |
| `npm run build`         | Type-check and build the app into `out/`   |
| `npm run build:win`     | Build a Windows installer and portable exe |

Use `build:mac` or `build:linux` for the other platforms. Packaged builds are written to `dist/`.

## Roadmap

- Detect likely input mistakes instead of reporting a generic "no solution"
- Faster input (go back and edit earlier grids, keyboard navigation)

## Disclaimer

This is an unofficial fan project. It isn't affiliated with or endorsed by Jagex. Old School
RuneScape is a trademark of Jagex Ltd.
