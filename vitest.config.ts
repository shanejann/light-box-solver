import react from '@vitejs/plugin-react'
import { defineConfig } from 'vitest/config'

export default defineConfig({
  plugins: [react()],
  test: {
    // Globals are on only so Testing Library can auto-register its cleanup; tests still import
    // describe/it/expect explicitly.
    globals: true,
    environment: 'jsdom',
    setupFiles: ['./src/renderer/src/test/setup.ts'],
    include: ['src/**/*.test.{ts,tsx}'],
    coverage: {
      provider: 'v8',
      include: ['src/**/*.{ts,tsx}'],
      exclude: [
        'src/**/*.test.{ts,tsx}',
        'src/**/test/**',
        'src/**/*.d.ts',
        // Entry points that only wire things together; covered by running the app.
        'src/renderer/src/main.tsx',
        'src/preload/index.ts'
      ],
      reporter: ['text', 'lcov']
    }
  }
})
