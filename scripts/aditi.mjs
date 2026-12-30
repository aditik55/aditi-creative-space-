// Aditi: an original doll-like character with rigid limbs and a skinned dress.
import * as T from 'three'
import { batch, group, mesh, oval, ring, tube } from '../src/lib/model.ts'
import { save } from './export.mjs'
import { motion } from './motion.mjs'
import { dress, face as sheet, mouth, paint } from './paint.mjs'

const { smoothstep, lerp, clamp } = T.MathUtils
const skin = new T.MeshStandardMaterial({ color: '#f7ba9b', roughness: 0.56 })
const pearl = new T.MeshStandardMaterial({ color: '#fff3e4', roughness: 0.3 })
const pink = '#ee86ae',
  cork = '#d9ab7c',
  nail = '#e79a97'
const textured = (name, extra = {}) => {
  const m = new T.MeshStandardMaterial({ roughness: 0.72, ...extra })
  m.name = name
  m.userData.sheet = name
  return m
}
const denim = textured('denim', { roughness: 0.84 })
const hairPaint = textured('hair', { roughness: 0.5, vertexColors: true, side: T.DoubleSide })
const facePaint = textured('face', { roughness: 0.5, transparent: true, depthWrite: false })
facePaint.polygonOffset = true

/** Smooth interpolation through rows of [position, ...values]. */
function curve(rows) {
  const sorted = [...rows].sort((a, b) => a[0] - b[0]),
    n = sorted.length
  const slope = (i, k) => (sorted[i + 1][k] - sorted[i][k]) / (sorted[i + 1][0] - sorted[i][0])
  const tangent = (i, k) => {
    if (!i) return slope(0, k)
    if (i === n - 1) return slope(n - 2, k)
    const a = slope(i - 1, k),
      b = slope(i, k)
    return a * b <= 0 ? 0 : (2 * a * b) / (a + b)
  }
  return (x) => {
    const at = clamp(x, sorted[0][0], sorted[n - 1][0])
    let i = 0
    while (i < n - 2 && at > sorted[i + 1][0]) i++
    const h = sorted[i + 1][0] - sorted[i][0],
      t = (at - sorted[i][0]) / h
    return sorted[i].slice(1).map((_, j) => {
      const k = j + 1
      return (
        (2 * t ** 3 - 3 * t * t + 1) * sorted[i][k] +
        (t ** 3 - 2 * t * t + t) * h * tangent(i, k) +
        (3 * t * t - 2 * t ** 3) * sorted[i + 1][k] +
        (t ** 3 - t * t) * h * tangent(i + 1, k)
      )
    })
  }
}
/** A surface from fn(u, v). `closed` joins the first and last columns. */
function surface(fn, nu, nv, { closed = false, uv, flip = false } = {}) {
  const points = [],
    uvs = [],
    index = []
  for (let j = 0; j <= nv; j++)
    for (let i = 0; i <= nu; i++) {
      const p = fn(i / nu, j / nv)
      points.push(...p)
      uvs.push(...(uv ? uv(i / nu, j / nv, p) : [i / nu, j / nv]))
    }
  for (let j = 0; j < nv; j++)
    for (let i = 0; i < nu; i++) {
      const a = j * (nu + 1) + i,
        b = a + nu + 1
      index.push(...(flip ? [a, b, a + 1, a + 1, b, b + 1] : [a, a + 1, b, a + 1, b + 1, b]))
    }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(points, 3))
  g.setAttribute('uv', new T.Float32BufferAttribute(uvs, 2))
  g.setIndex(index)
  g.computeVertexNormals()
  if (closed) {
    const n = g.attributes.normal,
      a = new T.Vector3(),
      b = new T.Vector3()
    for (let j = 0; j <= nv; j++) {
      const l = j * (nu + 1),
        r = l + nu
      a.fromBufferAttribute(n, l).add(b.fromBufferAttribute(n, r)).normalize()
      n.setXYZ(l, a.x, a.y, a.z)
      n.setXYZ(r, a.x, a.y, a.z)
    }
  }
  return g
}
/** Tapered limb along a path. Rows are [x, y, z, width, thickness]. */
function limb(parent, color, rows, across = 14, along = rows.length * 5) {
  const at = curve(rows.map((r, i) => [i / (rows.length - 1), ...r]))
  const g = surface(
    (u, v) => {
      // Round both ends off instead of leaving open tubes.
      const cap = 0.06,
        end = v < cap ? Math.sqrt(1 - (1 - v / cap) ** 2) : v > 1 - cap ? Math.sqrt(1 - (1 - (1 - v) / cap) ** 2) : 1
      const [x, y, z, w, t] = at(v)
      const a = at(Math.max(0, v - 0.01)),
        b = at(Math.min(1, v + 0.01))
      const dir = new T.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]).normalize()
      const side = new T.Vector3(1, 0, 0).addScaledVector(dir, -dir.x).normalize(),
        front = new T.Vector3().crossVectors(side, dir)
      const q = u * Math.PI * 2
      return [0, 1, 2].map(
        (k) => [x, y, z][k] + end * (Math.sin(q) * w * side.getComponent(k) + Math.cos(q) * t * front.getComponent(k)),
      )
    },
    across,
    along,
    { closed: true },
  )
  return mesh(parent, g, color, [0, 0, 0])
}

const character = new T.Group()
const joint = (parent, name, pos) => Object.assign(group(parent, pos), { name })
const torso = joint(character, 'Torso', [0, 0, 0])

