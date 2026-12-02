import useInView from '../useInView.js'
import card from './Card.module.css'
import styles from './MonthlySpending.module.css'
import { monthlySpending } from '../data/mock.js'
import iconArrowUpRight from '../assets/icon-arrow-up-right.svg'

// Figma 누적막대차트 좌표: 0선 y=147.97, 60만 선 y=27.33, 플롯 x=36.09 / 폭 261.658
const BASE_Y = 147.97
const TOP_Y = 27.33
const PLOT_X = 36.09
const PLOT_W = 261.658
const BAR_W = 23.459

export default function MonthlySpending() {
  const { months, axisMax, axisStep, budget } = monthlySpending
  const [ref, inView] = useInView()
  const pxPerWon = (BASE_Y - TOP_Y) / axisMax
  const y = (won) => BASE_Y - won * pxPerWon
  const colW = PLOT_W / months.length
  const ticks = []
  for (let v = 0; v <= axisMax; v += axisStep) ticks.push(v)

  return (
    <section ref={ref} className={`${card.card} ${styles.card} ${inView ? styles.inView : ""}`}>
      <div className={card.header}>
        <div className={card.titles}>
          <p className={card.title}>월별 지출</p>
          <p className={card.subtitle}>최근 {months.length}개월</p>
        </div>
        <button className={card.iconButton} aria-label="자세히"><img src={iconArrowUpRight} alt="" /></button>
      </div>

      <div className={styles.legend}>
        <span className={styles.legendItem}><span className={styles.swatchEssential} />필수 (식비, 교통)</span>
        <span className={styles.legendItem}><span className={styles.swatchOptional} />선택 (카페, 쇼핑)</span>
      </div>

      <div className={styles.panel}>
        <div className={styles.chart}>
          {ticks.map((v) => (
            <div key={v}>
              <div className={styles.grid} style={{ top: y(v) }} />
              <p className={styles.tick} style={{ top: y(v) - 6.77 }}>{v === 0 ? '0' : `${v / 10000}만`}</p>
            </div>
          ))}
          <svg className={styles.budgetLine} style={{ top: y(budget) - 0.68 }} width={PLOT_W} height="1.3534">
            <line x1="0" y1="0.6767" x2={PLOT_W} y2="0.6767" strokeDasharray="3.634 3.634" strokeDashoffset="1.817" />
          </svg>
          <p className={styles.budgetLabel} style={{ top: y(budget) - 14.44 }}>예산</p>
          {months.map((m, i) => {
            const left = PLOT_X + colW * i + (colW - BAR_W) / 2
            return (
              <div key={m.label} className={styles.col} style={{ '--i': i }}>
                <div className={styles.essential} style={{ left, top: y(m.essential), height: m.essential * pxPerWon }} />
                <div className={styles.optional} style={{ left, top: y(m.essential + m.optional), height: m.optional * pxPerWon }} />
                <p className={m.current ? styles.monthCurrent : styles.month} style={{ left: PLOT_X + colW * i, width: colW }}>{m.label}</p>
              </div>
            )
          })}
        </div>
      </div>
    </section>
  )
}
