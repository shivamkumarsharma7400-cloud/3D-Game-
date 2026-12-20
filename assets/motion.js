'use strict';
// Metres, Z up. Quaternions in Blender order (w,x,y,z).
const clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x)), mix=(a,b,t)=>a+t*(b-a);
const smooth=t=>(t=clamp(t),t*t*(3-2*t));
const {sin,cos,PI}=Math, rad=PI/180;
const add=(a,b)=>[a[0]+b[0],a[1]+b[1],a[2]+b[2]];
const sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]];
const mul=(a,t)=>[a[0]*t,a[1]*t,a[2]*t];
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const unit=v=>mul(v,1/Math.max(1e-7,Math.hypot(...v)));
function turn(q,v){const d=cross(q.slice(1),v);return add(v,mul(add(mul(d,q[0]),cross(q.slice(1),d)),2))}
function orient(tilt,yaw){
 const a=tilt*rad/2,b=yaw*rad/2;
 return [cos(a)*cos(b),sin(a)*sin(b),sin(a)*cos(b),cos(a)*sin(b)]
}
function product(a,b){
 const u=a.slice(1),v=b.slice(1);
 return [a[0]*b[0]-dot(u,v),...add(add(mul(u,b[0]),mul(v,a[0])),cross(u,v))]
}
function aim(from,to){
 let w=1+dot(from,to),v=cross(from,to);
 if(w<1e-7)return [0,...unit(cross(from,Math.abs(from[0])<.8?[1,0,0]:[0,1,0]))];
 let n=Math.hypot(w,...v);return [w/n,...mul(v,1/n)]
}
// Two-bone solution. A pole controls which way the knee or elbow folds.
function chain(p,goal,pole,a,b,base){
 const d=sub(goal,p),f=unit(d),l=clamp(Math.hypot(...d),Math.abs(a-b)+.001,a+b-.00002);
 const along=(l*l+a*a-b*b)/(2*l),bend=unit(sub(pole,mul(f,dot(pole,f))));
 const joint=add(p,add(mul(f,along),mul(bend,Math.sqrt(Math.max(0,a*a-along*along)))));
 const end=add(p,mul(f,l)),down=turn(base,[0,0,-1]);
 return [joint,end,product(aim(down,unit(sub(joint,p))),base),product(aim(down,unit(sub(end,joint))),base)]
}
function blendPart(a,b,t){
 if(t<=0)return a;if(t>=1)return b;
 const out=[mix(a[0],b[0],t),mix(a[1],b[1],t),mix(a[2],b[2],t)];
 let d=0;for(let j=3;j<7;j++)d+=a[j]*b[j];
 let u=1-t,v=t;
 if(Math.abs(d)<.9995){let angle=Math.acos(Math.abs(d)),k=1/sin(angle);u=sin(u*angle)*k;v=sin(v*angle)*k}
 if(d<0)v=-v;
 let norm=0;
 for(let j=3;j<7;j++){out[j]=a[j]*u+b[j]*v;norm+=out[j]*out[j]}
 const inv=1/Math.sqrt(norm);for(let j=3;j<7;j++)out[j]*=inv;
 out[7]=mix(a[7],b[7],t);return out
}
const blendPose=(a,b,t)=>a.map((v,i)=>blendPart(v,b[i],t));
function clip(frame,bot,offset){
 const index=clamp(frame-1,0,239),i=Math.floor(index),t=index-i;
 const a=frames[i],b=frames[Math.min(i+1,239)],out=[];
 for(let j=bot?19:0;j<(bot?35:19);j++){
  const p=blendPart(a[j],b[j],t).slice();p[0]+=offset;out.push(p)
 }
 return out
}
// Root displacement, height, torso pitch/yaw, rear and lead wrists, ankles and sword angle.
// Shape-preserving Hermite curves keep the wind-up and follow-through continuous.
function curve(keys,t){
 let j=0;while(j<keys.length-2&&t>keys[j+1][0])j++;
 const a=keys[j],b=keys[j+1],prev=keys[j-1],next=keys[j+2],dt=b[0]-a[0],u=clamp((t-a[0])/dt);
 const slope=(x,y)=>x*y<=0?0:2*x*y/(x+y),r=[];
 for(let k=1;k<a.length;k++){
  const d=(b[k]-a[k])/dt;
  let m=prev?slope((a[k]-prev[k])/(a[0]-prev[0]),d):0;
  let n=next?slope(d,(next[k]-b[k])/(next[0]-b[0])):0;
  r.push(mix(a[k],b[k],u*u*(3-2*u))+dt*u*(1-u)*((1-u)*m-u*n))
 }
 return r
}
const stance=[0,.911,5,-43,.185,.07,.446,.002,-.43,.11,.438,.11,0];
const sentry=[0,.965,-11,-150,-.46,-.04,.044,-.186,-.446,.123,.455,.123,-48];
const cover=[-.045,.823,16,-37,.168,.219,.238,.21,-.43,.11,.438,.11,0];
const finish=(t,bot=false)=>[t,...(bot?sentry:stance)];
const attacks={
 punch:[finish(0),[.09,-.074,.858,9,-64,-.119,-.128,.48,.053,-.43,.11,.438,.11,0],
 [.228,.158,.804,33,7,.629,.17,-.194,-.14,-.43,.137,.514,.11,0],
 [.27,.171,.81,32,8,.61,.176,-.182,-.15,-.43,.139,.514,.11,0],
 [.388,.044,.861,16,-21,.256,.042,.135,-.054,-.43,.11,.467,.11,0],finish(.525)],
 rising:[finish(0),[.11,-.059,.672,34,-48,.076,-.202,.254,.087,-.43,.11,.438,.11,0],
 [.264,.208,.934,23,-5,.5,.41,-.24,-.17,-.23,.292,.438,.11,0],
 [.34,.226,1.021,10,-8,.333,.527,-.282,-.195,-.154,.439,.438,.119,0],finish(.604)],
 kick:[finish(0),[.142,-.112,.98,-14,-23,.235,.092,.287,.188,-.34,.11,.167,.65,0],
 [.29,-.049,1.037,-41,-29,-.508,.102,.304,.14,-.245,.11,.891,1.432,0],
 [.346,-.049,1.035,-42,-29,-.54,.084,.308,.104,-.245,.11,.9,1.391,0],
 [.47,-.116,.978,-17,-22,-.12,-.054,.34,.12,-.314,.11,.133,.598,0],
 [.57,-.07,.836,13,-36,.083,-.143,.39,.05,-.43,.11,.438,.11,0],finish(.69)],
 jump:[finish(0),[.127,-.053,.644,36,-28,-.38,-.30,.15,-.31,-.43,.11,.438,.11,0],
 [.205,-.022,1.043,11,-24,-.44,-.16,.26,.15,-.33,.19,.344,.335,0],
 [.383,0,1.531,3,-50,-.439,-.177,.336,.239,-.38,1.17,.252,1.242,0],
 [.498,.061,1.501,-34,-52,-.664,.091,.177,.12,-.106,.903,.993,1.571,0],
 [.568,.092,1.374,-31,-56,-.651,.09,.19,.133,-.148,.706,.992,1.48,0],
 [.738,.043,.765,22,-37,-.388,-.186,.457,-.116,-.43,.11,.438,.11,0],
 [.791,.01,.646,37,-39,-.38,-.30,.15,-.31,-.43,.11,.438,.11,0],finish(.985)],
 slash:[finish(0,true),[.244,.048,.972,-8,-128,-.316,-.056,.234,.342,-.446,.123,.455,.123,38],
 [.339,.026,.928,-19,-151,-.276,-.084,.078,.472,-.446,.123,.455,.123,-7],
 [.458,-.151,.835,-36,-173,-.164,.046,-.581,-.034,-.52,.123,.455,.123,-93],
 [.55,-.16,.824,-31,-176,-.212,.017,-.478,-.332,-.52,.123,.455,.123,-132],
 [.728,-.064,.894,-12,-167,-.402,-.163,-.137,-.289,-.446,.123,.455,.123,-97],finish(.92,true)],
 thrust:[finish(0,true),[.21,.081,.873,-9,-121,-.37,-.08,.217,-.18,-.446,.123,.455,.123,-74],
 [.389,-.177,.825,-34,-184,-.125,-.104,-.63,.083,-.555,.123,.455,.123,-85],
 [.476,-.17,.84,-32,-178,-.117,-.166,-.624,.082,-.555,.123,.455,.123,-84],finish(.88,true)],
 flinch:[finish(0),[.105,-.069,.867,-32,-63,.04,.226,.24,-.2,-.43,.11,.438,.11,0],
 [.229,-.047,.77,-5,-52,.09,-.126,.20,-.173,-.43,.11,.438,.11,0],finish(.382)],
 recoil:[finish(0,true),[.109,.111,.947,31,-141,-.32,-.06,-.178,-.338,-.446,.123,.455,.123,-108],
 [.241,.064,.844,16,-154,-.427,-.16,-.136,-.311,-.446,.123,.455,.123,-114],finish(.404,true)]
};
function rig(bot,cx,t,pose,stride,phase){
 const scale=bot?1.117:1,cycle=phase*2*PI;
 let [dx,z,lean,yaw,lx,lz,rx,rz,lf,lh,rf,rh,blade]=pose;
 const feet=[[lf,lh],[rf,rh]];
 // Feet stay on the supporting half of the stride, then swing forward.
 for(let k=0;k<2;k++){
  const u=((phase+k*.5)%1+1)%1,v=clamp((u-.5)*2);
  feet[k][0]+=(.25-u+smooth(v))*stride*(bot?.61:.766);
  feet[k][1]+=stride*.145*sin(PI*v)**2;
 }
 z+=stride*(.04*cos(2*cycle)-.067);yaw+=stride*9*sin(cycle);lean+=stride*(bot?-5:7);
 const body=orient(lean,yaw),pelvis=orient(lean*.28,yaw-15*stride*sin(cycle)),head=orient(lean*.44,bot?yaw*.34-111:yaw*.39);
 const out=[],put=(p,q)=>out.push([...p,...q,scale]),root=[cx+dx,bot?.053:-.053,z];
 function offset(q,v){return add(root,turn(q,mul(v,scale)))}
 // Lower the centre of mass if the planted foot would be beyond reach.
 for(let k=0;k<2;k++){
  let j=k*2-1,hip=offset(pelvis,[0,j*.092,0]);
  let goal=[cx+feet[k][0],root[1]+j*.131,feet[k][1]];
  root[2]-=(1-smooth((goal[2]-.122)/.087))*Math.max(0,hip[2]-goal[2]-Math.sqrt(Math.max(.05,(.94*scale)**2-(hip[0]-goal[0])**2-(hip[1]-goal[1])**2)));
 }
 put(root,pelvis);put(root,body);
 const neck=offset(body,[0,0,.594]);put(neck,head);
 if(!bot){
  put(add(neck,turn(head,[-.145,0,.226])),product(head,orient(8*sin(t*7.2)+stride*12*sin(cycle)-.31*lean,0)));
  let anchor=offset(body,[-.109,0,.505]);
  for(let i=0;i<3;i++){
   const q=product(orient(0,yaw*.4),orient(61-i*17+13*sin(t*6-i*.92)+stride*23+lean*.43,0));
   put(anchor,q);anchor=add(anchor,turn(q,[0,0,-.166]))
  }
 }
 for(let k=0;k<2;k++){
  const j=2*k-1,hip=offset(pelvis,[0,j*.092,0]),foot=[cx+feet[k][0],root[1]+j*.131,feet[k][1]];
  const [knee,ankle,thigh,shin]=chain(hip,foot,turn(pelvis,[1,j*.96,0]),.476*scale,.465*scale,pelvis);
  const shoulder=offset(body,[0,j*.183,.436]);
  const wrist=add(offset(body,[0,0,.441]),mul([(k?rx:lx)+stride*j*.093*cos(cycle),j*(bot?.171:.33),(k?rz:lz)+stride*.045*sin(cycle)],scale));
  const [elbow,hand,upper,lower]=chain(shoulder,wrist,turn(body,bot?[-.77,j*.76,-1]:[-.62,j*.75,-1]),.322*scale,.293*scale,body);
  put(hip,thigh);put(knee,shin);put(shoulder,upper);put(elbow,lower);
  const raised=clamp((foot[2]-.18)*3);
  put(ankle,orient(raised*(k?-14:24),bot?-150+j*20:mix(-43+j*20,-4,raised)));
  put(hand,lower);
  if(bot&&k)put(add(hand,mul(unit(sub(hand,elbow)),.057)),orient(blade+stride*6*sin(cycle),0))
 }
 return out
}

