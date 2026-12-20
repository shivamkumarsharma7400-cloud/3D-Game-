// Offscreen capture from the same web assets the launcher loads. Fixed-step,
// so encoding or headless graphics speed does not affect combat timings.
const {chromium}=require('playwright-core')
const {pathToFileURL}=require('node:url')
const assert=require('node:assert/strict')
const path=require('node:path'),fs=require('node:fs')
;(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_BIN||'/usr/bin/google-chrome',args:['--enable-unsafe-swiftshader','--use-angle=swiftshader','--allow-file-access-from-files','--autoplay-policy=no-user-gesture-required']})
 try {
 const page=await browser.newPage({viewport:{width:1024,height:480},hasTouch:true})
 const errors=[]
 page.on('pageerror',e=>errors.push(e.message))
 await page.addInitScript(()=>{window.requestAnimationFrame=cb=>{window.testFrame=cb;return 1}})
 await page.goto(pathToFileURL(path.resolve('out/web/assets/index.html')).href)
 async function capture(name){
  await page.screenshot({path:'out/capture/'+name+'.jpg',quality:91,timeout:10000})
 }
 async function tap(sel){
  const b=await page.locator(sel).boundingBox();assert(b,sel)
  await page.touchscreen.tap(b.x+b.width/2,b.y+b.height/2)
 }
 await page.evaluate(()=>{render();window.sounds=[];window.n=0;const real=sound;sound=k=>{sounds.push([n,k]);real(k)}})
 await capture('home');await tap('#levels');await capture('levels')
 await tap('#next');await tap('#next');await tap('#next');await tap('#next')
 assert.equal(await page.locator('#grid button:last-child').innerText().then(x=>x.split('\n')[0]),'100')
 await tap('#select .close')
 await page.evaluate(()=>{selectPage(0)})
 await tap('#grid button:nth-child(3)')
 await page.evaluate(()=>render())
 await tap('#pause');await tap('#start')
 assert.equal(await page.evaluate(()=>mode),'fight')
 assert.equal(await page.evaluate(()=>level),3)
 await page.waitForFunction(()=>!document.getElementById('theme').paused&&document.getElementById('theme').currentTime>0,null,{polling:100,timeout:6000})
 let trailStart=-1,healed=false,stick=false,seen=false
 for(let i=0;i<390;i++){
  await page.evaluate(i=>{window.n=i},i)
  const [road,enemy]=await page.evaluate(()=>[advance,wave])
  if(i>=72&&enemy===1&&i%23===3)await tap('#kick')
  if(road&&trailStart<0)trailStart=i
  if(road&&i-trailStart>=8&&!stick){
   const b=await page.locator('#stick').boundingBox()
   await page.mouse.move(b.x+b.width*.82,b.y+b.height*.5);await page.mouse.down();stick=true
  }
  if(road&&!healed&&await page.isVisible('#heal')){
   await page.mouse.up();await tap('#heal');healed=true;stick=false
  }
  if(!road&&enemy>1){
   if(stick){await page.mouse.up();stick=false}
   if(!seen){seen=true;assert.equal(await page.evaluate(()=>hp),100)}
   if(i===348)await tap('#jump')
  }
  const state=await page.evaluate(()=>{
   for(let j=0;j<4;j++)stepWorld(1/120)
   render();return [mode,hp,bp,action,ai,wave,g.getError()]
  })
  if(i%20===0)console.log(i,state)
  assert.equal(state[6],0);assert.deepEqual(errors,[])
  await capture(String(i).padStart(4,'0'))
 }
 assert(healed&&seen,'Expected a pickup and second opponent')
 // Reproduce the same synthesized effects on the simulation clock for the preview.
 await page.evaluate(src=>{window.audioSource=src},fs.readFileSync('assets/sound.js','utf8'))
 const pcm=await page.evaluate(async()=>{
  const offline=new OfflineAudioContext(1,44100*13,44100)
  const src=window.audioSource
  const body=src.slice(src.indexOf('function sound(type)')).replace('music.currentTime','at')
  const playSound=new Function('music','noiseBuffer','muted','at','kind',body+';sound(kind)')
  for(const [i,k] of sounds)playSound(offline,noiseBuffer,false,i/30,k)
  const samples=(await offline.startRendering()).getChannelData(0)
  const out=Int16Array.from(samples,x=>Math.max(-32767,Math.min(32767,Math.round(x*27000))))
  const bytes=new Uint8Array(out.buffer);let binary=''
  for(let j=0;j<bytes.length;j+=32768)binary+=String.fromCharCode(...bytes.subarray(j,j+32768))
  return btoa(binary)
 })
 fs.writeFileSync('out/capture/effects.pcm',Buffer.from(pcm,'base64'))
 await page.reload()
 await page.evaluate(()=>render())
 assert.deepEqual(await page.evaluate(()=>[level,wave]),[3,2])
 console.log('Campaign checkpoint survived reload')
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
