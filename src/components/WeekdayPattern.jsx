import card from './Card.module.css'
import styles from './WeekdayPattern.module.css'
import { weekdayPattern } from '../data/mock.js'
import iconChevronDown from '../assets/icon-chevron-down.svg'

const LEGEND = ['없음', '1만 원 미만', '1~3만 원', '3만 원 이상']

export default function WeekdayPattern() {
  const { periodLabel, insight, days, rows } = weekdayPattern
  return (
    <section className={card.card}>
      <div className={card.header}>
        <div className={card.titles}>
          <p className={card.title}>요일별 지출 패턴</p>
          <p className={card.subtitle}>{insight}</p>
        </div>
        <button className={styles.dropdown}>
          {periodLabel}
          <img src={iconChevronDown} alt="" />
        </button>
      </div>

      <div className={styles.legend}>
        {LEGEND.map((label, level) => (
          <span key={label} className={styles.legendItem}>
            <span className={styles.legendDot} style={{ background: `var(--color-level-${level})` }} />
            {label}
          </span>
        ))}
      </div>

      <div className={styles.grid}>
        {rows.map((row) => (
          <div key={row.name} className={styles.row}>
            <p className={styles.rowLabel}>{row.name}</p>
            {row.levels.map((level, i) => (
              <span key={days[i]} className={`${styles.dot} ${styles[`level${level}`]}`} />
            ))}
          </div>
        ))}
        <div className={styles.row}>
          <span className={styles.spacer} />
          {days.map((d) => <p key={d} className={styles.day}>{d}</p>)}
        </div>
      </div>
    </section>
  )
}
