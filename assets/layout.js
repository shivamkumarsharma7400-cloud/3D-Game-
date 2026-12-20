'use strict';
// Centres are fractions of the display. Diameters are relative to the short edge.
(()=>{
 const ids=['stick','jump','punch','kick','guard','throw','heal','dodge','ultimate'];
 const titles=['Joystick','Jump','Punch','Kick','Guard','Throw','Medkit','Dodge','Ultimate'];
 const defaults=()=>[
  [.045+.135*H/W,.795,27],...[ [8.5,40.4,14],[9,23.4,18],[26.75,14.15,15.5],
  [26,30.4,12],[10.5,8.1,10.8]].map(([x,y,d])=>[.962-x*.01*H/W,1-y*.01,d]),[.5,.88,12],[.962-.408*H/W,.752,12],[.962-.247*H/W,.542,14]
 ].map(([u,v,d])=>({u,v,d,s:100}));
 let active=0,drag=null,config,editing=false;
 function within(p){
  const r=p.d*p.s/20000;
  p.u=clamp(p.u,.018+r*H/W,.982-r*H/W);
  p.v=clamp(p.v,.169+r,.982-r)
 }
 function fits(p,i){
  return config.every((q,j)=>j===i||Math.hypot((q.u-p.u)*W/H,q.v-p.v)>=(p.d*p.s+q.d*q.s)/20000+.006)
 }
 // Find the nearest free position after a drop or larger resize.
 function settle(i){
  const p=config[i];within(p);if(fits(p,i))return true;
  for(let ring=1;ring<=145;ring++){
   const steps=ring*6;
   for(let n=0;n<steps;n++){
    const a=n*2*PI/steps,b={...p,u:p.u+.009*ring*cos(a)*H/W,v:p.v+.009*ring*sin(a)};
    within(b);if(fits(b,i)){config[i]=b;return true}
   }
  }
  return false
 }
 function draw(){
  ids.forEach((id,i)=>{
   const el=$(id),p=config[i];
   el.style.left=p.u*100+'%';el.style.top=p.v*100+'%';
   el.style.transform='translate(-50%,-50%) scale('+p.s/100+')';
   el.classList.toggle('picked',editing&&active===i);
  });
  $('size').value=config[active].s;
  $('percent').textContent=config[active].s+'%';
  $('controlName').textContent=titles[active]
 }
 function load(){
  config=defaults();
  if(Array.isArray(profile.controls))config.forEach((p,i)=>{
   const q=profile.controls[i];
   if(q&&[q.u,q.v,q.s].every(Number.isFinite))Object.assign(p,{u:q.u,v:q.v,s:clamp(q.s,70,160)})
  });
  config.forEach(within);config.forEach((p,i)=>settle(i));draw()
 }
 $('settings').onclick=()=>{
  release();editing=true;active=0;main.classList.add('editing');
  $('editor').hidden=false;load()
 };
 function close(commit){
  if(commit){profile.controls=config.map(({u,v,s})=>({u,v,s}));persist()}
  drag=null;editing=false;main.classList.remove('editing');$('editor').hidden=true;load()
 }
 $('apply').onclick=()=>close(true);$('cancel').onclick=()=>close(false);
 $('reset').onclick=()=>{drag=null;config=defaults();draw()};
 $('size').oninput=e=>{
  if(drag)return;
  const p=config[active],before={...p};p.s=Number(e.target.value);
  if(!settle(active))config[active]=before;
  draw()
 };
 for(const [i,id] of ids.entries()){
  const el=$(id);
  el.addEventListener('pointerdown',e=>{
   if(!editing)return;e.stopImmediatePropagation();e.preventDefault();
   if(drag)return;
   active=i;const p=config[i];drag={id:e.pointerId,x:e.clientX,y:e.clientY,from:{...p}};
   el.setPointerCapture(e.pointerId);draw()
  },true);
  el.addEventListener('pointermove',e=>{
   if(!editing||drag?.id!==e.pointerId)return;
   const p=config[i];p.u=drag.from.u+(e.clientX-drag.x)/W;p.v=drag.from.v+(e.clientY-drag.y)/H;
   within(p);draw()
  },true);
  for(const key of ['pointerup','pointercancel','lostpointercapture'])el.addEventListener(key,e=>{
   if(!editing||drag?.id!==e.pointerId)return;
   e.stopImmediatePropagation();
   if(key==='pointercancel'||!settle(i))config[i]=drag.from;
   drag=null;draw()
  },true)
 }
 window.addEventListener('keydown',e=>{
  if(!editing)return;
  e.stopImmediatePropagation();if(e.key==='Escape')close(false)
 },true);
 window.addEventListener('resize',()=>{
  if(W<H)return;
  drag=null;
  if(editing){config.forEach(within);config.forEach((p,i)=>settle(i));draw()}else load()
 });
 load()
})();
