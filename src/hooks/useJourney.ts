import { useCallback, useEffect, useRef, useState } from 'react'
import gsap from 'gsap'
import { findStop } from '../scenes/paris/plan'

/** studio → launch → flight → paris → entering → homeward → landing → studio */
export type Stage = 'studio' | 'launch' | 'flight' | 'paris' | 'entering' | 'homeward' | 'landing'
export type Place = 'studio' | 'tunnel' | 'paris'
export const placeOf = (stage: Stage): Place =>
  stage === 'flight' || stage === 'homeward'
    ? 'tunnel'
    : stage === 'paris' || stage === 'entering'
      ? 'paris'
      : 'studio'

// Every stop has a link of its own, so a visitor can share or reload it.
export const linkedStop = () => findStop(location.hash.slice(1))
const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches
const rest = { zoom: 0, flight: 0, flash: 0, enter: 0 }

export function useJourney(fallback: boolean) {
  const [stage, setStage] = useState<Stage>(() => (linkedStop() >= 0 ? 'paris' : 'studio'))
  const [initialStop, setInitialStop] = useState(() => Math.max(0, linkedStop()))
  const [visited, setVisited] = useState(false)
  const trip = useRef({ ...rest }).current
  // A second click can arrive before the first one has redrawn anything.
  const now = useRef(stage)
  now.current = stage
  const timeline = useRef<gsap.core.Timeline | null>(null)
  const awaited = useRef<Place | null>(null)
  const flash = useRef<HTMLDivElement>(null)

  const stop = useCallback(() => {
    timeline.current?.kill()
    timeline.current = null
    awaited.current = null
    Object.assign(trip, rest)
    if (flash.current) flash.current.style.opacity = '0'
  }, [trip])
  useEffect(() => stop, [stop])

  /** The flash stays up until the next scene has really been drawn. */
  const ready = useCallback((place: Place) => {
    if (awaited.current !== place) return
    awaited.current = null
    const tl = timeline.current
    requestAnimationFrame(() => requestAnimationFrame(() => tl?.resume()))
  }, [])
  function cut(tl: gsap.core.Timeline, next: Stage, change: Partial<typeof rest> = {}) {
    tl.to(trip, { flash: 1, duration: 0.36, ease: 'power1.in' }, '>-0.36')
      .call(() => {
        awaited.current = placeOf(next)
        tl.pause()
        Object.assign(trip, change)
        setStage(next)
      })
      .to(trip, { flash: 0, duration: 0.55, ease: 'power1.out' }, '+=0.02')
  }
  const begin = () =>
    (timeline.current = gsap.timeline({
      onUpdate: () => {
        if (flash.current) flash.current.style.opacity = String(trip.flash)
      },
    }))

  function enter(to: number) {
    stop()
    setInitialStop(to)
    setStage('paris')
  }
  function start() {
    if (stage !== 'studio') return
    if (fallback) return enter(0)
    stop()
    setInitialStop(0)
    setStage('launch')
    const tl = begin()
    if (!calm()) {
      tl.to(trip, { zoom: 1, duration: 2.1, ease: 'power3.inOut' }, 0.45)
      cut(tl, 'flight')
      tl.to(trip, { flight: 1, duration: 4.3, ease: 'sine.inOut' }, '<')
    }
    cut(tl, 'paris', { flight: 0 })
  }
  /** Through Aditi's front door and back out of the monitor. */
  function leave() {
    if (now.current !== 'paris') return
    setVisited(true)
    if (fallback || calm()) return home()
    stop()
    setStage('entering')
    const tl = begin()
    tl.to(trip, { enter: 1, duration: 6.2, ease: 'none' })
    cut(tl, 'homeward', { enter: 0 })
    tl.to(trip, { flight: 1, duration: 3.1, ease: 'sine.inOut' }, '<')
    cut(tl, 'landing', { flight: 0, zoom: 1 })
    tl.to(trip, { zoom: 0, duration: 2.3, ease: 'power3.inOut' }, '<').call(() => setStage('studio'))
  }
  function home() {
    stop()
    setStage('studio')
  }
  // Losing the renderer mid-sequence should land somewhere useful, not freeze.
  useEffect(() => {
    if (!fallback) return
    // The flash was waiting for a scene that will not be drawn for now.
    if (awaited.current) ready(awaited.current)
    if (stage === 'studio' || stage === 'paris') return
    stop()
    setStage(stage === 'launch' || stage === 'flight' ? 'paris' : 'studio')
  }, [fallback, stage, stop, ready])
  return { stage, trip, start, home, leave, flash, enter, ready, visited, initialStop }
}
