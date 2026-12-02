import styles from './App.module.css'
import Gnb from './components/Gnb.jsx'
import Hero from './components/Hero.jsx'
import Bento from './components/Bento.jsx'

export default function App() {
  return (
    <div className={styles.page}>
      <div className={styles.heroBg} aria-hidden="true">
        <div className={styles.sheet} />
      </div>
      <div className={styles.content}>
        <Gnb />
        <Hero />
        <Bento />
      </div>
    </div>
  )
}