// ---------- Body and dress ----------
// Height: half width, depth in front, depth behind.
const figure = curve([
  [1.52, 0.08, 0.05, 0.112],
  [1.36, 0.081, 0.052, 0.11],
  [1.3, 0.092, 0.054, 0.112],
  [1.268, 0.135, 0.06, 0.115],
  [1.24, 0.212, 0.068, 0.112],
  [1.205, 0.254, 0.082, 0.116],
  [1.15, 0.262, 0.11, 0.13],
  [1.09, 0.25, 0.132, 0.142],
  [1.0, 0.246, 0.148, 0.142],
  [0.9, 0.24, 0.15, 0.134],
  [0.8, 0.224, 0.14, 0.124],
  [0.7, 0.208, 0.134, 0.118],
  [0.6, 0.212, 0.138, 0.124],
  [0.45, 0.264, 0.163, 0.166],
  [0.3, 0.318, 0.183, 0.214],
  [0.18, 0.336, 0.19, 0.222],
  [0, 0.334, 0.19, 0.202],
  [-0.3, 0.314, 0.184, 0.172],
  [-0.6, 0.3, 0.176, 0.162],
  [-0.88, 0.308, 0.178, 0.168],
])
/** Angle 0 faces forward and grows toward +x. */
function skinAt(angle, y, puff = 0) {
  const [w, f, b] = figure(y)
  const s = Math.sin(angle),
    c = Math.cos(angle)
  const x = (w + puff) * s
  let z = c * (c > 0 ? f + puff : b + puff)
  if (c > 0) z += 0.05 * Math.sqrt(c) * Math.exp(-(((Math.abs(x) - 0.102) / 0.072) ** 2) - ((y - 0.965) / 0.078) ** 2)
  return [x, y, z]
}
const body = group(torso)
const bust = mesh(
  body,
  surface((u, v) => skinAt((u - 0.5) * Math.PI * 2, lerp(0.86, 1.52, v)), 56, 40, { closed: true }),
  skin,
  [0, 0, 0],
)
// The neckline runs straight across the front and drops under the arms.
const neckline = (angle) => lerp(1.0, 1.09, smoothstep(Math.cos(angle), 0.1, 0.62))
const dressGeometry = surface(
  (u, v) => {
    const angle = (u - 0.5) * Math.PI * 2,
      y = lerp(dress.hem, neckline(angle), v)
    const p = skinAt(angle, y, 0.013)
    // Soft creases where the denim turns over the hips.
    const crease = Math.exp(-(((y - 0.36) / 0.16) ** 2)) * Math.max(0, Math.cos(angle)) * 0.005
    p[2] += crease * Math.sin(y * 62 + Math.abs(p[0]) * 24)
    return p
  },
  60,
  72,
  { closed: true, uv: (u, v, p) => [u, (dress.top - p[1]) / (dress.top - dress.hem)] },
)
tube(body, '#2c4678', Array.from({ length: 41 }, (_, i) => {
  const a = (i / 40) * Math.PI * 2
  return skinAt(a, neckline(a) - 0.002, 0.012)
}), 0.0085, 6)

// Straps follow the shoulder: cast from outside onto the skin.
{
  const ray = new T.Raycaster()
  bust.updateMatrixWorld()
  bust.material.side = T.DoubleSide
  for (const side of [-1, 1]) {
    // Each point is dropped onto the body, so the band wraps instead of cutting in.
    const strap = surface(
      (u, v) => {
        const a = lerp(-0.12, Math.PI + 0.3, v),
          q = u * Math.PI * 2,
          across = Math.sign(Math.sin(q)) * Math.abs(Math.sin(q)) ** 0.6 * 0.031
        const x = side * lerp(0.17, 0.158, Math.sin(clamp(a, 0, Math.PI))) + across
        const to = new T.Vector3(x, 1.06, -0.012),
          from = new T.Vector3(x, 1.06 + Math.sin(a), Math.cos(a) - 0.012)
        ray.set(from, to.clone().sub(from).normalize())
        const hit = ray.intersectObject(bust)[0]
        return (hit?.point ?? to).addScaledVector(ray.ray.direction, -0.009 - 0.007 * Math.cos(q)).toArray()
      },
      16,
      40,
      // Borrow the stitched seam from the dress texture.
      { closed: true, flip: true, uv: (u, v) => [0.5 + 40 / 360 + Math.sin(u * Math.PI * 2) * 0.0085, 0.62 + v * 0.3] },
    )
    mesh(body, strap, denim, [0, 0, 0])
  }
  bust.material.side = T.FrontSide
}

// Necklace with a butterfly.
{
  const cord = []
  for (let i = 0; i <= 24; i++) {
    const t = (i / 24) * 2 - 1,
      a = t * 2.1,
      y = lerp(1.138, 1.315, Math.min(1, Math.abs(t) * 1.45) ** 1.1)
    const p = skinAt(Math.abs(t) < 0.69 ? Math.asin(clamp((t * 0.142) / figure(y)[0], -1, 1)) : a, y, 0.007)
    cord.push(p)
  }
  tube(body, pearl, cord, 0.0062, 7)
  const wing = group(body, skinAt(0, 1.128, 0.014), [-0.25, 0, 0])
  for (const s of [-1, 1]) {
    oval(wing, pearl, [s * 0.021, 0.011, 0], [0.021, 0.019, 0.009], [0, 0, s * 0.5], 14)
    oval(wing, pearl, [s * 0.016, -0.015, 0], [0.015, 0.016, 0.008], [0, 0, -s * 0.4], 14)
  }
  oval(wing, pearl, [0, 0, 0.004], [0.006, 0.024, 0.007], undefined, 10)
}

