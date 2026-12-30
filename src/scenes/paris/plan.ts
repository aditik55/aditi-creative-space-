// The neighbourhood on paper: where things stand, which way they face and how
// to walk between them. No rendering code, so tests and the page can share it.
export type XZ = [number, number]
export interface Place {
  slug: string
  /** Short name used in navigation. */
  nav: string
  /** What the sign above the door says. */
  name: string
  /** Middle of the front wall, and the direction it faces (0 looks south). */
  front: XZ
  turn: number
  /** Width, depth and height. */
  size: [number, number, number]
}
const deg = Math.PI / 180
const at = (slug: string, nav: string, name: string, front: XZ, turn: number, size: Place['size']): Place => ({
  slug,
  nav,
  name,
  front,
  turn: turn * deg,
  size,
})
export const places: Place[] = [
  at('paris', 'Paris', 'Paris', [0, 0], 0, [0, 0, 0]),
  at('about', 'About', 'Le Studio', [-8.2, 5.2], 40, [8, 6, 7.4]),
  at('journey', 'Journey', 'Hôtel Étoile', [8.2, 5.2], -40, [7, 4, 11.6]),
  at('skills', 'Skills', 'La Fabrique', [22, 10], 0, [9, 6, 6.6]),
  at('content', 'Content', 'Ciné Histoires', [34, 16.5], -90, [8, 6, 9]),
  at('design', 'Design work', 'Atelier Lumière', [6, 30.5], -90, [7, 4, 10.6]),
  at('projects', 'Projects', 'Grande Halle', [-1.5, 44], 180, [12, 7, 8.2]),
  at('contact', 'Contact', 'Café des Fleurs', [-21, 10], 0, [7, 4, 11.4]),
  at('connect', 'Connect', 'Le Club', [-34, 16.5], 90, [8, 8, 8]),
  at('home', 'Home', 'Chez Aditi', [-30, 1.5], 0, [7, 5.4, 8]),
]
export const last = places.length - 1
/** Links shared before the neighbourhood grew still lead somewhere sensible. */
const formerly: Record<string, string> = { work: 'design', experience: 'journey' }
export const findStop = (slug: string) => places.findIndex((p) => p.slug === (formerly[slug] ?? slug))

export const outward = (p: Place): XZ => [Math.sin(p.turn), Math.cos(p.turn)]
/** The visitor's right when they face the door. */
export const rightward = (p: Place): XZ => [Math.cos(p.turn), -Math.sin(p.turn)]
/** A point `out` metres in front of a building and `right` metres along it. */
export function before(p: Place, out: number, right = 0): XZ {
  const [ox, oz] = outward(p),
    [rx, rz] = rightward(p)
  return [p.front[0] + ox * out + rx * right, p.front[1] + oz * out + rz * right]
}
export const stand = (i: number): XZ => (i ? before(places[i], 2.9, 1.8) : [0, 2.5])

