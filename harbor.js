'use strict';
// Sunset Shift / Harbor District
(() => {
const T=window.THREE, $=id=>document.getElementById(id),canvas=document.querySelector('canvas');
function classic(){
 document.body.classList.add('classic');
 $('start').disabled=false;
 $('poslabel').textContent='SCORE';$('timelabel').textContent='BEST';
 const next=canvas.cloneNode();canvas.replaceWith(next);
 $('guide').textContent='Classic mode · 3D needs WebGL and a connection';
 const script=document.createElement('script');script.src='game.js';document.body.appendChild(script);
}
if(!T||!window.harborGT||!window.harborImages)return classic();
let renderer;
try{renderer=new T.WebGLRenderer({canvas,antialias:false,powerPreference:'high-performance'})}catch{return classic()}
const scene=new T.Scene(),camera=new T.PerspectiveCamera(60,1,.08,560);
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),lerp=(a,b,f)=>a+(b-a)*f;
let seed=932;
function rand(){seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/4294967296}
const pick=a=>a[Math.floor(rand()*a.length)];
function paint(w,h,draw){
 const el=document.createElement('canvas');el.width=w;el.height=h;const g=el.getContext('2d');draw(g,w,h);
 const tex=new T.CanvasTexture(el);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=Math.min(4,renderer.capabilities.getMaxAnisotropy());return tex
}
function gradient(g,h,stops){const a=g.createLinearGradient(0,0,0,h);stops.forEach(([p,color])=>a.addColorStop(p,color));g.fillStyle=a}
const textures=window.harborImages;
const low=innerWidth<760;
renderer.shadowMap.enabled=true;
renderer.shadowMap.type=T.PCFSoftShadowMap;
const sky=paint(1536,800,(g,w,h)=>{
 gradient(g,h,[[0,'#3c607d'],[.32,'#ffcea3'],[.5,'#ffe9ca'],[1,'#ffc495']]);g.fillRect(0,0,w,h);
 g.globalCompositeOperation='multiply';g.globalAlpha=.77;g.drawImage(textures.clouds,120,32,395,258,0,0,w,h*.63);
 g.globalCompositeOperation='source-over';g.globalAlpha=1;
 const halo=g.createRadialGradient(w*.576,h*.26,0,w*.576,h*.26,h*.46);
 halo.addColorStop(0,'#fffdeb');halo.addColorStop(.18,'#ffe1a492');halo.addColorStop(1,'#ffaf6600');g.fillStyle=halo;g.fillRect(0,0,w,h)
});
scene.background=sky;scene.fog=new T.FogExp2(0xf4d2ac,.0082);
function imageMap(name,srgb=true){
 const a=new T.Texture(textures[name]);if(srgb)a.colorSpace=T.SRGBColorSpace;
 a.anisotropy=Math.min(4,renderer.capabilities.getMaxAnisotropy());a.needsUpdate=true;return a
}
const env=imageMap('street');env.mapping=T.EquirectangularReflectionMapping;scene.environment=env;
scene.add(new T.HemisphereLight(0xfff5ed,0x8c91a7,1.12));
const sun=new T.DirectionalLight(0xffdda7,3.1);scene.add(sun,sun.target);
sun.castShadow=true;sun.shadow.mapSize.setScalar(low?768:1280);
Object.assign(sun.shadow.camera,{left:-25,right:25,top:25,bottom:-25,near:.2,far:145});
sun.shadow.camera.updateProjectionMatrix();sun.shadow.normalBias=.027;sun.shadow.bias=-.00015;
const sunAxis=new T.Vector3(.205,.235,-1).normalize();

const basic=color=>new T.MeshBasicMaterial({color}),mat=(color,metalness=.1,roughness=.65)=>new T.MeshStandardMaterial({color,metalness,roughness});
const black=mat(0x10131a),rubber=mat(0x101015,0,.94),trim=mat(0x22262d,.72,.27),chrome=mat(0xa9b5c3,.88,.19),glass=mat(0x142439,.65,.12),red=basic(0xff1831),white=basic(0xfff8d6);
const unit=new T.BoxGeometry(),plane=new T.PlaneGeometry();
function group(parent){const o=new T.Group();parent.add(o);return o}
function mesh(parent,geo,m,x=0,y=0,z=0){const o=new T.Mesh(geo,m);o.position.set(x,y,z);parent.add(o);return o}
function box(p,m,x,y,z,a,b,d){const o=mesh(p,unit,m,x,y,z);o.scale.set(a,b,d);return o}
function ground(p,m,x,y,z,a,b){const o=mesh(p,plane,m,x,y,z);o.scale.set(a,b,1);o.rotation.x=-Math.PI/2;return o}
function disc(p,m,x,y,z,r,length,n=24){const o=mesh(p,new T.CylinderGeometry(r,r,length,n),m,x,y,z);o.rotation.z=Math.PI/2;return o}
// Batch rigid geometry into a single draw call per material.
function batch(parent){
 const groups=new Map();
 parent.children.slice().forEach(o=>{
  if(!o.isMesh)return;
  o.updateMatrix();const geo=o.geometry.index?o.geometry.toNonIndexed():o.geometry.clone();geo.applyMatrix4(o.matrix);
  if(!groups.has(o.material))groups.set(o.material,{position:[],normal:[],uv:[]});
  const arrays=groups.get(o.material);for(const k of Object.keys(arrays))arrays[k].push(...geo.attributes[k].array);
  geo.dispose();parent.remove(o)
 });
 groups.forEach((data,m)=>{const geo=new T.BufferGeometry();for(const k in data)geo.setAttribute(k,new T.Float32BufferAttribute(data[k],k==='uv'?2:3));mesh(parent,geo,m)})
}
const shadow=new T.MeshBasicMaterial({map:paint(128,128,g=>{
 const r=g.createRadialGradient(64,64,16,64,64,64);r.addColorStop(0,'#05020bf7');r.addColorStop(.65,'#05020bbb');r.addColorStop(1,'#05020b00');g.fillStyle=r;g.fillRect(0,0,128,128)
}),transparent:true,depthWrite:false});
const glow=paint(64,64,g=>{const r=g.createRadialGradient(32,32,0,32,32,32);r.addColorStop(0,'#fff');r.addColorStop(.22,'#ffffff77');r.addColorStop(1,'#ffffff00');g.fillStyle=r;g.fillRect(0,0,64,64)});
function flare(p,color,x,y,z,size){
 const sprite=new T.Sprite(new T.SpriteMaterial({map:glow,color,transparent:true,depthWrite:false,blending:T.AdditiveBlending}));
 sprite.position.set(x,y,z);sprite.scale.set(size,size*.55,1);p.add(sprite);return sprite
}
// Cross sections run from the nose to the tail. Body and greenhouse have separate profiles.
function shell(parent,m,sections){
 const pts=[],faces=[];
 sections.forEach(([z,w,b,t,roof])=>{
 const edge=[[w*.89,b],[w,b+.095],[w,t-.125],[w*.94,t-.048],[w*roof,t],[0,t+.018]];
 for(const [x,y] of edge.concat(edge.slice(0,5).reverse().map(([x,y])=>[-x,y])))pts.push(x,y,z)
 });
 const n=11,last=(sections.length-1)*n;
 for(let i=0;i<last;i++){let j=i%n===n-1?i-n+1:i+1;faces.push(i,j,j+n,i,j+n,i+n)}
 for(let i=1;i<n-1;i++)faces.push(0,i+1,i,last,last+i,last+i+1);
 const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(pts,3));geo.setIndex(faces);geo.computeVertexNormals();geo.setAttribute('uv',new T.Float32BufferAttribute(new Float32Array(pts.length/3*2),2));mesh(parent,geo,m)
}
function vehicle(color,kind=0,hero=false){
 const car=group(scene),body=group(car),paintwork=mat(color,.48,.22),wheels=[],lights=[],jets=[];
 ground(car,shadow,0,.036,0,3.65,6.35);
 const roof=kind===1?1.48:kind===2?1.61:1.23;
 shell(body,paintwork,[[-2.23,.82,.19,.58,.76],[-2.05,.99,.16,.7,.78],[-1.52,1.015,.17,.85,.78],[-1.15,.992,.16,.84,.76],[-.6,.96,.16,.79,.81],[.45,.97,.16,.81,.76],[1.14,1.04,.17,.91,.74],[1.63,1.04,.18,.92,.76],[2.05,.985,.17,.85,.8],[2.17,.91,.23,.79,.83]]);
 const rz=kind?1.02:.4;
 shell(body,glass,[[-1.2,.85,.67,.83,.7],[-.39,.8,.68,roof-.05,.82],[-.15,.806,.68,roof,.84],[rz,.82,.68,roof-.018,.83],[kind?1.62:1.38,.85,.7,.89,.72]]);
 box(body,paintwork,0,roof+.012,(rz-.34)/2,1.35,.043,rz+.35);
 for(const s of [-1,1]){
  for(const z of [-1.43,1.4]){
   const wheel=group(car);wheel.position.set(s*.947,.355,z);wheels.push(wheel);
   disc(wheel,rubber,0,0,0,.355,.265);disc(wheel,chrome,s*.139,0,0,.276,.022);
   disc(wheel,trim,s*.154,0,0,.249,.022);disc(wheel,chrome,s*.174,0,0,.064,.024);
   for(let k=0;k<5;k++)box(wheel,chrome,s*.17,0,0,.024,.49,.023).rotation.x=k*Math.PI/5;
   batch(wheel);
   const rim=mesh(body,new T.TorusGeometry(.383,.024,6,24,Math.PI),black,s*1.02,.347,z);rim.rotation.y=Math.PI/2
  }
  box(body,trim,s*.995,.164,0,.077,.089,2.19);
  box(body,black,s*.95,.878,-.69,.25,.042,.06);
  box(body,paintwork,s*1.084,.92,-.69,.19,.115,.22);
  box(body,glass,s*1.084,.92,-.573,.16,.085,.02);
  box(body,paintwork,s*.768,(roof+.77)/2,rz-.03,.065,roof-.77,.064).rotation.x=.12;
  box(body,chrome,s*.97,.758,.28,.026,.034,.18);
  box(body,white,s*.684,.608,-2.206,.4,.064,.056);
  box(body,black,s*.697,.52,2.148,.47,.12,.043);
  box(body,red,s*.668,.61,2.188,.42,.025,.025);
  lights.push(flare(car,0xff081c,s*.65,.69,2.235,.73));
  for(let i=0;i<2;i++){
   const px=s*(.632+i*.151);
   const exhaust=disc(body,chrome,px,.268,2.175,.07,.128);exhaust.rotation.set(Math.PI/2,0,0);
   disc(body,black,px,.268,2.244,.055,.01).rotation.set(Math.PI/2,0,0)
  }
  if(hero)jets.push(flare(car,0x38dfff,s*.715,.265,2.32,.83))
 }
 box(body,black,0,.691,2.17,1.84,.142,.034);box(body,red,0,.714,2.194,1.79,.041,.023);
 box(body,black,0,.165,2.096,1.87,.134,.237);
 for(let j=-3;j<=3;j++)box(body,trim,j*.134,.185,2.195,.032,.158,.17);
 box(body,trim,0,.454,2.183,.533,.18,.042);
 const tag=paint(256,80,g=>{g.fillStyle='#fff6df';g.fillRect(0,0,256,80);g.fillStyle='#141822';g.font='900 55px Arial';g.textAlign='center';g.fillText(hero?'SHIFT':'GT 0'+(kind+1),128,60)});
 const plate=mesh(body,plane,new T.MeshBasicMaterial({map:tag}),0,.456,2.208);plate.scale.set(.478,.138,1);
 if(!kind){
  for(const s of [-1,1])box(body,trim,s*.625,.965,1.926,.048,.245,.106).rotation.x=.19;
  box(body,trim,0,1.086,1.939,2.07,.042,.255);
  for(const s of [-1,1])box(body,black,s*1.027,1.099,1.94,.026,.127,.313);
  for(let i=0;i<5;i++)box(body,black,0,.919,1.43+i*.079,1.1,.025,.042)
 }
 batch(body);return {car,body,wheels,lights,jets}
}
const asphalt=paint(1536,1536,(g,w,h)=>{
 for(let i=0;i<2;i++)for(let j=0;j<2;j++)g.drawImage(textures.asphalt,768*i,768*j,768,768);
 g.fillStyle='#29324765';g.fillRect(0,0,w,h);
 for(let lane=0;lane<4;lane++)for(const x of [109,272]){
  const m=g.createLinearGradient(0,0,120,0);m.addColorStop(0,'#15172300');m.addColorStop(.5,'#16182238');m.addColorStop(1,'#15172300');
  g.save();g.translate(lane*375+x-49,0);g.fillStyle=m;g.fillRect(0,0,120,h);g.restore()
 }
 g.globalAlpha=.82;g.fillStyle='#fff9eb';
 for(const x of [393,768,1143])g.fillRect(x-7,5,14,490);
 for(const x of [30,1495]){g.fillStyle='#edb345';g.fillRect(x,0,10,h)}
 g.globalAlpha=.32;g.globalCompositeOperation='multiply';g.drawImage(textures.asphalt,0,0,w,h)
});
const roadNormal=imageMap('normal',false);roadNormal.wrapS=roadNormal.wrapT=T.RepeatWrapping;roadNormal.repeat.set(2,2);
const mirror=new T.WebGLRenderTarget(512,320,{depthBuffer:true});
const virtual=camera.clone(),bufferSize=new T.Vector2(),eyeRay=new T.Vector3(),screenLight=new T.Vector3();
const roadMeshes=[],hiddenInMirror=[];
const pave=new T.MeshStandardMaterial({map:asphalt,normalMap:roadNormal,normalScale:new T.Vector2(.24,.24),roughness:.74,metalness:.08});
pave.onBeforeCompile=shader=>{
 shader.uniforms.wetScene={value:mirror.texture};
 shader.uniforms.viewportPx={value:bufferSize};
 shader.fragmentShader='uniform sampler2D wetScene; uniform vec2 viewportPx;\n'+shader.fragmentShader;
 shader.fragmentShader=shader.fragmentShader.replace('#include <normal_fragment_maps>',`
 #include <normal_fragment_maps>
 vec2 p=vMapUv*6.283185;
 float broken=texture2D(normalMap,vMapUv*.63).g-.5;
 float water=.47*sin(p.x*2.+cos(p.y))+.26*cos(p.y*3.+sin(p.x*2.))+.21*sin(p.x*4.+p.y*5.)+.06*cos(p.y*13.)+broken*.31;
 float pool=smoothstep(.13,.24,water);
 normal=normalize(mix(normal,nonPerturbedNormal,pool*.90));
 roughnessFactor=mix(.62,.085,pool);
 `).replace('#include <opaque_fragment>',`
 vec2 uvMirror=gl_FragCoord.xy/viewportPx;
 uvMirror.y=1.-uvMirror.y;
 uvMirror+=vec2(broken*.004,broken*.012);
 vec3 reflected=texture2D(wetScene,clamp(uvMirror,0.001,0.999)).rgb;
 float glancing=pow(1.-max(dot(normalize(vViewPosition),normal),0.),3.);
 outgoingLight=mix(outgoingLight*(1.-pool*.39),reflected,clamp(.035+pool*(.36+glancing*.49),.0,.82));
 #include <opaque_fragment>
 `)
};
const concrete=new T.MeshStandardMaterial({color:0x9b928b,map:imageMap('wall'),roughness:.92});
const curb=mat(0xaaa39b),orange=basic(0xffa33c),pole=mat(0x353b45);
function towerTexture(tone){
 return paint(640,1024,(g,w,h)=>{
  gradient(g,h,[[0,'#9eb6ce'],[.26,tone],[.58,'#80746b'],[1,'#212631']]);g.fillRect(0,0,w,h);
  g.globalAlpha=.36;g.drawImage(textures.street,80,42,290,200,0,0,w,h);g.globalAlpha=1;
  const panels=pick([8,10,16]),ww=w/panels,hh=pick([32,64,128]),stone=pick(['#383c42','#858183','#bcb09f','#9a8068']);
  for(let y=0;y<h;y+=hh){
   for(let x=0;x<w;x+=ww){
    g.fillStyle=rand()<.074?pick(['#ffdb9c','#dcbd8d','#ffdfa988']):'rgba(13,22,36,'+(.09+rand()*.25)+')';g.fillRect(x,y,ww,hh);
    if(rand()<.3){g.fillStyle='#cbc6b853';g.fillRect(x,y,ww,hh*rand()*.8)}
    g.fillStyle='#151f2a99';g.fillRect(x,y,4,hh);g.fillRect(x,y,ww,hh*.15);
    g.fillStyle=stone;g.fillRect(x,y,2,hh);if(x%(ww*4)===0)g.fillRect(x,y,ww*.14,hh);
   }
   g.fillStyle=stone;g.fillRect(0,y,w,hh*.102);g.fillStyle='#f4d9b777';g.fillRect(0,y,w,1)
  }
  g.globalCompositeOperation='multiply';g.globalAlpha=.27;g.drawImage(textures.wall,0,0,w,h)
 })
}
const facades=['#46627a','#716867','#5b7986','#937661','#526477','#827661','#6e7d8a'].map(t=>new T.MeshStandardMaterial({map:towerTexture(t),roughness:.34,metalness:.28}));
const treeMap=imageMap('tree');
const trees=[0xb6b679,0x87975d,0xc1ad73].map(color=>new T.MeshLambertMaterial({map:treeMap,color,side:T.DoubleSide,alphaTest:.44}));
const treeDepth=new T.MeshDepthMaterial({map:treeMap,depthPacking:T.RGBADepthPacking,alphaTest:.55,side:T.DoubleSide});

