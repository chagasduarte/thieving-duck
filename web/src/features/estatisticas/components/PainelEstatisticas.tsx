import { useState } from 'react'
import { useEstatisticas } from '../api/estatisticasApi'
import type { ContagemSessao } from '../types'
import styles from './PainelEstatisticas.module.css'

type Props = {
  sessao: ContagemSessao
  pontos: number
  segundos: number // tempo sem ser capturado
  patos: number
  pausado: boolean
  onAlternarPausa: () => void
}

function formatarSegundos(ms: number | null) {
  return ms === null ? '—' : `${(ms / 1000).toFixed(1)} s`
}

export function PainelEstatisticas({ sessao, pontos, segundos, patos, pausado, onAlternarPausa }: Props) {
  const { data, isError, isPending } = useEstatisticas()
  // Só vale no celular: lá o placar completo fica recolhido para não cobrir a tela.
  const [aberto, setAberto] = useState(false)

  return (
    <aside className={styles.painel} aria-label="Estatísticas do pato" data-aberto={aberto}>
      <h2 className={styles.titulo}>Placar</h2>

      <p className={styles.pontos}>
        <strong aria-label="Pontos">{pontos}</strong> pontos
      </p>
      <p className={styles.detalhe}>
        {segundos} s sem ser capturado · {patos} {patos === 1 ? 'pato' : 'patos'}
      </p>

      <div className={styles.detalhes}>
      <table className={styles.tabela}>
        <thead>
          <tr>
            <th scope="col"></th>
            <th scope="col">Você</th>
            <th scope="col">Todo mundo</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <th scope="row">Cursores roubados</th>
            <td>{sessao.Roubo}</td>
            <td>{data?.roubos ?? '—'}</td>
          </tr>
          <tr>
            <th scope="row">Resgates no braço</th>
            <td>{sessao.Resgate}</td>
            <td>{data?.resgates ?? '—'}</td>
          </tr>
          <tr>
            <th scope="row">Fugas do pato</th>
            <td>{sessao.Fuga}</td>
            <td>{data?.fugas ?? '—'}</td>
          </tr>
        </tbody>
      </table>

      <p className={styles.recorde}>
        Roubo mais rápido: <strong>{formatarSegundos(data?.rouboMaisRapidoMs ?? null)}</strong>
      </p>
      </div>

      {isPending && <p className={styles.aviso}>Carregando o placar…</p>}
      {isError && <p className={styles.aviso}>API indisponível: contando só a sua sessão.</p>}

      <div className={styles.acoes}>
        <button type="button" className={styles.botao} onClick={onAlternarPausa}>
          {pausado ? 'Soltar o pato' : 'Prender o pato'}
        </button>
        <button
          type="button"
          className={`${styles.botao} ${styles.botaoSecundario} ${styles.alternar}`}
          aria-expanded={aberto}
          onClick={() => setAberto(a => !a)}
        >
          {aberto ? 'Ocultar placar' : 'Ver placar'}
        </button>
      </div>
    </aside>
  )
}