export const plaza = { center: [0, 16] as XZ, radius: 8.6, fountain: 1.5 }
const nodes: Record<string, XZ> = {
  quay: [0, -2.6],
  quayWest: [-14, -2.8],
  quayHome: [-22.6, -1.2],
  avenue: [0, 7],
  north: [0, 10.8],
  northEast: [3.7, 12.3],
  east: [5.2, 16],
  southEast: [3.7, 19.7],
  south: [0, 21.2],
  southWest: [-3.7, 19.7],
  west: [-5.2, 16],
  northWest: [-3.7, 12.3],
  east1: [13.5, 16],
  east2: [22, 15.6],
  east3: [29, 16.4],
  south1: [0, 26],
  south2: [0.4, 30.5],
  south3: [-1.6, 37],
  west1: [-13, 16],
  west2: [-21, 15.6],
  west3: [-28.6, 15.6],
  lane: [-29.4, 9.4],
}
const ways: [string, string][] = [
  ['quay', 'quayWest'],
  ['quayWest', 'quayHome'],
  ['quayHome', 'lane'],
  ['avenue', 'north'],
  ['avenue', 'northEast'],
  ['avenue', 'northWest'],
  ['north', 'northEast'],
  ['northEast', 'east'],
  ['east', 'southEast'],
  ['southEast', 'south'],
  ['south', 'southWest'],
  ['southWest', 'west'],
  ['west', 'northWest'],
  ['northWest', 'north'],
  ['east', 'east1'],
  ['northEast', 'east1'],
  ['southEast', 'east1'],
  ['east1', 'east2'],
  ['east2', 'east3'],
  ['south', 'south1'],
  ['south1', 'south2'],
  ['south2', 'south3'],
  ['west', 'west1'],
  ['northWest', 'west1'],
  ['southWest', 'west1'],
  ['west1', 'west2'],
  ['west2', 'west3'],
  ['west3', 'lane'],
]
const doorsteps: Record<number, string[]> = {
  0: ['quay', 'avenue'],
  1: ['avenue', 'northWest'],
  2: ['avenue', 'northEast', 'east1'],
  3: ['east1', 'east2', 'east3'],
  4: ['east3'],
  5: ['south1', 'south2', 'south3'],
  6: ['south3'],
  7: ['west1', 'west2', 'west3'],
  8: ['west3', 'lane'],
  9: ['lane', 'quayHome'],
}
for (const [i, links] of Object.entries(doorsteps)) {
  nodes['stop' + i] = stand(Number(i))
  for (const link of links) ways.push(['stop' + i, link])
}
export const streets = ways.map(([a, b]) => [nodes[a], nodes[b]] as const)

export interface Leg {
  points: XZ[]
  marks: number[]
  length: number
  from: number | null
  to: number
  corners: { id: string; at: XZ }[]
  links: string[]
}
const gap = (a: XZ, b: XZ) => Math.hypot(a[0] - b[0], a[1] - b[1])
function trail(start: { at: XZ; links: string[] }, goal: string) {
  const cost = new Map<string, number>(),
    via = new Map<string, string>(),
    open = new Set<string>()
  for (const id of start.links) {
    cost.set(id, gap(start.at, nodes[id]))
    open.add(id)
  }
  while (open.size) {
    let here = ''
    for (const id of open) if (!here || cost.get(id)! < cost.get(here)!) here = id
    if (here === goal) break
    open.delete(here)
    for (const [a, b] of ways) {
      const next = a === here ? b : b === here ? a : ''
      // Doorsteps are destinations, not shortcuts.
      if (!next || (next.startsWith('stop') && next !== goal)) continue
      const total = cost.get(here)! + gap(nodes[here], nodes[next])
      if (total < (cost.get(next) ?? Infinity)) {
        cost.set(next, total)
        via.set(next, here)
        open.add(next)
      }
    }
  }
  const ids = [goal]
  while (via.has(ids[0])) ids.unshift(via.get(ids[0])!)
  return ids
}
function lay(start: { at: XZ; links: string[] }, from: number | null, to: number): Leg {
  const corners = [{ id: 'here', at: start.at }, ...trail(start, 'stop' + to).map((id) => ({ id, at: nodes[id] }))]
  // Cut each corner a few times for a natural, rounded walk.
  let points = corners.map((c) => c.at)
  for (let pass = 0; pass < 3; pass++) {
    const soft: XZ[] = [points[0]]
    for (let i = 0; i < points.length - 1; i++) {
      const [a, b] = [points[i], points[i + 1]]
      const reach = Math.min(0.25, 1.5 / Math.max(gap(a, b), 0.01))
      const mix = (t: number): XZ => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]
      if (i) soft.push(mix(reach))
      if (i < points.length - 2) soft.push(mix(1 - reach))
    }
    soft.push(points[points.length - 1])
    points = soft
  }
  const marks = [0]
  for (let i = 1; i < points.length; i++) marks.push(marks[i - 1] + gap(points[i - 1], points[i]))
  return { points, marks, length: marks[marks.length - 1], from, to, corners, links: start.links }
}
const known = new Map<string, Leg>()
export function legBetween(from: number, to: number) {
  const key = from + '>' + to
  if (!known.has(key)) known.set(key, lay({ at: nodes['stop' + from], links: doorsteps[from] }, from, to))
  return known.get(key)!
}
/** Change of mind: a new route from wherever the walk has got to. */
export function legFrom(leg: Leg, s: number, to: number) {
  const spot = along(leg, s)
  let best = 0,
    nearest = Infinity
  for (let i = 0; i < leg.corners.length - 1; i++) {
    const [ax, az] = leg.corners[i].at,
      [bx, bz] = leg.corners[i + 1].at
    const l = (bx - ax) ** 2 + (bz - az) ** 2 || 1
    const t = Math.max(0, Math.min(1, ((spot.x - ax) * (bx - ax) + (spot.z - az) * (bz - az)) / l))
    const d = Math.hypot(spot.x - ax - (bx - ax) * t, spot.z - az - (bz - az) * t)
    if (d < nearest) [nearest, best] = [d, i]
  }
  const links = [leg.corners[best], leg.corners[best + 1]].flatMap((c) => (c.id === 'here' ? leg.links : [c.id]))
  return lay({ at: [spot.x, spot.z], links: [...new Set(links)] }, null, to)
}
export function along({ points, marks, length }: Leg, s: number) {
  const d = Math.max(0, Math.min(length, s))
  let i = 1
  while (i < marks.length - 1 && marks[i] < d) i++
  const [a, b] = [points[i - 1], points[i]],
    t = (d - marks[i - 1]) / (marks[i] - marks[i - 1] || 1)
  return {
    x: a[0] + (b[0] - a[0]) * t,
    z: a[1] + (b[1] - a[1]) * t,
    heading: Math.atan2(b[0] - a[0], b[1] - a[1]),
  }
}