const panels=['HARBOR  /  03','CITY CENTER  ↑','S U N S E T','GRAND AVE'].map((txt,i)=>new T.MeshBasicMaterial({map:paint(512,128,g=>{
 g.fillStyle=['#135c5a','#115c58','#d53615','#244571'][i];g.fillRect(0,0,512,128);g.strokeStyle='white';g.lineWidth=4;g.strokeRect(6,6,500,116);g.fillStyle='#fff';g.textAlign='center';g.font='bold 46px Arial';g.fillText(txt,256,81)
})}));
function sign(p,m,x,y,z,a,b){const o=mesh(p,plane,m,x,y,z);o.scale.set(a,b,1)}
const tiles=[];
for(let i=0;i<36;i++){
 const tile=group(scene);tiles.push(tile);
 ground(tile,pave,0,0,0,15.2,12.08);
 for(const s of [-1,1]){
  box(tile,concrete,13*s,-.1,0,10.9,.42,12.6);
  box(tile,curb,s*7.64,.315,0,.35,.65,12.1);
  box(tile,trim,s*7.64,.74,0,.1,.095,12.1);
  for(const z of [-4,0,4]){
   box(tile,pole,s*7.64,.63,z,.102,.22,.114);
   box(tile,orange,s*7.494,.48,z,.088,.11,.34)
  }
  if(i%2===0){
   const height=11+rand()*37;
   box(tile,pick(facades),s*(24+rand()*4),height/2,0,14,height,18+rand()*5);
   box(tile,concrete,s*26,height+1,0,8,2.1,7);
   box(tile,pick(facades),s*(43+rand()*28),44,0,24,44+rand()*86,25);
   box(tile,pole,s*8.15,4.52,-2,.14,9,.14);
   box(tile,pole,s*6.85,9,-2,2.74,.105,.14);
   box(tile,white,s*5.7,8.88,-2,1.28,.105,.39);
   box(tile,black,s*8.15,.63,-2,.38,1,.38)
  }
  if(i%4!==0){
   const x=s*(10+rand()*2);
   const tree=pick(trees),height=7.7+rand()*4.6;
   for(let j=0;j<2;j++){
    const m=mesh(tile,plane,tree,x,height*.5+.07,0);
    m.scale.set(height*.645,height,1);m.rotation.y=j*1.45+.13
   }
   ground(tile,shadow,x,.124,0,6,7)
  }
 }
 if(i%7===2){
  for(const s of [-1,1])box(tile,pole,s*7.95,3.7,0,.24,7.4,.24);
  for(const y of [6.12,7.42])box(tile,pole,0,y,0,16,.15,.25);
  sign(tile,panels[i%4],-3.72,6.74,.18,6.44,1.61);sign(tile,panels[(i+1)%4],3.72,6.74,.18,6.44,1.61)
 }
 batch(tile);
 for(const obj of tile.children){
  if(obj.material===pave||obj.material===shadow){hiddenInMirror.push(obj);obj.receiveShadow=true}
  if(obj.material===pave)roadMeshes.push(obj);
  if(trees.includes(obj.material)){obj.customDepthMaterial=treeDepth;obj.castShadow=true}
  if(obj.material===pole||obj.material===curb||facades.includes(obj.material)){obj.castShadow=true;obj.receiveShadow=true}
 }
}
const length=3000,finish=group(scene);
const checker=new T.MeshBasicMaterial({map:paint(1024,128,g=>{
 for(let i=0;i<32;i++)for(let j=0;j<4;j++){g.fillStyle=(i+j)%2?'#16171a':'#fff';g.fillRect(i*32,j*32,32,32)}
 g.fillStyle='#ed3c18';g.fillRect(320,0,384,128);g.fillStyle='#fff';g.font='italic 900 81px Arial';g.fillText('FINISH',373,94)
})});
sign(finish,checker,0,6,0,16,2);ground(finish,checker,0,.024,0,15.2,1.9);
for(const s of [-1,1])box(finish,trim,s*7.94,3,0,.38,6,.38);
const road=s=>23*Math.sin(s/127)+12*Math.cos(s/78);
const angle=s=>Math.atan(23/127*Math.cos(s/127)-12/78*Math.sin(s/78));
let distance=0;
function place(o,s,lateral){
 const a=angle(s);
 o.position.set(road(s)-road(distance)+lateral*Math.cos(a),0,distance-s+lateral*Math.sin(a));
 o.rotation.y=-a
}
function street(){
 tiles.forEach((o,i)=>{
  o.visible=i<[31,25,21,17][scaleMode];
  if(!o.visible)return;
  const s=(Math.floor(distance/12)-2+i)*12;
  place(o,s,0);o.scale.z=(12.26/12)/Math.cos(angle(s))
 });
 place(finish,length,0);finish.visible=length-distance<390
}
// Local, quantized CC BY 4.0 Car Concept exterior. The source credit is in gt.js.
const gtParts=[];
const data=new DataView(window.harborGT);
for(let off=0;off<data.byteLength;){
 const wheel=data.getUint16(off,true),id=data.getUint16(off+2,true),vertices=data.getUint16(off+4,true),count=data.getUint16(off+6,true);off+=8;
 const a=new Int16Array(data.buffer,off,3*vertices);off+=vertices*6;
 const geo=new T.BufferGeometry();
 geo.setAttribute('position',new T.BufferAttribute(Float32Array.from(a,v=>v*.0001),3));
 geo.setIndex(new T.BufferAttribute(new Uint16Array(data.buffer,off,3*count),1));off+=6*count;
 geo.computeVertexNormals();gtParts.push({wheel,id,geo})
}
const registration=new T.MeshBasicMaterial({map:paint(320,90,g=>{
 g.fillStyle='#171a1f';g.fillRect(0,0,320,90);g.strokeStyle='#c4c1b3';g.lineWidth=5;g.strokeRect(3,3,314,84);
 g.font='900 66px Arial';g.textAlign='center';g.fillStyle='#fff6da';g.fillText('SHIFT',160,69)
})});
const badge=new T.MeshBasicMaterial({transparent:true,map:paint(384,80,g=>{
 g.fillStyle='#eddfc8';g.textAlign='center';g.font='italic bold 56px Arial';g.fillText('S   H   I   F   T',192,60)
})});
const brakeLight=basic(0xff1221),rimFinish=mat(0xb0a596,.85,.24);
function gtCar(color,hero=false){
 const car=group(scene),body=group(car),wheels=[],lights=[],jets=[];
 ground(car,shadow,0,.031,0,3.56,5.95);
 const enamel=new T.MeshPhysicalMaterial({color,roughness:.236,metalness:.61,clearcoat:1,clearcoatRoughness:.098,envMapIntensity:1.46});
 const tint=new T.Color(color).multiplyScalar(.32);
 enamel.onBeforeCompile=shader=>{
  shader.vertexShader='varying float panelHeight;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\npanelHeight=position.y;');
  shader.fragmentShader='varying float panelHeight;\n'+shader.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\ndiffuseColor.rgb*=mix(vec3(.35,.24,.3),vec3(1.28,1.1,1.0),smoothstep(.12,1.06,panelHeight));')
 };
 const materials=[rubber,mat(0x172534,.52,.094),trim,null,null,null,null,null,null,mat(0xdcdac6),mat(tint,.64,.22),enamel,basic(0xff6423),brakeLight,white,chrome,mat(0xb51b0c),trim,rubber,null,trim,rimFinish];
 const kit=group(body);
 box(kit,trim,0,.164,1.866,1.73,.1,.155);
 for(let i=-3;i<=3;i++)box(kit,rubber,i*.125,.153,1.912,.018,.133,.122);
 for(const s of [-1,1]){
  box(kit,trim,s*.604,.75,1.887,.51,.062,.066).rotation.y=s*.157;
  box(kit,brakeLight,s*.604,.756,1.925,.486,.018,.015).rotation.y=s*.157;
  box(kit,black,s*.645,.314,1.89,.39,.166,.115).rotation.y=s*.115;
  for(let j=0;j<2;j++){
   const center=s*(.579+j*.142);
   disc(kit,chrome,center,.31,1.936,.067,.087,16).rotation.set(Math.PI/2,0,0);
   disc(kit,rubber,center,.31,1.981,.053,.005,16).rotation.set(Math.PI/2,0,0)
  }
 }
 box(kit,trim,0,.75,1.908,.721,.062,.046);
 box(kit,brakeLight,0,.756,1.937,.723,.018,.012);
 if(hero){
  box(kit,trim,0,.952,1.842,1.78,.031,.147);
  for(const s of [-1,1])box(kit,trim,s*.594,.906,1.83,.036,.093,.074)
 }
 batch(kit);
 sign(body,registration,0,.311,1.938,.38,.112);sign(body,badge,0,.625,1.945,.50,.102);
 const rotation=[];
 for(const s of [-1,1])for(const front of [true,false]){
  const pivot=group(car);pivot.position.set(s*(front ? .975:.982),.384,front?-1.485:1.314);
  const wheel=group(pivot);wheel.scale.x=-s;wheels.push(wheel);rotation.push(pivot)
 }
 for(const part of gtParts){
  const material=materials[part.id]||black;
  for(const p of part.wheel?wheels:[body]){
   const o=mesh(p,part.geo,material);o.castShadow=hero||part.id===11||part.id===18;o.receiveShadow=true
  }
 }
 for(const s of [-1,1]){
  lights.push(flare(car,0xff1a04,s*.54,.96,1.63,.53));
  if(hero)jets.push(flare(car,0x28cdff,s*.65,.24,1.94,.77))
 }
 return {car,body,wheels,lights,jets,rotation}
}

