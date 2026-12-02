import { useEffect, useRef, useState } from 'react'

// 요소가 화면에 threshold 비율만큼 처음 보이면 true (한 번만)
export default function useInView(threshold = 0.4) {
  const ref = useRef(null)
  const [inView, setInView] = useState(false)

  useEffect(() => {
    const io = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return
      setInView(true)
      io.disconnect()
    }, { threshold })
    io.observe(ref.current)
    return () => io.disconnect()
  }, [threshold])

  return [ref, inView]
}
