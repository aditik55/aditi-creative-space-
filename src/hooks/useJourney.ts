import { useState, useRef, useEffect } from 'react'
import gsap from 'gsap'
export type Stage = 'studio' | 'launch' | 'flight' | 'paris'
export function useJourney(fallback: boolean) {
  const [stage, setStage] = useState<Stage>('studio')
  const [initialStop, setInitialStop] = useState(0)
  const trip = useRef({ zoom: 0, flight: 0, flash: 0 }).current
  const timeline = useRef<gsap.core.Timeline | null>(null)
  const flash = useRef<HTMLDivElement>(null)
  useEffect(
    () => () => {
      timeline.current?.kill()
    },
    [],
  )
  function work() {
    setInitialStop(2)
    setStage('paris')
  }
  useEffect(() => {
    if (fallback && (stage === 'launch' || stage === 'flight')) {
      timeline.current?.kill()
      if (flash.current) flash.current.style.opacity = '0'
      setStage('paris')
    }
  }, [fallback, stage])
  function start() {
    if (stage !== 'studio') return
    setInitialStop(0)
    if (fallback) {
      setStage('paris')
      return
    }
    setStage('launch')
    const reduced = fallback || matchMedia('(prefers-reduced-motion: reduce)').matches
    const tl = (timeline.current = gsap.timeline({
      onUpdate: () => {
        if (flash.current) flash.current.style.opacity = String(trip.flash)
      },
    }))
    if (!reduced) {
      tl.to(trip, { zoom: 1, duration: 2.1, ease: 'power3.inOut' }, 0.48)
        .to(trip, { flash: 1, duration: 0.39 }, 2.11)
        .call(() => setStage('flight'))
        .to(trip, { flash: 0, duration: 0.39 }, 2.65)
        .to(trip, { flight: 1, duration: 2.76, ease: 'none' }, 2.55)
        .to(trip, { flash: 1, duration: 0.48 }, 4.84)
    } else tl.to(trip, { flash: 1, duration: 0.22 })
    tl.call(() => setStage('paris')).to(trip, { flash: 0, duration: reduced ? 0.22 : 0.74, delay: 0.12 })
  }
  function home() {
    timeline.current?.kill()
    Object.assign(trip, { zoom: 0, flight: 0, flash: 0 })
    if (flash.current) flash.current.style.opacity = '0'
    setStage('studio')
  }
  return { stage, trip, start, home, flash, work, initialStop }
}
