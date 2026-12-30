import { chromium } from 'playwright-core'
const browser = await chromium.launch({ channel: 'chrome', args: ['--enable-unsafe-swiftshader'] })
try {
  // Pass `phone` or `desktop` to capture one orientation, so both can run side by side.
  for (const phone of [false, true]) {
    if (process.argv[2] && (process.argv[2] === 'phone') !== phone) continue
    const page = await browser.newPage({
      viewport: phone ? { width: 640, height: 1280 } : { width: 1536, height: 960 },
      reducedMotion: 'reduce',
    })
    page.setDefaultTimeout(9000)
    await page.goto(process.env.URL || 'http://127.0.0.1:4173/', { waitUntil: 'networkidle' })
    const seen = new Set()
    async function save(name) {
      await page.locator('.loading').waitFor({ state: 'detached' })
      await page.waitForTimeout(420)
      const canvas = page.locator('canvas')
      await canvas.waitFor()
      // Only capture the canvas. No controls, loading UI or portfolio text.
      const jpg = await canvas.screenshot({
        type: 'jpeg',
        quality: 97,
        style: 'main > :not(:has(canvas)){visibility:hidden!important}',
      })
      const webp = await page.evaluate(async (b64) => {
        const img = new Image()
        img.src = 'data:image/jpeg;base64,' + b64
        await img.decode()
        const c = document.createElement('canvas')
        c.width = img.width
        c.height = img.height
        c.getContext('2d').drawImage(img, 0, 0)
        return c.toDataURL('image/webp', 0.9).split(',')[1]
      }, jpg.toString('base64'))
      if (seen.has(webp)) throw Error('Camera did not update at ' + name)
      seen.add(webp)
      const { writeFileSync } = await import('node:fs')
      writeFileSync(
        'public/images/' + name + (phone ? '-phone' : '') + '.webp',
        Buffer.from(webp, 'base64'),
      )
    }
    await save('studio')
    await page.locator('.cta').click()
    await page.waitForSelector('nav')
    const stops = ['paris', 'about', 'journey', 'skills', 'content', 'design', 'projects', 'contact', 'connect', 'home']
    for (const [i, name] of stops.entries()) {
      const button = page.locator('nav button').nth(i)
      if (i) await button.click()
      await page
        .locator('nav button[aria-current]')
        .filter({ hasText: await button.innerText() })
        .waitFor()
      await save('city/' + name)
    }
    await page.close()
  }
} finally {
  await browser.close()
}
