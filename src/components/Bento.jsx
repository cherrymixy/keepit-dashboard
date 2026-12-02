import styles from './Bento.module.css'
import CategoryShare from './CategoryShare.jsx'
import CategoryCards from './CategoryCards.jsx'
import MonthlySpending from './MonthlySpending.jsx'
import WeekdayPattern from './WeekdayPattern.jsx'
import PaymentMethods from './PaymentMethods.jsx'
import RecentSpending from './RecentSpending.jsx'

export default function Bento() {
  return (
    <main className={styles.bento}>
      <div className={styles.left}>
        <CategoryShare />
        <WeekdayPattern />
        <PaymentMethods />
      </div>
      <div className={styles.right}>
        <div className={styles.row}>
          <CategoryCards />
          <MonthlySpending />
        </div>
        <RecentSpending />
      </div>
    </main>
  )
}