// ---------- Head ----------
// Face measurements come from drawing units: x = 196 and y = 215 meet between the eyes.
const unit = 0.00172
const eyeLine = 1.648
const pivot = [0, 1.41, -0.03]
const head = joint(torso, 'Head', pivot)
// Rounder than it was drawn: the references measure 1.32 tall for 1 wide.
head.scale.set(1.06, 0.945, 1.03)
const skull = group(head, [0, eyeLine - pivot[1], -pivot[2]])
const skullAt = curve([
  // height, half width, front, back
  [-0.296, 0.0, 0.142, -0.138],
  [-0.291, 0.028, 0.172, -0.11],
  [-0.278, 0.057, 0.193, -0.07],
  [-0.252, 0.083, 0.207, -0.02],
  [-0.212, 0.123, 0.213, 0.04],
  [-0.158, 0.164, 0.218, 0.1],
  [-0.09, 0.197, 0.223, 0.17],
  [0, 0.216, 0.226, 0.235],
  [0.08, 0.209, 0.228, 0.25],
  [0.16, 0.19, 0.218, 0.245],
  [0.24, 0.158, 0.186, 0.215],
  [0.3, 0.118, 0.136, 0.16],
  [0.335, 0.066, 0.076, 0.09],
  [0.348, 0.0, 0.0, 0.0],
])
const bump = (x, y, cx, cy, sx, sy) => Math.exp(-(((x - cx) / sx) ** 2) - ((y - cy) / sy) ** 2)
/** Soft ridge or groove along a line between two points. */
const along = (x, y, [x0, y0], [x1, y1], width) => {
  const dx = x1 - x0,
    dy = y1 - y0,
    t = clamp(((x - x0) * dx + (y - y0) * dy) / (dx * dx + dy * dy), 0, 1)
  return Math.exp(-((x - x0 - dx * t) ** 2 + (y - y0 - dy * t) ** 2) / width ** 2)
}
const lips = curve(mouth.rows)
/** Everything that makes the skull a face. m is the distance from the centre. */
function relief(m, y) {
  let z = 0
  // Brow, sockets and the rounded eyes inside them
  z += 0.007 * bump(m, y, 0.105, 0.075, 0.07, 0.022)
  z -= 0.017 * bump(m, y, 0.062, 0.012, 0.03, 0.036)
  z -= 0.012 * bump(m, y, 0.125, 0.004, 0.05, 0.036)
  z += 0.015 * bump(m, y, 0.108, -0.002, 0.043, 0.024)
  z -= 0.004 * along(m, y, [0.07, 0.024], [0.108, 0.036], 0.006) + 0.004 * along(m, y, [0.108, 0.036], [0.152, 0.022], 0.006)
  // Soft foot of the nose, level with the painted eyes and the top of the lips
  z += 0.0225 * bump(m, y, 0, -0.071, 0.0234, 0.0707) * smoothstep(m, 0, 0.031) * smoothstep(y, -0.08, -0.041)
  z += 0.00095 * bump(m, y, 0, -0.1345, 0.019, 0.0105)
  // Faint groove between the nose and the lip
  z -= 0.0012 * bump(m, y, 0, -0.128, 0.007, 0.012) * smoothstep(y, -0.137, -0.13)
  // Cheeks lifted by the smile, with a soft fold beside the mouth
  z += 0.015 * bump(m, y, 0.12, -0.095, 0.052, 0.046)
  z -= 0.003 * along(m, y, [0.058, -0.112], [0.094, -0.148], 0.016)
  z -= 0.006 * bump(m, y, 0.091, -0.156, 0.012, 0.012)
  // Mouth
  z += 0.01 * bump(m, y, 0, -0.18, 0.08, 0.05)
  const t = m / mouth.half
  if (t < 1) {
    const [top, upper, lower, bottom] = lips(t),
      fade = 1 - t ** 5
    const swell = (lo, hi) => (y > lo && y < hi ? Math.sin((Math.PI * (y - lo)) / (hi - lo)) ** 0.85 : 0)
    z += fade * (0.0075 * swell(upper, top) + 0.0085 * swell(bottom, lower))
    if (y < upper && y > lower) z -= 0.002 * fade
  }
  z -= 0.006 * bump(m, y, 0, -0.231, 0.045, 0.011)
  z += 0.01 * bump(m, y, 0, -0.26, 0.042, 0.022)
  return z
}
// The nose is a soft form of its own: every part is a distance, melted into the next.
const melt = (a, b, k) => Math.min(a, b) - (Math.max(k - Math.abs(a - b), 0) ** 2 / k) * 0.25
const egg = (x, y, z, [cx, cy, cz], [rx, ry, rz]) => {
  const k = Math.hypot((x - cx) / rx, (y - cy) / ry, (z - cz) / rz)
  return (k - 1) * Math.min(rx, ry, rz)
}
const bridge = curve([
  // height, front of the bridge, its radius
  [-0.092, 0.258, 0.019],
  [-0.075, 0.2515, 0.018],
  [-0.055, 0.2425, 0.0175],
  [-0.03, 0.234, 0.0165],
  [0.0, 0.2285, 0.015],
  [0.03, 0.2215, 0.014],
  [0.055, 0.208, 0.013],
])
/** 1 in the middle of a nostril: a shallow oval on the underside. */
const nostril = (m, y, z) => bump(m, z, 0.0148, 0.2375, 0.0062, 0.0078) * smoothstep(-y, 0.104, 0.11)
/** Distance from a point to the nose. m is the distance from the centre. */
function noseAt(m, y, z) {
  const at = clamp(y, -0.092, 0.055),
    [front, r] = bridge(at)
  let d = (Math.hypot(m, y - at, z - front + r) - r) * 0.9
  d = melt(d, egg(m, y, z, [0, -0.0915, 0.2465], [0.02, 0.0168, 0.0175]), 0.014)
  // Side walls, so the tip and the wings sit on one body
  d = melt(d, egg(m, y, z, [0, -0.095, 0.224], [0.033, 0.027, 0.02]), 0.02)
  d = melt(d, egg(m, y, z, [0, -0.1097, 0.2305], [0.0085, 0.0085, 0.0145]), 0.01)
  d = melt(d, egg(m, y, z, [0.0265, -0.1035, 0.23], [0.0135, 0.0135, 0.0165]), 0.012)
  return d + 0.0035 * nostril(m, y, z)
}
/** Draws the face out onto the nose, along lines that spread from inside the head. */
function nose(x, y, z) {
  if (Math.abs(x) > 0.07 || y < -0.137 || y > 0.08) return [x, y, z]
  const fall = Math.min(0, y + 0.088),
    dx = x / 0.026,
    dy = fall / 0.026,
    long = Math.hypot(dx, dy, 1)
  let t = 0.09
  for (let i = 0; i < 90; i++) {
    const px = x + (dx / long) * t,
      py = y + (dy / long) * t,
      pz = z + t / long
    const blend = lerp(0.008, 0.021, smoothstep(py, -0.1, -0.05))
    const d = melt((pz - faceAt(px, py)) * 0.9, noseAt(Math.abs(px), py, pz), blend)
    t -= d * 0.7
    if (t <= 0) return [x, y, z]
  }
  return [x + (dx / long) * t, y + (dy / long) * t, z + t / long]
}
/** Depth of the face without the nose, for a point near the middle. */
function faceAt(x, y) {
  const [w, f, b] = skullAt(y)
  return depth(w, f, b, Math.sqrt(1 - Math.min(1, Math.abs(x) / w) ** (2 / 0.9)), x, y)
}
function depth(w, f, b, c, x, y) {
  const round = Math.sign(c) * Math.abs(c) ** 0.9
  let z = c > 0 ? f * round : b * round
  // The jaw closes toward the chin rather than under the middle of the head.
  const closed = 1 - smoothstep(y, -0.17, -0.02)
  z = lerp(z, (f - b) / 2 + ((f + b) / 2) * round, closed)
  if (c > 0) z += relief(Math.abs(x), y) * smoothstep(c, 0, 0.35)
  return z
}
function headAt(angle, y) {
  const [w, f, b] = skullAt(y)
  const s = Math.sin(angle),
    c = Math.cos(angle)
  const x = w * Math.sign(s) * Math.abs(s) ** 0.9,
    z = depth(w, f, b, c, x, y)
  return c > 0.9 ? nose(x, y, z) : [x, y, z]
}
// Rows and columns gather where the features are, and most of all around the nose.
const steps = (parts) => parts.flatMap(([from, to, n], i) => Array.from({ length: n + (i === parts.length - 1 ? 1 : 0) }, (_, k) => lerp(from, to, k / n)))
const step = (k) => lerp(-0.25, 0.05, k / 66)
const rows = steps([[-0.296, -0.29, 3], [-0.29, -0.25, 8], [-0.25, step(25), 25], [step(25), step(36), 33], [step(36), step(45), 18], [step(45), 0.05, 21], [0.05, 0.33, 22], [0.33, 0.348, 4]])
const half = steps([[0, (0.72 * 13) / 31, 26], [(0.72 * 13) / 31, 0.72, 18], [0.72, 1.2, 4], [1.2, Math.PI, 10]])
const columns = [...half.slice(1).reverse().map((a) => -a), ...half]
const headGeometry = surface(
  (u, v) => headAt(columns[Math.round(u * (columns.length - 1))], rows[Math.round(v * (rows.length - 1))]),
  columns.length - 1,
  rows.length - 1,
  { closed: true },
)
const headMesh = mesh(skull, headGeometry, new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.56 }), [0, 0, 0])

