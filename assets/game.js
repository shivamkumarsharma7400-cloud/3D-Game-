'use strict';
const $=id=>document.getElementById(id), main=document.querySelector('main');
const g=$('gl').getContext('webgl',{alpha:true,antialias:true}),ctx=$('stage').getContext('2d');
if(!g){document.querySelector('h1').innerText='WebGL required';$('start').disabled=true;throw Error('WebGL disabled')}
const prog=g.createProgram();
function shader(kind,src){
 let s=g.createShader(kind);g.shaderSource(s,src);g.compileShader(s);
 if(!g.getShaderParameter(s,g.COMPILE_STATUS))throw Error(g.getShaderInfoLog(s));g.attachShader(prog,s)
}
shader(g.VERTEX_SHADER,`attribute vec3 vertex,normal,color;uniform vec4 q,offset;uniform vec2 size;uniform float facing;uniform vec3 unitTint;varying mediump vec3 rgb;varying mediump vec2 world;
vec3 rot(vec3 a){return a+2.*cross(q.xyz,cross(q.xyz,a)+q.w*a);}
void main(){
 vec3 p=rot(vertex/30000.)*offset.w;p.x*=facing;p+=offset.xyz;
 world=p.xz;gl_Position=vec4(p.x*size.x,(p.z+.123*p.y-1.09)*size.y,p.y*.32,1.);
 vec3 n=rot(normal);n.x*=facing;float a=max(0.,dot(n,normalize(vec3(-.52,-.65,.8))));
 float b=pow(max(0.,dot(n,normalize(vec3(.35,.56,.7)))),3.);
 float f=pow(max(0.,dot(n,normalize(vec3(-.32,-.85,.45)))),18.);
 float rim=pow(1.-max(0.,-n.y),3.)*max(.0,n.z+.4);
 float metal=step(color.r+.078,color.b);
 vec3 albedo=mix(color,color*vec3(.91,.89,.91),metal);
 vec3 key=vec3(1.,.945,.88)*a;
 vec3 env=vec3(.385,.389,.451)+.072*n.z;
 rgb=albedo*(env+.77*key+.31*b)+vec3(.18,.21,.26)*b+vec3(.32,.31,.29)*f*(.45+metal)+rim*vec3(.32,.32,.34);
 if(color.b>color.r*1.48&&color.b>.29)rgb=mix(rgb,unitTint*length(rgb),.72);
 if(color.g>.8 && color.r<.25)rgb=vec3(.24,.96,1.);
 rgb*=.77+.23*smoothstep(.0,.24,p.z);
}`);
shader(g.FRAGMENT_SHADER,`precision mediump float;
varying mediump vec3 rgb;varying mediump vec2 world;
uniform float scan;
void main(){
 vec3 c=rgb;
 if(scan<1.){
  float rail=floor((world.x+4.)*39.);
  float noise=fract(sin(rail*3.17)*41.5);
  float t=scan*1.92+world.y*.34-1.13+.34*noise;
  if(t<0.)discard;
  vec3 beam=mix(vec3(.05,.74,.92),vec3(.89,1.,1.),.29+noise*.65);
  c=mix(beam,rgb,smoothstep(.09,.53,t));
  c+=vec3(.12,.48,.48)*(1.-smoothstep(.0,.14,t));
 }
 gl_FragColor=vec4(c,1.);
}`);
g.linkProgram(prog);g.useProgram(prog);g.enable(g.DEPTH_TEST);
const SCAN=g.getUniformLocation(prog,"scan");
function decode(s){
 const binary=atob(s), bytes=new Uint8Array(binary.length);
 for(let i=0;i<binary.length;i++)bytes[i]=binary.charCodeAt(i);
 return bytes
}
g.bindBuffer(g.ARRAY_BUFFER,g.createBuffer());g.bufferData(g.ARRAY_BUFFER,armor(decode(buffer)),g.STATIC_DRAW);
g.bindBuffer(g.ELEMENT_ARRAY_BUFFER,g.createBuffer());g.bufferData(g.ELEMENT_ARRAY_BUFFER,decode(indices),g.STATIC_DRAW);
for(let [name,type,ix] of [['vertex',g.SHORT,0],['normal',g.BYTE,6],['color',g.UNSIGNED_BYTE,9]]){
 const a=g.getAttribLocation(prog,name);g.enableVertexAttribArray(a);g.vertexAttribPointer(a,3,type,ix!==0,12,ix)
}
const Q=g.getUniformLocation(prog,'q'),O=g.getUniformLocation(prog,'offset'),S=g.getUniformLocation(prog,'size'),names=Object.keys(parts);
const FACING=g.getUniformLocation(prog,'facing'),TINT=g.getUniformLocation(prog,'unitTint');
const tints=[[.22,.46,.96],[.71,.28,.91],[.16,.76,.67],[.99,.46,.12],[.86,.19,.27]];
const localX=v=>side*v-cam;
let W,H,px,arena;
function resize(){
 W=innerWidth;H=innerHeight;px=Math.min(H/3.73,W/6.06);
 for(const id of ['gl','stage']){let c=$(id),ratio=Math.min(1.7,devicePixelRatio,1600/W);c.width=W*ratio;c.height=H*ratio}
 g.viewport(0,0,g.canvas.width,g.canvas.height);ctx.setTransform(ctx.canvas.width/W,0,0,ctx.canvas.height/H,0,0);arena=null
}
onresize=resize;resize();
const floor=()=>H*.5+1.09*px;
let mode='intro',x=-1.94,y=1.91,hp=100,bp=100,action='',elapsed=0,ai='wait',age=0,cool=.6,clock=0,event='',until=0,shake=0,stun=0,particles=[],origin=0,lock=0;
let level=1,wave=1,side=1,cam=0,advance=false,spawnAt=0,kit=null,stock=false,pausedFrom='fight',page=0,passTime=0,passDir=1,forwardTime=0;
let joystick=0,stickId=null,stickGuard=false,stickJump=false,previousStep=0;
let profile={level:1,done:[],save:null,muted:false,stats:[0,0,0,0],coins:0,best:0};
try{Object.assign(profile,JSON.parse(localStorage.getItem('counter.v2')||'{}'))}catch{}
muted=!!profile.muted;
function persist(){try{localStorage.setItem('counter.v2',JSON.stringify(profile))}catch{}}
const maxLife=()=>capacity;
const worldX=()=>x*side;
function checkpoint(){
 if(route!=="story")return;profile.level=level;profile.save={level,wave,hp,power,stock,advance,kit:kit!=null,dist:advance?spawnAt-worldX():0,kitOffset:kit!=null?kit-worldX():0};
 persist()
}
let wasHit=false;
let queued='',queueUntil=0,guard=0,freeze=0,attackIndex=0,finishAge=0;
let vx=0,vy=0,hurtX=0,hurtY=0,phaseX=0,phaseY=0,walkX=0,walkY=0;
let heading=0,runX=0,runY=0;
function paceLegs(dt,dx,dy=0){
 const speed=Math.abs(dx)/dt,enemySpeed=Math.abs(dy)/dt;
 const approach=(a,b,k)=>mix(a,b,1-Math.exp(-k*dt));
 walkX=approach(walkX,clamp(speed/.42),20);
 runX=approach(runX,smooth((speed-1.21)/.99),13);
 walkY=approach(walkY,clamp(enemySpeed/1.42),16);
 runY=approach(runY,smooth((enemySpeed-1.3)/1.1),13);
 phaseX+=Math.abs(dx)/strideLength(runX);phaseY+=Math.abs(dy)/(1.117*strideLength(runY));
 const turnTo=speed>.14?(dx<0?-180:0):(advance?heading:0);
 heading+=clamp(turnTo-heading,-dt*1020,dt*1020)
}
let flash=0,actionStart=null,enemyStart=null;
const held=new Set(),moves={punch:[.525,.228,1.49,13],rising:[.604,.264,1.47,16],kick:[.69,.29,1.57,19],jump:[.985,.498,1.66,23],throw:[3.41,1.69,1.39,34]};
function resetMotion(){
 passTime=0;hitHistory=[];slow=shock=0;actionQueue=[];bolts=[];wing=null;debris=[];guardFlash=0;airUntil=groundUntil=counterUntil=weakUntil=0;guardWas=false;guardAt=-5;
 heading=runX=runY=previousStep=0;
 queued='';guard=freeze=attackIndex=finishAge=vx=vy=hurtX=hurtY=phaseX=phaseY=walkX=walkY=flash=shake=0;
 actionStart=enemyStart=null;held.clear();wasHit=false
}
function show(t,d=.47){event=t;until=clock+d}
function release(){
 held.clear();stickId=null;joystick=0;stickGuard=stickJump=false;
 $('knob').style.transform='';document.querySelectorAll('.pressed').forEach(n=>n.classList.remove('pressed'))
}
function panel(title,caption,button){
 main.className='menu';money();$('modes').hidden=mode!=='intro';$('story').hidden=mode!=='intro';
 $('home').hidden=mode==='intro';document.querySelector('h1').textContent=title;$('caption').innerText=caption;$('start').textContent=button;
 $('levels').hidden=mode!=='intro';$('demo').hidden=mode==='paused';
 $('mute').textContent=muted?'Sound off':'Sound on';$('heal').hidden=true;release();audioState(false)
}
let demoTime=0;
function intro(){
 resetMotion();route='story';boss=false;modelId=0;focusZoom=1;mode='intro';side=1;cam=0;x=-1.93;y=1.93;hp=bp=100;action='';ai='wait';advance=false;kit=null;passTime=forwardTime=0;particles=[];
 $('pause').textContent='Ⅱ';level=profile.save?.level||profile.level||1;wave=profile.save?.wave||1;
 panel('COUNTER',profile.save?'RISE OF THE MACHINES  ·  LV '+level:'RISE OF THE MACHINES',''+(profile.save?'CONTINUE':'FIGHT'));
 $('levels').textContent='LEVELS   ·   '+profile.done.length+'/100'
}
$('demo').onclick=()=>{intro();audioState(true);mode='demo';demoTime=0;main.className='demo';$('pause').textContent='×'};
function pause(){
 if(mode==='demo'){intro();return}
 if(mode==='fight'||mode==='finish'){pausedFrom=mode;mode='paused';panel('PAUSED',route==='survival'?'SURVIVAL   /   WAVE '+wave:training()?'TRAINING   /   '+units[modelId].toUpperCase():'LEVEL '+level+'   /   ENEMY '+wave+' OF '+level,'RESUME')}
}
function play(chosen,kind='story'){
 if(mode==='paused'&&!chosen){mode=pausedFrom;main.className='';audioState(true);return}
 route=kind;lastChoice='';repeats=retreat=blockHabit=killCount=0;
 const save=!chosen&&mode==='intro'?profile.save:null;
 level=clamp(chosen||save?.level||level,1,100);
 resetMotion();side=1;x=-1.28;y=1.32;cam=0;passTime=forwardTime=0;
 wave=save?.wave||1;hp=save?.hp||heroLife();power=training()?100:save?.power||0;energy=100+profile.stats[2]*8;encounter();stock=!!save?.stock;
 advance=!!save?.advance;spawnAt=x+(save?.dist||0);kit=save?.kit?x+save.kitOffset:null;
 if(advance){bp=0;wing=null}
 age=stun=lock=0;ai='wait';cool=.82;action='';particles=[];release();
 mode='fight';main.className='';audioState(true);checkpoint();
 if(!advance)deploy();
 show(advance?'MOVE RIGHT  ›':(training()?'TRAINING':route==='survival'?'SURVIVAL':districts[zone()][0].toUpperCase()),.72)
}
function selectPage(n){
 page=clamp(n,0,4);$('select').hidden=false;$('grid').replaceChildren();
 for(let i=1+page*20;i<=20+page*20;i++){
  const btn=document.createElement('button');btn.innerHTML=i+'<small>'+(i%10===0?'BOSS':i+(i===1?' wave':' waves'))+'</small>';
  btn.className=(profile.done.includes(i)?'done ':'')+(i===level?'selected':'');
  btn.onclick=()=>{$('select').hidden=true;play(i)};
  $('grid').appendChild(btn)
 }
 $('page').textContent=(1+page*20)+' – '+(20+page*20)+'  /  100';$('prev').disabled=!page;$('next').disabled=page===4
}
$('levels').onclick=()=>selectPage(Math.floor((level-1)/20));
$('prev').onclick=()=>selectPage(page-1);$('next').onclick=()=>selectPage(page+1);
$('help').onclick=()=>{$('guide').hidden=false};$('home').onclick=intro;
for(const el of document.querySelectorAll('.close'))el.onclick=()=>{$('select').hidden=$('guide').hidden=true};
if(document.createElement)for(const b of document.querySelectorAll('nav button')){
 const cell=document.createElement('div');cell.innerHTML=b.innerHTML+b.getAttribute('aria-label');$('legend').appendChild(cell)
}
$('mute').onclick=()=>{muted=!muted;profile.muted=muted;persist();$('mute').textContent=muted?'Sound off':'Sound on';audioState(false)};
$('start').onclick=()=>{if(document.createElement&&document.querySelector('article:not([hidden])'))return;if(mode==='end'&&route!=='story'){switchMode(route);return}play(mode==='end'?(hp&&level<100?level+1:level):0)};
$('pause').onclick=pause;document.addEventListener('visibilitychange',()=>{if(document.hidden)pause()});
function medkit(){
 if(mode!=='fight')return;
 const near=kit!==null&&Math.abs(kit-worldX())<1.03;
 if(near&&hp>=heroLife()&&!stock){stock=true;kit=null;show('MEDKIT STORED');sound('heal')}
 else if(hp<heroLife()&&(near||stock)){
  const gain=Math.min(40,heroLife()-hp);hp+=gain;if(near)kit=null;else stock=false;
  sound('heal');show('+'+gain+' HP')
 }else{show('HEALTH FULL');return}
 checkpoint()
}
$('heal').onclick=medkit;
function deploy(){
 ai='deploy';age=0;trace=[];sound('deploy')
}
function nextEncounter(){
 side=1;advance=false;kit=null;y=x+2.84;encounter();ai='wait';age=0;cool=.44;
 enemyStart=null;attackIndex=wave-1;walkY=0;vy=0;action='';actionStart=null;elapsed=0;queued='';lock=0;
 deploy();checkpoint();show(boss?'BOSS  •  '+units[modelId].toUpperCase():'WAVE '+wave,.78)
}
function finishEncounter(){
 if(hp&&!training()){
  killCount++;reward(second?6:boss?55:10);
  if(route==='survival'){profile.best=Math.max(profile.best,killCount);persist()}
 }
 if(hp&&wing?.hp>0){
  second=true;
  const ally=wing;resetMotion();modelId=ally.modelId;bp=ally.hp;capacity=48+Math.floor(level*.29);y=Math.max(x+1.3,ally.pos);
  action='';ai='wait';mode='fight';stun=age=lock=0;cool=.26;show('REINFORCEMENT');return
 }
 if(training()){switchMode('training');return}

 if(route==='survival'){
  profile.best=Math.max(killCount,profile.best);persist();
  if(!hp){mode='end';panel('DEFEAT',killCount+' DOWN   /   BEST '+profile.best,'RETRY');return}
  wave++;const spot=worldX();resetMotion();x=spot;side=1;stun=lock=0;mode='fight';hp=Math.min(heroLife(),hp+12);nextEncounter();return
 }
 if(hp&&wave<level){
  const spot=worldX();
  resetMotion();x=spot;side=1;wave++;advance=true;action='';ai='wait';bp=0;
  kit=x+2.27;spawnAt=x+5.38;mode='fight';stun=lock=0;
  show('MOVE RIGHT  ›',1.6);checkpoint();return
 }
 if(hp){
  if(!profile.done.includes(level))profile.done.push(level);
  profile.level=Math.min(100,level+1);profile.save=null;persist();sound('clear')
 }else{profile.level=level;profile.save=null;persist()}
 mode='end';panel(hp?(level===100?'VICTORY':'CLEARED'):'DEFEAT',hp&&level===100?'RIN FREED THE CITIES':('LEVEL '+level+'   /   '+killCount+' DEFEATED'),hp&&level<100?'NEXT LEVEL':'RETRY')
}
function stickMotion(e){
 if(e.pointerId!==stickId)return;
 let r=$('stick').getBoundingClientRect(),dx=(e.clientX-r.left-r.width/2)/(r.width*.34),dy=(e.clientY-r.top-r.height/2)/(r.height*.34);
 const mag=Math.max(1,Math.hypot(dx,dy));dx/=mag;dy/=mag;
 joystick=Math.abs(dx)<.14?0:clamp(dx*1.27,-1,1);
 $('knob').style.transform='translate('+(dx*$('stick').offsetWidth*.252)+'px,'+(dy*$('stick').offsetWidth*.252)+'px)';
 if(dy<-.68&&!stickJump)command('jump');stickJump=dy<-.48;
 stickGuard=dy>.65
}
$('stick').onpointerdown=e=>{
 if(stickId!==null)return;e.preventDefault();stickId=e.pointerId;$('stick').setPointerCapture(e.pointerId);stickMotion(e)
};
$('stick').onpointermove=stickMotion;
$('stick').onlostpointercapture=$('stick').onpointercancel=$('stick').onpointerup=e=>{
 if(e.pointerId!==stickId)return;stickId=null;joystick=0;stickGuard=stickJump=false;$('knob').style.transform=''
};
const direction=()=>clamp(joystick+Number(held.has('right'))-Number(held.has('left')),-1,1);
const defending=()=>stickGuard||held.has('guard');
function command(key){
 if(mode!=='fight'||ai==='deploy'||!moves[key]||passTime||advance)return;
 if(action||stun>0||freeze>0){
  if(action&&actionQueue.length<2&&moves[action][0]<1.1)actionQueue.push(key);
  else if(!action&&stun<.16){queued=key;queueUntil=clock+.27}
  return
 }
 if(key==='throw'){
  if(lock>0){show('THROW RECHARGING');return}
  if(y-x>moves.throw[2]){show('MOVE CLOSER');return}
  if(energy<28){show('RECOVER');return}origin=(x+y)/2;lock=4.2;airUntil=groundUntil=0;
 }
 if(!canMove(key))return;
 actionStart=currentPair();vx=0;
 if(key==='throw'){ai='wait';age=0;cool=.64;vy=0;hurtY=0}
 key=choose(key);
 action=key;elapsed=0;queued='';sound(key==='ultimate'?'surge':'move')
}
const keys={ArrowLeft:'left',ArrowRight:'right',a:'left',d:'right',s:'guard',j:'punch',k:'kick',l:'throw',u:'ultimate',i:'dodge',' ':'jump'};
onkeydown=e=>{if(e.key==='h')medkit();else if(e.key==='Escape')pause();else if(e.key==='Enter'&&['paused','intro','end'].includes(mode))$('start').click();else if(keys[e.key]&&!e.repeat){held.add(keys[e.key]);command(keys[e.key])}};
onkeyup=e=>held.delete(keys[e.key]);onblur=()=>{held.clear();pause()};
for(const b of document.querySelectorAll('nav button')){
 b.onpointerdown=e=>{e.preventDefault();b.setPointerCapture(e.pointerId);held.add(b.id);b.classList.add('pressed');command(b.id)};
 b.onlostpointercapture=b.onpointercancel=b.onpointerup=()=>{held.delete(b.id);b.classList.remove('pressed')}
}
function impact(at,height,block=false){
 sound(block?'block':'hit');shake=block?.055:.14;
 for(let i=0;i<18;i++)particles.push({x:at,z:height,dx:(Math.random()-.5)*6,dz:Math.random()*4-1,life:.25,color:block?'#76faff':'#ffbc33'})
}
function damage(d){
 enemyStart=currentPair()[1];sound('clang');
 d=registerHit(d);bp=Math.max(0,bp-d);impact(y-(action==='stomp'?.56:.27),impactHeight());ai='hurt';age=0;cool=guardFlash>0?.06:.335;
 hurtY=['punch','rising','air'].includes(action)?.75:3.52;vy=0;flash=.091;freeze=.041;
 if(guardFlash<=0)show(({air:'AIR CHAIN',counter:'COUNTER',comet:'COMET KICK',stomp:'GROUND HIT',rising:'LAUNCH',ultimate:'OVERDRIVE'})[action]||'−'+d,.45)
}
function runRoad(dt){
 const old=x;vx=mix(vx,direction()*2.66,1-Math.exp(-14*dt));x+=vx*dt;
 paceLegs(dt,x-old);
 if(x>=spawnAt)nextEncounter()
}
function follow(dt){
 if(mode!=='fight'&&mode!=='finish')return;
 const focus=advance?worldX()+.82:action==='throw'?origin*side:worldX()+side*clamp((y-x)*.5,-1.15,1.18);
 cam=mix(cam,focus,1-Math.exp(-8.7*dt))
}
function stepWorld(dt){
 if(mode==='fight'&&slow>0){slow-=dt;dt*=.46}
 if(mode==='finish'&&hp&&finishAge<.49)dt*=.52;
 update(dt);follow(dt);
 let zoom=1;
 if(mode==='finish'&&hp)zoom+=.13*sin(PI*clamp(finishAge/1.06));
 else if(mode==='fight'&&action==='ultimate')zoom=1+.12*sin(PI*clamp(elapsed/.52))-.095*sin(PI*clamp((elapsed-.5)/.9));
 else if(mode==='fight'&&wing?.hp>0)zoom=.9;
 if(mode==='fight'&&clock<airUntil)zoom=Math.min(zoom,.91);
 focusZoom=mix(focusZoom,zoom,1-Math.exp(-dt*9))
 if(mode==='fight'&&!action&&Math.abs(phaseX-previousStep)>.49&&walkX>.38){previousStep=phaseX;sound('step')}
}
function evade(dt){
 passTime=Math.min(.51,passTime+dt);
 x=mix(passDir,y+1.315,smooth(passTime/.51));walkX=0;walkY=0;
 if(passTime>=.51){
  x=-x;y=-y;side*=-1;if(wing)wing.pos=y+.91;bolts=[];debris=[];particles=[];passTime=0;vx=vy=0;forwardTime=0;cool=.21;trace=[];enemyStart=null
 }
}
function update(dt){
 if(mode==='demo'){
  demoTime+=dt;
  for(const hit of [1.26,1.98,2.96,3.24,3.68,4.21,4.5,5.28,6.26,6.9,7.32,8.14])if(demoTime>=hit&&demoTime-dt<hit)sound(hit===6.9?'ko':hit===4.5?'block':'hit');
  if(demoTime>=10)intro();return
 }
 if(mode==='intro'){clock+=dt;return}
 if(mode==='finish'){
  flash=Math.max(0,flash-dt);physics(dt);
  if(finishAge<.572&&finishAge+dt>=.572&&(!bp||!hp)&&actionStart[bp?0:1][0][2]>.28)sound('ko');
  finishAge+=dt;
  if(finishAge>=1.06)finishEncounter()
  return
 }
 if(mode!=='fight')return;
 flash=Math.max(0,flash-dt);shake=Math.max(0,shake-dt);
 if(freeze>0){freeze-=dt;if(freeze>=0)return;dt=-freeze}
 clock+=dt;stun-=dt;lock-=dt;guardFlash-=dt;tickState(dt);
 if(!hp){actionStart=currentPair();mode='finish';finishAge=0;sound('ko');return}
 guard=clamp(guard+dt*(defending()&&!action&&stun<=0?8:-9));

 if(advance){runRoad(dt);return}
 if(passTime){evade(dt);return}
 const oldX=x,oldY=y;
 if(action){
  const [duration,hit,reach,d]=moves[action];elapsed+=dt;
  if(action==='dodge'&&elapsed<.34)x+=rollDir<0?-dt*2.35:Math.min(dt*2,Math.max(0,y-x-1.29));
  if(['comet','ultimate','air','stomp','counter'].includes(action))x+=Math.min(dt*(action==='ultimate'?5:2.3),Math.max(0,y-x-1.29));
  if(action==='ultimate'&&elapsed>=.26&&elapsed-dt<.26){
   impact(y,1.2);hitWing(26);power=0;shock=.28;freeze=.052;bp=Math.max(1,bp-18);sound('clang')
  }
  if(action==='jump'&&elapsed>.14&&elapsed<.697)x+=Math.min(dt*.96,Math.max(0,y-x-1.31));
  if(elapsed>=hit&&elapsed-dt<hit){
   if(action==='throw'){bp=Math.max(0,bp-registerHit(d));sound('ko');show('SUPLEX');impact(origin+1.23,.18);freeze=.065}
   else if(y-x<=reach)damage(d);else if(action!=='dodge')hitHistory=[]
  }
  if(elapsed>=duration){
   if(action==='throw'&&!bp){
    actionStart=currentPair();x=origin-1.06;y=origin+1.62;mode='finish';finishAge=0;shake=0;particles=[];sound('ko');return
   }
   if(action==='throw'){x=origin-1.06;y=origin+1.38;walkX=walkY=0}
   action='';actionStart=null
  }
 }else{
  let target=stun>0||defending()?0:direction()*side*2.39*(1+.04*profile.stats[3]);
  vx=mix(vx,target,1-Math.exp(-19*dt));
  x=Math.min(x+vx*dt,y-1.295);
  if(ai!=='deploy'&&target>.85&&y-x<1.32)forwardTime+=dt;else forwardTime=0;
  if(forwardTime>.27&&clock>=groundUntil&&clock>=airUntil){bolts=[];passDir=x;passTime=.001;age=0;ai='wait';sound('move');return}
 }
 if(action==='throw')return;
 const pace=(1+Math.min(.36,(level-1)*.0026+(wave-1)*.001))*(modelId===7&&bp<capacity*.5?1.38:boss?1.19:modelId===2?1.18:1);
 retreat=direction()*side<-.42?Math.min(3,retreat+dt):Math.max(0,retreat-dt*.4);
 const speed=['overhead','slash','thrust'].includes(ai)?pace:1;
 age+=dt*speed;
 if(ai==='deploy'){
  paceLegs(dt,x-oldX);
  if(age>=.62){ai='wait';age=0;cool=Math.min(cool,.47)}
  return
 }
 cool-=dt*pace;
 if(clock<groundUntil||clock<airUntil||action==='ultimate'&&bp>0){
  if(ai==='hurt'&&age>.404)ai='wait';
  vy=0
 }else if(ai==='wait'){
  const aimSpeed=clamp((y-x-1.315)*9,0,1.38+level*.005+clamp((y-x-1.63)*1.6,0,2.28));
  vy=mix(vy,-aimSpeed*(retreat>.78?1.14:modelId===2?1.17:1),1-Math.exp(-15*dt));
  y=Math.max(x+1.295,y+dt*vy);
  if(cool<=0&&(y-x<=1.383||((modelId===4||modelId===6||boss)&&y-x<3.32))){ai=y-x>1.4?'thrust':decide();age=0;vy=0;sound('warn');show('GUARD!',.31)}
 }else if(ai==='hurt'){
  if(age>=.404){ai='wait';age=0;enemyStart=null}
 }else{
  const strike=ai==='overhead'?.536:ai==='slash'?.444:.378;
  if(age>=strike&&age-dt*speed<strike){
   if(ai==='thrust'&&(modelId===4||modelId===6||boss))launchBolt(y-.66,false);
   else if(y-x<(ai==='slash'?1.69:1.85)||(action==='dodge'&&y-x<2.2))handleStrike((boss?23:17)+Math.floor((level-1)/9))
  }
  if(age>(ai==='overhead'?1.13:ai==='slash'?.92:.88)){ai='wait';cool=Math.max(cool,.133,.417-.0025*level);age=0}
 }
 const dx=action||stun>0?0:x-oldX,dy=ai==='wait'?y-oldY:0;
 paceLegs(dt,dx,dy);

 const decay=Math.exp(-10*dt);
 x+=hurtX*(1-decay)/10;y+=hurtY*(1-decay)/10;hurtX*=decay;hurtY*=decay;
 if(!bp||!hp){
  const last=currentPair();actionStart=last;mode='finish';finishAge=0;shake=0;sound('ko');return
 }
 if(!action&&stun<=0&&actionQueue.length)command(actionQueue.shift());
 else if(!action&&stun<=0&&queued&&clock<queueUntil){let k=queued;queued='';command(k)}
}
function currentPair(){
 if(advance)return [locomotion(false,x,clock,phaseX,walkX,runX,heading),null];
 if(passTime){
  const t=passTime/.51;
  const pose=rig(false,x,clock,curve(attacks.jump,.18+.55*t),0,0);
  for(const p of pose){p[1]-=.48*sin(PI*t);p[2]+=.42*sin(PI*t)}
  return [pose,rig(true,y,clock,sentry,0,0)]
 }
 if(mode==='demo'){
  let f=1+demoTime*24;
  return [clip(f,false,-.24),f<89?null:clip(f,true,-.24)]
 }
 if(mode==='finish'||mode==='end'||mode==='paused'&&pausedFrom==='finish'){
  const a=smooth(finishAge/.54),b=smooth((finishAge-.045)/.57);
  return [hp?blendPose(actionStart[0],rig(false,x,clock,stance,0,0),a):knockdown(actionStart[0],false,finishAge),
    bp?blendPose(actionStart[1],rig(true,y,clock,sentry,0,0),b):knockdown(actionStart[1],true,finishAge)]
 }
 if(action==='throw'){
  // Enter before the pass behind the opponent, then bridge the landing to a kneeling recovery.
  const f=clamp(125+elapsed*24,125,199),a=smooth(elapsed/.31);
  let p=blendPose(actionStart[0],clip(f,false,origin),a),b=blendPose(actionStart[1],clip(f,true,origin),a);
  if(elapsed>2.54){
   const stand=smooth((elapsed-2.795)/.582);
   let knee=rig(true,origin+1.36,clock,[0,.524,-47,-151,-.227,-.643,-.139,-.557,-.48,.123,.543,.123,-103],0,0);
   if(bp)b=blendPose(blendPose(b,knee,smooth((elapsed-2.54)/.457)),rig(true,origin+1.38,clock,sentry,0,0),stand);
   p=blendPose(p,rig(false,origin-1.06,clock,stance,0,0),smooth((elapsed-3.04)/.34))
  }
  return [p,b]
 }
 let a=[...stance],b=[...sentry];
 a[1]+=.022*sin(clock*4);a[2]+=2.4*sin(clock*4+.44);a[5]+=.029*sin(clock*4.7);a[7]+=.037*sin(clock*4.3);
 b[1]+=.019*sin(clock*3.4);b[2]+=2.68*cos(clock*3.4);b[5]+=.034*cos(clock*4);b[7]+=.036*sin(clock*4);b[12]+=12+6.5*sin(clock*3.4);
 if(guard>0)a=a.map((value,i)=>mix(value,cover[i],smooth(guard)));
 const hurt=stun>0&&wasHit&&!action;
 if(action)a=movePose();
 else if(hurt)a=curve(attacks.flinch,.382-stun);
 if(ai==='wait'&&guard>.2)b[12]+=guard*16;
 if(ai==='deploy'){
  const land=smooth((age-.11)/.31)-smooth((age-.42)/.20);
  b[1]-=.136*land;b[2]-=17*land;b[7]+=.142*land;b[12]+=64*land
 }else if(ai!=='wait'){
  let track=attacks[ai==='hurt'?'recoil':ai], ramp=smooth(age/.092)*smooth((track[track.length-1][0]-age)/.105);
  const animated=curve(track,age);
  b=b.map((v,i)=>mix(v,animated[i],ramp))
 }
 // Shorten the forward step when the fighters close distance.
 let near=1-smooth((y-x-1.28)/.44);
 a[10]-=.113*near*(1-smooth((a[11]-.11)/.28));
 b[8]+=.088*near;
 if(action==='punch'||action==='kick'||action==='rising'){
  let k=sin(PI*elapsed/moves[action][0])**2;
  a[0]+=k*clamp(y-x-1.31,0,.166)
 }
 let heroPose=rig(false,x,clock,a,0,0);
 const stepWeight=smooth(walkX)*(1-smooth(guard));
 if(!action&&!hurt&&stepWeight>.001)
  heroPose=blendPose(heroPose,locomotion(false,x,clock,phaseX,walkX,runX,heading),stepWeight);
 let botPose=rig(true,y,clock,b,0,0);
 if(ai==='wait'&&walkY>.01)
  botPose=blendPose(botPose,locomotion(true,y,clock,phaseY,walkY,runY,-180),smooth(walkY)*smooth((y-x-1.34)/.66));
 if(actionStart&&(action||hurt)){
  const wt=smooth((action?elapsed:.382-stun)/.095);
  if(wt<1)heroPose=blendPose(actionStart[0],heroPose,wt)
 }
 if(enemyStart&&ai==='hurt')botPose=blendPose(enemyStart,botPose,smooth(age/.102));
 if(clock<airUntil){
  const lift=.505*sin(PI*clamp((airUntil-clock)/.87));
  for(const p of botPose)p[2]+=lift*(ai==="hurt"?smooth(age/.11):1)
 }else if(clock<groundUntil&&landPose){
  const down=knockdown(landPose,true,Math.min(.78,(1.38-groundUntil+clock)*1.68));
  const slide=y-down[0][0];for(const p of down)p[0]+=slide;
  botPose=blendPose(botPose,down,smooth((groundUntil-clock)/.34))
 }
 return [heroPose,botPose]
}
function drawFloor(f){
 if(!arena&&document.createElement){
  const base=Math.min(H/3.73,W/6.06);f=H*.5+1.09*base;
  arena=document.createElement('canvas');arena.width=ctx.canvas.width;arena.height=ctx.canvas.height;
  const tile=arena.getContext('2d');tile.scale(arena.width/W,arena.height/H);
  let seed=19;
  const rnd=()=>((seed=Math.imul(48271,seed)>>>0)/4294967296);
  let fog=tile.createLinearGradient(0,f-.45*px,0,H);
  fog.addColorStop(0,'#e5d8d000');fog.addColorStop(.45,'#b5a8a464');fog.addColorStop(1,'#64595797');
  tile.fillStyle=fog;tile.fillRect(0,0,W,H);
  for(let j=0;j<13;j++){
   const top=f+px*(.009*j*j-.31),height=px*(.018*j+.009),step=px*(.37+j*.071);
   for(let x=-step*(1+rnd());x<W;){
    let w=step*(.61+rnd()*.42),v=(x-W/2)*.022;
    tile.beginPath();tile.moveTo(x,top);tile.lineTo(x+w-1,top);
    tile.lineTo(x+w+v-1,top+height-1);tile.lineTo(x+v,top+height-1);tile.closePath();
    tile.fillStyle='rgba(248,237,225,'+rnd()*.18+')';tile.fill();
    tile.strokeStyle='rgba(87,61,55,'+Math.min(.17,j*.026)+')';tile.lineWidth=.61;tile.stroke();x+=w
   }
  }
  for(let i=0;i<3200;i++){
   const v=rnd(),x=rnd()*W;
   tile.fillStyle='rgba(51,37,46,'+(.02+.135*rnd())*Math.sin(PI*v)+')';tile.fillRect(x,f+(v-.3)*px,rnd()*2+.33,rnd()*1.21+.2)
  }
 }
 if(arena){
  const base=Math.min(H/3.73,W/6.06);
  const shift=(cam*base%W+W)%W;
  ctx.save();ctx.translate(0,1.09*(px-base));
  ctx.drawImage(arena,-shift,0,W,H);ctx.drawImage(arena,W-shift,0,W,H);ctx.restore()
 }
}
let trace=[],lastClock=-1;
function trail(pair,f){
 const demo=mode==='demo',now=demo?demoTime:clock;
 if(now<lastClock||now-lastClock>.11)trace=[];
 if(now!==lastClock){
  lastClock=now;
  const blade=pair[1]?.[15],heel=pair[0][17];
  if(blade&&blade[7]>.1&&(demo||ai==='slash'||ai==='thrust'||ai==='overhead')){
   trace.push({t:now,c:0,p:add(blade,turn(blade.slice(3,7),[0,0,blade[7]*.762]))})
  }
  if((['kick','jump','comet','ultimate'].includes(action)||demo)&&heel[2]>.51)trace.push({t:now,c:1,p:add(heel,turn(heel.slice(3,7),[.182,0,-.07]))})
  trace=trace.filter(v=>now-v.t<.095)
 }
 let prev=[null,null];
 for(let v of trace){
  const x=W/2+localX(v.p[0])*px,y=f-(v.p[2]+.123*v.p[1])*px,old=prev[v.c];
  if(old){
   const d=Math.hypot(x-old[0],y-old[1])/px,alpha=clamp((d-.043)*6)*clamp(1-(now-v.t)/.095);
   if(d<.79&&alpha>.01){
    ctx.beginPath();ctx.moveTo(...old);ctx.lineTo(x,y);ctx.lineCap='round';
    ctx.strokeStyle=v.c?'rgba(255,217,164,'+.39*alpha+')':'rgba(142,244,255,'+.42*alpha+')';ctx.lineWidth=.049*px;ctx.stroke();
    ctx.strokeStyle='rgba(255,255,255,'+alpha*.87+')';ctx.lineWidth=.015*px;ctx.stroke()
   }
  }
  prev[v.c]=[x,y]
 }
}
let portraits=false;
function spawnBeams(cx,f,t){
 const opacity=smooth(t/.11)*(1-smooth((t-.27)/.32));
 if(opacity<.001)return;
 ctx.save();ctx.translate(W/2+localX(cx)*px,f);ctx.scale(px,px);
 ctx.globalAlpha=opacity;
 const halo=ctx.createRadialGradient(0,-1.1,.02,0,-1.1,1.29);
 halo.addColorStop(0,'#31faff9c');halo.addColorStop(1,'#4edaff00');
 ctx.fillStyle=halo;ctx.fillRect(-1.3,-2.4,2.6,2.6);
 for(let n=0;n<36;n++){
  const dx=sin(n*42.7)*(.63-.22*cos(n*2.57)**2),h=.34+.98*cos(n*5.8)**2;
  const z=-2.74+3.05*((t*1.8+n*.618)%1);
  const grad=ctx.createLinearGradient(0,z-h,0,z);
  grad.addColorStop(0,'#91ffff00');grad.addColorStop(.8,'#62ffff99');grad.addColorStop(.96,'#f5ffff');grad.addColorStop(1,'#66fcff00');
  ctx.fillStyle=grad;ctx.fillRect(dx,z-h,.008+.016*sin(n)**2,Math.max(0,Math.min(h,h-z)))
 }
 ctx.scale(1,.115);ctx.strokeStyle='#beffff';ctx.lineWidth=.032;
 ctx.beginPath();ctx.arc(0,0,.27+t*1.25,0,PI*2);ctx.stroke();ctx.restore()
}
function render(){
 px=Math.min(H/3.73,W/6.06)*focusZoom;
 let jitter=shake*Math.sin(shake*110)*.201;
 ctx.clearRect(0,0,W,H);let f=floor();
 landscape(f);drawFloor(f);drawPickups(f);effects(f);
 g.clear(g.COLOR_BUFFER_BIT|g.DEPTH_BUFFER_BIT);g.uniform2f(S,2*px/W,2*px/H);
 const pair=currentPair();trail(pair,f);
 if(flash>0&&pair[1]&&mode==='fight'){
  const cx=localX(pair[1][0][0]-(action==='stomp'?.56:.245))*px+W*.5,cy=f-px*impactHeight();
  const radius=px*(.34-flash);
  const flare=ctx.createRadialGradient(cx,cy,0,cx,cy,radius);
  flare.addColorStop(0,'rgba(255,248,201,'+flash*10+')');flare.addColorStop(1,'rgba(255,168,53,0)');
  ctx.fillStyle=flare;ctx.fillRect(cx-radius,cy-radius,2*radius,2*radius)
 }
 for(let bot=0;bot<=(wing?2:1);bot++){
  const id=bot===2?wing.modelId:modelId,chief=bot===1&&boss;
  const lifeRatio=bot===2?wing.hp/48:bp/capacity;
  let pose=bot===2?wingPose():pair[bot];if(!pose)continue;
  if(bot&&mode!=='demo')pose=dress(pose,id,chief,lifeRatio);
  const deploying=bot&&(mode==='demo'?demoTime>=88/24&&demoTime<88/24+.62:ai==='deploy'&&mode!=='intro');
  const t=mode==='demo'?demoTime-88/24:age;
  g.uniform1f(SCAN,deploying?clamp((t-.084)/.458):1);
  if(deploying){spawnBeams(pose[0][0],f,t);if(t<.084)continue}
  g.uniform1f(FACING,side);
  g.uniform3fv(TINT,bot?paint[id]:tints[0]);
  const [bx,,height]=pose[0];
  function shade(x,y,w,h,opacity){
   ctx.save();ctx.translate(W*.5+(localX(x)+jitter)*px,f-y*px);ctx.scale(px*w,px*h);
   const grad=ctx.createRadialGradient(0,0,0,0,0,1);
   grad.addColorStop(0,'rgba(35,20,32,'+opacity+')');grad.addColorStop(1,'#39232200');
   ctx.fillStyle=grad;ctx.fillRect(-1,-1,2,2);ctx.restore()
  }
  shade(bx,0,.84,.092,.32-.2*clamp(height-1));
  for(const i of bot?[7,13]:[11,17]){let foot=pose[i];shade(foot[0]+(bot?-.063:.063),foot[1]*.123,.29,.044,.6*(1-clamp((foot[2]-.118)*3)))}
  for(let i=0;i<pose.length;i++){
   const [vx,vy,vz,qw,qx,qy,qz,scale]=pose[i],name=names[i+(bot?19:0)];
   g.uniform4f(O,localX(vx)+jitter,vy,vz,scale);g.uniform4f(Q,qx,qy,qz,qw);
   g.drawElements(g.TRIANGLES,parts[name][1],g.UNSIGNED_SHORT,parts[name][0]*2);if(bot)extras(id,i,chief,lifeRatio)
  }
 }
 if(!portraits&&mode==='intro'&&document.createElement){
  for(let i=0;i<2;i++){
   const h=pair[i][2],c=$(i?'botFace':'rinFace'),a=c.getContext('2d');
   const ratio=g.canvas.width/W,sz=px*.53;
   a.drawImage(g.canvas,ratio*(W/2+px*h[0]-sz/2),ratio*(f-px*(h[2]+.118+.123*h[1])-sz/2),sz*ratio,sz*ratio,0,0,c.width,c.height)
  }
  portraits=true
 }
 for(let p of particles){ctx.strokeStyle=p.color;ctx.lineWidth=1+6*p.life;ctx.beginPath();ctx.moveTo(W/2+localX(p.x)*px,f-p.z*px);ctx.lineTo(W/2+localX(p.x-p.dx*.04)*px,f-(p.z-p.dz*.04)*px);ctx.stroke()}
 const label=mode==='finish'&&hp?'K.O.':action==='ultimate'?'OVERDRIVE':mode!=='finish'&&clock<until?event:advance?'›  '+Math.ceil(spawnAt-worldX())+' m':'',ready=ai!=='deploy'&&!advance&&y-x<=moves.throw[2]&&lock<=0?'ready':'';
 const life=Math.round(100*bp/maxLife())+'%';
 const ally=route==='story'?'LV '+String(level).padStart(2,'0')+'  ·  '+districts[zone()][0].toUpperCase():training()?'TRAINING':'SURVIVAL  '+wave;
 const foe=(advance?'NEXT':(boss?'BOSS  ':'')+units[modelId].toUpperCase())+(route==='story'?'   '+wave+' / '+level:'');
 $('stam').style.width=100*energy/(100+profile.stats[2]*8)+'%';
 $('charge').style.width=power+'%';
 $('ultimate').classList.toggle?.('full',power>=100);
 $('streak').textContent=hitCount>1&&clock-lastContact<1.3?hitCount+' HITS':power>=100?'OVERDRIVE':slow>0?'SLOW MOTION':'';
 $('wingTag').textContent=wing&&wing.hp>0?'+ '+units[wing.modelId].toUpperCase()+'  '+wing.hp+' HP':'';

 if($('levelTag').textContent!==ally)$('levelTag').textContent=ally;
 if($('enemyTag').textContent!==foe){
  $('enemyTag').textContent=foe;
  const hue=[0,162,52,135,-68,-14,184,149,87,179][modelId];
  $('botFace').style.filter='hue-rotate('+hue+'deg)'
 }
 $('heal').hidden=mode!=='fight'||!(stock||(kit!==null&&Math.abs(worldX()-kit)<1.03));
 $('heal').classList.toggle?.('stored',!!stock);
 if($('hero').style.width!==Math.round(hp/heroLife()*100)+'%')$('hero').style.width=Math.round(hp/heroLife()*100)+'%';
 if($('enemy').style.width!==life)$('enemy').style.width=life;
 if($('notice').textContent!==label)$('notice').textContent=label;

 if(mode==='fight'&&$('throw').classList.toggle)$('throw').classList.toggle('ready',!!ready);
}
initRise();let last=performance.now();intro();function tick(now){let dt=Math.min(.09,(now-last)/1000);last=now;while(dt>0.000001){let step=Math.min(dt,1/120);stepWorld(step);dt-=step}render();requestAnimationFrame(tick)}requestAnimationFrame(tick)

