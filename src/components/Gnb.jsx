import styles from './Gnb.module.css'
import { user, menus } from '../data/mock.js'
import logo from '../assets/logo.svg'
import iconSearch from '../assets/icon-search.svg'
import iconBell from '../assets/icon-bell.svg'
import iconChevron from '../assets/icon-chevron-down-white.svg'

export default function Gnb() {
  return (
    <header className={styles.gnb}>
      <div className={styles.left}>
        <div className={styles.logo}>
          <img src={logo} alt="Keep(it)" />
        </div>
        <nav className={styles.menu}>
          {menus.map((m) => (
            <a key={m.label} className={m.active ? styles.menuActive : styles.menuItem}>
              {m.label}
            </a>
          ))}
        </nav>
      </div>
      <div className={styles.right}>
        <button className={styles.iconButton} aria-label="검색">
          <img src={iconSearch} alt="" />
        </button>
        <button className={styles.iconButton} aria-label="알림">
          <img src={iconBell} alt="" />
        </button>
        <button className={styles.profile}>
          <span className={styles.avatar}>{user.initial}</span>
          <span className={styles.profileText}>
            <span className={styles.name}>{user.name}</span>
            <span className={styles.email}>{user.email}</span>
          </span>
          <img src={iconChevron} alt="" />
        </button>
      </div>
    </header>
  )
}
