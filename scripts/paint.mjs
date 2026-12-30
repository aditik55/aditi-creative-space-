// Paints the character's textures in local Chrome. Nothing is downloaded.
import { chromium } from 'playwright-core'

/** Measurements shared by the painted textures and the geometry. */
export const face = { left: 76, top: 95, size: 240 } // drawing units covered by the face sheet
/** Lip outline. Rows: distance from the centre, then the four edges from top to bottom. */
export const mouth = {
  half: 0.085,
  rows: [
    [0, -0.157, -0.1695, -0.19, -0.2135],
    [0.14, -0.153, -0.1692, -0.1896, -0.213],
    [0.35, -0.153, -0.1672, -0.1866, -0.2088],
    [0.6, -0.1535, -0.1625, -0.1778, -0.197],
    [0.82, -0.1515, -0.156, -0.1645, -0.1775],
    [1, -0.1475, -0.149, -0.15, -0.152],
  ],
}
export const dress = { hem: -0.88, top: 1.12 }

export async function paint() {
  const browser = await chromium.launch({ channel: process.env.BROWSER || 'chrome' })
  try {
    const page = await browser.newPage()
    const sheets = await page.evaluate(
      ({ face, dress, mouth }) => {
        const sheet = (w, h) => Object.assign(document.createElement('canvas'), { width: w, height: h }).getContext('2d')
        let seed = 7
        const rng = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
        const out = {}

        // Face: eyes, brows and lips on a clear sheet, centred on x = 196.
        {
          const c = sheet(1024, 1024)
          c.scale(1024 / face.size, 1024 / face.size)
          c.translate(-face.left, -face.top)
          c.lineCap = c.lineJoin = 'round'
          const both = (draw) => {
            draw(1)
            c.save()
            c.translate(392, 0)
            c.scale(-1, 1)
            draw(-1)
            c.restore()
          }
          const soft = (x, y, r, color, squash = 1) => {
            c.save()
            c.translate(x, y)
            c.scale(1, squash)
            const g = c.createRadialGradient(0, 0, 0, 0, 0, r)
            g.addColorStop(0, color)
            g.addColorStop(1, color.slice(0, 7) + '00')
            c.fillStyle = g
            c.fillRect(-r, -r, r * 2, r * 2)
            c.restore()
          }
          both((side) => {
            c.save()
            c.translate(254.5, 215)
            c.scale(1.05, 1)
            c.translate(-256, -215)
            // Lid: a little warmth, then the crease
            c.save()
            c.beginPath()
            c.rect(222, 186, 70, 26)
            c.clip()
            soft(257, 207, 30, '#c67f6c88', 0.6)
            c.restore()
            c.strokeStyle = '#a9654fcc'
            c.lineWidth = 1.3
            c.beginPath()
            c.moveTo(232, 208)
            c.bezierCurveTo(239, 194, 264, 188.5, 281, 200)
            c.stroke()
            // Eye
            const eye = new Path2D('M226 222.6 C232 209 243 200 256.5 200 C269 200 278 205.5 283.5 211.5 C279 224 269 231 256 231 C244 231 234 227.6 226 222.6Z')
            c.save()
            c.clip(eye)
            c.fillStyle = '#fdf8f4'
            c.fillRect(220, 190, 70, 50)
            soft(227, 222, 8, '#e59a8ccc')
            const iris = c.createRadialGradient(254.5, 217, 3, 254.5, 215.5, 15)
            iris.addColorStop(0, '#432b20')
            iris.addColorStop(0.5, '#6f4e3b')
            iris.addColorStop(0.8, '#573a2b')
            iris.addColorStop(1, '#33211a')
            c.fillStyle = iris
            c.beginPath()
            c.arc(254.5, 215.3, 15, 0, 7)
            c.fill()
            c.lineWidth = 0.8
            for (let i = 0; i < 44; i++) {
              const a = (i / 44) * 6.283 + rng() * 0.1
              c.strokeStyle = i % 2 ? '#a37d6155' : '#3a261c55'
              c.beginPath()
              c.moveTo(254.5 + Math.cos(a) * 7, 215.3 + Math.sin(a) * 7)
              c.lineTo(254.5 + Math.cos(a) * (10.5 + rng() * 3), 215.3 + Math.sin(a) * (10.5 + rng() * 3))
              c.stroke()
            }
            c.fillStyle = '#17100e'
            c.beginPath()
            c.arc(254.5, 215.3, 6.6, 0, 7)
            c.fill()
            // The upper lid shades the top of the eye.
            const shade = c.createLinearGradient(0, 201, 0, 210)
            shade.addColorStop(0, '#2c171278')
            shade.addColorStop(1, '#2c171200')
            c.fillStyle = shade
            c.fillRect(220, 196, 70, 20)
            c.restore()
            // Highlights stay on the same side of both eyes.
            c.fillStyle = '#ffffff'
            c.beginPath()
            c.arc(254.5 + 5 * side, 209.6, 3, 0, 7)
            c.fill()
            c.fillStyle = '#ffffff90'
            c.beginPath()
            c.arc(254.5 - 5 * side, 220.5, 1.7, 0, 7)
            c.fill()
            // Heavy upper lash line with a fan of lashes toward the outer corner
            c.fillStyle = '#17100f'
            c.fill(new Path2D('M224.6 224 C230 208 242 197 256.5 197 C270 197 279 201.8 289 205 C287.6 209 286 212 283.8 215 C277 207.8 268 204.2 256.5 204 C244.6 203.8 234.4 210.8 224.6 224Z'))
            c.strokeStyle = '#17100f'
            for (const [x, y, tx, ty, w] of [[255.5, 197.8, 256.5, 193.6, 1.3], [263.5, 198.2, 266.5, 192.6, 1.6], [271, 199.6, 276, 193, 1.8], [277.5, 201.6, 284.5, 194.6, 2], [283, 203.8, 291.5, 198.6, 2], [286, 206.4, 294.5, 204, 1.8]]) {
              c.lineWidth = w
              c.beginPath()
              c.moveTo(x, y + 1)
              c.quadraticCurveTo((x + tx) / 2 + 1.6, (y + ty) / 2 + 0.8, tx, ty)
              c.stroke()
            }
            const lower = c.createLinearGradient(229, 0, 284, 0)
            lower.addColorStop(0, '#a4695688')
            lower.addColorStop(1, '#2a1814')
            c.strokeStyle = lower
            c.lineWidth = 1.5
            c.beginPath()
            c.moveTo(229, 224.6)
            c.bezierCurveTo(243, 233.4, 269, 234.4, 283.5, 212.6)
            c.stroke()
            c.restore()
            // Brow: soft at the inner end, tapering out
            const brow = c.createLinearGradient(222, 0, 292, 0)
            brow.addColorStop(0, '#6b482f00')
            brow.addColorStop(0.12, '#6b482fcc')
            brow.addColorStop(0.45, '#54371f')
            brow.addColorStop(1, '#4a2f1d')
            c.fillStyle = brow
            c.filter = 'blur(2px)'
            c.fill(new Path2D('M223 179 C236 172.4 251 167.6 265 167.8 C277 168.2 287 174 294 184.4 C284 179.4 274 177.6 264.6 178 C251 178.8 238 182.6 226 186.4 C221.6 187.4 220 181 223 179Z'))
            c.filter = 'none'
            c.lineWidth = 0.7
            for (let i = 0; i < 46; i++) {
              const t = i / 46, x = 226 + t * 60, y = 183 - 11 * Math.sin(t * 2.3) + rng() * 5
              c.strokeStyle = '#3a241580'
              c.beginPath()
              c.moveTo(x, y)
              c.lineTo(x + 6, y - 2.6 + t * 4)
              c.stroke()
            }
          })
          // Smile, drawn from the same measurements as the sculpted lips
          const X = (t) => 196 + (t * mouth.half) / 0.00172, Y = (y) => 215 - y / 0.00172
          const edge = (k) => mouth.rows.map((r) => [r[0], r[k + 1]])
          const outline = (upper, lower) => {
            const path = new Path2D(), pts = []
            const a = edge(upper), b = edge(lower)
            for (const [t, y] of [...a].reverse()) pts.push([X(-t), Y(y)])
            for (const [t, y] of a.slice(1)) pts.push([X(t), Y(y)])
            for (const [t, y] of [...b].reverse().slice(1)) pts.push([X(t), Y(y)])
            for (const [t, y] of b.slice(1, -1)) pts.push([X(-t), Y(y)])
            pts.forEach(([x, y], i) => {
              const [nx, ny] = pts[(i + 1) % pts.length]
              if (!i) path.moveTo((x + nx) / 2, (y + ny) / 2)
              else path.quadraticCurveTo(x, y, (x + nx) / 2, (y + ny) / 2)
            })
            path.closePath()
            return path
          }
          c.filter = 'blur(3px)'
          c.fillStyle = '#d97f8490'
          c.fill(outline(0, 3))
          c.filter = 'none'
          c.fillStyle = '#7d3b3a'
          c.fill(outline(1, 2))
          c.save()
          c.clip(outline(1, 2))
          const teeth = c.createLinearGradient(0, Y(-0.167), 0, Y(-0.188))
          teeth.addColorStop(0, '#e9dcd4')
          teeth.addColorStop(0.35, '#fffdf9')
          teeth.addColorStop(1, '#f1e6df')
          c.fillStyle = teeth
          c.beginPath()
          c.ellipse(196, Y(-0.156), 42, 19.6, 0, 0, 7)
          c.fill()
          c.strokeStyle = '#cdbdb330'
          c.lineWidth = 0.7
          for (const x of [170, 178.5, 187, 196, 205, 213.5, 222]) {
            c.beginPath()
            c.moveTo(x, Y(-0.166))
            c.lineTo(x, Y(-0.192))
            c.stroke()
          }
          c.restore()
          c.filter = 'blur(1.4px)'
          const tone = (from, to, a, b) => {
            const g = c.createLinearGradient(0, Y(from), 0, Y(to))
            g.addColorStop(0, a)
            g.addColorStop(1, b)
            return g
          }
          c.fillStyle = tone(-0.151, -0.171, '#d6737d', '#b9545f')
          c.fill(outline(0, 1))
          c.fillStyle = tone(-0.182, -0.213, '#dc7f87', '#c9666f')
          c.fill(outline(2, 3))
          c.filter = 'none'
          soft(196, Y(-0.198), 22, '#ffe9e488', 0.2)
          for (const s of [-1, 1]) soft(X(s * 1.0), Y(mouth.rows.at(-1)[2]), 4.4, '#94483fb0')
          out.face = c.canvas.toDataURL('image/png')
        }

        // Denim: x runs once around the body from the centre back, y is height.
        {
          const n = 1280,
            c = sheet(n, n)
          c.fillStyle = '#243c6c'
          c.fillRect(0, 0, n, n)
          for (let i = 0; i < 70; i++) {
            const x = rng() * n, w = 30 + rng() * 120
            const g = c.createLinearGradient(x - w, 0, x + w, 0)
            const tone = rng() > 0.5 ? '#4a6da6' : '#101f44'
            g.addColorStop(0, tone + '00')
            g.addColorStop(0.5, tone + '1c')
            g.addColorStop(1, tone + '00')
            c.fillStyle = g
            c.fillRect(x - w, 0, w * 2, n)
          }
          for (let i = 0; i < 70000; i++) {
            c.fillStyle = rng() > 0.5 ? '#7d9bd01c' : '#0a14301f'
            const x = rng() * n, y = rng() * n
            c.fillRect(x, y, 1.4, 3 + rng() * 5)
          }
          const Y = (y) => (1 - (y - dress.hem) / (dress.top - dress.hem)) * n
          const X = (deg) => ((((deg + 180) % 360) + 360) % 360) / 360 * n
          const seam = (points) => {
            const run = (dx, dy, style, width, dash) => {
              c.strokeStyle = style
              c.lineWidth = width
              c.setLineDash(dash)
              c.beginPath()
              points.forEach(([x, y], i) => c[i ? 'lineTo' : 'moveTo'](x + dx, y + dy))
              c.stroke()
            }
            const flat = Math.abs(points.at(-1)[0] - points[0][0]) > Math.abs(points.at(-1)[1] - points[0][1])
            const [ox, oy] = flat ? [0, 7] : [8, 0]
            run(0, 0, '#0f1c3d90', flat ? 17 : 19, [])
            run(0, 0, '#35528a70', flat ? 9 : 10, [])
            for (const s of [-1, 1]) run(ox * s, oy * s, '#dfa9a4', 3.1, [11, 6])
          }
          const around = (y, dip = () => 0) => Array.from({ length: 181 }, (_, i) => [X(-180 + i * 1.99999), Y(y + dip(-180 + i * 2))])
          // Princess seams, front and back, drawn in as they pass the waist.
          for (const s of [-1, 1]) for (const back of [0, 1]) {
            const lane = (y) => 40 + 7 * Math.exp(-(((y - 0.6) / 0.3) ** 2)) + (y > 0.8 ? (y - 0.8) * 10 : 0)
            seam(Array.from({ length: 60 }, (_, i) => {
              const y = dress.hem + (i / 59) * (back ? 1.5 : 1.94)
              return [X(back ? 180 - s * lane(y) : s * lane(y)), Y(y)]
            }))
          }
          seam(around(0.6))
          seam(around(dress.hem + 0.035))
          seam(around(0.8, (d) => 0.045 * Math.exp(-(((Math.abs(d) - 38) / 26) ** 2))))
          seam(around(1.045))
          out.denim = c.canvas.toDataURL('image/jpeg', 0.8)
        }

        // Hair: fine strands running down the sheet.
        {
          const c = sheet(1024, 256)
          c.fillStyle = '#4a3831'
          c.fillRect(0, 0, 1024, 256)
          for (let i = 0; i < 2600; i++) {
            const x = rng() * 1024
            c.strokeStyle = ['#2a1f1b', '#65503f', '#54413a', '#342621', '#7a6152'][Math.floor(rng() * 5)] + (rng() > 0.6 ? '70' : '38')
            c.lineWidth = 0.6 + rng() * 2.4
            c.beginPath()
            c.moveTo(x, -4)
            c.bezierCurveTo(x + rng() * 5 - 2.5, 80, x + rng() * 5 - 2.5, 170, x, 260)
            c.stroke()
          }
          out.hair = c.canvas.toDataURL('image/jpeg', 0.84)
        }
        return out
      },
      { face, dress, mouth },
    )
    return Object.fromEntries(
      Object.entries(sheets).map(([name, url]) => {
        const [head, data] = url.split(',')
        return [name, { type: head.slice(5).split(';')[0], bytes: Buffer.from(data, 'base64') }]
      }),
    )
  } finally {
    await browser.close()
  }
}