const player=gtCar(0xe33712,true);
const glareTexture=paint(256,256,g=>{
 const halo=g.createRadialGradient(128,128,0,128,128,128);
 for(const [n,col] of [[0,'#ffffff'],[.115,'#fffdec'],[.13,'#ffe6a8bb'],[.35,'#ffbd6444'],[1,'#ffad4500']])halo.addColorStop(n,col);
 g.fillStyle=halo;g.fillRect(0,0,256,256)
});
const solar=new T.Sprite(new T.SpriteMaterial({map:glareTexture,depthWrite:false,transparent:true,fog:false,blending:T.AdditiveBlending}));
solar.scale.set(145,145,1);solar.position.copy(sunAxis).multiplyScalar(340);scene.add(solar);

const racers=[0x155bee,0xffb411,0xd4e5ec].map((color,i)=>({...gtCar(color),lane:[-5.55,1.85,5.55][i],pace:[49,53,56][i]}));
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
let adaptive=0,slowFrames=0,frameNo=0,scaleMode=-1;
function resize(){
 const w=innerWidth,h=innerHeight;
 scaleMode=mode==='menu'?0:adaptive;
 const budget=[1540000,620000,295000,168000][scaleMode];
 renderer.setPixelRatio(Math.min(devicePixelRatio||1,1.3,Math.sqrt(budget/(w*h))));
 renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix()
}
resize();addEventListener('resize',resize);
function drawWorld(t){
 frameNo++;
 if(scaleMode!==(mode==='menu'?0:adaptive))resize();
 renderer.getDrawingBufferSize(bufferSize);
 const ratio=scaleMode>=2 ? .37:low ? .44:.52;
 const mw=Math.floor(bufferSize.x*ratio),mh=Math.floor(bufferSize.y*ratio);
 mirror.setSize(Math.max(1,mw),Math.max(1,mh));
 sun.target.position.set(0,0,-11);sun.position.copy(sun.target.position).addScaledVector(sunAxis,76);
 screenLight.copy(camera.position).addScaledVector(sunAxis,350).project(camera);
 const halo=$('halo');
 halo.style.left=(screenLight.x*.5+.5)*100+'%';halo.style.top=(.5-screenLight.y*.5)*100+'%';
 halo.style.opacity=String(.62*clamp(1-Math.abs(screenLight.x)*1.5,0,1));
 camera.getWorldDirection(eyeRay);virtual.position.copy(camera.position);virtual.position.y*=-1;
 eyeRay.y*=-1;virtual.lookAt(eyeRay.add(virtual.position));virtual.rotateZ(steer*.013*speed/70);
 virtual.projectionMatrix.copy(camera.projectionMatrix);virtual.projectionMatrixInverse.copy(camera.projectionMatrixInverse);
 const refresh=scaleMode<2||frameNo%2===0;
 if(refresh){
 hiddenInMirror.forEach(o=>o.visible=false);
 const shortened=[];
 for(let k=scaleMode>0?9:19;k<tiles.length;k++)if(tiles[k].visible){tiles[k].visible=false;shortened.push(tiles[k])}
 for(const r of fleet)if(r.car.visible&&r.s-distance>44){r.car.visible=false;shortened.push(r.car)}
 renderer.shadowMap.autoUpdate=false;renderer.shadowMap.needsUpdate=scaleMode<2||frameNo%4===0;
 renderer.setRenderTarget(mirror);renderer.render(scene,virtual);renderer.setRenderTarget(null);
 hiddenInMirror.forEach(o=>o.visible=true);shortened.forEach(o=>o.visible=true)
 }
 renderer.render(scene,camera)
}

