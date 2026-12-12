// Smoke test + minimal template for a redesign mockup: the kept open button on a welcome screen, then a scrolling page.
import { StrictMode, useEffect, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { OpenButton, type OpenButtonTheme } from '../_shared/OpenButton'

// ?theme=test shows a themed button (squarer teal body, dark label, a teal wave) for checking the theme API.
const TEST_THEME: OpenButtonTheme | undefined = new URLSearchParams(location.search).get('theme') === 'test'
  ? { tint: '#0F6B66', fill: 0.85, text: '#FFF3C4', rim: '#FFD35A', rimAlpha: 0.9, radius: 16, size: 'lg', wave: ['#06403d', '#0f8a83', '#ffd35a', '#fff7dc'], tracking: 0.04, weight: 700 }
  : undefined
import { COUPLE, markQaReady, registerQa } from '../_shared/kit'
import './smoke.css'

function App() {
  const [open, setOpen] = useState(false)
  useEffect(() => {
    registerQa((p) => {
      window.scrollTo(0, p * (document.documentElement.scrollHeight - innerHeight))
    })
    markQaReady()
  }, [])
  return open ? (
    <main className="min-h-[300svh] bg-[#14070b] text-[#fff4e0]">
      <section className="flex h-[100svh] flex-col items-center justify-center gap-4">
        <img src={COUPLE.lagna} alt="" className="h-[60svh] w-auto" />
        <p className="text-2xl font-bold">The invitation opened</p>
      </section>
    </main>
  ) : (
    <main className="fixed inset-0 flex flex-col items-center justify-end bg-[#f6ead8] pb-16">
      <OpenButton onReveal={() => setOpen(true)} theme={TEST_THEME} />
    </main>
  )
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
