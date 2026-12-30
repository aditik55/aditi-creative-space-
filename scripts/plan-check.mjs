// Proves the neighbourhood can be walked: no route, camera or tree meets a wall.
import { strict as assert } from 'node:assert'
import { along, before, houses, lamps, last, legBetween, legFrom, places, plaza, stand, trees } from '../src/scenes/paris/plan.ts'
import { views } from '../src/scenes/paris/views.ts'
import { dressing, lawns } from '../src/lib/dressing.ts'
const solids = [
  ...places.slice(1).map((p) => ({ name: p.name, front: p.front, turn: p.turn, w: p.size[0], d: p.size[1] })),
  ...houses.map(([x, z, t], i) => ({ name: 'house ' + i, front: [x, z], turn: (t * Math.PI) / 180, w: 7, d: 4 })),
]
// Signed distance from a point to an oriented footprint.
const clearance = (s, x, z) => {
  const dx = x - s.front[0], dz = z - s.front[1], c = Math.cos(s.turn), n = Math.sin(s.turn)
  const lx = dx * c - dz * n, lz = dx * n + dz * c
  const ox = Math.abs(lx) - s.w / 2, oz = Math.max(lz, -s.d - lz)
  return ox > 0 && oz > 0 ? Math.hypot(ox, oz) : Math.max(ox, oz)
}
const problems = new Set()
const near = (what, x, z, room, skip) => {
  for (const s of solids) if (s.name !== skip && clearance(s, x, z) < room) problems.add(`${what} meets ${s.name}`)
}
let longest = 0
for (let a = 0; a <= last; a++) for (let b = 0; b <= last; b++) {
  if (a === b) continue
  const leg = legBetween(a, b)
  assert.ok(leg.length > 1 && leg.length < 130, `route ${a}>${b} is ${leg.length}`)
  if (b === a + 1) longest = Math.max(longest, leg.length)
  for (let s = 0; s <= leg.length; s += 0.4) {
    const p = along(leg, s), what = `walk ${places[a].slug}>${places[b].slug}`
    near(what, p.x, p.z, 0.7)
    for (const [x, z, h] of trees) if (Math.hypot(x - p.x, z - p.z) < 0.5 + 0.2 * h) problems.add(what + ` meets tree ${x},${z}`)
    for (const [x, z] of lamps) if (Math.hypot(x - p.x, z - p.z) < 0.5) problems.add(what + ` meets lamp ${x},${z}`)
    for (const [kind, x, z, , r] of dressing) if (Math.hypot(x - p.x, z - p.z) < r + 0.45) problems.add(what + ` meets ${kind} ${x},${z}`)
    // The camera strolls 6.4 m behind; a lamp any closer would fill the frame.
    if (s > 5 && s < leg.length - 5) for (const [x, z] of lamps) if (Math.hypot(x - p.x, z - p.z) < 1.15) problems.add(what + ` brushes lamp ${x},${z}`)
    // Tall grass and flowers grow here; she keeps to the streets.
    for (const [x, z, w, d] of lawns) if (Math.abs(p.x - x) < w / 2 + 0.3 && Math.abs(p.z - z) < d / 2 + 0.3) problems.add(what + ` crosses lawn ${x},${z}`)
    if (Math.hypot(p.x - plaza.center[0], p.z - plaza.center[1]) < plaza.fountain + 0.6) problems.add(what + ' meets the fountain')
  }
  // A visitor can change their mind anywhere along the way.
  const turnBack = legFrom(leg, leg.length * 0.45, a)
  const end = along(turnBack, Infinity)
  assert.ok(Math.hypot(end.x - stand(a)[0], end.z - stand(a)[1]) < 0.01)
}
for (const phone of [false, true]) for (let i = 1; i <= last; i++) {
  const { eye } = views(i, phone), name = `${phone ? 'phone' : 'desktop'} view of ${places[i].slug}`
  near(name, eye[0], eye[2], 0.8)
  // Trunks between the lens and the door would hide the building.
  for (let t = 0; t < 1; t += 0.05) for (const side of [-1.6, 0, 1.6]) {
    const door = before(places[i], 0, side), x = eye[0] + (door[0] - eye[0]) * t, z = eye[2] + (door[1] - eye[2]) * t
    for (const [tx, tz, h] of trees) if (Math.hypot(tx - x, tz - z) < 0.9 * h) problems.add(name + ` blocked by tree ${tx},${tz}`)
    for (const [kind, px, pz, , r] of dressing) if (Math.hypot(px - x, pz - z) < r + 0.3) problems.add(name + ` blocked by ${kind} ${px},${pz}`)
    for (const [tx, tz] of lamps) if (Math.hypot(tx - x, tz - z) < 0.35) problems.add(name + ` blocked by lamp ${tx},${tz}`)
  }
}
for (const [i, a] of solids.entries()) for (const b of solids.slice(i + 1)) {
  const p = { ...a }, corners = [[-1, 0], [1, 0], [-1, 1], [1, 1], [0, 0.5]].map(([u, v]) => {
    const lx = (u * p.w) / 2, lz = -v * p.d, c = Math.cos(p.turn), n = Math.sin(p.turn)
    return [p.front[0] + lx * c + lz * n, p.front[1] - lx * n + lz * c]
  })
  if (corners.some(([x, z]) => clearance(b, x, z) < -0.05)) problems.add(`${a.name} overlaps ${b.name}`)
}
for (const [x, z, h] of trees) near(`tree ${x},${z}`, x, z, 0.35 * h)
// Loose props touch neither walls, trunks, lamps nor each other.
for (const [i, [kind, x, z, , r]] of dressing.entries()) {
  const what = `${kind} ${x},${z}`
  near(what, x, z, r - 0.15)
  for (const [tx, tz, h] of trees) if (Math.hypot(tx - x, tz - z) < r + 0.2 * h) problems.add(what + ` meets tree ${tx},${tz}`)
  for (const [tx, tz] of lamps) if (Math.hypot(tx - x, tz - z) < r + 0.15) problems.add(what + ` meets lamp ${tx},${tz}`)
  for (const [other, ox, oz, , or] of dressing.slice(i + 1)) if (Math.hypot(ox - x, oz - z) < r + or) problems.add(what + ` meets ${other} ${ox},${oz}`)
}
assert.deepEqual([...problems], [])
console.log(`Neighbourhood plan passed. Longest step between stops: ${longest.toFixed(1)} m`)
