import styles from './BudgetBar.module.css'
import { month, budget, budgetSummary } from '../data/mock.js'
import { won } from '../utils.js'
import iconLeft from '../assets/icon-chevron-left.svg'
import iconRight from '../assets/icon-chevron-right.svg'
import iconEdit from '../assets/icon-edit.svg'
import iconArrowDown from '../assets/icon-arrow-down.svg'

export default function BudgetBar() {
  const percent = Math.round((budget.spent / budget.total) * 100)
  const { remaining, daysLeft, dailyRecommended, vsLastMonth } = budgetSummary

  return (
    <section className={styles.wrap}>
      <div className={styles.top}>
        <div className={styles.monthPicker}>
          <button className={styles.monthButton} aria-label="이전 달">
            <img src={iconLeft} alt="" />
          </button>
          <p className={styles.monthLabel}>{month.label}</p>
          <button className={`${styles.monthButton} ${styles.disabled}`} aria-label="다음 달" disabled>
            <img src={iconRight} alt="" />
          </button>
        </div>
        <button className={styles.editButton}>
          <img src={iconEdit} alt="" />
          예산 수정
        </button>
      </div>

      <div className={styles.amount}>
        <p className={styles.amountLabel}>{month.short} 예산</p>
        <p className={styles.amountValue}>{won(budget.spent)}</p>
        <p className={styles.amountLabel}>/ {won(budget.total)}</p>
      </div>

      <div className={styles.bar}>
        <div className={styles.used} style={{ width: `${percent}%` }}>
          <p className={styles.percent}>{percent}%</p>
        </div>
        <div className={styles.rest} />
      </div>

      <div className={styles.stats}>
        <div className={styles.stat}>
          <p className={styles.statLabel}>남은 금액</p>
          <p className={styles.statValue}>{won(remaining)}</p>
        </div>
        <div className={styles.stat}>
          <p className={styles.statLabel}>남은 기간</p>
          <p className={styles.statValue}>{daysLeft}일</p>
        </div>
        <div className={styles.stat}>
          <p className={styles.statLabel}>하루 권장 지출</p>
          <p className={styles.statValue}>{won(dailyRecommended)}</p>
        </div>
        <div className={styles.stat}>
          <p className={styles.statLabel}>지난달 같은 기간 대비</p>
          <div className={styles.compare}>
            <span className={styles.chip}>
              <img src={iconArrowDown} alt="" />
              {vsLastMonth.percent}%
            </span>
            <p className={styles.compareText}>{vsLastMonth.label}</p>
          </div>
        </div>
      </div>
    </section>
  )
}
