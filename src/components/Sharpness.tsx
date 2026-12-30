import { useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import type { Place } from '../hooks/useJourney'

const slow = 44,
  fast = 56,
  lowest = 0
/**
 * Trades pixels for smoothness, and gives them back when there is room.
 * Drei's monitor counts every good reading towards its low-quality fallback,
 * so a steady 60 fps ended up blurred; this one only reacts to slow seconds.
 */
export function Sharpness({ place, level, change }: { place: Place; level: number; change: (level: number) => void }) {
  const state = useRef({ place, time: 0, frames: 0, slow: 0, fast: 0, ceiling: 1 }).current
  useFrame((_, delta) => {
    if (state.place !== place) Object.assign(state, { place, time: -0.6, frames: 0, slow: 0, fast: 0, ceiling: 1 })
    // Loading and hidden tabs leave long gaps that say nothing about drawing.
    if (delta > 0.25) {
      state.time = state.frames = 0
      return
    }
    state.time += delta
    if (state.time <= 0) return
    state.frames++
    if (state.time < 1) return
    const fps = state.frames / state.time
    state.time = state.frames = 0
    state.slow = fps < slow ? state.slow + 1 : 0
    state.fast = fps > fast ? state.fast + 1 : 0
    if (state.slow > 1 && level > lowest) {
      // Never climb back to a size that has just proved too heavy here.
      state.ceiling = level = Math.max(lowest, +(level - 1 / 3).toFixed(2))
      state.slow = 0
      change(level)
    } else if (state.fast > 2 && level < state.ceiling) {
      state.fast = 0
      change(Math.min(state.ceiling, +(level + 1 / 3).toFixed(2)))
    }
  })
  return null
}