// Hair: every strand starts at the centre parting, follows the head, then falls.
const cap = { w: 0.29, up: 0.362, front: 0.245, back: 0.29 }
const onCap = (d) => {
  const k = 1 / Math.hypot(d.x / cap.w, d.y / cap.up, d.z / (d.z > 0 ? cap.front : cap.back))
  return d.clone().multiplyScalar(k)
}
const fromAngles = (azimuth, rise) =>
  new T.Vector3(Math.sin(azimuth) * Math.cos(rise), Math.sin(rise), Math.cos(azimuth) * Math.cos(rise))
const fall = curve([
  // height: front edge x and z, half width, centre z, back reach
  [0, 0.214, 0.166, 0.29, 0, 0.29],
  [-0.08, 0.231, 0.135, 0.308, 0, 0.292],
  [-0.18, 0.236, 0.09, 0.328, -0.01, 0.29],
  [-0.28, 0.218, 0.045, 0.338, -0.03, 0.282],
  [-0.35, 0.206, -0.03, 0.344, -0.075, 0.276],
  [-0.44, 0.204, -0.11, 0.344, -0.145, 0.268],
  [-0.6, 0.206, -0.135, 0.33, -0.17, 0.262],
  [-1.02, 0.196, -0.135, 0.285, -0.17, 0.25],
])
/** One horizontal slice of the falling hair, from the front edge (0) to the back (1). */
function slice(y, u) {
  const [ex, ez, w, middle, back] = fall(y)
  const start = Math.asin(ex / w),
    front = (ez - middle) / Math.cos(start),
    a = lerp(start, Math.PI, u)
  const c = Math.cos(a),
    reach = lerp(front, back + middle, smoothstep(-c, -0.25, 0.25))
  return { x: w * Math.sin(a), z: middle + reach * c, nx: Math.sin(a), nz: c }
}
const ends = -0.92
/** Broad locks with crisp grooves between them, and finer strands on top. */
function locks(u, v, side) {
  const wander = 0.5 * Math.sin(v * 5 + side) + 0.35 * Math.sin(v * 11 + u * 9)
  const lock = (n, k) => 1 - Math.abs(Math.sin(u * n + wander * k + side * 0.7)) ** 0.7
  return 0.62 - (0.75 * lock(27, 0.5) + 0.45 * lock(61, 0.8))
}
// The hairline, as seen from the front: a rounded arch, not a straight curtain.
const hairline = curve([
  [0, 0, 0.234],
  [0.16, 0.05, 0.222],
  [0.34, 0.104, 0.19],
  [0.55, 0.158, 0.132],
  [0.78, 0.196, 0.062],
  [1, 0.214, 0],
])
const lineAt = curve([[0, 0.234], [0.05, 0.222], [0.104, 0.19], [0.158, 0.132], [0.196, 0.062], [0.214, 0]])
const onLine = (side, s) => {
  const [x, y] = hairline(s)
  return new T.Vector3(side * x, y, cap.front * Math.sqrt(1 - (x / cap.w) ** 2 - (y / cap.up) ** 2)).normalize()
}
const sweep = (a, b, s) => {
  const angle = a.angleTo(b)
  return a.clone().multiplyScalar(Math.sin((1 - s) * angle)).addScaledVector(b, Math.sin(s * angle)).normalize()
}
const rise = Math.asin(onLine(1, 0).y)
// How far the head reaches in a direction, so hair always lies on top of it.
headMesh.updateMatrixWorld(true)
const feeler = new T.Raycaster(),
  center = headMesh.localToWorld(new T.Vector3())
