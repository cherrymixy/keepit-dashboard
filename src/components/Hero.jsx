import styles from './Hero.module.css'
import { user, today, month, budget } from '../data/mock.js'
import { won } from '../utils.js'
import iconSync from '../assets/icon-sync-white.svg'
import BudgetBar from './BudgetBar.jsx'
import CountUp from './CountUp.jsx'

export default function Hero() {
  return (
    <section className={styles.hero}>
      <div className={styles.header}>
        <div className={styles.meta}>
          <p>{today.dateLabel}</p>
          <p className={styles.divider}>|</p>
          <div className={styles.sync}>
            <img src={iconSync} alt="" />
            <p>{today.syncLabel}</p>
          </div>
        </div>
        <h1 className={styles.headline}>
          <span className={styles.line}>{user.nickname}님, {month.short}엔</span>
          <span className={styles.line}>
            <span className={styles.strong}><CountUp value={budget.spent} format={won} delay={120} /></span> 썼어요
          </span>
        </h1>
      </div>
      <BudgetBar />
    </section>
  )
}
