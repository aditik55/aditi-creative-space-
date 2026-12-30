import { Color, MeshBasicMaterial, MeshLambertMaterial } from 'three'
import { texture } from '../../lib/surface'

/** Every plain surface in the city shares this one inexpensive material. */
export const matte = new MeshLambertMaterial({ vertexColors: true })

// Materials that react to the time of day.
const glass = (color: string) => new MeshLambertMaterial({ color, emissive: '#ff9d3a', emissiveIntensity: 0 })
export const litWindow = glass('#feb153')
export const lateWindow = glass('#516678')
export const shopGlass = glass('#3a525b')
/** Large panes that hold the sky by day and the party by night. */
export const skyGlass = glass('#86aab3')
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
  lateWindow.color.lerpColors(day, night, evening)
}