// Preserve the skeleton through the knockout. Turn the whole body away from
// the hit, use the lowest landmark as floor contact, then settle the bounce.
function knockdown(start,bot,t){
 if(start[0][2]<.28)return start;
 const s=bot?1:-1,root=start[0],scale=bot?1.117:1;
 const settle=smooth((t-.42)/.378);
 const target=rig(bot,0,0,bot?[0,.95,3,-144-31*settle,-.37,-.44,-.02,-.44,-.29+.34*settle,.123,.194-.164*settle,.123,-120]:
 [0,.914,-3,-46+37*settle,.257,-.411,.023,-.46,-.264+.244*settle,.11,.148-.188*settle,.11,0],0,0);
 // Offset final leg depths so the feet land separately.
 const folded=blendPose(start,target,smooth(t/.395));
 const turnTime=clamp(t/.572);
 const angle=88*turnTime**1.57+5*sin(turnTime*PI);
 const rotation=orient(s*angle,0);
 const landing=clamp((t-.572)/.24),bounce=.112*sin(PI*landing);
 const drift=(1-(1-clamp(t/.72))**2)*.93;
 const centre=root[0]+s*drift;
 const result=folded.map((b,i)=>{
  const delta=turn(rotation,sub(b,folded[0]));
  const q=product(rotation,b.slice(3,7));
  return [centre+delta[0],b[1],delta[2],...q,bot&&i===15?b[7]*(1-smooth(t/.25)):b[7]]
 });
 let low=Infinity;
 for(let i=0;i<result.length;i++){
  const bone=result[i],name=names[(bot?19:0)+i];
  if(/Silk|Ponytail|Blade/.test(name))continue;
  const radius=name.endsWith('Head')?.143:name.endsWith('Pelvis')?.17:name.includes('Foot')?.11:.092;
  low=Math.min(low,bone[2]-radius*scale)
 }
 const rise=mix(root[2],-low,smooth(t/.15))+.123*sin(turnTime*PI)+bounce;
 for(const v of result)v[2]+=rise;
 return result
}
attacks.overhead=[finish(0,true),[.19,.007,.734,-24,-148,-.248,.32,.13,.41,-.46,.123,.42,.123,46],
 [.34,.033,1.064,-9,-123,-.17,.4,.093,.525,-.39,.248,.397,.283,39],
 [.565,-.148,.705,-48,-171,-.263,-.026,-.55,-.176,-.56,.123,.45,.123,-123],
 [.71,-.126,.675,-42,-165,-.297,-.2,-.495,-.29,-.56,.123,.45,.123,-144],finish(1.13,true)];

