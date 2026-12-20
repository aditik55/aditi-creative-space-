import {chromium} from 'playwright-core'
import {mkdirSync} from 'node:fs'
mkdirSync('checks',{recursive:true})
const browser=await chromium.launch({channel:process.env.BROWSER||'chrome',timeout:12000,args:['--enable-unsafe-swiftshader','--disable-background-timer-throttling']})
const page=await browser.newPage({viewport:{width:1280,height:800}})
page.on('pageerror',e=>{console.error(e);process.exitCode=1})
page.on('console',m=>{if(['error','warning'].includes(m.type())) console.log(m.text().slice(0,500))})
if(process.argv.includes('fast'))await page.emulateMedia({reducedMotion:'reduce'})
const snap=async(name)=>{await page.waitForTimeout(800);await page.screenshot({path:'checks/'+name+'.jpg',quality:88})}
try{
await page.goto(process.env.URL||'http://127.0.0.1:5173',{waitUntil:'networkidle'})
await page.waitForSelector('canvas',{timeout:12000})
await snap('desk')
if(process.argv.includes('sound')){
  await page.locator('.sound button').click()
  await page.getByLabel('Volume').fill('0.75')
  await page.waitForTimeout(300)
  if(await page.locator('.sound button').getAttribute('aria-pressed')!=='true')throw Error('Audio')
  await page.locator('.sound button').click()
  await page.getByRole('button',{name:'Fullscreen'}).click()
  await page.getByRole('button',{name:'Exit fullscreen'}).click({timeout:4000})
}
if(process.argv.includes('sizes')){
  for(const [width,height] of [[1920,900],[820,1080],[1024,768],[720,380]]){
    await page.setViewportSize({width,height})
    await snap('size'+width)
  }
}
if(process.argv.includes('mobile')){
  await page.setViewportSize({width:390,height:844})
  await snap('mobile')
}
if(process.argv.includes('fast')){
  await page.locator('.cta').click()
  await page.waitForTimeout(1150)
  await snap('city')
  if(process.argv.includes('route')){
    for(const i of [1,2,3,4,1]){
      await page.locator('nav button').nth(i).click()
      await snap('stop'+i)
      if(i===2){
        await page.getByRole('button',{name:'Next project'}).click()
        await page.getByText('Orbit',{exact:true}).waitFor({timeout:2000})
        await page.getByRole('button',{name:'Previous project'}).click()
      }
      if(await page.locator('nav button').nth(i).getAttribute('aria-current')!=='step')throw Error('Navigation '+i)
    }
  }
}
if(process.argv.includes('cta')){
  await page.locator('.cta').click()
  await snap('more')
  await page.waitForTimeout(1700)
  await snap('flight')
  await page.waitForTimeout(2400)
  await snap('arrival')
  await page.mouse.wheel(0,innerStep())
  await page.waitForTimeout(1400)
  await snap('walkend')
  if(await page.locator('nav button').nth(1).getAttribute('aria-current')!=='step')throw Error('Wheel')
  await page.keyboard.press('ArrowLeft')
  await page.waitForTimeout(1900)
  if(await page.locator('nav button').nth(0).getAttribute('aria-current')!=='step')throw Error('Reverse')
  function innerStep(){return page.viewportSize().height*1.2}
}
}finally{await browser.close()}
