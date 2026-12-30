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
    await route.fulfill({json:{result:requests===2?null:{
      ...profile,...(requests===3&&{experience:null,achievements:null}),name:'Aditi Test',about:'A test biography.',sample:false,
      philosophy:'A test philosophy.',tools:['Test tool'],education:requests===3?null:[{title:'Test course',place:'Test school',dates:'2020'}],
      content:[{title:'Test film',kind:'Video',link:'https://example.org/film'}],
      projects:[1,2].map(n=>({...profile.projects[1],title:'Test project '+n,link:'https://example.org',image:'https://cdn.sanity.io/fake.jpg'}))
    }}})
  })
  await page.goto(process.env.URL||'http://127.0.0.1:4173')
  await page.getByText('Aditi Test!').waitFor()
  await page.waitForTimeout(950)
  await page.locator('.cta').click()
  await page.locator('nav button').nth(1).click()
  await page.getByText('A test biography.').waitFor()
  assert.equal(await page.getByText('Sample content',{exact:false}).count(),0)
  await page.getByText('A test philosophy.').waitFor()
  for(const [i,text] of [[2,'Test course'],[3,'Test tool'],[4,'Test film'],[5,'Nothing is on display'],[6,'Test project 1']]){
    await page.locator('nav button').nth(i).click()
    await page.locator('.panel').getByText(text).first().waitFor()
  }
  await page.getByRole('button',{name:'Next project'}).click()
  await page.getByRole('heading',{name:'Test project 2'}).waitFor()
  await page.waitForTimeout(800)
  await page.screenshot({path:'checks/cms.jpg'})
  await page.goto(process.env.URL||'http://127.0.0.1:4173',{waitUntil:'networkidle'})
  await page.getByText('Aditi Kale!').waitFor()
  assert.equal(requests,2)
  // Someone without a published role still gets a complete, honest page.
  await page.goto((process.env.URL||'http://127.0.0.1:4173')+'?empty#experience')
  await page.getByText('still being written').waitFor()
  assert.equal(await page.getByText('Highlights').count(),0)
  console.log('Mocked Sanity read and empty-dataset fallback passed, including an empty experience section')
}finally{await browser.close()}