// A full cycle is two steps. During support the target travels backwards
// exactly as far as the pelvis moves forward. The ankle rolls at toe-off.
function strideLength(run){return mix(1.36,1.99,run)}
function locomotion(bot,cx,time,phase,amount,run,heading){
 const scale=bot?1.117:1, spin=orient(0,heading),out=[];
 const emit=(p,q)=>out.push([...add([cx,bot?.053:-.053,0],turn(spin,p)),...product(spin,q),scale]);
 const cycle=2*PI*phase,contact=mix(.56,.345,run);
 const lift=amount*(.5-.5*cos(2*(cycle-PI*contact)));
 const ground=(bot?.123:.11),root=[0,.033*amount*sin(cycle)*scale,ground+scale*(.897+.005*sin(time*3.3)-amount*(.027+.06*run)+lift*(.041+.092*run))];
 const reach=strideLength(run)*scale,arc=amount*cos(cycle-PI*contact*.19);
 const shoulders=orient(2+amount*(3+11*run),-arc*(10+8*run)),belt=orient(1+amount*4,arc*11);
 const skull=orient(1+run*amount*4,-arc*3);
 const point=(q,v)=>add(root,turn(q,mul(v,scale)));
 const feet=[];
 for(let k=0;k<2;k++){
  const j=k*2-1,u=(phase+k*.5)%1,v=clamp((u-contact)/(1-contact));
  const swing=sin(PI*v),roll=amount*(mix(16,48,run)*sin(2*PI*v)+run*17*swing);
  const z=ground+scale*amount*(swing*swing*(.095+.196*run)*(1+.36*sin(2*PI*v))+.242*Math.max(0,sin(roll*rad)));
  const step=amount*reach*(contact/2-u+smooth(v));
  const foot=[step,j*scale*(.115-.068*amount),z];
  const hip=point(belt,[0,j*.092,0]);
  const maxHeight=Math.sqrt(Math.max(.03,(.939*scale)**2-(hip[0]-step)**2-(hip[1]-foot[1])**2));
  root[2]-=Math.max(0,hip[2]-z-maxHeight);
  feet.push([foot,roll])
 }
 emit(root,belt);emit(root,shoulders);
 const neck=point(shoulders,[0,0,.594]);emit(neck,skull);
 if(!bot){
  emit(add(neck,turn(skull,[-.145,0,.226])),orient(5*sin(time*6)+amount*(12+11*sin(2*cycle-.8)),0));
  let anchor=point(shoulders,[-.109,0,.505]);
  for(let i=0;i<3;i++){
   const ribbon=orient(41-12*i+amount*(42+10*i)+9*sin(time*7-i)+amount*9*sin(2*cycle-i),0);
   emit(anchor,ribbon);anchor=add(anchor,turn(ribbon,[0,0,-.166]))
  }
 }
 for(let k=0;k<2;k++){
  const j=2*k-1,[foot,roll]=feet[k],hip=point(belt,[0,j*.092,0]);
  const [knee,ankle,thigh,shin]=chain(hip,foot,[1,j*.12,0],.476*scale,.465*scale,belt);
  const shoulder=point(shoulders,[0,j*.183,.436]);
  const swing=j*amount*cos(cycle+PI*(.5-contact)),bend=amount*run;
  const pitch=10+36*bend-swing*(26+23*run);
  const upper=product(orient(pitch,0),[cos(.081),j*sin(.081),0,0]);
  const lower=orient(pitch-21-amount*(12+56*run)-12*swing,0);
  const elbow=add(shoulder,turn(upper,[0,0,-.322*scale]));
  const wrist=add(elbow,turn(lower,[0,0,-.293*scale]));
  emit(hip,thigh);emit(knee,shin);emit(shoulder,upper);emit(elbow,lower);
  emit(ankle,orient(roll,j*6));emit(wrist,lower);
  if(bot&&k)emit(wrist,orient(-68+9*swing,0))
 }
 return out
}