const reach = (d) => {
  feeler.set(center.clone().add(d), d.clone().negate())
  return 1 - (feeler.intersectObject(headMesh)[0]?.distance ?? 1)
}
function strand(side, u, v) {
  const share = 0.4 // of each strand that lies on the head
  const depth = locks(u, v, side)
  let p
  if (v < share) {
    const s = v / share,
      end = slice(0, u)
    const a = fromAngles(side * 0.0001, lerp(rise, 2.5, u ** 0.85)),
      b = new T.Vector3(side * end.x, 0, end.z).normalize()
    const d = sweep(a, b, s)
    // Strands near the face lean into the arch of the hairline.
    const lean = (1 - u) ** 5
    if (lean > 0.001) d.addScaledVector(onLine(side, s).sub(sweep(onLine(side, 0), onLine(side, 1), s)), lean).normalize()
    p = onCap(d)
    // The parting is a real groove, with the hair rolling up beside it.
    p.multiplyScalar(1 - 0.016 * Math.exp(-((s / 0.045) ** 2)) + 0.028 * Math.exp(-(((s - 0.24) / 0.19) ** 2)))
    p.addScaledVector(p.clone().normalize(), 0.011 * depth * smoothstep(s, 0.03, 0.4))
    const clear = reach(d) + 0.012
    if (p.length() < clear) p.setLength(clear)
  } else {
    const s = (v - share) / (1 - share)
    const y = s * (ends - 0.05 * Math.sin(u * Math.PI) + 0.03 * depth * smoothstep(s, 0.7, 1))
    const { x, z, nx, nz } = slice(y, u)
    // Tuck the ends under a little.
    const out = (0.011 + 0.004 * s) * depth - 0.02 * smoothstep(s, 0.86, 1)
    p = new T.Vector3(side * (x + nx * out), y, z + nz * out)
  }
  return p
}
const hair = group(skull)
for (const side of [-1, 1]) {
  // The first columns roll the front edge inward, which gives it thickness.
  const roll = 0.09
  const g = surface(
    (i, v) => {
      const inner = Math.max(0, 1 - i / roll)
      const p = strand(side, Math.max(0, (i - roll) / (1 - roll)), v)
      if (inner) {
        const turn = inner * Math.PI * 0.9,
          out = new T.Vector3(p.x, 0, p.z).normalize(),
          size = 0.026 * smoothstep(v, 0.02, 0.2)
        const back = new T.Vector3(-side * out.z, 0, side * out.x).multiplyScalar(-1)
        p.addScaledVector(out, -size * (1 - Math.cos(turn))).addScaledVector(back, size * 0.7 * Math.sin(turn) * -1)
        p.addScaledVector(out, -0.02 * inner * smoothstep(v, 0.1, 0.4))
      }
      return p.toArray()
    },
    104,
    44,
    { flip: side < 0, uv: (i, v) => [i * 1.5 + 0, v * 1.4] },
  )
  // Grooves are darker than the locks between them.
  const shades = []
  for (const v of g.attributes.uv.array.filter((_, k) => k % 2)) {
    const i = (g.attributes.uv.array[(shades.length / 3) * 2]) / 1.5
    const u = Math.max(0, (i - roll) / (1 - roll)),
      tone = clamp(0.66 + 0.4 * locks(u, v / 1.4, side), 0.3, 1.12) * (i < roll ? lerp(0.45, 1, i / roll) : 1) * (1 - 0.6 * Math.exp(-((v / 1.4 / 0.016) ** 2)))
    shades.push(tone, tone, tone)
  }
  g.setAttribute('color', new T.Float32BufferAttribute(shades, 3))
  mesh(hair, g, hairPaint, [0, 0, 0])
}

