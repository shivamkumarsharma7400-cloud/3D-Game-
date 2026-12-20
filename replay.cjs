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
 assert.equal(await page.evaluate(()=>SCAN!==null&&g.getError()===0),true,'WebGL shader bindings')
 await capture('home')
 await tap('#settings')
 async function center(sel){
  const b=await page.locator(sel).boundingBox();assert(b,sel)
  return [b.x+b.width/2,b.y+b.height/2,b.width]
 }
 const [sx,sy,sw]=await center('#punch')
 const cdp=await page.context().newCDPSession(page)
 const finger=(type,x,y)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:type==='touchEnd'?[]:[{x,y}]})
 await finger('touchStart',sx,sy);await finger('touchMove',623,312);await finger('touchEnd')
 console.log("Drag position",await center("#punch"))
 await page.locator('#size').fill('135')
 console.log("Size adjustment",await center("#punch"))
 await capture('settings')
 await tap('#apply')
 await page.reload();await page.evaluate(()=>render());await tap('#settings')
 const [nx,ny,nw]=await center('#punch')
 assert(Math.abs(nx-623)<2&&Math.abs(ny-312)<2&&Math.abs(nw/sw-1.35)<.02,'saved position and size')
 await tap('#reset');await tap('#cancel');await tap('#settings')
 assert(Math.abs((await center('#punch'))[0]-623)<2)
 await tap('#reset')
 const [hx,hy]=await center('#heal')
 await finger('touchStart',hx,hy);await finger('touchMove',sx,sy);await finger('touchEnd')
 await page.locator('#size').fill('160')
 await page.evaluate(()=>render())
 assert(await page.locator('#heal').evaluate(e=>e.classList.contains('picked')),'medkit highlight')
 const positions=await Promise.all(['stick','punch','kick','jump','guard','throw','heal','dodge','ultimate'].map(id=>center('#'+id)))
 for(const [i,[x,y,width]] of positions.entries()){
  assert(x>=width/2&&x<=1024-width/2&&y>=width/2&&y<=480-width/2)
  for(const [a,b,w] of positions.slice(i+1))assert(Math.hypot(x-a,y-b)>=(width+w)/2-.5,'overlap after drop')
 }
 await tap('#reset');await tap('#apply')
 await page.evaluate(()=>{window.sounds=[];window.n=0;const real=sound;sound=k=>{sounds.push([n,k]);real(k)}})
 await tap('#levels');await capture('levels')
 await tap('#next');await tap('#next');await tap('#next');await tap('#next')
 assert.equal(await page.locator('#grid button:last-child').innerText().then(x=>x.split('\n')[0]),'100')
 await tap('#select .close')
 await tap('#story');await capture('story');await tap('#chapters .close')
 await tap('#forge');await capture('shop');await tap('#shop .close')
 await tap('#help');await capture('controls');await tap('#skills');await capture('guide');await tap('#tech .close')
 for(let j=0;j<10;j++){
  await page.evaluate(j=>{
   play((j+1)*10);wave=level;encounter();ai='wait';render()
  },j)
  await capture('boss'+j)
 }
 await page.evaluate(()=>{profile.save=null;profile.level=1;persist();intro();render()})
 await tap('#endless');assert.equal(await page.evaluate(()=>route),'survival')
 await tap('#pause');await tap('#home')
 await tap('#practice');await tap('#bots button:nth-child(4)');await capture('training')
 await tap('#trainingStart')
 assert.equal(await page.evaluate(()=>route),'training')
 await page.waitForFunction(()=>!document.getElementById('theme').paused&&document.getElementById('theme').currentTime>0,null,{polling:100,timeout:6000})
 const len=450
 for(let i=0;i<len;i++){
  await page.evaluate(i=>{window.n=i},i)
  if(i===33||i===39)await tap('#punch')
  if(i===45||i===99)await tap('#kick')
  if(i===128)await tap('#ultimate')
  if(i===185){await tap('#pause');await tap('#home');await tap('#story');await tap('#chapterNext');await tap('#chapterNext');await tap('#chapterPlay')}
  if(i===219||i===255)await tap('#jump')
  if(i===291){await tap('#pause');await tap('#home');await tap('#endless')}
  if(i===328||i===334)await tap('#punch')
  if(i===340||i===392)await tap('#kick')
  if(i===411)await tap('#jump')
  const state=await page.evaluate(()=>{
   for(let j=0;j<4;j++)stepWorld(1/120)
   render();return [mode,hp,bp,action,ai,wave,g.getError(),route,hitHistory]
  })
  if(i%20===0)console.log(i,state)
  assert.equal(state[6],0);assert.deepEqual(errors,[])
  if(i===60)assert.equal(state[3],'rising')
  if(i===150)assert.equal(state[3],'ultimate')
  if(i===198)assert.equal(await page.evaluate(()=>!!wing&&level===21),true)
  if(i===303)assert.equal(state[7],'survival')
  await capture(String(i).padStart(4,'0'))
 }
 // Reproduce the same synthesized effects on the simulation clock for the preview.
 await page.evaluate(src=>{window.audioSource=src},fs.readFileSync('assets/sound.js','utf8'))
 const pcm=await page.evaluate(async()=>{
  const offline=new OfflineAudioContext(1,44100*15,44100)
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
 assert.deepEqual(await page.evaluate(()=>[level,wave]),[21,1])
 console.log('Campaign checkpoint survived reload')
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
