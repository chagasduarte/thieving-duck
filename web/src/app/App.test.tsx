import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { App } from './App'

function renderizar() {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  return render(
    <QueryClientProvider client={queryClient}>
      <App />
    </QueryClientProvider>,
  )
}

describe('App', () => {
  beforeEach(() => {
    // Simula um aparelho sem mouse: o pato começa preso.
    vi.stubGlobal('matchMedia', (query: string) => ({ matches: false, media: query }))
    // Simula a API: o placar global vem do servidor.
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(
        new Response(JSON.stringify({ roubos: 42, resgates: 7, fugas: 3, rouboMaisRapidoMs: 2400 }), { status: 200 }),
      ),
    )
  })

  it('mostra o placar global vindo da API', async () => {
    renderizar()
    expect(await screen.findByText('42')).toBeInTheDocument()
    expect(screen.getByText('2.4 s')).toBeInTheDocument()
  })

  it('solta e prende o pato pelo botão', async () => {
    renderizar()
    expect(screen.getByRole('status')).toHaveTextContent('O pato está preso')

    await userEvent.click(screen.getByRole('button', { name: 'Soltar o pato' }))
    expect(screen.getByRole('status')).toHaveTextContent('passeando')

    await userEvent.click(screen.getByRole('button', { name: 'Prender o pato' }))
    expect(screen.getByRole('status')).toHaveTextContent('O pato está preso')
  })

  it('avisa quando a API está fora do ar', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('offline')))
    renderizar()
    expect(await screen.findByText(/API indisponível/)).toBeInTheDocument()
  })
})