// Colour the scalp under the hair, then add a little warmth to the cheeks.
{
  const p = headGeometry.attributes.position,
    colors = []
  const base = new T.Color(skin.color),
    dark = new T.Color('#241712'),
    blush = new T.Color('#e2816f')
  const shade = new T.Color('#b0654c'),
    rose = new T.Color('#e98577'),
    nare = new T.Color('#8f5145')
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i),
      m = Math.abs(x)
    const az = Math.abs(Math.atan2(x, z))
    const line = m < 0.214 ? lineAt(m)[0] : 0
    const front = z > 0 && az < 1.12 && y < line + 0.04
    const c = base.clone()
    if (!front && y > -0.02) {
      c.copy(dark)
      p.setXYZ(i, x * 0.95, y > 0 ? y * 0.95 : y, z * 0.95)
    } else if (z > 0.05) {
      const tint = (color, amount) => c.lerp(color, clamp(amount, 0, 1))
      tint(blush, 0.26 * bump(m, y, 0.122, -0.1, 0.05, 0.04))
      tint(rose, 0.12 * bump(m, y, 0, -0.095, 0.034, 0.02))
      // Gentle shadow where the forms turn away from the light
      tint(shade, 0.14 * bump(m, y, 0.044, -0.104, 0.005, 0.012))
      if (m < 0.03 && y < -0.1 && y > -0.13) tint(nare, 0.7 * smoothstep(nostril(m, y, z), 0.3, 0.85))
      tint(shade, 0.16 * along(m, y, [0.058, -0.112], [0.094, -0.148], 0.01))
      tint(shade, 0.3 * bump(m, y, 0.09, -0.155, 0.008, 0.008))
      tint(shade, 0.16 * bump(m, y, 0, -0.229, 0.045, 0.009))
      tint(shade, 0.2 * bump(m, y, 0.06, 0.02, 0.022, 0.03))
      tint(shade, 0.3 * smoothstep(-y, 0.262, 0.296))
      tint(dark, 0.5 * (1 - smoothstep(line + 0.014 - y, 0, 0.026)))
    }
    colors.push(c.r, c.g, c.b)
  }
  headGeometry.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
}

// Painted features sit on thin patches cut to the shape of the face.
headMesh.updateMatrixWorld(true)
const eyes = joint(head, 'Eyes', [0, eyeLine - pivot[1] + 0.001, -pivot[2]])
const smile = joint(head, 'Smile', [0, eyeLine - pivot[1] - 0.176, -pivot[2]])
{
  const ray = new T.Raycaster(),
    inverse = new T.Matrix4()
  const patch = (parent, [x0, y0, x1, y1], offset, nu = 24, nv = 16) => {
    parent.updateWorldMatrix(true, false)
    inverse.copy(parent.matrixWorld).invert()
    const g = surface(
      (u, v) => {
        const px = lerp(x0, x1, u), py = lerp(y1, y0, v)
        const at = headMesh.localToWorld(new T.Vector3((px - 196) * unit, (215 - py) * unit, 1))
        ray.set(at, new T.Vector3(0, 0, -1))
        const hit = ray.intersectObject(headMesh)[0]
        if (!hit) throw Error('The face patch misses the head at ' + [px, py])
        return hit.point.addScaledVector(hit.face.normal, offset).applyMatrix4(inverse).toArray()
      },
      nu,
      nv,
      {
        uv: (u, v) => [
          (lerp(x0, x1, u) - sheet.left) / sheet.size,
          (lerp(y1, y0, v) - sheet.top) / sheet.size,
        ],
      },
    )
    mesh(parent, g, facePaint, [0, 0, 0])
  }
  for (const [x0, x1] of [[92, 178], [214, 300]]) {
    patch(eyes, [x0, 186.5, x1, 238], 0.0022, 26, 18)
    patch(skull, [x0 + (x0 < 196 ? 0 : 1), 163, x1 - (x0 < 196 ? 1 : 0), 190], 0.002)
  }
  patch(smile, [140, 295, 252, 346], 0.0032, 44, 26)
}
for (const s of [-1, 1]) {
  oval(skull, skin, [s * 0.187, -0.074, 0.08], [0.02, 0.05, 0.03], [0, s * 0.3, 0], 16)
  const drop = group(skull, [s * 0.189, -0.106, 0.1])
  oval(drop, pearl, [0, 0, 0], [0.013, 0.013, 0.011], undefined, 14)
  tube(drop, pearl, [[0, -0.004, 0], [0.002 * s, -0.026, 0.003], [0, -0.046, 0]], 0.0042, 6)
  oval(drop, pearl, [0, -0.06, 0], [0.0185, 0.0185, 0.0185], undefined, 18)
}