const aim=new T.Vector3();
function render(dt,t){
 street();place(player.car,distance,x);
 player.rotation[0].rotation.y=player.rotation[2].rotation.y=-steer*.19;
 player.body.rotation.z=-side*.005;player.body.rotation.x=keys.has('brake')?-.021:boost ? .012:0;
 player.car.rotation.y-=side*.014;
 player.wheels.forEach(o=>o.rotation.x-=speed*dt/.384);
 player.lights.forEach(o=>o.material.opacity=keys.has('brake')?1:.36);
 player.jets.forEach(o=>o.visible=boost&&mode==='run');
 fleet.forEach(r=>{
  r.car.visible=r.s-distance>-15&&r.s-distance<(scaleMode>=2?159:251);
  if(r.rotation)r.wheels.forEach(w=>w.visible=r.s-distance<(scaleMode>=2?35:75));
  if(r.car.visible){place(r.car,r.s,r.lane);r.wheels.forEach(o=>o.rotation.x-=r.v*dt/.38)}
 });
 const menu=mode==='menu',portrait=camera.aspect<.85;
 player.car.visible=view!==2||menu;
 const back=menu?(portrait?7.6:5.9):view===2?-.52:view===1?10:portrait?7.4:6.15;
 const high=menu?(portrait?2.24:1.75):view===2?1.23:view===1?4.8:2.33;
 const offset=menu?(portrait?1.8:3.31)+Math.sin(t*.00036)*.56:view===2?x-follow:0;
 const a=angle(distance),cx=follow+offset;
 camera.position.set(cx*Math.cos(a)-back*Math.sin(a),high+damage*.089*Math.sin(t*.091),back*Math.cos(a)+cx*Math.sin(a));
 const focus=menu?9:view===2?38:23;
 aim.set(road(distance+focus)-road(distance)+follow*Math.cos(a),menu?1.5:view===1?-.65:view===2?-.58:-.35,-focus+follow*Math.sin(a));
 if(menu)aim.x-=portrait?1.9:4;
 camera.lookAt(aim);camera.rotateZ(steer*-.013*speed/70);
 const wanted=(portrait?74:menu?48:57)+speed*.085+(boost?6:0);
 camera.fov=lerp(camera.fov,wanted,1-Math.exp(-4*dt));camera.updateProjectionMatrix();
 drawWorld(t);
 $('points').textContent=position()+'/4';$('best').textContent=time(elapsed);
 $('speed').textContent=Math.round(speed*3.6);$('fuel').style.width=fuel+'%';
 $('fill').style.width=(distance/length*100)+'%';$('meters').textContent=((length-distance)/1000).toFixed(2)+' KM';
 $('damage').style.opacity=damage*.74;
 if(volume){
  volume.gain.setTargetAtTime(sound&&mode==='run' ? .037:0,audio.currentTime,.04);
  engines.forEach((osc,i)=>osc.frequency.setTargetAtTime((47+(speed%17)*4+speed*.45)*(1+i*.52),audio.currentTime,.045))
 }
}
let then=performance.now(),still='';
function frame(now){
 const raw=(now-then)*.001;then=now;
 if(frameNo>2&&mode!=='paused'&&!document.hidden){
  slowFrames=raw>.043?slowFrames+1:Math.max(0,slowFrames-1);
  if(slowFrames>=6||raw>.19&&slowFrames>=3){adaptive=Math.min(3,adaptive+(raw>.19?2:1));slowFrames=0}
 }
 const dt=clamp(raw,0,.20);
 if(mode==='menu'&&adaptive>=2&&frameNo%2===1){frameNo++;requestAnimationFrame(frame);return}
 if(mode==='count'){
  countdown-=Math.min(raw,.65);$('count').textContent=Math.max(1,Math.ceil(countdown));
  if(countdown<=0){mode='run';$('count').textContent=''}
 }
 if(mode==='run'){
  let left=dt;while(left>0&&mode==='run'){const step=Math.min(left,1/90);drive(step);left-=step}
 }
 const frozen=mode==='end'||mode==='paused';
 const stamp=mode+' '+innerWidth+' '+innerHeight+' '+view;
 if(!frozen||still!==stamp)render(dt,now);still=frozen?stamp:'';requestAnimationFrame(frame)
}
$('guide').textContent=innerWidth<700?'Hold GAS to accelerate • Dodge traffic':'WASD or arrows to drive  /  Space for nitro  /  C camera  /  P pause';
$('start').disabled=false;
requestAnimationFrame(frame);
})();
