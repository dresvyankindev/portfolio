'use client'
import React from 'react'
import dynamic from 'next/dynamic'
import Logo from './components/logo'
import { motion } from 'framer-motion'
import Button from './components/ui/button'
import { PiGithubLogoFill } from 'react-icons/pi'
import { RiTelegram2Fill } from 'react-icons/ri'
import AnonymousMessage from './components/anonymous-message'

const Background = dynamic(() =>
  import('@paper-design/shaders-react').then((b) => b.MeshGradient)
)

export default function HomePage() {
  return (
    <main className="relative flex min-h-dvh w-full flex-col justify-center px-4 py-10 sm:px-6 sm:py-12">
      <Background
        colors={['#080B10', '#0E131B', '#0A2530', '#0095FF', '#00FFE1']}
        distortion={0.8}
        swirl={0.2}
        grainMixer={0.1}
        grainOverlay={0.05}
        speed={0.4}
        scale={1}
        className="fixed inset-0 -z-10 h-full w-full opacity-50 mask-radial-at-center mask-radial-from-10% mask-radial-to-100%"
      />
      <div className="mx-auto flex w-full max-w-xl flex-col items-center">
        <span
          className="flex items-center justify-center gap-3 sm:gap-5 lg:gap-8 text-5xl sm:text-7xl lg:text-8xl font-medium"
        >
          <motion.span
            initial={{
              y: 50,
              opacity: 0,
            }}
            animate={{
              y: 0,
              opacity: 1,
            }}
            transition={{
              ease: [0, 0.6, 0.2, 1],
              duration: 1,
            }}
            className="shrink-0"
          >
            <Logo size={128} className="size-16 sm:size-28 lg:size-36" />
          </motion.span>
          <span className="flex leading-none">
            {
              'Denver'.split('').map((l, i) => (
                <motion.span
                  initial={{
                    y: 100,
                    opacity: 0,
                  }}
                  animate={{
                    y: 0,
                    opacity: 1,
                  }}
                  transition={{
                    ease: [0, 0.6, 0.2, 1],
                    duration: 0.5,
                    delay: 0.1 + i * 0.05
                  }}
                  key={i}
                >
                  {l}
                </motion.span>
              ))
            }
          </span>
        </span>
        <motion.div
          initial={{
            y: 50,
            opacity: 0,
          }}
          animate={{
            y: 0,
            opacity: 1,
          }}
          transition={{
            ease: [0, 0.6, 0.2, 1],
            duration: 1,
            delay: 0.3
          }}
          className="mt-8 sm:mt-10 grid w-full grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4"
        >
          <Button onClick={() => window.open('https://github.com/dresvyankindev', '_blank', 'noopener,noreferrer')} className="w-full h-max py-3.5 px-4 sm:py-4 sm:px-5 gap-3 justify-start sm:justify-center bg-surface/90 hover:bg-surface-elevated border border-border hover:border-border-strong" variant="ghost">
            <PiGithubLogoFill className="size-7 sm:size-8 shrink-0" />
            <span className="flex flex-col text-left leading-tight min-w-0">
              <span className="text-base sm:text-lg">Github</span>
              <span className="text-sm sm:text-base text-foreground/75 font-normal truncate">@dresvyankindev</span>
            </span>
          </Button>
          <Button onClick={() => window.open('https://t.me/Denvermn', '_blank', 'noopener,noreferrer')} className="w-full h-max py-3.5 px-4 sm:py-4 sm:px-5 gap-3 justify-start sm:justify-center bg-cyan-950/75 hover:bg-cyan-900/75 border border-cyan-800" variant="ghost">
            <RiTelegram2Fill className="size-7 sm:size-8 shrink-0" />
            <span className="flex flex-col text-left leading-tight min-w-0">
              <span className="text-base sm:text-lg">Telegram</span>
              <span className="text-sm sm:text-base text-foreground/75 font-normal truncate">@denvermn</span>
            </span>
          </Button>
        </motion.div>
        <motion.div
          initial={{
            y: 40,
            opacity: 0,
          }}
          animate={{
            y: 0,
            opacity: 1,
          }}
          transition={{
            ease: [0, 0.6, 0.2, 1],
            duration: 0.9,
            delay: 0.45
          }}
          className="mt-5 sm:mt-6 w-full"
        >
          <AnonymousMessage />
        </motion.div>
      </div>
    </main>
  )
}
