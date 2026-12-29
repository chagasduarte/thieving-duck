// Lógica pura do pato: sem React e sem DOM.
// Cada chamada de `passo` recebe o estado atual e devolve o próximo estado,
// o que deixa as regras fáceis de testar.

export type Vetor = { x: number; y: number }

export type Fase =
  | 'passeando' // anda à toa pela tela
  | 'perseguindo' // corre atrás do cursor
  | 'arrastando' // segura o cursor pelo bico e leva para a borda
  | 'fugiu' // saiu da tela com o cursor
  | 'voltando' // volta para devolver o cursor
  | 'assustado' // levou um susto e foge sem o cursor

export type TipoEvento = 'Roubo' | 'Resgate' | 'Fuga'

export type EventoPato = { tipo: TipoEvento; duracaoMs: number }

export type Estado = {
  fase: Fase
  pato: Vetor // centro do pato
  direcao: 1 | -1 // 1 = olhando para a direita
  cursor: Vetor // ponta do cursor desenhado na tela
  alvo: Vetor // para onde o pato está indo
  tempoNaFase: number // segundos
  tempoDaCaca: number // segundos desde o início da perseguição
  proximaCaca: number // segundos de passeio até a próxima perseguição
  agitacao: number // pixels que o mouse se moveu durante o arrasto
}

export type Entrada = {
  mouse: Vetor
  movimentoMouse: number // pixels percorridos desde o quadro anterior
  tela: { largura: number; altura: number }
  dt: number // segundos desde o quadro anterior
  aleatorio: () => number // 0..1 (injetável para os testes)
}

export const CONFIG = {
  velocidadePasseio: 90,
  velocidadeCaca: 270,
  velocidadeArrasto: 170,
  velocidadeSusto: 460,
  distanciaParaPegar: 26,
  agitacaoParaSoltar: 2600,
  tempoParaDesistir: 7,
  esperaMinima: 3,
  esperaMaxima: 7,
  tempoForaDaTela: 1.6,
  margemFora: 90,
  margemDentro: 80,
  bico: { x: 50, y: -22 } as Vetor, // posição do bico em relação ao centro (olhando à direita)
}

export function posicaoDoBico(pato: Vetor, direcao: 1 | -1): Vetor {
  return { x: pato.x + CONFIG.bico.x * direcao, y: pato.y + CONFIG.bico.y }
}

export function distancia(a: Vetor, b: Vetor): number {
  return Math.hypot(a.x - b.x, a.y - b.y)
}

/** Move `de` em direção a `para`, no máximo `passo` pixels. */
export function mover(de: Vetor, para: Vetor, passo: number): { posicao: Vetor; chegou: boolean } {
  const d = distancia(de, para)
  if (d <= passo || d === 0) return { posicao: { ...para }, chegou: true }
  const fator = passo / d
  return {
    posicao: { x: de.x + (para.x - de.x) * fator, y: de.y + (para.y - de.y) * fator },
    chegou: false,
  }
}

/** Ponto fora da tela, na borda mais próxima de `p`. */
export function saidaMaisProxima(p: Vetor, tela: Entrada['tela']): Vetor {
  const m = CONFIG.margemFora
  const opcoes: Array<{ dist: number; ponto: Vetor }> = [
    { dist: p.x, ponto: { x: -m, y: p.y } },
    { dist: tela.largura - p.x, ponto: { x: tela.largura + m, y: p.y } },
    { dist: p.y, ponto: { x: p.x, y: -m } },
    { dist: tela.altura - p.y, ponto: { x: p.x, y: tela.altura + m } },
  ]
  return opcoes.reduce((a, b) => (b.dist < a.dist ? b : a)).ponto
}

export function pontoAleatorioNaTela(tela: Entrada['tela'], aleatorio: () => number): Vetor {
  const m = CONFIG.margemDentro
  return {
    x: m + aleatorio() * Math.max(1, tela.largura - 2 * m),
    y: m + aleatorio() * Math.max(1, tela.altura - 2 * m),
  }
}

export function sortearEspera(aleatorio: () => number): number {
  return CONFIG.esperaMinima + aleatorio() * (CONFIG.esperaMaxima - CONFIG.esperaMinima)
}

function direcaoPara(de: Vetor, para: Vetor, atual: 1 | -1): 1 | -1 {
  if (para.x - de.x > 1) return 1
  if (para.x - de.x < -1) return -1
  return atual
}

