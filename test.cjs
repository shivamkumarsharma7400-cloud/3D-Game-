const fs=require('fs'),vm=require('vm'),assert=require('assert')
let E={},get=k=>E[k]??={style:{},classList:{add(){},remove(){}},getContext:t=>t=='webgl'?web:draw, setPointerCapture(){}}
let logs=[],glsl=[],noop=()=>{},web=new Proxy({canvas:get('gl'),getShaderParameter:()=>true,getUniformLocation:(_,n)=>n,shaderSource:(_,src)=>glsl.push(src),uniform4f:(n,...a)=>logs.push([n,...a]),drawElements:(m,a,b)=>logs.push(['draw',a,b])},{get:(o,k)=>o[k]||noop}),draw=new Proxy({canvas:get('stage'),createRadialGradient:()=>({addColorStop(){}})},{get:(o,k)=>o[k]||noop})
let keys=['left','right','guard','jump','punch','kick','throw'].map(id=>Object.assign(get(id),{id}))
Object.assign(global,{document:{querySelector:get,getElementById:get,querySelectorAll:n=>n=='nav button'?keys:[],addEventListener:noop},innerWidth:900,innerHeight:414,devicePixelRatio:1,window:global,requestAnimationFrame:noop,onresize:null,onkeyup:null,onkeydown:null,onblur:null})
for(let f of ['actors','motion','game'])vm.runInThisContext(fs.readFileSync('assets/'+f+'.js','utf8'))
function step(n){for(let i=0;i<n;i++)update(1/60)}
function tap(key){get(key).onpointerdown({preventDefault(){}});get(key).onpointerup()}
function dump(id){logs.length=0;render();assert(logs.length>90)}
dump(0);play();assert.equal(mode,'fight');dump(1);pause();step(30);assert.equal(time,60);play();x=-.41;y=.41;tap('throw');step(108);dump(2);assert.equal(bp,66);step(105);held.add('guard');step(200);assert(hp>=94&&hp<100);held.clear();step(900);assert.equal(mode,'end');assert.equal(hp,0)
for(let key of ['kick','punch','jump']){
 play();x=-.56;y=.56;tap(key);step(34);assert(bp<100);console.log(key,bp);mode='end'
}
play();for(let i=0;i<1500&&mode=='fight';i++){held.add('right');if(y-x<1.33)command('punch');update(1/60)}
step(68);console.log(mode,hp,bp);assert.equal(bp,0);assert.equal(mode,'end');play();assert.equal(bp,100);assert.equal(hp,100)
get('demo').onclick();assert.equal(mode,'demo');for(let i=0;i<240;i++){update(1/24);render()}step(3);assert.equal(mode,'intro')
// Verify contact and recovery at multiple display rates.
for (const hz of [30,60,90,120]){
 play();x=-.66;y=.66;bp=17;tap('throw')
 let prior=null,maxRootStep=0
 for(let i=0;i<5*hz;i++){
  update(1/hz)
  const pair=currentPair(),bot=pair[1]
  for(const actor of pair)for(const v of actor)assert(v.every(Number.isFinite))
  if(prior)maxRootStep=Math.max(maxRootStep,Math.hypot(...sub(bot[0],prior)))
  prior=bot[0]
  if(mode==='finish'||mode==='end')assert(bot[0][2]<.25,'Robot stood after a lethal throw')
 }
 assert.equal(bp,0);assert.equal(mode,'end');assert(maxRootStep<.37)
 console.log(hz+' Hz throw sample: max root step '+maxRootStep.toFixed(3)+' m')
}
play();cool=5;tap('punch');step(25);tap('punch');step(12);assert.equal(action,'rising')
for(const bot of [false,true]){
 play();x=-.69;y=.69;cool=.01
 if(bot){bp=10;tap('kick')}else hp=5
 let first=null,last=null
 for(let i=0;i<135;i++){
  step(1)
  if(mode!=='finish')continue
  const pose=currentPair()[+bot]
  if(!first)first=pose[0]
  last=pose[0]
  assert(pose.every(v=>v.every(Number.isFinite)))
 }
 console.log(bot,first.slice(0,3),last.slice(0,3));assert(last[2]<.33 && (last[0]-first[0])*(bot?1:-1)>.5)
}
