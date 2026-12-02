import card from './Card.module.css'
import styles from './RecentSpending.module.css'
import { recentSpending } from '../data/mock.js'
import { won } from '../utils.js'
import iconSearch from '../assets/icon-search-gray.svg'
import iconFilter from '../assets/icon-filter.svg'
import iconFood from '../assets/icon-food-16.svg'
import iconCafe from '../assets/icon-cafe-16.svg'
import iconTransport from '../assets/icon-transport-16.svg'
import iconShopping from '../assets/icon-shopping-16.svg'
import iconMore from '../assets/icon-more-row.svg'
import iconChevronRight from '../assets/icon-chevron-right-dark.svg'

const ICONS = { food: iconFood, cafe: iconCafe, transport: iconTransport, shopping: iconShopping }
const STATUS = {
  done: '승인 완료',
  check: '분류 확인 필요',
  canceled: '승인 취소',
}

export default function RecentSpending() {
  const { rows, monthCount, shownCount } = recentSpending
  return (
    <section className={`${card.card} ${styles.card}`}>
      <div className={styles.body}>
        <div className={styles.header}>
          <p className={card.title}>최근 지출</p>
          <div className={styles.tools}>
            <label className={styles.search}>
              <img src={iconSearch} alt="" />
              <input placeholder="사용처 검색" />
            </label>
            <button className={styles.filter}>
              필터
              <img src={iconFilter} alt="" />
            </button>
          </div>
        </div>

        <div className={styles.table}>
          <div className={styles.headRow}>
            <p className={styles.colMerchant}>사용처</p>
            <p className={styles.colCategory}>카테고리</p>
            <p className={styles.colMethod}>결제수단</p>
            <p className={styles.colAmount}>금액</p>
            <span className={styles.colGap} />
            <p className={styles.colStatus}>상태</p>
            <p className={styles.colDate}>일시</p>
            <span className={styles.colHeadEnd} />
          </div>
          {rows.map((r) => (
            <div key={r.id} className={styles.row}>
              <div className={styles.colMerchant}>
                <span className={styles.rowIcon}><img src={ICONS[r.category]} alt="" /></span>
                <p className={styles.merchant}>{r.merchant}</p>
              </div>
              <p className={styles.colCategory}>{r.categoryName}</p>
              <p className={styles.colMethod}>{r.method}</p>
              <p className={`${styles.colAmount} ${styles.amount} ${r.status === 'canceled' ? styles.canceled : ''}`}>{won(r.amount)}</p>
              <span className={styles.colGap} />
              <div className={styles.colStatus}>
                <span className={styles.statusDot} style={{ background: `var(--color-status-${r.status})` }} />
                <p className={styles.statusText}>{STATUS[r.status]}</p>
              </div>
              <p className={styles.colDate}>{r.datetime}</p>
              <button className={styles.more} aria-label="더보기"><img src={iconMore} alt="" /></button>
            </div>
          ))}
        </div>
      </div>

      <div className={styles.footer}>
        <p>이번 달 {monthCount}건 중 최근 {shownCount}건</p>
        <a className={styles.viewAll}>
          전체 내역 보기
          <img src={iconChevronRight} alt="" />
        </a>
      </div>
    </section>
  )
}
