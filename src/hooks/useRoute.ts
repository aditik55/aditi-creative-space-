import { useCallback, useLayoutEffect, useRef, useState, type RefObject } from 'react'
import gsap from 'gsap'
import { last, legBetween, legFrom, places, type Leg } from '../scenes/paris/plan'

/** How Aditi gets about, in metres and seconds. Tune her walk here. */
export const pace = {
  /** Her steady walking speed, and the length of one step at that speed. */
  cruise: 2.3,
  step: 0.9,
  /** Time to reach that speed, and again to stop. */
  ramp: 0.7,
  /** The longest walk shown from start to end. Beyond it, light bridges the middle. */
  longest: 13,
  /** What remains visible of a longer walk: setting off, and arriving. */
  leaving: 2.5,
  arriving: 3.5,
  /** Impatient scrolling or tapping speeds a walk up by this much. */
  hurry: 1.3,
}
/** Share of the way covered at time t (0 to 1), when speeding up and slowing down take these shares of it. */
export function glide(t: number, up: number, down: number) {
  const top = 1 / (1 - (up + down) / 2)
  const ramp = (u: number, r: number) => u / 2 - (r * Math.sin((Math.PI * u) / r)) / (2 * Math.PI)
  if (t < up) return top * ramp(t, up)
  if (t > 1 - down) return 1 - top * ramp(1 - t, down)
  return top * (t - up / 2)
}
/** A walk at cruising speed, with a short ramp at either end. */
export function stroll(metres: number, starts = true, stops = true) {
  const { cruise, ramp } = pace
  const ends = Number(starts) + Number(stops)
  // Too short to reach full speed: ramp up, then straight down again.
  const duration =
    metres < (cruise * ramp * ends) / 2 ? Math.max(0.2, Math.sqrt((2 * ends * metres * ramp) / cruise)) : metres / cruise + (ramp * ends) / 2
  const share = Math.min(ramp / duration, 1 / Math.max(ends, 1))
  return { duration, ease: (t: number) => glide(t, starts ? share : 0, stops ? share : 0) }
}

export const stops = places.map((p) => p.nav)
/** Where Aditi is: a stretch of street, and how far along it. */
export type Route = { leg: Leg; s: number; value: number; direction: number; cuts: number }
const resting = (stop: number): Route => ({
  leg: stop ? legBetween(stop - 1, stop) : legBetween(0, 1),
  s: stop ? legBetween(stop - 1, stop).length : 0,
  value: stop,
  direction: 1,
  cuts: 0,
})
const range = () => Math.max(1, document.documentElement.scrollHeight - innerHeight)