// Quieter houses that give the streets their edges: x, z, facing.
export const houses: [number, number, number][] = [
  [31.6, 3.2, 0],
  ...[-1, 6.4, 13.8, 21.2, 28.6, 36, 43.4, 50.8].flatMap(
    (z): [number, number, number][] => [
      [46, z, -90],
      [-47, z, 90],
    ],
  ),
  ...[-37, -29.6, -22.2, -14.8, -7.4, 0, 7.4, 14.8, 22.2, 29.6, 37].map((x): [number, number, number] => [x, 57, 180]),
  [17.4, 32, 180],
  [24.8, 32, 180],
  [32.2, 32, 180],
  [13.4, 44.5, 180],
  [-10.4, 30.5, 90],
  [-10.4, 37.9, 90],
  [-19.4, 32, 180],
  [-26.8, 32, 180],
  [-34.2, 32, 180],
]
export const lamps: XZ[] = [
  [-27, -4.6],
  [-18, -4.6],
  [-9, -4.6],
  [9, -4.6],
  [18, -4.6],
  [29, -4.6],
  [-3.3, 0.6],
  [3.3, 0.6],
  [-8, 12.6],
  [7.8, 12.4],
  [-6.6, 21.6],
  [6.6, 21.6],
  [15.2, 13],
  [28, 20.6],
  [-14.6, 13],
  [-27.6, 20.6],
  [-3.6, 26],
  [3.8, 38.6],
  [-25.4, 3.6],
]
/** x, z, scale */
export const trees: [number, number, number][] = [
  [-23, -3.8, 0.9],
  [-14, -3.9, 0.86],
  [-6, -3.9, 0.7],
  [6, -3.9, 0.7],
  [13.6, -3.9, 0.92],
  [22.5, -3.8, 0.84],
  [35, -3.8, 0.9],
  [-10.6, 13, 0.78],
  [12.4, 20.8, 0.74],
  [-9.4, 21.8, 0.86],
  [9.6, 22, 0.8],
  [16, 26.4, 0.8],
  [21.6, 27.6, 0.94],
  [27, 26, 0.78],
  [33, 27.4, 0.9],
  [-16, 26.6, 0.84],
  [-21.4, 27.6, 0.76],
  [-27, 26.2, 0.94],
  [-33, 27.6, 0.8],
  [38.6, 26, 0.86],
  [38.6, 6.4, 0.8],
  [7.4, 40, 0.74],
  [-7.8, 42.4, 0.7],
  [-39, 26, 0.86],
  [-37, 7.6, 0.8],
  [-36, 2.6, 0.72],
  [14.4, 9.2, 0.7],
]