// ---------- Arms ----------
for (const s of [-1, 1]) {
  const side = s === 1 ? 'R' : 'L'
  const upper = joint(torso, 'Upper' + side, [s * 0.272, 1.166, -0.012])
  const arm = group(upper)
  oval(arm, skin, [-s * 0.008, 0, 0], [0.0725, 0.0745, 0.074], undefined, 26)
  limb(arm, skin, [[0, 0.03, 0, 0.058, 0.06], [0, -0.12, 0, 0.066, 0.067], [0, -0.3, 0, 0.058, 0.059], [0, -0.475, 0, 0.051, 0.052]], 20)
  batch(arm)
  const fore = joint(upper, 'Fore' + side, [0, -0.49, 0])
  const lower = group(fore)
  oval(lower, skin, [0, 0, 0], [0.0535, 0.0535, 0.0535], undefined, 24)
  limb(lower, skin, [[0, -0.02, 0, 0.05, 0.051], [0, -0.13, 0, 0.057, 0.056], [0, -0.3, 0, 0.046, 0.043], [0, -0.47, 0, 0.036, 0.031]], 20)
  if (s < 0) {
    // A chunky cluster of pearls on one wrist, a fine chain on the other.
    for (let row = 0; row < 3; row++)
      for (let i = 0; i < 9; i++) {
        const a = ((i + row / 2) / 9) * Math.PI * 2,
          r = 0.055 + (row === 1 ? 0.012 : 0)
        oval(lower, pearl, [Math.sin(a) * r, -0.375 - row * 0.03, Math.cos(a) * r * 0.94], [0.0225, 0.0225, 0.0225], undefined, 9)
      }
  } else {
    ring(lower, pearl, [0, -0.41, 0], 0.045, 0.0065, [1.57, 0.1, 0])
    oval(lower, pearl, [0.01, -0.412, 0.046], [0.011, 0.011, 0.009], undefined, 10)
  }
  batch(lower)
  const hand = joint(fore, 'Hand' + side, [0, -0.465, 0])
  const shape = group(hand)
  limb(shape, skin, [[0, 0.02, 0, 0.034, 0.029], [0, -0.05, 0, 0.047, 0.028], [0, -0.125, 0.002, 0.058, 0.025], [0, -0.165, 0.004, 0.053, 0.02]], 18)
  for (let i = 0; i < 4; i++) {
    const k = i - 1.5,
      x = k * 0.0275,
      long = [0.108, 0.128, 0.122, 0.092][s > 0 ? i : i]
    limb(
      shape,
      skin,
      [
        [x, -0.142, 0.004, 0.0145, 0.0145],
        [x * 1.12, -0.142 - long * 0.5, 0.01, 0.0135, 0.0135],
        [x * 1.18, -0.142 - long, 0.024, 0.0095, 0.0095],
      ],
      10,
      12,
    )
    oval(shape, nail, [x * 1.18, -0.142 - long * 0.93, 0.0135], [0.0072, 0.0125, 0.004], [0.2, 0, 0], 10)
  }
  limb(shape, skin, [[-s * 0.03, -0.04, 0.006, 0.02, 0.02], [-s * 0.066, -0.095, 0.016, 0.0175, 0.0175], [-s * 0.082, -0.155, 0.024, 0.0115, 0.0115]], 12, 14)
  batch(shape)
}

