'use strict';
// Packed, flat-shaded add-on meshes follow the same bones as the base rig.
const kits=Array.from({length:11},()=>({}));
function armor(bytes){
 const data=[],metal=[36,46,66],ion=[20,240,254],shell=[54,99,213],gold=[255,171,51];
 function piece(id,bone,a,b,r,s,c,n=6){
  const dir=unit(sub(b,a)),u=unit(cross(dir,Math.abs(dir[2])>.9?[1,0,0]:[0,0,1])),v=cross(dir,u);
  function point(p,r,i){let t=i*PI*2/n;return add(p,add(mul(u,r*cos(t)),mul(v,r*sin(t))))}
  function face(a,b,d){
   const norm=unit(cross(sub(b,a),sub(d,a))).map(x=>Math.round(127*x));
   for(let p of [a,b,d]){
    for(let x of p){let q=Math.round(x*30000);data.push(q&255,(q>>8)&255)}
    data.push(...norm,...c)
   }
  }
  const start=(bytes.length+data.length)/12;
  for(let i=0;i<n;i++){
   const A=point(a,r,i),B=point(a,r,i+1),C=point(b,s,i+1),D=point(b,s,i);
   face(A,B,C);face(C,D,A);face(a,B,A);face(b,D,C)
  }
  (kits[id][bone]??=[]).push([start,n*12])
 }
 for(const j of [-1,1]){
  const arm=j<0?5:11,hand=arm+1;
  piece(0,2,[-.12,.07*j,.16],[-.28,.11*j,.33],.029,.004,ion);
  piece(1,arm,[0,0,-.2],[0,.08*j,.155],.182,.178,shell,8);
  piece(1,hand,[0,0,-.39],[0,0,-.063],.127,.158,metal,8);
  piece(1,hand,[0,0,-.24],[0,0,-.2],.155,.155,gold,8);
  piece(2,1,[-.11,.13*j,.45],[-.49,.21*j,.72],.07,.003,metal);
  piece(2,hand,[0,.08*j,-.15],[.18,.072*j,-.56],.056,.002,ion,4);
  piece(3,2,[.04,.1*j,.17],[.025,.265*j,.38],.044,.005,gold,4);
  piece(3,arm,[0,0,-.14],[0,.09*j,.07],.153,.195,metal,5);
  piece(4,1,[-.14,.185*j,.55],[.35,.21*j,.59],.104,.068,metal,8);
  piece(4,1,[.35,.21*j,.59],[.39,.212*j,.593],.064,.064,gold,8);
  piece(6,1,[-.11,.13*j,.4],[-.54,.42*j,.86],.09,.025,shell,4);
  piece(6,1,[-.16,.13*j,.39],[-.57,.38*j,.29],.09,.004,ion,4);
  piece(7,arm,[0,.07*j,0],[-.12,.29*j,.31],.114,.004,gold,5);
  piece(7,arm,[0,.06*j,-.049],[-.28,.26*j,.05],.085,.004,shell);
  piece(8,2,[-.12,0,.17],[-.415,.11*j,.32],.075,.001,shell);
  piece(9,1,[-.08,.17*j,.37],[-.14,.258*j,.71],.168,.105,metal,8);
  piece(9,arm,[0,0,-.15],[0,.053*j,.145],.137,.226,shell,8);
  piece(9,hand,[0,0,-.33],[0,0,-.015],.112,.171,gold,6);
  piece(10,2,[0,.10*j,.14],[-.08,.175*j,.32],.06,.005,gold)
 }
 piece(3,2,[0,0,.19],[0,0,.228],.262,.163,metal,10);
 piece(5,6,[.047,-.13,-.148],[.055,-.22,-.148],.344,.325,metal,8);
 piece(5,6,[.055,-.22,-.148],[.056,-.231,-.148],.282,.252,shell,8);
 piece(5,6,[.056,-.231,-.148],[.056,-.259,-.148],.125,.097,ion,6);
 piece(8,1,[0,0,.43],[0,0,.573],.224,.181,[174,26,70],12);
 piece(8,1,[-.1,0,.48],[-.55,.11,.34],.073,.019,[242,47,81],4);
 piece(10,2,[0,0,.226],[0,0,.39],.055,.004,gold);
 const out=new Uint8Array(bytes.length+data.length);out.set(bytes);out.set(data,bytes.length);return out
}
function dress(pose,id,chief,health){
 const s=mass[id]*(chief?1.13:1),cx=pose[0][0],lift=id===6&&health>0&&pose[0][2]>.6?.139+.068*sin(clock*6):0;
 return pose.map((p,i)=>{
  const q=p.slice();q[0]=cx+(p[0]-cx)*s;q[2]=p[2]*s+lift;q[7]*=s;
  if(i===15&&[1,2,4,6,7,8].includes(id))q[7]*=.2;
  if(i===15&&id===3)q[7]*=1.24;
  return q
 })
}
function extras(id,i,chief,frac){
 if(frac<.32&&[5,11].includes(i))return;
 for(const [start,n] of kits[id][i]||[])g.drawArrays(g.TRIANGLES,start,n);
 if(chief)for(const [start,n] of kits[10][i]||[])g.drawArrays(g.TRIANGLES,start,n)
}
function landscape(f){
 const z=zone();if(!z){drawScene(f);return}
 const [name,story,sky,haze,dark,light]=districts[z];
 const c=ctx,base=f-.24*px;let grad=c.createLinearGradient(0,0,0,H);
 grad.addColorStop(0,sky);grad.addColorStop(.67,haze);grad.addColorStop(1,dark);
 c.fillStyle=grad;c.fillRect(0,0,W,H);c.save();c.translate(0,base);c.scale(px,px);
 const width=W/px;
 const rect=(x,y,w,h,col)=>{c.fillStyle=col;c.fillRect(x,y,w,h)};
 const circle=(x,y,r,col)=>{c.fillStyle=col;c.beginPath();c.arc(x,y,r,0,2*PI);c.fill()};
 const poly=(col,...pts)=>{c.beginPath();for(let i=0;i<pts.length;i+=2)c.lineTo(pts[i],pts[i+1]);c.fillStyle=col;c.fill()};
 if(z===8)for(let i=0;i<135;i++)circle((i*.673%1)*width,-(i*.391%1)*2.8,.004+.006*(i%2),light);
 circle(.73*width,-1.55,z===8?.89:.45,light);
 if(z===8){circle(.73*width+.22,-1.66,.85,'#544680');rect(0,-2.42,width,.12,dark)}
 for(let layer=0;layer<3;layer++){
  const d=(.12+.145*layer)*cam,step=z===1?.58:z===6||z===8?1.75:.81;
  c.globalAlpha=.21+.21*layer;
  for(let i=Math.floor(d/step)-2;i<(width+d)/step+2;i++){
   let x=i*step-d,h=.64+(.5+.43*cos(i*37+layer*9))*(1.9-layer*.59);
   if(z===1){
    x+=.21*cos(i*28);c.globalAlpha=.12+.12*layer;rect(x,-3,.044,3,dark);
    for(let n=0;n<5;n++){
     const y=-.56*n-.17-.28*sin(i*4.8+layer);
     rect(x-.012,y,.088,.025,haze);poly(dark,x,y,x+.32,y-.22,x+.09,y-.12,x-.21,y-.31)
    }
   }else if(z===2||z===9){
    rect(x,-h,.7,h,dark);
    if(z===9){poly(dark,x,-h,x+.35,-h-.55,x+.7,-h);rect(x+.29,-h,.103,h,light)}
    else{rect(x+.08,-h-.18,.024,.2,dark);for(let k=0;k<h*7;k++)rect(x+.08,-h+k*.137,.12+(i*k%4===0?.32:0),.033,k%4===0?'#ff8992':light)}
   }else if(z===3){
    rect(x,-h,.245,h,dark);rect(x-.03,-h,.306,.088,light);
    rect(x,-.6,.92,.13,dark);rect(x+.38,-1.16,.27,1.16,dark);
    for(let n=0;n<5;n++)circle(x+.124+.063*n,-h-.13*n,.09+n*.033,dark+'66')
   }else if(z===6||z===8){
    rect(x,-3,.21,3,dark);rect(x,-.58,1.77,.15,dark);
    if(z===6){rect(x+.51,-2,.75,1.86,dark);rect(x+.57,-1.91,.63,1.48,light);circle(x+.89,-1.22,.198,dark)}
    else poly(dark,x,-2.34,x+.13,-2.34,x+1.76,-.53,x+1.64,-.53)
   }else if(z===4){
    poly(dark,x-.82,0,x,-h,x+.93,0);poly(sky,x,-h,x+.94,0,x+.35,0);
    if(layer===2&&i%3===0){rect(x,-1.36,.25,1.36,dark);rect(x-.05,-1.42,.35,.12,dark)}
   }else{
    poly(dark,x-1.15,0,x,-h,x+1.13,0);
    if(z===5)poly(light,x,-h,x+.31,-h*.71,x+.06,-h*.8,x-.08,-h*.68,x-.25,-h*.77);
    else poly(light,x,-h,x+.1,-h*.66,x-.01,-h*.44,x+.21,0,x-.08,-h*.45,x+.01,-h*.67)
   }
  }
 }
 c.globalAlpha=1;rect(0,-.035,width,.07,dark);rect(0,.035,width,.02,light);
 if([1,2,5,7].includes(z))for(let i=0;i<72;i++){
  const x=((i*.573*width-cam*.23-clock*.22)%width+width)%width,y=-2.86+((i*.377+clock*(z===2?3.7:.42))%2.86);
  c.globalAlpha=.48;rect(x,z===7?-y-2.85:y,z===1?.062:.017,z===2?.185:.024,light)
 }
 c.restore()
}
function effects(f){
 const c=ctx;c.save();c.translate(W/2,f);c.scale(px,-px);
 for(const p of debris){
  c.save();c.translate(localX(p.x),p.z);c.rotate(p.rot);c.globalAlpha=clamp(p.life*3);c.fillStyle='#233052';c.fillRect(-.035,-.016,.07,.04);c.fillStyle='#ffc95b';c.fillRect(-.03,0,.053,.011);c.restore()
 }
 for(const b of bolts){
  c.fillStyle='#ff3b43';c.fillRect(localX(b.at)-.121,b.z,.31,.077);c.fillStyle='#fff5b8';c.fillRect(localX(b.at)-.078,b.z+.023,.22,.032)
 }
 const ultimate=action==='ultimate'&&mode==='fight';
 if(ultimate){
  const u=elapsed,angle=u*6.4;
  c.save();c.translate(localX(x),1.06);
  c.globalCompositeOperation='lighter';
  const corona=c.createRadialGradient(0,0,.28,0,0,1.48);
  corona.addColorStop(0,'#ff622e70');corona.addColorStop(.58,'#ff973c49');corona.addColorStop(1,'#ff822000');
  c.fillStyle=corona;c.fillRect(-1.5,-1.5,3,3);
  for(let n=0;n<24;n++){
   const a=n*2.4+angle*.25,r=.71+((n*.173+u*1.65)%1)*1.6;
   c.strokeStyle=n%3?'#ffc968a1':'#fff8cb';c.lineWidth=.006+(n%3)*.004;c.beginPath();
   c.moveTo(cos(a)*r,sin(a)*r);c.lineTo(cos(a)*(r+.23),sin(a)*(r+.23));c.stroke()
  }
  for(let n=0;n<3;n++){
   const start=angle+n*2.094;
   c.strokeStyle='#fff5c9';c.lineWidth=.025;c.beginPath();c.arc(0,0,.82+.11*n,start,start+1.4);c.stroke()
  }
  c.restore()
 }
 if(shock>0||guardFlash>0){
  c.strokeStyle=guardFlash>0?'#b9fdff':'#fff39c';c.lineWidth=.044;
  c.beginPath();c.arc(localX(ultimate?x:y),1,guardFlash>0?.65:1.44-shock*4,0,2*PI);c.stroke()
 }
 c.restore();
 if(slow>0||ultimate||mode==='finish'&&hp){
  c.fillStyle=slow>0?'#1ca6fd35':'#190e2334';c.fillRect(0,0,W,H);
  c.fillStyle='#111221';c.fillRect(0,0,W,H*.036);c.fillRect(0,H*.964,W,H*.036)
 }
}
