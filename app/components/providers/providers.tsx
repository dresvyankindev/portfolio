'use client'

import React, { useRef } from 'react'
import { TransitionRouter } from 'next-transition-router'
import { animate } from 'framer-motion'
import Header from '../header'

export function Providers({ children }: { children: React.ReactNode }) {
  const wrapperRef = useRef<HTMLDivElement>(null)

  return (
    <TransitionRouter
      auto
      leave={(next) => {
        if (!wrapperRef.current) {
          next()
          return
        }

        const controls = animate(
          wrapperRef.current,
          { opacity: [1, 0] },
          {
            duration: 0.5,
            ease: 'easeInOut',
            onComplete: next,
          }
        )

        return () => controls.stop()
      }}
      enter={(next) => {
        if (!wrapperRef.current) {
          next()
          return
        }

        const controls = animate(
          wrapperRef.current,
          { opacity: [0, 1] },
          {
            duration: 0.5,
            ease: 'easeInOut',
            onComplete: next,
          }
        )

        return () => controls.stop()
      }}
    >
      <Header />
      <div ref={wrapperRef} className="flex flex-1 flex-col pb-24 lg:pb-0">
        {children}
      </div>
    </TransitionRouter>
  )
}

export default Providers
