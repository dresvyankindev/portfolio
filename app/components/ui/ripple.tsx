'use client'

import React, { useCallback, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'

export interface RippleItem {
  key: number
  x: number
  y: number
  size: number
}

export interface RippleProps {
  ripples: RippleItem[]
  color?: string
  duration?: number
}

export function useRipple() {
  const [ripples, setRipples] = useState<RippleItem[]>([])
  const nextKey = useRef(0)

  const onPointerDown = useCallback((event: React.PointerEvent<HTMLElement>) => {
    if (event.pointerType === 'mouse' && event.button !== 0) return

    const rect = event.currentTarget.getBoundingClientRect()
    const clickX = event.clientX - rect.left
    const clickY = event.clientY - rect.top
    const maxX = Math.max(clickX, rect.width - clickX)
    const maxY = Math.max(clickY, rect.height - clickY)
    const radius = Math.hypot(maxX, maxY)
    const size = Math.ceil(radius * 2)
    const x = clickX - size / 2
    const y = clickY - size / 2

    setRipples((prev) => [
      ...prev,
      {
        key: nextKey.current++,
        x,
        y,
        size,
      },
    ])
  }, [])

  const onRelease = useCallback(() => {
    setRipples((prev) => (prev.length > 0 ? [] : prev))
  }, [])

  return { ripples, onPointerDown, onRelease }
}

export function Ripple({
  ripples,
  color = 'currentColor',
  duration = 0.45,
}: RippleProps) {
  return (
    <span
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 overflow-hidden rounded-[inherit]"
    >
      <AnimatePresence>
        {ripples.map((ripple) => (
          <motion.span
            key={ripple.key}
            initial={{ scale: 0, opacity: 0.3 }}
            animate={{ scale: 1, opacity: 0.22 }}
            exit={{
              scale: 1,
              opacity: 0,
              transition: { duration: 0.35, ease: 'easeOut' },
            }}
            transition={{ duration, ease: [0.22, 1, 0.36, 1] }}
            style={{
              position: 'absolute',
              left: ripple.x,
              top: ripple.y,
              width: ripple.size,
              height: ripple.size,
              borderRadius: '9999px',
              backgroundColor: color,
              pointerEvents: 'none',
            }}
          />
        ))}
      </AnimatePresence>
    </span>
  )
}

export default Ripple
