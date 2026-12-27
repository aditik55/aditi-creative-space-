import { chromium } from 'playwright-core'
import { strict as assert } from 'node:assert'
import { mkdirSync } from 'node:fs'

const url = process.env.URL || 'http://127.0.0.1:5173/'
mkdirSync('checks', { recursive: true })
const browser = await chromium.launch({
  channel: process.env.BROWSER || 'chrome',
  args: ['--enable-unsafe-swiftshader'],
})
const errors = []
async function exercise(width, height, mode) {
  const phone = width < 500
  const page = await browser.newPage({
    viewport: { width, height },
    hasTouch: phone,
    isMobile: phone,
    reducedMotion: 'reduce',
  })
  page.setDefaultTimeout(6000)
  page.on('pageerror', (e) => errors.push(e.message))
  const requests = []
  page.on('request', (req) => requests.push(req.url()))
  if (mode === 'fallback')
    await page.addInitScript(() => {
      const context = HTMLCanvasElement.prototype.getContext
      HTMLCanvasElement.prototype.getContext = function (kind, ...rest) {
        return kind.includes('webgl') ? null : context.call(this, kind, ...rest)
      }
    })
  if (mode === 'failed-model') await page.route('**/models/aditi.glb', (route) => route.abort())
  const nav = page.locator('nav button')
  const active = page.locator('nav [aria-current="step"]')
  const still = page.locator('img.still')
  const invoke = (locator) => (phone ? locator.tap() : locator.click())
  const capture = async (name) => {
    await page.locator('.loading').waitFor({ state: 'detached' })
    if (await still.count()) await still.evaluate((img) => img.decode())
    await page.waitForTimeout(250)
    await page.screenshot({ path: 'checks/' + mode + width + '-' + name + '.jpg', quality: 89 })
    const problems = await page.evaluate(() => {
      const problems = []
      const bounds = (el) => el.getBoundingClientRect()
      const bottomBar = document.querySelector('nav')
      const panel = document.querySelector('.panel,.arrival')
      if (panel && bounds(panel).bottom > bounds(bottomBar).top) problems.push('panel overlaps nav')
      if (panel && Number(getComputedStyle(panel).opacity) < 0.9) problems.push('invisible panel')
      for (const el of document.querySelectorAll(
        '.actions button,.controls button,.back,nav button,h1,.arrival,nav,.panel',
      )) {
        const b = bounds(el)
        if (
          b.left < -0.5 ||
          b.top < -0.5 ||
          b.bottom > innerHeight + 0.5 ||
          b.right > innerWidth + 0.5 ||
          el.scrollWidth > el.clientWidth + 2
        )
          problems.push(el.tagName + ' ' + el.className + ' out of bounds')
      }
      return problems
    })
    if (problems.length) errors.push(mode + width + ' ' + name + ' ' + problems.join(', '))
  }
  try {
    await page.goto(url, { waitUntil: 'networkidle' })
    await capture('home')
    if (mode === 'fallback') {
      assert.equal(await page.locator('canvas').count(), 0)
      assert.ok(!requests.some((r) => /engine-|\.glb/.test(r)))
    }
    if (mode === 'loss') {
      await page.mouse.click(width * 0.5, height * 0.52)
    } else await invoke(page.locator('.cta'))
    await active.waitFor()
    await capture('0')
    if (phone) {
      const client = await page.context().newCDPSession(page)
      const touch = async (type, y) =>
        client.send('Input.dispatchTouchEvent', {
          type,
          touchPoints: y ? [{ x: width / 2, y }] : [],
        })
      await touch('touchStart', height * 0.54)
      for (let j = 1; j <= 10; j++) {
        await touch('touchMove', height * (0.54 - j * 0.023))
        await page.waitForTimeout(24)
      }
      await page.waitForTimeout(140)
      await touch('touchEnd')
      await page.waitForFunction(() =>
        document.querySelectorAll('nav button')[1].hasAttribute('aria-current'),
      )
    }
    for (const i of [1, 2, 3, 4]) {
      await invoke(nav.nth(i))
      await page.waitForFunction(
        (i) => document.querySelectorAll('nav button')[i]?.hasAttribute('aria-current'),
        i,
      )
      if (i === 2 && mode === 'loss') {
        await page
          .locator('canvas')
          .evaluate((c) => c.getContext('webgl2').getExtension('WEBGL_lose_context').loseContext())
        await still.waitFor()
        assert.equal(await active.textContent(), 'My work')
      }
      await capture(i)
      if (mode === 'fallback' || mode === 'failed-model' || (mode === 'loss' && i >= 2)) {
        const src = await still.evaluate((el) => el.currentSrc)
        assert.ok(src.includes(['river', 'cafe', 'atelier', 'hotel', 'quay'][i]), src)
      }
      if (i === 2) {
        await invoke(page.locator('.artwork'))
        await page.locator('dialog[open]').waitFor()
        await page.keyboard.press('Escape')
        await invoke(page.getByRole('button', { name: 'Next project' }))
        await page.getByText('Orbit', { exact: true }).waitFor()
      }
    }
    await invoke(page.locator('.sound button'))
    await page.getByLabel('Volume').focus()
    await page.keyboard.press('ArrowLeft')
    await page.waitForTimeout(300)
    assert.equal(await active.textContent(), 'Contact')
    await invoke(page.locator('.sound button'))
    await page.keyboard.press('Home')
    await page.locator('.arrival').waitFor()
    await invoke(page.locator('.back'))
    await invoke(page.locator('.work-link'))
    await page.locator('.artwork').waitFor()
    await capture('direct')
    assert.equal(await active.textContent(), 'My work')
    console.log('Completed', mode, width, height)
  } finally {
    await page.close()
  }
}

try {
  for (const size of [
    [390, 844, 'fallback'],
    [1366, 768, 'loss'],
    [820, 1080, 'webgl'],
    [320, 568, 'fallback'],
    [720, 380, 'fallback'],
    [1440, 900, 'webgl'],
    [1024, 768, 'failed-model'],
  ]) {
    if (process.argv[2] && process.argv[2] !== size[2]) continue
    try {
      await exercise(...size)
    } catch (e) {
      errors.push(size.join(' ') + ': ' + e.message)
      console.error(errors.at(-1))
    }
  }
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
