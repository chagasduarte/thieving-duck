import { useEffect, useState } from 'react'
import { PainelEstatisticas } from '../features/estatisticas/components/PainelEstatisticas'
import { useRegistrarEvento } from '../features/estatisticas/api/estatisticasApi'
import type { ContagemSessao } from '../features/estatisticas/types'
import { CursorFalso } from '../features/pato/components/CursorFalso'
import { Pato } from '../features/pato/components/Pato'
import { usePatoLadrao } from '../features/pato/hooks/usePatoLadrao'
import { pontuacao } from '../features/pato/logic/jogo'
import type { EventoPato, Fase } from '../features/pato/logic/maquina'
import styles from './App.module.css'

const MENSAGENS: Record<Fase, string> = {
  passeando: 'O pato está só passeando… por enquanto.',
  perseguindo: 'Corre! O pato quer o seu cursor!',
  arrastando: 'Ele pegou! Sacuda o mouse para se soltar!',
  fugiu: 'O pato levou o seu cursor embora.',
  voltando: 'Ufa, ele está devolvendo.',
  assustado: 'Você se soltou! O pato fugiu assustado.',
}

const consulta = (q: string) => typeof window !== 'undefined' && window.matchMedia?.(q).matches === true

// Mouse ou dedo: os dois "seguram" um cursor. No celular, o cursor vira uma marmita.
const temPonteiro = () => consulta('(pointer: fine), (pointer: coarse)')
const ehToque = () => consulta('(pointer: coarse)') && !consulta('(pointer: fine)')

export function App() {
  const [pausado, setPausado] = useState(() => !temPonteiro())
  const [sessao, setSessao] = useState<ContagemSessao>({ Roubo: 0, Resgate: 0, Fuga: 0 })
  const registrar = useRegistrarEvento()

  const aoAcontecerEvento = (evento: EventoPato) => {
    // Forma funcional: o novo valor depende do anterior.
    setSessao(anterior => ({ ...anterior, [evento.tipo]: anterior[evento.tipo] + 1 }))
    registrar.mutate(evento)
  }

  const { fase, placar, refDoPato, cursorRef, agitacaoRef } = usePatoLadrao({ pausado, onEvento: aoAcontecerEvento })

  // Esconde o cursor real enquanto o pato está solto. O cleanup devolve o cursor.
  useEffect(() => {
    if (pausado) return
    document.documentElement.classList.add('sem-cursor')
    return () => document.documentElement.classList.remove('sem-cursor')
  }, [pausado])

  return (
    <main className={styles.palco}>
      <header className={styles.cabecalho}>
        <h1 className={styles.titulo}>Pato Ladrão</h1>
        <p className={styles.subtitulo}>
          {!temPonteiro()
            ? 'Este pato precisa de um mouse ou de um dedo para brincar.'
            : ehToque()
              ? 'Fique de olho na sua marmita. Arraste o dedo.'
              : 'Fique de olho no seu cursor.'}
        </p>
      </header>

      <p className={styles.mensagem} role="status" aria-live="polite" data-fase={pausado ? 'pausado' : fase}>
        {pausado ? 'O pato está preso. Pode respirar.' : MENSAGENS[fase]}
      </p>

      <div className={styles.barraAgitacao} data-visivel={!pausado && fase === 'arrastando'}>
        <div ref={agitacaoRef} className={styles.barraProgresso} />
      </div>

      <PainelEstatisticas
        sessao={sessao}
        pontos={pontuacao(placar.segundos, placar.fugas)}
        segundos={placar.segundos}
        patos={placar.patos}
        pausado={pausado} onAlternarPausa={() => setPausado(p => !p)}
      />

      {!pausado && Array.from({ length: placar.patos }, (_, i) => <Pato key={i} ref={refDoPato(i)} />)}
      {!pausado && <CursorFalso ref={cursorRef} marmita={ehToque()} />}
    </main>
  )
}
