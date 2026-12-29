// Fica na frente do site: tudo passa direto para o servidor de verdade.
// Só quando ele está fora do ar é que o visitante recebe o jogo do pato.

type Env = { ASSETS: { fetch: (entrada: Request | URL | string) => Promise<Response> } }

/** Erros de servidor fora do ar. O 500 fica de fora: é bug da aplicação, não queda. */
const ERROS_FORA_DO_AR = [502, 503, 504, 520, 521, 522, 523, 524, 525, 526, 530]

/** Tempo máximo de espera pelo servidor ao abrir uma página. Sem isto, a tela fica em branco até a Cloudflare desistir. */
const ESPERA_MAXIMA_MS = 5000

/** Pasta do JS e do CSS do jogo (build.assetsDir no vite.config.ts). O nome não pode existir no seu site. */
const PASTA_DO_JOGO = '/pato-assets/'

const AVISO = `
<style>
  #fora-do-ar { position: fixed; left: 24px; bottom: 24px; z-index: 6; max-width: min(340px, calc(100vw - 372px));
    padding: 16px 18px; border-radius: 14px; background: #0f172a; color: #fff; font-size: 15px; line-height: 1.45 }
  #fora-do-ar p { margin: 0 }
  #fora-do-ar button { margin-top: 12px; padding: 10px 16px; border: 0; border-radius: 10px;
    background: #f6c843; color: #0f172a; font: inherit; font-weight: 700 }
  #fora-do-ar button:focus-visible { outline: 3px solid #93c5fd; outline-offset: 2px }
  @media (max-width: 720px) { #fora-do-ar { top: 128px; bottom: auto; right: 24px; max-width: none } }
</style>
<div id="fora-do-ar" role="status">
  <p>O site está fora do ar por alguns instantes. Enquanto ele não volta, cuidado com o pato.</p>
  <button type="button" hidden onclick="location.reload()">Entrar no site</button>
</div>
<script>
  (() => {
    const caixa = document.getElementById('fora-do-ar')
    const relogio = setInterval(async () => {
      if (document.hidden) return
      try {
        const r = await fetch(location.href, { method: 'HEAD', cache: 'no-store', headers: { Accept: 'text/html' } })
        if (r.status >= 500) return
        clearInterval(relogio)
        caixa.querySelector('p').textContent = 'O site voltou!'
        caixa.querySelector('button').hidden = false
      } catch {}
    }, 10000)
  })()
</script>
`

/** Busca no servidor, desistindo se ele não COMEÇAR a responder a tempo. Depois que começa, não há limite. */
async function buscarComLimite(request: Request): Promise<Response> {
  const controle = new AbortController()
  const relogio = setTimeout(() => controle.abort(), ESPERA_MAXIMA_MS)
  try {
    return await fetch(request, { signal: controle.signal })
  } finally {
    clearTimeout(relogio)
  }
}

async function paginaDoJogo(env: Env): Promise<Response> {
  const html = await (await env.ASSETS.fetch('https://assets.local/')).text()
  return new Response(html.replace('</body>', () => `${AVISO}</body>`), {
    status: 503, // avisa os buscadores que a queda é temporária
    headers: {
      'Content-Type': 'text/html; charset=utf-8',
      'Cache-Control': 'no-store',
      'Retry-After': '300',
    },
  })
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url)

    // No endereço *.workers.dev não há site por trás: mostra só o jogo.
    if (url.hostname.endsWith('.workers.dev') || url.pathname.startsWith(PASTA_DO_JOGO)) {
      return env.ASSETS.fetch(request)
    }

    const querPagina = request.headers.get('Accept')?.includes('text/html') ?? false
    // Só ao abrir páginas: envio de formulário, API e download podem demorar de verdade.
    const temLimite = querPagina && (request.method === 'GET' || request.method === 'HEAD')

    let resposta: Response | null = null
    try {
      resposta = await (temLimite ? buscarComLimite(request) : fetch(request))
    } catch {
      // Sem conexão ou sem resposta a tempo: segue como fora do ar.
    }
    if (resposta && !ERROS_FORA_DO_AR.includes(resposta.status)) return resposta

    // Imagens, scripts e chamadas de API recebem o erro normal, não uma página.
    if (!querPagina) {
      return resposta ?? new Response('Site fora do ar', { status: 503 })
    }
    return paginaDoJogo(env)
  },
}
