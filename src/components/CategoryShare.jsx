import useInView from '../useInView.js'
import card from './Card.module.css'
import styles from './CategoryShare.module.css'
import { month, categoryShare } from '../data/mock.js'
import { won } from '../utils.js'
import iconMore from '../assets/icon-more.svg'
import iconArrowUpRight from '../assets/icon-arrow-up-right.svg'

// Figma 도넛: 196px, 바깥 r 98 / 안쪽 r 72.5, 조각 사이 2.58°
const SIZE = 196
const R_OUT = 98
const R_IN = 72.5
const GAP = 2.58
// Figma에서 수동 배치된 % 라벨 위치 (도넛차트 프레임 기준)
const LABEL_POS = {
  food: { left: 287.78, top: 99 },
  shopping: { left: 92.78, top: 214 },
  transport: { left: 47.78, top: 73 },
  cafe: { left: 112.78, top: 10 },
}

const point = (r, deg) => {
  const rad = (deg * Math.PI) / 180
  return `${R_OUT + r * Math.sin(rad)} ${R_OUT - r * Math.cos(rad)}`
}
const slicePath = (from, to) => {
  const large = to - from > 180 ? 1 : 0
  return [
    `M ${point(R_OUT, from)}`,
    `A ${R_OUT} ${R_OUT} 0 ${large} 1 ${point(R_OUT, to)}`,
    `L ${point(R_IN, to)}`,
    `A ${R_IN} ${R_IN} 0 ${large} 0 ${point(R_IN, from)}`,
    'Z',
  ].join(' ')
}

export default function CategoryShare() {
  const { items, total } = categoryShare
  const [ref, inView] = useInView()
  const sweepTotal = 360 - GAP * items.length
  let cursor = GAP / 2
  const slices = items.map((item) => {
    const from = cursor
    const to = from + (sweepTotal * item.percent) / 100
    cursor = to + GAP
    return { ...item, d: slicePath(from, to) }
  })

  return (
    <section ref={ref} className={`${card.card} ${styles.card} ${inView ? styles.inView : ""}`}>
      <div className={card.header}>
        <div className={card.titles}>
          <p className={card.title}>카테고리 비중</p>
          <p className={card.subtitle}>{month.short} 총 지출 기준</p>
        </div>
        <div className={card.actions}>
          <button className={card.iconButton} aria-label="더보기"><img src={iconMore} alt="" /></button>
          <button className={card.iconButton} aria-label="자세히"><img src={iconArrowUpRight} alt="" /></button>
        </div>
      </div>

      <div className={styles.chart}>
        <svg className={styles.donut} width={SIZE} height={SIZE} viewBox={`0 0 ${SIZE} ${SIZE}`}>
          <defs>
            {items.map((item) => (
              <linearGradient key={item.id} id={`donut-${item.id}`} x1="0" y1="0" x2={SIZE} y2={SIZE} gradientUnits="userSpaceOnUse">
                <stop style={{ stopColor: `var(--color-${item.id}-from)` }} />
                <stop offset="1" style={{ stopColor: `var(--color-${item.id}-to)` }} />
              </linearGradient>
            ))}
          </defs>
          {slices.map((s) => (
            <path key={s.id} d={s.d} fill={`url(#donut-${s.id})`} />
          ))}
        </svg>
        {items.map((item) => (
          <p key={item.id} className={styles.percent} style={LABEL_POS[item.id]}>{item.percent}%</p>
        ))}
        <div className={styles.center}>
          <p className={styles.centerValue}>{won(total)}</p>
          <p className={styles.centerLabel}>총 지출</p>
        </div>
      </div>

      <ul className={styles.legend}>
        {items.map((item) => (
          <li key={item.id} className={styles.legendItem}>
            <span className={styles.legendName}>
              <span className={styles.dot} style={{ background: `var(--color-${item.id})` }} />
              {item.name}
            </span>
            <span className={styles.legendValue}>{won(item.amount)}</span>
          </li>
        ))}
      </ul>
    </section>
  )
}
