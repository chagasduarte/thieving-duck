// Regras do jogo com vários patos, ainda sem React e sem DOM.
// Cada pato é uma máquina de estados independente (maquina.ts); aqui só cuidamos do que
// é compartilhado: o cursor (só um pato o segura por vez), os patos novos e a pontuação.

import {
  CONFIG,
  estadoInicial,
  passo,
  pontoAleatorioNaTela,
  sortearEspera,
  type Entrada,
  type Estado,
  type EventoPato,
  type Fase,
} from './maquina'

export const CONFIG_JOGO = {
  maxPatos: 10,
  pontosPorFuga: 10,
}

export type Jogo = {
  patos: Estado[]
  tempoSemCaptura: number // segundos desde a última captura (ou desde o início)
  fugas: number // fugas acumuladas na rodada
}

/** Fases em que o pato está com o cursor roubado. */
export function estaSegurando(fase: Fase): boolean {
  return fase === 'arrastando' || fase === 'fugiu' || fase === 'voltando'
}

export function pontuacao(tempoSemCaptura: number, fugas: number): number {
  return Math.floor(tempoSemCaptura) + fugas * CONFIG_JOGO.pontosPorFuga
}

export function jogoInicial(tela: Entrada['tela'], aleatorio: () => number): Jogo {
  return { patos: [estadoInicial(tela, aleatorio)], tempoSemCaptura: 0, fugas: 0 }
}

/** Pato novo, entrando pela borda esquerda numa altura sorteada. */
export function novoPato(tela: Entrada['tela'], aleatorio: () => number): Estado {
  const base = estadoInicial(tela, aleatorio)
  return { ...base, pato: { x: -CONFIG.margemFora, y: aleatorio() * tela.altura } }
}

/** Outro pato pegou o cursor primeiro: este volta a passear. */
function desistir(pato: Estado, entrada: Entrada): Estado {
  return {
    ...pato,
    fase: 'passeando',
    tempoNaFase: 0,
    alvo: pontoAleatorioNaTela(entrada.tela, entrada.aleatorio),
    proximaCaca: sortearEspera(entrada.aleatorio),
  }
}

/** Fase que resume a situação, usada para a mensagem da tela. */
export function faseGeral(patos: Estado[]): Fase {
  const dono = patos.find(p => estaSegurando(p.fase))
  if (dono) return dono.fase
  if (patos.some(p => p.fase === 'perseguindo')) return 'perseguindo'
  if (patos.some(p => p.fase === 'assustado')) return 'assustado'
  return 'passeando'
}

export function passoJogo(jogo: Jogo, entrada: Entrada): { jogo: Jogo; eventos: EventoPato[] } {
  const eventos: EventoPato[] = []
  const donoAntes = jogo.patos.findIndex(p => estaSegurando(p.fase))

  let patos = jogo.patos.map(p => {
    const r = passo(p, entrada)
    eventos.push(...r.eventos)
    return r.estado
  })

  // Só um pato segura o cursor: quem já segurava continua; se ninguém segurava, vale o primeiro.
  const dono =
    donoAntes >= 0 && estaSegurando(patos[donoAntes]!.fase)
      ? donoAntes
      : patos.findIndex(p => estaSegurando(p.fase))

  if (dono >= 0) {
    patos = patos.map((p, i) =>
      i !== dono && (p.fase === 'perseguindo' || estaSegurando(p.fase)) ? desistir(p, entrada) : p,
    )
  }

  // Cada fuga traz um pato novo.
  const fugas = eventos.filter(e => e.tipo === 'Fuga').length
  for (let i = 0; i < fugas && patos.length < CONFIG_JOGO.maxPatos; i++) {
    patos.push(novoPato(entrada.tela, entrada.aleatorio))
  }

  return {
    jogo: {
      patos,
      // Enquanto o cursor está roubado o relógio fica zerado.
      tempoSemCaptura: dono >= 0 ? 0 : jogo.tempoSemCaptura + entrada.dt,
      fugas: jogo.fugas + fugas,
    },
    eventos,
  }
}
