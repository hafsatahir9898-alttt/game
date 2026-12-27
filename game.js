'use strict';
const $=id=>document.getElementById(id), canvas=document.querySelector('canvas'), c=canvas.getContext('2d');
let w,h,sky,lane,base;
function resize(){
 const d=Math.min(devicePixelRatio||1,2);
 w=innerWidth;h=innerHeight;canvas.width=w*d;canvas.height=h*d;c.setTransform(d,0,0,d,0,0);
 sky=h*.43;base=h*(w<600 ? .75:.795);lane=Math.min(w*.285,h*.4);
}
resize();window.addEventListener('resize',resize);
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const palette=['#48e9ed','#ffc13c','#eee8ff','#ab85ff','#ff824b'];
let mode='ready',x=0,target=0,speed=0,dist=0,passed=0,points=0,best=0,fuel=100,cars=[],turbo=false,braking=false,flash=0;
try{best=Number(localStorage.getItem('sunsetShiftBest'))||0}catch{}
const format=n=>String(Math.floor(n)).padStart(5,'0');
$('best').textContent=format(best);
function row(z){
 const lanes=[-1,0,1], count=dist>280&&Math.random()<.56?2:1;
 for(let j=0;j<count;j++){
  const l=lanes.splice(Math.floor(Math.random()*lanes.length),1)[0];
  cars.push({z,l,color:palette[Math.floor(Math.random()*palette.length)],done:false});
 }
}
function reset(){
 x=target=dist=passed=points=flash=0;speed=115;fuel=100;cars=[];
 row(78);row(172);row(266);
}
reset();speed=0;
let audio,osc,gain,sound=false;
$('sound').onclick=()=>{
 try{
 if(!audio){audio=new AudioContext();osc=audio.createOscillator();gain=audio.createGain();osc.type='triangle';osc.connect(gain);gain.connect(audio.destination);gain.gain.value=0;osc.start()}
 audio.resume();sound=!sound;$('sound').classList.toggle('active',sound);$('sound').setAttribute('aria-pressed',sound)
 }catch{$('sound').textContent='—'}
};
function hold(action,on){
 if(action==='boost')turbo=on;
 if(action==='brake')braking=on;
 $(action).classList.toggle('active',on);
}
function show(state){
 mode=state;hold('boost',false);hold('brake',false);
 $('intro').hidden=mode==='run';$('pause').disabled=!['run','paused'].includes(mode);
 $('pause').textContent=mode==='paused'?'▶':'Ⅱ';
 $('pause').setAttribute('aria-label',mode==='paused'?'Resume race':'Pause race');
 if(mode==='over'){
  flash=.35;best=Math.max(best,points);$('best').textContent=format(best);
  try{localStorage.setItem('sunsetShiftBest',best)}catch{}
  $('title').innerHTML='RACE <span>OVER</span>';$('start').textContent='RETRY ↻';
  $('guide').textContent=points+' points · '+passed+' overtakes · '+Math.floor(dist)+' m';
 }
 if(mode==='paused'){
  $('title').textContent='PAUSED';$('start').textContent='RESUME ▶';$('guide').textContent='Press P to resume';
 }
}
function go(){if(mode==='run')return;if(mode!=='paused')reset();show('run')}
function pause(){if(mode==='run')show('paused');else if(mode==='paused')go()}
function steer(dir){if(mode==='run')target=clamp(target+dir,-1,1)}
$('start').onclick=go;$('pause').onclick=pause;
$('left').onclick=()=>steer(-1);$('right').onclick=()=>steer(1);
for(const id of ['boost','brake']){
 const el=$(id);
 el.onpointerdown=e=>{el.setPointerCapture(e.pointerId);if(mode==='run')hold(id,true)};
 el.onlostpointercapture=el.onpointercancel=el.onpointerup=()=>hold(id,false);
}
const map={ArrowLeft:'left',KeyA:'left',ArrowRight:'right',KeyD:'right',KeyW:'boost',ArrowUp:'boost',Space:'boost',ArrowDown:'brake',KeyS:'brake'};
window.addEventListener('keydown',e=>{
 const a=map[e.code];
 if(!a&&!['Enter','KeyP','Escape'].includes(e.code))return;
 e.preventDefault();if(e.repeat)return;
 if(e.code==='KeyP'||e.code==='Escape')return pause();
 if(mode!=='run'){if(['Space','Enter'].includes(e.code))go();return}
 if(a==='left'||a==='right')steer(a==='left'?-1:1);
 else if(a)hold(a,true);
});
window.addEventListener('keyup',e=>{const a=map[e.code];if(a==='boost'||a==='brake')hold(a,false)});
window.addEventListener('blur',()=>{if(mode==='run')pause()});
document.addEventListener('visibilitychange',()=>{if(document.hidden&&mode==='run')pause()});
function update(dt){
 x+=(target-x)*(1-Math.exp(-10*dt));
 const use=turbo&&!braking&&fuel>0;
 fuel=clamp(fuel+(use?-31:turbo?0:9)*dt,0,100);
 const goal=braking?90:use?245:Math.min(204,142+dist*.032);
 speed+=clamp(goal-speed,-125*dt,78*dt);
 dist+=speed*dt/3.6;
 for(const car of cars){
  car.z-=(speed-70)*dt/3.6;
  if(Math.abs(car.z)<4.5&&Math.abs(car.l-x)<.55){show('over');return}
  if(car.z< -4.5&&!car.done){passed++;car.done=true}
 }
 cars=cars.filter(car=>car.z> -12);
 const last=Math.max(...cars.map(car=>car.z));
 if(last<195)row(last+80+Math.random()*14);
 points=Math.floor(dist)+passed*100;
}
function rect(color,x,y,a,b){c.fillStyle=color;c.fillRect(x,y,a,b)}
function poly(color,...p){
 c.fillStyle=color;c.beginPath();c.moveTo(p[0],p[1]);
 for(let i=2;i<p.length;i+=2)c.lineTo(p[i],p[i+1]);
 c.closePath();c.fill();
}
function oval(color,x,y,a,b){
 c.fillStyle=color;c.beginPath();c.ellipse(x,y,a,b,0,0,Math.PI*2);c.fill()
}
function gradient(y,end,...colors){
 const g=c.createLinearGradient(0,y,0,end);colors.forEach((v,i)=>g.addColorStop(i/(colors.length-1),v));return g
}
function landscape(){
 rect(gradient(0,sky,'#160e3b','#692976','#f3567e','#ffac68'),0,0,w,sky+1);
 for(let i=1;i<66;i++)rect('#ffffff8a',(i*157.13)%w,(i*i*13.47)%(sky*.6),1.6,1.6);
 const r=Math.min(h*.126,w*.145),sx=w*.7,sy=sky-r*.79;
 c.save();c.shadowColor='#ff9426';c.shadowBlur=50;oval(gradient(sy-r,sy+r,'#fff5ad','#ffb041','#ff4965'),sx,sy,r,r);c.restore();
 c.save();c.beginPath();c.arc(sx,sy,r,0,7);c.clip();
 for(let i=0;i<7;i++)rect('#f86572',sx-r,sy+i*r*.145,r*2,1+i*.65);
 c.restore();
 for(let j=0;j<2;j++){
  const pts=[0,sky+2];
  for(let i=0;i<=48;i++){
   let t=i/48,ht=(.5+.3*Math.sin(14*t+j)+.16*Math.sin(45*t+j)+.06*Math.cos(i*32))*Math.min(1,Math.abs(t-.68)*4);
   pts.push(t*w,sky-ht*h*(j ? .115:.18))
  }
  poly(j?'#472051':'#9d3e72',...pts,w,sky+2)
 }
 rect(gradient(sky,h,'#a73d76','#462052','#170f32'),0,sky,w,h-sky);
 for(let i=0;i<18;i++){
  const f=((i*10+dist*.3)%180)/180;rect('#f886882e',0,sky+f*f*h*.57,w,1+f*2)
 }
}
function proj(z){
 const s=18/(18+z),bend=Math.sin((dist+z)*.005)*.48;
 return {s,y:sky+(base-sky)*s,x:w/2+lane*(1-s)*bend,a:lane*s}
}
function strip(p,q,a,b,color){
 poly(color,p.x+a*p.a,p.y,p.x+b*p.a,p.y,q.x+b*q.a,q.y,q.x+a*q.a,q.y)
}
function road(){
 const offset=dist%5;
 for(let i=68;i>=-2;i--){
  const z=i*5-offset, p=proj(Math.max(-8,z)),q=proj(Math.max(-8,z+5)),odd=(i+Math.floor(dist/5))%2;
  if(z+5<=-8)continue;
  strip(p,q,-1.72,1.72,odd?'#f7dce2':'#ff3867');
  strip(p,q,-1.56,1.56,odd?'#302644':'#332847');
  for(const side of [-1,1]){
   strip(p,q,side*1.47,side*1.51,'#ffe8c7');
   if(odd)strip(p,q,side*.48,side*.52,'#e5c4de');
  }
 }
}
function palm(p,side){
 c.save();c.translate(p.x+side*p.a*2.2,p.y);c.scale(p.a/100,p.a/100);
 poly('#1c1234',-6,0,5,0,14,-141,9,-145);
 c.translate(11,-140);
 for(let i=0;i<8;i++){
  c.save();c.rotate(i*.785);c.fillStyle='#211235';c.beginPath();c.moveTo(0,0);c.quadraticCurveTo(37,-30,63,16);c.quadraticCurveTo(32,-3,0,7);c.fill();c.restore();
 }
 c.restore()
}
function auto(p,l,color,player=false){
 const scale=p.a*(player ? .79:.73)/100;
 c.save();c.translate(p.x+l*p.a,p.y);c.scale(scale,scale);
 if(player)c.rotate((target-x)*.095);
 oval('#12091f99',0,0,58,9);
 for(const side of [-1,1])rect('#130e20',side*39-7,-19,14,21);
 poly(color,-48,-9,-51,-28,-40,-35,-28,-51,28,-51,40,-35,51,-28,48,-9);
 poly(gradient(-50,-32,'#644786','#130e29'),-35,-34,-26,-48,26,-48,35,-34);
 poly('#ffffff55',-34,-34,-26,-48,-10,-48,-25,-34);
 poly('#ffffff66',-49,-28,-37,-33,37,-33,49,-28);
 rect('#170f28',-47,-26,94,12);
 rect('#2b1932',-45,-10,90,7);
 rect('#f6e2c6',-10,-20,20,7);
 rect('#160e29',-49,-36,98,3);
 for(const side of [-1,1]){
  c.shadowColor='#ff153b';c.shadowBlur=player?13:3;
  rect(player&&braking?'white':'#ff284c',side*30-13,-24,26,7);
  c.shadowBlur=0;rect('#ffbbac',side*30-12,-23,24,2);
  rect('#0b0918',side*29-6,-9,12,6);
  if(player&&turbo&&fuel>0&&!braking){
   poly('#24dcff',side*29-6,-5,side*29,12+Math.random()*14,side*29+6,-5);
   poly('white',side*29-4,-5,side*29,9,side*29+4,-5)
  }
 }
 c.restore()
}
function render(){
 landscape();road();
 for(let n=12;n>=0;n--){
  const z=n*26-dist%26;
  if(z> -6){const p=proj(z);palm(p,-1);palm(p,1)}
 }
 for(let i=cars.length-1;i>=0;i--){
  const car=cars[i];auto(proj(car.z),car.l,car.color)
 }
 auto(proj(0),x,'#ff285c',true);
 if(flash>0)rect('rgba(255,47,65,'+flash+')',0,0,w,h);
 $('speed').textContent=String(Math.round(speed)).padStart(3,'0');
 $('points').textContent=format(points);$('fuel').style.width=fuel+'%';
 if(gain){
  gain.gain.setTargetAtTime(sound&&mode==='run' ? .055:0,audio.currentTime,.04);
  osc.frequency.setTargetAtTime(40+speed*.62,audio.currentTime,.05)
 }
}
let last=performance.now();
function loop(now){
 const dt=Math.max(0,Math.min((now-last)/1000,.05));last=now;
 if(mode==='run')update(dt);
 flash=Math.max(0,flash-dt);
 render();requestAnimationFrame(loop)
}
requestAnimationFrame(loop);