interface Options {
  enabled: boolean
  /** The walk through the front door ignores scrolling. */
  locked: boolean
  initialStop: number
  /** Still images have nowhere to walk, so stops change at once. */
  stills: boolean
  flash: RefObject<HTMLDivElement | null>
}
export function useRoute({ enabled, locked, initialStop, stills, flash }: Options) {
  const route = useRef<Route>(resting(initialStop)).current
  const [stop, setStop] = useState(initialStop)
  const [moving, setMoving] = useState(false)
  const travel = useRef<{ to: number; run: gsap.core.Timeline } | null>(null)
  const lock = useRef(locked)
  lock.current = locked
  const here = useRef(stop)
  here.current = stop
  const visit = useRef<number | null>(null)

  const place = useCallback(
    (value: number) => {
      const i = Math.min(last - 1, Math.floor(value))
      route.direction = value < route.value ? -1 : 1
      route.value = value
      route.leg = legBetween(i, i + 1)
      route.s = (value - i) * route.leg.length
    },
    [route],
  )
  /** The latest touch: where the page was, and whether that swipe has had its walk. */
  const swipe = useRef({ active: false, spent: true, from: 0 }).current
  const seek = (to: number) => {
    swipe.spent = true
    window.scrollTo({ top: (range() * to) / last, behavior: 'instant' })
  }
  const go = useCallback(
    (wanted: number) => {
      const to = Math.max(0, Math.min(last, wanted))
      if (lock.current || travel.current?.to === to) return
      const resting = !travel.current && Math.abs(route.value - to) < 0.002
      if (resting) return seek(to)
      travel.current?.run.kill()
      setStop(to)
      const arrive = () => {
        travel.current = null
        if (flash.current) flash.current.style.opacity = '0'
        route.cuts++
        place(to)
        seek(to)
        setMoving(false)
      }
      if (stills || matchMedia('(prefers-reduced-motion: reduce)').matches) return arrive()
      setMoving(true)
      const from = Math.round(route.value)
      const atRest = !travel.current && Math.abs(route.value - from) < 0.002
      const leg = atRest ? legBetween(from, to) : legFrom(route.leg, route.s, to)
      Object.assign(route, { leg, s: 0, direction: 1 })
      const run = gsap.timeline({ onComplete: arrive })
      if (leg.length <= pace.longest) run.to(route, { s: leg.length, ...stroll(leg.length) })
      else {
        // Far apart: set off, let the light bridge the gap, and stroll up.
        const veil = { light: 0 },
          show = () => {
            if (flash.current) flash.current.style.opacity = String(veil.light)
          }
        run
          .to(route, { s: pace.leaving, ...stroll(pace.leaving, true, false) })
          .to(veil, { light: 1, duration: 0.3, ease: 'power1.in', onUpdate: show }, '-=0.3')
          .call(() => {
            route.s = leg.length - pace.arriving
            route.cuts++
          })
          .to(route, { s: leg.length, ...stroll(pace.arriving, false, true) })
          .to(veil, { light: 0, duration: 0.45, ease: 'power1.out', onUpdate: show }, '<0.05')
      }
      travel.current = { to, run }
    },
    [route, place, stills, flash],
  )

  useLayoutEffect(() => {
    if (!enabled) {
      visit.current = null
      return
    }
    // Losing the renderer restarts this effect mid-visit: stay where we are.
    const first = visit.current === initialStop ? here.current : initialStop
    visit.current = initialStop
    const calm = stills || matchMedia('(prefers-reduced-motion: reduce)').matches
    let idle = 0,
      touching = false
    setStop(first)
    setMoving(false)
    place(first)
    route.cuts++
    swipe.active = false
    seek(first)
    const wanted = () => (scrollY / range()) * last

    // Let a single wheel notch or short swipe reach the next stop.
    function settle() {
      if (travel.current || lock.current || touching) return
      if (swipe.active) return go(Math.round(route.value))
      const aim = wanted(),
        base = Math.round(route.value),
        near = Math.round(aim)
      if (Math.abs(aim - near) < 0.065) return go(near)
      const forward = aim > (Math.abs(route.value - base) < 0.002 ? base : route.value - route.direction * 0.001)
      go(forward ? Math.ceil(aim) : Math.floor(aim))
    }
    function scrolled() {
      if (travel.current || lock.current) return
      // A finger covers a street in a moment. One swipe is one walk, at her own pace.
      const way = scrollY - swipe.from
      if (swipe.active && !swipe.spent && Math.abs(way) > 24) {
        swipe.spent = true
        return go(Math.round(route.value) + Math.sign(way))
      }
      clearTimeout(idle)
      idle = window.setTimeout(settle, 130)
    }
    // Scrolling scrubs the walk directly; settling hands over to a smooth stroll.
    function tick(_: number, delta: number) {
      if (travel.current || lock.current || calm || swipe.active) return
      const goal = wanted(),
        off = goal - route.value
      if (Math.abs(off) < 0.0008) return
      place(route.value + off * (1 - Math.exp(-delta * 0.012)))
      const near = Math.round(route.value)
      setStop(near)
      setMoving(Math.abs(route.value - near) > 0.05)
    }
    const hurry = () => travel.current?.run.timeScale(pace.hurry)
    const down = () => {
      touching = true
      if (!calm) Object.assign(swipe, { active: true, spent: false, from: scrollY })
      hurry()
    }
    const wheel = () => {
      swipe.active = false
      hurry()
    }
    const up = () => {
      touching = false
      scrolled()
    }
    function keyboard(e: KeyboardEvent) {
      if (e.altKey || e.metaKey || e.ctrlKey || document.querySelector('dialog[open]')) return
      if (e.target instanceof HTMLElement && e.target.closest('input,select,textarea,[contenteditable]')) return
      const current = travel.current?.to ?? Math.round(route.value)
      const n = (
        {
          ArrowRight: current + 1,
          ArrowLeft: current - 1,
          Home: 0,
          End: last,
          PageUp: current - 1,
          PageDown: current + 1,
        } as Record<string, number>
      )[e.key]
      if (n === undefined) return
      e.preventDefault()
      go(n)
    }
    const resize = () => {
      if (!travel.current) seek(Math.round(route.value))
    }
    gsap.ticker.add(tick)
    window.addEventListener('scroll', scrolled, { passive: true })
    window.addEventListener('wheel', wheel, { passive: true })
    window.addEventListener('touchstart', down, { passive: true })
    window.addEventListener('touchend', up, { passive: true })
    window.addEventListener('touchcancel', up, { passive: true })
    window.addEventListener('resize', resize)
    window.addEventListener('keydown', keyboard)
    return () => {
      clearTimeout(idle)
      travel.current?.run.kill()
      travel.current = null
      gsap.ticker.remove(tick)
      window.removeEventListener('scroll', scrolled)
      window.removeEventListener('wheel', wheel)
      window.removeEventListener('touchstart', down)
      window.removeEventListener('touchend', up)
      window.removeEventListener('touchcancel', up)
      window.removeEventListener('resize', resize)
      window.removeEventListener('keydown', keyboard)
      window.scrollTo(0, 0)
    }
  }, [enabled, route, initialStop, stills, go, place])
  return { route, stop, go, moving }
}
