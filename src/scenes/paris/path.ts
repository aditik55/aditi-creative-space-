import { MathUtils, Vector3, type PerspectiveCamera } from 'three'
import type { Route } from '../../hooks/useRoute'
import { along, before, outward, places } from './plan'
import { views } from './views'

const { smoothstep, damp, lerp } = MathUtils
const eye = new Vector3(),
  aim = new Vector3(),
  spare = new Vector3(),
  heading = new Vector3()
/** What the camera and Aditi are doing right now. */
export interface Shot {
  aim: Vector3
  fov: number
  shift: number
  settled: number
  fresh: boolean
  /** Labels follow the camera, so they update right after it does. */
  labels: (camera: PerspectiveCamera, width: number, height: number) => void
}
export const newShot = (): Shot => ({ aim: new Vector3(), fov: 45, shift: 0, settled: 0, fresh: true, labels: () => {} })
/** Phases of the walk through Aditi's own door, as the timeline runs 0 to 1. */
export const arrival = (enter: number) => ({
  door: smoothstep(enter, 0.03, 0.27),
  walk: smoothstep(enter, 0.2, 0.7),
  portal: smoothstep(enter, 0.42, 0.72),
  near: smoothstep(enter, 0.02, 0.52),
  through: smoothstep(enter, 0.6, 1) ** 1.6,
})
export interface Moment {
  aspect: number
  height: number
  reading: boolean
  enter: number
  dt: number
  still: boolean
}
export function frame(camera: PerspectiveCamera, route: Route, shot: Shot, now: Moment) {
  const phone = now.aspect < 0.92
  const { leg, s } = route
  // Each stop owns a composed view. In between, the camera follows behind.
  const left = leg.length - s
  const run = (stop: number | null) => (stop === 0 ? Math.min(leg.length * 0.8, 15) : Math.min(leg.length / 2, 7))
  const start = leg.from === null ? 0 : 1 - smoothstep(s, 0, run(leg.from)),
    end = 1 - smoothstep(left, 0, run(leg.to)),
    walk = Math.max(0, 1 - start - end),
    total = start + end + walk
  const behind = along(leg, s - 6.4),
    here = along(leg, s),
    front = along(leg, s + 4)
  eye.set(behind.x, 3.5, behind.z)
  // Early on there is no path behind yet, so step back along the heading.
  if (s < 6.4) eye.addScaledVector(heading.set(-Math.sin(here.heading), 0, -Math.cos(here.heading)), 6.4 - s)
  eye.multiplyScalar(walk / total)
  aim.set(front.x, 1.7, front.z).multiplyScalar(walk / total)
  let fov = ((phone ? 60 : 50) * walk) / total
  for (const [stop, weight] of [
    [leg.from, start / total],
    [leg.to, end / total],
  ] as const) {
    if (stop === null || !weight) continue
    const view = views(stop, phone)
    eye.addScaledVector(spare.set(...view.eye), weight)
    aim.addScaledVector(spare.set(...view.aim), weight)
    fov += view.fov * weight
  }
  if (now.enter > 0) {
    const home = places[places.length - 1],
      phase = arrival(now.enter)
    const [dx, dz] = before(home, lerp(4.7, -3.5, phase.through))
    eye.lerp(spare.set(dx, lerp(1.75, 1.52, phase.through), dz), phase.near)
    const [ax, az] = before(home, -4.4)
    aim.lerp(spare.set(ax, 1.52, az), phase.near)
    fov = lerp(fov, phone ? 58 : 46, phase.near)
  }
  const at = Math.max(leg.from === null ? 0 : 1 - smoothstep(s, 0, 2.5), 1 - smoothstep(left, 0, 2.5))
  const stop = left < s ? leg.to : leg.from
  shot.settled = stop ? at : 0
  // Phones keep a little lift even when closed, clear of the bottom controls.
  // On very short ones the card at Home would reach the front door, so lift that view further.
  const lift = phone && stop === places.length - 1 ? MathUtils.clamp(325 / now.height - 0.49, 0, 0.1) * 5 : 0
  const shift = !stop || now.enter ? 0 : at * ((now.reading ? 1 : phone ? 0.35 : 0) + lift)
  if (shot.fresh || now.still) {
    camera.position.copy(eye)
    shot.aim.copy(aim)
    shot.fov = fov
    shot.shift = shift
    shot.fresh = false
  } else {
    // Damping smooths scroll steps and changes of direction alike.
    const k = now.enter > 0 ? 9 : 5.2
    camera.position.set(
      damp(camera.position.x, eye.x, k, now.dt),
      damp(camera.position.y, eye.y, k, now.dt),
      damp(camera.position.z, eye.z, k, now.dt),
    )
    shot.aim.set(damp(shot.aim.x, aim.x, k, now.dt), damp(shot.aim.y, aim.y, k, now.dt), damp(shot.aim.z, aim.z, k, now.dt))
    shot.fov = damp(shot.fov, fov, k, now.dt)
    shot.shift = damp(shot.shift, shift, 6, now.dt)
  }
  camera.up.set(0, 1, 0)
  camera.near = 0.2
  camera.far = 260
  camera.aspect = now.aspect
  camera.fov = shot.fov
  camera.lookAt(shot.aim)
  // Slide the scene clear of the open panel instead of covering the building.
  if (shot.shift > 0.001)
    camera.setViewOffset(now.aspect, 1, phone ? 0 : -0.2 * now.aspect * shot.shift, phone ? 0.2 * shot.shift : 0, now.aspect, 1)
  else camera.clearViewOffset()
  camera.updateProjectionMatrix()
}
/** Aditi's position and heading, including the last steps through the door. */
export function step(route: Route, enter: number) {
  const { x, z, heading } = along(route.leg, route.s)
  if (!enter) return { x, z, heading }
  const home = places[places.length - 1],
    { walk } = arrival(enter)
  const path = [[x, z], before(home, 2.1, 0.25), before(home, 0.5), before(home, -4.1)]
  const t = walk * 3,
    i = Math.min(2, Math.floor(t)),
    [a, b] = [path[i], path[i + 1]]
  const [ox, oz] = outward(home)
  return {
    x: lerp(a[0], b[0], t - i),
    z: lerp(a[1], b[1], t - i),
    heading: walk > 0 ? Math.atan2(b[0] - a[0], b[1] - a[1]) : Math.atan2(ox, oz),
  }
}
