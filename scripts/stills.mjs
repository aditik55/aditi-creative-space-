import {chromium} from 'playwright-core'
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
try{
  const page=await browser.newPage({viewport:{width:1440,height:900},reducedMotion:'reduce'})
  await page.goto('http://127.0.0.1:4173/',{waitUntil:'networkidle'})
  const save=async name=>{
    await page.waitForTimeout(1200)
    await page.screenshot({path:'public/images/'+name+'.jpg',quality:89,style:'main > :not(:has(canvas)){visibility:hidden!important}'})
  }
  await save('studio')
  await page.setViewportSize({width:600,height:1200})
  await save('phone')
  await page.setViewportSize({width:1440,height:900})
  await page.locator('.cta').click()
  await page.waitForSelector('nav')
  await save('river')
}finally{await browser.close()}
