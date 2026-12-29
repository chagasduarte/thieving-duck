import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { apiFetch } from '../../../shared/lib/apiClient'
import type { EventoPato } from '../../pato/logic/maquina'

export type Estatisticas = {
  roubos: number
  resgates: number
  fugas: number
  rouboMaisRapidoMs: number | null
}

const chave = ['estatisticas']

/** Estado do servidor fica no TanStack Query, não em useState: ele cuida de cache, loading e erro. */
export function useEstatisticas() {
  return useQuery({
    queryKey: chave,
    queryFn: () => apiFetch<Estatisticas>('/api/estatisticas'),
    refetchInterval: 15_000,
  })
}

export function useRegistrarEvento() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (evento: EventoPato) =>
      apiFetch<void>('/api/eventos', { method: 'POST', body: JSON.stringify(evento) }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: chave }),
  })
}
