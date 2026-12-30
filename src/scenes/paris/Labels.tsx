import { useEffect, useLayoutEffect, useMemo, useRef } from 'react'
import { useThree } from '@react-three/fiber'
import * as T from 'three'
import { texture } from '../../lib/surface'
import { places } from './plan'
import type { Shot } from './path'

const wide = 420,
  tall = 128
function pill(text: string, active: boolean) {
  return texture(wide, tall, (c) => {
    c.font = '700 50px DM, sans-serif'
    const w = Math.min(wide - 12, c.measureText(text).width + 84),
      x = (wide - w) / 2
    c.shadowColor = '#43190f55'
    c.shadowBlur = 10
    c.shadowOffsetY = 4
    c.fillStyle = active ? '#c64c29' : '#fff6e5'
    c.beginPath()
    c.roundRect(x, 10, w, 84, 42)
    c.moveTo(wide / 2 - 14, 92)
    c.lineTo(wide / 2, 112)
    c.lineTo(wide / 2 + 14, 92)
    c.fill()
    c.shadowColor = 'transparent'
    c.fillStyle = active ? '#fffbee' : '#3a241f'
    c.textAlign = 'center'
    c.fillText(text, wide / 2, 70)
  })
}
/** Building names float above the roofs at a steady, readable size. */
export function Labels({ hovered, stop, shot }: { hovered: number; stop: number; shot: Shot }) {
  const group = useRef<T.Group>(null)
  const invalidate = useThree((s) => s.invalidate)
  const looks = useMemo(
    () =>
      places.slice(1).map((p) => {
        const maps = [pill(p.nav, false), pill(p.nav, true)]
        return { maps, material: new T.SpriteMaterial({ map: maps[0], transparent: true, depthWrite: false, toneMapped: false, fog: false }) }
      }),
    [],
  )
  useEffect(
    () => () =>
      looks.forEach((l) => {
        l.maps.forEach((m) => m.dispose())
        l.material.dispose()
      }),
    [looks],
  )
  useEffect(() => invalidate(), [hovered, invalidate])
  const state = useRef({ hovered, stop })
  state.current = { hovered, stop }
  useLayoutEffect(() => {
    shot.labels = (camera, width, tallness) => {
      const phone = width / tallness < 0.92,
        { hovered, stop } = state.current
      const reach = 2 * Math.tan((camera.fov * Math.PI) / 360)
      group.current!.children.forEach((o, i) => {
        const at = i + 1,
          distance = o.position.distanceTo(camera.position),
          look = looks[i]
        const height = ((phone ? 41 : 52) * (hovered === at ? 1.14 : 1) * distance * reach) / tallness
        o.scale.set((height * wide) / tall, height, 1)
        // Signs take over once a visitor stands in front of a building.
        const here = at === stop ? shot.settled : shot.settled * 0.999
        look.material.opacity = T.MathUtils.smoothstep(distance, 9, 17) * (1 - here)
        look.material.map = look.maps[hovered === at ? 1 : 0]
        o.visible = look.material.opacity > 0.02
      })
    }
  }, [looks, shot])
  return (
    <group ref={group}>
      {places.slice(1).map((p, i) => (
        <sprite
          key={p.slug}
          material={looks[i].material}
          center={[0.5, 0.1]}
          renderOrder={8}
          position={[
            p.front[0] - Math.sin(p.turn) * p.size[1] * 0.4,
            p.size[2] + (p.slug === 'journey' ? 2.7 : p.slug === 'home' ? 3.6 : 0.5),
            p.front[1] - Math.cos(p.turn) * p.size[1] * 0.4,
          ]}
        />
      ))}
    </group>
  )
}
