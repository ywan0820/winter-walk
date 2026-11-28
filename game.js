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
scene.add(new T.HemisphereLight(0x8fb0dd,0x1c2a44,1.15));
const sun=new T.DirectionalLight(0xbcd2ff,1.6);
sun.position.set(-14,26,12);sun.castShadow=true;
Object.assign(sun.shadow.camera,{left:-32,right:32,top:32,bottom:-32,far:85});
sun.shadow.mapSize.set(2048,2048);sun.shadow.normalBias=.035;scene.add(sun);
// Warm cabin and stone-circle glow against the blue night.
const cabinGlow=new T.PointLight(0xffb066,22,13,1.9);cabinGlow.position.set(0,2,-.2);scene.add(cabinGlow);
const stoneGlow=new T.PointLight(0xffc27d,10,9,1.9);stoneGlow.position.set(7,2.6,-1);scene.add(stoneGlow);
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
// Door, swung open into the cabin so the doorway stays inviting.
const door=new T.Group();door.position.set(-.67,0,-.95);door.rotation.y=1.9;scene.add(door);
box(.67,1.1,0,1.34,2.2,.08,0x4a2e1a,door);for(const dx of [.32,1.02])box(dx,1.1,.06,.12,2,.04,cabinWood,door);box(1.15,1.09,.06,.13,.13,.12,0xffb24f,door);
for(const x of [-1.85,1.85]){box(x,1.85,-.83,.93,1,.24,wood);box(x,1.85,-.69,.75,.82,.06,0xffc35f);box(x,1.85,-.64,.075,.84,.06,wood)}
// Lit windows: make the warm glass glow in the dark.
materials.get(0xffc35f).emissive=new T.Color(0xff9e3d);materials.get(0xffc35f).emissiveIntensity=.9;
box(.95,5.05,-4.3,.55,2,.65,cabinStone);box(.95,6.05,-4.3,.74,.19,.84,snow);
// Interior, designed as a warm night cabin: rug, bed, table, chairs, stove, shelf, beam, lantern.
box(0,.01,-2.5,2.2,.02,1.6,0x8a3b2e);
box(-1.8,.3,-3.9,1.6,.6,1.8,cabinDark);box(-1.8,.65,-3.9,1.5,.3,1.7,0xe8dcc8);box(-1.8,.85,-4.55,1.2,.2,.4,0xf6fbff);box(-1.8,.75,-3.5,1.5,.12,1,0x355d72);solid(-1.8,.6,-3.9,1.6,1.2,1.8);
box(1.4,.75,-3.2,1.4,.08,.9,0x6b4a2f);for(const [dx,dz] of [[-.6,-.35],[.6,-.35],[-.6,.35],[.6,.35]])box(1.4+dx,.38,-3.2+dz,.08,.76,.08,cabinDark);solid(1.4,.4,-3.2,1.4,.8,.9);
for(const [cx,cz,back] of [[1.4,-2.1,.22],[1.4,-4.3,-.22]]){box(cx,.45,cz,.5,.08,.5,0x6b4a2f);box(cx,.22,cz,.4,.44,.4,cabinDark);box(cx,.8,cz+back,.5,.7,.06,0x6b4a2f)}
box(2,1,-4.7,1,2,.6,cabinStone);box(2,1.6,-4.35,.6,.5,.1,0x1a1a1a);box(2,1.6,-4.3,.4,.3,.06,0xff7a1a);solid(2,1,-4.7,1,2,.6);
materials.get(0xff7a1a).emissive=new T.Color(0xff6a00);materials.get(0xff7a1a).emissiveIntensity=1.4;
box(-2.45,1.2,-2,.3,2.4,1.2,cabinDark);for(let i=0;i<5;i++)box(-2.45,.6+i*.4,-2.3+i*.15,.32,.3,.12,[0x8a3b2e,0x355d72,0xd99839,0x5d527e,0x37625d][i]);solid(-2.45,1.2,-2,.3,2.4,1.2);
box(0,3.3,-3,5.4,.18,.18,cabinDark);box(1.4,.95,-3.2,.18,.3,.18,0xffb652);
const interiorGlow=new T.PointLight(0xffb066,12,8,1.9);interiorGlow.position.set(0,2.2,-3);scene.add(interiorGlow);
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
for(const [x,y,z] of [[-.5,.49,6.1],[.52,.49,6],[.03,1.48,6.02],[-1.6,.49,5.6]]){
 const m=new T.Group();scene.add(m);box(0,0,0,.96,.96,.96,0xb87a43,m);
 for(const s of [-1,1]){box(0,s*.39,0,1,.12,1,0x7e5235,m);box(s*.38,0,.49,.1,.92,.04,0x89603d,m)}
 const body=solid(x,y,z,.98,.98,.98,1.4);props.push([m,body]);
}
const traveller=new T.Group();scene.add(traveller);
const player=new C.Body({mass:8,position:new C.Vec3(-2,1.2,9),fixedRotation:true,allowSleep:false});
const boots=new C.Material("boots"); player.material=boots; world.addContactMaterial(new C.ContactMaterial(boots,world.defaultMaterial,{friction:0,restitution:0})); for(const body of world.bodies)body.material=world.defaultMaterial;
player.addShape(new C.Sphere(.37),new C.Vec3(0,-.48,0));player.addShape(new C.Sphere(.38),new C.Vec3(0,.17,0));player.updateMassProperties();world.addBody(player);
const coat=box(0,.97,0,.78,.85,.53,0xec8433,traveller);coat.rotation.x=.12;
box(0,1.66,0,.64,.64,.61,0xf29643,traveller);box(0,1.62,.31,.43,.4,.1,0xffddac,traveller);
for(const x of [-.12,.12])box(x,1.67,.37,.055,.08,.035,0x263942,traveller);
box(0,1.04,-.36,.54,.61,.28,blue,traveller);box(0,1.37,0,.73,.16,.63,0xdb4932,traveller);
const scarf=box(-.16,1.32,-.57,.21,.12,.66,0xd94830,traveller);
const legs=[],arms=[];for(const s of [-1,1]){
 const leg=new T.Group();traveller.add(leg);leg.position.set(s*.2,.68,0);
 box(0,-.23,0,.23,.46,.26,blue,leg);box(0,-.46,.06,.26,.17,.37,0x213e4c,leg);legs.push(leg);
 const arm=new T.Group();traveller.add(arm);arm.position.set(s*.44,1.26,0);box(0,-.23,0,.22,.48,.24,0xe77e2b,arm);arms.push(arm);
}
const keys=new Set(),aliases={arrowup:'w',arrowdown:'s',arrowleft:'a',arrowright:'d'};let jump=false;
function press(k){if(k===' '&&!keys.has(k))jump=true;keys.add(k)}
addEventListener('keydown',e=>{const k=aliases[e.key.toLowerCase()]||e.key.toLowerCase();if('wasd '.includes(k)){e.preventDefault();press(k)}});
addEventListener('keyup',e=>keys.delete(aliases[e.key.toLowerCase()]||e.key.toLowerCase()));onblur=()=>{keys.clear();jump=false};
for(const b of document.querySelectorAll('[data-key]')){b.onpointerdown=e=>{b.setPointerCapture(e.pointerId);press(b.dataset.key)};b.onlostpointercapture=()=>keys.delete(b.dataset.key)}
let yaw=.25, gesture=null, throwPose=0;
const balls=[], ballGeometry=new T.IcosahedronGeometry(.26,1);
const ballSurface=new T.MeshStandardMaterial({color:0xf6fbff,roughness:.95,flatShading:true});
const aimRay=new T.Raycaster(),snowPlane=new T.Plane(new T.Vector3(0,1,0),0);
const targets=props.map(([model])=>model);
function clearBall(i){
 const ball=balls[i];world.removeBody(ball.body);scene.remove(ball.model);balls.splice(i,1);
}
function throwSnowball(e){
 const bounds=canvas.getBoundingClientRect();
 aimRay.setFromCamera(new T.Vector2(2*(e.clientX-bounds.left)/bounds.width-1,1-2*(e.clientY-bounds.top)/bounds.height),camera);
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
 const model=new T.Mesh(ballGeometry,ballSurface);model.castShadow=model.receiveShadow=true;model.position.copy(origin);
 if(balls.length>=28)clearBall(0);
 scene.add(model);world.addBody(body);balls.push({model,body,age:0});
}
canvas.onpointerdown=e=>{
 if(e.button!==0||!e.isPrimary)return;
 canvas.setPointerCapture(e.pointerId);
 gesture={id:e.pointerId,x:e.clientX,y:e.clientY,last:e.clientX,dragged:false};
};
canvas.onpointermove=e=>{
 if(!gesture||e.pointerId!==gesture.id)return;
 if(Math.hypot(e.clientX-gesture.x,e.clientY-gesture.y)>5)gesture.dragged=true;
 if(gesture.dragged)yaw-=(e.clientX-gesture.last)*.008;
 gesture.last=e.clientX;
};
canvas.onpointerup=e=>{
 if(gesture?.id===e.pointerId&&!gesture.dragged&&e.button===0)throwSnowball(e);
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
let previous=performance.now(),phase=0,acc=0;
function tick(){
 let x=Number(keys.has('d'))-Number(keys.has('a')),z=Number(keys.has('s'))-Number(keys.has('w'));
 const length=Math.hypot(x,z)||1;x/=length;z/=length;
 const vx=(x*Math.cos(yaw)+z*Math.sin(yaw))*4.9,vz=(z*Math.cos(yaw)-x*Math.sin(yaw))*4.9;
 const v=player.velocity;v.x+=(vx-v.x)*.23;v.z+=(vz-v.z)*.23;
 const grounded=world.contacts.some(c=>(c.bi===player&&c.ni.y<-.55)||(c.bj===player&&c.ni.y>.55));
 const oldX=player.position.x,oldZ=player.position.z;
 if(jump&&grounded)v.y=5.8;jump=false;world.step(1/60);
 if(x||z){traveller.rotation.y=Math.atan2(vx,vz);const distance=Math.hypot(player.position.x-oldX,player.position.z-oldZ);phase+=distance*Math.PI/.54; if(grounded && Math.abs(v.y)<.4 && player.position.y<.89){stride+=distance;if(stride>=.54){stride%=.54;leavePrint(player.position.x,player.position.z,traveller.rotation.y)}}else stride=0}else phase=0;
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
 // Chimney smoke rises, drifts and fades; lights flicker like flames.
 for(const p of smokePuffs){p.t=(p.t+dt*.12)%1;const s=.6+p.t*1.6;p.m.position.set(.95+p.t*1.4+Math.sin(now*.001+p.t*6)*.15,6.2+p.t*4,-4.3+p.t*.3);p.m.scale.set(s,s*.8,s);p.m.material.opacity=.3*(1-p.t)}
 const flick=.92+Math.sin(now*.013)*.05+Math.sin(now*.031)*.03;
 cabinGlow.intensity=22*flick;treeGlow.intensity=9*(.9+Math.sin(now*.021+2)*.12);stoneGlow.intensity=10*(.95+Math.sin(now*.017+4)*.05);
 interiorGlow.intensity=12*(.9+Math.sin(now*.019+1)*.1);
 materials.get(0xffc35f).emissiveIntensity=.9*flick;
 // Traveller leans into the run, Bruno-style squash-and-stretch, instead of sliding flat.
 const speed=Math.hypot(player.velocity.x,player.velocity.z);
 traveller.rotation.x=Math.min(speed*.03,.18);traveller.scale.set(1,1+Math.sin(phase*2)*.02,1);
 const w=canvas.clientWidth,h=canvas.clientHeight;
 if(canvas.width!==Math.floor(w*renderer.getPixelRatio())||canvas.height!==Math.floor(h*renderer.getPixelRatio()))renderer.setSize(w,h,false);
 camera.aspect=w/h;camera.updateProjectionMatrix();
 // Eased chase camera: position and look-at both glide, lambda ~4 like Bruno's.
 // Inside the cabin, switch to a fixed corner view so the walls and roof never block the room.
 const insideCabin=traveller.position.x>-2.6&&traveller.position.x<2.6&&traveller.position.z>-5&&traveller.position.z<-1;
 camTarget.lerp(new T.Vector3(traveller.position.x,1.2,traveller.position.z),1-Math.exp(-6*dt));
 if(insideCabin)camPos.lerp(new T.Vector3(2.3,3,-1.3),1-Math.exp(-4*dt));
 else camPos.lerp(new T.Vector3(traveller.position.x+9.5*Math.sin(yaw),6.5,traveller.position.z+9.5*Math.cos(yaw)),1-Math.exp(-4*dt));
 camera.position.copy(camPos);camera.lookAt(camTarget);
 foregroundSnow(dt,now,w,h);renderer.render(scene,camera);requestAnimationFrame(frame);
}requestAnimationFrame(frame);








