import { useEffect, useRef, useState } from 'react'

const reduceMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches

// 화면에 보이는 순간 0에서 value까지 ease-out으로 숫자를 올린다 (한 번만). 모션 줄이기 설정이면 바로 최종값.
export default function CountUp({ value, format = String, duration = 1200, delay = 0 }) {
  const ref = useRef(null)
  const [n, setN] = useState(() => (reduceMotion() ? value : 0))

  useEffect(() => {
    if (reduceMotion()) return setN(value)
    let raf
    const io = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return
      io.disconnect()
      const start = performance.now() + delay
      const tick = (now) => {
        const t = Math.min(Math.max((now - start) / duration, 0), 1)
        setN(Math.round(value * (1 - (1 - t) ** 3)))
        if (t < 1) raf = requestAnimationFrame(tick)
      }
      raf = requestAnimationFrame(tick)
    }, { threshold: 0.6 })
    io.observe(ref.current)
    return () => { io.disconnect(); cancelAnimationFrame(raf) }
  }, [value, duration, delay])

  return <span ref={ref}>{format(n)}</span>
}
