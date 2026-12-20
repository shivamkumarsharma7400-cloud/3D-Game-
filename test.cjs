const fs=require('fs'),vm=require('vm'),assert=require('assert')
let E={},get=k=>E[k]??={style:{},classList:{add(){},remove(){}},getContext:t=>t=='webgl'?web:draw, setPointerCapture(){}}
let logs=[],glsl=[],noop=()=>{},web=new Proxy({canvas:get('gl'),getShaderParameter:()=>true,getUniformLocation:(_,n)=>n,shaderSource:(_,src)=>glsl.push(src),uniform4f:(n,...a)=>logs.push([n,...a]),drawElements:(m,a,b)=>logs.push(['draw',a,b])},{get:(o,k)=>o[k]||noop}),draw=new Proxy({canvas:get('stage'),createLinearGradient:()=>({addColorStop(){}}),createRadialGradient:()=>({addColorStop(){}})},{get:(o,k)=>o[k]||noop})
let keys=['left','right','guard','jump','punch','kick','throw','dodge','ultimate'].map(id=>Object.assign(get(id),{id}))
Object.assign(global,{document:{querySelector:get,getElementById:get,querySelectorAll:n=>n=='nav button'?keys:[],addEventListener:noop},innerWidth:900,innerHeight:414,devicePixelRatio:1,window:global,requestAnimationFrame:noop,onresize:null,onkeyup:null,onkeydown:null,onblur:null})
for(let f of ['actors','motion','sound','rise','world','game'])vm.runInThisContext(fs.readFileSync('assets/'+f+'.js','utf8'))
function step(n){for(let i=0;i<n;i++)stepWorld(1/60)}
function playReady(level){play(level);if(ai==='deploy'){step(38);assert.equal(ai,'wait')}}
function tap(key){get(key).onpointerdown({preventDefault(){}});get(key).onpointerup()}
function dump(id){logs.length=0;render();assert(logs.length>90)}
dump(0);playReady();assert.equal(mode,'fight');dump(1);pause();const frozen=clock;step(30);assert.equal(clock,frozen);playReady();x=-.65;y=.65;tap('throw');step(108);dump(2);assert.equal(bp,66);step(105);held.add('guard');step(200);assert(hp>=90&&hp<100);held.clear();step(900);assert.equal(mode,'end');assert.equal(hp,0)
for(let key of ['kick','punch','jump']){
 playReady();x=-.56;y=.56;tap(key);step(34);assert(bp<100);console.log(key,bp);mode='end'
}
playReady();for(let i=0;i<1500&&mode=='fight';i++){held.add('right');if(y-x<1.42)command('punch');update(1/60)}
step(108);console.log(mode,hp,bp);assert.equal(bp,0);assert.equal(mode,'end');playReady();assert.equal(bp,100);assert.equal(hp,100)
get('demo').onclick();assert.equal(mode,'demo');for(let i=0;i<240;i++){update(1/24);render()}step(3);assert.equal(mode,'intro')
// Verify contact and recovery at multiple display rates.
for (const hz of [30,60,90,120]){
 playReady();x=-.66;y=.66;bp=17;tap('throw')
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
playReady();x=-.65;y=.65;cool=5;tap('punch');step(25);tap('punch');step(12);assert.equal(action,'rising')
for(const bot of [false,true]){
 playReady();x=-.69;y=.69;cool=.01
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
playReady(1);held.add('left');step(1200)
console.log('Retreat',worldX(),y*side)
assert(worldX()<-40&&Math.abs(y-x)<4&&hp>0)
held.clear();held.add('right');step(2500);console.log('Pass and chase',worldX(),y*side,hp)
assert(worldX()>30&&side===-1&&y*side<worldX()&&Math.abs(y-x)<4)
for(let l=1;l<=100;l++){
 playReady(l);assert.equal(level,l);assert.equal(wave,1)
 for(let n=1;n<=l;n++){
  assert.equal(wave,n);assert(bp>0);assert(!advance)
  if(wing)wing.hp=0;bp=0;actionStart=currentPair();mode='finish';finishAge=1.055;step(1)
  if(n===l){assert.equal(mode,'end');assert(profile.done.includes(l));break}
  assert(advance);assert.equal(wave,n+1);assert(kit!==null)
  x=kit;hp=44
  if(n%2===0){medkit();assert.equal(hp,84);assert.equal(kit,null)}
  x=spawnAt;step(1);assert.equal(hp,n%2===0?84:44)
 }
}
playReady(3);x=-.67;y=.65;bp=10;hp=40;tap('kick');step(126);assert(advance);
held.add('right');step(52);held.clear();medkit();assert.equal(hp,80);assert.equal(kit,null)
intro();playReady();assert.equal(level,3);assert.equal(wave,2);assert.equal(hp,80);assert(advance)
held.add('right');step(99);held.clear();assert(!advance);assert(bp>0)
console.log('All 5,050 campaign encounter transitions, healing, skipping and checkpoint reload passed')
play(4);assert.equal(ai,'deploy');step(10);command('kick');assert.equal(action,'');step(28)
held.add('left');step(35);assert.equal(heading,-180)
let runner=currentPair()[0]
assert(turn(runner[2].slice(3,7),[1,0,0])[0]<-.95)
held.clear();held.add('right');step(26);assert.equal(heading,0)
for(const run of [0,.5,1]){
 let span=0,prev=null
 for(let i=0;i<=120;i++){
  const avatar=locomotion(false,i*strideLength(run)/120,i/60,i/120,1,run,0)
  const ankle=avatar[11]
  span=Math.max(span,Math.abs(ankle[0]-avatar[17][0]))
  assert(avatar.every(p=>p.every(Number.isFinite)))
  if(i<40&&prev)assert(Math.abs(ankle[0]-prev[0])<.002)
  assert(ankle[2]>=.109)
  prev=ankle
 }
 console.log('Stride',run,span);assert(span>.56)
}
function spar(){
 switchMode('training');step(39);cool=7;x=-.65;y=.65
}
playReady(4);const save=JSON.stringify(profile.save),coins=profile.coins;
assert(wing);step(188);assert(hp<100);
spar();tap('punch');tap('punch');tap('kick');step(105);console.log('sequence',hitHistory,hp,bp,action);assert.deepEqual(hitHistory,['punch','rising','comet'])
step(26);tap('kick');step(21);assert.equal(action,'stomp');assert.equal(hitCount,4)
spar();tap('punch');tap('punch');tap('punch');step(97);assert(hitHistory.includes('air'))
spar();tap('ultimate');step(88);assert.equal(bp,412);assert.equal(power,0)
spar();ai='slash';age=.34;tap('dodge');step(10);assert(slow>1.9);assert.equal(hp,100);
spar();ai='slash';age=.34;held.add('guard');step(10);assert(weakUntil>clock);assert.equal(hp,100);held.clear();tap('punch');assert.equal(action,'counter');step(17);assert(bp<460)
spar();energy=4;tap('jump');assert(!action);step(56);tap('jump');assert.equal(action,'jump')
assert.equal(JSON.stringify(profile.save),save);assert.equal(profile.coins,coins)
switchMode('survival');step(40);bp=5;x=-.65;y=.65;tap('kick');step(145);assert.equal(wave,2);assert.equal(profile.best,1);assert.equal(JSON.stringify(profile.save),save)
for(let i=1;i<=10;i++){
 play(i*10);wave=level;encounter();assert(boss);assert.equal(modelId,i-1);assert(capacity>=160);render()
}
playReady(4);assert(wing);const initial=wing.hp;hitWing(21);assert.equal(wing.hp,initial-21)
bp=1;x=-.65;y=.65;tap('kick');step(128);assert(!wing);assert.equal(bp,initial-21);assert.equal(mode,'fight')
profile.coins=45;buy(1);assert.equal(profile.coins,20);assert.equal(heroLife(),110);buy(1);assert.equal(profile.coins,20)
playReady(2);action='kick';assert.equal(learn(20),20);learn(20);assert(learn(20)<10);assert.equal(decide(),'thrust')
console.log('Modes, wing, bosses, upgrades, adaptive AI, stamina, timed defense and attack chains passed')
playReady(4);let before=profile.coins
x=-.65;y=.65;bp=1;tap('kick');step(128);assert(!wing);assert.equal(killCount,1);assert.equal(profile.coins,before+10)
bp=1;tap('kick');step(132);assert.equal(killCount,2);assert.equal(profile.coins,before+16)
assert(advance);wave=4;checkpoint();intro();play();assert(advance&&!wing)
console.log('Both kills credited. Road checkpoint restored without premature spawns.')
