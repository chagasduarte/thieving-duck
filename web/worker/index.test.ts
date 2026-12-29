// @vitest-environment node
import { afterEach, describe, expect, it, vi } from 'vitest'
import worker from './index'

const env = {
  ASSETS: { fetch: vi.fn(async () => new Response('<html><body>JOGO</body></html>')) },
}

function pedir(url: string, accept = 'text/html') {
  return worker.fetch(new Request(url, { headers: { Accept: accept } }), env)
}

const servidorResponde = (status: number) =>
  vi.stubGlobal('fetch', vi.fn(async () => new Response('SITE', { status })))

describe('Worker na frente do site', () => {
  afterEach(() => vi.unstubAllGlobals())

  it.each([200, 404, 500])('repassa a resposta %i do servidor sem mexer', async status => {
    servidorResponde(status)
    const r = await pedir('https://exemplo.com/clientes')
    expect(r.status).toBe(status)
    expect(await r.text()).toBe('SITE')
  })

  it.each([502, 522, 530])('mostra o jogo quando o servidor dá %i', async status => {
    servidorResponde(status)
    const r = await pedir('https://exemplo.com/clientes')
    expect(r.status).toBe(503)
    const html = await r.text()
    expect(html).toContain('JOGO')
    expect(html).toContain('fora-do-ar')
  })

  it('mostra o jogo quando não consegue conectar', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('sem conexão')))
    expect(await (await pedir('https://exemplo.com/')).text()).toContain('JOGO')
  })

  describe('servidor que não responde', () => {
    const servidorMudo = () =>
      vi.stubGlobal(
        'fetch',
        vi.fn(
          (_: Request, init?: RequestInit) =>
            new Promise((_ok, falhar) => init?.signal?.addEventListener('abort', () => falhar(new Error('abortado')))),
        ),
      )
    afterEach(() => vi.useRealTimers())

    it('mostra o jogo depois de 5 segundos', async () => {
      vi.useFakeTimers()
      servidorMudo()
      const r = pedir('https://exemplo.com/')
      await vi.advanceTimersByTimeAsync(5000)
      expect(await (await r).text()).toContain('JOGO')
    })

    it('não limita chamadas de API', async () => {
      vi.useFakeTimers()
      servidorMudo()
      let terminou = false
      void pedir('https://exemplo.com/api/relatorio', 'application/json').then(() => (terminou = true))
      await vi.advanceTimersByTimeAsync(60_000)
      expect(terminou).toBe(false)
    })
  })

  it('não troca o erro de chamadas de API pelo jogo', async () => {
    servidorResponde(502)
    const r = await pedir('https://exemplo.com/api/clientes', 'application/json')
    expect(r.status).toBe(502)
    expect(await r.text()).toBe('SITE')
  })

  it.each(['https://exemplo.com/pato-assets/index.js', 'https://thieving-duck.conta.workers.dev/'])(
    'entrega %s sem consultar o servidor',
    async url => {
      servidorResponde(200)
      expect(await (await pedir(url)).text()).toContain('JOGO')
      expect(fetch).not.toHaveBeenCalled()
    },
  )
})
