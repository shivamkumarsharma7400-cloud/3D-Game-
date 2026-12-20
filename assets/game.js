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
 rgb=color*(.55+.55*a+.23*b)+vec3(.12,.16,.21)*b+vec3(.17,.14,.12)*f;
}`);
shader(g.FRAGMENT_SHADER,'precision mediump float;varying mediump vec3 rgb;void main(){gl_FragColor=vec4(rgb,1.);}');
g.linkProgram(prog);g.useProgram(prog);g.enable(g.DEPTH_TEST);
g.bindBuffer(g.ARRAY_BUFFER,g.createBuffer());g.bufferData(g.ARRAY_BUFFER,Uint8Array.from(atob(buffer),c=>c.charCodeAt(0)),g.STATIC_DRAW);
for(let [name,type,ix] of [['vertex',g.SHORT,0],['normal',g.BYTE,6],['color',g.UNSIGNED_BYTE,9]]){
 const a=g.getAttribLocation(prog,name);g.enableVertexAttribArray(a);g.vertexAttribPointer(a,3,type,ix!==0,12,ix)
}
const Q=g.getUniformLocation(prog,'q'),O=g.getUniformLocation(prog,'offset'),S=g.getUniformLocation(prog,'size'),names=Object.keys(parts);
let W,H,px;
function resize(){
 W=innerWidth;H=innerHeight;px=Math.min(H/3.84,W/6.06);
 for(const id of ['gl','stage']){let c=$(id),ratio=Math.min(1.7,devicePixelRatio,1600/W);c.width=W*ratio;c.height=H*ratio}
 g.viewport(0,0,g.canvas.width,g.canvas.height);ctx.setTransform(ctx.canvas.width/W,0,0,ctx.canvas.height/H,0,0)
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
const held=new Set(),moves={punch:[24,39,.27,1.39,13],kick:[40,56,.309,1.65,19],jump:[59,82,.495,1.82,23],throw:[137,199,1.22,.96,34]};
function show(t,d=.47){event=t;until=clock+d}
function panel(title,caption,button){
 main.className='menu';document.querySelector('h1').textContent=title;document.querySelector('#panel p').innerText=caption;$('start').textContent=button;held.clear();
 document.querySelectorAll('.pressed').forEach(n=>n.classList.remove('pressed'))
}
let demoTime=0;
function intro(){mode='intro';x=-1.94;y=1.91;hp=bp=100;action='';ai='wait';shake=stun=0;particles=[];main.className='menu';$('pause').textContent='Ⅱ';panel('COUNTER','Read the blade. Hold guard.\nGet close to throw.','FIGHT')}
$('demo').onclick=()=>{intro();if(!music&&window.AudioContext)music=new AudioContext();music?.resume();mode='demo';demoTime=0;main.className='demo';$('pause').textContent='×'};
function pause(){if(mode==='demo'){intro();return}if(mode==='fight'){mode='paused';panel('PAUSED','Guard as the blade rises.','RESUME')}}
function play(){
 if(mode==='demo')intro();if(!music&&window.AudioContext)music=new AudioContext();music?.resume();
 if(mode!=='paused'){x=-1.28;y=1.32;hp=bp=100;time=60;age=stun=lock=0;ai='wait';cool=.82;action='';particles=[];show('FIGHT',.53)}
 mode='fight';main.className=''
}
$('start').onclick=play;$('pause').onclick=pause;document.addEventListener('visibilitychange',()=>{if(document.hidden)pause()});
function command(key){
 if(mode!=='fight'||action||stun>0||!moves[key])return;
 if(key==='throw'){
  if(lock>0){show('THROW RECHARGING');return}
  if(y-x>.96){show('MOVE CLOSER');return}
  origin=Math.min(.21,Math.max(-.66,(x+y)/2));ai='wait';age=0;cool=.88;lock=4;
 }
 action=key;elapsed=0;sound('move')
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
function damage(d){bp=Math.max(0,bp-d);impact(y-.21,1.43);ai='hurt';age=0;cool=.45;y=Math.min(2.06,y+.29);show(action==='jump'?'AIR STRIKE':'−'+d,.34)}
function update(dt){
 if(mode==='demo'){
  demoTime+=dt;
  for(const hit of [1.26,1.98,2.96,3.24,3.68,4.21,4.5,5.28,6.26,6.9,7.32,8.14])if(demoTime>=hit&&demoTime-dt<hit)sound(hit===6.9?'ko':hit===4.5?'block':'hit');
  if(demoTime>=10)intro();return
 }
 if(mode==='intro'){clock+=dt;return}if(mode!=='fight')return;
 clock+=dt;time=Math.max(0,time-dt);stun-=dt;lock-=dt;shake=Math.max(0,shake-dt);
 particles=particles.filter(p=>{p.x+=p.dx*dt;p.z+=p.dz*dt;p.dz-=8*dt;p.life-=dt;return p.life>0});
 let gap=y-x;
 if(action){
  let [a,b,hit,reach,d]=moves[action];elapsed+=dt;
  if(action==='jump')x=Math.min(y-.79,x+dt*.64);
  if(elapsed>=hit&&elapsed-dt<hit){
   if(action==='throw'){bp=Math.max(0,bp-d);sound('ko');show('SUPLEX');impact(origin+1.23,.18)}
   else if(gap<=reach)damage(d)
  }
  if(elapsed>(b-a)/24){if(action==='throw'){x=origin-1.06;y=origin+1.18}action=''}
 }else if(stun<=0&&!held.has('guard')){
  x=Math.min(y-.73,Math.max(-2.14,x+((held.has('right')?1:0)-(held.has('left')?1:0))*dt*2.09))
 }
 if(action==='throw')return;
 age+=dt;cool-=dt;
 if(ai==='wait'){
  if(y-x>1.09)y-=dt*(1.01+(100-bp)*.003);
  else if(cool<=0){ai='slash';age=0;sound('warn');show('GUARD!',.34)}
 }else if(ai==='slash'){
  if(age>=.47&&age-dt<.47&&y-x<1.66){
   let guarding=held.has('guard')&&!action&&stun<=0;
   if(action==='jump'&&elapsed>.18&&elapsed<.62)show('EVADE');
   else{impact(x+.22,1.3,guarding);hp=Math.max(0,hp-(guarding?2:17));x=Math.max(-2.16,x-(guarding?.08:.27));stun=guarding?.05:.28;if(!guarding)action='';show(guarding?'BLOCK':'−17')}
  }
  if(age>.84){ai='wait';cool=.36;age=0}
 }else if(age>.31){ai='wait';age=0}
 if(!bp||!hp||time<=0){mode='end';sound('ko');panel(bp===hp?'DRAW':hp>bp?'VICTORY':'DEFEAT','RIN   '+hp+'     /     '+bp+'   KOBALT','REMATCH')}
}
function render(){
 let jitter=shake*Math.sin(clock*170)*.46;
 ctx.clearRect(0,0,W,H);let f=floor();
 ctx.fillStyle='#fcf8ed4d';ctx.fillRect(0,f-px*.24,W,H);
 ctx.strokeStyle='#60494828';ctx.lineWidth=.75;
 for(let j=0;j<9;j++){
  let top=f-px*.24+px*j*j*.015,step=px*(.52+j*.1);
  ctx.beginPath();ctx.moveTo(0,top);ctx.lineTo(W,top);
  for(let m=j%2*step*.47;m<W;m+=step){ctx.moveTo(m,top);ctx.lineTo(m+(m-W/2)*.024,top+px*(2*j+1)*.015)}ctx.stroke()
 }
 g.clear(g.COLOR_BUFFER_BIT|g.DEPTH_BUFFER_BIT);g.uniform2f(S,2*px/W,2*px/H);
 const idle=Math.floor(clock*24)%38;
 const demo=mode==='demo',duo=action==='throw'||demo;
 let pose=action?Math.min(moves[action][1],moves[action][0]+Math.floor(elapsed*24)):stun>0?118:held.has('guard')?198:200+idle;
 let botPose=duo?pose:bp<=0?205:ai==='slash'?92+Math.floor(age*23):ai==='hurt'?112+Math.min(6,Math.floor(age*21)):94;
 if(!hp)pose=168;
 if(demo)pose=botPose=Math.min(240,1+Math.floor(demoTime*24));
 for(let bot=0;bot<=1;bot++){
  if(demo&&bot&&pose<89)continue;
  let data=frames[(bot?botPose:pose)-1],root=data[names.indexOf(bot?'KOBALTPelvis':'RINPelvis')],shift=demo?-.24:duo?origin:(bot?y:x)-root[0],bx=shift+root[0];
  let walk=mode==='fight'&&!duo&&(bot?ai==='wait'&&y-x>1.09:!action&&!held.has('guard')&&(held.has('left')||held.has('right')));
  let bob=walk?.047*Math.abs(Math.sin(clock*11)):!demo&&bot&&ai==='wait'?.015*Math.sin(clock*4):0;
  ctx.save();ctx.translate(W*.5+(bx+jitter)*px,f);ctx.scale(px*.81,px*.108);
  let grad=ctx.createRadialGradient(0,0,0,0,0,1);grad.addColorStop(0,'#3923226f');grad.addColorStop(1,'#39232200');ctx.fillStyle=grad;ctx.fillRect(-1,-1,2,2);ctx.restore();
  for(let i=0;i<names.length;i++){
   let name=names[i];if(name.startsWith('KOBALT')!==!!bot)continue;
   let [vx,vy,vz,qw,qx,qy,qz,scale]=data[i],step=walk&&/Foot|Shin|Thigh/.test(name)?Math.sin(clock*11)*(name.endsWith('-1')?1:-1):0;
   let stride=name.includes('Foot')?1:name.includes('Shin')?.55:0;
   if(step&&stride<1){
    const a=-.057*step,ca=Math.cos(a),sa=Math.sin(a);
    [qw,qx,qy,qz]=[ca*qw-sa*qy,ca*qx+sa*qz,ca*qy+sa*qw,ca*qz-sa*qx];
   }
   g.uniform4f(O,vx+shift+jitter+stride*step*.102,vy,vz+bob*(1-stride)+stride*Math.max(step,0)*.042,scale);g.uniform4f(Q,qx,qy,qz,qw);
   g.drawArrays(g.TRIANGLES,...parts[name])
  }
 }
 for(let p of particles){ctx.strokeStyle=p.color;ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(W/2+p.x*px,f-p.z*px);ctx.lineTo(W/2+(p.x-p.dx*.04)*px,f-(p.z-p.dz*.04)*px);ctx.stroke()}
 $('hero').style.width=hp+'%';$('enemy').style.width=bp+'%';$('notice').textContent=clock<until?event:'';$('timer').textContent=Math.ceil(time);$('throw').className=y-x<=.96&&lock<=0?'ready':''
}
let last=performance.now();function tick(now){let dt=Math.min(.09,(now-last)/1000);last=now;update(dt);render();requestAnimationFrame(tick)}requestAnimationFrame(tick)
