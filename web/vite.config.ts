import react from '@vitejs/plugin-react'
import { defineConfig } from 'vitest/config'

export default defineConfig({
  plugins: [react()],
  // Nome próprio para não bater com a pasta /assets do site que fica atrás do Worker (veja worker/index.ts)
  build: { assetsDir: 'pato-assets' },
  server: {
    // Em desenvolvimento, /api vai para a API .NET local (dotnet run na pasta api)
    proxy: {
      '/api': 'http://localhost:5080',
    },
  },
  test: {
    environment: 'jsdom',
    setupFiles: ['./src/test/setup.ts'],
  },
})
