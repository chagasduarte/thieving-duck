import { describe, expect, it } from 'vitest'
import { CONFIG, passo, posicaoDoBico, saidaMaisProxima, type Entrada, type Estado } from './maquina'

const tela = { largura: 1000, altura: 600 }

function entrada(parcial: Partial<Entrada> = {}): Entrada {
  return {
    mouse: { x: 500, y: 300 },
    movimentoMouse: 0,
    tela,
    dt: 1 / 60,
    aleatorio: () => 0.5,
    ...parcial,
  }
}

function estado(parcial: Partial<Estado> = {}): Estado {
  return {
    fase: 'passeando',
    pato: { x: 200, y: 300 },
    direcao: 1,
    cursor: { x: 500, y: 300 },
    alvo: { x: 200, y: 300 },
    tempoNaFase: 0,
    tempoDaCaca: 0,
    proximaCaca: 5,
    agitacao: 0,
    ...parcial,
  }
}

describe('máquina do pato', () => {
  it('começa a perseguir quando acaba o tempo de passeio', () => {
    const { estado: novo } = passo(estado({ tempoNaFase: 4.99 }), entrada({ dt: 0.02 }))
    expect(novo.fase).toBe('perseguindo')
  })

  it('pega o cursor quando o bico encosta nele', () => {
    const mouse = { x: 500, y: 300 }
    // Pato posicionado com o bico quase na ponta do cursor
    const pato = { x: mouse.x - CONFIG.bico.x - 5, y: mouse.y - CONFIG.bico.y }
    const { estado: novo } = passo(estado({ fase: 'perseguindo', pato }), entrada({ mouse }))
    expect(novo.fase).toBe('arrastando')
  })

  it('solta o cursor e registra um resgate quando o mouse é sacudido o suficiente', () => {
    const { estado: novo, eventos } = passo(
      estado({ fase: 'arrastando', agitacao: CONFIG.agitacaoParaSoltar - 10, tempoNaFase: 1.2 }),
      entrada({ movimentoMouse: 50 }),
    )
    expect(novo.fase).toBe('assustado')
    expect(novo.cursor).toEqual({ x: 500, y: 300 })
    expect(eventos).toEqual([{ tipo: 'Resgate', duracaoMs: 1217 }])
  })

  it('registra um roubo quando chega à borda com o cursor', () => {
    const saida = { x: -CONFIG.margemFora, y: 300 }
    const { estado: novo, eventos } = passo(
      estado({ fase: 'arrastando', pato: { x: saida.x + 1, y: 300 }, alvo: saida, tempoDaCaca: 3 }),
      entrada(),
    )
    expect(novo.fase).toBe('fugiu')
    expect(eventos[0]?.tipo).toBe('Roubo')
  })

  it('desiste e registra uma fuga quando o cursor escapa por tempo demais', () => {
    const { estado: novo, eventos } = passo(
      estado({ fase: 'perseguindo', pato: { x: 0, y: 0 }, tempoNaFase: CONFIG.tempoParaDesistir, tempoDaCaca: 7 }),
      entrada({ mouse: { x: 900, y: 500 } }),
    )
    expect(novo.fase).toBe('passeando')
    expect(eventos[0]?.tipo).toBe('Fuga')
  })

  it('arrasta o cursor junto com o bico', () => {
    const { estado: novo } = passo(
      estado({ fase: 'arrastando', pato: { x: 300, y: 300 }, alvo: { x: -90, y: 300 } }),
      entrada(),
    )
    expect(novo.cursor).toEqual(posicaoDoBico(novo.pato, novo.direcao))
  })

  it('escolhe a saída pela borda mais próxima', () => {
    expect(saidaMaisProxima({ x: 950, y: 300 }, tela)).toEqual({ x: 1000 + CONFIG.margemFora, y: 300 })
    expect(saidaMaisProxima({ x: 400, y: 20 }, tela)).toEqual({ x: 400, y: -CONFIG.margemFora })
  })
})
