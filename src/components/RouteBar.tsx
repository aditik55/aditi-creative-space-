import { useEffect, useRef } from 'react'
import { last, places } from '../scenes/paris/plan'

const Chevron = ({ back = false }) => (
  <svg viewBox="0 0 24 24" aria-hidden="true">
    <path d={back ? 'M15 5L8 12L15 19' : 'M9 5L16 12L9 19'} />
  </svg>
)
export function RouteBar({ go, stop, home }: { go: (n: number) => void; stop: number; home: () => void }) {
  const strip = useRef<HTMLElement>(null)
  const settled = useRef(false)
  // On narrow screens the strip scrolls, so keep the current stop in view.
  useEffect(() => {
    const nav = strip.current!,
      item = nav.children[stop] as HTMLElement
    const calm = !settled.current || matchMedia('(prefers-reduced-motion: reduce)').matches
    settled.current = true
    nav.scrollTo({ left: item.offsetLeft - (nav.clientWidth - item.offsetWidth) / 2, behavior: calm ? 'instant' : 'smooth' })
  }, [stop])
  return (
    <>
      <button className="tool back" onClick={home}>
        ← &nbsp; Studio
      </button>
      <div className="route">
        <button className="step" aria-label="Previous stop" disabled={!stop} onClick={() => go(stop - 1)}>
          <Chevron back />
        </button>
        <nav ref={strip} aria-label="Paris destinations">
          {places.map((place, i) => (
            <button key={place.slug} aria-current={stop === i ? 'step' : undefined} onClick={() => go(i)}>
              {place.nav}
            </button>
          ))}
        </nav>
        <button className="step" aria-label="Next stop" disabled={stop === last} onClick={() => go(stop + 1)}>
          <Chevron />
        </button>
      </div>
    </>
  )
}
