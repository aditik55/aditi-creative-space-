import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
import {profile} from '../src/data/profile.ts'
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
try {
  const page=await browser.newPage({viewport:{width:1200,height:740},reducedMotion:'reduce'})
  page.setDefaultTimeout(6000)
  let requests=0
  await page.route('https://localdemo.api.sanity.io/**',async route=>{
    requests++
    assert.ok(route.request().url().includes('perspective=published'))
    await route.fulfill({json:{result:requests>1?null:{
      ...profile,name:'Aditi Test',about:'A test biography.',sample:false,
      projects:[{...profile.projects[0],link:'https://example.org',image:'https://cdn.sanity.io/fake.jpg'}]
    }}})
  })
  await page.goto(process.env.URL||'http://127.0.0.1:4173')
  await page.getByText('Aditi Test!').waitFor()
  await page.waitForTimeout(950)
  await page.locator('.cta').click()
  await page.locator('nav button').nth(1).click()
  await page.getByText('A test biography.').waitFor()
  assert.equal(await page.getByText('Sample content',{exact:false}).count(),0)
  await page.waitForTimeout(800)
  await page.screenshot({path:'checks/cms.jpg'})
  await page.reload({waitUntil:'networkidle'})
  await page.getByText('Aditi Kale!').waitFor()
  assert.equal(requests,2)
  console.log('Mocked Sanity read and empty-dataset fallback passed')
}finally{await browser.close()}
