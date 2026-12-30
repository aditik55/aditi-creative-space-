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
const slugs = ['paris', 'about', 'journey', 'skills', 'content', 'design', 'projects', 'contact', 'connect', 'home']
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
      const bottomBar = document.querySelector('.route')
      const panel = document.querySelector('.panel,.arrival,.prompt')
      if (panel && bounds(panel).bottom > bounds(bottomBar).top) problems.push('panel overlaps nav')
      const left = document.querySelector('.back,.logo'),
        right = document.querySelector('.controls')
      if (panel && right && bounds(panel).top < bounds(right).bottom && bounds(panel).right > bounds(right).left)
        problems.push('panel overlaps controls')
      // The strip of names may scroll, but the current one has to be in view.
      const strip = document.querySelector('nav'),
        current = strip?.querySelector('[aria-current]')
      if (current && (bounds(current).left < bounds(strip).left - 1 || bounds(current).right > bounds(strip).right + 1))
        problems.push('current stop is scrolled away')
      if (left && right && bounds(left).right > bounds(right).left) problems.push('top controls overlap')
      if (panel && Number(getComputedStyle(panel).opacity) < 0.9) problems.push('invisible panel')
      for (const el of document.querySelectorAll(
        '.actions button,.controls button,.back,.step,.route,h1:not(.sr-only),.arrival,.panel,.prompt,.panel h2,.panel h3',
      )) {
        const b = bounds(el)
        if (
          b.left < -0.5 ||
          (!el.closest('.panel > *') && (b.top < -0.5 || b.bottom > innerHeight + 0.5)) ||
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
    for (const i of [1, 2, 3, 4, 5, 6, 7, 8, 9]) {
      await invoke(nav.nth(i))
      await page.waitForFunction(
        (i) => document.querySelectorAll('nav button')[i]?.hasAttribute('aria-current'),
        i,
      )
      if (i === 5 && mode === 'loss') {
        await page
          .locator('canvas')
          .evaluate((c) => c.getContext('webgl2').getExtension('WEBGL_lose_context').loseContext())
        await still.waitFor()
        assert.equal(await active.textContent(), 'Design work')
      }
      await capture(i)
      if (mode === 'fallback' || mode === 'failed-model' || (mode === 'loss' && i >= 5)) {
        const src = await still.evaluate((el) => el.currentSrc)
        assert.ok(src.includes('/city/' + slugs[i]), src)
        assert.ok(await still.evaluate((el) => el.naturalWidth > 600), 'Missing still ' + src)
      }
      if (i === 5) {
        await invoke(page.locator('.artwork'))
        await page.locator('dialog[open]').waitFor()
        await page.keyboard.press('Escape')
        // Closing leaves the visitor where they are, with the way back in focus.
        await page.locator('dialog[open]').waitFor({ state: 'detached' }).catch(() => {})
        await invoke(page.getByRole('button', { name: 'Close Design work' }))
        await page.locator('.prompt').waitFor()
        await capture('closed')
        assert.equal(await active.textContent(), 'Design work')
        assert.ok(await page.evaluate(() => !!document.activeElement?.closest('.prompt')), 'Focus was lost')
        await invoke(page.locator('.prompt button'))
        await page.locator('.panel').waitFor()
        await page.keyboard.press('Escape')
        await page.locator('.prompt').waitFor()
      }
    }
    await invoke(page.locator('.sound button'))
    await page.getByLabel('Volume').focus()
    await page.keyboard.press('ArrowLeft')
    await page.waitForTimeout(300)
    assert.equal(await active.textContent(), 'Home')
    await invoke(page.locator('.sound button'))
    await page.keyboard.press('Home')
    await page.locator('.arrival').waitFor()
    await invoke(page.locator('.back'))
    await invoke(page.locator('.work-link'))
    await page.locator('.artwork').waitFor()
    await capture('direct')
    assert.equal(await active.textContent(), 'Design work')
    // Without motion, the front door leads straight back to the desk.
    await page.keyboard.press('End')
    await invoke(page.getByRole('button', { name: 'Step inside' }))
    await page.locator('.cta', { hasText: 'Walk with me again' }).waitFor()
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
    [320, 568, 'webgl'],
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
