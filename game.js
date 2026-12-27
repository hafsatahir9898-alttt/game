'use strict';
(()=>{
const canvas=document.querySelector('canvas'),g=canvas.getContext('2d'),$=id=>document.getElementById(id);
document.body.classList.remove('classic');$('poslabel').textContent='POS';$('timelabel').textContent='TIME';
const length=3000,vehicle=(color,kind)=>({color:'#'+color.toString(16).padStart(6,'0'),kind});
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),lerp=(a,b,f)=>a+(b-a)*f;
let seed=932;
function rand(){seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/4294967296}
const pick=a=>a[Math.floor(rand()*a.length)];
const road=s=>23*Math.sin(s/127)+12*Math.cos(s/78);
const angle=s=>Math.atan(23/127*Math.cos(s/127)-12/78*Math.sin(s/78));
let distance=0;
const racers=[0x155bee,0xffb411,0xd4e5ec].map((color,i)=>({...vehicle(color,i===2?1:0),lane:[-5.55,1.85,5.55][i],pace:[49,53,56][i]}));
const traffic=Array.from({length:10},(_,i)=>({...vehicle(pick([0xc5ccd3,0x2c466a,0x383840,0x8b2421,0x557580]),i%2+1)}));
const fleet=racers.concat(traffic);
let x,side,speed,steer,fuel,elapsed,damage,boost,mode='menu',cooldown,follow,view=0,record=0,hitCount;
try{record=Number(localStorage.getItem('shift3k'))||0}catch{}
const time=t=>Math.floor(t/60)+':'+(t%60).toFixed(2).padStart(5,'0');
const keys=new Set();
function reset(){
 distance=speed=side=steer=elapsed=damage=cooldown=hitCount=0;x=follow=-1.85;fuel=100;boost=false;
 racers.forEach((r,i)=>{r.s=5+i*2;r.v=0;r.lane=r.goal=[-5.55,1.85,5.55][i]});
 traffic.forEach((r,i)=>{r.s=120+i*67;r.lane=pick([-5.55,-1.85,1.85,5.55]);r.v=22+rand()*6})
}
reset();
function show(state){
 mode=state;keys.clear();document.querySelectorAll('footer button').forEach(b=>b.classList.remove('active'));
 $('intro').hidden=['run','count'].includes(state);$('pause').disabled=!['run','paused'].includes(state);
 $('pause').textContent=state==='paused'?'▶':'Ⅱ';
 $('pause').setAttribute('aria-label',state==='paused'?'Resume race':'Pause race');
 if(state==='paused'){$('title').textContent='PAUSED';$('start').textContent='RESUME ▶';$('guide').textContent='Press P to resume'}
 if(state==='end'){
  const rank=position();
  $('title').textContent=rank===1?'VICTORY':'FINISH • P'+rank;
  $('start').textContent='RACE AGAIN  ↻';
  $('guide').textContent=time(elapsed)+'  /  '+hitCount+' collisions  /  Best '+time(record)
 }
}
function position(){return 1+racers.filter(r=>r.s>distance).length}
let countdown=0;
function start(){
 if(mode==='paused')return show('run');
 if(mode==='run'||mode==='count')return;
 reset();countdown=3;show('count')
}
function toggle(){if(mode==='run')show('paused');else if(mode==='paused')show('run')}
$('pause').onclick=toggle;$('start').onclick=start;
$('view').onclick=()=>{view=(view+1)%3;$('view').textContent=['CHASE','FAR','HOOD'][view]};
const mapping={ArrowLeft:'left',KeyA:'left',ArrowRight:'right',KeyD:'right',ArrowUp:'gas',KeyW:'gas',ArrowDown:'brake',KeyS:'brake',Space:'boost',ShiftLeft:'boost'};
function input(key,on){if(!key)return;on?keys.add(key):keys.delete(key);$(key).classList.toggle('active',on)}
addEventListener('keydown',e=>{
 if(!mapping[e.code]&&!['KeyC','KeyP','Enter','Escape'].includes(e.code))return;
 e.preventDefault();if(e.repeat)return;
 if(e.code==='KeyP'||e.code==='Escape')toggle();
 else if(e.code==='KeyC')$('view').click();
 else if(e.code==='Enter'||(e.code==='Space'&&mode==='menu'))start();
 else input(mapping[e.code],true)
});
addEventListener('keyup',e=>input(mapping[e.code],false));
for(const key of new Set(Object.values(mapping))){
 const b=$(key);b.onpointerdown=e=>{b.setPointerCapture(e.pointerId);input(key,true)};
 b.onlostpointercapture=b.onpointerup=b.onpointercancel=()=>input(key,false);b.oncontextmenu=e=>e.preventDefault()
}
function blurGame(){keys.clear();if(mode==='run')toggle();if(mode==='count'){countdown=0;show('paused');$('count').textContent=''}}
addEventListener('blur',blurGame);document.addEventListener('visibilitychange',()=>{if(document.hidden)blurGame()});
let audio,volume,sound=false;
const engines=[];
$('sound').onclick=()=>{
 try{
 if(!audio){
  audio=new AudioContext();volume=audio.createGain();volume.gain.value=0;volume.connect(audio.destination);
  const filter=audio.createBiquadFilter();filter.frequency.value=440;filter.connect(volume);
  for(let i=0;i<3;i++){const osc=audio.createOscillator();osc.type=i?'triangle':'sawtooth';osc.connect(filter);osc.start();engines.push(osc)}
 }
 audio.resume();sound=!sound;$('sound').classList.toggle('active',sound)
 }catch{$('sound').disabled=true}
};
function drive(dt){
 elapsed+=dt;cooldown=Math.max(0,cooldown-dt);damage=Math.max(0,damage-dt*2);
 const brake=keys.has('brake'),gas=keys.has('gas');
 boost=keys.has('boost')&&fuel>0&&!brake;
 fuel=clamp(fuel+(boost?-25:keys.has('boost')?0:5)*dt,0,100);
 const limit=brake?0:boost?83:gas?69:44;
 speed+=clamp(limit-speed,-(brake?24:5)*dt,(boost?15:10.8-speed*.082)*dt);
 const inputAxis=Number(keys.has('right'))-Number(keys.has('left'));
 steer=lerp(steer,inputAxis,1-Math.exp(-10*dt));
 side=lerp(side,steer*Math.min(10,speed*.6),1-Math.exp(-11*dt));
 x+=side*dt;
 if(Math.abs(x)>6.35){x=clamp(x,-6.35,6.35);side=0;speed=Math.max(0,speed-20*dt)}
 distance+=speed*dt;follow=lerp(follow,x,1-Math.exp(-6*dt));
 for(const r of racers){
  const obstacle=traffic.find(o=>o.s>r.s&&o.s-r.s<42&&Math.abs(o.lane-r.goal)<2);
  if(obstacle&&Math.abs(r.goal-r.lane)<.1){
   const free=[-5.55,-1.85,1.85,5.55].find(l=>Math.abs(l-r.lane)<4&&Math.abs(l-obstacle.lane)>2&&
    (Math.abs(distance-r.s)>13||Math.abs(x-l)>2.4)&&
    !fleet.some(o=>o!==r&&Math.abs(o.s-r.s)<32&&Math.abs((o.goal??o.lane)-l)<2));
   if(free!==undefined)r.goal=free
  }
  r.lane+=clamp(r.goal-r.lane,-dt*4.8,dt*4.8);
  r.v=Math.min(obstacle&&r.goal===obstacle.lane&&obstacle.s-r.s<17?obstacle.v:r.pace,r.v+dt*8.3);
  r.s+=r.v*dt;
 }
 for(const r of traffic){
  r.s+=r.v*dt;
  if(r.s<distance-35){
   r.s=Math.max(...traffic.map(v=>v.s))+64+rand()*28;
   r.lane=pick([-5.55,-1.85,1.85,5.55])
  }
 }
 for(const r of fleet){
  const gap=r.s-distance;
  if(cooldown<=0&&Math.abs(gap)<4.35&&Math.abs(r.lane-x)<1.94){
   damage=1;hitCount++;cooldown=1.25;
   if(gap>=0){distance=Math.max(0,r.s-4.45);speed=Math.max(0,Math.min(speed*.56,r.v-3))}
   else r.s=distance-4.55;
   side=(x>=r.lane?1:-1)*5
  }
 }
 if(distance>=length){
  distance=length;
  if(!record||elapsed<record){record=elapsed;try{localStorage.setItem('shift3k',record)}catch{}}
  show('end')
 }
}
let w,h;
function resize(){
 const d=Math.min(devicePixelRatio,1.5);w=innerWidth;h=innerHeight;canvas.width=w*d;canvas.height=h*d;g.setTransform(d,0,0,d,0,0)
}
resize();addEventListener('resize',resize);
function quad(color,...p){g.fillStyle=color;g.beginPath();for(const [x,y] of p)g.lineTo(x,y);g.closePath();g.fill()}
function grad(y,b,a,c){const m=g.createLinearGradient(0,y,0,b);m.addColorStop(0,a);m.addColorStop(1,c);return m}
function render(dt,t){
 const f=Math.min(w*1.12,h*.91),v=mode==='menu'?0:view,eye=[2.7,4.45,1.26][v],back=[7.5,10,0][v],horizon=h*(v===2?.45:.374);
 const bend=angle(distance),cx=follow+Math.sin(t*.0005)*(mode==='menu'?.64:0);
 function P(l,y,s){
  const z=Math.max(.2,back+s-distance),scale=f/z;
  return [w*.5+(road(s)-road(distance)-(s-distance)*Math.tan(bend)+l-cx)*scale,horizon+(eye-y)*scale]
 }
 function face(m,a,b,c,d,s,z){
  quad(m,P(a,c,s),P(b,c,z),P(b,d,z),P(a,d,s))
 }
 function strip(m,a,b,y,s,z){quad(m,P(a,y,s),P(b,y,s),P(b,y,z),P(a,y,z))}
 g.fillStyle=grad(0,horizon,'#4074af','#ffdfaf');g.fillRect(0,0,w,horizon+1);g.fillStyle='#585864';g.fillRect(0,horizon,w,h);
 g.fillStyle='#fff5d7';g.beginPath();g.arc(w*.67,horizon*.77,h*.064,0,7);g.fill();
 const origin=Math.floor(distance/6)*6;
 for(let i=44;i>=-2;i--){
  let s=origin+i*6,z=s+6;if(z<distance-back+.3)continue;
  s=Math.max(s,distance-back+.3);
  g.globalAlpha=clamp(1-(z-distance)/310,.1,1);
  strip('#959194',-32,32,0,s,z);strip(i%2?'#555661':'#565762',-7.6,7.6,0,s,z);
  if(i%2)for(const j of [-3.7,0,3.7])strip('#f7f4e7',j-.07,j+.07,.012,s,(s+z)/2);
  for(const k of [-1,1]){
   strip('#ffcd54',7.22*k,7.33*k,.02,s,z);
   if(i%3===0){
    const n=Math.abs(Math.round(s/6)+37*k),a=k*(12+n%6),H=14+n*31%44;
    face('#5d6f89',a,a,H,0,s,z+10);face('#8292a3',a,a+17*k,H,0,s,s);
    for(let y=2;y<Math.min(H,30);y+=3){
     face('#303c50',a-.01*k,a-.01*k,y,y+2,s,z+10);
     face('#536981',a,a+k*17,y,y+2,s,s);
     if((n+y)%4===0)face('#ffdb94',a+k*4,a+k*7,y,y+1.8,s,s)
    }
    for(let j=1;j<8;j++)face('#a1abb8',a+j*2*k,a+(j*2+.13)*k,0,H,s,s);
    face('#353845',8*k,8.17*k,0,8,s,s);face('#303343',8*k,5.5*k,8,8.15,s,s);face('#fffad7',5.4*k,6.6*k,7.89,8,s,s);
   }
   face('#c0bbba',k*7.5,k*7.5,0,.66,s,z);face('#ff8a16',k*7.48,k*7.48,.33,.56,s,s+.3)
  }
  if(length>=s&&length<z){face('#fe4818',-8,8,5,7,length,length);const [a,b]=P(0,5.4,length);g.fillStyle='white';g.font='bold '+f/(length-distance+back)*1.6+'px Arial';g.textAlign='center';g.fillText('FINISH',a,b)}
 }
 g.globalAlpha=1;
 const vehicles=[...fleet];if(v!==2)vehicles.push({s:distance,lane:x,color:'#ff4416',hero:true});
 for(const r of vehicles.sort((a,b)=>b.s-a.s)){
  if(r.s+back-distance<3||r.s-distance>215)continue;
  const [u,y]=P(r.lane,0,r.s-1.8),size=f/(r.s+back-distance-1.8);
  g.save();g.translate(u,y);g.scale(size,size);g.rotate(r.hero?side*.005:0);
  g.fillStyle='#16122480';g.beginPath();g.ellipse(0,0,1.29,.124,0,0,7);g.fill();
  const B=(m,a,b,c,d)=>{g.fillStyle=m;g.fillRect(a,b,c,d)};
  for(const side of [-1,1])B('#111119',side*.8-.154,-.48,.308,.49);
  quad(r.color,[-1,-.2],[-1,-.89],[-.68,-1.36],[.68,-1.36],[1,-.89],[1,-.2]);
  quad(grad(-1.32,-.92,'#7793ac','#0f1b2d'),[-.6,-1.31],[.6,-1.31],[.83,-.92],[-.83,-.92]);
  B('#191923',-.98,-.79,1.96,.24);B('#ff1a13',-.91,-.74,1.82,.074);B('#fffde1',-.25,-.48,.5,.17);
  B('#20222a',-.94,-.26,1.88,.17);B('#ffffff77',-.95,-.885,1.9,.038);
  if(r.hero){B('#12131a',-1.05,-1,2.1,.067);for(const k of [-1,1]){B('#161622',.65*k,-.95,.066,.119);B(boost?'#74ffff':'#999',.67*k-.1,-.222,.2,.072)}}
  g.restore()
 }
 $('points').textContent=position()+'/4';$('best').textContent=time(elapsed);
 $('speed').textContent=Math.round(speed*3.6);$('fuel').style.width=fuel+'%';
 $('fill').style.width=(distance/length*100)+'%';$('meters').textContent=((length-distance)/1000).toFixed(2)+' KM';
 $('damage').style.opacity=damage*.74;
 if(volume){
  volume.gain.setTargetAtTime(sound&&mode==='run' ? .037:0,audio.currentTime,.04);
  engines.forEach((osc,i)=>osc.frequency.setTargetAtTime((47+(speed%17)*4+speed*.45)*(1+i*.52),audio.currentTime,.045))
 }
}
let then=performance.now();
function frame(now){
 const dt=clamp((now-then)*.001,0,.09);then=now;
 if(mode==='count'){
  countdown-=dt;$('count').textContent=Math.max(1,Math.ceil(countdown));
  if(countdown<=0){mode='run';$('count').textContent=''}
 }
 if(mode==='run'){
  let left=dt;while(left>0&&mode==='run'){const step=Math.min(left,1/90);drive(step);left-=step}
 }
 render(dt,now);requestAnimationFrame(frame)
}
$('guide').textContent=innerWidth<700?'Hold GAS to accelerate • Dodge traffic':'WASD or arrows to drive  /  Space for nitro  /  C camera  /  P pause';
$('start').disabled=false;
requestAnimationFrame(frame);
})();
