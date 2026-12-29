import type { Ref } from 'react'
import styles from './Pato.module.css'

type Props = { ref: Ref<HTMLDivElement> }

// React 19: `ref` chega como uma prop comum, sem forwardRef.
export function Pato({ ref }: Props) {
  return (
    <div ref={ref} className={styles.pato} data-fase="passeando" aria-hidden="true">
      <svg viewBox="0 0 120 100" width="120" height="100">
        <g className={styles.pernaA}>
          <line x1="44" y1="84" x2="44" y2="96" stroke="#f08a24" strokeWidth="4" strokeLinecap="round" />
          <path d="M44 96 L54 97" stroke="#f08a24" strokeWidth="4" strokeLinecap="round" />
        </g>
        <g className={styles.pernaB}>
          <line x1="60" y1="84" x2="60" y2="96" stroke="#e07a14" strokeWidth="4" strokeLinecap="round" />
          <path d="M60 96 L70 97" stroke="#e07a14" strokeWidth="4" strokeLinecap="round" />
        </g>
        <path d="M20 58 L6 46 L14 64 Z" fill="#e9b82f" />
        <ellipse cx="52" cy="66" rx="36" ry="22" fill="#f6c843" stroke="#d9a514" strokeWidth="2" />
        <ellipse className={styles.asa} cx="48" cy="62" rx="19" ry="11" fill="#e9b82f" />
        <path d="M74 52 Q80 42 84 40" stroke="#f6c843" strokeWidth="14" strokeLinecap="round" fill="none" />
        <circle cx="86" cy="36" r="17" fill="#f6c843" stroke="#d9a514" strokeWidth="2" />
        <path d="M99 31 Q112 34 110 38 Q112 42 99 44 Z" fill="#f08a24" stroke="#c96a12" strokeWidth="1.5" />
        <circle cx="91" cy="31" r="3.2" fill="#1f2937" />
        <circle cx="92" cy="30" r="1" fill="#ffffff" />
      </svg>
    </div>
  )
}
