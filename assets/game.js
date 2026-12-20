'use strict';
const $=id=>document.getElementById(id), main=document.querySelector('main');
const g=$('gl').getContext('webgl',{alpha:true,antialias:true}),ctx=$('stage').getContext('2d');
if(!g){document.querySelector('h1').innerText='WebGL required';$('start').disabled=true;throw Error('WebGL disabled')}
const prog=g.createProgram();
function shader(kind,src){
 let s=g.createShader(kind);g.shaderSource(s,src);g.compileShader(s);
 if(!g.getShaderParameter(s,g.COMPILE_STATUS))throw Error(g.getShaderInfoLog(s));g.attachShader(prog,s)
}
shader(g.VERTEX_SHADER,`attribute vec3 vertex,normal,color;uniform vec4 q,offset;uniform vec2 size;varying mediump vec3 rgb;
vec3 rot(vec3 a){return a+2.*cross(q.xyz,cross(q.xyz,a)+q.w*a);}
void main(){
 vec3 p=rot(vertex/30000.)*offset.w+offset.xyz;
 gl_Position=vec4(p.x*size.x,(p.z+.123*p.y-1.09)*size.y,p.y*.32,1.);
 vec3 n=rot(normal);float a=max(0.,dot(n,normalize(vec3(-.52,-.65,.8))));
 float b=pow(max(0.,dot(n,normalize(vec3(.35,.56,.7)))),3.);
 float f=pow(max(0.,dot(n,normalize(vec3(-.32,-.85,.45)))),18.);
 float rim=pow(1.-max(0.,-n.y),3.)*max(.0,n.z+.4);
 float metal=step(color.r+.078,color.b);
 vec3 albedo=mix(color,color*vec3(.91,.89,.91),metal);
 vec3 key=vec3(1.,.945,.88)*a;
 vec3 env=vec3(.385,.389,.451)+.072*n.z;
 rgb=albedo*(env+.77*key+.31*b)+vec3(.18,.21,.26)*b+vec3(.32,.31,.29)*f*(.45+metal)+rim*vec3(.32,.32,.34);
 if(color.g>.8 && color.r<.25)rgb=vec3(.24,.96,1.);
 rgb*=.77+.23*smoothstep(.0,.24,p.z);
}`);
shader(g.FRAGMENT_SHADER,'precision mediump float;varying mediump vec3 rgb;void main(){gl_FragColor=vec4(rgb,1.);}');
g.linkProgram(prog);g.useProgram(prog);g.enable(g.DEPTH_TEST);
function decode(s){
 const binary=atob(s), bytes=new Uint8Array(binary.length);
 for(let i=0;i<binary.length;i++)bytes[i]=binary.charCodeAt(i);
 return bytes
}
g.bindBuffer(g.ARRAY_BUFFER,g.createBuffer());g.bufferData(g.ARRAY_BUFFER,decode(buffer),g.STATIC_DRAW);
g.bindBuffer(g.ELEMENT_ARRAY_BUFFER,g.createBuffer());g.bufferData(g.ELEMENT_ARRAY_BUFFER,decode(indices),g.STATIC_DRAW);
for(let [name,type,ix] of [['vertex',g.SHORT,0],['normal',g.BYTE,6],['color',g.UNSIGNED_BYTE,9]]){
 const a=g.getAttribLocation(prog,name);g.enableVertexAttribArray(a);g.vertexAttribPointer(a,3,type,ix!==0,12,ix)
}
const Q=g.getUniformLocation(prog,'q'),O=g.getUniformLocation(prog,'offset'),S=g.getUniformLocation(prog,'size'),names=Object.keys(parts);
let W,H,px,arena;
function resize(){
 W=innerWidth;H=innerHeight;px=Math.min(H/3.73,W/6.06);
 for(const id of ['gl','stage']){let c=$(id),ratio=Math.min(1.7,devicePixelRatio,1600/W);c.width=W*ratio;c.height=H*ratio}
 g.viewport(0,0,g.canvas.width,g.canvas.height);ctx.setTransform(ctx.canvas.width/W,0,0,ctx.canvas.height/H,0,0);arena=null
}
onresize=resize;resize();
const floor=()=>H*.5+1.09*px;
let music;
function sound(type){
 if(!music)return;
 const now=music.currentTime;
 for(let f of (type==='hit'?[155,670,2100]:type==='block'?[1320,1750]:type==='warn'?[610]:type==='ko'?[91,53,272]:[188,331])){
 let o=music.createOscillator(),v=music.createGain();o.type=f>550?'sine':'triangle';
 o.frequency.setValueAtTime(f,now);o.frequency.exponentialRampToValueAtTime(type==='block'?f*.93:f*.21,now+.16);
 v.gain.setValueAtTime(.125,now);v.gain.exponentialRampToValueAtTime(.001,now+(type==='ko'?.62:.17));
 o.connect(v).connect(music.destination);o.start();o.stop(now+.67)
 }
}
let mode='intro',x=-1.94,y=1.91,hp=100,bp=100,time=60,action='',elapsed=0,ai='wait',age=0,cool=.6,clock=0,event='',until=0,shake=0,stun=0,particles=[],origin=0,lock=0;
let wasHit=false;
let queued='',queueUntil=0,combo=0,lastPunch=-2,guard=0,freeze=0,attackIndex=0,finishAge=0;
let vx=0,vy=0,hurtX=0,hurtY=0,phaseX=0,phaseY=0,walkX=0,walkY=0;
let flash=0,actionStart=null,enemyStart=null;
const held=new Set(),moves={punch:[.525,.228,1.49,13],rising:[.604,.264,1.47,16],kick:[.69,.29,1.57,19],jump:[.985,.498,1.66,23],throw:[3.41,1.69,1.39,34]};
function resetMotion(){
 queued='';combo=guard=freeze=attackIndex=finishAge=vx=vy=hurtX=hurtY=phaseX=phaseY=walkX=walkY=flash=shake=0;
 actionStart=enemyStart=null;lastPunch=-2;held.clear();wasHit=false
}
function show(t,d=.47){event=t;until=clock+d}
function panel(title,caption,button){
 main.className='menu';document.querySelector('h1').textContent=title;document.querySelector('#panel p').innerText=caption;$('start').textContent=button;held.clear();
 document.querySelectorAll('.pressed').forEach(n=>n.classList.remove('pressed'))
}
let demoTime=0;
function intro(){resetMotion();mode='intro';x=-1.94;y=1.91;hp=bp=100;action='';ai='wait';shake=stun=0;particles=[];main.className='menu';$('pause').textContent='Ⅱ';panel('COUNTER','Read the blade. Hold guard.\nGet close to throw.','FIGHT')}
$('demo').onclick=()=>{intro();if(!music&&window.AudioContext)music=new AudioContext();music?.resume();mode='demo';demoTime=0;main.className='demo';$('pause').textContent='×'};
function pause(){if(mode==='demo'){intro();return}if(mode==='fight'){mode='paused';panel('PAUSED','Guard as the blade rises.','RESUME')}}
function play(){
 if(mode==='demo')intro();if(!music&&window.AudioContext)music=new AudioContext();music?.resume();
 if(mode!=='paused'){resetMotion();x=-1.28;y=1.32;hp=bp=100;time=60;age=stun=lock=0;ai='wait';cool=.82;action='';particles=[];show('FIGHT',.53)}
 mode='fight';main.className=''
}
$('start').onclick=play;$('pause').onclick=pause;document.addEventListener('visibilitychange',()=>{if(document.hidden)pause()});
function command(key){
 if(mode!=='fight'||!moves[key])return;
 if(action||stun>0||freeze>0){
  if((action&&moves[action][0]-elapsed<.215)||(!action&&stun<.16)){queued=key;queueUntil=clock+.27}
  return
 }
 if(key==='throw'){
  if(lock>0){show('THROW RECHARGING');return}
  if(y-x>moves.throw[2]){show('MOVE CLOSER');return}
  origin=clamp((x+y)/2,-.84,.62);lock=4.2;
 }
 actionStart=currentPair();vx=0;
 if(key==='throw'){ai='wait';age=0;cool=.64;vy=0;hurtY=0}
 if(key==='punch'){combo=clock-lastPunch<.92?1-combo:0;lastPunch=clock;if(combo)key='rising'}
 action=key;elapsed=0;queued='';sound('move')
}
const keys={ArrowLeft:'left',ArrowRight:'right',a:'left',d:'right',s:'guard',j:'punch',k:'kick',l:'throw',' ':'jump'};
onkeydown=e=>{if(e.key==='Escape')pause();else if(e.key==='Enter'&&mode!=='fight')play();else if(keys[e.key]&&!e.repeat){held.add(keys[e.key]);command(keys[e.key])}};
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
 enemyStart=currentPair()[1];
 bp=Math.max(0,bp-d);impact(y-.27,action==='punch'?1.35:1.51);ai='hurt';age=0;cool=.335;
 hurtY=action==='punch'?2.42:3.52;vy=0;flash=.091;freeze=.041;
 show(action==='jump'?'AIR STRIKE':action==='rising'?'UPPERCUT':'−'+d,.34)
}
function update(dt){
 if(mode==='demo'){
  demoTime+=dt;
  for(const hit of [1.26,1.98,2.96,3.24,3.68,4.21,4.5,5.28,6.26,6.9,7.32,8.14])if(demoTime>=hit&&demoTime-dt<hit)sound(hit===6.9?'ko':hit===4.5?'block':'hit');
  if(demoTime>=10)intro();return
 }
 if(mode==='intro'){clock+=dt;return}
 if(mode==='finish'){
  if(finishAge<.572&&finishAge+dt>=.572&&(!bp||!hp)&&actionStart[bp?0:1][0][2]>.28)sound('ko');
  finishAge+=dt;
  if(finishAge>=1.06){mode='end';panel(bp===hp?'DRAW':hp>bp?'VICTORY':'DEFEAT','RIN   '+hp+'     /     '+bp+'   KOBALT','REMATCH')}
  return
 }
 if(mode!=='fight')return;
 flash=Math.max(0,flash-dt);shake=Math.max(0,shake-dt);
 if(freeze>0){freeze-=dt;if(freeze>=0)return;dt=-freeze}
 clock+=dt;time=Math.max(0,time-dt);stun-=dt;lock-=dt;
 guard=clamp(guard+dt*(held.has('guard')&&!action&&stun<=0?8:-9));
 particles=particles.filter(p=>{p.x+=p.dx*dt;p.z+=p.dz*dt;p.dz-=8*dt;p.life-=dt;return p.life>0});
 const oldX=x,oldY=y;
 if(action){
  const [duration,hit,reach,d]=moves[action];elapsed+=dt;
  if(action==='jump'&&elapsed>.14&&elapsed<.697)x+=Math.min(dt*.96,Math.max(0,y-x-1.31));
  if(elapsed>=hit&&elapsed-dt<hit){
   if(action==='throw'){bp=Math.max(0,bp-d);sound('ko');show('SUPLEX');impact(origin+1.23,.18);freeze=.065}
   else if(y-x<=reach)damage(d)
  }
  if(elapsed>=duration){
   if(action==='throw'&&!bp){
    actionStart=currentPair();x=origin-1.06;y=origin+1.62;mode='finish';finishAge=0;shake=0;particles=[];sound('ko');return
   }
   if(action==='throw'){x=origin-1.06;y=origin+1.38;walkX=walkY=0}
   action='';actionStart=null
  }
 }else{
  let target=stun>0||held.has('guard')?0:((held.has('right')?1:0)-(held.has('left')?1:0))*1.94;
  vx=mix(vx,target,1-Math.exp(-19*dt));
  x=clamp(x+vx*dt,-2.18,y-1.295)
 }
 if(action==='throw')return;
 age+=dt;cool-=dt;
 if(ai==='wait'){
  const aimSpeed=clamp((y-x-1.315)*9,0,1.16+(100-bp)*.003);
  vy=mix(vy,-aimSpeed,1-Math.exp(-15*dt));
  y=Math.max(x+1.295,y+dt*vy);
  if(y-x<=1.383&&cool<=0){ai=attackIndex++%2?'thrust':'slash';age=0;vy=0;sound('warn');show('GUARD!',.31)}
 }else if(ai==='hurt'){
  if(age>=.404){ai='wait';age=0;enemyStart=null}
 }else{
  const strike=ai==='slash'?.444:.378;
  if(age>=strike&&age-dt<strike&&y-x<(ai==='slash'?1.69:1.85)){
   const guarding=held.has('guard')&&!action&&stun<=0;wasHit=!guarding;
   if(action==='jump'&&elapsed>.18&&elapsed<.62)show('EVADE');
   else{
    if(!guarding){actionStart=currentPair();action='';guard=0}
    impact(x+.23,1.3,guarding);hp=Math.max(0,hp-(guarding?2:17));hurtX=guarding?-.83:-3.17;
    stun=guarding?.05:.382;freeze=guarding?.018:.039;show(guarding?'BLOCK':'−17')
   }
  }
  if(age>(ai==='slash'?.92:.88)){ai='wait';cool=.417;age=0}
 }
 const dx=action||stun>0?0:x-oldX,dy=ai==='wait'?y-oldY:0;
 phaseX+=dx/.766;phaseY+=dy/.61;
 walkX=mix(walkX,clamp(Math.abs(dx)/dt/1.58),1-Math.exp(-19*dt));
 walkY=mix(walkY,clamp(Math.abs(dy)/dt/.99),1-Math.exp(-16*dt));
 const decay=Math.exp(-10*dt);
 x=clamp(x+hurtX*(1-decay)/10,-2.18,1.32);y=clamp(y+hurtY*(1-decay)/10,-.84,2.12);hurtX*=decay;hurtY*=decay;
 if(!bp||!hp||time<=0){
  const last=currentPair();actionStart=last;mode='finish';finishAge=0;shake=0;particles=[];sound('ko');return
 }
 if(!action&&stun<=0&&queued&&clock<queueUntil){let k=queued;queued='';command(k)}
}
function currentPair(){
 if(mode==='demo'){
  let f=1+demoTime*24;
  return [clip(f,false,-.24),f<89?null:clip(f,true,-.24)]
 }
 if(mode==='finish'||mode==='end'){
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
 b[1]+=.019*sin(clock*3.4);b[2]+=2.68*cos(clock*3.4);b[5]+=.034*cos(clock*4);b[7]+=.036*sin(clock*4);b[12]+=7.4*sin(clock*3.4);
 if(guard>0)a=a.map((value,i)=>mix(value,cover[i],smooth(guard)));
 const hurt=stun>0&&wasHit&&!action;
 if(action)a=curve(attacks[action],elapsed);
 else if(hurt)a=curve(attacks.flinch,.382-stun);
 if(ai==='wait'&&guard>.2)b[12]+=guard*16;
 if(ai!=='wait'){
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
 let heroPose=rig(false,x,clock,a,action||hurt?0:walkX,phaseX);
 let botPose=rig(true,y,clock,b,ai==='wait'?walkY:0,phaseY);
 if(actionStart&&(action||hurt)){
  const wt=smooth((action?elapsed:.382-stun)/.095);
  if(wt<1)heroPose=blendPose(actionStart[0],heroPose,wt)
 }
 if(enemyStart&&ai==='hurt')botPose=blendPose(enemyStart,botPose,smooth(age/.102));
 return [heroPose,botPose]
}
function drawFloor(f){
 if(!arena&&document.createElement){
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
 if(arena)ctx.drawImage(arena,0,0,W,H)
}
let trace=[],lastClock=-1;
function trail(pair,f){
 const demo=mode==='demo',now=demo?demoTime:clock;
 if(now<lastClock||now-lastClock>.11)trace=[];
 if(now!==lastClock){
  lastClock=now;
  const blade=pair[1]?.[15],heel=pair[0][17];
  if(blade&&blade[7]>.1&&(demo||ai==='slash'||ai==='thrust')){
   trace.push({t:now,c:0,p:add(blade,turn(blade.slice(3,7),[0,0,blade[7]*.762]))})
  }
  if((action==='kick'||action==='jump'||demo)&&heel[2]>.51)trace.push({t:now,c:1,p:add(heel,turn(heel.slice(3,7),[.182,0,-.07]))})
  trace=trace.filter(v=>now-v.t<.095)
 }
 let prev=[null,null];
 for(let v of trace){
  const x=W/2+v.p[0]*px,y=f-(v.p[2]+.123*v.p[1])*px,old=prev[v.c];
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
function render(){
 let jitter=shake*Math.sin(shake*110)*.201;
 ctx.clearRect(0,0,W,H);let f=floor();
 drawFloor(f);
 g.clear(g.COLOR_BUFFER_BIT|g.DEPTH_BUFFER_BIT);g.uniform2f(S,2*px/W,2*px/H);
 const pair=currentPair();trail(pair,f);
 if(flash>0&&pair[1]&&mode==='fight'){
  const cx=(pair[1][0][0]-.245)*px+W*.5,cy=f-px*(action==='punch'?1.35:1.51);
  const radius=px*(.34-flash);
  const flare=ctx.createRadialGradient(cx,cy,0,cx,cy,radius);
  flare.addColorStop(0,'rgba(255,248,201,'+flash*10+')');flare.addColorStop(1,'rgba(255,168,53,0)');
  ctx.fillStyle=flare;ctx.fillRect(cx-radius,cy-radius,2*radius,2*radius)
 }
 for(let bot=0;bot<=1;bot++){
  let pose=pair[bot];if(!pose)continue;
  const [bx,,height]=pose[0];
  function shade(x,y,w,h,opacity){
   ctx.save();ctx.translate(W*.5+(x+jitter)*px,f-y*px);ctx.scale(px*w,px*h);
   const grad=ctx.createRadialGradient(0,0,0,0,0,1);
   grad.addColorStop(0,'rgba(35,20,32,'+opacity+')');grad.addColorStop(1,'#39232200');
   ctx.fillStyle=grad;ctx.fillRect(-1,-1,2,2);ctx.restore()
  }
  shade(bx,0,.84,.092,.32-.2*clamp(height-1));
  for(const i of bot?[7,13]:[11,17]){let foot=pose[i];shade(foot[0]+(bot?-.063:.063),foot[1]*.123,.29,.044,.6*(1-clamp((foot[2]-.118)*3)))}
  for(let i=0;i<pose.length;i++){
   const [vx,vy,vz,qw,qx,qy,qz,scale]=pose[i],name=names[i+(bot?19:0)];
   g.uniform4f(O,vx+jitter,vy,vz,scale);g.uniform4f(Q,qx,qy,qz,qw);
   g.drawElements(g.TRIANGLES,parts[name][1],g.UNSIGNED_SHORT,parts[name][0]*2)
  }
 }
 for(let p of particles){ctx.strokeStyle=p.color;ctx.lineWidth=1+6*p.life;ctx.beginPath();ctx.moveTo(W/2+p.x*px,f-p.z*px);ctx.lineTo(W/2+(p.x-p.dx*.04)*px,f-(p.z-p.dz*.04)*px);ctx.stroke()}
 const label=mode!=='finish'&&clock<until?event:'',secs=String(Math.ceil(time)),ready=y-x<=moves.throw[2]&&lock<=0?'ready':'';
 if($('hero').style.width!==hp+'%')$('hero').style.width=hp+'%';
 if($('enemy').style.width!==bp+'%')$('enemy').style.width=bp+'%';
 if($('notice').textContent!==label)$('notice').textContent=label;
 if($('timer').textContent!==secs)$('timer').textContent=secs;
 if($('throw').className!==ready)$('throw').className=ready;
}
let last=performance.now();function tick(now){let dt=Math.min(.09,(now-last)/1000);last=now;while(dt>0.000001){let step=Math.min(dt,1/120);update(step);dt-=step}render();requestAnimationFrame(tick)}requestAnimationFrame(tick)
