import {stoneCircle} from './stones.js?v=stone-unified-1';
import * as T from './vendor/three.js';
import * as C from './vendor/physics.js';
const canvas=document.querySelector('canvas');
const renderer=new T.WebGLRenderer({canvas,antialias:true});
renderer.setPixelRatio(Math.min(devicePixelRatio,1.7));
// Bruno-style grade: filmic tone mapping + sRGB, so lights and snow don't clip to flat white.
renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.15;renderer.outputColorSpace=T.SRGBColorSpace;
renderer.shadowMap.enabled=true;
renderer.shadowMap.type=T.PCFSoftShadowMap;
const scene=new T.Scene();
scene.background=new T.Color(0x132641);
scene.fog=new T.FogExp2(0x132641,.024);
// Bruno-style chase camera: perspective, not flat orthographic, eased toward the traveller.
const camera=new T.PerspectiveCamera(48,1,.1,200);
const camTarget=new T.Vector3(0,1.2,0),camPos=new T.Vector3(-1,9,19);
const hemi=new T.HemisphereLight(0x8fb0dd,0x1c2a44,1.15);scene.add(hemi);
const sun=new T.DirectionalLight(0xbcd2ff,1.6);
sun.position.set(-14,26,12);sun.castShadow=true;
Object.assign(sun.shadow.camera,{left:-32,right:32,top:32,bottom:-32,far:85});
sun.shadow.mapSize.set(2048,2048);sun.shadow.normalBias=.035;scene.add(sun);
// Warm cabin and stone-circle glow against the blue night.
const cabinGlow=new T.PointLight(0xffb066,22,13,1.9);cabinGlow.position.set(0,2,-.2);scene.add(cabinGlow);
const stoneGlow=new T.PointLight(0xffc27d,10,9,1.9);stoneGlow.position.set(7,2.6,-1);scene.add(stoneGlow);
// Procedural audio, no sound files: wind, footsteps, throw whoosh, impact thud.
// Web Audio needs a user gesture, so it starts on the first key or pointer press.
let audioCtx=null,masterGain=null,windGain=null,noiseBuf=null,muted=false;
function ensureAudio(){
 if(audioCtx){if(audioCtx.state==='suspended')audioCtx.resume();return}
 const AC=window.AudioContext||window.webkitAudioContext;if(!AC)return;
 audioCtx=new AC();masterGain=audioCtx.createGain();masterGain.gain.value=muted?0:.9;masterGain.connect(audioCtx.destination);
 const len=audioCtx.sampleRate*2;noiseBuf=audioCtx.createBuffer(1,len,audioCtx.sampleRate);
 const d=noiseBuf.getChannelData(0);let last=0;for(let i=0;i<len;i++){const w=Math.random()*2-1;last=(last+.02*w)/1.02;d[i]=last*3.5}
 const src=audioCtx.createBufferSource();src.buffer=noiseBuf;src.loop=true;
 const lp=audioCtx.createBiquadFilter();lp.type='lowpass';lp.frequency.value=420;
 windGain=audioCtx.createGain();windGain.gain.value=.12;
 src.connect(lp);lp.connect(windGain);windGain.connect(masterGain);src.start();
 const lfo=audioCtx.createOscillator();lfo.frequency.value=.07;const lfoGain=audioCtx.createGain();lfoGain.gain.value=.05;lfo.connect(lfoGain);lfoGain.connect(windGain.gain);lfo.start();
}
function noiseBurst(dur,filterType,freq,vol){
 if(!audioCtx||muted)return;
 const t=audioCtx.currentTime;
 const src=audioCtx.createBufferSource();src.buffer=noiseBuf;
 const f=audioCtx.createBiquadFilter();f.type=filterType;f.frequency.value=freq;
 const g=audioCtx.createGain();g.gain.setValueAtTime(vol,t);g.gain.exponentialRampToValueAtTime(.001,t+dur);
 src.connect(f);f.connect(g);g.connect(masterGain);src.start(t);src.stop(t+dur+.05);
}
function playStep(){noiseBurst(.14,'lowpass',700+Math.random()*300,.22)}
function playThrow(){
 if(!audioCtx||muted)return;
 const t=audioCtx.currentTime;
 const src=audioCtx.createBufferSource();src.buffer=noiseBuf;
 const f=audioCtx.createBiquadFilter();f.type='bandpass';f.Q.value=1.2;f.frequency.setValueAtTime(500,t);f.frequency.exponentialRampToValueAtTime(1600,t+.22);
 const g=audioCtx.createGain();g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(.3,t+.08);g.gain.exponentialRampToValueAtTime(.001,t+.28);
 src.connect(f);f.connect(g);g.connect(masterGain);src.start(t);src.stop(t+.3);
}
function playImpact(strength){
 noiseBurst(.18,'lowpass',300,Math.min(.5,.15+strength*.04));
 if(!audioCtx||muted)return;
 const t=audioCtx.currentTime,o=audioCtx.createOscillator();o.type='sine';o.frequency.setValueAtTime(120,t);o.frequency.exponentialRampToValueAtTime(55,t+.15);
 const g=audioCtx.createGain();g.gain.setValueAtTime(Math.min(.35,.1+strength*.03),t);g.gain.exponentialRampToValueAtTime(.001,t+.18);
 o.connect(g);g.connect(masterGain);o.start(t);o.stop(t+.2);
}
function toggleMute(){muted=!muted;if(masterGain)masterGain.gain.value=muted?0:.9;const b=document.getElementById('soundBtn');if(b)b.textContent=muted?'🔇 声音：关':'🔊 声音：开'}
const soundBtn=document.getElementById('soundBtn');
if(soundBtn)soundBtn.onclick=()=>{ensureAudio();toggleMute()};
const world=new C.World({gravity:new C.Vec3(0,-15,0),allowSleep:true});
world.defaultContactMaterial.friction=.4;
const geoBox=new T.BoxGeometry(), materials=new Map();
function mesh(g,color,x,y,z,parent=scene){
 if(!materials.has(color))materials.set(color,new T.MeshStandardMaterial({color,flatShading:true,roughness:.9}));
 const m=new T.Mesh(g,materials.get(color));m.position.set(x,y,z);m.castShadow=m.receiveShadow=true;parent.add(m);return m;
}
function box(x,y,z,w,h,d,color,parent){const m=mesh(geoBox,color,x,y,z,parent);m.scale.set(w,h,d);return m}
function solid(x,y,z,w,h,d,mass=0){
 const b=new C.Body({mass,shape:new C.Box(new C.Vec3(w/2,h/2,d/2)),position:new C.Vec3(x,y,z)});
 world.addBody(b);return b;
}
function cyl(x,y,z,rt,rb,h,color,n=8,parent){return mesh(new T.CylinderGeometry(rt,rb,h,n),color,x,y,z,parent)}
function branch(a,b,rb,rt,color){
 const from=new T.Vector3(...a),to=new T.Vector3(...b),v=to.clone().sub(from),mid=from.clone().lerp(to,.5);
 const m=cyl(mid.x,mid.y,mid.z,rt,rb,v.length(),color,6);m.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),v.normalize());return m;
}
const snow=0x9db2d4, wood=0x634842, blue=0x1d425e;
box(0,-.32,0,120,.64,120,0x2b4061);solid(0,-.4,0,120,.8,120);
for(const [x,z,w,d] of [[-19,0,1,40],[19,0,1,40],[0,-19,40,1],[0,19,40,1]])solid(x,2,z,w,6,d);
// Gabled cabin, built as panels with a real door gap, so the traveller can walk in.
const cabinWood=0x7c5738,cabinDark=0x5d3f27,cabinLight=0x8f6a42,cabinStone=0x5f5148;
// Wooden floor inside.
box(0,-.05,-3,5.2,.1,4,0x8a5f3d);
// Front wall: two panels and a lintel, leaving a 1.34-wide door gap in the middle.
box(-1.685,1.75,-.9,2.03,3.5,.2,cabinWood);box(1.685,1.75,-.9,2.03,3.5,.2,cabinWood);box(0,2.85,-.9,1.34,1.3,.2,cabinWood);
// Back and side walls.
box(0,1.75,-5,5.4,3.5,.2,cabinWood);for(const s of [-1,1])box(s*2.6,1.75,-3,.2,3.5,4.2,cabinWood);
// Wall colliders, with the same door gap as the visible walls.
solid(0,1.75,-5.1,5.6,3.5,.2);for(const s of [-1,1])solid(s*2.7,1.75,-3,.2,3.5,4.4);
solid(-1.685,1.75,-.9,2.03,3.5,.2);solid(1.685,1.75,-.9,2.03,3.5,.2);solid(0,2.85,-.9,1.34,1.3,.2);
// Horizontal log planks: split around the door on the front, full on the sides.
for(let i=0;i<6;i++){const y=.35+i*.58,shade=i%2?cabinLight:cabinWood;if(y<2.2){box(-1.685,y,-.79,2.03,.14,.06,shade);box(1.685,y,-.79,2.03,.14,.06,shade)}else box(0,y,-.79,5.4,.14,.06,shade);for(const s of [-1,1])box(s*2.71,y,-3,.06,.14,4.2,shade)}
// Rounded corner logs.
for(const [x,z] of [[-2.68,-.92],[2.68,-.92],[-2.68,-5.08],[2.68,-5.08]])cyl(x,1.75,z,.19,.19,3.5,cabinDark,8);
for(const side of [-1,1]){
 const roof=box(side*1.44,4.18,-3,3.9,.48,5.3,snow);roof.rotation.z=-side*.58;
 const fascia=box(side*1.44,3.94,-3,3.88,.2,5.32,cabinDark);fascia.rotation.z=roof.rotation.z;
}
const triangle=new T.Shape();triangle.moveTo(-2.7,0);triangle.lineTo(2.7,0);triangle.lineTo(0,1.8);triangle.closePath();
mesh(new T.ExtrudeGeometry(triangle,{depth:4.2,bevelEnabled:false}),cabinDark,0,3.48,-5.1);
// Door, closed: click it, press E nearby, or tap the on-screen button to teleport into the big room.
const doorMeshes=[box(0,1.1,-.9,1.34,2.2,.12,0x4a2e1a),box(-.35,1.1,-.82,.12,2,.04,cabinWood),box(.35,1.1,-.82,.12,2,.04,cabinWood),box(.42,1.09,-.8,.13,.13,.12,0xffb24f)];
solid(0,1.1,-.9,1.34,2.2,.2);
for(const x of [-1.85,1.85]){box(x,1.85,-.83,.93,1,.24,wood);box(x,1.85,-.69,.75,.82,.06,0xffc35f);box(x,1.85,-.64,.075,.84,.06,wood)}
// Lit windows: make the warm glass glow in the dark.
materials.get(0xffc35f).emissive=new T.Color(0xff9e3d);materials.get(0xffc35f).emissiveIntensity=.9;
box(.95,5.05,-4.3,.55,2,.65,cabinStone);box(.95,6.05,-4.3,.74,.19,.84,snow);
// The big room lives on its own, far from the cabin at (45,45): 12 wide, 9 deep, so it can be much larger than the cabin shell.
const RX=45,RZ=45;
box(RX,-.05,RZ,12,.1,9,0x8a5f3d);
box(RX,2.25,RZ-4.5,12,4.5,.2,cabinWood);box(RX-5.9,2.25,RZ,.2,4.5,9,cabinWood);box(RX+5.9,2.25,RZ,.2,4.5,9,cabinWood);
box(RX-3.4,2.25,RZ+4.5,5.2,4.5,.2,cabinWood);box(RX+3.4,2.25,RZ+4.5,5.2,4.5,.2,cabinWood);box(RX,3.45,RZ+4.5,1.6,2.1,.2,cabinWood);
solid(RX,2.25,RZ-4.5,12,4.5,.2);solid(RX-5.9,2.25,RZ,.2,4.5,9);solid(RX+5.9,2.25,RZ,.2,4.5,9);
solid(RX-3.4,2.25,RZ+4.5,5.2,4.5,.2);solid(RX+3.4,2.25,RZ+4.5,5.2,4.5,.2);solid(RX,3.45,RZ+4.5,1.6,2.1,.2);
// Exit door, closed, on the south wall of the big room.
const exitDoorMeshes=[box(RX,1.1,RZ+4.5,1.6,2.6,.12,0x4a2e1a),box(RX-.42,1.1,RZ+4.58,.12,2.4,.04,cabinWood),box(RX+.42,1.1,RZ+4.58,.12,2.4,.04,cabinWood),box(RX+.55,1.09,RZ+4.58,.13,.13,.12,0xffb24f)];
solid(RX,1.1,RZ+4.5,1.6,2.6,.2);
// Warm windows on the north and west walls, glowing against the night.
for(const x of [RX-3,RX+3]){box(x,2.6,RZ-4.4,1.4,1.2,.1,wood);box(x,2.6,RZ-4.32,1.2,1,.06,0xffc35f)}
box(RX-5.8,2.6,RZ-1.5,.1,1.2,1.4,wood);box(RX-5.72,2.6,RZ-1.5,.06,1,1.2,0xffc35f);
// Big-room interior: rug, fireplace and sofa, bed, dining table, desk, kitchen counter, shelf.
box(RX,.01,RZ,5,.02,3.5,0x8a3b2e);
box(RX,1.5,RZ-4.2,2,3,.6,cabinStone);box(RX,1.7,RZ-3.85,.9,.6,.1,0x1a1a1a);box(RX,1.7,RZ-3.78,.6,.4,.06,0xff7a1a);solid(RX,1.5,RZ-4.2,2,3,.6);
box(RX,.5,RZ+1,3,.5,1.1,0x355d72);box(RX,.85,RZ+1,2.6,.25,1,0x2a4a5e);box(RX,1.05,RZ+1.4,.9,.25,.3,0xe8dcc8);solid(RX,.5,RZ+1,3,1,1.1);
box(RX,.75,RZ-.6,1.6,.08,1,0x6b4a2f);for(const [dx,dz] of [[-.7,-.4],[.7,-.4],[-.7,.4],[.7,.4]])box(RX+dx,.38,RZ-.6+dz,.08,.76,.08,cabinDark);box(RX,.95,RZ-.6,.2,.35,.2,0xffb652);solid(RX,.4,RZ-.6,1.6,.8,1);
box(RX-4.2,.3,RZ+2.6,2.2,.6,3,cabinDark);box(RX-4.2,.65,RZ+2.6,2,.3,2.8,0xe8dcc8);box(RX-4.2,.85,RZ+3.8,1.6,.2,.5,0xf6fbff);box(RX-4.2,.75,RZ+1.9,2,.12,1.2,0x355d72);solid(RX-4.2,.6,RZ+2.6,2.2,1.2,3);
box(RX-3.5,.75,RZ-2.5,2.2,.08,1.2,0x6b4a2f);for(const [dx,dz] of [[-1,-.5],[1,-.5],[-1,.5],[1,.5]])box(RX-3.5+dx,.38,RZ-2.5+dz,.08,.76,.08,cabinDark);solid(RX-3.5,.4,RZ-2.5,2.2,.8,1.2);
for(const [cx,cz] of [[RX-3.5,RZ-1.2],[RX-3.5,RZ-3.8],[RX-4.9,RZ-2.5],[RX-2.1,RZ-2.5]]){box(cx,.45,cz,.5,.08,.5,0x6b4a2f);box(cx,.22,cz,.4,.44,.4,cabinDark)}
box(RX+4.2,.75,RZ+2.8,1.8,.08,1,0x6b4a2f);box(RX+4.2,.22,RZ+2.8,1.6,.44,.9,cabinDark);box(RX+4.6,1.05,RZ+2.6,.2,.35,.2,0xffb652);box(RX+4.2,.45,RZ+3.6,.5,.08,.5,0x6b4a2f);solid(RX+4.2,.4,RZ+2.8,1.8,.8,1);
box(RX+4.8,1,RZ-2,1.6,.08,3,0x7e5235);for(const dx of [-.7,0,.7])box(RX+4.8,.5,RZ-2+dx,.08,1,.08,cabinDark);box(RX+4.8,1.2,RZ-3,.3,.4,.3,0xd99839);solid(RX+4.8,.5,RZ-2,1.6,1,3);
box(RX-5.7,1.5,RZ+1,.3,3,2.4,cabinDark);for(let i=0;i<6;i++)box(RX-5.7,.7+i*.45,RZ+.2+i*.25,.32,.35,.14,[0x8a3b2e,0x355d72,0xd99839,0x5d527e,0x37625d,0x8f6b23][i]);solid(RX-5.7,1.5,RZ+1,.3,3,2.4);
box(RX,4.2,RZ,11.6,.18,.18,cabinDark);box(RX,4.2,RZ-1.5,.18,.18,8.6,cabinDark);
const roomGlow=new T.PointLight(0xffb066,26,14,1.9);roomGlow.position.set(RX,3,RZ);scene.add(roomGlow);
const fireGlow=new T.PointLight(0xff7a1a,10,7,1.9);fireGlow.position.set(RX,1.8,RZ-3.4);scene.add(fireGlow);
materials.get(0xff7a1a).emissive=new T.Color(0xff6a00);materials.get(0xff7a1a).emissiveIntensity=1.4;
// Chimney smoke: soft puffs that rise, drift and fade, like Bruno's living world.
const smokePuffs=[];
for(let i=0;i<10;i++){const s=new T.Mesh(new T.SphereGeometry(.28,8,6),new T.MeshBasicMaterial({color:0xbcc8dd,transparent:true,opacity:.3,depthWrite:false}));scene.add(s);smokePuffs.push({m:s,t:i/10})}
for(let i=0;i<3;i++)box(0,.09+i*.1,.15-i*.36,1.9,.18+i*.2,.4,0x6b4a2f);
const hx=-7,hz=.2;
cyl(hx,1.45,hz,.56,1.65,2.9,0xd99839,9);cyl(hx,2.91,hz,.34,.68,.37,snow,9);
for(const [y,r] of [[.7,1.42],[1.9,.98]])cyl(hx,y,hz,r,r+.04,.12,0x84613f,9);
solid(hx,1.4,hz,2.45,2.8,2.45);
const tx=7,tz=-1;branch([tx,0,tz],[tx+.1,3.3,tz],.61,.33,wood);
for(const [dx,dz,y] of [[-2,.3,4.5],[1.4,1,4.8],[1.8,-1,5],[.2,-.3,6]]){
 branch([tx,2.5,tz],[tx+dx*.65,3.6,tz+dz*.65],.32,.21,wood);
 branch([tx+dx*.65,3.6,tz+dz*.65],[tx+dx,y,tz+dz],.22,.09,wood);
 branch([tx+dx*.65,3.62,tz+dz*.65],[tx+dx*1.4,3.99,tz+dz*.9],.16,.08,wood);
}solid(tx,2,tz,1,4,1);
for(let i=0;i<4;i++)box(tx-1.5+i*.59,.35,tz+1,.19,.44+i*.13,.25,0xffb652);
// Lit tree lanterns: make the amber boxes glow like the cabin windows.
materials.get(0xffb652).emissive=new T.Color(0xff8c1a);materials.get(0xffb652).emissiveIntensity=1.1;
const treeGlow=new T.PointLight(0xffa54d,9,7,1.9);treeGlow.position.set(tx-.6,1.1,tz+1);scene.add(treeGlow);
let seed=127;function rand(){seed=(seed*1664525+1013904223)>>>0;return seed/4294967296}
for(let i=0;i<83;i++){
 const x=(rand()-.5)*64,z=(rand()-.5)*60;if(Math.abs(x)<13&&z>-10&&z<15)continue;
 const h=2+rand()*3;cyl(x,.5,z,.17,.23,1,wood,6);for(let j=0;j<2;j++){
 cyl(x,h*(.47+j*.26),z,.05,h*(.33-j*.09),h*.74,0x29696b,6);cyl(x,h*(.57+j*.26),z,0,h*(.24-j*.064),h*.54,snow,6)}
 solid(x,1,z,.65,2,.65);
}
// Bruno-style terrain: rounded snow drifts and rocks break up the flat ground plane.
for(const [x,z,r] of [[-4,4,2.2],[3,7,1.8],[-9,-6,2.6],[10,4,2],[6,-7,1.6],[-2,-9,2.2],[12,-4,1.7]]){
 const mound=mesh(new T.SphereGeometry(r,12,8),snow,x,.02,z);mound.scale.y=.28;
}
for(const [x,z,s,ry] of [[-5,2,.5,1.2],[4,-5,.7,.6],[9,3,.45,2.1],[-11,7,.6,.3]]){
 const rock=mesh(new T.IcosahedronGeometry(s,0),0x5a6b7d,x,s*.4,z);rock.rotation.set(.3,ry,.2);
}
// Trodden path from the cabin door toward the tree, so the world reads as a place to walk.
for(let i=0;i<8;i++){const t=i/7;box(-.2+t*7.2,.012,-.6+t*.4,1.3,.025,1.1,0x7a93b5)}
const props=stoneCircle(scene,world,tx,tz);
// Bruno-style hotspots: a floating diamond first, the black-and-white title appears on approach or mouse hover, click opens a card.
const hotspotCard=document.getElementById('hotspotCard');
const hotspots=[
 {title:'Tick光刻',sub:'树下刻着光的印记',pos:new T.Vector3(tx,3.8,.8),range:5,room:false},
 {title:'Reed To Meet',sub:'稻草堆旁的相遇',pos:new T.Vector3(hx,4.3,hz),range:5,room:false},
 {title:'Chours',sub:'屋里桌上的一场合唱',pos:new T.Vector3(RX-3.5,2.6,RZ-2.5),range:4.5,room:true},
];
for(const h of hotspots){
 h.mesh=new T.Mesh(new T.OctahedronGeometry(.34,0),new T.MeshBasicMaterial({color:0xfff2c0}));
 h.mesh.position.copy(h.pos);scene.add(h.mesh);
 h.el=document.createElement('div');h.el.className='hotspot-label';h.el.textContent=h.title;
 h.el.onclick=()=>openHotspot(h);document.querySelector('main').appendChild(h.el);
}
let hoveredHotspot=null,openHotspotData=null;
function openHotspot(h){openHotspotData=h;hotspotCard.querySelector('h2').textContent=h.title;hotspotCard.querySelector('p').textContent=h.sub;hotspotCard.style.display='block'}
function closeHotspot(){openHotspotData=null;hotspotCard.style.display='none'}
if(hotspotCard)hotspotCard.onclick=closeHotspot;
const _hv=new T.Vector3();
function updateHotspots(now,w,h){
 const inRoom=traveller.position.x>39&&traveller.position.x<51&&traveller.position.z>40.5&&traveller.position.z<49.5;
 for(const s of hotspots){
  s.mesh.rotation.y+=.02;s.mesh.position.y=s.pos.y+Math.sin(now*.002+s.pos.x)*.15;
  const near=Math.hypot(traveller.position.x-s.pos.x,traveller.position.z-s.pos.z)<s.range;
  const sameSpace=inRoom===s.room,show=sameSpace&&(near||hoveredHotspot===s);
  if(!show){s.el.style.display='none';continue}
  _hv.copy(s.mesh.position);_hv.y+=.7;_hv.project(camera);
  if(_hv.z>1){s.el.style.display='none';continue}
  s.el.style.display='block';s.el.style.left=((_hv.x*.5+.5)*w)+'px';s.el.style.top=((-_hv.y*.5+.5)*h)+'px';
  s.mesh.scale.setScalar(near||hoveredHotspot===s?1.25+Math.sin(now*.006)*.1:1);
 }
}
for(const [x,y,z] of [[-.5,.49,6.1],[.52,.49,6],[.03,1.48,6.02],[-1.6,.49,5.6]]){
 const m=new T.Group();scene.add(m);box(0,0,0,.96,.96,.96,0xb87a43,m);
 for(const s of [-1,1]){box(0,s*.39,0,1,.12,1,0x7e5235,m);box(s*.38,0,.49,.1,.92,.04,0x89603d,m)}
 const body=solid(x,y,z,.98,.98,.98,1.4);props.push([m,body]);
}
const traveller=new T.Group();scene.add(traveller);
const player=new C.Body({mass:8,position:new C.Vec3(-2,1.2,9),fixedRotation:true,allowSleep:false});
const boots=new C.Material("boots"); player.material=boots; world.addContactMaterial(new C.ContactMaterial(boots,world.defaultMaterial,{friction:0,restitution:0})); for(const body of world.bodies)body.material=world.defaultMaterial;
player.addShape(new C.Sphere(.37),new C.Vec3(0,-.48,0));player.addShape(new C.Sphere(.38),new C.Vec3(0,.17,0));player.updateMassProperties();world.addBody(player);
// Rounded chibi traveller: big round head, beanie, tapered coat, capsule limbs, mittens and boots.
function sphere(x,y,z,r,color,parent,sx=1,sy=1,sz=1){const m=mesh(new T.SphereGeometry(r,14,12),color,x,y,z,parent);m.scale.set(sx,sy,sz);return m}
function capsule(x,y,z,r,len,color,parent){return mesh(new T.CapsuleGeometry(r,len,4,12),color,x,y,z,parent)}
const coat=mesh(new T.CylinderGeometry(.34,.46,.85,12),0xec8433,0,.97,0,traveller);coat.rotation.x=.06;
sphere(0,.82,0,.38,0xec8433,traveller,1.1,.85,.9);
mesh(new T.CylinderGeometry(.47,.48,.09,12),0xdb4932,0,.78,0,traveller);
sphere(0,1.06,.38,.045,0x263942,traveller);sphere(0,.88,.43,.045,0x263942,traveller);
sphere(0,1.52,-.28,.28,0xe77e2b,traveller,1,.8,.8);
sphere(0,1.68,0,.36,0xffddac,traveller,1,1.05,1);
sphere(0,1.80,0,.37,0xdb4932,traveller,1,.65,1);
mesh(new T.CylinderGeometry(.38,.39,.1,14),0xd94830,0,1.72,0,traveller);
sphere(0,2.02,0,.1,0xf6fbff,traveller);
for(const x of [-.13,.13])sphere(x,1.70,.34,.05,0x263942,traveller);
for(const x of [-.22,.22])sphere(x,1.60,.28,.06,0xff9a8a,traveller,.9,.6,.4);
sphere(0,1.64,.36,.04,0xf0b080,traveller);
const smile=new T.Mesh(new T.TorusGeometry(.09,.018,8,14,Math.PI),materials.get(0x263942));smile.position.set(0,1.62,.34);smile.rotation.z=Math.PI;smile.castShadow=true;traveller.add(smile);
const neckRing=new T.Mesh(new T.TorusGeometry(.30,.07,8,16),materials.get(0xd94830));neckRing.position.set(0,1.38,0);neckRing.rotation.x=Math.PI/2;neckRing.castShadow=true;traveller.add(neckRing);
const scarf=box(-.18,1.12,.30,.16,.5,.06,0xd94830,traveller);scarf.rotation.z=.15;
sphere(0,1.05,-.38,.32,blue,traveller,1,.9,.6);sphere(0,1.32,-.42,.12,0x1d425e,traveller);
const legs=[],arms=[];for(const s of [-1,1]){
 const leg=new T.Group();traveller.add(leg);leg.position.set(s*.2,.68,0);
 capsule(0,-.22,0,.12,.25,blue,leg);sphere(0,-.52,.08,.16,0x213e4c,leg,1,.7,1.4);legs.push(leg);
 const arm=new T.Group();traveller.add(arm);arm.position.set(s*.44,1.26,0);capsule(0,-.23,0,.11,.3,0xe77e2b,arm);sphere(0,-.48,0,.13,0xd94830,arm);arms.push(arm);
}
const keys=new Set(),aliases={arrowup:'w',arrowdown:'s',arrowleft:'a',arrowright:'d'};let jump=false;
function press(k){ensureAudio();if(k===' '&&!keys.has(k))jump=true;keys.add(k)}
addEventListener('keydown',e=>{const k=aliases[e.key.toLowerCase()]||e.key.toLowerCase();if(k==='m'){ensureAudio();toggleMute();return}if(k==='e'){tryDoor();return}if('wasd '.includes(k)){e.preventDefault();press(k)}});
addEventListener('keyup',e=>keys.delete(aliases[e.key.toLowerCase()]||e.key.toLowerCase()));onblur=()=>{keys.clear();jump=false};
for(const b of document.querySelectorAll('[data-key]')){b.onpointerdown=e=>{b.setPointerCapture(e.pointerId);press(b.dataset.key)};b.onlostpointercapture=()=>keys.delete(b.dataset.key)}
let yaw=.25, gesture=null, throwPose=0;
const balls=[], ballGeometry=new T.IcosahedronGeometry(.26,1);
const ballSurface=new T.MeshStandardMaterial({color:0xf6fbff,roughness:.95,flatShading:true});
const aimRay=new T.Raycaster(),snowPlane=new T.Plane(new T.Vector3(0,1,0),0);
const targets=props.map(([model])=>model);
// Teleport between the cabin door and the big room, which is a separate space at (45,45).
function teleportTo(x,z){
 noiseBurst(.3,'bandpass',800,.15);
 player.position.set(x,1.2,z);player.velocity.set(0,0,0);
 traveller.position.set(x,.35,z);traveller.rotation.y=Math.PI;
 const inRoom=x>39&&x<51&&z>40.5&&z<49.5;
 camTarget.set(x,1.2,z);
 if(inRoom)camPos.set(RX+5,4.5,RZ-4);else camPos.set(x+9.5*Math.sin(yaw),6.5,z+9.5*Math.cos(yaw));
}
function tryDoor(){
 ensureAudio();
 const p=player.position;
 if(p.x>39&&p.x<51&&p.z>40.5&&p.z<49.5){if(Math.hypot(p.x-RX,p.z-(RZ+4.5))<4){teleportTo(0,2.5);return true}}
 else if(Math.hypot(p.x,p.z+.9)<3.5){teleportTo(RX,48);return true}
 return false;
}
const doorBtn=document.getElementById('doorBtn');let doorBtnState='';
if(doorBtn)doorBtn.onclick=()=>tryDoor();
function clearBall(i){
 const ball=balls[i];world.removeBody(ball.body);scene.remove(ball.model);balls.splice(i,1);
}
function throwSnowball(e){
 const bounds=canvas.getBoundingClientRect();
 aimRay.setFromCamera(new T.Vector2(2*(e.clientX-bounds.left)/bounds.width-1,1-2*(e.clientY-bounds.top)/bounds.height),camera);
 const diamondHit=aimRay.intersectObjects(hotspots.map(s=>s.mesh),false)[0];
 if(diamondHit){openHotspot(hotspots.find(s=>s.mesh===diamondHit.object));return}
 if(aimRay.intersectObjects([...doorMeshes,...exitDoorMeshes],false)[0]&&tryDoor())return;
 const hit=aimRay.intersectObjects(targets,true)[0],target=new T.Vector3();
 if(hit)target.copy(hit.point);else if(!aimRay.ray.intersectPlane(snowPlane,target))return;
 const dx=target.x-player.position.x,dz=target.z-player.position.z;
 const length=Math.hypot(dx,dz);
 if(length<.7)return;
 const nx=dx/length,nz=dz/length;
 traveller.rotation.y=Math.atan2(nx,nz);throwPose=.3;
 const origin=new C.Vec3(player.position.x+.84*nx,player.position.y+.58,player.position.z+.84*nz);
 const range=Math.min(19,length-.84),duration=Math.max(.24,range/11);
 const body=new C.Body({mass:.85,shape:new C.Sphere(.26),position:origin,linearDamping:0});
 body.velocity.set(nx*range/duration,(target.y+.13-origin.y)/duration-world.gravity.y*duration/2,nz*range/duration);
 let lastHit=0;
 body.addEventListener('collide',e=>{const now=performance.now();if(now-lastHit<200)return;let s=4;try{s=Math.abs(e.contact.getImpactVelocityAlongNormal())}catch(_){}if(s>1.5){lastHit=now;playImpact(s)}});
 playThrow();
 const model=new T.Mesh(ballGeometry,ballSurface);model.castShadow=model.receiveShadow=true;model.position.copy(origin);
 if(balls.length>=28)clearBall(0);
 scene.add(model);world.addBody(body);balls.push({model,body,age:0});
}
canvas.onpointerdown=e=>{
 if(e.button!==0||!e.isPrimary)return;
 ensureAudio();
 canvas.setPointerCapture(e.pointerId);
 gesture={id:e.pointerId,x:e.clientX,y:e.clientY,last:e.clientX,dragged:false};
};
canvas.onpointermove=e=>{
 if(!gesture||e.pointerId!==gesture.id){
  // Mouse hover over a diamond, without dragging: show its title like Bruno's markers.
  const bounds=canvas.getBoundingClientRect();
  aimRay.setFromCamera(new T.Vector2(2*(e.clientX-bounds.left)/bounds.width-1,1-2*(e.clientY-bounds.top)/bounds.height),camera);
  const hit=aimRay.intersectObjects(hotspots.map(s=>s.mesh),false)[0];
  hoveredHotspot=hit?hotspots.find(s=>s.mesh===hit.object):null;
  return;
 }
 if(Math.hypot(e.clientX-gesture.x,e.clientY-gesture.y)>5)gesture.dragged=true;
 // Inside a room the camera is fixed, so dragging must not turn the outdoor yaw and scramble the keys.
 const inRoom=traveller.position.x>39&&traveller.position.x<51&&traveller.position.z>40.5&&traveller.position.z<49.5;
 const inCabin=traveller.position.x>-2.6&&traveller.position.x<2.6&&traveller.position.z>-5&&traveller.position.z<-1;
 if(gesture.dragged&&!inRoom&&!inCabin)yaw-=(e.clientX-gesture.last)*.008;
 gesture.last=e.clientX;
};
canvas.onpointerup=e=>{
 if(gesture?.id===e.pointerId&&!gesture.dragged&&e.button===0){
  if(!started){
   const bounds=canvas.getBoundingClientRect();
   aimRay.setFromCamera(new T.Vector2(2*(e.clientX-bounds.left)/bounds.width-1,1-2*(e.clientY-bounds.top)/bounds.height),camera);
   if(aimRay.intersectObject(traveller,true)[0])startReveal();
  }else throwSnowball(e);
 }
 gesture=null;
};
canvas.onlostpointercapture=canvas.onpointercancel=()=>{gesture=null};
// World-space flakes retain their depth when the camera turns.
const flakes=new Float32Array(1000*3),flakeSize=new Float32Array(1000);
const flakeMesh=new T.InstancedMesh(new T.OctahedronGeometry(1,0),new T.MeshBasicMaterial({color:0xffffff}),1000);
const stamp=new T.Object3D();
for(let n=0;n<flakeSize.length;n++){
  flakes[n*3]=(rand()-.5)*48;flakes[n*3+1]=rand()*17;flakes[n*3+2]=(rand()-.5)*48;
  flakeSize[n]=.045+rand()*.085;
  flakeMesh.setColorAt(n,new T.Color(n%3===0?0xa3bed2:0xffffff));
}
flakeMesh.frustumCulled=false;scene.add(flakeMesh);
function drift(now,dt){
  for(let n=0;n<flakeSize.length;n++){
    const i=n*3,r=flakeSize[n];
    flakes[i]+=(.55+Math.sin(now*.0008+n)*.4)*dt;
    flakes[i+1]-=(.7+r*15)*dt;flakes[i+2]+=.22*dt;
    if(flakes[i+1]<0){flakes[i+1]=17;flakes[i]=(rand()-.5)*48;flakes[i+2]=(rand()-.5)*48}
    stamp.position.set(flakes[i],flakes[i+1],flakes[i+2]);stamp.scale.set(r*.8,r,r*.8);stamp.updateMatrix();flakeMesh.setMatrixAt(n,stamp.matrix);
  }
  flakeMesh.instanceMatrix.needsUpdate=true;
}
const sole=new T.Shape();
sole.moveTo(-.09,-.16);sole.lineTo(.09,-.16);sole.lineTo(.115,.08);
sole.quadraticCurveTo(.11,.22,0,.23);sole.quadraticCurveTo(-.115,.22,-.115,.08);sole.closePath();
const heel=new T.Shape();
heel.moveTo(-.085,-.23);heel.lineTo(.085,-.23);heel.lineTo(.095,-.18);heel.lineTo(-.095,-.18);heel.closePath();
const tread=new T.ShapeGeometry([sole,heel]);tread.rotateX(Math.PI/2);
const printBirth=new Float32Array(240);
const alpha=new T.InstancedBufferAttribute(new Float32Array(240),1);
tread.setAttribute('printAlpha',alpha);
const printMaterial=new T.MeshBasicMaterial({color:0x16283f,side:T.DoubleSide,transparent:true,depthWrite:false});
printMaterial.onBeforeCompile=shader=>{
  shader.vertexShader='attribute float printAlpha; varying float bootAlpha;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nbootAlpha=printAlpha;');
  shader.fragmentShader='varying float bootAlpha;\n'+shader.fragmentShader.replace('#include <alphamap_fragment>','#include <alphamap_fragment>\ndiffuseColor.a *= bootAlpha;');
};
const prints=new T.InstancedMesh(tread,printMaterial,240);
function fadeTracks(now){
  let dirty=false;
  for(let i=0;i<prints.count;i++){
    const age=(now-printBirth[i])/1000;
    const opacity=1-T.MathUtils.smoothstep(age,2.5,7); // Full for 2.5s, faded out by 7s.
    if(Math.abs(alpha.array[i]-opacity)>.004 || (opacity===0 && alpha.array[i]!==0)){alpha.setX(i,opacity);dirty=true}
  }
  if(dirty)alpha.needsUpdate=true;
}
prints.count=0;prints.frustumCulled=false;scene.add(prints);
let nextPrint=0,leftStep=false,stride=0;
function leavePrint(px,pz,heading){
  const offset=leftStep?-.21:.21;leftStep=!leftStep;
  stamp.scale.set(1.38,1,1.32);stamp.position.set(px+Math.cos(heading)*offset,.013,pz-Math.sin(heading)*offset);
  stamp.rotation.set(0,heading,0);stamp.updateMatrix();prints.setMatrixAt(nextPrint,stamp.matrix);
  printBirth[nextPrint]=performance.now();alpha.setX(nextPrint,1);alpha.needsUpdate=true;
  nextPrint=(nextPrint+1)%240;prints.count=Math.min(240,prints.count+1);prints.instanceMatrix.needsUpdate=true;
  stamp.rotation.set(0,0,0);
}
// Near-camera flakes use screen pixels so they stay legible at either zoom level.
const veil=document.createElement('canvas');
veil.setAttribute('aria-hidden','true');
Object.assign(veil.style,{position:'absolute',inset:'0',pointerEvents:'none'});
canvas.after(veil);
const ink=veil.getContext('2d');
const near=Array.from({length:75},()=>({x:rand(),y:rand(),depth:rand(),phase:rand()*6.28}));
function foregroundSnow(dt,time,w,h){
  if(veil.width!==w||veil.height!==h){veil.width=w;veil.height=h}
  ink.clearRect(0,0,w,h);
  for(const flake of near){
    const depth=flake.depth,r=1+depth*2.1;
    flake.y=(flake.y+dt*(43+depth*84)/h)%1;
    flake.x=(flake.x+dt*(18+depth*32+Math.sin(time*.0015+flake.phase)*12)/w)%1;
    const x=flake.x*w,y=flake.y*h;
    ink.beginPath();ink.moveTo(x,y-r);ink.quadraticCurveTo(x+r*1.45,y,x,y+r*1.4);
    ink.quadraticCurveTo(x-r*1.2,y+r*.5,x,y-r);
    ink.fillStyle='rgba(251,254,255,.94)';ink.fill();
    ink.strokeStyle='rgba(104,143,171,.52)';ink.lineWidth=.85;ink.stroke();
  }
}
// Opening: one beam of light on the traveller, everything else hidden in the dark.
// Click the traveller (or the hint) to start, and the world appears ring by ring.
let started=false,reveal=0;
const spawnX=-2,spawnZ=9;
const travellerObjs=new Set();traveller.traverse(o=>travellerObjs.add(o));
const spot=new T.SpotLight(0xffe6b0,120,22,.5,.6,1.4);spot.position.set(spawnX,8,spawnZ+1.5);spot.target=traveller;scene.add(spot);scene.add(spot.target);
const beam=new T.Mesh(new T.CylinderGeometry(.35,1.9,7,16,1,true),new T.MeshBasicMaterial({color:0xfff2c0,transparent:true,opacity:.1,side:T.DoubleSide,depthWrite:false}));
beam.position.set(spawnX,3.5,spawnZ+.7);scene.add(beam);
const introDisc=new T.Mesh(new T.CircleGeometry(1.3,24),new T.MeshBasicMaterial({color:0xffe1b0,transparent:true,opacity:.32,depthWrite:false}));
introDisc.rotation.x=-Math.PI/2;introDisc.position.set(spawnX,.02,spawnZ);scene.add(introDisc);
const introLight=new T.PointLight(0xffd9a0,7,7,1.8);introLight.position.set(spawnX,2.5,spawnZ+1);scene.add(introLight);
const introItems=[];
scene.traverse(o=>{
 if((o.isMesh||o.isInstancedMesh)&&!travellerObjs.has(o)&&o!==beam&&o!==introDisc){
  introItems.push({obj:o,dist:Math.hypot(o.position.x-spawnX,o.position.z-spawnZ)});o.visible=false;
 }
});
scene.background=new T.Color(0x05070d);scene.fog=new T.FogExp2(0x05070d,.09);
camPos.set(spawnX+4,3.2,spawnZ+5);camTarget.set(spawnX,1.2,spawnZ);
function playChime(){
 if(!audioCtx||muted)return;
 const t=audioCtx.currentTime;
 for(const [f,delay] of [[523.25,0],[783.99,.12],[1046.5,.24]]){
  const o=audioCtx.createOscillator();o.type='sine';o.frequency.value=f;
  const g=audioCtx.createGain();g.gain.setValueAtTime(.0001,t+delay);g.gain.exponentialRampToValueAtTime(.18,t+delay+.05);g.gain.exponentialRampToValueAtTime(.001,t+delay+.9);
  o.connect(g);g.connect(masterGain);o.start(t+delay);o.stop(t+delay+1);
 }
}
function startReveal(){
 if(started)return;started=true;ensureAudio();playChime();
 const hint=document.getElementById('introHint');if(hint)hint.style.display='none';
}
const introHint=document.getElementById('introHint');
if(introHint)introHint.onclick=()=>startReveal();
let previous=performance.now(),phase=0,acc=0;
function tick(){
 let x=Number(keys.has('d'))-Number(keys.has('a')),z=Number(keys.has('s'))-Number(keys.has('w'));
 if(!started){x=0;z=0;jump=false}
 const length=Math.hypot(x,z)||1;x/=length;z/=length;
 // Inside a room the camera is fixed in a corner, so W must mean "up the screen" from that camera, not the outdoor orbit yaw.
 let moveYaw=yaw;
 const px=player.position.x,pz=player.position.z;
 if(px>39&&px<51&&pz>40.5&&pz<49.5)moveYaw=Math.atan2(-(px-(RX+5)),-(pz-(RZ-4)));
 else if(px>-2.6&&px<2.6&&pz>-5&&pz<-1)moveYaw=Math.atan2(-(px-2.3),-(pz+1.3));
 const vx=(x*Math.cos(moveYaw)+z*Math.sin(moveYaw))*4.9,vz=(z*Math.cos(moveYaw)-x*Math.sin(moveYaw))*4.9;
 const v=player.velocity;v.x+=(vx-v.x)*.23;v.z+=(vz-v.z)*.23;
 const grounded=world.contacts.some(c=>(c.bi===player&&c.ni.y<-.55)||(c.bj===player&&c.ni.y>.55));
 const oldX=player.position.x,oldZ=player.position.z;
 if(jump&&grounded)v.y=5.8;jump=false;world.step(1/60);
 if(x||z){traveller.rotation.y=Math.atan2(vx,vz);const distance=Math.hypot(player.position.x-oldX,player.position.z-oldZ);phase+=distance*Math.PI/.54; if(grounded && Math.abs(v.y)<.4 && player.position.y<.89){stride+=distance;if(stride>=.54){stride%=.54;leavePrint(player.position.x,player.position.z,traveller.rotation.y);playStep()}}else stride=0}else phase=0;
}
function frame(now){
 const dt=Math.min((now-previous)/1000,.08);previous=now;acc+=dt;while(acc>=1/60){tick();acc-=1/60}
 traveller.position.copy(player.position);traveller.position.y-=.85;
 legs.forEach((l,i)=>{l.rotation.x=Math.sin(phase+i*Math.PI)*.56;arms[i].rotation.x=-l.rotation.x*.7});
 if(throwPose>0){throwPose=Math.max(0,throwPose-dt);arms[1].rotation.x=-1.6*Math.sin(throwPose/.3*Math.PI);}
 for(let i=balls.length-1;i>=0;i--){const b=balls[i];b.age+=dt;if(b.age>5){clearBall(i);continue}b.model.position.copy(b.body.position);b.model.quaternion.copy(b.body.quaternion);}
 scarf.rotation.x=.15+Math.sin(now*.005)*.12;
 for(const [m,b] of props){m.position.copy(b.position);m.quaternion.copy(b.quaternion)}
 fadeTracks(now);drift(now,dt);
 // Reveal: the world appears ring by ring from the traveller, the night fades in, the beam fades out.
 if(started&&reveal<1){
  reveal=Math.min(1,reveal+dt/1.8);
  for(const it of introItems)it.obj.visible=reveal>=1||reveal*50>it.dist;
 }
 scene.background.lerpColors(new T.Color(0x05070d),new T.Color(0x132641),reveal);
 scene.fog.density=.09+(.024-.09)*reveal;scene.fog.color.copy(scene.background);
 beam.material.opacity=.1*(1-reveal);introDisc.material.opacity=.32*(1-reveal);introLight.intensity=7*(1-reveal);spot.intensity=120*(1-reveal);
 beam.visible=introDisc.visible=reveal<1;spot.visible=reveal<1;
 // Chimney smoke rises, drifts and fades; lights flicker like flames.
 for(const p of smokePuffs){p.t=(p.t+dt*.12)%1;const s=.6+p.t*1.6;p.m.position.set(.95+p.t*1.4+Math.sin(now*.001+p.t*6)*.15,6.2+p.t*4,-4.3+p.t*.3);p.m.scale.set(s,s*.8,s);p.m.material.opacity=.3*(1-p.t)}
 const flick=.92+Math.sin(now*.013)*.05+Math.sin(now*.031)*.03;
 hemi.intensity=1.15*reveal;sun.intensity=1.6*reveal;
 cabinGlow.intensity=22*flick*reveal;treeGlow.intensity=9*(.9+Math.sin(now*.021+2)*.12)*reveal;stoneGlow.intensity=10*(.95+Math.sin(now*.017+4)*.05)*reveal;
 roomGlow.intensity=26*(.92+Math.sin(now*.019+1)*.08)*reveal;fireGlow.intensity=10*(.9+Math.sin(now*.027)*.15+Math.sin(now*.041)*.05)*reveal;
 materials.get(0xffc35f).emissiveIntensity=.9*flick;
 // Traveller leans into the run, Bruno-style squash-and-stretch, instead of sliding flat.
 const speed=Math.hypot(player.velocity.x,player.velocity.z);
 traveller.rotation.x=Math.min(speed*.03,.18);traveller.scale.set(1,1+Math.sin(phase*2)*.02,1);
 const w=canvas.clientWidth,h=canvas.clientHeight;
 if(canvas.width!==Math.floor(w*renderer.getPixelRatio())||canvas.height!==Math.floor(h*renderer.getPixelRatio()))renderer.setSize(w,h,false);
 camera.aspect=w/h;camera.updateProjectionMatrix();
 // Eased chase camera: position and look-at both glide, lambda ~4 like Bruno's.
 // Inside the big room, switch to a fixed corner view so the walls never block the room.
 const insideCabin=traveller.position.x>-2.6&&traveller.position.x<2.6&&traveller.position.z>-5&&traveller.position.z<-1;
 const inBigRoom=traveller.position.x>39&&traveller.position.x<51&&traveller.position.z>40.5&&traveller.position.z<49.5;
 camTarget.lerp(new T.Vector3(traveller.position.x,1.2,traveller.position.z),1-Math.exp(-6*dt));
 if(!started){
  // Before the start, the camera slowly orbits the lit traveller in the dark.
  const a=now*.00025;
  camPos.lerp(new T.Vector3(traveller.position.x+Math.sin(a)*5,3.2,traveller.position.z+Math.cos(a)*5),1-Math.exp(-3*dt));
 }else if(inBigRoom)camPos.lerp(new T.Vector3(RX+5,4.5,RZ-4),1-Math.exp(-4*dt));
 else if(insideCabin)camPos.lerp(new T.Vector3(2.3,3,-1.3),1-Math.exp(-4*dt));
 else camPos.lerp(new T.Vector3(traveller.position.x+9.5*Math.sin(yaw),6.5,traveller.position.z+9.5*Math.cos(yaw)),1-Math.exp(-4*dt));
 camera.position.copy(camPos);camera.lookAt(camTarget);
 if(started)updateHotspots(now,w,h);
 // Wind is quieter indoors.
 if(windGain)windGain.gain.value+=((inBigRoom?.03:.12)-windGain.gain.value)*.02;
 // Show the door button only when the traveller is close enough to use a door.
 if(doorBtn){const state=inBigRoom?(Math.hypot(traveller.position.x-RX,traveller.position.z-(RZ+4.5))<4?'出门':''):(Math.hypot(traveller.position.x,traveller.position.z+.9)<3.5?'进屋':'');if(state!==doorBtnState){doorBtnState=state;doorBtn.style.display=state?'block':'none';doorBtn.textContent=state}}
 foregroundSnow(dt,now,w,h);renderer.render(scene,camera);requestAnimationFrame(frame);
}requestAnimationFrame(frame);








