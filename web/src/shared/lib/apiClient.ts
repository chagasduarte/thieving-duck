// Em desenvolvimento fica vazio e o proxy do Vite leva /api para a API local.
// Em produção, VITE_API_URL é definida no pipeline com a URL do App Service.
// Lembre: variáveis VITE_ entram no build e são públicas. Nunca coloque segredos aqui.
const BASE_URL = import.meta.env.VITE_API_URL ?? ''

export async function apiFetch<T>(caminho: string, init?: RequestInit): Promise<T> {
  const resposta = await fetch(`${BASE_URL}${caminho}`, {
    ...init,
    headers: { 'Content-Type': 'application/json', ...init?.headers },
  })
  if (!resposta.ok) throw new Error(`Erro ${resposta.status} em ${caminho}`)
  if (resposta.status === 204) return undefined as T
  const texto = await resposta.text()
  return (texto ? JSON.parse(texto) : undefined) as T
}
