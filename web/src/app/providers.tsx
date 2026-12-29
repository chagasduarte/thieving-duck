import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import type { ReactNode } from 'react'

// Uma nova tentativa só: se a API estiver fora, o placar mostra o aviso rápido.
const queryClient = new QueryClient({ defaultOptions: { queries: { retry: 1 } } })

export function AppProviders({ children }: { children: ReactNode }) {
  return <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
}
