// Close-ups of Aditi's face with the head straight: front, three-quarter and profile.
// node scripts/face.mjs [folder] [model.glb ...]   Several models are stacked, one row each.
// REFERENCES="front.png,side.png" adds a row of local pictures to compare with.
import fs from 'node:fs'
import path from 'node:path'
import { chromium } from 'playwright-core'
const [folder = 'checks/face', ...given] = process.argv.slice(2)
const models = given.length ? given : ['public/models/aditi.glb']
const references = (process.env.REFERENCES || '').split(',').filter(Boolean)
const root = path.resolve(import.meta.dirname, '..')
const size = 520
fs.mkdirSync(folder, { recursive: true })
const browser = await chromium.launch({ channel: 'chrome' })
try {
  const page = await browser.newPage({ viewport: { width: size * 3, height: size * (models.length + (references.length ? 1 : 0)) } })
  page.on('pageerror', (e) => console.log('PAGEERROR', e.message))
  // Nothing leaves this computer: every request is answered from the project folder.
  await page.route('**/*', (route) => {
    const at = new URL(route.request().url()).pathname
    if (at === '/')
      return route.fulfill({
        contentType: 'text/html',
        body: `<body style="margin:0;background:#1c1e20"><script type="importmap">{"imports":{"three":"/node_modules/three/build/three.module.js","three/addons/":"/node_modules/three/examples/jsm/"}}</script><canvas id="view" style="display:block"></canvas>${references
          .map((_, i) => `<img src="/reference/${i}" style="width:${size}px;height:${size}px;object-fit:cover;object-position:50% 25%">`)
          .join('')}</body>`,
      })
    const [, kind, n] = at.split('/')
    const file = kind === 'model' ? models[n] : kind === 'reference' ? references[n] : path.join(root, at)
    if (!fs.existsSync(file)) return route.fulfill({ status: 404, body: '' })
    const type = file.endsWith('.js') ? 'text/javascript' : file.endsWith('.png') ? 'image/png' : 'model/gltf-binary'
    return route.fulfill({ body: fs.readFileSync(file), contentType: type })
  })
  await page.goto('http://face.test/')
  await page.addScriptTag({
    type: 'module',
    content: `
import * as T from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
const size = ${size}, count = ${models.length}, clay = ${!!process.env.CLAY}
const renderer = new T.WebGLRenderer({ canvas: view, antialias: true, preserveDrawingBuffer: true })
renderer.setSize(size * 3, size * count)
renderer.toneMapping = T.ACESFilmicToneMapping
renderer.setScissorTest(true)
renderer.shadowMap.enabled = true
renderer.shadowMap.type = T.PCFShadowMap
for (let n = 0; n < count; n++) {
  const { scene: doll, animations } = await new GLTFLoader().loadAsync('/model/' + n)
  const scene = new T.Scene()
  scene.background = new T.Color('#1c1e20')
  scene.add(doll)
  doll.traverse((o) => {
    if (!o.isMesh) return
    o.frustumCulled = false
    o.receiveShadow = true
    o.castShadow = !o.material.transparent
    if (clay) { o.visible = !o.material.transparent; o.material = new T.MeshStandardMaterial({ color: '#b9b9b9', roughness: 0.5, side: 2 }) }
  })
  const mixer = new T.AnimationMixer(doll)
  mixer.clipAction(animations.find((c) => c.name === 'StandingIdle')).play()
  mixer.setTime(0)
  doll.getObjectByName('Head').rotation.set(0, 0, 0)
  scene.add(new T.HemisphereLight('#ffffff', '#a89a90', 1.7))
  const sun = new T.DirectionalLight('#fff6ec', 2.6)
  sun.position.set(-1.6, 3.4, 4)
  sun.castShadow = true
  sun.shadow.mapSize.set(2048, 2048)
  Object.assign(sun.shadow.camera, { left: -1, right: 1, top: 2, bottom: -1 })
  sun.shadow.normalBias = 0.012
  scene.add(sun)
  const camera = new T.PerspectiveCamera(${process.env.CLOSE ? 6 : 11}, 1, 0.1, 50)
  ;[0, -0.8, Math.PI / 2].forEach((turn, i) => {
    const y = ${process.env.CLOSE ? 1.555 : 1.6}
    camera.position.set(Math.sin(turn) * 3.3, y + ${process.env.LOW ? -1.2 : 0.02}, Math.cos(turn) * 3.3)
    ${process.env.CLOSE ? `camera.position.z += 0.2
    camera.lookAt(0, y, 0.2)` : `camera.lookAt(Math.sin(turn) * 0.09, y, Math.cos(turn) * 0.09 + (i === 2 ? 0.1 : 0))`}
    renderer.setViewport(i * size, (count - 1 - n) * size, size, size)
    renderer.setScissor(i * size, (count - 1 - n) * size, size, size)
    renderer.render(scene, camera)
  })
}
window.done = true`,
  })
  await page.waitForFunction('window.done', null, { timeout: 40000 })
  await page.screenshot({ path: path.join(folder, 'face.png') })
  for (const [i, name] of ['front', 'three-quarter', 'profile'].entries())
    await page.screenshot({ path: path.join(folder, name + '.png'), clip: { x: i * size, y: 0, width: size, height: size * models.length } })
  console.log('Saved the face close-ups in ' + folder)
} finally {
  await browser.close()
}
