import { Color, MeshBasicMaterial, MeshLambertMaterial } from 'three'
import { clay, enamel, pbr } from '../../lib/pbr'
import { texture } from '../../lib/surface'

/** Every plain surface in the city shares this one inexpensive material. */
export const matte = new MeshLambertMaterial({ vertexColors: true })

// Materials that react to the time of day.
const glass = (color: string) => new MeshLambertMaterial({ color, emissive: '#ff9d3a', emissiveIntensity: 0 })
export const litWindow = glass('#feb153')
export const lateWindow = glass('#516678')
export const shopGlass = pbr({ color: '#33494f', emissive: '#ff9d3a', emissiveIntensity: 0, roughness: 0.09 }, 0.85)
/** Large panes that hold the sky by day and the party by night. */
export const skyGlass = pbr({ color: '#7ea4ad', emissive: '#ff9d3a', emissiveIntensity: 0, roughness: 0.34 }, 0.6)
/** Painted doors, wrought iron and brass; and the skin of the nearest roofs. */
export const fittings = enamel(0.9)
export const roofing = clay()
/** Materials that mirror the sky, and so must darken with it. */
const mirrors = [shopGlass, skyGlass, fittings, roofing].map((m) => [m, m.envMapIntensity] as const)
export const lantern = glass('#ffd47d')
/** What shows behind an open door: always warm, in any light. */
export const inside = new MeshBasicMaterial({
  toneMapped: false,
  map: texture(64, 128, (c) => {
    const g = c.createLinearGradient(0, 0, 0, 128)
    g.addColorStop(0, '#ffd28a')
    g.addColorStop(0.55, '#ffb765')
    g.addColorStop(1, '#c9703f')
    c.fillStyle = g
    c.fillRect(0, 0, 64, 128)
  }),
})
export const signs = new MeshLambertMaterial({ emissive: '#ffffff', emissiveIntensity: 0 })

const day = new Color('#516678')
const night = new Color('#ffb45c')
export function glow(evening: number) {
  litWindow.emissiveIntensity = evening * 0.95
  lantern.emissiveIntensity = evening * 1.7
  skyGlass.emissiveIntensity = evening * 0.55
  shopGlass.emissiveIntensity = evening * 0.5
  lateWindow.emissiveIntensity = evening * 0.7
  signs.emissiveIntensity = evening * 0.42
  for (const [m, reflect] of mirrors) m.envMapIntensity = reflect * (1 - evening * 0.6)
  lateWindow.color.lerpColors(day, night, evening)
}