// The road, ridges and gate markers use separate world-space scroll rates.
function drawScene(f){
 if(!document.createElement)return;
 const horizon=f-.225*px;
 const skies=[['#cbc1bc','#fff0d9','#928088','#f97d58'],['#8f9bb7','#ffe5d6','#565678','#fff6dc'],['#93b1b6','#f8efe1','#557480','#f5704c'],['#c19794','#ffdeb6','#884d5a','#fff2c9'],['#878797','#e9dce0','#515270','#ff9566']];
 const [sky,haze,stone,sun]=skies[Math.floor((level-1)/5)%skies.length];
 const grad=ctx.createLinearGradient(0,0,0,H);grad.addColorStop(0,sky);grad.addColorStop(.62,haze);grad.addColorStop(1,'#c1b3a7');
 ctx.fillStyle=grad;ctx.fillRect(0,0,W,H);
 const disk=W*.68-.52*px*sin(cam*.099),top=H*.36;
 ctx.fillStyle=sun;ctx.globalAlpha=.68;ctx.beginPath();ctx.arc(disk,top,px*.423,0,PI*2);ctx.fill();
 for(let row=0;row<3;row++){
  ctx.fillStyle=stone;ctx.globalAlpha=.16+.053*row;
  ctx.beginPath();ctx.moveTo(0,horizon);
  let step=px*.14,offset=(cam*(.08+.085*row))*px;
  for(let j=Math.floor(offset/step);j<=Math.ceil((W+offset)/step);j++){
   const rise=1.34-.31*row+.31*cos(.332*j+row*4)+.138*sin(j*.91+row)+.051*cos(14.2*j);
   ctx.lineTo(j*step-offset,horizon-rise*px)
  }
  ctx.lineTo(W,horizon);ctx.fill()
 }
 ctx.globalAlpha=.26;
 const spacing=px*5.3,left=(cam*.42+.77)*px;
 for(let i=Math.floor(left/spacing)-1;i<=(W+left)/spacing+1;i++){
  const anchor=i*spacing-left;
  ctx.save();ctx.translate(anchor,horizon);ctx.scale(px,px);
  ctx.fillStyle=stone;
  ctx.fillRect(-.28,-1.07,.56,1.07);
  for(let j=0;j<4;j++){
   const r=.54-.062*j,z=-.54-j*.31;
   ctx.fillRect(-r*.48,z-.28,r*.96,.32);
   ctx.beginPath();ctx.moveTo(-r,z-.11);ctx.quadraticCurveTo(-r*.55,z,0,z-.33);ctx.quadraticCurveTo(r*.55,z,r,z-.11);ctx.lineTo(r*.74,z);ctx.lineTo(-r*.74,z);ctx.fill()
  }
  ctx.fillRect(-.019,-2.01,.038,.42);ctx.restore()
 }
 ctx.globalAlpha=.53;ctx.fillStyle=stone;
 ctx.fillRect(0,horizon-.16*px,W,.018*px);ctx.fillRect(0,horizon-.31*px,W,.03*px);
 for(let j=Math.floor(cam*.74)-6;j<=cam*.74+8;j++){
  const u=(j-.74*cam)*px;
  ctx.fillRect(u,horizon-.37*px,px*.044,.37*px);
  if((j-1)%5===0){
   ctx.fillRect(u,horizon-1.71*px,px*.037,1.71*px);
   ctx.fillStyle='#853447';ctx.beginPath();ctx.moveTo(u,horizon-1.66*px);ctx.lineTo(u+.265*px,horizon-1.66*px);ctx.lineTo(u+.265*px,horizon-.81*px);ctx.lineTo(u+.134*px,horizon-.92*px);ctx.lineTo(u,horizon-.81*px);ctx.fill();
   ctx.strokeStyle=haze;ctx.lineWidth=.017*px;ctx.beginPath();ctx.arc(u+.134*px,horizon-1.41*px,.075*px,.48,5.89);ctx.stroke();ctx.fillStyle=stone
  }
 }
 ctx.globalAlpha=1
}
function drawPickups(f){
 if(!advance||!document.createElement)return;
 if(kit!==null){
  const sx=W/2+(kit-cam)*px;
  ctx.save();ctx.translate(sx,f-.19*px-.024*px*sin(clock*4));ctx.scale(px,px);
  ctx.fillStyle='#105341';ctx.fillRect(-.173,-.124,.346,.255);ctx.fillRect(-.074,-.167,.148,.06);
  ctx.fillStyle='#27ac72';ctx.fillRect(-.157,-.11,.314,.224);ctx.fillStyle='white';ctx.fillRect(-.033,-.082,.066,.164);ctx.fillRect(-.082,-.033,.164,.066);
  ctx.restore()
 }
 const arrow=Math.min(W*.84,W/2+(spawnAt-cam)*px);
 ctx.save();ctx.translate(arrow,f-px*1.12);ctx.fillStyle='#823246';ctx.font='900 '+px*.35+'px Arial';ctx.fillText('››',0,0);ctx.restore()
}
