import { useLayoutEffect, useRef, useState } from 'react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
gsap.registerPlugin(ScrollTrigger)
export const stops = ['Paris', 'About me', 'My work', 'Experience', 'Contact']
export type Route = { progress: number; direction: number; moving: boolean }
export function useRoute(enabled: boolean, initialStop: number) {
  const route = useRef<Route>({ progress: 0, direction: 1, moving: false }).current
  const [stop, setStop] = useState(0)
  const [moving, setMoving] = useState(false)
  function go(to: number) {
    const y = ((document.documentElement.scrollHeight - innerHeight) * Math.max(0, Math.min(4, to))) / 4
    window.scrollTo({
      top: y,
      behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth',
    })
  }
  useLayoutEffect(() => {
    if (!enabled) return
    const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches
    let timer: number
    const target = { value: 0 }
    const height = () => document.documentElement.scrollHeight - innerHeight
    const seek = (stop: number) => window.scrollTo({ top: (height() * stop) / 4, behavior: 'instant' })
    route.progress = initialStop
    setStop(initialStop)
    seek(initialStop)
    const tween = gsap.to(target, {
      value: 4,
      ease: 'none',
      scrollTrigger: {
        start: 0,
        end: () => 'max',
        scrub: reduced ? true : 0.42,
        snap: {
          snapTo: (fraction: number, self?: ScrollTrigger) => {
            // Let a single wheel notch or short swipe reach the next stop.
            // Treat rounding near a destination as settled so buttons never overshoot.
            const progress = fraction * (stops.length - 1)
            const near = Math.round(progress)
            if (Math.abs(progress - near) < 0.065) return near / (stops.length - 1)
            return (
              (self?.direction === -1 ? Math.floor(progress) : Math.ceil(progress)) / (stops.length - 1)
            )
          },
          delay: 0.18,
          duration: reduced ? 0.001 : { min: 0.18, max: 0.54 },
          inertia: false,
          directional: false,
        },
      },
      onUpdate() {
        const next = reduced ? Math.round(target.value) : target.value
        const d = next - route.progress
        if (Math.abs(d) < 0.00001) return
        route.progress = next
        route.direction = Math.sign(d)
        if (reduced) {
          setStop(next)
          return
        }
        route.moving = true
        setMoving(true)
        setStop(Math.round(target.value))
        clearTimeout(timer)
        timer = window.setTimeout(() => {
          route.moving = false
          setMoving(false)
        }, 140)
      },
    })
    function keyboard(e: KeyboardEvent) {
      if (e.altKey || e.metaKey || e.ctrlKey || document.querySelector('dialog[open]')) return
      if (e.target instanceof HTMLElement && e.target.closest('input,select,textarea,[contenteditable]'))
        return
      const current = Math.round(route.progress)
      const n = (
        {
          ArrowRight: current + 1,
          ArrowLeft: current - 1,
          Home: 0,
          End: 4,
          PageUp: current - 1,
          PageDown: current + 1,
        } as Record<string, number>
      )[e.key]
      if (n !== undefined) {
        e.preventDefault()
        go(n)
      }
    }
    function resize() {
      const current = Math.round(route.progress)
      ScrollTrigger.refresh()
      seek(current)
    }
    window.addEventListener('resize', resize)
    window.addEventListener('keydown', keyboard)
    ScrollTrigger.refresh()
    tween.progress(initialStop / 4)
    return () => {
      clearTimeout(timer)
      tween.scrollTrigger?.kill()
      tween.kill()
      window.removeEventListener('resize', resize)
      window.removeEventListener('keydown', keyboard)
      route.progress = 0
      route.moving = false
      setStop(0)
      setMoving(false)
      window.scrollTo(0, 0)
    }
  }, [enabled, route, initialStop])
  return { route, stop, go, moving }
}
