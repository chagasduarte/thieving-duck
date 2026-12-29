import { useCallback, useEffect, useEffectEvent, useRef, useState } from 'react'
import { estaSegurando, faseGeral, jogoInicial, passoJogo, type Jogo } from '../logic/jogo'
import { CONFIG, type Estado, type EventoPato, type Fase } from '../logic/maquina'

type Opcoes = {
  pausado: boolean
  onEvento: (evento: EventoPato) => void
}

/** O que a tela mostra do jogo. Só muda uma vez por segundo, ou quando nasce um pato. */
export type Placar = { segundos: number; fugas: number; patos: number }

const PLACAR_ZERADO: Placar = { segundos: 0, fugas: 0, patos: 1 }

function desenharPato(el: HTMLDivElement, e: Estado) {
  el.style.transform = `translate(${e.pato.x - 60}px, ${e.pato.y - 60}px) scaleX(${e.direcao})`
  el.dataset.fase = e.fase
}

/**
 * Liga a máquina de estados dos patos ao navegador.
 *
 * A posição dos patos muda 60 vezes por segundo. Se isso fosse estado do React,
 * o componente renderizaria 60 vezes por segundo. Por isso o jogo fica numa ref e o
 * loop escreve direto no estilo dos elementos; só a FASE, o PLACAR (1 vez por segundo)
 * e a QUANTIDADE de patos são estado do React, porque alteram o que a tela mostra.
 */
export function usePatoLadrao({ pausado, onEvento }: Opcoes) {
  const patosRef = useRef<(HTMLDivElement | null)[]>([])
  const jogoRef = useRef<Jogo | null>(null)
  const cursorRef = useRef<HTMLDivElement>(null)
  const agitacaoRef = useRef<HTMLDivElement>(null)
  const [fase, setFase] = useState<Fase>('passeando')
  const [placar, setPlacar] = useState<Placar>(PLACAR_ZERADO)

  // useEffectEvent (React 19.2): sempre enxerga o onEvento mais recente,
  // sem precisar entrar no array de dependências do efeito.
  const emitir = useEffectEvent((evento: EventoPato) => onEvento(evento))

  // Ref de callback por pato: um pato recém-criado já nasce posicionado, sem piscar na tela.
  const refDoPato = useCallback(
    (indice: number) => (el: HTMLDivElement | null) => {
      patosRef.current[indice] = el
      const estado = jogoRef.current?.patos[indice]
      if (el && estado) desenharPato(el, estado)
    },
    [],
  )

  useEffect(() => {
    if (pausado) return

    const tela = () => ({ largura: window.innerWidth, altura: window.innerHeight })
    const mouse = { x: window.innerWidth / 2, y: window.innerHeight / 2 }
    let movimento = 0
    let jogo = jogoInicial(tela(), Math.random)
    jogoRef.current = jogo
    let ultimoQuadro = performance.now()
    let idQuadro = 0

    const aoMoverMouse = (ev: PointerEvent) => {
      movimento += Math.hypot(ev.clientX - mouse.x, ev.clientY - mouse.y)
      mouse.x = ev.clientX
      mouse.y = ev.clientY
    }

    const quadro = (agora: number) => {
      const dt = Math.min((agora - ultimoQuadro) / 1000, 0.05) // evita saltos ao trocar de aba
      ultimoQuadro = agora

      const resultado = passoJogo(jogo, {
        mouse: { ...mouse },
        movimentoMouse: movimento,
        tela: tela(),
        dt,
        aleatorio: Math.random,
      })
      movimento = 0
      jogo = resultado.jogo
      jogoRef.current = jogo
      resultado.eventos.forEach(emitir)

      const faseAtual = faseGeral(jogo.patos)
      setFase(faseAtual) // o React ignora quando o valor não mudou

      const segundos = Math.floor(jogo.tempoSemCaptura)
      setPlacar(anterior =>
        anterior.segundos === segundos && anterior.fugas === jogo.fugas && anterior.patos === jogo.patos.length
          ? anterior
          : { segundos, fugas: jogo.fugas, patos: jogo.patos.length },
      )

      // Escreve direto no DOM: sem renderização do React a cada quadro.
      jogo.patos.forEach((estado, i) => {
        const el = patosRef.current[i]
        if (el) desenharPato(el, estado)
      })

      const dono = jogo.patos.find(p => p.fase === 'arrastando')
      const cursorDoPato = jogo.patos.find(p => estaSegurando(p.fase))
      if (cursorRef.current) {
        const c = cursorDoPato?.cursor ?? mouse
        cursorRef.current.style.transform = `translate(${c.x}px, ${c.y}px)`
      }
      if (agitacaoRef.current) {
        const progresso = dono ? dono.agitacao / CONFIG.agitacaoParaSoltar : 0
        agitacaoRef.current.style.transform = `scaleX(${Math.min(progresso, 1)})`
      }

      idQuadro = requestAnimationFrame(quadro)
    }

    // No toque, encostar o dedo já posiciona o cursor (sem contar como sacudida).
    const aoTocar = (ev: PointerEvent) => {
      mouse.x = ev.clientX
      mouse.y = ev.clientY
    }

    window.addEventListener('pointermove', aoMoverMouse)
    window.addEventListener('pointerdown', aoTocar)
    idQuadro = requestAnimationFrame(quadro)

    // Cleanup: sem ele, cada nova execução do efeito deixaria um loop e um listener a mais.
    return () => {
      cancelAnimationFrame(idQuadro)
      window.removeEventListener('pointermove', aoMoverMouse)
      window.removeEventListener('pointerdown', aoTocar)
      jogoRef.current = null
      setFase('passeando')
      setPlacar(PLACAR_ZERADO)
    }
  }, [pausado])

  return { fase, placar, refDoPato, cursorRef, agitacaoRef }
}
