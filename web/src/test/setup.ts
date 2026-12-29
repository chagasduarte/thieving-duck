import '@testing-library/jest-dom/vitest'
import { cleanup } from '@testing-library/react'
import { afterEach, vi } from 'vitest'

// Sem `globals: true`, o Testing Library não limpa o DOM sozinho entre os testes.
afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
})
