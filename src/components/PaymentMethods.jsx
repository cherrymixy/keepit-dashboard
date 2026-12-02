import card from './Card.module.css'
import styles from './PaymentMethods.module.css'
import { paymentMethods } from '../data/mock.js'
import iconCard from '../assets/icon-card.svg'
import iconPlus from '../assets/icon-plus.svg'
import iconContactless from '../assets/icon-contactless.svg'
import iconSync from '../assets/icon-sync.svg'

export default function PaymentMethods() {
  const { cards, syncLabel } = paymentMethods
  return (
    <section className={card.card}>
      <div className={`${card.header} ${styles.header}`}>
        <div className={styles.titleWrap}>
          <span className={styles.titleIcon}><img src={iconCard} alt="" /></span>
          <p className={card.title}>내 결제수단</p>
        </div>
        <button className={styles.addButton}>
          <img src={iconPlus} alt="" />
          연동 추가
        </button>
      </div>

      <div className={styles.list}>
        {cards.map((c) => (
          <article key={c.id} className={`${styles.card} ${styles[c.theme]}`}>
            {c.theme === 'blue' && <span className={styles.deco} aria-hidden="true" />}
            <div className={styles.cardTop}>
              <img src={iconContactless} alt="" />
              <span className={styles.badge}>연동됨</span>
            </div>
            <div className={styles.cardBottom}>
              <div className={styles.cardInfo}>
                <p className={styles.cardName}>{c.name}</p>
                <p className={styles.cardNumber}>{c.masked}</p>
              </div>
              <p className={styles.cardType}>{c.type}</p>
            </div>
          </article>
        ))}
      </div>

      <div className={styles.sync}>
        <p>{cards.length}개 연동, {syncLabel}</p>
        <button aria-label="동기화"><img src={iconSync} alt="" /></button>
      </div>
    </section>
  )
}
