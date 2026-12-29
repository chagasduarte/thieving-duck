import type { Ref } from 'react'
import styles from './Pato.module.css'

type Props = { ref: Ref<HTMLDivElement>; marmita?: boolean }

// O navegador não deixa um site mover o cursor de verdade.
// O truque: esconder o cursor real e desenhar este no lugar dele.
export function CursorFalso({ ref, marmita = false }: Props) {
  // No celular não existe cursor: o "cursor" é o dedo, e o pato rouba uma marmita.
  if (marmita) {
    return (
      <div ref={ref} className={`${styles.cursor} ${styles.marmita}`} aria-hidden="true">
        <svg viewBox="0 0 40 36" width="40" height="36">
          <path d="M12 9 Q12 3 20 3 Q28 3 28 9" fill="none" stroke="#475569" strokeWidth="2.5" strokeLinecap="round" />
          <rect x="3" y="9" width="34" height="9" rx="3" fill="#94a3b8" stroke="#475569" strokeWidth="1.8" />
          <rect x="3" y="18" width="34" height="15" rx="3" fill="#ef4444" stroke="#991b1b" strokeWidth="1.8" />
          <rect x="17" y="13" width="6" height="7" rx="1.5" fill="#facc15" stroke="#a16207" strokeWidth="1.2" />
          <line x1="8" y1="24" x2="32" y2="24" stroke="#fecaca" strokeWidth="1.6" strokeLinecap="round" />
        </svg>
      </div>
    )
  }
  return (
    <div ref={ref} className={styles.cursor} aria-hidden="true">
      <svg viewBox="0 0 20 28" width="20" height="28">
        <path
          d="M2 2 L2 22 L7.5 17 L11 25 L14.5 23.5 L11 15.5 L18 15.5 Z"
          fill="#ffffff"
          stroke="#111827"
          strokeWidth="1.6"
          strokeLinejoin="round"
        />
      </svg>
    </div>
  )
}
