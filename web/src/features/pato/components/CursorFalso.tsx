import type { Ref } from 'react'
import styles from './Pato.module.css'

type Props = { ref: Ref<HTMLDivElement> }

// O navegador não deixa um site mover o cursor de verdade.
// O truque: esconder o cursor real e desenhar este no lugar dele.
export function CursorFalso({ ref }: Props) {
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
