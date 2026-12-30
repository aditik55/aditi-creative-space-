// Normal-motion checks for the things a single still frame cannot prove.
import { chromium } from 'playwright-core'
import { strict as assert } from 'node:assert'
import { mkdirSync } from 'node:fs'
const url = process.env.URL || 'http://127.0.0.1:5173/'
const only = process.argv[2]
mkdirSync('checks', { recursive: true })
const browser = await chromium.launch({
  channel: process.env.BROWSER || 'chrome',
  args: ['--enable-unsafe-swiftshader'],
})
const errors = []
async function open(path = '') {
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } })
  page.setDefaultTimeout(12000)
  page.on('pageerror', (e) => errors.push(e.message))
  await page.goto(url + path)
  await page.locator('.loading').waitFor({ state: 'detached' })
  await page.locator('canvas').waitFor()
  return page
}
async function phone(path = '', prepare) {
  const page = await browser.newPage({ viewport: { width: 412, height: 839 }, deviceScaleFactor: 2.6, isMobile: true, hasTouch: true })
  page.setDefaultTimeout(12000)
  page.on('pageerror', (e) => errors.push(e.message))
  await prepare?.(page)
  await page.goto(url + path)
  if (!prepare) await page.locator('.loading').waitFor({ state: 'detached' })
  return page
}
// Drags a finger up by some pixels (or down, if negative) and lets go.
async function finger(page) {
  const client = await page.context().newCDPSession(page)
  const touch = (type, y) => client.send('Input.dispatchTouchEvent', { type, touchPoints: y === undefined ? [] : [{ x: 206, y }] })
  return async (far, ms) => {
    const start = far > 0 ? 630 : 200,
      n = Math.max(3, Math.round(ms / 16))
    await touch('touchStart', start)
    for (let i = 1; i <= n; i++) {
      await touch('touchMove', start - (far * i) / n)
      await page.waitForTimeout(12)
    }
    await touch('touchEnd')
  }
}
const at = (page, i) =>
  page.waitForFunction((i) => document.querySelectorAll('nav button')[i]?.hasAttribute('aria-current'), i)
