import { before, places } from './plan.ts'
export type V3 = [number, number, number]
export interface View {
  eye: V3
  aim: V3
  fov: number
}
/** Where the camera settles at each stop. */
export function views(stop: number, phone: boolean): View {
  if (!stop)
    return phone
      ? { eye: [0, 34, 82], aim: [0, 8.5, 4], fov: 50 }
      : { eye: [2, 39, 81], aim: [0.6, 7.6, 8], fov: 47 }
  const place = places[stop]
  const [ex, ez] = before(place, phone ? 11.8 : 10.9, phone ? 0.5 : 0.7)
  const [ax, az] = before(place, 0, phone ? 0.7 : 0.35)
  return { eye: [ex, phone ? 2.7 : 2.3, ez], aim: [ax, phone ? 2.55 : 2.5, az], fov: phone ? 56 : 47 }
}