// ---------- Legs and sandals ----------
const sole = -1.5875
// The pelvis carries the legs. The torso stays its neighbour, so both can turn apart in a walk.
const pelvis = joint(character, 'Pelvis', [0, 0.14, 0])
for (const s of [-1, 1]) {
  const side = s === 1 ? 'R' : 'L'
  const hip = joint(pelvis, 'Hip' + side, [s * 0.128, 0, 0])
  const thigh = group(hip)
  limb(thigh, skin, [[0, -0.1, 0, 0.09, 0.09], [0, -0.35, 0, 0.085, 0.085], [0, -0.66, 0, 0.076, 0.076]], 14)
  batch(thigh)
  const knee = joint(hip, 'Knee' + side, [0, -0.66, 0])
  const calf = group(knee),
    floor = sole - 0.14 + 0.66
  oval(calf, skin, [0, 0, 0], [0.083, 0.085, 0.085], undefined, 22)
  limb(calf, skin, [[0, -0.01, 0, 0.078, 0.08], [0, -0.2, -0.016, 0.081, 0.087], [0, -0.4, -0.014, 0.06, 0.064], [0, -0.62, -0.004, 0.041, 0.046], [0, -0.74, 0, 0.041, 0.05]], 20)
  batch(calf)
  // The foot turns at the ankle. Its parts are still drawn from the knee down.
  const ankle = joint(knee, 'Ankle' + side, [0, -0.74, 0])
  // The dress below the knee. It rests on the shin, and only a walk lets it hang more freely.
  joint(knee, 'Hem' + side, [0, 0, 0])
  const foot = group(ankle, [0, 0.74, 0])
  oval(foot, skin, [0, -0.74, 0], [0.04, 0.042, 0.047], undefined, 16)
  // Foot, angled down from a raised heel.
  limb(foot, skin, [[0, -0.79, -0.052, 0.036, 0.042], [0, -0.785, 0.02, 0.041, 0.05], [0, -0.835, 0.105, 0.05, 0.036], [0, -0.886, 0.19, 0.058, 0.026], [0, -0.902, 0.262, 0.053, 0.018]], 18, 34)
  for (let i = 0; i < 5; i++) {
    const x = s * (i - 2) * -0.0215
    oval(foot, skin, [x, -0.9, 0.268 - Math.abs(i - 0.6) * 0.009], [i ? 0.0115 : 0.0165, 0.0145, 0.026], undefined, 12)
    oval(foot, nail, [x, -0.889, 0.281 - Math.abs(i - 0.6) * 0.009], [i ? 0.007 : 0.0105, 0.0045, 0.009], [0.3, 0, 0], 8)
  }
  const profile = new T.Shape()
  profile.moveTo(-0.098, floor)
  profile.lineTo(0.0, floor)
  profile.lineTo(0.018, floor + 0.085)
  profile.quadraticCurveTo(0.055, floor + 0.1, 0.092, floor)
  profile.lineTo(0.25, floor)
  profile.quadraticCurveTo(0.302, floor + 0.012, 0.29, floor + 0.075)
  profile.lineTo(0.2, floor + 0.082)
  profile.quadraticCurveTo(0.11, floor + 0.1, 0.03, floor + 0.172)
  profile.quadraticCurveTo(-0.03, floor + 0.205, -0.104, floor + 0.2)
  profile.closePath()
  const base = new T.ExtrudeGeometry(profile, { depth: 0.092, bevelEnabled: true, bevelSize: 0.012, bevelThickness: 0.018, bevelSegments: 3, curveSegments: 10 })
  base.translate(0, 0, -0.046)
  base.rotateY(-Math.PI / 2)
  // Narrow toward the heel, rounded at the toe.
  for (let i = 0, q = base.attributes.position; i < q.count; i++) {
    const z = q.getZ(i)
    q.setX(i, q.getX(i) * lerp(0.7, 1.08, smoothstep(z, -0.08, 0.17)) * Math.sqrt(1 - 0.6 * smoothstep(z, 0.2, 0.31)))
  }
  base.computeVertexNormals()
  // Lift by the bevel so the shoe rests on the ground.
  base.translate(0, 0.012, 0)
  mesh(foot, base, cork, [0, 0, 0])
  const band = (rows, w) => tube(foot, pink, rows, w, 8)
  for (const k of [0, 1]) band([[-0.062, -0.92, 0.19 + k * 0.022], [-0.055, -0.872, 0.185 + k * 0.022], [0, -0.849, 0.178 + k * 0.022], [0.055, -0.872, 0.185 + k * 0.022], [0.062, -0.92, 0.19 + k * 0.022]], 0.0165)
  for (const k of [0, 1]) ring(foot, pink, [0, -0.716 + k * 0.02, -0.002], 0.05, 0.0135, [1.57 + 0.08, 0, 0])
  band([[0, -0.72, -0.053], [0, -0.77, -0.082], [0, -0.835, -0.092]], 0.026)
  oval(foot, pearl, [s * 0.058, -0.708, 0.008], [0.008, 0.014, 0.012], undefined, 10)
  batch(foot)
}
batch(body)

// ---------- Skinned dress ----------
{
  character.updateMatrixWorld(true)
  const names = ['Torso', 'HipL', 'HipR', 'HemL', 'HemR', 'Pelvis']
  const bones = names.map((n) => character.getObjectByName(n))
  const p = dressGeometry.attributes.position,
    index = [],
    weight = []
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i)
    const legs = 1 - smoothstep(y, -0.04, 0.36),
      // Below the hips each leg carries its own side, or a stride would pull the cloth through it.
      seam = lerp(0.055, 0.11, smoothstep(y, -0.45, 0.1)),
      right = smoothstep(x, -seam, seam),
      shin = 1 - smoothstep(y, -0.66, -0.38),
      waist = smoothstep(y, 0.15, 0.6)
    const all = [
      [0, (1 - legs) * waist],
      [5, (1 - legs) * (1 - waist)],
      [1, legs * (1 - right) * (1 - shin)],
      [2, legs * right * (1 - shin)],
      [3, legs * (1 - right) * shin],
      [4, legs * right * shin],
    ].sort((a, b) => b[1] - a[1]).slice(0, 4)
    const sum = all.reduce((t, a) => t + a[1], 0)
    index.push(...all.map((a) => a[0]))
    weight.push(...all.map((a) => a[1] / sum))
  }
  dressGeometry.setAttribute('skinIndex', new T.Uint16BufferAttribute(index, 4))
  dressGeometry.setAttribute('skinWeight', new T.Float32BufferAttribute(weight, 4))
  const gown = new T.SkinnedMesh(dressGeometry, denim)
  gown.name = 'Dress'
  character.add(gown)
  gown.updateMatrixWorld(true)
  gown.bind(new T.Skeleton(bones))
}

batch(skull)
batch(eyes)
batch(smile)
// The file opens in the seated pose. The dress is already bound standing up.
head.rotation.set(-0.108, -0.245, 0.046)
const turn = (name, x, y, z) => character.getObjectByName(name).rotation.set(x, y, z)
turn('UpperR', 0, 0, 0.83)
turn('ForeR', 0, 0, 2.24)
turn('UpperL', -0.98, 0, -0.2)
turn('ForeL', -0.58, 0, 0.34)
for (const side of ['R', 'L']) {
  turn('Hip' + side, -1.55, 0, 0)
  turn('Knee' + side, 1.55, 0, 0)
}
const sheets = await paint()
console.log(Object.entries(sheets).map(([k, v]) => k + ' ' + Math.round(v.bytes.length / 1024) + ' KB').join(', '))
await save(character, 'aditi', motion(), sheets)