// Average colour difference (0-255) between two frames of the same region.
async function change(page, a, b) {
  return page.evaluate(
    async (shots) => {
      const [x, y] = await Promise.all(
        shots.map(async (shot) => {
          const img = new Image()
          img.src = 'data:image/png;base64,' + shot
          await img.decode()
          const c = Object.assign(document.createElement('canvas'), { width: 160, height: 100 })
          const ctx = c.getContext('2d')
          ctx.drawImage(img, 0, 0, 160, 100)
          return ctx.getImageData(0, 0, 160, 100).data
        }),
      )
      return x.reduce((sum, v, i) => sum + Math.abs(v - y[i]), 0) / x.length
    },
    [a.toString('base64'), b.toString('base64')],
  )
}
const checks = {
  async tunnel() {
    const page = await open()
    await page.locator('.cta').click()
    await page.waitForTimeout(3000)
    const clip = { x: 200, y: 150, width: 1000, height: 650 }
    const first = await page.screenshot({ clip })
    await page.waitForTimeout(250)
    const moved = await change(page, first, await page.screenshot({ clip, path: 'checks/living-tunnel.png' }))
    assert.ok(moved > 4, 'The tunnel is not moving: ' + moved)
    await at(page, 0)
    assert.equal(new URL(page.url()).hash, '#paris')
    await page.goBack()
    await page.locator('.cta').waitFor()
    await page.close()
  },
  async city() {
    const page = await open('#paris')
    await at(page, 0)
    const sky = { x: 190, y: 110, width: 900, height: 200 }
    await page.waitForTimeout(600)
    const day = await page.screenshot({ clip: sky })
    await page.getByLabel('Evening lights').click()
    await page.waitForTimeout(2000)
    const dusk = await page.screenshot({ clip: sky })
    assert.ok((await change(page, day, dusk)) > 25, 'Evening did not reach the sky')
    // Buildings are destinations as well as scenery.
    await page.mouse.click(1000, 520)
    await at(page, 3)
    await page.waitForFunction(() => location.hash === '#skills')
    await page.locator('.panel').waitFor()
    await page.screenshot({ path: 'checks/living-evening.jpg', quality: 88 })
    // Look around with the panel shut: walking on must not reopen it.
    await page.keyboard.press('Escape')
    await page.locator('.prompt').waitFor()
    assert.equal(new URL(page.url()).hash, '#skills')
    await page.mouse.wheel(0, 700)
    await at(page, 4)
    await page.locator('.prompt').waitFor()
    // Change of mind halfway: the last choice wins.
    await page.locator('nav button').nth(6).click()
    await page.waitForTimeout(500)
    await page.locator('nav button').nth(5).click()
    await page.locator('.panel').waitFor()
    assert.equal(new URL(page.url()).hash, '#design')
    await page.close()
  },
  async home() {
    const page = await open('#connect')
    await page.keyboard.press('ArrowRight')
    await page.getByRole('button', { name: 'Step inside' }).click()
    await page.waitForTimeout(3600)
    await page.screenshot({ path: 'checks/living-door.jpg', quality: 88 })
    // Scrolling and arrow keys must not pull Aditi back out of the doorway.
    await page.mouse.wheel(0, -900)
    await page.keyboard.press('ArrowLeft')
    const again = page.locator('.cta', { hasText: 'Walk with me again' })
    await again.waitFor({ timeout: 20000 })
    assert.equal(new URL(page.url()).hash, '')
    await page.waitForTimeout(700)
    await page.screenshot({ path: 'checks/living-return.jpg', quality: 88 })
    // The loop replays, and leaving halfway is always possible.
    await again.click()
    await at(page, 0)
    await page.keyboard.press('End')
    await page.getByRole('button', { name: 'Step inside' }).click()
    await page.waitForTimeout(1500)
    await page.getByRole('button', { name: 'Return home' }).click()
    await again.waitFor()
    await page.waitForTimeout(1500)
    assert.equal(await page.locator('nav').count(), 0)
    await page.close()
  },
  async door() {
    const page = await open('#home')
    await at(page, 9)
    await page.waitForTimeout(900)
    const inside = page.getByRole('button', { name: 'Return home' })
    const cursor = () => page.locator('canvas').evaluate((c) => c.style.cursor)
    // The wall beside the door is only a wall.
    await page.mouse.move(870, 400)
    assert.equal(await cursor(), '')
    await page.mouse.click(870, 400)
    await page.waitForTimeout(500)
    assert.equal(await inside.count(), 0, 'The wall let the visitor in')
    // The door invites, and an eager double click opens it once.
    await page.mouse.move(965, 570)
    await page.waitForFunction(() => document.querySelector('canvas').style.cursor === 'pointer')
    await page.waitForTimeout(600)
    await page.screenshot({ path: 'checks/living-invite.jpg', quality: 88 })
    const from = Date.now()
    await page.mouse.dblclick(965, 570)
    await inside.waitFor()
    assert.equal(await cursor(), '', 'The pointer still points at the door')
    await page.waitForTimeout(1500)
    await page.mouse.click(965, 570)
    await page.locator('.cta', { hasText: 'Walk with me again' }).waitFor({ timeout: 20000 })
    assert.ok(Date.now() - from < 17000, 'The walk home started over')
    assert.equal(new URL(page.url()).hash, '')
    await page.close()
  },
  // Phones: a flick is one walk, and 3D that is slow or taken away comes back.
  async swipe() {
    const page = await phone('#about')
    await page.locator('.panel').waitFor()
    await page.locator('.close').first().tap()
    await page.waitForTimeout(400)
    const flick = await finger(page)
    const from = Date.now()
    await flick(560, 200)
    await page.waitForTimeout(600)
    assert.equal(await page.locator('[role=status]').first().textContent(), 'Walking to Journey')
    await page.locator('.prompt').waitFor()
    assert.ok(Date.now() - from > 3500, 'The flick rushed Aditi along: ' + (Date.now() - from))
    await page.waitForTimeout(600)
    await at(page, 2)
    assert.equal(await page.locator('.prompt').count(), 1, 'She walked on by herself')
    await flick(-160, 130)
    await page.waitForTimeout(300)
    assert.equal(await page.locator('[role=status]').first().textContent(), 'Walking to About')
    await page.locator('.prompt').waitFor()
    await at(page, 1)
    // A touch that hardly moves is not a walk. A tap on a name is.
    await flick(12, 60)
    await page.waitForTimeout(500)
    await at(page, 1)
    await page.locator('nav button').nth(2).tap()
    await page.locator('.panel').waitFor()
    await page.waitForTimeout(500)
    await at(page, 2)
    await page.close()
  },
  async slow() {
    let release
    const gate = new Promise((r) => (release = r))
    const page = await phone('', (p) => p.route('**/models/aditi.glb', async (route) => (await gate, route.continue())))
    await page.locator('.loading').waitFor({ state: 'detached', timeout: 15000 })
    // Usable as stills in the meantime, and live again without losing the place.
    assert.equal(await page.locator('.still').count(), 1)
    await page.locator('.cta').tap()
    await page.locator('nav button').nth(3).tap()
    await page.locator('.panel').waitFor()
    release()
    await page.locator('.still').waitFor({ state: 'detached' })
    await at(page, 3)
    await page.locator('nav button').nth(4).tap()
    await page.waitForTimeout(700)
    assert.equal(await page.locator('[role=status]').first().textContent(), 'Walking to Content')
    // Leaving for another app takes the graphics away. Coming back restores them.
    await page.locator('.panel').waitFor()
    const visible = (state) =>
      page.evaluate((state) => {
        Object.defineProperty(document, 'visibilityState', { value: state, configurable: true })
        document.dispatchEvent(new Event('visibilitychange'))
      }, state)
    await visible('hidden')
    await page.locator('canvas').evaluate((c) => c.getContext('webgl2').getExtension('WEBGL_lose_context').loseContext())
    await page.locator('.still').waitFor()
    await visible('visible')
    await page.locator('.still').waitFor({ state: 'detached' })
    await at(page, 4)
    await page.waitForTimeout(600)
    await page.screenshot({ path: 'checks/living-restored.jpg', quality: 88 })
    await page.close()
  },
  async links() {
    const page = await open('#contact')
    await at(page, 7)
    await page.getByRole('heading', { name: 'Say hello!' }).waitFor()
    await page.reload()
    await at(page, 7)
    await page.locator('.back').click()
    await page.locator('.cta').waitFor()
    assert.equal(new URL(page.url()).hash, '')
    await page.goBack()
    await at(page, 7)
    // Links shared before the neighbourhood grew still arrive somewhere sensible.
    for (const [old, i] of [['work', 5], ['experience', 2]]) {
      await page.goto('about:blank')
      await page.goto(url + '#' + old)
      await at(page, i)
    }
    await page.close()
  },
}
try {
  for (const [name, check] of Object.entries(checks)) {
    if (only && only !== name) continue
    try {
      await check()
      console.log('Completed', name)
    } catch (e) {
      errors.push(name + ': ' + e.message)
      console.error(errors.at(-1))
    }
  }
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
