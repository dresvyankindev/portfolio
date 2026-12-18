import React from 'react'
import Logo from './components/logo'
import dynamic from 'next/dynamic'

const Background = dynamic(() =>
  import('@paper-design/shaders-react').then((b) => b.MeshGradient)
)

export default function HomePage() {
  return (
    <main className="relative min-h-screen">
      <Background
        colors={['#080B10', '#0E131B', '#0A2530', '#0095FF', '#00FFE1']}
        distortion={0.8}
        swirl={0.2}
        grainMixer={0.2}
        grainOverlay={0.05}
        speed={0.4}
        scale={1}
        className="fixed inset-0 -z-10 h-full w-full opacity-50"
      />
    </main>
  )
}
