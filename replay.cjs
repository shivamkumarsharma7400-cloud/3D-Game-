// Capture a deterministic gameplay test from the web assets inside the built APK.
// Time advances explicitly so CI screenshot overhead does not change combat.
const {chromium}=require('playwright-core')
const {pathToFileURL}=require('node:url')
const assert=require('node:assert/strict')
const path=require('node:path')
;(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_BIN||'/usr/bin/google-chrome',args:['--enable-unsafe-swiftshader','--use-angle=swiftshader','--allow-file-access-from-files']})
 try {
 const page=await browser.newPage({viewport:{width:1024,height:480},hasTouch:true})
 const errors=[]
 page.on('pageerror',e=>errors.push(e.message))
 await page.addInitScript(()=>{window.requestAnimationFrame=cb=>{window.testFrame=cb;return 1}})
 await page.goto(pathToFileURL(path.resolve('out/web/assets/index.html')).href)
 // Use DOM pointer events. Keep the display in landscape and also exercise pause.
 await page.evaluate(()=>{render(); $('start').click();render();$('pause').click();$('start').click()})
 assert.equal(await page.evaluate(()=>mode),'fight')
 const commands={24:'kick',47:'punch',59:'punch',83:'jump',115:'right',128:'throw',237:'guard',284:'kick',312:'jump'}
 for(let i=0;i<342;i++){
  if(i===128||i===282)await page.mouse.up()
  if(commands[i]){
   const b=await page.locator('#'+commands[i]).boundingBox()
   if(b){
    await page.mouse.move(b.x+b.width/2,b.y+b.height/2)
    await page.mouse.down()
    if(!['right','guard'].includes(commands[i]))await page.mouse.up()
   }
  }
  const state=await page.evaluate(()=>{
   for(let j=0;j<4;j++)update(1/120)
   render()
   return [mode,hp,bp,action,ai,g.getError()]
  })
  if(i%15===0)console.log(i,state)
  assert.equal(state[5],0)
  assert.deepEqual(errors,[])
  await page.screenshot({path:'out/capture/'+String(i).padStart(4,'0')+'.jpg',quality:91,timeout:10000})
 }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
