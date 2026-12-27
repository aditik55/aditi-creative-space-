import { CatmullRomCurve3, Vector3, type PerspectiveCamera } from 'three'
const spline = (nodes: number[][]) =>
  new CatmullRomCurve3(
    nodes.map((p) => new Vector3(...p)),
    false,
    'catmullrom',
    0.31,
  )
const eye = spline([
  [-24, 10.2, 9.8],
  [-8, 2.44, 6.2],
  [0.4, 2.16, 6.17],
  [6.33, 2.54, 6.48],
  [19, 1.55, 4.02],
])
const target = spline([
  [-13.35, 7.17, -7],
  [-8.47, 1.58, 0],
  [-1.51, 1.54, 0],
  [5.59, 1.51, 0],
  [13.37, 3.17, -2],
])
const walk = spline([
  [-12, 1.016, 3.4],
  [-7, 1.016, 0.28],
  [0, 1.016, 0.19],
  [7, 1.016, 0.33],
  [15.28, 1.016, -2.79],
])
const aim = new Vector3()
const projected = new Vector3()
export function frame(camera: PerspectiveCamera, progress: number, aspect: number, position: Vector3) {
  const t = progress * 0.25,
    mobile = aspect < 0.92
  walk.getPoint(t, position)
  eye.getPoint(t, camera.position)
  target.getPoint(t, aim)
  const s = Math.min(1, progress)
  camera.clearViewOffset()
  camera.aspect = aspect
  const final = Math.max(0, progress - 3)
  camera.fov = 49 + (mobile ? 12 : -4) * s + final * (mobile ? 14 : 17)
  camera.lookAt(aim)
  camera.updateMatrixWorld()
  camera.updateProjectionMatrix()
  // Keep the walk above the mobile sheet and clear of the desktop reading area.
  projected.copy(position).project(camera)
  const x = mobile ? 0.21 * final : 0.39,
    y = mobile ? 0.408 - 0.306 * final : -0.09 - 0.17 * final
  camera.setViewOffset(
    aspect,
    1,
    (s * (projected.x - x) * aspect) / 2,
    (s * (y - projected.y)) / 2,
    aspect,
    1,
  )
}
