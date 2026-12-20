'use strict';
let music=null,muted=false,noiseBuffer;
function audioState(active){
 const theme=document.getElementById('theme');
 if(!theme?.play)return;
 theme.volume=.31;
 if(muted||!active){theme.pause();return}
 if(!music&&window.AudioContext){
  music=new AudioContext();noiseBuffer=music.createBuffer(1,music.sampleRate,music.sampleRate);
  const d=noiseBuffer.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1
 }
 music?.resume();theme.play().catch(()=>{})
}
function sound(type){
 if(!music||muted)return;
 const t=music.currentTime;
 function note(from,to,length,gain,wave='sine',delay=0,centre=0){
  const start=t+delay,osc=wave==='noise'?music.createBufferSource():music.createOscillator(),env=music.createGain();
  if(wave==='noise')osc.buffer=noiseBuffer;
  else{osc.type=wave;osc.frequency.setValueAtTime(from,start);osc.frequency.exponentialRampToValueAtTime(to,start+length)}
  if(centre){
   const filter=music.createBiquadFilter();filter.type='bandpass';filter.frequency.setValueAtTime(centre,start);
   filter.Q.value=wave==='noise'?1:4;osc.connect(filter);filter.connect(env)
  }else osc.connect(env);
  env.gain.setValueAtTime(.0001,start);
  env.gain.linearRampToValueAtTime(gain,start+(type==='move'?.047:.006));
  env.gain.exponentialRampToValueAtTime(.0001,start+length);
  env.connect(music.destination);osc.start(start);osc.stop(start+length+.01)
 }
 if(type==='deploy'){note(112,970,.42,.12,'sine');note(0,0,.45,.28,'noise',.023,2650);note(1160,318,.21,.079,'triangle',.32);note(108,46,.23,.31,'sine',.394);return}
 if(type==='move'){note(0,0,.24,.38,'noise',0,670);note(185,62,.18,.085,'triangle');return}
 if(type==='hurt'){
  // A falling vocal pulse through three formants plus an exhalation.
  for(const [formant,vol] of [[740,.27],[1220,.18],[2590,.08]])note(335,141,.335,vol,'sawtooth',.018,formant)
  note(0,0,.247,.35,'noise',.027,1130);return
 }
 if(type==='hit'||type==='ko'){
  note(183,37,.27,.52);note(0,0,.17,.72,'noise',0,1480);
  note(0,0,.28,.46,'noise',.016,290);note(409,139,.18,.13,'triangle',.014);
  if(type==='ko')note(111,32,.65,.6,'triangle',.068);
  return
 }
 if(type==='heal'||type==='clear'){
  (type==='heal'?[523,784,1046]:[392,493,587,784,987]).forEach((v,i)=>note(v,v,.39,.175,'triangle',i*.074));return
 }
 if(type==='block'||type==='clang'){
  for(const f of [621,1242,1913,3108])note(f,f*.962,.32,.071,'sine');
  note(0,0,.13,.25,'noise',0,2609);return
 }
 if(type==='surge'){
  note(64,443,.54,.19,'triangle');note(232,40,.71,.37,'sine',.22);
  note(0,0,.82,.26,'noise',.17,1330);note(94,27,.46,.42,'triangle',.92);return
 }
 if(type==='parry'){note(1300,555,.42,.14,'sine');note(2010,864,.31,.11,'sine');return}
 if(type==='warn'){note(413,617,.14,.094,'triangle');return}
 if(type==='step')note(0,0,.13,.22,'noise',0,259)
}