export function estadoInicial(tela: Entrada['tela'], aleatorio: () => number): Estado {
  const pato = { x: -CONFIG.margemFora, y: tela.altura * 0.75 }
  return {
    fase: 'passeando',
    pato,
    direcao: 1,
    cursor: { x: tela.largura / 2, y: tela.altura / 2 },
    alvo: pontoAleatorioNaTela(tela, aleatorio),
    tempoNaFase: 0,
    tempoDaCaca: 0,
    proximaCaca: sortearEspera(aleatorio),
    agitacao: 0,
  }
}

/** Avança a simulação um quadro. Devolve o novo estado e os eventos que aconteceram. */
export function passo(estado: Estado, entrada: Entrada): { estado: Estado; eventos: EventoPato[] } {
  const { dt, mouse, tela, aleatorio } = entrada
  const e: Estado = { ...estado, tempoNaFase: estado.tempoNaFase + dt }
  const eventos: EventoPato[] = []

  const irPara = (alvo: Vetor, velocidade: number) => {
    e.direcao = direcaoPara(e.pato, alvo, e.direcao)
    const r = mover(e.pato, alvo, velocidade * dt)
    e.pato = r.posicao
    return r.chegou
  }
  const mudarFase = (fase: Fase) => {
    e.fase = fase
    e.tempoNaFase = 0
  }

  switch (e.fase) {
    case 'passeando': {
      e.cursor = mouse
      if (irPara(e.alvo, CONFIG.velocidadePasseio)) e.alvo = pontoAleatorioNaTela(tela, aleatorio)
      if (e.tempoNaFase >= e.proximaCaca) {
        e.tempoDaCaca = 0
        mudarFase('perseguindo')
      }
      break
    }

    case 'perseguindo': {
      e.cursor = mouse
      e.tempoDaCaca += dt
      // O pato mira o próprio bico no cursor.
      const direcao = direcaoPara(e.pato, mouse, e.direcao)
      const alvo = { x: mouse.x - CONFIG.bico.x * direcao, y: mouse.y - CONFIG.bico.y }
      irPara(alvo, CONFIG.velocidadeCaca)
      if (distancia(posicaoDoBico(e.pato, e.direcao), mouse) <= CONFIG.distanciaParaPegar) {
        e.agitacao = 0
        e.alvo = saidaMaisProxima(e.pato, tela)
        mudarFase('arrastando')
      } else if (e.tempoNaFase >= CONFIG.tempoParaDesistir) {
        eventos.push({ tipo: 'Fuga', duracaoMs: Math.round(e.tempoDaCaca * 1000) })
        e.alvo = pontoAleatorioNaTela(tela, aleatorio)
        e.proximaCaca = sortearEspera(aleatorio)
        mudarFase('passeando')
      }
      break
    }

    case 'arrastando': {
      e.tempoDaCaca += dt
      e.agitacao += entrada.movimentoMouse
      if (e.agitacao >= CONFIG.agitacaoParaSoltar) {
        eventos.push({ tipo: 'Resgate', duracaoMs: Math.round(e.tempoNaFase * 1000) })
        e.cursor = mouse
        e.alvo = saidaMaisProxima(e.pato, tela)
        mudarFase('assustado')
        break
      }
      const chegou = irPara(e.alvo, CONFIG.velocidadeArrasto)
      e.cursor = posicaoDoBico(e.pato, e.direcao)
      if (chegou) {
        eventos.push({ tipo: 'Roubo', duracaoMs: Math.round(e.tempoDaCaca * 1000) })
        mudarFase('fugiu')
      }
      break
    }

    case 'fugiu': {
      e.cursor = posicaoDoBico(e.pato, e.direcao)
      if (e.tempoNaFase >= CONFIG.tempoForaDaTela) mudarFase('voltando')
      break
    }

    case 'voltando': {
      // Traz o cursor de volta até onde o mouse de verdade está.
      const direcao = direcaoPara(e.pato, mouse, e.direcao)
      const alvo = { x: mouse.x - CONFIG.bico.x * direcao, y: mouse.y - CONFIG.bico.y }
      irPara(alvo, CONFIG.velocidadeArrasto)
      e.cursor = posicaoDoBico(e.pato, e.direcao)
      if (distancia(e.cursor, mouse) <= CONFIG.distanciaParaPegar) {
        e.cursor = mouse
        e.alvo = pontoAleatorioNaTela(tela, aleatorio)
        e.proximaCaca = sortearEspera(aleatorio)
        mudarFase('passeando')
      }
      break
    }

    case 'assustado': {
      e.cursor = mouse
      if (irPara(e.alvo, CONFIG.velocidadeSusto)) {
        e.alvo = pontoAleatorioNaTela(tela, aleatorio)
        e.proximaCaca = sortearEspera(aleatorio) + 2
        mudarFase('passeando')
      }
      break
    }
  }

  return { estado: e, eventos }
}
