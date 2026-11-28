import * as T from './vendor/three.js';
import * as C from './vendor/physics.js';
const canvas=document.querySelector('canvas');
const renderer=new T.WebGLRenderer({canvas,antialias:true});
renderer.setPixelRatio(Math.min(devicePixelRatio,1.6));
renderer.shadowMap.enabled=true;
renderer.shadowMap.type=T.PCFSoftShadowMap;
const scene=new T.Scene();scene.background=new T.Color(0xd1e1ee);scene.fog=new T.FogExp2(0xd1e1ee,.018);
const camera=new T.OrthographicCamera(-16,16,10,-10,.1,110);

const canvas=document.querySelector('canvas');
const renderer=new T.WebGLRenderer({canvas,antialias:true});
renderer.setPixelRatio(Math.min(devicePixelRatio,1.7));
renderer.shadowMap.enabled=true;
renderer.shadowMap.type=T.PCFSoftShadowMap;
const scene=new T.Scene();
scene.background=new T.Color(0xd5e6f4);
scene.fog=new T.FogExp2(0xd5e6f4,.017);
const camera=new T.OrthographicCamera(-18,18,12,-12,.1,150);
scene.add(new T.HemisphereLight(0xfffbef,0x9fb3d0,2.15));
const sun=new T.DirectionalLight(0xffe1b2,2.7);
sun.position.set(-14,26,12);sun.castShadow=true;
Object.assign(sun.shadow.camera,{left:-32,right:32,top:32,bottom:-32,far:85});
sun.shadow.mapSize.set(2048,2048);sun.shadow.normalBias=.035;scene.add(sun);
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
const snow=0xf7fbff, wood=0x634842, blue=0x255775;
box(0,-.32,0,120,.64,120,0xe3eef8);solid(0,-.4,0,120,.8,120);
for(const [x,z,w,d] of [[-19,0,1,40],[19,0,1,40],[0,-19,40,1],[0,19,40,1]])solid(x,2,z,w,6,d);
// Gabled cabin, separate faces for the roof's thick blanket of snow.
box(0,1.75,-3,5.4,3.5,4.2,blue);solid(0,2.5,-3,5.6,5,4.4);
for(const side of [-1,1]){
 const roof=box(side*1.44,4.18,-3,3.9,.48,5.3,snow);roof.rotation.z=-side*.58;
 const fascia=box(side*1.44,3.94,-3,3.88,.2,5.32,0x2c5161);fascia.rotation.z=roof.rotation.z;
}
const triangle=new T.Shape();triangle.moveTo(-2.7,0);triangle.lineTo(2.7,0);triangle.lineTo(0,1.8);triangle.closePath();
mesh(new T.ExtrudeGeometry(triangle,{depth:4.2,bevelEnabled:false}),blue,0,3.48,-5.1);
box(0,1.1,-.83,1.34,2.2,.23,0xb34220);box(.42,1.09,-.64,.13,.13,.12,0xffb24f);
for(const x of [-1.85,1.85]){box(x,1.85,-.83,.93,1,.24,wood);box(x,1.85,-.69,.75,.82,.06,0xffc35f);box(x,1.85,-.64,.075,.84,.06,wood)}
box(.95,5.05,-4.3,.55,2,.65,blue);box(.95,6.05,-4.3,.74,.19,.84,snow);
for(let i=0;i<3;i++)box(0,.09+i*.1,.15-i*.36,1.9,.18+i*.2,.4,0xc5d8e6);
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
let seed=127;function rand(){seed=(seed*1664525+1013904223)>>>0;return seed/4294967296}
for(let i=0;i<83;i++){
 const x=(rand()-.5)*64,z=(rand()-.5)*60;if(Math.abs(x)<13&&z>-10&&z<15)continue;
 const h=2+rand()*3;cyl(x,.5,z,.17,.23,1,wood,6);for(let j=0;j<2;j++){
 cyl(x,h*(.47+j*.26),z,.05,h*(.33-j*.09),h*.74,0x29696b,6);cyl(x,h*(.57+j*.26),z,0,h*(.24-j*.064),h*.54,snow,6)}
 solid(x,1,z,.65,2,.65);
}
for(const [i,label] of ['F','Ps','Ai'].entries()){
 const x=3+i*1.04,z=2.4;box(x,.58,z,.81,1.16,.49,0x577185);box(x,1.16,z,.88,.12,.56,snow);solid(x,.62,z,.88,1.24,.56);
 const cv=document.createElement('canvas');cv.width=cv.height=128;const ctx=cv.getContext('2d');
 if(!i){for(const [px,py,c] of [[46,30,'#fb6756'],[79,30,'#ff9b87'],[46,63,'#a872ff'],[79,63,'#45bcff'],[46,96,'#20cf96']]){ctx.fillStyle=c;ctx.beginPath();ctx.arc(px,py,17,0,7);ctx.fill()}}
 else{ctx.fillStyle=i===1?'#7cd4ff':'#ffaf48';ctx.font='bold 80px sans-serif';ctx.textAlign='center';ctx.fillText(label,64,91)}
 const badge=new T.Mesh(new T.PlaneGeometry(.67,.67),new T.MeshBasicMaterial({map:new T.CanvasTexture(cv),transparent:true}));badge.position.set(x,.67,z+.251);scene.add(badge);
}
// Dynamic props share the physics solver with the traveller.
const props=[];
for(const [x,y,z] of [[-.5,.49,6.1],[.52,.49,6],[.03,1.48,6.02],[-1.6,.49,5.6]]){
 const m=new T.Group();scene.add(m);box(0,0,0,.96,.96,.96,0xb87a43,m);
 for(const s of [-1,1]){box(0,s*.39,0,1,.12,1,0x7e5235,m);box(s*.38,0,.49,.1,.92,.04,0x89603d,m)}
 const body=solid(x,y,z,.98,.98,.98,1.4);props.push([m,body]);
}
const traveller=new T.Group();scene.add(traveller);
const player=new C.Body({mass:8,position:new C.Vec3(-2,1.2,9),fixedRotation:true,allowSleep:false});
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
let yaw=.25,drag=null;canvas.onpointerdown=e=>{canvas.setPointerCapture(e.pointerId);drag=e.clientX};
canvas.onpointermove=e=>{if(drag!==null){yaw-=(e.clientX-drag)*.008;drag=e.clientX}};canvas.onlostpointercapture=()=>drag=null;
const flakes=new Float32Array(1800);for(let i=0;i<flakes.length;i+=3){flakes[i]=(rand()-.5)*47;flakes[i+1]=rand()*18;flakes[i+2]=(rand()-.5)*47}
const flakeGeo=new T.BufferGeometry();flakeGeo.setAttribute('position',new T.BufferAttribute(flakes,3));const snowfall=new T.Points(flakeGeo,new T.PointsMaterial({color:0xffffff,size:.075}));scene.add(snowfall);
let previous=performance.now(),phase=0,acc=0;
function tick(){
 let x=Number(keys.has('d'))-Number(keys.has('a')),z=Number(keys.has('s'))-Number(keys.has('w'));
 const length=Math.hypot(x,z)||1;x/=length;z/=length;
 const vx=(x*Math.cos(yaw)+z*Math.sin(yaw))*4.9,vz=(z*Math.cos(yaw)-x*Math.sin(yaw))*4.9;
 const v=player.velocity;v.x+=(vx-v.x)*.23;v.z+=(vz-v.z)*.23;
 const grounded=world.contacts.some(c=>(c.bi===player&&c.ni.y<-.55)||(c.bj===player&&c.ni.y>.55));
 if(jump&&grounded)v.y=5.8;jump=false;world.step(1/60);
 if(x||z){traveller.rotation.y=Math.atan2(vx,vz);phase+=.19}else phase=0;
}
function frame(now){
 const dt=Math.min((now-previous)/1000,.08);previous=now;acc+=dt;while(acc>=1/60){tick();acc-=1/60}
 traveller.position.copy(player.position);traveller.position.y-=.85;
 legs.forEach((l,i)=>{l.rotation.x=Math.sin(phase+i*Math.PI)*.56;arms[i].rotation.x=-l.rotation.x*.7});
 scarf.rotation.x=.15+Math.sin(now*.005)*.12;
 for(const [m,b] of props){m.position.copy(b.position);m.quaternion.copy(b.quaternion)}
 for(let i=0;i<flakes.length;i+=3){flakes[i]+=.24*dt;flakes[i+1]-=1.18*dt;if(flakes[i+1]<0){flakes[i+1]=18;flakes[i]=(rand()-.5)*47}}
 flakeGeo.attributes.position.needsUpdate=true;
 const w=canvas.clientWidth,h=canvas.clientHeight,ratio=w/h,span=Math.max(10,10/ratio);
 if(canvas.width!==Math.floor(w*renderer.getPixelRatio())||canvas.height!==Math.floor(h*renderer.getPixelRatio()))renderer.setSize(w,h,false);
 camera.left=-span*ratio;camera.right=span*ratio;camera.top=span;camera.bottom=-span;camera.updateProjectionMatrix();
 const cx=traveller.position.x*.65,cz=traveller.position.z*.65;
 camera.position.set(cx+21*Math.sin(yaw),16,cz+21*Math.cos(yaw));camera.lookAt(cx,1,cz);
 renderer.render(scene,camera);requestAnimationFrame(frame);
}requestAnimationFrame(frame);

