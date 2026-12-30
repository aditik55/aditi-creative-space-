import * as T from 'three'
import { box, cyl, group, mesh, oval, ring, rod, tube, type Paint, type V } from '../../lib/model'
import { bistro, crate, gutter, hood, part, pots, railing, shutter, tiles, tinted } from '../../lib/detail'
import { art, shadow, texture } from '../../lib/surface'
import { facade, flowerbox } from './architecture'
import { coat, dye } from '../../lib/pbr'
import { fittings, roofing, inside, lantern, lateWindow, litWindow, shopGlass, signs, skyGlass } from './mood'
import { places } from './plan'

const cream = '#fee4ba',
  slate = '#40526b',
  iron = '#243842',
  terracotta = '#c9573a',
  olive = '#7b8a45',
  sand = '#f0cf98',
  blue = '#5b7f99',
  gold = '#efa858'
export interface Door {
  stop: number
  hinge: T.Group
}
export interface Site {
  g: T.Group
  stop: number
  doors: Door[]
}
// --- Shared parts ---------------------------------------------------------
const seen = (k: number) => (k % 4 === 0 ? litWindow : k % 4 === 2 ? lateWindow : '#516678')
export function pane(g: T.Object3D, pos: V, w: number, h: number, kind: Paint, turn = 0, bars = 1) {
  const p = group(g, pos, [0, turn, 0])
  box(p, cream, [0, 0, 0.03], [w + 0.2, h + 0.2, 0.14])
  part(p, kind, [0, 0, 0.1], [w, h, 0.05], 'F')
  for (let i = 1; i <= bars; i++) part(p, cream, [(i / (bars + 1) - 0.5) * w, 0, 0.13], [0.055, h, 0.05], 'RLF')
  part(p, cream, [0, h * 0.16, 0.13], [w, 0.055, 0.05], 'UDF')
  return p
}
/** A roof whose triangle faces front (`x`) or sideways (`z`). */
function gable(g: T.Object3D, color: Paint, pos: V, w: number, h: number, d: number, axis: 'x' | 'z', peak = 0.5) {
  const shape = new T.Shape(),
    base = axis === 'x' ? w : d
  shape.moveTo(-base / 2, 0)
  shape.lineTo(base / 2, 0)
  shape.lineTo((peak - 0.5) * base, h)
  shape.closePath()
  const geo = new T.ExtrudeGeometry(shape, { depth: axis === 'x' ? d : w, bevelEnabled: false })
  geo.translate(0, 0, -(axis === 'x' ? d : w) / 2)
  if (axis === 'z') geo.rotateY(-Math.PI / 2)
  return mesh(g, geo, color, pos)
}
/** The doorway frame, warm light behind it, and a leaf that swings open. */
function entry(site: Site, pos: V, w: number, h: number, color: string, round = false, open = false) {
  const { g, stop, doors } = site
  const p = group(g, pos)
  for (const s of [-1, 1]) box(p, cream, [s * (w / 2 + 0.09), h / 2, 0.06], [0.18, h, 0.24])
  if (!round) box(p, cream, [0, h + 0.1, 0.06], [w + 0.36, 0.22, 0.26])
  else {
    const arch = Array.from({ length: 15 }, (_, i): V => {
      const a = (i / 14) * Math.PI
      return [Math.cos(a) * (w / 2 + 0.07), h - 0.03 + Math.sin(a) * 0.42, 0.06]
    })
    tube(p, cream, arch, 0.12, 6)
    const fan = new T.Shape()
    fan.absellipse(0, 0, w / 2, 0.4, 0, Math.PI, false, 0)
    mesh(p, new T.ShapeGeometry(fan, 16), litWindow, [0, h, 0.05])
  }
  box(p, sand, [0, 0.05, 0.36], [w + 0.7, 0.1, 0.7])
  if (!open) mesh(p, new T.PlaneGeometry(w, h), inside, [0, h / 2, 0.1]).castShadow = false
  const hinge = group(p, [-w / 2, 0, 0.12])
  box(hinge, color, [w / 2, h / 2, 0], [w, h, 0.08])
  box(hinge, litWindow, [w / 2, h * 0.7, 0.03], [w * 0.62, h * 0.36, 0.05])
  box(hinge, color, [w / 2, h * 0.7, 0.05], [0.06, h * 0.36, 0.05])
  box(hinge, cream, [w / 2, h * 0.24, 0.035], [w * 0.62, h * 0.26, 0.03])
  // Brass: a plate behind the knob, a letter slot and a kick plate.
  oval(hinge, gold, [w - 0.13, h * 0.46, 0.09], [0.055, 0.055, 0.055], undefined, 10)
  box(hinge, '#c98438', [w - 0.13, h * 0.46, 0.045], [0.09, 0.3, 0.02])
  box(hinge, gold, [w / 2, h * 0.43, 0.05], [w * 0.3, 0.07, 0.03])
  box(hinge, '#c98438', [w / 2, 0.09, 0.045], [w * 0.86, 0.13, 0.015])
  coat(hinge, fittings, { [gold]: 'brass', '#c98438': 'brass' }, 'lacquer')
  doors.push({ stop, hinge })
}
const rows = places.length
/** One texture carries every sign, so all of them cost a single draw. */
export function paintSigns() {
  const colors = ['#27625b', '#b3532f', '#466689', '#8a4a35', '#39566f', '#b74c37', '#40526b', '#27625b', '#6f7d3d', '#a4452c']
  const map = texture(1024, rows * 160, (c) => {
    places.forEach((place, i) => {
      const y = i * 160
      c.fillStyle = colors[i]
      c.fillRect(0, y, 1024, 160)
      c.strokeStyle = '#ffe3ab'
      c.lineWidth = 5
      c.strokeRect(9, y + 9, 1006, 142)
      c.fillStyle = '#fff2c9'
      c.textAlign = 'center'
      c.font = '600 74px Fraunces, Georgia, serif'
      c.fillText(place.name.toLocaleUpperCase('fr'), 512, y + 84, 940)
      c.fillStyle = '#ffd99b'
      c.font = '650 34px DM, sans-serif'
      if ('letterSpacing' in c) c.letterSpacing = '9px'
      c.fillText(place.nav.toUpperCase(), 512, y + 132, 940)
      if ('letterSpacing' in c) c.letterSpacing = '0px'
    })
  })
  map.anisotropy = 8
  signs.map?.dispose()
  signs.map = signs.emissiveMap = map
  signs.needsUpdate = true
}
export function board(g: T.Object3D, stop: number, pos: V, w: number, depth = 0.12) {
  const h = w * (160 / 1024),
    geo = new T.PlaneGeometry(w, h),
    uv = geo.attributes.uv
  for (let i = 0; i < uv.count; i++) uv.setY(i, 1 - (stop + 1 - uv.getY(i)) / rows)
  box(g, '#5d3527', [pos[0], pos[1], pos[2] - depth / 2 - 0.01], [w + 0.12, h + 0.12, depth])
  mesh(g, geo, signs, pos).castShadow = false
}
function easel(g: T.Object3D, pos: V, turn: number, hue: string) {
  const p = group(g, pos, [0, turn, 0])
  for (const s of [-1, 1]) rod(p, '#9a5f3a', [s * 0.42, 0, 0.12], [s * 0.1, 1.75, -0.08], 0.03, 6)
  rod(p, '#9a5f3a', [0, 0, -0.5], [0, 1.6, -0.1], 0.03, 6)
  const canvas = group(p, [0, 1.05, 0.06], [-0.12, 0, 0])
  box(canvas, '#fff6e2', [0, 0, 0], [0.92, 0.76, 0.05])
  oval(canvas, hue, [-0.14, 0.06, 0.025], [0.22, 0.22, 0.012], undefined, 14)
  oval(canvas, olive, [0.18, -0.12, 0.025], [0.24, 0.14, 0.012], undefined, 14)
}
export function planter(g: T.Object3D, pos: V, s = 1) {
  const p = group(g, pos)
  p.scale.setScalar(s)
  cyl(p, '#b8623f', [0, 0.27, 0], 0.32, 0.54, 0.24, undefined, 14)
  for (let i = 0; i < 6; i++) {
    const a = i * 1.05
    oval(p, i % 2 ? '#7f9a43' : '#5e8344', [Math.cos(a) * 0.17, 0.74 + (i % 3) * 0.11, Math.sin(a) * 0.17], [0.23, 0.26, 0.23], undefined, 8)
  }
}
// --- The destinations ------------------------------------------------------
/** About: a painter's studio with a north light and an easel by the door. */
function studioHouse(s: Site) {
  const { g } = s
  box(g, '#f3d2a0', [0, 2.35, -3], [8, 4.7, 6])
  box(g, terracotta, [0, 0.3, -2.98], [8.1, 0.6, 6.12])
  gable(g, '#8c5546', [0, 4.7, -3], 8.6, 2.7, 6.7, 'z', 0.68)
  // The roof falls gently toward the street; the skylight lies along it.
  const slope = Math.atan2(2.7, 6.7 * 0.68)
  const sky = group(g, [0.4, 6.02, -0.92], [slope, 0, 0])
  const clay = tinted('#96604c'),
    ridge = -3 + 0.18 * 6.7
  for (const [turn, run] of [
    [0, 6.7 * 0.32],
    [Math.PI, 6.7 * 0.68],
  ]) {
    const side = group(g, [0, 7.41, ridge], [0, turn, 0])
    const fall = group(side, [0, 0, 0], [Math.atan2(2.7, run), 0, 0])
    mesh(fall, tiles({ span: () => 4.36, length: Math.hypot(2.7, run) + 0.03, tile: [0.42, 0.46], lift: 0.05, barrel: 0.045, seed: 31 + turn }), clay, [0, 0, 0])
    dye(fall, roofing)
  }
  rod(g, '#7d4837', [-4.38, 7.44, ridge], [4.38, 7.44, ridge], 0.11, 8)
  // Lead flashing where the skylight leaves the tiles.
  rod(g, '#6b5a55', [-2.16, 5.85, -0.5], [2.96, 5.85, -0.5], 0.085, 8)
  pots(g, terracotta, [-2.7, 7.78, -4.1], 0.6, 2)
  for (const x of [-2.45, 2.45]) hood(g, cream, [x, 3.15, 0.02], 2.3, 'slab')
  box(sky, cream, [0, 0, 0], [5, 0.16, 2.7])
  box(sky, litWindow, [0, 0.06, 0], [4.7, 0.12, 2.4])
  for (let i = -2; i <= 2; i++) box(sky, cream, [i * 0.94, 0.1, 0], [0.08, 0.12, 2.5])
  box(sky, cream, [0, 0.1, 0], [4.8, 0.12, 0.08])
  pane(g, [-2.45, 1.95, 0], 1.95, 2.3, shopGlass, 0, 2)
  pane(g, [2.45, 1.95, 0], 1.95, 2.3, shopGlass, 0, 2)
  for (const x of [-2.45, 2.45]) flowerbox(g, [x, 0.68, 0.3])
  for (const z of [-1.6, -4.2]) for (const side of [-1, 1]) pane(g, [side * 4, 2.5, z], 1.1, 1.6, seen(z < -2 ? 0 : 2), (side * Math.PI) / 2)
  entry(s, [0, 0, 0], 1.3, 2.45, olive, true)
  board(g, s.stop, [0, 3.72, 0.2], 5.2)
  box(g, '#a4573f', [-2.7, 6.9, -4.1], [0.7, 1.8, 0.7])
  easel(g, [-3.2, 0, 1.75], 0.45, terracotta)
  planter(g, [3.5, 0, 0.85], 1.15)
  // A palette over the door says the rest.
  const palette = group(g, [0, 4.7, 0.43])
  oval(palette, '#fff0d2', [0, 0, 0], [0.62, 0.46, 0.05])
  ;[terracotta, '#f1b24a', blue, olive].forEach((c, i) => oval(palette, c, [-0.34 + i * 0.22, 0.14 - Math.abs(i - 1.5) * 0.08, 0.05], [0.085, 0.085, 0.03], undefined, 10))
}
/** Windows on the flanks of a town house, seen from the plaza and from above. */
function sides(g: T.Object3D, h: number, glass: Paint) {
  for (const side of [-1, 1])
    for (let y = 1.9, k = 0; y < h - 1; y += (h - 3.6) / 2, k++)
      for (const z of [-1.15, -2.8]) {
        const p = group(g, [side * 3.47, y, z], [0, (side * Math.PI) / 2, 0])
        part(p, cream, [0, 0, 0.02], [0.95, 1.4, 0.08])
        part(p, (k + (z < -2 ? 1 : 0)) % 2 ? glass : '#516678', [0, 0, 0.05], [0.78, 1.22, 0.05], 'F')
        part(p, cream, [0, 0, 0.07], [0.05, 1.22, 0.04], 'RLF')
        part(p, cream, [0, -0.75, 0.06], [1.08, 0.09, 0.14])
      }
}
/** Journey: the hotel, dressed as a gallery of milestones. */
function hotel(s: Site) {
  const { g } = s
  facade(g, [0, 0, 0], 2, true)
  entry(s, [0, 0, 0.3], 1.02, 2.25, '#33506e')
  board(g, s.stop, [0, 3.25, 0.32], 5.4)
  sides(g, 10, '#516678')
  // A rising line of milestones climbs the front of the building.
  const line: V[] = [-2.9, -1.45, 0, 1.45, 2.9].map((x, i) => [x, 5.85 + i * 0.42, 0.36])
  coat(tube(g, gold, line, 0.035, 6), fittings, {}, 'brass')
  line.forEach((p, i) => {
    cyl(g, '#fff2d6', p, 0.3, 0.1, 0.3, [Math.PI / 2, 0, 0], 20)
    cyl(g, [terracotta, gold, olive, blue, terracotta][i], [p[0], p[1], p[2] + 0.04], 0.2, 0.08, 0.2, [Math.PI / 2, 0, 0], 16)
  })
  const star = group(g, [0, 13.1, -1.96])
  rod(star, iron, [0, -1.2, 0], [0, 0, 0], 0.06)
  for (let i = 0; i < 4; i++) box(star, gold, [0, 0.45, 0], [0.24, 1.35, 0.14], 0, [0, 0, (i * Math.PI) / 4])
  coat(star, fittings, {}, 'brass')
  planter(g, [-2.95, 0, 1.9])
  planter(g, [2.95, 0, 1.9])
}
/** Skills: a brick workshop under a sawtooth roof. */
function workshop(s: Site) {
  const { g } = s
  box(g, '#cf7f58', [0, 2.2, -3], [9, 4.4, 6])
  for (let y = 0.5; y < 4.3; y += 0.62) box(g, '#bd6b48', [0, y, 0.006], [9, 0.045, 0.02])
  // A few bricks burnt darker or paler than their neighbours.
  for (let i = 0; i < 46; i++) {
    const row = i % 6,
      x = ((i * 2.399) % 8.4) - 4.3
    for (const k of [0, 1]) box(g, ['#b9623f', '#dc946b', '#c26f4a'][(i + k) % 3], [x + k * 0.21, 0.66 + row * 0.62 + k * 0.17, 0.004], [0.38, 0.13, 0.02])
  }
  gutter(g, '#4b5b66', 4.5, 0.2, 9.1, 1)
  box(g, cream, [0, 4.42, -3], [9.24, 0.2, 6.24])
  for (let i = 0; i < 3; i++) {
    const x = -3 + i * 3
    gable(g, '#cf7f58', [x, 4.5, -3], 3, 1.75, 6, 'x', 0.04)
    const fall = group(g, [x + 0.04, 5.44, -3], [0, 0, -Math.atan2(1.75, 2.88)])
    box(fall, slate, [0, 0, 0], [3.4, 0.14, 6.24])
    // Standing seams, as on a metal roof.
    for (let k = 0; k <= 8; k++) box(fall, '#536783', [0, 0.09, (k / 8 - 0.5) * 6.1], [3.4, 0.07, 0.05])
    box(g, cream, [x - 1.44, 5.3, -3], [0.1, 1.6, 6.02])
    for (let k = -2; k <= 2; k++) box(g, k % 2 ? lateWindow : litWindow, [x - 1.5, 5.28, -3 + k * 1.15], [0.08, 1.2, 0.98])
  }
  for (const x of [-2.75, 2.75]) {
    box(g, cream, [x, 1.95, 0.05], [2.75, 2.75, 0.16])
    for (let a = 0; a < 3; a++) for (let b = 0; b < 3; b++) box(g, (a + b) % 3 === 1 ? litWindow : shopGlass, [x + (a - 1) * 0.86, 1.95 + (b - 1) * 0.86, 0.12], [0.76, 0.76, 0.06])
  }
  entry(s, [0, 0, 0], 1.45, 2.4, '#39617c')
  board(g, s.stop, [0, 3.72, 0.2], 5)
  // Crossed pencil and brush, big enough to read from the plaza.
  for (const [dir, body, tip] of [
    [1, gold, '#3c2a2b'],
    [-1, blue, terracotta],
  ] as const) {
    const tool = group(g, [0, 5.35, 0.3], [0, 0, dir * 0.72])
    cyl(tool, body, [0, 0, 0], 0.13, 2, 0.13, undefined, 6)
    cyl(tool, cream, [0, 1.15, 0], 0.03, 0.32, 0.13, undefined, 6)
    cyl(tool, tip, [0, 1.36, 0], 0.001, 0.14, 0.035, undefined, 6)
    cyl(tool, '#e58d7a', [0, -1.1, 0], 0.13, 0.22, 0.13, undefined, 6)
  }
  box(g, '#a86a42', [-3.4, 0.82, 1.5], [1.7, 0.12, 0.8])
  for (const x of [-4.1, -2.7]) for (const z of [1.2, 1.8]) box(g, '#8a5233', [x, 0.4, z], [0.1, 0.8, 0.1])
  for (let i = 0; i < 4; i++) cyl(g, [terracotta, gold, blue, olive][i], [-3.95 + i * 0.36, 1.03, 1.5], 0.11, 0.3, 0.11, undefined, 10)
  crate(g, [3.9, 0, 1.1], [0.8, 0.72, 0.7])
  crate(g, [3.75, 0.72, 1.05], [0.56, 0.46, 0.5], 0.3)
}
/** Content: a small art-deco picture house. */
function cinema(s: Site) {
  const { g } = s
  box(g, blue, [0, 2.7, -3], [8, 5.4, 6])
  box(g, '#49697f', [0, 0.35, -2.97], [8.08, 0.7, 6.1])
  for (const y of [4.3, 4.65, 5]) box(g, cream, [0, y, -2.95], [8.1, 0.09, 6.14])
  box(g, cream, [0, 5.45, -3], [8.3, 0.2, 6.3])
  // Stepped tower with a play button at its crown.
  box(g, '#f6d6a2', [0, 3.6, 0.06], [2.7, 7.2, 0.7])
  box(g, '#f6d6a2', [0, 7.5, -0.05], [2, 1, 0.6])
  for (const x of [-1.12, -0.86, 0.86, 1.12]) box(g, terracotta, [x, 5.6, 0.43], [0.09, 3, 0.06])
  cyl(g, terracotta, [0, 6.35, 0.42], 0.78, 0.14, 0.78, [Math.PI / 2, 0, 0], 32)
  cyl(g, '#fff2d6', [0, 6.35, 0.5], 0.64, 0.06, 0.64, [Math.PI / 2, 0, 0], 32)
  const play = new T.Shape()
  play.moveTo(-0.2, -0.32)
  play.lineTo(0.38, 0)
  play.lineTo(-0.2, 0.32)
  play.closePath()
  mesh(g, new T.ExtrudeGeometry(play, { depth: 0.07, bevelEnabled: false }), terracotta, [0, 6.35, 0.52])
  // Marquee and its running lights.
  box(g, '#8f3f2c', [0, 3.42, 0.85], [6.4, 1.16, 1.5])
  box(g, cream, [0, 2.82, 0.85], [6.56, 0.12, 1.66])
  box(g, cream, [0, 4.02, 0.85], [6.56, 0.12, 1.66])
  for (let i = 0; i < 17; i++) for (const y of [2.86, 4]) oval(g, lantern, [-3.1 + i * 0.3875, y, 1.7], [0.065, 0.065, 0.065], undefined, 8)
  board(g, s.stop, [0, 3.42, 1.64], 5.6)
  entry(s, [0, 0, 0.41], 1.4, 2.4, '#8f3f2c')
  for (const [k, x] of [-2.7, 2.7].entries()) {
    coat(box(g, gold, [x, 1.65, 0.05], [1.5, 2, 0.12]), fittings, {}, 'brass')
    art(
      g,
      texture(240, 320, (c) => {
        c.fillStyle = k ? '#f4c27f' : '#e8a08a'
        c.fillRect(0, 0, 240, 320)
        c.fillStyle = k ? '#39566f' : '#fff0d2'
        c.beginPath()
        c.arc(120, 132, 74, 0, 7)
        c.fill()
        c.fillStyle = '#c9573a'
        for (let i = 0; i < 5; i++) {
          c.beginPath()
          c.arc(120 + 44 * Math.cos(i * 1.257), 132 + 44 * Math.sin(i * 1.257), 15, 0, 7)
          c.fill()
        }
        c.fillStyle = '#3a241f'
        c.fillRect(46, 238, 148, 11)
        c.fillRect(74, 264, 92, 8)
      }),
      [x, 1.65, 0.13],
      1.32,
      1.8,
    )
  }
  const dish = group(g, [2.7, 5.6, -2.4])
  rod(dish, iron, [0, 0, 0], [0, 0.9, 0], 0.06)
  oval(dish, cream, [0, 1.15, 0.1], [0.62, 0.62, 0.16], [-0.5, 0.4, 0])
  for (const x of [-3.2, -2.7]) rod(g, iron, [x, 5.5, -3.5], [x, 7.4 + x * 0.2, -3.5], 0.035)
}
/** Design work: the atelier, now with its pictures out on the pavement. */
function atelier(s: Site) {
  const { g } = s
  facade(g, [0, 0, 0], 1, true)
  entry(s, [0, 0, 0.3], 1.02, 2.25, '#8e2f22')
  board(g, s.stop, [0, 3.25, 0.32], 5.4)
  sides(g, 7.84, lateWindow)
  easel(g, [-2.9, 0, 2.2], 0.5, '#f1b24a')
  const plinth = group(g, [3.05, 0, 2])
  box(plinth, '#fff0d2', [0, 0.42, 0], [0.7, 0.84, 0.7])
  ring(plinth, terracotta, [0, 1.35, 0], 0.42, 0.1, [0, 0.5, 0])
  oval(plinth, blue, [0, 1.35, 0], [0.16, 0.16, 0.16])
  // Picture frames hang between the upper windows.
  for (const [i, x] of [-2.04, 2.04].entries()) {
    coat(box(g, gold, [x, 6.75, 0.12], [0.62, 0.8, 0.12]), fittings, {}, 'brass')
    box(g, i ? '#f6d6a2' : '#a9c4c0', [x, 6.75, 0.19], [0.48, 0.66, 0.04])
    oval(g, i ? blue : terracotta, [x, 6.72, 0.21], [0.16, 0.16, 0.02], undefined, 12)
  }
}
/** Projects: a glass exhibition hall with a barrel vault. */
function hall(s: Site) {
  const { g } = s
  box(g, '#f4dcae', [0, 1.75, -3.5], [12, 3.5, 7])
  box(g, '#e3bd84', [0, 0.25, -3.48], [12.16, 0.5, 7.1])
  box(g, cream, [0, 3.55, -3.5], [12.3, 0.26, 7.3])
  const rise = 0.78,
    r = 5.7
  const shell = (radius: number, depth: number) => {
    const shape = new T.Shape()
    shape.absellipse(0, 0, radius, radius * rise, 0, Math.PI, false, 0)
    shape.closePath()
    const geo = new T.ExtrudeGeometry(shape, { depth, bevelEnabled: false, curveSegments: 26 })
    return geo.translate(0, 0, -depth)
  }
  mesh(g, shell(r, 6.9), '#86a9ae', [0, 3.6, -0.05])
  mesh(g, shell(r - 0.35, 0.1), skyGlass, [0, 3.68, 0.03])
  const curve = (radius: number, z: number) =>
    Array.from({ length: 21 }, (_, i): V => {
      const a = (i / 20) * Math.PI
      return [Math.cos(a) * radius, 3.6 + Math.sin(a) * radius * rise, z]
    })
  for (const z of [0.05, -1.75, -3.5, -5.25, -6.95]) tube(g, '#38605f', curve(r + 0.03, z), 0.1, 6)
  tube(g, '#38605f', curve(2.5, 0.08), 0.07, 6)
  for (let i = 1; i < 10; i++) {
    const a = (i / 10) * Math.PI
    rod(g, '#38605f', [Math.cos(a) * 2.5, 3.6 + Math.sin(a) * 2.5 * rise, 0.08], [Math.cos(a) * r, 3.6 + Math.sin(a) * r * rise, 0.06], 0.055, 6)
    rod(g, '#38605f', [Math.cos(a) * r, 3.6 + Math.sin(a) * r * rise, 0], [Math.cos(a) * r, 3.6 + Math.sin(a) * r * rise, -6.9], 0.05, 6)
  }
  box(g, '#38605f', [0, 3.75, 0.06], [11.3, 0.16, 0.16])
  for (let i = -3; i <= 3; i++) {
    if (!i) continue
    const x = i * 1.62 + Math.sign(i) * 0.25
    pane(g, [x, 1.72, 0], 1.12, 2.35, Math.abs(i) === 2 ? litWindow : shopGlass)
  }
  for (const x of [-5.9, -1.05, 1.05, 5.9]) cyl(g, '#fff0d2', [x, 1.75, 0.16], 0.17, 3.5, 0.2, undefined, 14)
  entry(s, [0, 0, 0.05], 1.6, 2.5, '#38605f')
  board(g, s.stop, [0, 3.2, 0.36], 5.6)
  for (const [i, x] of [-5.2, 5.2].entries()) {
    rod(g, iron, [x, 0, 1.6], [x, 4.6, 1.6], 0.05)
    box(g, i ? terracotta : gold, [x + 0.42, 3.9, 1.6], [0.78, 1.2, 0.03])
  }
  planter(g, [-3.6, 0, 0.9], 1.1)
  planter(g, [3.6, 0, 0.9], 1.1)
  // Feet for the columns, capitals where the sign leaves room, and a row of blocks under the cornice.
  for (const x of [-5.9, -1.05, 1.05, 5.9]) for (const [y, r] of [[0.09, 0.27], [0.24, 0.23], [3.33, 0.25]]) if (y < 1 || Math.abs(x) > 3) cyl(g, cream, [x, y, 0.16], r, 0.16, r, undefined, 14)
  for (let i = -19; i <= 19; i++) if (Math.abs(i) > 9) box(g, cream, [i * 0.31, 3.36, 0.06], [0.16, 0.13, 0.14])
}
/** Contact: the café, with a post box for anyone who would rather write. */
function cafe(s: Site) {
  const { g } = s
  facade(g, [0, 0, 0], 0, true)
  entry(s, [0, 0, 0.3], 1.02, 2.25, '#1f534c')
  board(g, s.stop, [0, 3.25, 0.32], 5.4)
  sides(g, 9, litWindow)
  const post = group(g, [3.35, 0, 2.3])
  cyl(post, terracotta, [0, 0.72, 0], 0.27, 1.44, 0.3, undefined, 18)
  oval(post, terracotta, [0, 1.44, 0], [0.29, 0.16, 0.29])
  box(post, '#3c2a2b', [0, 1.14, 0.27], [0.32, 0.05, 0.05])
  box(post, cream, [0, 0.8, 0.27], [0.26, 0.2, 0.05])
}
/** Connect: a round clubhouse strung with lights. */
function clubhouse(s: Site) {
  const { g } = s
  cyl(g, '#f6dcae', [0, 2.2, -4], 3.75, 4.4, 3.75, undefined, 36)
  cyl(g, olive, [0, 0.35, -4], 3.84, 0.7, 3.84, undefined, 36)
  for (const y of [3.55, 4.4]) cyl(g, cream, [0, y, -4], 3.95, 0.16, 3.95, undefined, 36)
  cyl(g, '#6f7d3d', [0, 5.75, -4], 0.5, 2.6, 4.3, undefined, 36)
  // Shingles: each course flares out over the next.
  for (let k = 0; k < 8; k++) {
    const t = k / 8,
      r = 0.5 + 3.8 * t
    cyl(g, k % 2 ? '#788743' : '#69763a', [0, 7.05 - 2.6 * (t + 1 / 16) + 0.045, -4], r + 0.02, 0.335, r + 3.8 / 8 + 0.075, undefined, 36)
  }
  cyl(g, cream, [0, 7.25, -4], 0.5, 0.5, 0.5, undefined, 14)
  cyl(g, terracotta, [0, 7.8, -4], 0.02, 0.7, 0.72, undefined, 14)
  oval(g, gold, [0, 8.25, -4], [0.14, 0.14, 0.14])
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2
    if (Math.cos(a) > 0.9) continue
    pane(g, [Math.sin(a) * 3.73, 2.1, -4 + Math.cos(a) * 3.73], 1.05, 1.9, i % 2 ? litWindow : shopGlass, a)
  }
  box(g, '#f6dcae', [0, 1.6, -0.45], [2.5, 3.2, 0.9])
  gable(g, '#6f7d3d', [0, 3.2, -0.35], 3, 0.95, 1.5, 'x')
  entry(s, [0, 0, 0], 1.3, 2.35, terracotta, true)
  board(g, s.stop, [0, 4.72, 0.62], 4.1)
  for (const x of [-1.6, 1.6]) rod(g, iron, [x, 4.6, 0.5], [x, 4.6, -0.6], 0.04)
  // Two speech bubbles, mid-conversation.
  for (const [x, y, w, color, dir] of [
    [-0.55, 6, 0.85, terracotta, -1],
    [0.62, 6.37, 0.66, '#fff2d6', 1],
  ] as const) {
    box(g, color, [x, y, 0.05], [w * 1.5, w * 0.95, 0.16], 0.16)
    cyl(g, color, [x + dir * w * 0.42, y - w * 0.56, 0.05], 0.16, 0.34, 0.001, [0, 0, dir * 0.4], 4)
    for (let i = -1; i <= 1; i++) oval(g, color === terracotta ? '#fff2d6' : terracotta, [x + i * w * 0.36, y, 0.15], [0.07, 0.07, 0.04], undefined, 10)
  }
  for (const side of [-1, 1]) {
    const rope = Array.from({ length: 9 }, (_, i): V => {
      const t = i / 8
      return [side * (1.3 + t * 2.9), 3.35 - Math.sin(t * Math.PI) * 0.6 - t * 0.1, 0.2 + t * 1.3]
    })
    tube(g, '#6d4636', rope, 0.02, 5)
    rope.slice(1, -1).forEach((p) => oval(g, lantern, [p[0], p[1] - 0.09, p[2]], [0.09, 0.11, 0.09], undefined, 9))
    rod(g, '#8a5a3c', [side * 4.2, 0, 1.5], [side * 4.2, 3.35, 1.5], 0.06)
  }
  for (const x of [-2.7, 2.9]) bistro(g, iron, olive, terracotta, [x, 0, 1], x < 0 ? 0.15 : -0.15)
}
/** Aditi's own front door. Unlike the others this one has a room behind it. */
function apartment(s: Site, cosy: T.Group) {
  const { g } = s
  const wall = '#f7dcab',
    w = 1.5,
    h = 2.6
  for (const side of [-1, 1]) box(g, wall, [side * 2.125, 2.9, -0.15], [2.75, 5.8, 0.3])
  box(g, wall, [0, (h + 5.8) / 2, -0.15], [w, 5.8 - h, 0.3])
  for (const side of [-1, 1]) box(g, wall, [side * 3.35, 2.9, -2.7], [0.3, 5.8, 5.4])
  box(g, wall, [0, 2.9, -5.25], [7, 5.8, 0.3])
  box(g, wall, [0, 4.6, -2.7], [6.9, 2.4, 5])
  box(g, '#c07a52', [0, 0.16, 0.02], [7.06, 0.32, 0.06])
  gable(g, wall, [0, 5.8, -2.7], 7, 2.7, 5.36, 'x')
  // Roof slabs overhang the walls so the eaves throw a real shadow.
  const tilt = Math.atan2(2.7, 3.5),
    slab = Math.hypot(2.7, 3.5) + 0.75
  for (const side of [-1, 1]) {
    const r = group(g, [side * 1.98, 7.02, -2.65], [0, 0, -side * tilt])
    box(r, '#b8573c', [0, 0.14, 0], [slab, 0.22, 6.5])
    // Clay tiles run from the ridge to the eaves, over the slab that holds them.
    const row = group(r, [(-side * slab) / 2, 0.255, 0], [0, (side * Math.PI) / 2, 0])
    mesh(row, tiles({ span: () => 3.28, length: slab + 0.05, tile: [0.4, 0.45], lift: 0.055, barrel: 0.06, seed: 71 + side }), tinted('#cc6242'), [0, 0, 0])
    dye(row, roofing)
    // Barge boards close the gable ends; a gutter catches what runs off.
    for (const z of [-3.27, 3.27]) box(r, '#8f3d29', [0, 0.13, z], [slab + 0.02, 0.3, 0.07])
    rod(g, '#8a5a48', [side * 4.08, 5.46, -5.8], [side * 4.08, 5.46, 0.55], 0.075, 7)
  }
  for (let i = 0; i < 14; i++) cyl(g, i % 2 ? '#c25a3c' : '#b4523a', [0, 8.72, 0.32 - i * 0.457], 0.17, 0.49, 0.19, [Math.PI / 2, 0, 0], 8)
  pots(g, '#c4694a', [2.1, 9.22, -3.7], 0.8, 3)
  box(g, '#a4573f', [2.1, 8.1, -3.7], [0.75, 2, 0.75])
  box(g, cream, [2.1, 9.15, -3.7], [0.95, 0.16, 0.95])
  // Upstairs: a round window, shutters and a small balcony.
  cyl(g, cream, [0, 6.75, 0.02], 0.62, 0.14, 0.62, [Math.PI / 2, 0, 0], 26)
  cyl(g, litWindow, [0, 6.75, 0.07], 0.5, 0.12, 0.5, [Math.PI / 2, 0, 0], 26)
  box(g, cream, [0, 6.75, 0.14], [0.06, 1, 0.04])
  box(g, cream, [0, 6.75, 0.14], [1, 0.06, 0.04])
  for (const x of [-2.15, 2.15]) {
    pane(g, [x, 4.35, 0], 1.05, 1.45, litWindow)
    pane(g, [x, 1.65, 0], 1.2, 1.5, litWindow)
    for (const side of [-1, 1]) {
      shutter(g, blue, '#6d91aa', [x + side * 0.88, 4.35, 0.07], 0.46, 1.6, 10)
      shutter(g, blue, '#6d91aa', [x + side * 0.95, 1.65, 0.07], 0.46, 1.65, 10)
    }
    hood(g, cream, [x, 5.16, 0.02], 1.4, 'key')
    railing(g, iron, [x, 3.42, 0.46], 1.3, 0.34, 9)
    flowerbox(g, [x, 3.42, 0.24])
    flowerbox(g, [x, 0.68, 0.24])
  }
  for (const side of [-1, 1]) pane(g, [side * 3.5, 4.3, -2.7], 1.1, 1.4, lateWindow, (side * Math.PI) / 2)
  entry(s, [0, 0, 0.02], w, h, '#b34a2d', false, true)
  board(g, s.stop, [0, 3.62, 0.24], 2.7)
  // Climbing green, a lantern and a gate that is never closed.
  for (let i = 0; i < 26; i++) {
    const t = i / 26
    oval(g, ['#6d8d3d', '#8aa548', '#577c3c'][i % 3], [-3.35 + Math.sin(i * 2.1) * 0.24 + t * t * 1.5, 0.3 + t * 5.5, 0.1], [0.24, 0.22, 0.13], undefined, 7)
    if (i % 5 === 2) oval(g, '#e58d7a', [-3.3 + Math.sin(i * 2.1) * 0.2 + t * t * 1.5, 0.42 + t * 5.5, 0.22], [0.09, 0.09, 0.07], undefined, 7)
  }
  rod(g, iron, [1.05, 2.85, 0.05], [1.05, 2.85, 0.42], 0.03)
  box(g, lantern, [1.05, 2.58, 0.42], [0.2, 0.32, 0.2])
  box(g, iron, [1.05, 2.78, 0.42], [0.28, 0.07, 0.28])
  box(g, '#c98a5a', [0, 0.03, 1.4], [1.5, 0.05, 2.1])
  for (const side of [-1, 1]) {
    for (let i = 0; i < 7; i++) {
      const tall = 0.84 + (i % 2) * 0.1
      box(g, '#fff0d2', [side * (1.75 + i * 0.32), 0.42, 2.7], [0.13, tall, 0.07])
      cyl(g, '#fff0d2', [side * (1.75 + i * 0.32), 0.47 + tall / 2, 2.7], 0.005, 0.1, 0.092, [0, Math.PI / 4, 0], 4).scale.z = 0.54
    }
    box(g, '#fff0d2', [side * 2.7, 0.5, 2.68], [2.1, 0.08, 0.05])
  }
  planter(g, [-1.35, 0, 0.7], 0.9)
  planter(g, [1.45, 0, 0.7], 0.9)
  // The room beyond. Unlit paint keeps it warm at noon as well as at dusk.
  const room = cosy
  box(room, '#f4b878', [0, 1.7, -4.6], [4.2, 3.4, 0.1])
  for (const side of [-1, 1]) box(room, '#eba567', [side * 2.05, 1.7, -2.5], [0.1, 3.4, 4.2])
  box(room, '#ffd9a0', [0, 3.36, -2.5], [4.2, 0.1, 4.2])
  for (let i = 0; i < 9; i++) box(room, i % 2 ? '#c98350' : '#bd7746', [-1.84 + i * 0.46, 0.02, -2.4], [0.45, 0.04, 4.5])
  oval(room, '#c9573a', [0, 0.05, -2.3], [1.15, 0.015, 0.85], undefined, 28)
  oval(room, '#ffe3b0', [0, 0.06, -2.3], [0.8, 0.015, 0.56], undefined, 28)
  for (let i = 0; i < 9; i++) {
    const t = i / 8
    oval(room, '#fff7cf', [-1.8 + t * 3.6, 3.05 - Math.sin(t * Math.PI) * 0.4, -4.4], [0.06, 0.075, 0.06], undefined, 9)
  }
  box(room, '#8d5636', [-1.72, 1.3, -4.3], [0.62, 0.07, 0.4])
  for (let i = 0; i < 4; i++) box(room, [terracotta, '#548480', '#e7a14a', '#5988a7'][i], [-1.92 + i * 0.12, 1.53, -4.3], [0.1, 0.4, 0.28])
  // The way back is framed like the monitor it leads to.
  box(room, '#ffd3aa', [0, 1.5, -4.5], [2.5, 2.3, 0.16], 0.12)
  box(room, '#663d39', [0, 1.52, -4.41], [2.24, 2.02, 0.04], 0.02)
}
const makers = [studioHouse, hotel, workshop, cinema, atelier, hall, cafe, clubhouse]
export function build(stop: number) {
  const place = places[stop]
  const g = new T.Group(),
    cosy = new T.Group()
  g.position.set(place.front[0], 0, place.front[1])
  g.rotation.y = place.turn
  const site: Site = { g, stop, doors: [] }
  if (place.slug === 'home') apartment(site, cosy)
  else makers[stop - 1](site)
  shadow(g, [0, 0.035, 0.1], place.size[0] * 1.12, 2.2)
  return { ...site, cosy }
}
