import { describe, expect, it } from 'vitest'
import { CONFIG, estadoInicial, type Entrada, type Estado } from './maquina'
import { CONFIG_JOGO, passoJogo, pontuacao, type Jogo } from './jogo'

const tela = { largura: 1000, altura: 600 }

function entrada(parcial: Partial<Entrada> = {}): Entrada {
  return { mouse: { x: 500, y: 300 }, movimentoMouse: 0, tela, dt: 1 / 60, aleatorio: () => 0.5, ...parcial }
}

function pato(parcial: Partial<Estado> = {}): Estado {
  return { ...estadoInicial(tela, () => 0.5), pato: { x: 200, y: 300 }, proximaCaca: 5, ...parcial }
}

const desistindo = () =>
  pato({ fase: 'perseguindo', pato: { x: 0, y: 0 }, tempoNaFase: CONFIG.tempoParaDesistir, tempoDaCaca: 7 })

describe('jogo com vários patos', () => {
  it('cada fuga acrescenta um pato e soma uma fuga', () => {
    const jogo: Jogo = { patos: [desistindo()], tempoSemCaptura: 3, fugas: 0 }
    const { jogo: novo, eventos } = passoJogo(jogo, entrada({ mouse: { x: 900, y: 500 } }))
    expect(eventos.map(e => e.tipo)).toEqual(['Fuga'])
    expect(novo.patos).toHaveLength(2)
    expect(novo.fugas).toBe(1)
  })

  it('não passa do limite de patos', () => {
    const patos = [desistindo(), ...Array.from({ length: CONFIG_JOGO.maxPatos - 1 }, () => pato())]
    const { jogo: novo } = passoJogo({ patos, tempoSemCaptura: 0, fugas: 0 }, entrada({ mouse: { x: 900, y: 500 } }))
    expect(novo.patos).toHaveLength(CONFIG_JOGO.maxPatos)
  })

  it('conta o tempo sem captura e zera quando o cursor é roubado', () => {
    const livre = passoJogo({ patos: [pato()], tempoSemCaptura: 4, fugas: 0 }, entrada({ dt: 0.5 }))
    expect(livre.jogo.tempoSemCaptura).toBeCloseTo(4.5)

    const mouse = { x: 500, y: 300 }
    const pegando = pato({ fase: 'perseguindo', pato: { x: mouse.x - CONFIG.bico.x - 5, y: mouse.y - CONFIG.bico.y } })
    const preso = passoJogo({ patos: [pegando], tempoSemCaptura: 4, fugas: 2 }, entrada({ mouse }))
    expect(preso.jogo.patos[0]!.fase).toBe('arrastando')
    expect(preso.jogo.tempoSemCaptura).toBe(0)
    expect(preso.jogo.fugas).toBe(2) // as fugas não se perdem
  })

  it('só um pato segura o cursor: o outro desiste', () => {
    const mouse = { x: 500, y: 300 }
    const pegando = () => pato({ fase: 'perseguindo', pato: { x: mouse.x - CONFIG.bico.x - 5, y: mouse.y - CONFIG.bico.y } })
    const { jogo } = passoJogo({ patos: [pegando(), pegando()], tempoSemCaptura: 0, fugas: 0 }, entrada({ mouse }))
    expect(jogo.patos.map(p => p.fase)).toEqual(['arrastando', 'passeando'])
  })

  it('pontuação combina segundos sem captura e fugas', () => {
    expect(pontuacao(12.9, 3)).toBe(12 + 3 * CONFIG_JOGO.pontosPorFuga)
  })
})
