'use strict';
// Each district has its own skyline, objective and champion.
const districts=[
 ['Dawn Temple','Rin leaves the last human refuge to silence the machine patrols.','#d9bbaa','#fff0d5','#7e555c','#ff7b52'],
 ['Jade Forest','Cut the hidden relay that tracks refugees through the bamboo.','#6b9691','#e6f7c9','#1e5351','#ffdaa0'],
 ['Neon Harbor','Break the signal jammers and restore the resistance radio.','#24234b','#ba83a6','#191c40','#73fcff'],
 ['Iron Foundry','Shut down the assembly lines building the invasion fleet.','#503949','#ffb279','#3f2733','#ffc760'],
 ['Dust Basilica','Recover the buried access codes from the old capital.','#d69264','#fff1b8','#994f38','#fff7d7'],
 ['Frost Pass','Cross the glacier and disable the summit sentries.','#7899bd','#efffff','#455d87','#fffef3'],
 ['Lab Zero','Free the prisoners whose memories train the machines.','#0d3948','#7ae5d5','#154055','#c4fff8'],
 ['Ember Rift','Destroy the geothermal conduits that feed the orbital guns.','#370f32','#fa8453','#421737','#ffe480'],
 ['High Orbit','Board the command station and bring down its shields.','#0c1131','#847ac4','#232146','#f0d0ff'],
 ['The Citadel','Take down the ruling Titan. Return the cities to humanity.','#2b102a','#dc6e7e','#330f26','#ffda90']
];
const units=['Scout','Bulwark','Shade','Ronin','Gunner','Sentinel','Wasp','Ravager','Echo','Titan'];
const paint=[[.23,.55,1],[.79,.41,.15],[.61,.33,1],[.97,.19,.26],[.21,.77,.56],[.36,.69,.98],[.97,.71,.13],[1,.3,.09],[.92,.38,.74],[.84,.71,.52]];
const mass=[.93,1.07,.96,1,.98,1.03,.85,1.06,1,1.12];
const zone=()=>training()?trainingUnit:Math.min(9,Math.floor(((route==='survival'?wave:level)-1)/10)%10);
let route='story',modelId=0,boss=false,wing=null,capacity=100,focusZoom=1;
let power=0,energy=100,guardAt=-5,guardWas=false,counterUntil=0,weakUntil=0,slow=0,slowHits=0;
let hitHistory=[],chainUntil=0,airUntil=0,groundUntil=0,landPose=null,hitCount=0,lastContact=-4;
let lastChoice='',repeats=0,retreat=0,second=false,trainingUnit=0,trainingBoss=false,killCount=0;
let dodgeAt=-4,shock=0,rollDir=1,bolts=[],debris=[],actionQueue=[],blockHabit=0;
const heroLife=()=>100+profile.stats[1]*10;
const training=()=>route==='training';
const finalWave=()=>route==='story'&&wave===level;
function encounter(){
 boss=training()?trainingBoss:route==='survival'?wave%10===0:level%10===0&&finalWave();
 modelId=training()?trainingUnit:boss?zone():(level+wave-2)%10;
 capacity=training()?500:Math.round((100+Math.floor((level-1)*.36)+(route==='survival'?Math.min(95,wave*3):0))*(boss?1.84:1)*[1,1.21,.86,1,.93,1.11,.83,1.09,1,1.3][modelId]);
 bp=capacity;wing=null;second=false;
 if(!boss&&!training()&&(route==='survival'?wave%3===0:level>=4&&(wave===1||wave%4===0))){
  wing={modelId:(modelId+4)%10,pos:y+.87,hp:48+Math.floor(level*.29),timer:2.05,recoil:0,fall:0}
 }
 bolts=[];debris=[];shock=0;airUntil=groundUntil=weakUntil=counterUntil=0;landPose=null;actionQueue=[];
 hitHistory=[];lastContact=-4;hitCount=0;guardAt=-5;dodgeAt=-5;guardWas=false
}
function switchMode(kind){route=kind;play(1,kind)}
function reward(n){
 if(!training()){profile.coins+=n;persist()}
}
function buy(i){
 const cost=25*(profile.stats[i]+1);
 if(profile.stats[i]>=5||profile.coins<cost)return;
 profile.coins-=cost;profile.stats[i]++;persist();shop()
}
function shop(){
 $('shop').hidden=false;$('bank').textContent=profile.coins+' coins';
 for(const [i,name] of ['Attack','Health','Stamina','Speed'].entries()){
  const e=$('skill'+i),n=profile.stats[i],cost=(n+1)*25;
  e.innerHTML=name+' · '+n+'/5<small>'+(n===5?'MAX':cost+' coins')+'</small>';
  e.disabled=profile.coins<cost||n>=5;e.onclick=()=>buy(i)
 }
}
function initRise(){
 Object.assign(moves,{dodge:[.53,2,0,0],ultimate:[1.53,.99,3.6,70],comet:[.78,.337,2.14,36],
 counter:[.51,.18,2,29],stomp:[.61,.287,2.28,25],air:[.52,.207,2.16,14]});
 $('forge').onclick=shop;
 $('endless').onclick=()=>switchMode('survival');
 $('practice').onclick=()=>{$('dojo').hidden=false};
 $('trainingStart').onclick=()=>{trainingBoss=$('champion').checked;$('dojo').hidden=true;switchMode('training')};
 $('story').onclick=()=>{$('chapters').hidden=false;chapterIndex=zone();chapter()};
 $('chapterBack').onclick=()=>{chapterIndex--;chapter()};
 $('chapterNext').onclick=()=>{chapterIndex++;chapter()};
 $('skills').onclick=()=>{$('guide').hidden=true;$('tech').hidden=false};
 if(document.createElement){
  units.forEach((name,i)=>{
   let b=document.createElement('button');b.textContent=name;b.className=i===trainingUnit?'chosen':'';
   b.onclick=()=>{trainingUnit=i;for(const e of $('bots').children)e.classList.toggle('chosen',e===b)};
   $('bots').appendChild(b)
  });
  for(const b of document.querySelectorAll('article .close'))b.onclick=()=>{b.parentNode.hidden=true}
 }
}
let chapterIndex=0;
function chapter(){
 const [name,line]=districts[chapterIndex];
 $('chapterName').textContent=(chapterIndex+1)+'  /  '+name;
 $('objective').textContent=line;
 $('chapterPlay').textContent='PLAY LEVEL '+(chapterIndex*10+1);
 $('chapterPlay').onclick=()=>{$('chapters').hidden=true;play(chapterIndex*10+1)};
 $('chapterBack').disabled=!chapterIndex;$('chapterNext').disabled=chapterIndex===9
}
function money(){
 $('wallet').textContent='◆  '+profile.coins+'   ·   UPGRADES';
 $('record').textContent='Best  '+profile.best
}
function powerUp(n){power=Math.min(100,power+n)}
function canMove(k){
 if(k==='ultimate'){
  if(power<100||y-x>3.6){show(power<100?'CHARGE POWER':'MOVE CLOSER');return false}
  power=0;shock=.21;bolts=[];ai='wait';age=0;cool=1.7;vy=0;airUntil=groundUntil=0;return true
 }
 const cost=({kick:19,punch:12,jump:23,dodge:13,throw:28})[k]||0;
 if(energy<cost){show('RECOVER');return false}
 energy-=cost;return true
}
function choose(k){
 if(k==='dodge'){dodgeAt=clock;rollDir=direction()*side>.35?1:-1;return k}
 if(k==='punch'&&counterUntil>=clock&&counterUntil>0){counterUntil=0;return 'counter'}
 if(k==='kick'&&clock<groundUntil)return 'stomp';
 if(k==='punch'&&clock<airUntil)return 'air';
 if(k==='punch'&&hitHistory[hitHistory.length-1]==='punch'&&clock<chainUntil)return 'rising';
 if(k==='kick'&&hitHistory[hitHistory.length-1]==='rising'&&clock<chainUntil)return 'comet';
 return k
}
function handleStrike(amount,source='front'){
 const dodgeAge=clock-dodgeAt;
 if(action==='ultimate'||action==='throw')return;
 if(action==='dodge'&&dodgeAge<.38){
  if(dodgeAge<.205){slow=2.1;slowHits++;powerUp(22);show('PERFECT DODGE',.93);sound('heal')}
  else show('DODGE');return
 }
 if(action==='jump'&&elapsed>.18&&elapsed<.65&&ai!=='overhead'){show('EVADE');return}
 const guarding=defending()&&!action&&stun<=0;
 const parry=guarding&&clock-guardAt<.173;
 wasHit=!guarding;impact(x+.23,1.3,guarding);
 if(guarding){
  counterUntil=clock+.59;powerUp(parry?24:7);blockHabit+=1;
  if(parry){sound("parry");weakUntil=clock+1.32;cool=1.24;ai="hurt";age=0;vy=0;enemyStart=null;guardAt=-5;show('PERFECT BLOCK',.65);return}
  amount=2;show('BLOCK')
 }else{
  blockHabit=Math.max(0,blockHabit-1);sound('hurt');actionStart=currentPair();action='';guard=0;
  actionQueue=[];hitHistory=[];show('−'+amount)
 }
 hp=Math.max(training()?1:0,hp-amount);hurtX=guarding?-.83:-3.17;
 stun=guarding?.05:.382;freeze=guarding?.018:.039
}
function hitWing(d){
 if(!wing||wing.hp<=0)return;
 wing.hp=Math.max(0,wing.hp-d);wing.recoil=.24;
 impact(wing.pos,1.22);
 if(!wing.hp){wing.fall=.001;reward(6);killCount++;if(route==='survival'){profile.best=Math.max(profile.best,killCount);persist()}}
}
function launchBolt(from,extra){
 bolts.push({at:from,z:extra?1.12:.95,extra,speed:extra?3.25:4.4});sound('move')
}
function updateWing(dt){
 if(wing){
  wing.pos=mix(wing.pos,y+.91,1-Math.exp(-8*dt));wing.recoil=Math.max(0,wing.recoil-dt);
  if(wing.hp<=0){wing.fall+=dt;if(wing.fall>.78)wing=null}
  else if(!passTime&&ai!=='deploy'&&action!=='ultimate'&&action!=='throw'){
   wing.timer-=dt;
   if(wing.timer<=0){launchBolt(wing.pos-.39,true);wing.timer=2.34}
  }
 }
 bolts=bolts.filter(b=>{
  b.at-=b.speed*dt;
  if(b.at<=x+.22){if(!passTime&&stun<=0)handleStrike(b.extra?8:12,'bolt');return false}
  return b.at-x<7
 })
}
function wingPose(){
 const w=wing,pose=rig(true,w.pos,clock,w.recoil?curve(attacks.recoil,.255-w.recoil):w.timer<.49?curve(attacks.thrust,.48-w.timer):sentry,0,0);
 for(const p of pose)p[1]+=.31;
 return w.fall?knockdown(pose,true,w.fall):pose
}
function tickState(dt){
 const blocking=defending()&&!action;
 if(blocking&&!guardWas)guardAt=clock;
 guardWas=blocking;
 energy=Math.min(100+profile.stats[2]*8,energy+dt*(action?4:28));
 if(training())hp=Math.min(heroLife(),hp+dt*8);
 shock=Math.max(0,shock-dt);
 if(!advance)updateWing(dt);
 physics(dt)
}
function impactHeight(){
 return action==='stomp'?.26:action==='punch'?1.35:action==='air'?1.86:1.51
}
function physics(dt){
 particles=particles.filter(p=>{p.x+=p.dx*dt;p.z+=p.dz*dt;p.dz-=8*dt;p.life-=dt;return p.life>0});
 for(const p of debris){
  p.z+=p.v*dt;p.v-=10*dt;p.x+=p.dx*dt;p.rot+=p.spin*dt;p.life-=dt;
  if(p.z<.04){p.z=.04;p.v=Math.abs(p.v)*.36;p.dx*=.66}
 }
 debris=debris.filter(p=>p.life>0)
}
function learn(d){
 const spam=action===lastChoice&&['punch','kick','jump'].includes(action);
 repeats=spam?repeats+1:1;lastChoice=action;
 if(repeats>=3&&clock>weakUntil&&!training()){
  guardFlash=.26;impact(y-.3,1.14,true);show('READ • MIX IT UP',.43);
  return Math.ceil(d*.39)
 }
 return d
}
let guardFlash=0;
function registerHit(d){
 const amount=Math.round(d*(1+profile.stats[0]*.09)*(clock<weakUntil?1.45:1));
 if(action!=='ultimate')powerUp(12+Math.min(11,hitCount*3));
 hitCount=clock-lastContact<1.2?hitCount+1:1;lastContact=clock;
 hitHistory.push(action);hitHistory=hitHistory.slice(-3);chainUntil=clock+1.03;
 if(action==='rising'||action==='air'){
  airUntil=clock+.87;groundUntil=0;landPose=null
 }
 if(action==='comet'||action==='jump'||action==='ultimate'){
  airUntil=0;groundUntil=clock+1.38;landPose=rig(true,y,clock,sentry,0,0);shock=.26
 }
 if(action==='stomp')groundUntil=clock+.49;
 if(wing&&(action==='ultimate'||action==='comet'||action==='jump'||wing.pos-x<1.94))hitWing(Math.ceil(amount*.72));
 for(let j=0;j<(action==='ultimate'?25:5);j++)
  debris.push({x:y-(action==="stomp"?.56:.24),z:impactHeight(),v:Math.random()*3,dx:Math.random()*5-2.5,life:1.1,spin:Math.random()*14,rot:j});
 return learn(amount)
}
function decide(){
 if(retreat>.94){retreat=0;return 'thrust'}
 if(blockHabit>=2&&level>=3){blockHabit=0;return 'overhead'}
 if(repeats>=3)return lastChoice==='kick'?'thrust':'overhead';
 const set=boss||level>=3||training()?['slash','thrust','overhead']:['slash','thrust'];
 if(modelId===8&&lastChoice)return lastChoice==='kick'?'overhead':'thrust';
 return set[(attackIndex++ + (modelId===0?0:modelId))%set.length]
}
function movePose(){
 const k=action,t=elapsed;
 if(k==='ultimate'){
  if(t<.46)return curve(attacks.rising,t*1.31);
  const a=curve(attacks.jump,(t-.46)*.92);
  a[1]+=.04*sin(PI*clamp((t-.46)/1.07));return a
 }
 if(k==='counter')return curve(attacks.punch,t<.18?t*1.27:.228+(t-.18)*.9);
 if(k==='air'){let p=curve(attacks.punch,t);p[1]+=.36*sin(PI*clamp(t/.52));p[5]+=.19;return p}
 if(k==='comet'){let p=curve(attacks.jump,t*1.263);p[3]+=360*smooth(t/.33);p[11]+=.18*sin(PI*t/.78);return p}
 if(k==='stomp')return curve([finish(0),[.15,-.08,.89,16,-24,.27,.14,.41,.11,-.24,.11,.32,.88,0],[.286,.19,.69,33,-23,-.13,-.12,.28,.06,-.24,.11,.75,.12,0],finish(.61)],t);
 if(k==='dodge')return curve([finish(0),[.22,0,.59,-38*rollDir,-59,-.23,-.27,.36,-.23,-.32,.11,.42,.11,0],finish(.53)],t);
 return curve(attacks[k],t)
}
