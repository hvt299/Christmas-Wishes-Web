'use client'

import { useEffect, useRef } from 'react'

export default function FestivalTrim() {
  const trim = useRef<HTMLSpanElement>(null)

  useEffect(() => {
    const node = trim.current
    if (!node) return
    node.dataset.variant = String(Math.floor(Math.random() * 4))
    node.style.setProperty('--trim-size', String(0.85 + Math.random() * 0.4))
  }, [])

  return <span aria-hidden="true" className="festival-trim" ref={trim} />
}
