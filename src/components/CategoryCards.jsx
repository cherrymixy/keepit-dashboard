import styles from './CategoryCards.module.css'
import { categoryBudgets } from '../data/mock.js'
import { won } from '../utils.js'
import iconFoodWhite from '../assets/icon-food-white.svg'
import iconCafe from '../assets/icon-cafe.svg'
import iconTransport from '../assets/icon-transport.svg'
import iconShopping from '../assets/icon-shopping.svg'

const ICONS = { food: iconFoodWhite, cafe: iconCafe, transport: iconTransport, shopping: iconShopping }

export default function CategoryCards() {
  return (
    <div className={styles.grid}>
      {categoryBudgets.map((c) => (
        <article key={c.id} className={`${styles.card} ${c.highlighted ? styles.highlighted : ''}`}>
          {c.highlighted && <div className={styles.gradient} aria-hidden="true" />}
          <div className={styles.top}>
            <p className={styles.name}>{c.name}</p>
            <span className={styles.icon}><img src={ICONS[c.id]} alt="" /></span>
          </div>
          <div className={styles.bottom}>
            <p className={styles.amount}>{won(c.spent)}</p>
            <div className={styles.meta}>
              <span className={styles.chip}>{c.usedPercent}%</span>
              <p className={styles.remaining}>{won(c.remaining)} 남음</p>
            </div>
          </div>
        </article>
      ))}
    </div>
  )
}
